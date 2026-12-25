// End-to-end study simulation through the app's REAL coach (jsdom, simulated clock): the same learner, the same days and
// the same session length, once with the coach's own 1/3/7/14/30-day review dates and once with FSRS review dates.
// Every session is started with the Studio "Start coach" action and answered by clicking the coach's own buttons, so the
// question choice (due first, then missed, untested, new) is the app's, not a copy of it. Synthetic progress only.
//   NODE_PATH=<jsdom@26> node lab/sim-sessions.cjs [--days 54] [--minutes 10] [--seeds 6] [--target 0.9] [--memory fsrs|half] [--policies a,b] [--json]
// --policies picks which to run; the "above" count compares each with the first one listed.
// Learner: p(correct) = R + (1 - R) * reasoning. Reasoning = sigmoid(objective skill - question difficulty); skill grows with
// practice on the objective, new questions counting more than repeats (--transfer 0 switches that growth off). R = memory of
// a question already seen, from one of two models so the result does not lean on FSRS's own curve: "fsrs" (FSRS dynamics with
// perturbed parameters and a per-question spread) or "half" (a plain half-life that lengthens with spaced successes).
// A model, not Jack's memory.
const fs = require('node:fs'), path = require('node:path'), F = require('../fsrs-core.js');
process.env.TZ = process.env.TZ || 'America/New_York';
const root = path.resolve(__dirname, '..'), DAY = 86400000, T0 = new Date(2026, 11, 23, 19, 0, 0).getTime();
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const sig = (x) => 1 / (1 + Math.exp(-x));
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const WT = F.W.map((x, i) => (i >= 8 && i <= 10 ? x * 0.85 : x));

