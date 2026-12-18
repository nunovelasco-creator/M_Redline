'use strict';
const assert = require('assert');
const { create } = require('../../apps/redline/m-hud-diagnostics');
const { start } = require('../../apps/redline/m-pacing');
const { IMPORTANT } = require('../../apps/redline/logview');

let time = 0, id = 0, foreground = true, speed = 0, rpm = 900, outcome = 'accepted';
let cost = 1, simulated = false, lines = [], jobs = new Map(), draws = 0, seq = 0;
const clock = {
    set(fn, delay) { const i = ++id; jobs.set(i, { fn, at: time + delay }); return i; },
    clear(i) { jobs.delete(i); }
};
const telemetry = create(row => lines.push(row), 10000);
const pacing = start(() => { draws++; time += cost; if (speed > 3) rpm++; }, () => 30, () => time, () => {}, clock,
    timing => telemetry.sample(Object.assign({}, timing, { visible: foreground, speed, rpm, demo: simulated, outcome, source: {seq: ++seq, ageMs: 8}, work: {drawMs: 1.5, deltaMs: 0.4, sendMs: 0.1} })));
function run(ms, artificialDelay) {
    const until = time + ms;
    while (time < until) {
        const [i, job] = jobs.entries().next().value;
        jobs.delete(i); time = Math.max(time, job.at) + (artificialDelay || 0); job.fn();
        assert.strictEqual(jobs.size, 1, 'diagnostics must not schedule extra ticks');
    }
}
const find = (ui, motion) => lines.filter(x => x.ui === ui && x.motion === motion && x.observedMs > 7000).pop();
run(11500, 0);
foreground = false; run(11500, 0);
speed = 25; outcome = 'rejected'; run(22000, 120);
foreground = true; outcome = 'accepted'; run(22000, 0);
const fp = find('foreground', 'stopped'), bp = find('background', 'stopped'),
    bm = find('background', 'moving'), fm = find('foreground', 'moving');
[fp,bp,bm,fm].forEach(row => assert(row, 'all four state combinations must be logged'));
[fp,bp,fm].forEach(row => { assert.strictEqual(row.targetFps,30); assert(Math.abs(row.tickFps-30)<1); });
assert.strictEqual(bm.targetFps,30);
assert(bm.tickFps < 10 && bm.missed > 0 && bm.maxLateMs >= 100);
assert(bm.rejected > 0 && bm.accepted === 0 && bm.rpmChanges > 0);
assert(fm.tickFps > bm.tickFps && fm.accepted > 0);
assert.strictEqual(fm.maxAgeMs, 8);
assert(fm.sourceSamples === fm.samples || fm.sourceSamples === fm.samples - 1);
assert.deepStrictEqual(fm.phases.drawMs, [1.5, 1.5, fm.samples]);
assert.deepStrictEqual(fm.phases.deltaMs, [0.4, 0.4, fm.samples]);
assert(IMPORTANT.redline({ msg: 'hud: diag '+JSON.stringify(fm), level: 'INFO' }));
// Unknown hardware speed/demo cannot be asserted as moving.
simulated = true; run(22000,0);
assert(find('foreground','unknown'));
pacing.stop();
assert.strictEqual(jobs.size,0);
assert(draws > 0);
// A broken diagnostic sink must not stop subsequent samples.
const broken = create(() => { throw new Error('disk/log failed'); }, 1);
broken.sample({at:0, speed:0}); broken.sample({at:2, speed:0}); broken.sample({at:4, speed:0});
console.log('HUD diagnostics: four modes, delayed scheduling, rejects, recovery, unknown/demo, log routing and failure isolation passed');
