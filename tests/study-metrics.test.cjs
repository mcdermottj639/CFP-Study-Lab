// Dependency-free integration with the real coach, FP513 engine and course bank.
// All saved progress and previous-course examples in this fixture are synthetic.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const C = require('../coach-core.js');
const today = C.day();
const time = (d, h = 12) => new Date(C.addDay(today, d) + 'T' + h + ':00:00').getTime();
const prior = { m: 'FP512', d: 'C', t: 'Synthetic', q: 'synthetic-prior', o: ['a', 'b'], a: 0 };
const bank = [prior, ...JSON.parse(read('content/fp513.mcqs.json')), ...JSON.parse(read('content/fp513-calc.mcqs.json'))];
const moduleOf = q => /^(Integrated Case|Case Study Approach)$/.test(q.t) ? 9 : Number(q.lo?.[3]) || 1;
const key = q => q.g || q.q;
function app() {
  const coachElement = { insertAdjacentHTML() {} };
  const ctx = vm.createContext({
    document: { addEventListener() {}, getElementById: id => ({ fp5css: true, coach: coachElement })[id] },
    addEventListener() {}, setInterval() {}, setTimeout() {}, save() {}, toast() {}, studyFocus() {},
    location: {}, MCQ: bank, CARDS: [], DOMAINS: Array.from('ABCDEFGH', k => ({ k })),
    moduleOf, mcqKey: key, mcqFresh: q => q, focusTarget: () => ({ course: 'FP513' }),
    go: page => { ctx.page = page; }, mcqRunner: pool => { ctx.pool = pool; },
    CFPSearch: { open: (_, opts) => { ctx.search = opts; } },
    CFPCoachCore: C, S: { attempts: [], misses: [], coach: C.blank() }
  });
  ctx.window = ctx;
  for (const script of ['coach.js', 'fp513-course.js', 'study-metrics.js']) vm.runInContext(read(script), ctx);
  return ctx;
}
test('empty state, dashboard counts and redirects agree with the native course', () => {
  const w = app(), { snapshot, action } = w.StudyMetrics;
  const m = snapshot();
  assert.equal(m.ready, true);
  assert.equal(m.active, null);
  assert.equal(m.week.accuracy, null);
  assert.equal(m.examDays, null);
  assert.equal(m.total, 48);
  assert.equal(m.modules.length, 9);
  assert.equal(m.modules[8].total, bank.filter(x => moduleOf(x) === 9).length);
  assert.equal(m.questions, bank.length - 1);
  assert.equal(m.domains, 2);
  assert.equal(m.questionsTried, 0);
  for (const id of Object.keys(m.los)) {
    assert.ok(action('practice', id));
    assert.ok(w.pool.length && w.pool.every(q => q.lo === 'LO ' + id));
    assert.ok(action('read', id));
    assert.equal(w.location.href, 'apps/fp513-reading.html#lo-' + id);
  }
  assert.ok(action('practice', 9));
  assert.equal(w.pool.length, m.modules[8].total);
  assert.equal(action('practice', 'invalid'), false);
  assert.equal(action('retry', 0), false);
  assert.equal(action('retry', bank.length), false);
  assert.ok(action('saved'));
  assert.equal(w.search.view, 'saved');
  w.FP513COURSE = undefined;
  assert.equal(snapshot().ready, false);
});

