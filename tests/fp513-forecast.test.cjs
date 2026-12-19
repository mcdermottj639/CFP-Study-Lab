const test = require('node:test'), assert = require('node:assert');
const F = require('../fp513-forecast.js');
const NOW = Date.UTC(2026, 11, 17), D = 86400000;
function mk(mod, n, okRate, ageDays, seed) {
  let s = seed, out = [];
  for (let i = 0; i < n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; out.push({ mod: 'FP513', lo: 'LO ' + mod + '.1.1', questionKey: 'q' + mod + '_' + i, correct: (s % 1000) / 1000 < okRate ? 1 : 0, ts: NOW - ageDays * D, src: 'mcq' }); }
  return out;
}
test('thin modules say not enough data (n) and nothing is invented', () => {
  const r = F.forecast(mk(1, 5, 1, 1, 7), NOW);
  assert.equal(r[0].ok, false); assert.equal(r[0].label, 'not enough data (5)');
});
test('card self-grades and other courses are ignored', () => {
  const a = mk(2, 20, 1, 1, 3).map(x => Object.assign({}, x, { src: 'card' })).concat(mk(2, 20, 1, 1, 4).map(x => Object.assign({}, x, { mod: 'FP512' })));
  assert.equal(F.forecast(a, NOW)[1].n, 0);
});
test('forecast tracks accuracy and the weakest measurable module is picked', () => {
  const a = [].concat(mk(1, 40, 0.9, 2, 11), mk(3, 40, 0.5, 2, 12), mk(4, 40, 0.75, 2, 13));
  const r = F.forecast(a, NOW);
  assert.ok(r[0].p > r[3].p && r[3].p > r[2].p);
  assert.equal(F.weakest(r), 3); assert.equal(F.coverage(r), '3 / 9');
});
test('old answers weigh less than recent ones', () => {
  const old = mk(5, 30, 1, 120, 5).concat(mk(5, 30, 0, 1, 6)), neu = mk(5, 30, 0, 120, 5).concat(mk(5, 30, 1, 1, 6));
  assert.ok(F.forecast(neu, NOW)[4].p > F.forecast(old, NOW)[4].p);
});
test('no data at all starts on the least-evidenced module and does not mutate input', () => {
  const a = mk(6, 3, 1, 1, 9), snap = JSON.stringify(a);
  const r = F.forecast(a, NOW); assert.notEqual(F.weakest(r), 6); F.forecast(a, NOW);
  assert.equal(JSON.stringify(a), snap);
});
test('synthetic full-course set covers all nine modules', () => {
  let a = []; for (let m = 1; m <= 9; m++) a = a.concat(mk(m, 12, 0.7, 3, m));
  assert.equal(F.coverage(F.forecast(a, NOW)), '9 / 9');
});
test('by objective: thin objectives are flagged at 4 questions, measured ones ranked', () => {
  const lo = (id, n, right, tag) => Array.from({ length: n }, (_, i) => ({ mod: 'FP513', questionKey: tag + i, correct: i < right ? 1 : 0, ts: NOW - D, src: 'mcq' }));
  const keyLo = {}; for (let i = 0; i < 10; i++) { keyLo['a' + i] = 'LO 3.1.1'; keyLo['b' + i] = 'LO 3.2.1'; keyLo['c' + i] = 'LO 4.1.1'; }
  const r = F.forecastLO([].concat(lo(0, 10, 3, 'a'), lo(0, 10, 9, 'b'), lo(0, 3, 3, 'c')), NOW, keyLo, ['LO 3.1.1', 'LO 3.2.1', 'LO 4.1.1', 'LO 5.1.1']);
  assert.equal(r[0].ok, true); assert.ok(r[0].p < r[1].p); assert.equal(r[2].label, 'not enough data (3)'); assert.equal(r[3].label, 'not enough data (0)');
  assert.equal(F.weakest(r), 'LO 3.1.1');
});
test('the threshold counts different questions, so one question repeated is still thin', () => {
  const a = Array.from({ length: 12 }, (_, i) => ({ mod: 'FP513', lo: 'LO 2.1.1', questionKey: 'same', correct: 1, ts: NOW - D + i, src: 'mcq' }));
  const r = F.forecast(a, NOW)[1]; assert.equal(r.ok, false); assert.equal(r.n, 12); assert.equal(r.label, 'not enough data (1)');
});
test('trend compares with the forecast 7 days ago and ignores answers dated after "now"', () => {
  const old = mk(5, 20, 0.4, 12, 21), fresh = mk(5, 20, 1, 1, 22).map((x, i) => Object.assign(x, { questionKey: 'n' + i }));
  const t = F.trend(old.concat(fresh), NOW, null, 7)[4];
  assert.ok(t.was != null && t.now > t.was && t.delta > 0.1); assert.equal(t.added, 20);
  assert.equal(F.trend(fresh, NOW, null, 7)[4].delta, null, 'no forecast a week ago -> no trend');
  assert.equal(F.forecast(fresh.map(x => Object.assign({}, x, { ts: NOW + D })), NOW)[4].n, 0);
});
test('repeat weighting is an option and off by default (rejected on the simulator, Dec 18)', () => {
  const first = Array.from({ length: 10 }, (_, i) => ({ mod: 'FP513', lo: 'LO 6.1.1', questionKey: 'k' + i, correct: 0, ts: NOW - 2 * D, src: 'mcq' }));
  const again = first.map(x => Object.assign({}, x, { correct: 1, ts: NOW - D }));
  const plain = F.forecast(first.concat(again), NOW)[5].p, disc = F.forecast(first.concat(again), NOW, null, null, { repeat: 0.25 })[5].p;
  assert.equal(F.REPEAT, 1); assert.ok(disc < plain);
});
test('time away: each measured row reports idle days; the fading discount is an option and off by default', () => {
  const a = mk(7, 30, 0.8, 40, 21), r = F.forecast(a, NOW)[6];
  assert.equal(F.FADE, 0); assert.equal(r.idle, 40);
  const f = F.forecast(a, NOW, null, null, { fade: 0.5 })[6];
  assert.ok(f.p < r.p && f.lo < r.lo && f.hi < r.hi && f.p > 0);
  // the discount stops growing at the cap, and a module answered today is not discounted at all
  const far = mk(7, 30, 0.8, 300, 21);
  assert.equal(F.forecast(far, NOW, null, null, { fade: 0.5, fadeCap: 60 })[6].p, F.forecast(far, NOW, null, null, { fade: 1, fadeCap: 30 })[6].p);
  const fresh = mk(7, 30, 0.8, 0, 21);
  assert.equal(F.forecast(fresh, NOW, null, null, { fade: 0.5 })[6].p, F.forecast(fresh, NOW)[6].p);
  // anchoring weights on the last answer keeps the estimate from drifting to 50% while idle
  const strong = mk(7, 30, 1, 60, 22);
  assert.ok(F.forecast(strong, NOW, null, null, { anchor: 'last' })[6].p > F.forecast(strong, NOW)[6].p);
});
