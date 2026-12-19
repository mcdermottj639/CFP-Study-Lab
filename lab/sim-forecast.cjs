// Seeded check of the FP513 topic forecast: how far is each estimate from a simulated learner's TRUE chance of
// answering an unseen question in that module, and how often does "weakest module" point at the truly weakest one?
// The learner improves with practice, fades without it, and remembers answers to questions seen before (so repeats
// flatter the raw score). A model, not Jack's memory. Run: node lab/sim-forecast.cjs [--json] [--grid]
const F = require('../fp513-forecast.js');
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const sig = x => 1 / (1 + Math.exp(-x)), DAY = 86400000, T0 = Date.UTC(2026, 10, 17), MODS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
function world(seed, o) {
  o = Object.assign({ days: 75, bank: 38, perSession: 10, fade: 0.5 }, o);
  const R = rng(seed), norm = () => Math.sqrt(-2 * Math.log(R() || 1e-9)) * Math.cos(2 * Math.PI * R());
  const m = {}; MODS.forEach(k => { m[k] = { base: -0.6 + R(), gain: 0.8 + 1.2 * R(), k: 0, last: -1, qs: Array.from({ length: o.bank }, (_, i) => ({ key: 'm' + k + 'q' + i, d: 0.7 * norm(), seen: 0, lastSeen: -1 })) }; });
  const skill = (k, day) => { const x = m[k]; return x.base + x.gain * (1 - Math.exp(-x.k / 25)) - (x.last < 0 ? 0 : Math.min(2 * o.fade, o.fade * (day - x.last) / 30)); };
  const truth = (k, day) => m[k].qs.reduce((s, q) => s + sig(skill(k, day) - q.d), 0) / o.bank;   // unseen-question chance
  const attempts = [], snaps = [];
  for (let day = 0; day < o.days; day++) {
    if (day && day % 3 === 0) snaps.push({ now: T0 + day * DAY, n: attempts.length, truth: MODS.map(k => truth(k, day)) });
    if (R() > 0.8) continue;
    const cur = Math.min(9, 1 + Math.floor(day / 8)), k = R() < 0.6 ? cur : 1 + Math.floor(R() * cur), x = m[k];
    const order = x.qs.map((q, i) => [R(), i]).sort((a, b) => a[0] - b[0]).slice(0, o.perSession);
    order.forEach(([, i], j) => {
      const q = x.qs[i]; let p = sig(skill(k, day) - q.d);
      if (q.seen) p += (1 - p) * 0.6 * Math.pow(0.5, (day - q.lastSeen) / 30);
      attempts.push({ mod: 'FP513', src: 'mcq', questionKey: q.key, lo: 'LO ' + k + '.1.1', correct: R() < p ? 1 : 0, ts: T0 + day * DAY + 36000000 + j * 60000 });
      q.seen++; q.lastSeen = day; x.k++;
    });
    x.last = day;
  }
  return { attempts, snaps };
}
const EST = {
  'lifetime raw accuracy': (a, now) => { const per = {}; a.forEach(x => { if (x.ts > now) return; const k = +/(\d+)\./.exec(x.lo)[1], p = per[k] = per[k] || { n: 0, ok: 0 }; p.n++; p.ok += x.correct; }); return MODS.map(k => per[k] && per[k].n >= F.MIN ? { ok: true, p: per[k].ok / per[k].n } : { ok: false }); },
};
function variant(half, repeat, extra) { return (a, now) => F.forecast(a, now, null, MODS, Object.assign({ half, repeat }, extra)); }
function score(est, seeds, wo) {
  let err = 0, n = 0, hit = 0, regret = 0, picks = 0, cov = 0, slots = 0;
  for (let s = 1; s <= seeds; s++) {
    const w = world(s * 7919, wo);
    w.snaps.forEach(sn => {
      const rows = est(w.attempts.slice(0, sn.n), sn.now), ok = [];
      rows.forEach((r, i) => { slots++; if (r.ok) { cov++; err += Math.abs(r.p - sn.truth[i]); n++; ok.push(i); } });
      if (ok.length >= 2) { const pick = ok.slice().sort((x, y) => rows[x].p - rows[y].p)[0], best = Math.min(...ok.map(i => sn.truth[i])); picks++; regret += sn.truth[pick] - best; if (sn.truth[pick] - best < 0.02) hit++; }
    });
  }
  return { mae: +(err / n).toFixed(4), weakestHit: +(hit / picks).toFixed(3), regret: +(regret / picks).toFixed(4), measured: +(cov / slots).toFixed(3) };
}
if (require.main === module) {
  const SEEDS = 30, out = {};
  out['lifetime raw accuracy'] = score(EST['lifetime raw accuracy'], SEEDS);
  out['half 21, repeats full (Dec 17 build)'] = score(variant(21, 1), SEEDS);
  out['shipped defaults (half ' + F.HALF + ', repeat ' + F.REPEAT + ')'] = score(variant(F.HALF, F.REPEAT), SEEDS);
  if (process.argv.includes('--grid')) [7, 14, 21, 42].forEach(h => [1, 0.5, 0.25, 0.0001].forEach(r => { out['half ' + h + ' repeat ' + r] = score(variant(h, r), SEEDS); }));
  if (process.argv.includes('--json')) console.log(JSON.stringify(out)); else console.table(out);
}
module.exports = { world, score, variant };
