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
