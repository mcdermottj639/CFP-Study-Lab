/* Study lab wiring (lab/study): FP513 topic forecast on Today, weakest-module start, FSRS switch. jsdom@26. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
const root = path.resolve(__dirname, '..');
const opened = []; test.after(() => opened.forEach((d) => d.window.close()));
class Local extends ResourceLoader {
  fetch(url) {
    const p = new URL(url).pathname.slice(1);
    if (p === 'vendor/chart.umd.js') return Promise.resolve(Buffer.from('window.Chart=function(){this.destroy=function(){}};'));
    if (p === 'cfp-gist-sync.js') return Promise.resolve(Buffer.from('/* sync excluded */'));
    const f = path.resolve(root, p); return f.startsWith(root + path.sep) && fs.existsSync(f) ? Promise.resolve(fs.readFileSync(f)) : null;
  }
}
async function open(saved, extra) {
  const errors = [], vc = new VirtualConsole(); vc.on('jsdomError', (e) => errors.push(e.message));
  const dom = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), { url: 'https://cfp.test/', runScripts: 'dangerously', resources: new Local(), pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
    w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {}; w.confirm = () => true; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
    if (saved) w.localStorage.setItem('cfpStudyHome.v1', saved);
    Object.keys(extra || {}).forEach((k) => w.localStorage.setItem(k, extra[k]));
  } });
  opened.push(dom);
  await new Promise((r) => dom.window.addEventListener('load', () => setTimeout(r, 15)));
  return { w: dom.window, errors, eval: (s) => dom.window.eval(s), $: (s) => dom.window.document.querySelector(s), ls: (k) => dom.window.localStorage.getItem(k) };
}
const CARDS0 = { c0: { ease: 2.5, reps: 3, intj: 6, due: '2026-12-01' }, c578: { ease: 2.1, reps: 1, flag: true } };
const LEGACY = JSON.stringify({ cards: CARDS0, attempts: [{ mod: 'FP512', domain: 'C', topic: 'Risk Principles', correct: 1, ts: 1790000000000, src: 'mcq', questionKey: 'x' }],
  misses: [], sessions: { '2026-10-01': 4 }, mastery: { FP512: { n: 10, c: 8 } }, seen: { FP512: { 'q:x': 1 } }, mcqDue: {}, newSeen: {}, modReady: {}, objChecked: {}, history: [],
  newPerDay: 0, examDate: '2027-03-10', goal: 30, courseDue: { FP512: '2026-11-01' }, coursePassed: {}, lastStudy: '2026-10-01', streak: 2 });
// Real-shaped answers (no lo field, like the app's own quiz/coach records): n questions of a module, the first `right` correct.
const SEED = `window.seed = (mod, n, right) => { const qs = MCQ.filter(q => q.m === 'FP513' && moduleOf(q) === mod).slice(0, n);
  qs.forEach((q, i) => S.attempts.push({ mod: 'FP513', domain: q.d, topic: q.t, correct: i < right ? 1 : 0, conf: null, ts: Date.now() - 3600000, src: 'mcq', questionKey: mcqKey(q) })); return qs.length; };`;

test('lab is off by default: forecast card says not enough data, no FSRS filter, saved cards untouched', async () => {
  const a = await open(LEGACY);
  assert.deepEqual(a.errors, []);
  const el = a.$('#labForecast'); assert.ok(el, 'forecast card on Today');
  assert.equal(el.querySelectorAll('.lab-row').length, 9);
  assert.match(el.textContent, /Not enough answers yet/); assert.match(el.textContent, /not enough data \(0\)/); assert.match(el.textContent, /0 of 9 modules measured/);
  assert.doesNotMatch(el.textContent, /NaN|undefined/);
  assert.deepEqual(JSON.parse(a.eval('JSON.stringify(CFPLAB.cfg())')), { fsrs: false, weak: false, target: 0.9 });
  assert.equal(a.$('#studySession option[value="due"]'), null);
  assert.deepEqual(JSON.parse(a.eval('JSON.stringify(S.cards)')), CARDS0);
  assert.equal(a.ls('cfp:lab:v1'), null); assert.equal(a.ls('cfp:lab:fsrs:v1'), null);
});

