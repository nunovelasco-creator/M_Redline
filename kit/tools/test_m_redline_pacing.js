'use strict';
const assert = require('assert');
const { start } = require('../../apps/redline/m-pacing');
let t = 0, id = 0, jobs = new Map(), draws = 0, reports = [], cost = 0;
const clock = { set: (fn, delay) => { const key = ++id; jobs.set(key, { fn, at: t + delay }); return key; }, clear: key => jobs.delete(key) };
const p = start(() => { draws++; t += cost; }, () => 30, () => t, s => reports.push(s), clock);
function step(extra) { const entry = jobs.entries().next().value; assert(entry); jobs.delete(entry[0]); t = Math.max(t, entry[1].at) + (extra || 0); entry[1].fn(); assert(jobs.size <= 1); }
for (let i=0;i<30;i++) step();
assert.strictEqual(draws,30);
step(300); assert.strictEqual(draws,31);
cost=80;
while(t<65000) step();
assert(reports.length>0); assert(reports[0].missedDeadlines>0); assert(reports[0].targetFps<30);
p.stop(); assert.strictEqual(jobs.size,0);
console.log('M_Redline pacing test passed');