async function open(seed) {
  const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
  class Local extends ResourceLoader {
    fetch(url) {
      const p = new URL(url).pathname.slice(1);
      if (p === 'vendor/chart.umd.js') return Promise.resolve(Buffer.from('window.Chart=function(){this.destroy=function(){}};'));
      if (p === 'cfp-gist-sync.js' || p === 'cfp-review-sync.js') return Promise.resolve(Buffer.from('/* sync excluded */'));
      const f = path.resolve(root, p); return f.startsWith(root + path.sep) && fs.existsSync(f) ? Promise.resolve(fs.readFileSync(f)) : null;
    }
  }
  const errors = [], vc = new VirtualConsole(); vc.on('jsdomError', (e) => errors.push(e.message));
  const dom = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), { url: 'https://cfp.test/', runScripts: 'dangerously', resources: new Local(), pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
    w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {}; w.confirm = () => true;
    w.__now = T0; const R = rng(seed * 104729); w.Math.random = R;
    w.eval('(function(){var D=Date;function X(){var a=arguments;if(!new.target)return new D(window.__now).toString();return a.length?new D(...a):new D(window.__now);}X.prototype=D.prototype;X.now=function(){return window.__now;};X.parse=D.parse;X.UTC=D.UTC;window.Date=X;})()');
    w.localStorage.setItem('cfpStudyHome.v1', JSON.stringify({ cards: {}, attempts: [], misses: [], sessions: {}, mastery: {}, seen: {}, mcqDue: {}, newSeen: {}, modReady: {}, objChecked: {}, history: [], newPerDay: 0, examDate: '2027-03-10', goal: 30, courseDue: {}, coursePassed: { FP511: 1, FP512: 1 }, streak: 0 }));
  } });
  await new Promise((r) => dom.window.addEventListener('load', () => setTimeout(r, 10)));
  return { w: dom.window, errors, close: () => dom.window.close(), run: (s) => dom.window.eval(s) };
}
// FSRS due dates for the questions the coach is tracking: first answer of each local day, right = Good, wrong = Again.
function fsrsDates(attempts, reviews, target) {
  const day = (ts) => { const d = new Date(ts), p = (n) => (n < 10 ? '0' : '') + n; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const num = (s) => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY), str = (n) => new Date(n * DAY).toISOString().slice(0, 10);
  const mem = {};
  attempts.forEach((a) => { const k = a.questionKey, m = mem[k], d = day(a.ts); if (!reviews[k] || (m && m.last === d)) return;
    const n = F.next(m ? { s: m.s, d: m.d } : null, a.correct ? 3 : 1, m ? num(d) - num(m.last) : 0); mem[k] = { s: n.s, d: n.d, last: d }; });
  const out = {}; Object.keys(mem).forEach((k) => { out[k] = str(num(mem[k].last) + F.interval(mem[k].s, target)); }); return out;
}
// policy = review dates + question order: "ladder" | "fsrs" | "ladder+fresh" | "fsrs+fresh" (fresh = Settings → No early repeats).
async function life(policy, seed, o) {
  const app = await open(seed), w = app.w, useFsrs = /^fsrs/.test(policy); if (/fresh/.test(policy)) app.run('CFPLAB.set({ fresh: true })');
  const bank = JSON.parse(app.run("JSON.stringify(MCQ.filter(q => q.m === 'FP513').map(q => ({ k: mcqKey(q), lo: q.lo || '' })))"));
  const R = rng(seed * 7919), study = rng(seed * 31337), qs = {}, lo = {};
  bank.forEach((q) => { const r = rng(hash(q.k) ^ seed), n = Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r()); qs[q.k] = { lo: q.lo, d: 0.7 * n, spread: 0.6 + r(), seen: 0, last: 0 };
    if (!lo[q.lo]) lo[q.lo] = { base: -0.5 + 1.1 * rng(hash(q.lo) ^ seed)(), fresh: 0, again: 0 }; });
  const reason = (q) => { const l = lo[q.lo]; return sig(l.base + (o.transfer ? 1.4 * (1 - Math.exp(-(l.fresh + l.again / 3) / 4)) : 0) - q.d); };
  const recall = (q, day) => { if (!q.seen) return 0; const t = Math.max(0.3, day - q.last); return o.memory === 'half' ? Math.pow(0.5, t / q.h) : F.retrievability(t, q.s); };
  const p = (q, day) => { const r = recall(q, day); return r + (1 - r) * reason(q); };
  const learn = (q, ok, day) => { const t = day - q.last;
    if (o.memory === 'half') { if (!q.seen) q.h = (ok ? 5 : 3) * q.spread; else if (ok) q.h = Math.min(400, q.h * (1 + 1.6 * (1 - Math.pow(0.5, t / q.h)))); else q.h = Math.max(1.5, q.h * 0.6); }
    else if (!q.seen) { const x = F.next(null, ok ? 3 : 1, 0, WT); q.s = x.s * q.spread; q.dd = x.d; }
    else { const x = F.next({ s: q.s, d: q.dd }, ok ? 3 : 1, t, WT); q.s = x.s; q.dd = x.d; }
    if (q.seen) lo[q.lo].again++; else lo[q.lo].fresh++; q.seen++; q.last = day; };
  let answers = 0, repeats = 0, sessions = 0, reviewOk = 0, early = 0;
  const click = (sel) => { const e = w.document.querySelector('#coach ' + sel); if (!e) throw new Error('missing ' + sel); e.click(); };
  for (let day = 0; day < o.days; day++) {
    w.__now = T0 + day * DAY; if (study() > 0.8) continue;
    if (!app.run("StudyMetrics.action('coach', " + o.minutes + ')')) throw new Error('coach did not start');
    sessions++;
    for (let guard = 0; guard < 80 && app.run('!!S.coach.active'); guard++) {
      w.__now += 45000; const st = JSON.parse(app.run("(() => { const a = S.coach.active, s = a.steps[a.index]; const r = S.coach.reviews[s.originalKey]; return JSON.stringify({ type: s.type, k: s.originalKey, a: s.q && s.q.a, n: s.q && s.q.o.length, wait: !!(r && r.due > CFPCoachCore.day()) }); })()"));
      if (st.type === 'lesson') { click('[data-caction="lesson-reveal"]'); click('[data-caction="next"]'); continue; }
      if (st.type === 'case') { click('[data-caction="case-reveal"]'); click('[data-caction="case-done"]'); continue; }
      const q = qs[st.k], ok = q ? R() < p(q, day) : R() < 0.6;
      answers++; if (q && q.seen) { repeats++; if (ok) reviewOk++; if (st.wait) early++; }
      click('[data-caction="answer"][data-value="' + (ok ? st.a : (st.a + 1) % st.n) + '"]'); if (q) learn(q, ok, day);
      click('[data-caction="next"]');
    }
    if (useFsrs) { w.__fsrs = fsrsDates(JSON.parse(app.run('JSON.stringify(S.attempts.map(a => ({ questionKey: a.questionKey, correct: a.correct, ts: a.ts })))')), JSON.parse(app.run('JSON.stringify(S.coach.reviews)')), o.target);
      app.run('Object.keys(__fsrs).forEach(k => { if (S.coach.reviews[k]) S.coach.reviews[k].due = __fsrs[k]; })'); }
  }
  w.__now = T0 + o.days * DAY; const snap = JSON.parse(app.run('JSON.stringify(StudyMetrics.snapshot())')), all = Object.values(qs), seen = all.filter((q) => q.seen);
  const mean = (a, f) => a.reduce((s, x) => s + f(x), 0) / (a.length || 1);
  const out = { sessions, answers, distinct: seen.length, repeatShare: repeats / answers, earlyShare: early / answers, tried: snap.attempted, proficient: snap.proficient, recalled: snap.recalled, dueLeft: snap.dueFP513,
    reviewRight: repeats ? reviewOk / repeats : 0, seenRight: mean(seen, (q) => p(q, o.days)), examRight: mean(all, (q) => p(q, o.days)), errors: app.errors.length };
  if (o.keep) { out.attempts = JSON.parse(app.run("JSON.stringify(S.attempts.filter(a => a.mod === 'FP513').map(a => ({ mod: a.mod, questionKey: a.questionKey, correct: !!a.correct, ts: a.ts, src: a.src })))")); out.keyLo = {}; bank.forEach((q) => { if (q.lo) out.keyLo[q.k] = q.lo; }); out.t0 = T0; }
  app.close(); return out;
}
const POLICIES = (arg('policies', '') || 'ladder,fsrs,ladder+fresh,fsrs+fresh').split(',');
async function compare(o) {
  o = Object.assign({ days: 54, minutes: 10, seeds: 6, target: 0.9, memory: 'fsrs', transfer: 1 }, o); const res = {};
  for (const policy of POLICIES) { const rs = []; for (let s = 1; s <= o.seeds; s++) rs.push(await life(policy, s, o));
    res[policy] = {}; Object.keys(rs[0]).filter((k) => typeof rs[0][k] === 'number').forEach((k) => { res[policy][k] = +(rs.reduce((a, r) => a + r[k], 0) / rs.length).toFixed(3); }); res[policy].per = rs.map((r) => +r.examRight.toFixed(4)); }
  res.wins = {}; POLICIES.slice(1).forEach((k) => { res.wins[k] = res[k].per.filter((x, i) => x > res[POLICIES[0]].per[i]).length + ' of ' + o.seeds; }); return { options: o, ...res };
}
module.exports = { compare, life, fsrsDates };
if (require.main === module) compare({ days: +arg('days', 54), minutes: +arg('minutes', 10), seeds: +arg('seeds', 6), target: +arg('target', 0.9), memory: arg('memory', 'fsrs'), transfer: +arg('transfer', 1) }).then((r) => {
  if (process.argv.includes('--json')) return console.log(JSON.stringify(r));
  console.log(JSON.stringify(r.options)); const show = {}; POLICIES.forEach((k) => { const { per, errors, sessions, ...x } = r[k]; show[k] = x; }); console.table(show);
  console.log('exam-day score above today\'s app, learners: ' + JSON.stringify(r.wins) + ' · page errors ' + POLICIES.reduce((n, k) => n + r[k].errors, 0));
});