test('every FP513 question key maps to a module 1-9, so real answers (no lo field) reach the forecast', async () => {
  const a = await open(LEGACY);
  const r = a.eval(`(() => { const km = CFPLAB.keyMod(), qs = MCQ.filter(q => q.m === 'FP513'); const mods = {}; let miss = 0;
    qs.forEach(q => { const m = km[mcqKey(q)]; if (m >= 1 && m <= 9) mods[m] = 1; else miss++; }); return { n: qs.length, miss, mods: Object.keys(mods).length }; })()`);
  assert.ok(r.n >= 300); assert.equal(r.miss, 0); assert.equal(r.mods, 9);
});

test('forecast from real-shaped answers: weakest module named, thin module flagged, Start launches that module', async () => {
  const a = await open(LEGACY); a.eval(SEED);
  a.eval('seed(3, 20, 9); seed(4, 20, 16); seed(9, 12, 10); seed(2, 5, 5); save(); go("dash")');
  const rows = a.eval('JSON.stringify(CFPLAB.forecast())'), r = JSON.parse(rows);
  assert.equal(r[2].ok, true); assert.equal(r[3].ok, true); assert.equal(r[8].ok, true, 'integrated case counts as Module 9');
  assert.equal(r[1].label, 'not enough data (5)'); assert.ok(r[2].p < r[3].p);
  const el = a.$('#labForecast');
  assert.match(el.textContent, /Weakest: Module 3 · \d+%/); assert.match(el.textContent, /3 of 9 modules measured/);
  assert.ok(el.querySelector('.lab-mod.weak .lab-m').textContent === 'M3');
  el.querySelector('[data-lab="start"]').click();
  assert.equal(a.eval('S.coach.active.focus.course'), 'FP513'); assert.equal(a.eval('+S.coach.active.focus.mod'), 3);
  assert.ok(a.eval('S.coach.active.steps.filter(x => x.q).every(x => x.q.m === "FP513")'));
  assert.deepEqual(a.errors, []);
});

test('weakest-start is opt-in for Continue learning and never overrides a hand-picked objective', async () => {
  const a = await open(LEGACY); a.eval(SEED);
  a.eval('seed(6, 20, 8); seed(1, 20, 18); save(); go("dash")');
  a.$('#fp513Today [data-fp5="continue"]').click();
  const before = a.eval('+S.coach.active.focus.mod'); assert.notEqual(before, 6, 'off: the course sequence decides');
  a.eval('CFPLAB.set({ weak: true }); go("dash")');
  a.eval('CFPCoach.launch(10, null, { course: "FP513", mod: ' + before + ' }, true)');
  assert.equal(a.eval('+S.coach.active.focus.mod'), 6, 'on: weakest measured module');
  a.eval(`go("dash"); FP513COURSE.select({ lo: 'LO 2.1.1' })`);
  a.eval('CFPCoach.launch(10, null, { course: "FP513", mod: 2, lo: "LO 2.1.1" }, true)');
  assert.equal(a.eval('S.coach.active.focus.lo'), 'LO 2.1.1');
  a.eval('CFPCoach.launch(10, null, { course: "FP512", mod: 1 }, true)'); assert.equal(a.eval('S.coach.active.focus.course'), 'FP512');
});

test('FSRS switch: SM-2 result is identical on or off, lab memory is separate, switching off loses nothing', async () => {
  const off = await open(LEGACY), on = await open(LEGACY, { 'cfp:lab:v1': JSON.stringify({ fsrs: true, target: 0.9 }) });
  [off, on].forEach((x) => x.eval('gradeCard(5,2); gradeCard(5,2); gradeCard(6,0); gradeCard(7,3); gradeCard(0,1)'));
  assert.equal(on.eval('JSON.stringify(S.cards)'), off.eval('JSON.stringify(S.cards)'), 'the current scheduler writes the same thing either way');
  assert.deepEqual(Object.keys(JSON.parse(on.eval('JSON.stringify(S.cards.c5)'))).sort(), ['due', 'ease', 'intj', 'lapses', 'last', 'reps']);
  assert.equal(off.ls('cfp:lab:fsrs:v1'), null, 'off writes no lab memory');
  const mem = JSON.parse(on.ls('cfp:lab:fsrs:v1'));
  assert.deepEqual(Object.keys(mem).sort(), ['c0', 'c5', 'c6', 'c7']); assert.ok(mem.c7.s > mem.c5.s && mem.c5.s > mem.c6.s, 'Easy > Good > Again stability');
  assert.ok(on.$('#studySession option[value="due"]'), 'Due filter offered');
  // a card last graded 30 days ago with a 6-day interval is due; one graded today is not
  on.eval(`(() => { const d = new Date(Date.now() - 30 * 86400000), p = n => (n < 10 ? '0' : '') + n; S.cards.c9 = { ease: 2.5, intj: 6, reps: 2, lapses: 0, due: 'x', last: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) }; })()`);
  const t = on.eval('(() => { const f = CFPLAB.dueTest(); return [f(9), f(5), f(578), f(400)]; })()');
  assert.deepEqual(Array.from(t), [true, false, false, false]);
  const w95 = on.eval('CFPLAB.workload(0.95).fsrsPerDay'), w80 = on.eval('CFPLAB.workload(0.8).fsrsPerDay'); assert.ok(w95 > w80, 'a higher target asks for more reviews');
  const cards = on.eval('JSON.stringify(S.cards)');
  on.eval('CFPLAB.set({ fsrs: false })');
  assert.equal(on.$('#studySession option[value="due"]'), null); assert.equal(on.eval('CFPLAB.dueTest()'), null);
  assert.equal(on.eval('JSON.stringify(S.cards)'), cards);
  assert.deepEqual(on.errors.concat(off.errors), []);
});

