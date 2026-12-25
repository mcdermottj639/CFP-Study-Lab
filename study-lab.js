/* study-lab.js — opt-in study lab controls (branch lab/study; not in the released app).
 * 1. FP513 topic forecast card on Today (fp513-forecast.js): by module, by learning objective inside a module,
 *    change over 7 days, and "start on the weakest module" (and its weakest measured objective).
 * 2. FSRS due dates for flashcards (fsrs-core.js) behind a Settings switch, recall target 0.80–0.95
 *    (default 0.90). The current SM-2 scheduler stays the default and keeps writing S.cards exactly
 *    as before; FSRS memory lives in its own localStorage key, so switching back loses nothing.
 * 3. Comparison only: what FSRS would ask for on quiz questions vs the coach's 1/3/7/14/30-day ladder (Settings line).
 * 4. Studio's Today shows the weakest measured module (snapshot gets a `lab` block; 'labweak' action starts there).
 * 5. Studio's Today says which version this is, and says "Test copy" anywhere but the live address.
 * 6. No early repeats (Settings switch, off by default): the coach leaves a question answered right until its review is due.
 * Never writes S, never grades, never changes content. Everything here is read-only toward saved
 * progress except two lab keys: 'cfp:lab:v1' (settings) and 'cfp:lab:fsrs:v1' (FSRS card memory). */
