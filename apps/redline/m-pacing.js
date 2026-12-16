'use strict';
// M_Redline: monotonic deadline scheduling, no catch-up bursts (Node 8).
// The selected FPS is a ceiling. Physical display FPS is not measured here.
function start(tick, requested, now, report, clock) {
    const set = clock ? clock.set : setTimeout;
    const clear = clock ? clock.clear : clearTimeout;
    const rates = [10, 20, 30];
    const limit = () => { const n = Number(requested()); return n >= 30 ? 30 : n >= 20 ? 20 : 10; };
    let rate = limit(), stopped = false, handle = null, deadline = now() + 1000 / rate;
    let windowAt = now(), reportAt = windowAt, good = 0;
    let ticks = 0, missed = 0, late = 0, work = 0, wt = 0, wm = 0, ww = 0;
    const schedule = () => { if (!stopped) handle = set(run, Math.max(1, Math.ceil(deadline - now()))); };
    function run() {
        handle = null;
        if (stopped) return;
        const at = now(), period = 1000 / rate, gap = Math.max(0, at - deadline);
        const skipped = Math.floor(gap / period);
        missed += skipped; wm += skipped; late = Math.max(late, gap);
        try { tick(); } finally {
            if (stopped) return;
            const end = now(), spent = Math.max(0, end - at);
            ticks++; wt++; work += spent; ww += spent;
            deadline += (skipped + 1) * period;
            if (deadline <= end) {
                const n = Math.floor((end - deadline) / period) + 1;
                deadline += n * period; missed += n; wm += n;
            }
            if (end - windowAt >= 5000) {
                const cap = limit(), old = rate;
                if (wm > Math.max(2, wt * 0.1) || ww / Math.max(1, wt) > period * 0.75) {
                    good = 0; rate = rates[Math.max(0, rates.indexOf(rate) - 1)];
                } else if (++good >= 3) {
                    rate = rates[Math.min(2, rates.indexOf(rate) + 1)]; good = 0;
                }
                rate = Math.min(rate, cap);
                if (rate !== old) deadline = end + 1000 / rate;
                windowAt = end; wt = 0; wm = 0; ww = 0;
            }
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