test('Due filter builds the flashcard deck from FSRS-due cards only; Settings shows the controls', async () => {
  const a = await open(LEGACY, { 'cfp:lab:v1': JSON.stringify({ fsrs: true, target: 0.9 }) });
  a.eval(`(() => { const d = new Date(Date.now() - 40 * 86400000), p = n => (n < 10 ? '0' : '') + n, last = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    [600, 601, 602].forEach(i => { S.cards['c' + i] = { ease: 2.5, intj: 6, reps: 2, lapses: 0, due: 'x', last: last }; }); gradeCard(603, 2); save(); })()`);
  a.eval('go("study"); document.getElementById("studyModule").value = CARDS[600].m; document.getElementById("studyMode").value = "flash"; document.getElementById("studySession").value = "due"; document.getElementById("startBtn").click()');
  const ids = JSON.parse(a.ls('cfpFlashSession')).ids.slice().sort();
  assert.deepEqual(ids, [600, 601, 602]);
  a.eval('go("mobile")');
  const box = a.$('#labSettings'); assert.ok(box); assert.ok(box.querySelector('#labFsrs').checked); assert.equal(box.querySelector('#labTarget').value, '0.9');
  assert.match(box.querySelector('#labStat').textContent, /graded cards · due today: 3 FSRS at 90%/);
  box.querySelector('#labTarget').value = '0.8'; box.querySelector('#labTarget').dispatchEvent(new a.w.Event('change', { bubbles: true }));
  assert.equal(a.eval('CFPLAB.cfg().target'), 0.8); assert.match(a.$('#labStat').textContent, /FSRS at 80%/);
  assert.deepEqual(a.errors, []);
});

const SEED_LO = `window.seedLo = (lo, n, right, ageDays) => { const qs = MCQ.filter(q => q.m === 'FP513' && q.lo === lo && moduleOf(q) !== 9).slice(0, n);
  qs.forEach((q, i) => S.attempts.push({ mod: 'FP513', domain: q.d, topic: q.t, correct: i < right ? 1 : 0, conf: null, ts: Date.now() - (ageDays || 0) * 86400000 - 3600000, src: 'mcq', questionKey: mcqKey(q) })); return qs.length; };`;