(function () {
  'use strict';
  var KEY = 'cfp:lab:v1', FKEY = 'cfp:lab:fsrs:v1', SEL_KEY = 'cfp:fp513-sel', COURSE = 'FP513';
  var F = window.FSRSCORE, FC = window.FP513FORECAST, TARGETS = [0.8, 0.85, 0.9, 0.95];
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function cfg() { var c = read(KEY, {}), t = +c.target; return { fsrs: !!c.fsrs && !!F, weak: !!c.weak && !!FC, fresh: !!c.fresh, target: TARGETS.indexOf(t) >= 0 ? t : 0.9 }; }
  function setCfg(p) { var c = cfg(), o = { fsrs: c.fsrs, weak: c.weak, fresh: c.fresh, target: c.target }; Object.keys(p).forEach(function (k) { o[k] = p[k]; }); write(KEY, o); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function saved() { try { return S; } catch (e) { return null; } }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayNum(s) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : NaN; }
  function gap(a, b) { var x = dayNum(b) - dayNum(a); return isNaN(x) ? 0 : Math.max(0, x); }

  /* ---------- FSRS card memory (separate from S.cards) ---------- */
  function clampD(d) { return Math.min(10, Math.max(1, d)); }
  // A card the lab has not seen yet starts from its SM-2 history: the SM-2 interval stands in for
  // stability (an interval aimed at about 90% recall) and a lower ease means a harder card.
  function fromSm2(st) { return { s: Math.max(0.5, +st.intj || 0.5), d: clampD(5.16 + (2.5 - (+st.ease || 2.5)) * 4), last: st.last }; }
  function memory(k, store) {
    var s = saved(), st = s && s.cards && s.cards[k]; if (!st || !st.last) return null;
    var f = store[k]; if (f && f.last === st.last && f.s > 0 && f.d > 0) return f;   // stale (graded elsewhere / reset) -> rebuild
    return fromSm2(st);
  }
  function info(k, store, target, t) {
    var f = memory(k, store); if (!f) return null;
    var iv = F.interval(f.s, target), el = gap(f.last, t);
    return { interval: iv, elapsed: el, due: el >= iv, recall: F.retrievability(el, f.s) };
  }
  function dueTest() {
    var c = cfg(); if (!c.fsrs) return null;
    var store = read(FKEY, {}), t = today();
    return function (i) { var x = info('c' + i, store, c.target, t); return !!(x && x.due); };
  }
  // Workload on the user's own seen cards: what each scheduler would ask for.
  function workload(target) {
    var s = saved(), out = { seen: 0, fsrsDue: 0, sm2Due: 0, fsrsPerDay: 0, sm2PerDay: 0, recall: 0 };
    if (!s || !s.cards || !F) return out;
    var store = read(FKEY, {}), t = today();
    Object.keys(s.cards).forEach(function (k) {
      var st = s.cards[k], x = info(k, store, target, t); if (!x) return;
      out.seen++; if (x.due) out.fsrsDue++; if (st.due && st.due <= t) out.sm2Due++;
      out.fsrsPerDay += 1 / x.interval; out.sm2PerDay += 1 / Math.max(1, +st.intj || 1); out.recall += x.recall;
    });
    if (out.seen) out.recall /= out.seen;
    return out;
  }
  // Quiz questions, comparison only (nothing is scheduled from this): replay the saved right/wrong history of every
  // question the coach is tracking through FSRS (right = Good, wrong = Again, first answer of each local day) and
  // count what would be due today, beside the coach's own 1/3/7/14/30-day ladder. Reads S, writes nothing.
  var LADDER = [1, 3, 7, 14, 30];
  function dayOf(ts) { var d = new Date(ts); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function questionWorkload(target) {
    var s = saved(), out = { tracked: 0, replayed: 0, fsrsDue: 0, ladderDue: 0, fsrsPerDay: 0, ladderPerDay: 0, recall: 0 };
    var rv = s && s.coach && s.coach.reviews; if (!rv || !F) return out;
    var t = today(), mem = {};
    (s.attempts || []).filter(function (a) { return a && a.src !== 'card' && a.questionKey && a.ts && rv[a.questionKey]; })
      .sort(function (x, y) { return x.ts - y.ts; }).forEach(function (a) {
        var d = dayOf(a.ts), m = mem[a.questionKey]; if (m && m.last === d) return;
        var n = F.next(m ? { s: m.s, d: m.d } : null, a.correct ? 3 : 1, m ? gap(m.last, d) : 0);
        mem[a.questionKey] = { s: n.s, d: n.d, last: d };
      });
    Object.keys(rv).forEach(function (k) {
      var r = rv[k]; if (!r) return; out.tracked++;
      var m = mem[k]; if (!m) return; out.replayed++;
      var iv = F.interval(m.s, target), el = gap(m.last, t);
      if (el >= iv) out.fsrsDue++; if (r.due && r.due <= t) out.ladderDue++;
      out.fsrsPerDay += 1 / iv; out.ladderPerDay += 1 / LADDER[Math.max(0, Math.min(4, r.step | 0))]; out.recall += F.retrievability(el, m.s);
    });
    if (out.replayed) out.recall /= out.replayed;
    return out;
  }
  // gradeCard keeps doing exactly what it did; when FSRS is on the lab also updates its own memory.
  var grade0 = window.gradeCard;
  if (typeof grade0 === 'function' && F) {
    window.gradeCard = function (i, grade) {
      var pre = null, k = 'c' + i;
      try { if (cfg().fsrs) { var store = read(FKEY, {}); pre = { store: store, f: memory(k, store), t: today() }; } } catch (e) { pre = null; }
      var out = grade0.apply(this, arguments);
      if (pre) try {
        var g = grade === true ? 2 : grade === false ? 0 : Math.max(0, Math.min(3, grade | 0));
        var st = saved().cards[k], n = F.next(pre.f ? { s: pre.f.s, d: pre.f.d } : null, g + 1, pre.f ? gap(pre.f.last, pre.t) : 0);
        pre.store[k] = { s: +n.s.toFixed(3), d: +n.d.toFixed(3), last: st.last };
        write(FKEY, pre.store);
      } catch (e) {}
      return out;
    };
  }
  function syncFilter() {
    var sel = document.getElementById('studySession'); if (!sel) return;
    var opt = sel.querySelector('option[value="due"]'), on = cfg().fsrs;
    if (on && !opt) { opt = document.createElement('option'); opt.value = 'due'; opt.textContent = 'Due for review (lab scheduler)'; sel.appendChild(opt); }
    if (!on && opt) { if (sel.value === 'due') { sel.value = 'all'; window.CARDFILTER = 'all'; } opt.remove(); }
  }

  /* ---------- FP513 topic forecast ---------- */
  var km = null, kl = null, los = null;
  function keyMod() {
    if (km) return km; km = {};
    try { MCQ.forEach(function (q) { if (q.m !== COURSE) return; var m = moduleOf(q); if (m) km[mcqKey(q)] = m; }); } catch (e) {}
    try { CALCGEN.forEach(function (g) { if (g.m === COURSE && g.id && g.mods && g.mods[0]) km['calc:' + g.id] = g.mods[0]; }); } catch (e) {}
    return km;
  }
  // question key -> learning objective (saved answers carry no objective of their own)
  function keyLo() {
    if (kl) return kl; kl = {};
    try { MCQ.forEach(function (q) { if (q.m === COURSE && q.lo) kl[mcqKey(q)] = q.lo; }); } catch (e) {}
    try { CALCGEN.forEach(function (g) { if (g.m === COURSE && g.id && g.lo) kl['calc:' + g.id] = g.lo; }); } catch (e) {}
    return kl;
  }
  function loList() {
    if (los) return los; los = [];
    try { (window.FP513COURSE.LOS || []).forEach(function (l) { var id = l.id || l[0]; if (id) los.push({ id: id, mod: +(l.mod || l[1]), title: l.title || l.text || l[2] || '' }); }); } catch (e) {}
    return los;
  }
  function attempts() { var s = saved(); return (s && s.attempts) || []; }
  function rows() { return FC ? FC.forecast(attempts(), Date.now(), keyMod()) : []; }
  function loRows() {
    if (!FC || !FC.forecastLO) return [];
    var L = loList(), by = {}; L.forEach(function (l) { by[l.id] = l; });
    return FC.forecastLO(attempts(), Date.now(), keyLo(), L.map(function (l) { return l.id; })).map(function (r) { r.mod = by[r.id].mod; r.title = by[r.id].title; return r; });
  }
  function trendRows() { try { return FC.trend(attempts(), Date.now(), keyMod(), 7); } catch (e) { return []; } }
  function modName(m) { try { return MODMETA[COURSE][m] || ''; } catch (e) { return ''; } }
  function weakMeasured(r) { var ok = (r || rows()).filter(function (x) { return x.ok; }); return ok.length ? FC.weakest(ok) : null; }
  // Weakest measured objective inside a module, only when it is weaker than the module as a whole.
  function weakLo(mod, lr, mr) {
    var ok = (lr || loRows()).filter(function (x) { return x.ok && x.mod === mod; }).sort(function (x, y) { return x.p - y.p; });
    var m = (mr || rows()).filter(function (x) { return x.mod === mod; })[0];
    return ok.length && (!m || !m.ok || ok[0].p < m.p) ? ok[0] : null;
  }
  function minutes() { var s = saved(); return (s && s.coach && s.coach.settings && s.coach.settings.minutes) || 10; }
  function focusFor(mod) { var l = weakLo(mod); return { course: COURSE, mod: mod, name: modName(mod), lo: l ? l.id : null, labPick: true }; }
  function start(mod) { if (window.CFPCoach && window.CFPCoach.launch) window.CFPCoach.launch(minutes(), null, focusFor(mod)); }
  function tone(p) { return p >= 0.75 ? 'good' : p >= 0.6 ? 'warn' : 'bad'; }
  function pts(d) { var n = Math.round(d * 100); return n ? (n > 0 ? '▲ +' + n : '▼ −' + Math.abs(n)) : ''; }
  function bar(x) { return '<span class="lab-bar"><i class="' + (x.ok ? tone(x.p) : '') + '" style="width:' + (x.ok ? Math.round(x.p * 100) : 0) + '%"></i></span>'; }
  function reviewDue() {
    function set(id, v) { var e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); } }
    if (typeof go === 'function') go('study');
    set('studyModule', 'ALL'); set('studyModuleNum', 'ALL'); set('studyMode', 'flash'); set('studyTier', 'all'); syncFilter(); set('studySession', 'due');
    var b = document.getElementById('startBtn'); if (b) b.click();
  }
  function dueHtml() {
    var c = cfg(); if (!c.fsrs) return '';
    var x = workload(c.target); if (!x.seen) return '';
    return '<div class="lab-due"><span><b>' + x.fsrsDue + '</b> flashcard' + (x.fsrsDue === 1 ? '' : 's') + ' due for review<span class="small muted"> · FSRS at ' + Math.round(c.target * 100) + '% recall, ' + x.seen + ' graded</span></span>' +
      (x.fsrsDue ? '<button type="button" class="btn ghost" data-lab="due">Review ' + x.fsrsDue + ' →</button>' : '') + '</div>';
  }
  // Pace to the course deadline (S.courseDue.FP513), from the answers' own dates. Reads only.
  function deadline() {
    var s = saved(), m = /^(\d{4})-(\d\d)-(\d\d)$/.exec((s && s.courseDue && s.courseDue[COURSE]) || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59).getTime() : null;
  }
  function paceNow() {
    if (!FC || !FC.pace) return null;
    var dl = deadline(), now = Date.now(); if (!dl || dl <= now) return null;
    var p = FC.pace(attempts(), now, keyLo(), loList().map(function (l) { return l.id; }), dl); if (!p.total) return null;
    p.by = new Date(dl).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); p.window = Math.max(1, Math.round(p.span || 0));
    return p;
  }
  function wk(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function paceHtml() {
    var p = paceNow(); if (!p) return '';
    if (!p.ok) return '<div class="lab-pace" id="labPace"><div class="small"><b>Pace to ' + esc(p.by) + ':</b> ' + esc(p.label) + '<span class="muted"> · ' + FC.PACE_MIN + ' quiz answers over 3 days unlock a projection · ' +
      p.prof + ' of ' + p.total + ' objectives proficient now, all ' + p.total + ' needs ' + wk(p.needProf) + ' a week</span></div></div>';
    return '<div class="lab-pace" id="labPace"><div class="lab-pt"><span class="lab-pn"><b>' + p.prof + '</b> → about <b>' + p.projProf + '</b></span><span>of ' + p.total + ' proficient by ' + esc(p.by) + '</span></div>' +
      '<div class="lab-pt"><span class="lab-pn"><b>' + p.tried + '</b> → about <b>' + p.projTried + '</b></span><span>of ' + p.total + ' tried</span></div>' +
      '<div class="small muted">At your last ' + p.window + ' days\' pace: ' + wk(p.profWk) + ' proficient a week (all ' + p.total + ' needs ' + wk(p.needProf) + ') · ' + p.days + ' days left · a straight-line estimate, off by about 4 objectives in the lab\'s simulation</div></div>';
  }
  function forecastHtml() {
    var r = rows(), lr = loRows(), tr = trendRows(), measured = r.filter(function (x) { return x.ok; }).length, w = weakMeasured(r), target = w || FC.weakest(r), wr = r.filter(function (x) { return x.mod === w; })[0];
    var loMeasured = lr.filter(function (x) { return x.ok; }).length, wl = w ? weakLo(w, lr, r) : null, wt = tr.filter(function (x) { return x.mod === w; })[0];
    var head = w ? '<b>Weakest: Module ' + w + ' · ' + Math.round(wr.p * 100) + '%</b><span class="small muted"> ' + esc(modName(w)) + (wt && wt.delta != null && wt.added > 0 && pts(wt.delta) ? ' · ' + pts(wt.delta) + ' in 7 days' : '') + '</span>' +
        (wl ? '<div class="small" id="labWeakLo">Weakest objective: <b>' + esc(wl.id) + '</b> · ' + Math.round(wl.p * 100) + '% <span class="muted">' + esc(wl.title) + '</span></div>' : '')
      : '<b>Not enough answers yet</b><span class="small muted"> ' + FC.MIN + ' different quiz questions in a module unlock its forecast</span>';
    var list = r.map(function (x) {
      var t = tr.filter(function (y) { return y.mod === x.mod; })[0], d = t && t.delta != null && t.added > 0 ? pts(t.delta) : '';
      var inner = lr.filter(function (l) { return l.mod === x.mod; }).map(function (l) {
        return '<div class="lab-lo' + (wl && l.id === wl.id ? ' weak' : '') + '"><span class="lab-n"><b>' + esc(l.id.replace(/^LO /, '')) + '</b> ' + esc(l.title) + '</span><span class="lab-v">' + esc(l.label) + '</span>' + bar(l) + '</div>';
      }).join('') + (x.ok && x.idle >= STALE ? '<div class="small muted lab-none lab-stale">Last quiz answer here ' + x.idle + ' days ago · the estimate does not lower itself for time away</div>' : '') || '<div class="small muted lab-none">Integrated case questions · no objectives of its own</div>';
      return '<details class="lab-mod' + (x.mod === w ? ' weak' : '') + '" data-mod="' + x.mod + '"' + (modOpen[x.mod] ? ' open' : '') + '><summary class="lab-row"><span class="lab-m">M' + x.mod + '</span><span class="lab-n">' + esc(modName(x.mod)) + '</span>' +
        '<span class="lab-v">' + (x.ok && x.idle >= STALE ? '<span class="lab-idle" title="Last quiz answer ' + x.idle + ' days ago">' + x.idle + 'd ago</span> ' : '') + (d ? '<span class="lab-d ' + (t.delta > 0 ? 'up' : 'down') + '">' + d + '</span> ' : '') + esc(x.label) + '</span>' + bar(x) + '</summary>' + inner + '</details>';
    }).join('');
    return '<div class="sub">FP513 topic forecast · lab</div><div class="lab-head"><div class="lab-top">' + head + '</div>' +
      (target ? '<button type="button" class="btn" data-lab="start" data-mod="' + target + '">' + (w ? 'Start on Module ' + w + (wl ? ' · ' + esc(wl.id) : '') : 'Start where I have least evidence · M' + target) + ' →</button>' : '') + '</div>' + dueHtml() + paceHtml() +
      '<div class="small muted" id="labCover">' + measured + ' of ' + r.length + ' modules measured · ' + loMeasured + ' of ' + lr.length + ' objectives · recent quiz answers count more · a practice estimate, not a pass probability</div>' +
      '<details class="lab-det"' + (detOpen ? ' open' : '') + '><summary>All ' + r.length + ' modules · tap one for its objectives</summary>' + list + '</details>';
  }
  var detOpen = false, modOpen = {}, STALE = 14;
  function renderForecast() {
    if (!FC) return;
    var el = document.getElementById('labForecast');
    if (!el) {
      var anchor = document.getElementById('coachHome') || document.getElementById('fp513Today'); if (!anchor || !anchor.parentNode) return;
      el = document.createElement('div'); el.id = 'labForecast'; el.className = 'card';
      anchor.parentNode.insertBefore(el, anchor.id === 'coachHome' ? anchor : anchor.nextSibling);
      el.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-lab]'); if (!b) return;
        if (b.getAttribute('data-lab') === 'start') start(+b.getAttribute('data-mod')); else if (b.getAttribute('data-lab') === 'due') reviewDue();
      });
      el.addEventListener('toggle', function (e) {
        var c = e.target.classList; if (!c) return;
        if (c.contains('lab-det')) detOpen = e.target.open; else if (c.contains('lab-mod')) modOpen[e.target.getAttribute('data-mod')] = e.target.open;
      }, true);
    }
    try { el.innerHTML = forecastHtml(); } catch (e) { el.innerHTML = ''; }
  }
  // Opt-in: Continue learning starts on the weakest measured module, unless a module/objective was picked by hand.
  if (window.CFPCoach && typeof window.CFPCoach.launch === 'function' && FC) {
    var launch0 = window.CFPCoach.launch;
    window.CFPCoach.launch = function (min, kind, ov, replace) {
      try {
        if (cfg().weak && kind !== 'mixed' && ov && ov.course === COURSE && !ov.labPick && !read(SEL_KEY, null)) {
          var w = weakMeasured(); if (w) ov = focusFor(w);
        }
      } catch (e) {}
      return launch0.call(this, min, kind, ov, replace);
    };
  }

  /* ---------- No early repeats (opt-in) ---------- */
  // The coach fills a session with the focus objective's questions even when they were answered correctly days ago and
  // their review is not due yet. With this switch on, such a question goes behind everything that is due, new or last
  // answered wrong. Only the order changes: nothing is removed, so a session is never short. Reads S, writes nothing.
  function waiting() {
    var s = saved(), rv = (s && s.coach && s.coach.reviews) || {}, t = today(), last = {};
    ((s && s.attempts) || []).forEach(function (a) { if (a && a.src !== 'card' && a.questionKey && (!last[a.questionKey] || a.ts >= last[a.questionKey].ts)) last[a.questionKey] = a; });
    return function (q) { var k = q.g || q.q, r = rv[k]; return !!(last[k] && last[k].correct && r && r.due && r.due > t); };
  }
  function early(list) { var w = waiting(), now = [], later = []; list.forEach(function (q) { (w(q) ? later : now).push(q); }); return now.concat(later); }
  var CORE = window.CFPCoachCore, FP = window.FP513COURSE;
  // How often it has happened: replay the saved answers through the coach's own schedule() and count the coach answers of
  // the last `days` days that repeated a question before its review was due, after a right answer. Reads only.
  function earlyRepeats(days) {
    var s = saved(), out = { n: 0, early: 0 }, rv = {}; if (!s || !CORE || !CORE.schedule) return out;
    var from = CORE.addDay(CORE.day(), -(days || 30));
    (s.attempts || []).filter(function (a) { return a && a.src !== 'card' && a.questionKey && a.ts; }).sort(function (x, y) { return x.ts - y.ts; }).forEach(function (a) {
      var k = a.questionKey, r = rv[k], d = CORE.day(a.ts);
      if (a.src === 'coach' && d > from) { out.n++; if (r && r.ok && r.due > d) out.early++; }
      rv[k] = CORE.schedule(r, { g: k, m: a.mod }, !!a.correct, a.ts); rv[k].ok = !!a.correct;
    });
    return out;
  }
  if (CORE && typeof CORE.rankQuestions === 'function') {
    var rank0 = CORE.rankQuestions;
    CORE.rankQuestions = function () { var out = rank0.apply(this, arguments); try { if (cfg().fresh) out = early(out); } catch (e) {} return out; };
  }
  if (FP && typeof FP.prioritize === 'function') {
    var prio0 = FP.prioritize;
    FP.prioritize = function (ranked, focus) {
      var out = prio0.apply(this, arguments);
      try { var pick = read(SEL_KEY, null); if (cfg().fresh && !(focus && focus.lo && pick && pick.lo === focus.lo)) out = early(out); } catch (e) {}
      return out;
    };
  }

  /* ---------- Studio (the first screen since v2.121) ---------- */
  // The Studio page reads StudyMetrics.snapshot(). Add the forecast's weakest measured module as numbers and ids only
  // (no question text or keys), and a 'labweak' action that starts the coach there. With the "start on my weakest
  // module" switch on (and nothing picked by hand) the snapshot's focus follows it, so the Studio headline names the
  // module the session will really open. Reads only; the course's own recommendation is untouched when the switch is off.
  function studioLab() {
    var r = rows(), w = weakMeasured(r); if (!w) return { weak: null, measured: 0, total: r.length, on: cfg().weak };
    var wr = r.filter(function (x) { return x.mod === w; })[0], l = weakLo(w, null, r), t = trendRows().filter(function (x) { return x.mod === w; })[0];
    return { weak: { mod: w, name: modName(w), pct: Math.round(wr.p * 100), n: wr.q, idle: wr.idle, lo: l ? l.id.replace(/^LO /, '') : null, delta: t && t.delta != null && t.added > 0 ? Math.round(t.delta * 100) : null },
      measured: r.filter(function (x) { return x.ok; }).length, total: r.length, on: cfg().weak };
  }
  // Which build is this? The version is read from the app's own marker (the "CFP Study Home · vX.Y.Z" line that
  // build_index.mjs writes into Backup & tools), never typed again here. GitHub Pages serves main only, so any other
  // address is a test copy with its own separate progress. Studio's Today prints it beside the date.
  function appInfo() {
    var box = document.getElementById('cfpTkModal'), m = /\bv\d+(?:\.\d+)+\b/.exec(box ? box.textContent : '');
    return { version: m ? m[0] : '', test: !/(^|\.)github\.io$/i.test(location.hostname) };
  }
  var SM = window.StudyMetrics;
  if (SM && typeof SM.snapshot === 'function') {
    var snapApp = SM.snapshot;
    SM.snapshot = function () { var m = snapApp.apply(this, arguments); try { if (m) m.app = appInfo(); } catch (e) {} return m; };
  }
  if (SM && typeof SM.snapshot === 'function' && FC) {
    var snap0 = SM.snapshot, act0 = SM.action;
    SM.snapshot = function () {
      var m = snap0.apply(this, arguments);
      try {
        if (m && m.ready !== false) {
          m.lab = studioLab();
          var pc = paceNow();
          if (pc) m.lab.pace = { ok: pc.ok, n: pc.n, total: pc.total, tried: pc.tried, prof: pc.prof, days: pc.days, by: pc.by, window: pc.window, needProf: +wk(pc.needProf), profWk: pc.ok ? +wk(pc.profWk) : null, projTried: pc.ok ? pc.projTried : null, projProf: pc.ok ? pc.projProf : null };
          if (m.lab.on && m.lab.weak && !m.active && !(m.focus && m.focus.picked) && !read(SEL_KEY, null)) {
            var id = m.lab.weak.lo;
            if (!id) { var first = loList().filter(function (x) { return x.mod === m.lab.weak.mod; })[0]; id = first ? first.id.replace(/^LO /, '') : null; }
            if (id || m.lab.weak.mod === 9) m.focus = { id: id, mod: m.lab.weak.mod, why: 'weakest measured module', picked: false, lab: true };
          }
        }
      } catch (e) {}
      return m;
    };
    SM.action = function (name) {
      if (name === 'labweak') { var w = weakMeasured(); if (!w || !window.CFPCoach || !window.CFPCoach.launch) return false; start(w); return true; }
      return act0.apply(this, arguments);
    };
  }

  /* ---------- Settings ---------- */
  function statLine() {
    var c = cfg(), x = workload(c.target);
    if (!x.seen) return 'No graded flashcards yet, so there is nothing to compare.';
    return x.seen + ' graded cards · due today: <b>' + x.fsrsDue + '</b> FSRS at ' + Math.round(c.target * 100) + '% (current scheduler ' + x.sm2Due + ') · steady load <b>' +
      x.fsrsPerDay.toFixed(1) + '</b>/day (current ' + x.sm2PerDay.toFixed(1) + ') · estimated recall today ' + Math.round(x.recall * 100) + '%';
  }
  function questionLine() {
    var c = cfg(); if (!c.fsrs) return '';
    var x = questionWorkload(c.target); if (!x.replayed) return '';
    return '<div class="small muted" id="labQStat">Quiz questions, comparison only: ' + x.replayed + ' tracked · due today <b>' + x.fsrsDue + '</b> by FSRS (coach ladder ' + x.ladderDue + ') · steady load <b>' +
      x.fsrsPerDay.toFixed(1) + '</b>/day (ladder ' + x.ladderPerDay.toFixed(1) + ') · estimated recall today ' + Math.round(x.recall * 100) + '% · your question reviews still follow the coach ladder</div>';
  }
  function earlyLine() {
    var x = earlyRepeats(30); if (!x.n) return '';
    return '<div class="small muted" id="labEarly">Last 30 days: <b>' + x.early + '</b> of ' + x.n + ' coach answers were early repeats (' + Math.round(100 * x.early / x.n) + '%)</div>';
  }
  function renderSettings() {
    var host = document.querySelector('#mobile .card'); if (!host) return;
    var box = document.getElementById('labSettings');
    if (!box) {
      box = document.createElement('div'); box.id = 'labSettings'; host.appendChild(box);
      box.addEventListener('change', function (e) {
        var id = e.target.id;
        if (id === 'labFsrs') setCfg({ fsrs: !!e.target.checked });
        else if (id === 'labWeak') setCfg({ weak: !!e.target.checked });
        else if (id === 'labFresh') setCfg({ fresh: !!e.target.checked });
        else if (id === 'labTarget') setCfg({ target: +e.target.value });
        else return;
        syncFilter(); renderSettings();
      });
    }
    var c = cfg();
    box.innerHTML = '<div class="small" style="margin-top:14px"><b>Study lab</b> <span class="muted">· trial features, off by default</span></div>' +
      (FC ? '<label class="lab-opt"><input type="checkbox" id="labWeak"' + (c.weak ? ' checked' : '') + '><span>Start FP513 sessions on my weakest measured module<span class="small muted"> · a module or objective you pick by hand still wins</span></span></label>' : '') +
      (CORE && FP ? '<label class="lab-opt"><input type="checkbox" id="labFresh"' + (c.fresh ? ' checked' : '') + '><span>No early repeats in coach sessions<span class="small muted"> · a question you got right waits for its review date, so new ones come sooner</span></span></label>' + earlyLine() : '') +
      (F ? '<label class="lab-opt"><input type="checkbox" id="labFsrs"' + (c.fsrs ? ' checked' : '') + '><span>FSRS review dates for flashcards<span class="small muted"> · adds a “Due for review” card filter; your current scheduler keeps running, so turning this off loses nothing</span></span></label>' +
        '<label class="lab-opt"><span>Recall target</span><select id="labTarget"' + (c.fsrs ? '' : ' disabled') + '>' + TARGETS.map(function (t) { return '<option value="' + t + '"' + (t === c.target ? ' selected' : '') + '>' + Math.round(t * 100) + '%</option>'; }).join('') + '</select></label>' +
        '<div class="small muted" id="labStat">' + statLine() + '</div>' + questionLine() : '');
  }

  var css = document.createElement('style'); css.id = 'labCss';
  css.textContent = '#labForecast .lab-head{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:4px 0 6px}' +
    '#labForecast .lab-top{min-width:0;flex:1 1 200px}#labForecast .lab-head .btn{min-height:44px;max-width:100%}' +
    '#labForecast .lab-det>summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}' +
    '#labForecast .lab-mod>summary{list-style:none;cursor:pointer;min-height:44px;font-weight:400}#labForecast .lab-mod>summary::-webkit-details-marker{display:none}' +
    '.lab-lo{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;align-items:center;padding:6px 0 6px 14px}.lab-lo .lab-n{white-space:normal}.lab-lo.weak .lab-n b{color:var(--bad,#b3402b)}.lab-none{padding:6px 0 8px 14px}' +
    '.lab-idle{color:var(--warn,#c98a1b);font-weight:600}.lab-d{font-weight:700}.lab-d.up{color:var(--good,#2e7d4f)}.lab-d.down{color:var(--bad,#b3402b)}' +
    '.lab-pace{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 10px;margin:2px 0 8px;padding:8px 0;border-top:1px solid var(--line,#e5d9c5)}.lab-pace>.small{grid-column:1/-1}.lab-pt{min-width:0}.lab-pt>span{display:block;font-size:12px;color:var(--muted,#7a6a58)}.lab-pt .lab-pn{font-size:14px;color:inherit}.lab-pn b{font-size:19px;font-variant-numeric:tabular-nums}' +
    '.lab-due{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin:2px 0 8px;padding:8px 0;border-top:1px solid var(--line,#e5d9c5)}.lab-due>span{min-width:0;flex:1 1 180px}.lab-due .btn{min-height:44px}' +
    '.lab-row{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:2px 8px;align-items:center;padding:7px 0;border-top:1px solid var(--line,#e5d9c5)}' +
    '.lab-mod.weak .lab-m{color:var(--bad,#b3402b)}.lab-m{font-weight:700}.lab-n{font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.lab-v{font-size:12.5px;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--muted,#7a6a58);text-align:right}' +
    '.lab-bar{grid-column:1/-1;height:6px;border-radius:3px;background:var(--line,#e5d9c5);overflow:hidden;display:block}.lab-bar i{display:block;height:100%}' +
    '.lab-bar i.good{background:var(--good,#2e7d4f)}.lab-bar i.warn{background:var(--warn,#c98a1b)}.lab-bar i.bad{background:var(--bad,#b3402b)}' +
    '#labSettings .lab-opt{display:flex;gap:10px;align-items:center;min-height:44px;margin-top:6px;min-width:0}#labSettings .lab-opt>span{min-width:0;flex:1}' +
    '#labSettings input[type=checkbox]{width:20px;height:20px;flex:0 0 auto}#labSettings select{flex:0 0 auto;min-height:40px;max-width:50%}' +
    '@media(max-width:430px){#labForecast .lab-row{grid-template-columns:34px minmax(0,1fr)}#labForecast .lab-row .lab-v{grid-column:2;text-align:left}#labForecast .lab-lo{grid-template-columns:minmax(0,1fr)}#labForecast .lab-lo .lab-v{text-align:left}}';
  document.head.appendChild(css);

  function renderAll() { try { renderForecast(); } catch (e) {} try { renderSettings(); syncFilter(); } catch (e) {} }
  var dash0 = window.renderDash;
  if (typeof dash0 === 'function') window.renderDash = function () { var o = dash0.apply(this, arguments); try { renderForecast(); } catch (e) {} return o; };
  if (window.CFPCoach && typeof window.CFPCoach.onNavigate === 'function') {
    var nav0 = window.CFPCoach.onNavigate;
    window.CFPCoach.onNavigate = function (t) { var o = nav0.apply(this, arguments); if (t === 'mobile') try { renderSettings(); } catch (e) {} return o; };
  }
  window.CFPLAB = { cfg: cfg, set: function (p) { setCfg(p); renderAll(); }, dueTest: dueTest, workload: workload, questionWorkload: questionWorkload, forecast: rows, forecastLO: loRows, trend: trendRows, weakest: weakMeasured, weakLo: weakLo, pace: paceNow, earlyRepeats: earlyRepeats, keyMod: keyMod, keyLo: keyLo, render: renderAll, cardInfo: function (i) { var c = cfg(); return F ? info('c' + i, read(FKEY, {}), c.target, today()) : null; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderAll); else renderAll();
})();