test('private information stays in the parent, reads are pure and snapshot follows merged state', () => {
  const w = app(), { snapshot, action } = w.StudyMetrics;
  const q = bank.find(x => x.g), marker = 'private-fixture-value';
  w.S.stuckQs = [{ id: 'one', text: marker }, { id: 'deleted', note: marker }];
  w.S.stuckDel = { deleted: time(0) };
  w.S.courseDue = { FP513: C.addDay(today, 4) };
  w.S.examDate = C.addDay(today, 8);
  w.S.lastStudy = C.addDay(today, -1);
  w.S.streak = 6;
  w.S.misses = [-1, 0].map(d => ({ g: q.g, q: marker, ts: time(d), mod: 'FP513' }));
  w.S.attempts = [-1, 0].map(d => ({ questionKey: q.g, correct: 0, ts: time(d), mod: 'FP513' }));
  w.S.coach.active = { minutes: 25, focus: { course: 'FP513' }, paused: true, steps: [{ draft: marker }] };
  w.S.coach.completed = { first: { day: today }, second: { day: today } };
  w.S.coach.time = { a: { day: today, ms: 120000 }, b: { day: today, ms: 60000 } };
  const before = JSON.stringify(w.S);
  const m = snapshot();
  assert.equal(JSON.stringify(w.S), before);
  assert.equal(JSON.stringify(m).includes(marker), false);
  assert.equal(JSON.stringify(m).includes(q.g), false);
  assert.equal(m.saved, 1);
  assert.equal(m.active.minutes, 25);
  assert.equal(m.daysLeft, 4);
  assert.equal(m.examDays, 8);
  assert.equal(m.week.streak, 6);
  assert.equal(m.week.days, 1);
  assert.equal(m.week.minutes, 3);
  assert.equal(m.week.daily[C.gap(C.week(today), today)], 3);
  assert.equal(m.misses, 2);
  assert.equal(m.questionsTried, 1);
  assert.equal(m.recent.length, 1);
  assert.equal(m.recent[0].count, 2);
  assert.equal(m.los[m.recent[0].id].misses[0].index, m.recent[0].index);
  assert.ok(action('retry', m.recent[0].index));
  assert.equal(w.pool.length, 1);
  assert.ok(w.pool[0] === q);
  w.S = { ...w.S, stuckQs: [], attempts: [], coach: C.merge(w.S.coach, C.blank()) };
  assert.equal(snapshot().saved, 0);
  assert.equal(snapshot().attempted, 0);
});

test('proficiency, later-day recall and first-attempt history use distinct evidence', () => {
  const w = app(), { snapshot } = w.StudyMetrics;
  const [x, y] = bank.filter(q => q.lo === 'LO 1.1.1');
  const attempt = (q, d, h, correct) => ({ mod: 'FP513', ts: time(d, h), src: 'coach', questionKey: key(q), correct });
  w.S.attempts = [attempt(x, -1, 12, 0), attempt(x, -1, 13, 1), attempt(x, -1, 14, 1)];
  assert.equal(snapshot().proficient, 0);
  w.S.attempts.push(attempt(y, -1, 15, 1), attempt(x, -1, 16, 1));
  assert.equal(snapshot().proficient, 1);
  assert.equal(snapshot().recalled, 0);
  w.S.attempts.push(attempt(x, 0, 12, 1), attempt(x, 0, 13, 0));
  const m = snapshot(), total = k => m.trend.reduce((n, row) => n + row[k], 0);
  assert.equal(m.recalled, 1);
  assert.equal(m.proficient, 0);
  assert.equal(total('first'), 2);
  assert.equal(total('firstOk'), 1);
  assert.equal(total('delayed'), 1);
  assert.equal(total('delayedOk'), 1);
  w.S.attempts = [attempt(x, -60, 12, 1), attempt(x, 0, 12, 1)];
  assert.equal(snapshot().trend[5].first, 0);
  assert.equal(snapshot().trend[5].delayed, 1);
});

test('guided launch respects selected objective and the native mixed review, pause and parking policies', () => {
  const w = app(), { snapshot, action } = w.StudyMetrics;
  w.FP513COURSE.select({ lo: 'LO 4.1.1' });
  w.S.coach.settings.minutes = 25;
  w.S.coach.reviews[prior.q] = { course: prior.m, due: today };
  const m = snapshot();
  assert.equal(m.due, 1);
  assert.equal(m.dueFP513, 0);
  assert.equal(m.focus.id, '4.1.1');
  assert.ok(action('coach', m.week.sessionMinutes));
  const started = w.S.coach.active;
  assert.equal(started.focus.lo, 'LO 4.1.1');
  assert.equal(started.steps[0].q.lo, started.focus.lo);
  assert.equal(started.minutes, 25);
  started.paused = true;
  assert.ok(action('resume'));
  assert.equal(started.paused, false);
  assert.ok(action('mixed', 3));
  assert.equal(w.S.coach.active.steps[0].q.m, 'FP512');
  assert.equal(snapshot().active.course, 'mixed');
  assert.ok(action('coach', 10));
  assert.ok(w.S.coach.active === started);
  assert.equal(w.S.coach.settings.minutes, 25);
});