test('objective forecast: all 48 objectives reachable from question keys; weakest objective shown and started', async () => {
  const a = await open(LEGACY); a.eval(SEED_LO);
  const cov = a.eval(`(() => { const kl = CFPLAB.keyLo(), ids = {}; Object.keys(kl).forEach(k => ids[kl[k]] = 1); const los = CFPLAB.forecastLO();
    return { los: los.length, reach: los.filter(l => ids[l.id]).length, titled: los.filter(l => l.title && l.mod >= 1 && l.mod <= 8).length }; })()`);
  assert.equal(cov.los, 48); assert.equal(cov.reach, 48); assert.equal(cov.titled, 48);
  const los = a.eval(`JSON.stringify(FP513COURSE.LOS.filter(l => (l.mod || l[1]) === 4).map(l => l.id || l[0]))`), [l1, l2] = JSON.parse(los);
  const n1 = a.eval(`seedLo(${JSON.stringify(l1)}, 6, 1)`), n2 = a.eval(`seedLo(${JSON.stringify(l2)}, 6, 6)`);
  assert.ok(n1 >= 4 && n2 >= 4, 'fixture has enough questions per objective');
  a.eval('save(); go("dash")');
  const before = a.eval('JSON.stringify(S)'); a.eval('CFPLAB.render()');
  const el = a.$('#labForecast');
  assert.match(el.querySelector('#labWeakLo').textContent, new RegExp('Weakest objective: ' + l1.replace(/\./g, '\\.')));
  assert.equal(el.querySelectorAll('.lab-mod').length, 9); assert.equal(el.querySelectorAll('.lab-lo').length, 48);
  assert.equal(el.querySelector('.lab-mod[data-mod="4"] .lab-lo.weak .lab-n b').textContent, l1.replace(/^LO /, ''));
  assert.match(el.querySelector('#labCover').textContent, /1 of 9 modules measured · 2 of 48 objectives/);
  assert.match(el.querySelector('.lab-mod[data-mod="9"]').textContent, /no objectives of its own/);
  assert.doesNotMatch(el.textContent, /NaN|undefined/);
  assert.equal(a.eval('JSON.stringify(S)'), before, 'rendering the forecast writes nothing to saved progress');
  el.querySelector('[data-lab="start"]').click();
  assert.equal(a.eval('+S.coach.active.focus.mod'), 4); assert.equal(a.eval('S.coach.active.focus.lo'), l1);
  assert.equal(a.eval('S.coach.active.steps.filter(x => x.q)[0].q.lo'), l1, 'the session opens on the weakest objective');
  assert.deepEqual(a.errors, []);
});

test('trend: a module that improved over the last week shows the change; no change is invented without history', async () => {
  const a = await open(LEGACY); a.eval(SEED);
  a.eval(`(() => { const qs = MCQ.filter(q => q.m === 'FP513' && moduleOf(q) === 2).slice(0, 30), at = (q, ok, d) => S.attempts.push({ mod: 'FP513', correct: ok, ts: Date.now() - d * 86400000, src: 'mcq', questionKey: mcqKey(q) });
    qs.slice(0, 15).forEach((q, i) => at(q, i < 5 ? 1 : 0, 10)); qs.slice(15).forEach(q => at(q, 1, 1)); seed(5, 12, 9); save(); go("dash"); })()`);
  const t = JSON.parse(a.eval('JSON.stringify(CFPLAB.trend())'));
  assert.ok(t[1].delta > 0.1); assert.equal(t[4].delta, null);
  assert.match(a.$('#labForecast .lab-mod[data-mod="2"] .lab-d.up').textContent, /▲ \+\d+/);
  assert.equal(a.$('#labForecast .lab-mod[data-mod="5"] .lab-d'), null);
});

test('FSRS on: Today shows the due count and Review starts a deck of exactly the due cards; off shows nothing', async () => {
  const off = await open(LEGACY); assert.equal(off.$('#labForecast .lab-due'), null);
  const a = await open(LEGACY, { 'cfp:lab:v1': JSON.stringify({ fsrs: true, target: 0.9 }) });
  a.eval(`(() => { const d = new Date(Date.now() - 40 * 86400000), p = n => (n < 10 ? '0' : '') + n, last = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    [10, 300, 601].forEach(i => { S.cards['c' + i] = { ease: 2.5, intj: 6, reps: 2, lapses: 0, due: 'x', last: last }; }); gradeCard(603, 2); save(); go("dash"); })()`);
  const due = a.$('#labForecast .lab-due'); assert.ok(due); assert.match(due.textContent, /3 flashcards due for review · FSRS at 90% recall, 4 graded/);
  const cards = a.eval('JSON.stringify(S.cards)');
  due.querySelector('[data-lab="due"]').click();
  assert.deepEqual(JSON.parse(a.ls('cfpFlashSession')).ids.slice().sort((x, y) => x - y), [10, 300, 601]);
  assert.equal(a.eval('JSON.stringify(S.cards)'), cards);
  assert.deepEqual(a.errors.concat(off.errors), []);
});

