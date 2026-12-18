/* FP513 readiness forecast by module and by learning objective (lab). Own implementation, dependency-free, read-only.
 * Input: saved attempts [{mod,questionKey,lo,correct,ts,src}], a map key->module (or key->LO), now (ms).
 * Method: recency-weighted correct rate (half-life HALF days) with a Beta(1,1) prior; the forecast is the
 * posterior mean and a ~80% interval. A repeat of a question already answered counts REPEAT^k as much (k = earlier
 * answers of that question): the exam asks unseen questions, and a remembered answer says little about the topic.
 * Fewer than MIN distinct questions -> "not enough data (n)". HALF and REPEAT were chosen on lab/sim-forecast.cjs.
 * Card self-grades (src 'card') are ignored. Never writes anything. A practice heuristic, not a pass probability. */
(function (root) {
  var HALF = 10, REPEAT = 1, MIN = 8, MIN_LO = 4, DAY = 86400000, COURSE = 'FP513';
  function modOf(a, keyMod) {
    // The question's own module wins (integrated-case items belong to Module 9 even though they carry another LO).
    if (a.questionKey && keyMod && keyMod[a.questionKey]) return keyMod[a.questionKey];
    if (a.lo) { var m = /(\d+)\./.exec(String(a.lo)); if (m) return +m[1]; }
    return 0;
  }
  function loOf(a, keyLo) { return (a.questionKey && keyLo && keyLo[a.questionKey]) || a.lo || ''; }
  // Generic: group -> estimate. groupOf(attempt) returns a group id present in `groups`, else the answer is skipped.
  function forecastBy(attempts, now, groupOf, groups, o) {
    o = o || {};
    var half = o.half || HALF, rep = o.repeat == null ? REPEAT : o.repeat, min = o.min || MIN, per = {}, seen = {};
    groups.forEach(function (g) { per[g] = { n: 0, q: 0, w: 0, wok: 0 }; });
    var list = (attempts || []).filter(function (a) { return a && a.mod === COURSE && a.src !== 'card' && a.ts && a.ts <= now; });
    if (rep !== 1) list = list.slice().sort(function (x, y) { return x.ts - y.ts; });
    list.forEach(function (a) {
      var g = groupOf(a), p = per[g]; if (!p) return;
      var k = a.questionKey ? (seen[a.questionKey] || 0) : 0; if (a.questionKey) seen[a.questionKey] = k + 1;
      var w = Math.pow(0.5, (now - a.ts) / DAY / half) * (k ? Math.pow(rep, k) : 1);
      p.n++; if (!k) p.q++; p.w += w; if (a.correct) p.wok += w;
    });
    return groups.map(function (g) {
      var p = per[g];
      if (p.q < min) return { id: g, n: p.n, q: p.q, ok: false, label: 'not enough data (' + p.q + ')' };
      var a = p.wok + 1, b = p.w - p.wok + 1, mean = a / (a + b), sd = Math.sqrt(a * b / ((a + b) * (a + b) * (a + b + 1)));
      var lo = Math.max(0, mean - 1.28 * sd), hi = Math.min(1, mean + 1.28 * sd);
      return { id: g, n: p.n, q: p.q, ok: true, p: mean, lo: lo, hi: hi, label: Math.round(mean * 100) + '% (' + Math.round(lo * 100) + '–' + Math.round(hi * 100) + '%, n=' + p.q + ')' };
    });
  }
  function forecast(attempts, now, keyMod, mods, o) {
    return forecastBy(attempts, now, function (a) { return modOf(a, keyMod); }, mods || [1, 2, 3, 4, 5, 6, 7, 8, 9], o).map(function (r) { r.mod = r.id; return r; });
  }
  // Learning objectives (ids like "LO 4.2.1"); thinner evidence per objective, so the floor is MIN_LO questions.
  function forecastLO(attempts, now, keyLo, los, o) {
    o = o || {};
    return forecastBy(attempts, now, function (a) { return loOf(a, keyLo); }, los || [], { half: o.half, repeat: o.repeat, min: o.min || MIN_LO }).map(function (r) { r.lo = r.id; return r; });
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
  var api = { forecast: forecast, forecastLO: forecastLO, forecastBy: forecastBy, trend: trend, weakest: weakest, coverage: coverage, MIN: MIN, MIN_LO: MIN_LO, HALF: HALF, REPEAT: REPEAT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FP513FORECAST = api;
})(typeof window !== 'undefined' ? window : this);
