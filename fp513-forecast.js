/* FP513 readiness forecast by module and by learning objective (lab). Own implementation, dependency-free, read-only.
 * Input: saved attempts [{mod,questionKey,lo,correct,ts,src}], a map key->module (or key->LO), now (ms).
 * Method: recency-weighted correct rate (half-life HALF days) with a Beta(1,1) prior; the forecast is the
 * posterior mean and a ~80% interval. A repeat of a question already answered counts REPEAT^k as much (k = earlier
 * answers of that question): the exam asks unseen questions, and a remembered answer says little about the topic.
 * Fewer than MIN distinct questions -> "not enough data (n)". HALF and REPEAT were chosen on lab/sim-forecast.cjs.
 * Card self-grades (src 'card') are ignored. Never writes anything. A practice heuristic, not a pass probability. */
(function (root) {
  var HALF = 10, REPEAT = 1, MIN = 8, MIN_LO = 4, FADE = 0, FADE_CAP = 60, ANCHOR = 'now', DAY = 86400000, COURSE = 'FP513';
  function modOf(a, keyMod) {
    // The question's own module wins (integrated-case items belong to Module 9 even though they carry another LO).
    if (a.questionKey && keyMod && keyMod[a.questionKey]) return keyMod[a.questionKey];
    if (a.lo) { var m = /(\d+)\./.exec(String(a.lo)); if (m) return +m[1]; }
    return 0;
  }
  // Move a probability down by `sh` on the log-odds scale (0 and 1 stay put).
  function shift(p, sh) { if (!sh || p <= 0 || p >= 1) return p; return 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) - sh))); }
  function loOf(a, keyLo) { return (a.questionKey && keyLo && keyLo[a.questionKey]) || a.lo || ''; }
  // Generic: group -> estimate. groupOf(attempt) returns a group id present in `groups`, else the answer is skipped.
  function forecastBy(attempts, now, groupOf, groups, o) {
    o = o || {};
    var half = o.half || HALF, rep = o.repeat == null ? REPEAT : o.repeat, min = o.min || MIN, per = {}, seen = {};
    var fade = o.fade == null ? FADE : o.fade, cap = o.fadeCap || FADE_CAP, anchor = o.anchor || ANCHOR;
    groups.forEach(function (g) { per[g] = { n: 0, q: 0, w: 0, wok: 0, last: 0 }; });
    var list = (attempts || []).filter(function (a) { return a && a.mod === COURSE && a.src !== 'card' && a.ts && a.ts <= now; });
    if (rep !== 1) list = list.slice().sort(function (x, y) { return x.ts - y.ts; });
    list.forEach(function (a) { var p = per[groupOf(a)]; if (p && a.ts > p.last) p.last = a.ts; });
    list.forEach(function (a) {
      var g = groupOf(a), p = per[g]; if (!p) return;
      var ref = anchor === 'last' ? p.last : now;
      var k = a.questionKey ? (seen[a.questionKey] || 0) : 0; if (a.questionKey) seen[a.questionKey] = k + 1;
      var w = Math.pow(0.5, (ref - a.ts) / DAY / half) * (k ? Math.pow(rep, k) : 1);
      p.n++; if (!k) p.q++; p.w += w; if (a.correct) p.wok += w;
    });
    return groups.map(function (g) {
      var p = per[g];
      if (p.q < min) return { id: g, n: p.n, q: p.q, ok: false, label: 'not enough data (' + p.q + ')' };
      var a = p.wok + 1, b = p.w - p.wok + 1, mean = a / (a + b), sd = Math.sqrt(a * b / ((a + b) * (a + b) * (a + b + 1)));
      var lo = Math.max(0, mean - 1.28 * sd), hi = Math.min(1, mean + 1.28 * sd), idle = Math.max(0, (now - p.last) / DAY);
      if (fade) { var sh = fade * Math.min(idle, cap) / 30; mean = shift(mean, sh); lo = shift(lo, sh); hi = shift(hi, sh); }
      return { id: g, n: p.n, q: p.q, ok: true, idle: Math.floor(idle), p: mean, lo: lo, hi: hi, label: Math.round(mean * 100) + '% (' + Math.round(lo * 100) + '–' + Math.round(hi * 100) + '%, n=' + p.q + ')' };
    });
  }
  function forecast(attempts, now, keyMod, mods, o) {
    return forecastBy(attempts, now, function (a) { return modOf(a, keyMod); }, mods || [1, 2, 3, 4, 5, 6, 7, 8, 9], o).map(function (r) { r.mod = r.id; return r; });
  }
  // Learning objectives (ids like "LO 4.2.1"); thinner evidence per objective, so the floor is MIN_LO questions.
  function forecastLO(attempts, now, keyLo, los, o) {
    o = o || {};
    return forecastBy(attempts, now, function (a) { return loOf(a, keyLo); }, los || [], { half: o.half, repeat: o.repeat, fade: o.fade, fadeCap: o.fadeCap, anchor: o.anchor, min: o.min || MIN_LO }).map(function (r) { r.lo = r.id; return r; });
  }
  // Change against the same forecast `days` ago (only answers that existed then). delta is null unless both are measured.
  function trend(attempts, now, keyMod, days, mods, o) {
    var then = now - (days || 7) * DAY, cur = forecast(attempts, now, keyMod, mods, o), old = forecast(attempts, then, keyMod, mods, o);
    return cur.map(function (r, i) { var p = old[i]; return { mod: r.mod, now: r.ok ? r.p : null, was: p.ok ? p.p : null, delta: r.ok && p.ok ? r.p - p.p : null, added: r.n - p.n }; });
  }
  function weakest(rows) {
    var ok = rows.filter(function (r) { return r.ok; });
    if (ok.length) return ok.slice().sort(function (x, y) { return x.p - y.p; })[0].id;
    var thin = rows.slice().sort(function (x, y) { return x.n - y.n; })[0];
    return thin ? thin.id : null; // nothing measurable: start where there is least evidence
  }
  function coverage(rows) { return rows.filter(function (r) { return r.ok; }).length + ' / ' + rows.length; }
  // Pace to a deadline, from the answers' own dates. Same rules as the Today card: an objective is "tried" after one keyed
  // quiz answer and "proficient" when 2+ different questions were answered right and the latest answer is right on 70%+ of
  // the questions tried (it can drop back). Counts now and `window` days ago give objectives per week; the projection is a
  // straight line to the deadline, capped at the total. Fewer than PACE_MIN answers in the window or under PACE_SPAN days
  // of history -> "not enough data (n)". WINDOW was chosen on lab/sim-pace.cjs. Reads only; not a pass probability.
  var WINDOW = 21, PACE_MIN = 8, PACE_SPAN = 3;
  function countsAt(list, t, keyLo, ids) {
    var per = {}, tried = 0, prof = 0; ids.forEach(function (g) { per[g] = { keys: {}, n: 0, ok: 0, latest: 0 }; });
    list.forEach(function (a) {
      if (a.ts > t) return; var p = per[loOf(a, keyLo)]; if (!p) return;
      var k = p.keys[a.questionKey]; if (!k) { k = p.keys[a.questionKey] = { ever: false, last: false }; p.n++; }
      if (a.correct && !k.ever) { k.ever = true; p.ok++; }
      if (k.last !== !!a.correct) { p.latest += a.correct ? 1 : -1; k.last = !!a.correct; }
    });
    ids.forEach(function (g) { var p = per[g]; if (p.n) tried++; if (p.ok >= 2 && p.latest / p.n >= 0.7) prof++; });
    return { tried: tried, prof: prof };
  }
  function pace(attempts, now, keyLo, los, deadline, o) {
    o = o || {}; var ids = los || [], win = o.window || WINDOW, total = ids.length;
    var list = (attempts || []).filter(function (a) { return a && a.mod === COURSE && a.src !== 'card' && a.ts && a.ts <= now && a.questionKey; }).sort(function (x, y) { return x.ts - y.ts; });
    var cur = countsAt(list, now, keyLo, ids), first = list.length ? list[0].ts : now, span = Math.min(win, (now - first) / DAY);
    var from = now - span * DAY, n = list.filter(function (a) { return a.ts >= from; }).length;
    var left = deadline ? Math.max(0, (deadline - now) / DAY) : null;
    var out = { total: total, tried: cur.tried, prof: cur.prof, n: n, days: left == null ? null : Math.floor(left), ok: false };
    if (left != null && left > 0) { out.needTried = (total - cur.tried) / left * 7; out.needProf = (total - cur.prof) / left * 7; }
    if (n < (o.min || PACE_MIN) || span < PACE_SPAN) { out.label = 'not enough data (' + n + ')'; return out; }
    var old = span >= win ? countsAt(list, from, keyLo, ids) : { tried: 0, prof: 0 };
    out.ok = true; out.span = span;
    out.triedWk = Math.max(0, cur.tried - old.tried) / span * 7; out.profWk = Math.max(0, cur.prof - old.prof) / span * 7;
    if (left != null) {
      out.projTried = Math.min(total, Math.round(cur.tried + out.triedWk * left / 7));
      out.projProf = Math.min(total, Math.round(cur.prof + out.profWk * left / 7));
    }
    return out;
  }
  var api = { pace: pace, WINDOW: WINDOW, PACE_MIN: PACE_MIN, forecast: forecast, forecastLO: forecastLO, forecastBy: forecastBy, trend: trend, weakest: weakest, coverage: coverage, MIN: MIN, MIN_LO: MIN_LO, HALF: HALF, REPEAT: REPEAT, FADE: FADE, FADE_CAP: FADE_CAP, ANCHOR: ANCHOR };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FP513FORECAST = api;
})(typeof window !== 'undefined' ? window : this);
