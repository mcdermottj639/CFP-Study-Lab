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
  assert.ok(el.querySelector('.lab-row.weak .lab-m').textContent === 'M3');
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
