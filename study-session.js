// Same-origin bridge. The production engine owns its own records.
// The only persistent writes here belong to extra exercises on this device.
const journalKey = 'cfp:studio:journal:v1',
  saveKey = 'cfp:studio:stars:v1',
  sessionKey = 'cfp:studio:v1';
const validK = (k) => typeof k === 'string' && (Object.hasOwn(bank, k) || /^drill[0-5]$/.test(k));
const uid = () =>
  globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
const host = () => (parent !== window ? parent.StudyShell : null);
const data = () => parent.StudyMetrics?.snapshot() || { ready: false };
const studioVisible = () => !document.hidden && (parent === window || !!host()?.isOpen());
let routing = false,
  started = false,
  noticeTimer,
  restorePoint = null;
function notice(t) {
  const n = $('#notice');
  n.textContent = t;
  n.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (n.hidden = true), 4500);
}
function getRecord(key, empty) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? empty;
  } catch {
    return empty;
  }
}
function putRecord(key, v) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
    return true;
  } catch {
    notice('Unable to save extra practice on this device. Keep this page open to continue.');
    return false;
  }
}
function asList(k) {
  const v = getRecord(k, []);
  return Array.isArray(v) ? v : [];
}
function loadBookmarks() {
  marked = new Set(asList(saveKey).filter(validK));
}
function saveBookmarks(k) {
  const stars = new Set(asList(saveKey).filter(validK));
  marked.has(k) ? stars.add(k) : stars.delete(k);
  if (putRecord(saveKey, [...stars])) marked = stars;
}
function restoreItem({ k, choice, conf, at, uid: key } = {}) {
  if (
    !validK(k) ||
    !Number.isInteger(choice) ||
    choice < 0 ||
    !Number.isInteger(conf) ||
    conf < -1 ||
    conf > 2 ||
    !Number.isFinite(at) ||
    typeof key !== 'string'
  )
    return;
  const item = { k, choice, conf, at, uid: key };
  if (k.startsWith('drill')) {
    const p = problem(+k.slice(5));
    if (choice >= p.opts.length) return;
    return {
      ...item,
      hit: choice === p.right,
      picked: money(p.opts[choice][0]),
      correct: money(p.v),
      label: p.opts[choice][1],
    };
  }
  const q = bank[k];
  if (choice >= q.answers.length) return;
  return {
    ...item,
    hit: choice === q.correct,
    picked: q.answers[choice],
    correct: q.answers[q.correct],
    label: '',
  };
}
function mergeJournal() {
  const rows = new Map(historyLog.map((x) => [x.uid, x]));
  for (const raw of asList(journalKey)) {
    if (!raw || rows.has(raw.uid)) continue;
    const row = restoreItem(raw);
    if (row) rows.set(row.uid, row);
  }
  historyLog = [...rows.values()].sort((a, b) => b.at - a.at);
  responses = {};
  for (const x of historyLog) if (Object.hasOwn(bank, x.k) && !responses[x.k]) responses[x.k] = { hit: x.hit };
}
function writeLog() {
  mergeJournal();
  putRecord(
    journalKey,
    historyLog.map(({ k, choice, conf, at, uid }) => ({ k, choice, conf, at, uid })),
  );
}
function positions() {
  return [scrollY, $('#left').scrollTop, $('#right').scrollTop];
}
function persistSession() {
  if (!started || !studioVisible()) return;
  const pos = positions();
  const draft = {
    page,
    resume,
    mode,
    mod,
    id,
    selection,
    checked,
    confidence,
    session,
    trial,
    answer,
    certainty,
    feedback,
    step,
    fix,
    caseno,
    showReply,
    reply,
    rubrics,
    checkSet,
    models,
    predict,
    scratch,
    pos,
  };
  putRecord(sessionKey, draft);
}
function bounded(x, lo, hi, init) {
  return Number.isInteger(x) && x >= lo && x <= hi ? x : init;
}
const activePages = ['lesson', 'quiz', 'clients', 'check'];
function loadSession() {
  const s = getRecord(sessionKey, {});
  if (!s || typeof s !== 'object') return;
  mod = bounded(s.mod, 0, 8, Math.max(0, (homeData().focus?.mod || 1) - 1));
  mode = bounded(s.mode, 0, 2, 0);
  if (typeof s.id === 'string' && Object.hasOwn(bank, s.id)) id = s.id;
  const limits = [
    { c: [2, 8, 0.5], n: [1, 20, 1], y: [0, 12, 0.25] },
    { a: [4, 24, 1], b: [4, 30, 1], w: [0, 100, 5], r: [-1, 1, 0.05] },
    { t: [1, 10, 0.1], m: [1, 8, 0.1], r: [0, 50, 1] },
  ];
  limits.forEach((defs, i) => {
    for (const [k, [lo, hi, inc]] of Object.entries(defs)) {
      const v = s.models?.[i]?.[k];
      if (Number.isFinite(v) && v >= lo && v <= hi && Math.abs(v / inc - Math.round(v / inc)) < 1e-7)
        models[i][k] = v;
    }
  });
  // Only use normalized values from device storage in handlers and HTML.
  trial = bounded(s.trial, 0, drills.length - 1, 0);
  answer = bounded(s.answer, 0, 3, -1);
  certainty = bounded(s.certainty, 0, 2, -1);
  feedback = answer >= 0 && s.feedback === true;
  step = feedback && s.step === 1 ? 1 : 0;
  fix = bounded(s.fix, 0, 1, -1);
  selection = bounded(s.selection, 0, 2, -1);
  checked = selection >= 0 && s.checked === true;
  confidence = bounded(s.confidence, 0, 2, -1);
  session = [3, 10, 25].includes(s.session) ? s.session : 0;
  predict = bounded(s.predict, 0, 2, -1);
  if (Array.isArray(s.checkSet))
    checkSet = [...new Set(s.checkSet.filter((k) => typeof k === 'string' && Object.hasOwn(bank, k)))];
  caseno = bounded(s.caseno, 0, 2, 0);
  showReply = !!s.showReply;
  const draft = (x) => (typeof x === 'string' ? x.slice(0, 4000) : '');
  reply = cases.map((_, i) => draft(s.reply?.[i]));
  rubrics = cases.map((_, i) => [0, 1, 2].map((j) => s.rubrics?.[i]?.[j] === true));
  drills.forEach((_, i) => (scratch[i] = draft(s.scratch?.[i])));
  resume = activePages.includes(s.resume) ? s.resume : '';
  // Fresh launch always goes to Today except when interrupted in an exercise.
  if (s.page === resume && resume) {
    page = resume;
    if (Array.isArray(s.pos) && s.pos.length === 3 && s.pos.every(Number.isFinite)) restorePoint = s.pos;
  }
}
function refresh() {
  if (!started) return;
  loadBookmarks();
  mergeJournal();
  if (!document.activeElement?.matches('input,textarea')) draw();
}
function openStudio(route) {
  if ($('#menu').open) closeMenu();
  if (!started) {
    loadBookmarks();
    mergeJournal();
    loadSession();
    started = true;
  }
  routing = true;
  try {
    if (route) {
      if (route === 'library') {
        draw();
        openMenu();
      } else if (route === 'check' && !resume) navTo('map');
      else navTo(route);
    } else draw();
  } finally {
    routing = false;
  }
  if (restorePoint && (!route || route === page)) {
    const [y, a, b] = restorePoint;
    const position = () => {
      (document.scrollingElement || document.documentElement).scrollTop = y;
      $('#left').scrollTop = a;
      $('#right').scrollTop = b;
    };
    position();
    document.fonts?.ready.then(() => {
      if (!scrollY && !$('#left').scrollTop && !$('#right').scrollTop) position();
    });
  }
  restorePoint = null;
  activity = performance.now();
}
function native(name, param) {
  closeMenu();
  persistSession();
  if (!host()) {
    location.href = './index.html#dash';
    return;
  }
  if (name === 'toolkit') return host().settings();
  host().native(name, param);
}
function toolsRow() {
  return (
    B(
      icon('map') + '<span>' + (document.documentElement.dataset.pose !== 'off' ? 'Full view' : innerWidth > innerHeight ? 'Full › Book' : 'Full › Split') + '</span>',
      'host()?.toggleDuo()',
      'fold',
      '',
      'aria-label="Switch between Full view and Book or Split"',
    ) +
    I('search', 'Search full library', "native('search')") +
    B(
      icon('stack') + '<span>Library</span>',
      'openMenu()',
      'library',
      '',
      'aria-label="Library and settings" aria-haspopup="dialog"',
    )
  );
}
function duoTools() {
  return '<div class="duoTools">' + toolsRow() + '</div>';
}
function moduleTools(num) {
  return `<section class="grid moduleTools">${B('Read lesson', `native('read',${num})`, 'btn primary', 'lesson')}${B('Course questions', `native('practice',${num})`, 'btn', 'quiz')}
 ${B('Cheat sheet', `native('sheet',${num})`, 'btn', 'map')}${B('Module resources', `native('hub',${num})`, 'btn', 'stack')}${B('Module results', `native('evidence',${num})`, 'btn', 'progress')}</section>`;
}
function checkTools(k) {
  return `<div class="grid">${B('Read lesson', `native('read','${k}')`, 'btn', 'lesson')}${B('Course practice', `native('practice','${k}')`, 'btn', 'quiz')}</div><small>These quick checks stay on this device. Course practice uses your existing question bank and scoring.</small>`;
}
function closeMenu() {
  if ($('#menu').open) $('#menu').close();
}
function openMenu() {
  const menu = $('#menu'),
    active = homeData().active,
    dark = document.documentElement.classList.contains('dark');
  const shortcut = (symbol, title, action) => B(icon(symbol) + '<span>' + title + '</span>', action, 'jump');
  const setup = (symbol, title, mode) => shortcut(symbol, title, `native('setup','${mode}')`);
  const group = (title, ...items) =>
    `<section class="shelf"><h3>${title}</h3><div class="grid">${items.join('')}</div></section>`;
  menu.innerHTML = `<div class="menuTitle"><h2 id="menuHeading">Study library</h2>${I('cross','Close library','closeMenu()')}</div>
  <div class="shelves">
    ${B(icon('search')+'Search or paste a question', "native('search')", 'btn primary wide')}
    ${active ? action('play', 'Resume guided study', esc(active.course), "native('resume')") : ''}
    ${group('Learn & review',
      shortcut('map', 'All courses', "native('modules')"),
      shortcut('lesson', 'FP513 lessons', "closeMenu();navTo('map',true)"),
      shortcut('save', 'Saved questions', "native('saved')"),
      shortcut('star', 'Saved practice', "closeMenu();navTo('saved',true)"),
      shortcut('retry', 'Missed questions', "native('misses')"),
      shortcut('clock', 'Study calendar', "native('schedule')"))}
    ${group('Practice & exams',
      setup('stack', 'Flashcards', 'flash'), setup('quiz', 'Question bank', 'quiz'),
      setup('lab', 'Calculator drills', 'calc'), setup('clients', 'Client scenarios', 'scenario'),
      setup('flag', 'Mock exam', 'mock'), setup('lesson', 'FP513 forms', 'fp513a'))}
    ${group('Scores & planning',
      shortcut('progress','Full analytics',"native('analytics')"),
      shortcut('check','Kaplan scores',"native('kaplan')"),
      shortcut('today','Study plan',"native('dash')"),
      shortcut('quiz','All study modes',"native('study')"))}
    ${group('App & settings',
      shortcut(dark ? 'sun' : 'moon', dark ? 'Light mode' : 'Dark mode', 'closeMenu();host()?.toggleTheme()'),
      shortcut('stack','Settings',"native('toolkit')"),
      shortcut('help','Study guide',"closeMenu();navTo('about',true)"),
      shortcut('back','Course tools','native()'))}
    <small>Saved questions include your searches and matches. Saved practice includes the quick checks and examples you bookmark on this device.</small>
  </div>`;
  menu.showModal();
  menu.scrollTop = 0;
}
$('.logo').innerHTML = logo;
$('.tools').innerHTML = toolsRow() + I('moon', 'Switch light or dark', 'host()?.toggleTheme()');
document.addEventListener('input', (e) => {
  if (!e.target.matches('[type=search]')) persistSession();
});
document.addEventListener('change', persistSession);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && studioVisible() && ['today', 'progress'].includes(page)) refresh();
});
window.addEventListener('storage', (e) => {
  if (e.key === journalKey) mergeJournal();
  if (e.key === saveKey) loadBookmarks();
  if (
    studioVisible() &&
    ['today', 'progress'].includes(page) &&
    [journalKey, saveKey, 'cfpStudyHome.v1'].includes(e.key)
  )
    refresh();
});
let scrollTick;
addEventListener(
  'scroll',
  () => {
    clearTimeout(scrollTick);
    scrollTick = setTimeout(persistSession, 140);
  },
  { passive: true, capture: true },
);
addEventListener('pagehide', persistSession);
window.Studio = {
  route: () => page,
  open: openStudio,
  refresh,
  hide: () => {
    persistSession();
    closeMenu();
  },
  hasActive: () => !!resume,
};
if (parent === window) location.replace('./index.html#studio');
