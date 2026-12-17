'use strict';
const assert = require('assert');
const { start } = require('../../apps/redline/m-pacing');

function drive(cap) {
    let t = 0, id = 0, cost = 0, visible = true;
    const jobs = new Map(), draws = [], reports = [];
    const clock = {
        set(fn, delay) { const key = ++id; jobs.set(key, { fn, at: t + delay }); return key; },
        clear(key) { jobs.delete(key); }
    };
    const pacing = start(() => { draws.push({ t, visible }); t += cost; },
        () => cap, () => t, s => reports.push(s), clock);
    function step(extra) {
        const entry = jobs.entries().next().value;
        assert(entry);
        jobs.delete(entry[0]);
        t = Math.max(t, entry[1].at) + (extra || 0);
        entry[1].fn();
        assert.strictEqual(jobs.size, 1, 'there must be only one pending update');
    }
    const startWindow = () => { const at = t; while (t - at < 61000) step(); };
    startWindow();
    visible = false;
    startWindow();
    const [foreground, background] = reports;
    assert.strictEqual(foreground.targetFps, cap);
    assert.strictEqual(background.targetFps, cap);
    assert(Math.abs(foreground.tickFps - cap) <= 0.1);
    assert(Math.abs(background.tickFps - cap) <= 0.1);
    assert(draws.some(d => d.visible) && draws.some(d => !d.visible));

    const before = draws.length;
    step(300);
    assert.strictEqual(draws.length, before + 1, 'a long pause must not replay old frames');
    step();
    assert(draws[draws.length - 1].t - draws[draws.length - 2].t >= 1000 / cap - 1);
    cost = 130;
    startWindow();
    const overloaded = reports[2];
    assert.strictEqual(overloaded.targetFps, cap, 'slow execution must not lower the target');
    assert(overloaded.missedDeadlines > 0);
    assert(overloaded.tickFps < cap, 'logs must report the reduced effective rate honestly');
    pacing.stop();
    assert.strictEqual(jobs.size, 0);
}

[10, 20, 30].forEach(drive);
console.log('M_Redline fixed HUD pacing: 10, 20 and 30 FPS, visibility and overload passed');
