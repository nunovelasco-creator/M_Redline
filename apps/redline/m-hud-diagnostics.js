'use strict';
// Candidate-only, read-only HUD telemetry. No scheduling, renderer or vehicle policy changes.
// Aggregate observed callbacks in short windows, without logging exact speed/RPM or position.
const finite = n => typeof n === 'number' && isFinite(n);
const rounded = n => Math.round(n * 10) / 10;
const OUTCOMES = ['accepted', 'rejected', 'unchanged', 'notReady', 'noLayer', 'paused', 'other'];
function create(emit, windowMs) {
    const interval = finite(windowMs) && windowMs > 0 ? windowMs : 10000;
    let start = null, last = null, motion = 'unknown', lastRpm = null, lastKey = null, lastSeq = null;
    let buckets = Object.create(null);
    function sample(s) {
        if (!finite(s.at)) return;
        if (start === null) start = s.at;
        if (!finite(s.speed) || s.demo) motion = 'unknown';
        else if (s.speed > 3) motion = 'moving';
        else if (s.speed <= 1) motion = 'stopped';
        const ui = s.visible === true ? 'foreground' : s.visible === false ? 'background' : 'unknown';
        const rate = [10, 20, 30].indexOf(s.rate) >= 0 ? s.rate : 0;
        const key = ui + '/' + motion + '/' + rate;
        const b = buckets[key] || (buckets[key] = { ui, motion, rate, count: 0, intervals: 0, ms: 0, boundaryMs: 0,
            late: 0, work: 0, sourceSamples: 0, maxAgeMs: null, phases: Object.create(null), missed: 0, rpmChanges: 0, rpmValid: 0,
            accepted: 0, rejected: 0, unchanged: 0, notReady: 0, noLayer: 0, paused: 0, other: 0 });
        const elapsed = last === null ? 0 : Math.max(0, s.at - last);
        // A visibility/motion/FPS transition can occur between callbacks; don't assign
        // its whole interval to either state's measured callback rate.
        if (key === lastKey) { b.ms += elapsed; b.intervals++; }
        else b.boundaryMs += elapsed;
        b.count++; b.late = Math.max(b.late, finite(s.gap) ? s.gap : 0);
        b.work += finite(s.spent) ? s.spent : 0;
        b.missed += finite(s.missed) ? s.missed : 0;
        const outcome = OUTCOMES.indexOf(s.outcome) >= 0 ? s.outcome : 'other';
        b[outcome]++;
        if (finite(s.rpm) && !s.demo) {
            b.rpmValid++;
            if (key === lastKey && lastRpm !== null && s.rpm !== lastRpm) b.rpmChanges++;
            lastRpm = s.rpm;
        } else lastRpm = null;
        const seq = s.source && s.source.seq;
        if (!s.demo && finite(seq)) {
            if (key === lastKey && lastSeq !== null && seq >= lastSeq) b.sourceSamples += seq - lastSeq;
            if (finite(s.source.ageMs)) b.maxAgeMs = Math.max(b.maxAgeMs, s.source.ageMs);
            lastSeq = seq;
        } else lastSeq = null;
        if (s.work) ['drawMs','deltaMs','sendMs'].forEach(name => {
            const ms = s.work[name];
            if (!finite(ms)) return;
            const p = b.phases[name] || (b.phases[name] = { sum: 0, max: 0, n: 0 });
            p.sum += ms; p.max = Math.max(p.max, ms); p.n++;
        });
        last = s.at; lastKey = key;
        if (s.at - start >= interval) {
            Object.keys(buckets).forEach(k => {
                const x = buckets[k];
                // Count only intervals fully inside one observed state; boundary callbacks
                // are not included in the rate numerator.
                const rateObserved = x.ms > 0 ? rounded(x.intervals * 1000 / x.ms) : null;
                const phases = {};
                Object.keys(x.phases).forEach(name => {
                    const p = x.phases[name];
                    phases[name] = [rounded(p.sum / p.n), rounded(p.max), p.n];
                });
                try { emit({
                    ui: x.ui, motion: x.motion, targetFps: x.rate, tickFps: rateObserved,
                    samples: x.count, observedMs: Math.round(x.ms), boundaryMs: Math.round(x.boundaryMs),
                    maxLateMs: Math.round(x.late), meanWorkMs: rounded(x.work / x.count), missed: x.missed,
                    accepted: x.accepted, rejected: x.rejected, unchanged: x.unchanged,
                    notReady: x.notReady, noLayer: x.noLayer, paused: x.paused, other: x.other,
                    rpmValid: x.rpmValid, rpmChanges: x.rpmChanges, sourceSamples: x.sourceSamples,
                    maxAgeMs: x.maxAgeMs === null ? null : rounded(x.maxAgeMs), phases: phases
                }); } catch (e) { /* telemetry must never affect HUD */ }
            });
            buckets = Object.create(null); start = s.at;
        }
    }
    return { sample };
}
module.exports = { create };
