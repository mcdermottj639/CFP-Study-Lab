/* today-glance.js (v2.120.0) — Phase 3 Today layout, display only; never writes state.
   1. While no exam date is set, the empty "days to CFP exam" countdown in the header hides
      (the FP513 card already says "CFP exam date not set").
   2. The intro under the title is one line: the target month, or the set-a-date hint. */
(function () {
  'use strict';
  function fit() {
    var days = document.getElementById('countDays'), label = document.getElementById('examLabel');
    if (days && days.parentElement) days.parentElement.hidden = !/\d/.test(days.textContent || '');
    if (label && label.parentElement) {
      var sub = label.parentElement;
      if (!sub.dataset.tgIntro) {
        sub.dataset.tgIntro = '1';
        sub.textContent = '';
        var lead = document.createElement('span'); lead.className = 'tg-target-lead'; lead.textContent = 'Target: ';
        sub.appendChild(lead); sub.appendChild(label);
      }
      var lead2 = sub.querySelector('.tg-target-lead');
      if (lead2) lead2.hidden = /^Set /.test(label.textContent || '');
    }
  }
  function start() {
    fit();
    try {
      var head = document.getElementById('appHeader');
      if (head) new MutationObserver(fit).observe(head, { childList: true, characterData: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* Ideas 7 · 8 · 15. Display only: one "glance" card above the FP513 card on Today
   (left page in Book). It reads what the app already keeps and shows; it never writes state.
   7. Course path: each FP course from Exam schedule (same list and fields), then the CFP exam.
      Tap a step: Exam schedule scrolls to that course's date field (or its passed box).
   8. Week strip: study days x/target (coach stats), streak, study hours and unseen cards (the Home cards'
      own figures), the week's days marked the way the coach's This week card marks them, and the coach's own Start/Resume button.
      Tap a figure: its original card (kept where it was) scrolls into view.
   15. Pace: ceil(unseen cards ÷ days left to the next dated course exam). Hidden without a future date or unseen cards. */
(function () {
  'use strict';
  var root = null, timer = 0, watched = {};
  function q(fn, d) { try { var v = fn(); return v === undefined || v === null ? d : v; } catch (e) { return d; } }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hasS() { return q(function () { return typeof S !== 'undefined' && S && typeof S === 'object'; }, false); }
  function dLeft(v) { return q(function () { return typeof daysTo === 'function' ? daysTo(v) : NaN; }, NaN); }
  function fmt(v) { return q(function () { return new Date(v + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); }, v); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  // Same course list Exam schedule shows (renderSchedule), so every step has a field to open.
  function courses() {
    return q(function () {
      return MODULES.map(function (m) { return m.id; }).filter(function (id) { return /^FP\d{3}$/.test(id); }).filter(function (c) {
        var m = MODULES.find(function (x) { return x.id === c; });
        return (m && m.status !== 'upcoming') || (S.courseDue && S.courseDue[c]) || (S.coursePassed && S.coursePassed[c]);
      });
    }, []);
  }
  function pathData() {
    var list = courses().map(function (c) {
      var passed = !!(S.coursePassed && S.coursePassed[c]), due = (S.courseDue && S.courseDue[c]) || '', dl = due ? dLeft(due) : NaN;
      return { id: c, kind: 'course', passed: passed, due: due, dl: dl };
    });
    var next = null;
    list.forEach(function (x) { if (!x.passed && x.due && isFinite(x.dl) && x.dl >= 0 && (!next || x.dl < next.dl)) next = x; });
    var ex = S.examDate || '', exd = ex ? dLeft(ex) : NaN;
    var exam = { id: 'CFP exam', kind: 'exam', passed: false, due: ex, dl: exd };
    if (!next && ex && isFinite(exd) && exd >= 0) next = exam;
    list.push(exam);
    return { steps: list, next: next };
  }
  function stepHtml(x, next) {
    var top, sub, tone;
    if (x.passed) { top = '✓ Passed'; sub = ''; tone = 'done'; }
    else if (x.due && isFinite(x.dl)) {
      if (x.dl < 0) { top = fmt(x.due); sub = x.kind === 'exam' ? 'past' : 'overdue'; tone = 'late'; }
      else { top = fmt(x.due); sub = x.dl === 0 ? 'today' : plural(x.dl, 'day'); tone = x === next ? 'now' : 'dated'; }
    } else { top = 'No date'; sub = 'Set a date'; tone = 'unset'; }
    return '<button type="button" class="lg-step lg-' + tone + '" data-lg-step="' + esc(x.id) + '" title="Open the date in Exam schedule">' +
      '<b>' + esc(x.id) + '</b><span>' + esc(top) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>';
  }
  function num(id) { var e = $(id), t = e ? (e.textContent || '').trim() : ''; return /\d/.test(t) ? t : ''; }
  function weekData() {
    var C = window.CFPCoachCore; if (!C) return null;
    var coach = S.coach || C.blank(), st = q(function () { return C.stats(coach, S.attempts || []); }, null); if (!st) return null;
    var goal = q(function () { return (coach.settings || C.blank().settings).shortGoal; }, null);
    var today = C.day(), done = {};
    Object.keys(coach.completed || {}).forEach(function (k) { var x = coach.completed[k]; if (x && x.day) done[x.day] = true; });   // same test as the coach's own week dots
    var days = [];
    for (var i = 0; i < 7; i++) { var d = C.addDay(st.start, i); days.push({ d: d, on: !!done[d], today: d === today, later: d > today }); }
    return { days: st.days, goal: goal, list: days };
  }
  function render() {
    timer = 0;
    if (!root || !hasS()) { if (root) root.hidden = true; return; }
    var html = '';
    // 7 · course path
    var p = q(pathData, null);
    if (p && p.steps.length > 1) {
      html += '<div class="lg-sec"><div class="lg-lbl">Your path to the CFP exam</div><div class="lg-track" style="--lg-n:' + p.steps.length + '">' +
        p.steps.map(function (x) { return stepHtml(x, p.next); }).join('') + '</div></div>';
    }
    // 15 · pace
    var unseen = q(function () { return typeof unseenCount === 'function' ? unseenCount() : NaN; }, NaN);
    if (!isFinite(unseen)) unseen = parseInt(num('kDue'), 10);
    var nc = p && p.next && p.next.kind === 'course' ? p.next : null;
    var paceHtml = '';
    if (nc && nc.dl > 0 && isFinite(unseen) && unseen > 0) {
      var raw = unseen / nc.dl, pace = Math.ceil(raw), exact = pace === raw;
      paceHtml = '<div class="lg-pace"><div class="lg-lbl">Pace to ' + esc(nc.id) + '</div><div class="lg-pace-row"><b>' + pace + '</b><span>new cards a day</span></div>' +
        '<small>' + unseen + ' unseen ÷ ' + plural(nc.dl, 'day') + ' to ' + esc(fmt(nc.due)) + ' = ' + (exact ? pace : (Math.round(raw * 10) / 10) + ', rounded up') + '</small></div>';
    }
    // 8 · week strip
    var w = q(weekData, null), figs = [];
    if (w && isFinite(w.days) && isFinite(w.goal)) figs.push({ v: w.days + '/' + w.goal, l: 'study days', to: 'week' });
    var sk = num('kStreak'), hr = num('kHours'), un = num('kDue');
    if (sk) figs.push({ v: sk, l: 'day streak', to: 'kStreak' });
    if (hr) figs.push({ v: hr, l: 'study hours', to: 'kHours' });
    if (un) figs.push({ v: un, l: 'unseen cards', to: 'kDue' });
    var start = document.querySelector('#coachHome .c-hero [data-caction="start"], #coachHome .c-hero [data-caction="resume"]');
    if (figs.length || (w && w.list)) {
      html += '<div class="lg-sec lg-week' + (paceHtml ? ' lg-has-pace' : '') + '"><div class="lg-weekbox"><div class="lg-lbl">This week</div>';
      if (figs.length) html += '<div class="lg-figs" style="--lg-f:' + figs.length + '">' + figs.map(function (f) {
        return '<button type="button" class="lg-fig" data-lg-to="' + f.to + '" title="Open the ' + esc(f.l) + ' card"><b>' + esc(f.v) + '</b><small>' + esc(f.l) + '</small></button>';
      }).join('') + '</div>';
      html += '<div class="lg-dayrow">';
      if (w && w.list) html += '<div class="lg-days" aria-label="Days studied this week">' + w.list.map(function (d) {
        var lt = 'MTWTFSS'.charAt(w.list.indexOf(d));
        return '<span class="lg-day' + (d.on ? ' on' : '') + (d.today ? ' today' : '') + (d.later ? ' later' : '') + '" title="' + esc(d.d) + (d.on ? ' · studied' : '') + '">' + esc(lt) + '</span>';
      }).join('') + '</div>';
      if (start) html += '<button type="button" class="btn lg-start" data-caction="' + esc(start.getAttribute('data-caction')) + '">' + esc((start.textContent || '').trim()) + '</button>';
      html += '</div></div>' + paceHtml + '</div>';
    } else if (paceHtml) html += '<div class="lg-sec">' + paceHtml + '</div>';
    root.innerHTML = html;
    root.hidden = !html;
  }
  function later() { if (!timer) timer = setTimeout(render, 60); }
  function flash(el) {
    if (!el) return;
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { el.scrollIntoView(); }
    el.classList.remove('tg-flash'); void el.offsetWidth; el.classList.add('tg-flash');
    setTimeout(function () { el.classList.remove('tg-flash'); }, 1800);
  }
  function toDash() { var d = $('dash'); if (d && d.classList.contains('hidden') && typeof go === 'function') { try { go('dash'); } catch (e) {} } }
  function onClick(ev) {
    var st = ev.target.closest('[data-lg-step]'), fg = ev.target.closest('[data-lg-to]');
    if (!st && !fg) return;
    toDash();
    if (st) {
      var c = st.getAttribute('data-lg-step'), sc = $('schedCard'), f = null;
      if (sc) f = c === 'CFP exam' ? sc.querySelector('input[onchange^="setExamDate"]')
        : (sc.querySelector('input[type="date"][onchange*="setCourseDue(\'' + c + '\'"]') || sc.querySelector('input[type="checkbox"][onchange*="setCoursePassed(\'' + c + '\'"]'));
      var row = f ? (f.closest('div[style*="border-top"]') || f.parentElement) : sc;
      flash(row);
      if (f && f.type === 'date') { try { f.focus({ preventScroll: true }); } catch (e) {} }
    } else {
      var to = fg.getAttribute('data-lg-to'), card = null;
      if (to === 'week') {
        var eb = document.querySelectorAll('#coachHome .c-card .c-eyebrow');
        for (var i = 0; i < eb.length; i++) if (/^This week$/i.test((eb[i].textContent || '').trim())) { card = eb[i].closest('.c-card'); break; }
      } else { var k = $(to); card = k && k.closest('.card'); }
      flash(card);
    }
  }
  function place() {
    if (!root) return;
    var ft = $('fp513Today');
    if (ft && ft.parentNode) { if (ft.previousElementSibling !== root) ft.parentNode.insertBefore(root, ft); }
    else { var d = $('dash'); if (d && root.parentNode !== d) d.insertBefore(root, d.firstChild); }
    var l = $('duoL'); if (l && !watched.duoL) { watched.duoL = 1; observe(l, { childList: true }, place); }
  }
  function observe(n, o, fn) { try { if (n) new MutationObserver(fn).observe(n, o); } catch (e) {} }
  function watch(id, o) { var n = $(id); if (n && !watched[id]) { watched[id] = 1; observe(n, o, later); } }
  function start() {
    if (!$('dash') || !hasS()) return;
    root = document.createElement('div'); root.id = 'todayGlance'; root.className = 'card'; root.hidden = true;
    root.setAttribute('aria-label', 'Course path, this week and pace');
    root.addEventListener('click', onClick);
    place();
    observe(document.body, { childList: true }, place);
    observe($('dash'), { childList: true }, function () { place(); watch('coachHome', { childList: true }); });
    ['kStreak', 'kDue', 'kHours'].forEach(function (id) { watch(id, { childList: true, characterData: true, subtree: true }); });
    watch('schedCard', { childList: true }); watch('coachHome', { childList: true });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') later(); });
    render(); setTimeout(later, 400); setTimeout(later, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
