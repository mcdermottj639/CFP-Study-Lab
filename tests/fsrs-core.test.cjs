const test = require('node:test'), assert = require('node:assert');
const F = require('../fsrs-core.js'), sim = require('../lab/sim-scheduler.cjs');
test('retrievability is 0.9 at t = S and falls with time', () => {
  assert.ok(Math.abs(F.retrievability(10, 10) - 0.9) < 1e-9);
  assert.ok(F.retrievability(20, 10) < F.retrievability(5, 10));
});
test('interval at the target recall equals S for 0.9 and grows when target is lower', () => {
  assert.equal(F.interval(10, 0.9), 10);
  assert.ok(F.interval(10, 0.8) > F.interval(10, 0.9));
  assert.equal(F.interval(1e6, 0.9), 365);
});
test('first-review stability and difficulty follow the published defaults', () => {
  assert.equal(F.next(null, 3).s, 3.7145);
  assert.ok(F.next(null, 1).d > F.next(null, 4).d);
});
test('good grows stability, again shrinks it, easy beats good, hard below good', () => {
  const c = { s: 10, d: 5 }, g = x => F.next(c, x, 10).s;
  assert.ok(g(3) > 10 && g(1) < 10 && g(4) > g(3) && g(2) < g(3) && g(2) > 10);
});
test('does not mutate its input and keeps difficulty in 1..10', () => {
  const c = Object.freeze({ s: 5, d: 9.9 }); const x = F.next(c, 1, 3);
  assert.ok(x.d >= 1 && x.d <= 10);
});
test('simulation is seeded and FSRS needs fewer reviews than SM-2 at 0.90', () => {
  const a = sim.score(0.9), b = sim.score(0.9);
  assert.deepEqual(a, b);
  assert.ok(a.fsrs.reviewsPerDay < a.sm2.reviewsPerDay);
  assert.ok(a.fsrs.recallError < 0.03);
});
test('quiz questions: FSRS fed right/wrong only asks for fewer reviews than the 1/3/7/14/30 ladder and lands nearer the target', () => {
  const q = sim.scoreQuestions(0.9);
  assert.ok(q.fsrs.reviewsPerDay < q.ladder.reviewsPerDay);
  assert.ok(q.fsrs.recallError < q.ladder.recallError && q.fsrs.recallError < 0.03);
  assert.ok(q.ladder.recallAtReview > 0.9, 'the ladder over-reviews rather than under-reviews');
});
