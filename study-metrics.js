/* Live, read-only data for the study dashboard.
   This script lives with the existing app. Never send raw S, question text,
   question keys, saved search terms or drafts to the study view. Every launch
   goes through the existing coach, search, reader or quiz controls. */
(function () {
  'use strict';
  const COURSE = 'FP513';
  const loId = value => value ? value.replace(/^LO /, '') : null;
  const keyOf = q => typeof mcqKey === 'function' ? mcqKey(q) : q.g || q.q;
  const validDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) ? s : null;
  const duration = n => [3, 10, 25].includes(Number(n)) ? Number(n) : 10;

  // All weeks are local, Monday first. Start from the full history so the
  // first visible week never mistakes a prior week's retry for a first try.
  function trend(C, attempts, start, today) {
    const weeks = Array.from({ length: 6 }, (_, i) => ({
      start: C.addDay(start, 7 * (i - 5)), first: 0, firstOk: 0, delayed: 0, delayedOk: 0
    }));
    const byWeek = new Map(weeks.map(w => [w.start, w]));
    const seen = new Map();
    for (const a of attempts.filter(a => a.mod === COURSE && a.src !== 'card' &&
      a.questionKey && Number.isFinite(a.ts) && a.ts > 0).sort((a, b) => a.ts - b.ts)) {
      const day = C.day(a.ts), last = seen.get(a.questionKey);
      if (day > today || day === last) continue;
      seen.set(a.questionKey, day);
      if (day < weeks[0].start) continue;
      const w = byWeek.get(C.week(day));
      if (!w) continue;
      const bucket = last ? 'delayed' : 'first';
      w[bucket]++;
      if (a.correct) w[bucket + 'Ok']++;
    }
    return weeks;
  }

  function bankCounts(attempts, misses, los) {
    const byKey = new Map(), seen = (S.seen || {})[COURSE] || {};
    for (let i = 0; i < MCQ.length; i++) {
      const q = MCQ[i];
      if (q.m !== COURSE) continue;
      const key = keyOf(q);
      byKey.set(key, { index: i, tried: !!(seen['q:' + key] || seen['q:' + q.q]) });
    }
    for (const a of attempts) {
      if (a.mod === COURSE && a.src !== 'card' && byKey.has(a.questionKey)) byKey.get(a.questionKey).tried = true;
    }
    // A generated calculation remains a single question family. Returning
    // a bank index makes a retry possible without copying its text.
    const grouped = new Map();
    for (const m of misses) {
      if (m.mod !== COURSE) continue;
      const item = byKey.get(m.g || m.q);
      if (!item) continue;
      const index = item.index, q = MCQ[index];
      const row = grouped.get(index) || { index, id: loId(q.lo), mod: moduleOf(q), ts: 0, count: 0 };
      row.count++;
      if (Number.isFinite(m.ts)) row.ts = Math.max(row.ts, m.ts);
      grouped.set(index, row);
    }
    const sorted = Array.from(grouped.values()).sort((a, b) => b.ts - a.ts);
    for (const row of sorted) if (los[row.id]) los[row.id].misses.push(row);
    return {
      questions: byKey.size,
      questionsTried: Array.from(byKey.values()).filter(x => x.tried).length,
      recent: sorted.slice(0, 12)
    };
  }

  function snapshot() {
    const F = window.FP513COURSE, C = window.CFPCoachCore;
    if (!F || !C || typeof S === 'undefined' || !S || typeof MCQ === 'undefined' ||
        typeof CARDS === 'undefined' || typeof DOMAINS === 'undefined') return { ready: false };
    const attempts = S.attempts || [], misses = S.misses || [], coach = C.normalize(S.coach);
    const today = C.day(), st = C.stats(coach, attempts, today), dailyMs = Array(7).fill(0);
    for (const t of Object.values(coach.time)) {
      const i = C.gap(st.start, t.day);
      if (i >= 0 && i < 7 && Number.isFinite(t.ms)) dailyMs[i] += t.ms;
    }
    const ls = F.loStatus(), ev = F.evidence(), target = F.focusNow(ls), los = {};
    for (const lo of F.LOS) {
      const id = loId(lo.id), x = ls[lo.id], e = ev[lo.id];
      los[id] = {
        id, mod: lo.mod, n: e.n, ok: e.ok, first: e.first, firstOk: e.firstOk,
        nKeys: x.nKeys, okKeys: x.okKeys, latestOk: x.latestOk,
        status: x.status, attempted: x.attempted, proficient: x.proficient,
        recalled: x.recalled, reviewDue: x.reviewDue, last: x.last,
        calcN: e.calcN, calcOk: e.calcOk, misses: []
      };
    }
    const counts = bankCounts(attempts, misses, los);
    const values = Object.values(los);
    const modules = Array.from({ length: 9 }, (_, i) => {
      const mod = i + 1, check = (S.modReady || {})[COURSE + '_' + mod];
      return { mod, ...F.moduleCounts(ls, mod), checkpoint: check && Number.isFinite(check.score) ? check.score : null };
    });
    const deadline = validDate((S.courseDue || {})[COURSE]) || F.DEADLINE, examDate = validDate(S.examDate);
    const loaded = new Set([...MCQ, ...CARDS].map(x => x.d));
    const a = coach.active;
    const activeCourse = a && a.kind === 'mixed' ? 'mixed' : a && a.focus && a.focus.course;
    return {
      ready: true, today, deadline, daysLeft: C.gap(today, deadline), kaplanAccess: F.DEADLINE,
      examDate, examDays: examDate ? C.gap(today, examDate) : null,
      coursePassed: !!(S.coursePassed || {})[COURSE],
      focus: { id: target.lo && loId(target.lo.id), mod: target.mod, why: target.why, picked: target.picked },
      modules, los, total: values.length,
      attempted: values.filter(x => x.attempted).length,
      proficient: values.filter(x => x.proficient).length,
      recalled: values.filter(x => x.recalled).length,
      domains: DOMAINS.filter(d => loaded.has(d.k)).length, domainTotal: DOMAINS.length,
      ...counts,
      saved: (S.stuckQs || []).filter(x => x && !(S.stuckDel || {})[x.id]).length,
      misses: misses.length, due: st.due,
      dueFP513: Object.values(coach.reviews).filter(r => r.course === COURSE && r.due && r.due <= today).length,
      active: a ? {
        course: /^(FP\d{3}|mixed)$/.test(activeCourse) ? activeCourse : 'Study',
        minutes: duration(a.minutes), paused: !!a.paused
      } : null,
      week: {
        days: st.days, goal: coach.settings.shortGoal, minutes: st.minutes,
        previousMinutes: st.previousMinutes, totalMinutes: st.totalMinutes,
        accuracy: st.accuracy, n: st.n, cases: st.cases, caseGoal: coach.settings.caseGoal,
        streak: S.lastStudy && S.lastStudy >= C.addDay(today, -1) ? S.streak || 0 : 0,
        sessionMinutes: duration(coach.settings.minutes), daily: dailyMs.map(ms => Math.round(ms / 60000))
      },
      trend: trend(C, attempts, st.start, today), retention: C.retention(coach)
    };
  }

  function quiz(pool, title) {
    if (!pool.length || typeof mcqRunner !== 'function') return false;
    go('study');
    studyFocus(true);
    const label = document.getElementById('studyBarLabel');
    if (label) label.textContent = COURSE + ' · ' + title;
    mcqRunner(pool, title);
    return true;
  }

  function show(tab, id) {
    go(tab);
    if (id) requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' });
    });
    return true;
  }

  function action(name, param) {
    const F = window.FP513COURSE, coach = window.CFPCoach;
    if (typeof go !== 'function') return false;
    switch (name) {
      case 'dash': case 'modules': case 'analytics': return show(name);
      case 'study': studyFocus(false); return show('study');
      case 'setup': {
        // Choose a filter only. Start stays under the learner's control.
        const mode = document.getElementById('studyMode');
        if (!mode || !Array.from(mode.options).some(o => o.value === param)) return false;
        studyFocus(false);
        show('study');
        mode.value = param;
        mode.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
      case 'kaplan':
        show('analytics');
        requestAnimationFrame(() => {
          const field = document.getElementById('fp5OffScore');
          field?.closest('.row')?.scrollIntoView({ block: 'center' });
        });
        return true;
      case 'settings': return show('mobile');
      case 'schedule': return show('dash', 'schedCard');
      case 'misses': return show('analytics', 'mistakeList');
      case 'search': case 'saved':
        if (!window.CFPSearch) return false;
        window.CFPSearch.open(null, name === 'saved' ? { view: 'saved', noFocus: true } : {});
        return true;
      case 'resume':
        if (!coach || !S.coach || !S.coach.active) return false;
        coach.resume();
        return true;
      case 'mixed': case 'coach': {
        if (!coach || !F) return false;
        const minutes = duration(param || (S.coach && S.coach.settings && S.coach.settings.minutes));
        if (name === 'mixed') coach.launch(minutes, 'mixed');
        else {
          const fx = F.focusNow(F.loStatus());
          const meta = typeof MODMETA !== 'undefined' && MODMETA[COURSE];
          coach.launch(minutes, null, { course: COURSE, mod: fx.mod,
            name: (meta && meta[fx.mod]) || 'Module ' + fx.mod, lo: fx.lo ? fx.lo.id : null });
        }
        return true;
      }
      case 'retry': {
        const q = Number.isInteger(param) && MCQ[param];
        if (!q || q.m !== COURSE) return false;
        return quiz([q], 'Review a missed question');
      }
    }
    if (!F) return false;
    const lo = F.LOS.find(x => loId(x.id) === param);
    const mod = lo ? lo.mod : Number(param);
    if (!Number.isInteger(mod) || mod < 1 || mod > 9) return false;
    switch (name) {
      case 'practice':
        return quiz(MCQ.filter(q => q.m === COURSE && (lo ? q.lo === lo.id : moduleOf(q) === mod)),
          (lo ? lo.id : 'Module ' + mod) + ' practice');
      case 'read': {
        const anchor = lo ? 'lo-' + loId(lo.id) : ((window.TAB_MAP || {})[COURSE] || {})[mod];
        location.href = 'apps/fp513-reading.html' + (anchor ? '#' + anchor : '');
        return true;
      }
      case 'sheet': openCheatSheet(COURSE, mod); return true;
      case 'hub': openModule(COURSE, mod); return true;
      case 'calc': studyScoped(COURSE, mod, 'calc'); return true;
      case 'evidence': F.showEvidence(mod, 'attempted'); return true;
      default: return false;
    }
  }

  window.StudyMetrics = { snapshot, action };
})();