test('time away: a measured module untouched for 14+ days is flagged; a fresh one is not; the estimate itself is unchanged', async () => {
  const a = await open(LEGACY); a.eval(SEED);
  a.eval(`seed(3, 12, 9); S.attempts.forEach(x => { if (x.mod === 'FP513') x.ts = Date.now() - 20 * 86400000; }); seed(4, 12, 9); save(); go("dash")`);
  const r = JSON.parse(a.eval('JSON.stringify(CFPLAB.forecast())'));
  assert.equal(r[2].idle, 20); assert.equal(r[3].idle, 0);
  assert.match(a.$('#labForecast .lab-mod[data-mod="3"] .lab-idle').textContent, /20d ago/);
  assert.match(a.$('#labForecast .lab-mod[data-mod="3"] .lab-stale').textContent, /20 days ago/);
  assert.equal(a.$('#labForecast .lab-mod[data-mod="4"] .lab-idle'), null);
  assert.deepEqual(a.errors, []);
});

test('quiz-question comparison: FSRS vs the coach ladder from saved answers, shown only with FSRS on, and nothing is written', async () => {
  const mk = `(() => { const qs = MCQ.filter(q => q.m === 'FP513').slice(0, 6), D = 86400000, now = Date.now();
    S.coach = S.coach || {}; S.coach.reviews = S.coach.reviews || {};
    const p = n => (n < 10 ? '0' : '') + n, day = t => { const d = new Date(t); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
    qs.forEach((q, i) => { const k = mcqKey(q), old = i < 3;
      S.attempts.push({ mod: 'FP513', correct: 1, ts: now - (old ? 60 : 2) * D, src: 'mcq', questionKey: k });
      S.attempts.push({ mod: 'FP513', correct: 0, ts: now - (old ? 60 : 2) * D + 60000, src: 'mcq', questionKey: k });   // same-day retry: ignored
      S.coach.reviews[k] = { qKey: k, course: 'FP513', step: old ? 0 : 4, due: day(now + (old ? -59 : 28) * D), lastDay: day(now - (old ? 60 : 2) * D) }; });
    S.coach.reviews.orphan = { qKey: 'orphan', course: 'FP513', step: 0, due: day(now) };
    save(); return JSON.stringify(CFPLAB.questionWorkload(0.9)); })()`;
  const a = await open(LEGACY, { 'cfp:lab:v1': JSON.stringify({ fsrs: true, target: 0.9 }) });
  const x = JSON.parse(a.eval(mk));
  assert.equal(x.tracked, 7); assert.equal(x.replayed, 6); assert.equal(x.fsrsDue, 3); assert.equal(x.ladderDue, 3);
  assert.ok(x.fsrsPerDay < x.ladderPerDay); assert.ok(x.recall > 0 && x.recall < 1);
  const snap = a.eval('JSON.stringify(S)'); a.eval('go("mobile")');
  assert.match(a.$('#labQStat').textContent, /Quiz questions, comparison only: 6 tracked · due today 3 by FSRS \(coach ladder 3\)/);
  assert.match(a.$('#labQStat').textContent, /still follow the coach ladder/);
  assert.equal(a.eval('JSON.stringify(S)'), snap);
  const off = await open(LEGACY); off.eval(mk); off.eval('go("mobile")');
  assert.equal(off.$('#labQStat'), null);
  assert.deepEqual(a.errors.concat(off.errors), []);
});

