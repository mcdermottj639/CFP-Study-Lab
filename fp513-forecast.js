/* FP513 readiness forecast by module (lab). Own implementation, dependency-free, read-only.
 * Input: saved attempts [{mod,questionKey,lo,correct,ts,src}], a map key->module, now (ms).
 * Method: recency-weighted correct rate (half-life HALF days) with a Beta(1,1) prior; the forecast
 * is the posterior mean and a ~80% interval. Fewer than MIN weighted-free answers -> "not enough data (n)".
 * Card self-grades (src 'card') are ignored. Never writes anything. A practice heuristic, not a pass probability. */
(function (root) {
  var HALF = 21, MIN = 8, DAY = 86400000;
  function modOf(a, keyMod) {
    // The question's own module wins (integrated-case items belong to Module 9 even though they carry another LO).
    if (a.questionKey && keyMod && keyMod[a.questionKey]) return keyMod[a.questionKey];
    if (a.lo) { var m = /(\d+)\./.exec(String(a.lo)); if (m) return +m[1]; }
    return 0;
  }
  function forecast(attempts, now, keyMod, mods) {
    var list = mods || [1, 2, 3, 4, 5, 6, 7, 8, 9], per = {};
    list.forEach(function (m) { per[m] = { mod: m, n: 0, w: 0, wok: 0 }; });
    (attempts || []).forEach(function (a) {
      if (!a || a.mod !== 'FP513' || a.src === 'card' || !a.ts) return;
      var m = modOf(a, keyMod), p = per[m]; if (!p) return;
      var w = Math.pow(0.5, Math.max(0, now - a.ts) / DAY / HALF);
      p.n++; p.w += w; if (a.correct) p.wok += w;
    });
    return list.map(function (m) {
      var p = per[m];
      if (p.n < MIN) return { mod: m, n: p.n, ok: false, label: 'not enough data (' + p.n + ')' };
      var a = p.wok + 1, b = p.w - p.wok + 1, mean = a / (a + b), sd = Math.sqrt(a * b / ((a + b) * (a + b) * (a + b + 1)));
      var lo = Math.max(0, mean - 1.28 * sd), hi = Math.min(1, mean + 1.28 * sd);
      return { mod: m, n: p.n, ok: true, p: mean, lo: lo, hi: hi, label: Math.round(mean * 100) + '% (' + Math.round(lo * 100) + '–' + Math.round(hi * 100) + '%, n=' + p.n + ')' };
    });
  }
  function weakest(rows) {
    var ok = rows.filter(function (r) { return r.ok; });
    if (ok.length) return ok.slice().sort(function (x, y) { return x.p - y.p; })[0].mod;
    var thin = rows.slice().sort(function (x, y) { return x.n - y.n; })[0];
    return thin ? thin.mod : null; // nothing measurable: start where there is least evidence
  }
  function coverage(rows) { return rows.filter(function (r) { return r.ok; }).length + ' / ' + rows.length; }
  var api = { forecast: forecast, weakest: weakest, coverage: coverage, MIN: MIN, HALF: HALF };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FP513FORECAST = api;
})(typeof window !== 'undefined' ? window : this);
