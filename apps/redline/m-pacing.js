'use strict';
// M_Redline: monotonic deadline scheduling, no catch-up bursts (Node 8).
// Keep the selected HUD target independent of UI visibility and load.
// Missed deadlines are skipped, not queued; physical display FPS is not measured here.
function start(tick, requested, now, report, clock, observe) {
    const set = clock ? clock.set : setTimeout;
    const clear = clock ? clock.clear : clearTimeout;
    const requestedFps = Number(requested());
    const rate = requestedFps >= 30 ? 30 : requestedFps >= 20 ? 20 : 10;
    const period = 1000 / rate;
    let stopped = false, handle = null, deadline = now() + period, reportAt = now();
    let ticks = 0, missed = 0, late = 0, work = 0;
    const schedule = () => { if (!stopped) handle = set(run, Math.max(1, Math.ceil(deadline - now()))); };
    function run() {
        handle = null;
        if (stopped) return;
        const at = now(), gap = Math.max(0, at - deadline);
        const skipped = Math.floor(gap / period);
        let missedThis = skipped;
        missed += skipped; late = Math.max(late, gap);
        try { tick(); } finally {
            if (stopped) return;
            const end = now(), spent = Math.max(0, end - at);
            ticks++; work += spent;
            deadline += (skipped + 1) * period;
            if (deadline <= end) {
                const n = Math.floor((end - deadline) / period) + 1;
                deadline += n * period; missed += n; missedThis += n;
            }
            // Timer rounding can shift a callback by <1 ms. A later wake
            // must not compress the next interval into a catch-up burst.
            if (deadline < at + period - 1) {
                deadline = at + period;
            }
            if (observe) { try { observe({ at: end, rate, gap, spent, missed: missedThis }); } catch (e) { /* read-only diagnostics */ } }
            if (end - reportAt >= 60000) {
                try { report({ targetFps: rate, tickFps: Math.round(ticks * 10000 / (end - reportAt)) / 10,
                    missedDeadlines: missed, maxLateMs: Math.round(late), meanWorkMs: Math.round(work / Math.max(1, ticks) * 10) / 10 }); } catch (e) { /* diagnostics never stop HUD */ }
                reportAt = end; ticks = 0; missed = 0; late = 0; work = 0;
            }
            schedule();
        }
    }
    schedule();
    return { stop: () => { stopped = true; if (handle !== null) clear(handle); handle = null; } };
}
module.exports = { start };