test('Studio snapshot: weakest module as numbers only; switch off leaves the course focus alone, on moves it; labweak starts there', async () => {
  const a = await open(LEGACY);
  assert.equal(a.eval('StudyMetrics.snapshot().lab.weak'), null, 'nothing measured: no row');
  a.eval(SEED); a.eval('seed(6, 20, 8); seed(1, 20, 18); save()');
  const off = JSON.parse(a.eval('JSON.stringify(StudyMetrics.snapshot())'));
  assert.equal(off.lab.weak.mod, 6); assert.equal(off.lab.weak.pct, Math.round(a.eval('CFPLAB.forecast().filter(r => r.mod === 6)[0].p') * 100));
  assert.equal(off.lab.measured, 2); assert.equal(off.lab.total, 9); assert.equal(off.lab.on, false); assert.equal(off.lab.weak.delta, null);
  assert.notEqual(off.focus.mod, 6, 'off: the course recommendation stays'); assert.ok(!off.focus.lab);
  const keys = a.eval('S.attempts.map(x => x.questionKey).filter(k => k && k.length > 12)');
  keys.forEach((k) => assert.ok(!JSON.stringify(off.lab).includes(k), 'no question keys leave the app'));
  const before = a.eval('JSON.stringify(S)');
  a.eval('CFPLAB.set({ weak: true })');
  const on = JSON.parse(a.eval('JSON.stringify(StudyMetrics.snapshot())'));
  assert.equal(on.focus.mod, 6); assert.equal(on.focus.lab, true); assert.match(String(on.focus.id), /^6\.\d+\.\d+$/);
  assert.equal(a.eval('JSON.stringify(S)'), before, 'reading the snapshot writes nothing');
  a.eval(`FP513COURSE.select({ lo: 'LO 2.1.1' })`);
  assert.equal(JSON.parse(a.eval('JSON.stringify(StudyMetrics.snapshot().focus)')).mod, 2, 'a hand pick wins');
  a.eval(`localStorage.removeItem('cfp:fp513-sel'); CFPLAB.set({ weak: false })`);
  assert.equal(a.eval('StudyMetrics.action("labweak")'), true);
  assert.equal(a.eval('S.coach.active.focus.course'), 'FP513'); assert.equal(a.eval('+S.coach.active.focus.mod'), 6);
  assert.ok(!a.eval('StudyMetrics.snapshot().focus.lab'), 'an active session is never re-pointed');
  assert.deepEqual(a.errors, []);
});

test('trend chip needs new answers in the last 7 days: old answers alone show no change', async () => {
  const a = await open(LEGACY); a.eval(SEED);
  a.eval('seed(4, 20, 9); S.attempts.forEach(x => { if (x.mod === "FP513") x.ts = Date.now() - 20 * 86400000; }); save(); go("dash")');
  const t = JSON.parse(a.eval('JSON.stringify(CFPLAB.trend().filter(r => r.mod === 4)[0])'));
  assert.equal(t.added, 0);
  assert.equal(a.$('#labForecast .lab-mod[data-mod="4"] .lab-d'), null); assert.doesNotMatch(a.$('#labForecast .lab-top').textContent, /in 7 days/);
  assert.equal(a.eval('StudyMetrics.snapshot().lab.weak.delta'), null);
});

test('Studio headline: weakest module is on the first screen (second button, or a note when it is the headline module)', () => {
  const vm = require('node:vm'), src = fs.readFileSync(path.join(__dirname, '..', 'study-home.js'), 'utf8');
  const from = src.indexOf('function homeHero('), to = src.indexOf('\nfunction ', from + 10);
  assert.ok(from > 0 && to > from);
  const ctx = vm.createContext({ resume: '', id: '', trial: 0, art: '', studyPrompts: { '1.3.1': 'P1', '6.1.2': 'P6' }, topics: { '1.3.1': 'T1', '6.1.2': 'T6' },
    homeNum: (n) => String(n), homeFraction: (a, b) => a + '/' + b, esc: (s) => String(s).replaceAll('"', '&quot;'), go: (k) => k,
    B: (t, a, c = 'btn', i = '', attrs = '') => `<button class="${c}" onclick="${a}" ${attrs}>${t}</button>` });
  vm.runInContext(src.slice(from, to), ctx);
  const d = (mod, lab, extra) => Object.assign({ ready: true, focus: { id: mod === 6 ? '6.1.2' : '1.3.1', mod }, los: {}, week: { sessionMinutes: 10 }, lab }, extra);
  const weak = { mod: 6, pct: 43, name: 'Risk "x"', delta: -5 };
  const other = ctx.homeHero(d(1, { weak }));
  assert.match(other, /class="hpWeak" onclick="native\('labweak'\)"/);
  assert.match(other, /Weakest: M6 · 43% ▼ −5 · Start there/);
  assert.ok(!other.includes('Risk "x"'), 'module name is escaped in the title');
  const same = ctx.homeHero(d(6, { weak }));
  assert.ok(!same.includes('hpWeak'));
  assert.match(same, /Module 6 · Topic 6\.1\.2 · Weakest · 43%/);
  const none = ctx.homeHero(d(1, undefined)), thin = ctx.homeHero(d(1, { weak: null }));
  assert.ok(!none.includes('Weakest') && !thin.includes('Weakest'), 'no lab data: headline unchanged');
  const active = ctx.homeHero(d(1, { weak }, { active: { course: 'FP513' } }));
  assert.ok(!active.includes('Weakest'), 'a saved session keeps its Resume headline');
});
