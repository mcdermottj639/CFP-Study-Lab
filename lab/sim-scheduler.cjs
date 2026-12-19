// Seeded review simulation: FSRS at a recall target vs the app's SM-2 (gradeCard in study-home.src.html).
// Both schedulers face the same simulated learner. Run: node lab/sim-scheduler.cjs [target] [--json]
const F = require('../fsrs-core.js');
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// learner truth = FSRS dynamics with perturbed parameters + per-card difficulty spread
const WT = F.W.map((x, i) => i >= 8 && i <= 10 ? x * 0.85 : x);
function sm2(st, g) { // g 0..3 exactly as gradeCard
  let { ease, intj, reps } = st; if (g === 0) { reps = 0; ease = Math.max(1.3, ease - .2); intj = 0; }
  else { if (g === 1) ease = Math.max(1.3, ease - .15); else if (g === 3) ease += .15;
    if (reps === 0) intj = g === 3 ? 4 : 1; else if (reps === 1) intj = g === 3 ? 6 : 3;
    else intj = Math.max(1, Math.round(intj * (g === 1 ? 1.2 : g === 3 ? ease * 1.3 : ease))); reps++; }
  return { ease, intj: Math.min(intj, 365), reps };
}
// Coach question reviews (coach-core.js schedule()): right/wrong only; a right answer on a later day climbs 1/3/7/14/30 days, a miss returns next day.
const LADDER = [1, 3, 7, 14, 30];
function run(kind, target, seed, o) {
  o = Object.assign({ cards: 400, days: 180, newPerDay: 15 }, o);
  const R = rng(seed), cs = [];
  let reviews = [], hit = 0, n = 0, intro = 0;
  for (let day = 0; day < o.days; day++) {
    let cnt = 0;
    cs.forEach(c => {
      if (c.due > day) return;
      const t = day - c.last, p = F.retrievability(Math.max(t, 0.5), c.ts), ok = R() < p;
      n++; cnt++; if (ok) hit++;
      const u = R(), g = !ok ? 1 : o.binary ? 3 : u < .1 ? 2 : u > .95 ? 4 : 3;
      c.ts = F.next({ s: c.ts, d: c.td }, g, t, WT).s; c.td = F.next({ s: c.ts, d: c.td }, g, t, WT).d;
      if (kind === 'fsrs') { const x = F.next({ s: c.s, d: c.d }, g, t); c.s = x.s; c.d = x.d; c.due = day + F.interval(x.s, target); }
      else if (kind === 'ladder') { c.step = ok ? (t >= 1 ? Math.min(4, c.step + 1) : c.step) : 0; c.due = day + (ok ? LADDER[c.step] : 1); }
      else { const x = sm2(c.sm, g - 1); c.sm = x; c.due = day + (x.intj || 1); }
      c.last = day;
    });
    for (let k = 0; k < o.newPerDay && intro < o.cards; k++, intro++) {
      cnt++; const spread = 0.7 + R() * 0.6, g = 3;
      const c = { last: day, ts: F.next(null, g, 0, WT).s * spread, td: F.next(null, g, 0, WT).d };
      const x = F.next(null, g); c.s = x.s; c.d = x.d; c.sm = sm2({ ease: 2.5, intj: 0, reps: 0 }, 2);
      c.step = 0; c.due = day + (kind === 'fsrs' ? F.interval(x.s, target) : kind === 'ladder' ? LADDER[0] : c.sm.intj); cs.push(c);
    }
    reviews.push(cnt);
  }
  const tail = reviews.slice(60);
  const meanR = cs.reduce((a, c) => a + F.retrievability(o.days - c.last, c.ts), 0) / cs.length;
  return { perDay: tail.reduce((a, b) => a + b, 0) / tail.length, recall: hit / n, finalR: meanR };
}
function score(target) {
  const out = {};
  ['fsrs', 'sm2'].forEach(k => { const rs = [1, 2, 3, 4, 5].map(s => run(k, target, s));
    const m = f => rs.reduce((a, r) => a + r[f], 0) / rs.length;
    out[k] = { reviewsPerDay: +m('perDay').toFixed(2), recallAtReview: +m('recall').toFixed(4), recallError: +Math.abs(m('recall') - target).toFixed(4), deckRecallEnd: +m('finalR').toFixed(4) }; });
  return out;
}
if (require.main === module) { const t = +process.argv[2] || 0.9; console.log(JSON.stringify(process.argv.includes('--questions') ? { target: t, questions: scoreQuestions(t) } : { target: t, ...score(t) }, null, 1)); }
// Questions: FSRS fed right/wrong only (right = Good, wrong = Again) vs the coach ladder, same learner.
function scoreQuestions(target, o) {
  const out = {};
  ['fsrs', 'ladder'].forEach(k => { const rs = [1, 2, 3, 4, 5].map(s => run(k, target, s, Object.assign({ binary: true }, o)));
    const m = f => rs.reduce((a, r) => a + r[f], 0) / rs.length;
    out[k] = { reviewsPerDay: +m('perDay').toFixed(2), recallAtReview: +m('recall').toFixed(4), recallError: +Math.abs(m('recall') - target).toFixed(4), bankRecallEnd: +m('finalR').toFixed(4) }; });
  return out;
}
module.exports = { run, score, scoreQuestions };
