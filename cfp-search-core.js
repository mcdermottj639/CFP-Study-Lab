/* CFP Study Lab — search engine core (v2.119.0). Dependency-free; runs in the browser
 * (window.CFPSearchCore) and in Node (module.exports) so tests can pin behavior.
 *
 * Jack, Dec 10 2026: searching for a tough practice question was hard — exact-phrase only,
 * one reader at a time, and cards/questions weren't searchable. This core gives:
 *   - word matching in any order, light stemming (plurals, -ed/-ing), small typos
 *     (edit distance 1, 2 for long words) and prefixes ("amortiz" → amortization);
 *   - CFP shorthand ↔ full phrase (RMD ↔ required minimum distribution, ILIT, QTIP …);
 *   - paste mode: a whole practice question → its key terms (rare words in the app's
 *     own material win; filler like "which of the following" and client names drop out);
 *   - IDF-weighted ranking with a coverage term so a result that has every key term beats
 *     one that repeats a single term, plus a title boost and a nearness bonus.
 * Nothing here touches saved progress. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CFPSearchCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STOP = toSet('a an the and or but if then than that this these those of to in on at by for from with without into onto over under as is are was were be been being am do does did done has have had having it its it\'s they them their there here he she him her his hers we us our you your i me my mine what when where who whom whose why how which while also any each other such same so very can may might must will shall just only not no nor too more most less least much many few all both either neither one two per via vs about after before during between through up down out off again further once own s t');
  // Question-stem filler: dropped when a whole question is pasted (never from typed searches).
  var FILLER = toSet('following best describes describe describing statement statements true false correct incorrect accurate inaccurate answer answers option options choice choices regarding concerning except assume assuming assumed given based information client clients planner planners advisor would should could likely recommend recommended recommendation appropriate inappropriate consider considered considering following mr mrs ms dr year years old age aged currently current wants want wishes asked asks ask question questions situation scenario case concern concerned explain explains identify determine determined calculate calculated compute approximately approximate amount amounts following: which? i ii iii iv v vi a. b. c. d. none above below both only new better good owns owned section select selected statement following true? purchase? want?');

  // CFP shorthand. Each phrase (stemmed) found in text becomes the abbreviation token, and a
  // typed abbreviation matches the phrase — so "rmd" and "required minimum distributions" meet.
  var ABBR = [
    ['rmd', 'required minimum distribution'], ['ilit', 'irrevocable life insurance trust'],
    ['qtip', 'qualified terminable interest property'], ['nua', 'net unrealized appreciation'],
    ['hsa', 'health savings account'], ['fsa', 'flexible spending account'], ['fsa', 'flexible spending arrangement'],
    ['hra', 'health reimbursement arrangement'], ['hra', 'health reimbursement account'],
    ['ltc', 'long term care'], ['esop', 'employee stock ownership plan'], ['espp', 'employee stock purchase plan'],
    ['iso', 'incentive stock option'], ['nqso', 'nonqualified stock option'], ['nqso', 'non qualified stock option'],
    ['rsu', 'restricted stock unit'], ['sepp', 'substantially equal periodic payment'],
    ['sep', 'simplified employee pension'], ['pbgc', 'pension benefit guaranty corporation'],
    ['erisa', 'employee retirement income security act'], ['qdro', 'qualified domestic relations order'],
    ['ira', 'individual retirement account'], ['ira', 'individual retirement arrangement'],
    ['cola', 'cost of living adjustment'], ['agi', 'adjusted gross income'], ['magi', 'modified adjusted gross income'],
    ['amt', 'alternative minimum tax'], ['niit', 'net investment income tax'], ['qbi', 'qualified business income'],
    ['gstt', 'generation skipping transfer tax'], ['gstt', 'generation skipping transfer'], ['gstt', 'generation skipping tax'],
    ['utma', 'uniform transfers to minors act'], ['ugma', 'uniform gifts to minors act'],
    ['esa', 'education savings account'], ['fafsa', 'free application for federal student aid'],
    ['efc', 'expected family contribution'], ['sai', 'student aid index'], ['tvm', 'time value of money'],
    ['npv', 'net present value'], ['irr', 'internal rate of return'], ['ytm', 'yield to maturity'], ['ytc', 'yield to call'],
    ['capm', 'capital asset pricing model'], ['apt', 'arbitrage pricing theory'], ['sml', 'security market line'],
    ['cml', 'capital market line'], ['emh', 'efficient market hypothesis'], ['mpt', 'modern portfolio theory'],
    ['reit', 'real estate investment trust'], ['etf', 'exchange traded fund'], ['uit', 'unit investment trust'],
    ['nav', 'net asset value'], ['cpi', 'consumer price index'], ['fomc', 'federal open market committee'],
    ['fdic', 'federal deposit insurance corporation'], ['sipc', 'securities investor protection corporation'],
    ['finra', 'financial industry regulatory authority'], ['cd', 'certificate of deposit'],
    ['hmo', 'health maintenance organization'], ['ppo', 'preferred provider organization'], ['hdhp', 'high deductible health plan'],
    ['cobra', 'consolidated omnibus budget reconciliation act'], ['aca', 'affordable care act'],
    ['ssdi', 'social security disability insurance'], ['ssi', 'supplemental security income'],
    ['pia', 'primary insurance amount'], ['fra', 'full retirement age'], ['aime', 'average indexed monthly earnings'],
    ['ul', 'universal life'], ['vul', 'variable universal life'], ['iul', 'indexed universal life'],
    ['mec', 'modified endowment contract'], ['grat', 'grantor retained annuity trust'], ['grut', 'grantor retained unitrust'],
    ['qprt', 'qualified personal residence trust'], ['crat', 'charitable remainder annuity trust'],
    ['crut', 'charitable remainder unitrust'], ['clat', 'charitable lead annuity trust'], ['clut', 'charitable lead unitrust'],
    ['daf', 'donor advised fund'], ['poa', 'power of attorney'], ['heloc', 'home equity line of credit'],
    ['ltv', 'loan to value'], ['piti', 'principal interest taxes insurance'], ['piti', 'principal interest tax insurance'],
    ['fica', 'federal insurance contributions act'], ['sd', 'standard deviation'], ['cv', 'coefficient of variation'],
    ['ddm', 'dividend discount model'], ['dcf', 'discounted cash flow'], ['spia', 'single premium immediate annuity'],
    ['qlac', 'qualified longevity annuity contract'], ['hecm', 'home equity conversion mortgage'],
    ['adr', 'american depositary receipt'], ['twr', 'time weighted return'], ['dwr', 'dollar weighted return'],
    ['tey', 'taxable equivalent yield'], ['mmda', 'money market deposit account'], ['gic', 'guaranteed investment contract'],
    ['ptp', 'publicly traded partnership'], ['mlp', 'master limited partnership'], ['llc', 'limited liability company'],
    ['flp', 'family limited partnership'], ['ab', 'a b trust'], ['csv', 'cash surrender value'],
    ['coi', 'cost of insurance'], ['ad&d', 'accidental death dismemberment']
  ];
  var ALIAS = { ltci: 'ltc', nso: 'nqso', gst: 'gstt', roth: 'roth', '401k': '401k', mmf: 'mmf', sepira: 'sep' };

  function toSet(s) { var o = Object.create(null); s.split(/\s+/).forEach(function (w) { if (w) o[w] = 1; }); return o; }

  var ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', rsquo: "'", lsquo: "'",
    ldquo: '"', rdquo: '"', rarr: ' ', larr: ' ', times: 'x', divide: '/', middot: ' ', hellip: ' ', reg: '', trade: '', copy: '', sect: 'section ' };
  function plain(html) {
    return String(html == null ? '' : html)
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(+n); })
      .replace(/&([a-z]+);/gi, function (m, n) { return ENT[n.toLowerCase()] != null ? ENT[n.toLowerCase()] : ' '; })
      .replace(/\s+/g, ' ').trim();
  }

  function stem(w) {
    if (w.length <= 3 || /\d/.test(w)) return w;
    var o = w;
    if (/ies$/.test(w) && w.length > 4) w = w.slice(0, -3) + 'y';
    else if (/sses$/.test(w)) w = w.slice(0, -2);
    else if (/s$/.test(w) && !/(ss|us|is)$/.test(w)) w = w.slice(0, -1);
    if (/ing$/.test(w) && w.length > 5) w = w.slice(0, -3);
    else if (/ed$/.test(w) && w.length > 4) w = w.slice(0, -2);
    if (w !== o && /([bdfgklmnprt])\1$/.test(w)) w = w.slice(0, -1);   // deferr → defer
    if (/e$/.test(w) && w.length > 4) w = w.slice(0, -1);              // require/required → requir
    return w;
  }

  // Raw word list (lowercase surface forms) with 401(k)/403(b)/457(b) and Sec. 1035 kept whole.
  function words(text) {
    var t = plain(text).toLowerCase()
      .replace(/\b(401|403|457)\s*\(\s*([a-z])\s*\)/g, '$1$2')
      .replace(/\b(401|403|457)\s*-\s*([a-z])\b/g, '$1$2')
      .replace(/\bsec(?:tion|\.)?\s*(\d{2,4}[a-z]?)\b/g, 'section $1')
      .replace(/[’']s\b/g, '')
      .replace(/ad\s*&\s*d/g, 'ad&d')
      .replace(/[^a-z0-9&%$.]+/g, ' ')
      .replace(/(\d)\.(\d)/g, '$1_$2')
      .replace(/\./g, ' ').replace(/_/g, '.');
    return t.split(' ').filter(Boolean);
  }

  var PHRASES = ABBR.map(function (p) { return { abbr: p[0], toks: p[1].split(' ').map(stem) }; })
    .sort(function (a, b) { return b.toks.length - a.toks.length; });
  var PHRASE_BY_FIRST = Object.create(null);
  PHRASES.forEach(function (p) { (PHRASE_BY_FIRST[p.toks[0]] = PHRASE_BY_FIRST[p.toks[0]] || []).push(p); });
  var ABBR_SET = toSet(ABBR.map(function (p) { return p[0]; }).join(' '));

  // Tokens (stemmed, stop words removed, shorthand phrases folded to their abbreviation).
  // Each token keeps its surface word so the UI can show/highlight what the person typed.
  function tokens(text, opts) {
    opts = opts || {};
    var ws = words(text), st = ws.map(function (w) { return ALIAS[w] || stem(w); }), out = [];
    for (var i = 0; i < st.length; i++) {
      var cands = PHRASE_BY_FIRST[st[i]], hit = null;
      if (cands) for (var c = 0; c < cands.length && !hit; c++) {
        var p = cands[c], ok = true;
        for (var j = 1; j < p.toks.length; j++) {
          // allow stop words between phrase words to be skipped only when the phrase itself has them
          if (st[i + j] !== p.toks[j]) { ok = false; break; }
        }
        if (ok) hit = p;
      }
      if (hit) {
        out.push({ t: hit.abbr, w: ws.slice(i, i + hit.toks.length).join(' '), abbr: 1 });
        // Indexed text keeps the phrase's own words too, so "qualified longevity annuity" (no "contract")
        // still finds a card that spells out "Qualified Longevity Annuity Contract (QLAC)".
        if (opts.index) for (var q = 0; q < hit.toks.length; q++) if (!STOP[ws[i + q]] && !STOP[hit.toks[q]]) out.push({ t: hit.toks[q], w: ws[i + q] });
        i += hit.toks.length - 1; continue;
      }
      var t = st[i];
      if (STOP[ws[i]] || STOP[t]) continue;
      if (opts.paste && (FILLER[ws[i]] || FILLER[t])) continue;
      if (!/[a-z]/.test(t) && !opts.keepNumbers && !/^(401|403|457|529|1031|1035|2503|72|79|83|121|179|1244|6166|6013)$/.test(t)) continue;
      if (t.length < 2 && !ABBR_SET[t]) continue;
      out.push({ t: t, w: ws[i] });
    }
    return out;
  }

  // ---- index ----
  // docs: [{id, title, text, ...anything}] — text may be HTML; title is weighted higher.
  function buildIndex(docs) {
    var df = Object.create(null), out = [];
    docs.forEach(function (d) {
      var tt = tokens(d.title || '', { index: 1 }), bt = tokens((d.title || '') + ' . ' + (d.text || ''), { index: 1 });
      var title = Object.create(null), tf = Object.create(null), pos = Object.create(null);
      tt.forEach(function (x) { title[x.t] = 1; });
      bt.forEach(function (x, i) { tf[x.t] = (tf[x.t] || 0) + 1; (pos[x.t] = pos[x.t] || []).push(i); });
      Object.keys(tf).forEach(function (k) { df[k] = (df[k] || 0) + 1; });
      out.push({ doc: d, title: title, tf: tf, pos: pos, len: bt.length });
    });
    var vocab = Object.keys(df);
    return { entries: out, df: df, n: out.length, vocab: vocab, byLen: groupByLen(vocab) };
  }
  function groupByLen(v) { var g = Object.create(null); v.forEach(function (w) { (g[w.length] = g[w.length] || []).push(w); }); return g; }

  function idf(ix, t) { var d = ix.df[t] || 0; return Math.log(1 + (ix.n - d + 0.5) / (d + 0.5)); }

  function editDist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var best = i;
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      var prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }

  // A query term → the index terms it may match, each with a strength factor.
  function expand(ix, t) {
    var alts = [];
    if (ix.df[t]) alts.push({ t: t, f: 1 });
    if (t.length >= 4 && !/\d/.test(t)) {
      // prefix: "amortiz" → amortization; "depreciat" → depreciation
      for (var L = t.length + 1; L <= t.length + 9; L++) (ix.byLen[L] || []).forEach(function (w) {
        if (w.lastIndexOf(t, 0) === 0) alts.push({ t: w, f: ix.df[t] ? 0.55 : 0.85 });
      });
    }
    if (t.length >= 5 && !/\d/.test(t) && !ix.df[t]) {
      var max = t.length >= 8 ? 2 : 1;
      for (var L2 = t.length - max; L2 <= t.length + max; L2++) (ix.byLen[L2] || []).forEach(function (w) {
        if (w[0] !== t[0] && max === 1) return;
        var d = editDist(t, w, max); if (d <= max) alts.push({ t: w, f: d === 1 ? 0.8 : 0.6 });
      });
    }
    // keep the strongest few, de-duplicated
    var seen = Object.create(null);
    alts.sort(function (a, b) { return b.f - a.f || (ix.df[b.t] || 0) - (ix.df[a.t] || 0); });
    return alts.filter(function (a) { if (seen[a.t]) return false; seen[a.t] = 1; return true; }).slice(0, 8);
  }

  // Paste mode: pick the key terms of a whole question — rare-in-this-app words first.
  function keyTerms(ix, text, max) {
    max = max || 10;
    var toks = tokens(text, { paste: true }), agg = Object.create(null), order = [];
    toks.forEach(function (x) {
      if (!agg[x.t]) { agg[x.t] = { t: x.t, w: x.w, n: 0, abbr: !!x.abbr }; order.push(x.t); }
      agg[x.t].n++;
    });
    var list = order.map(function (k) { return agg[k]; }).filter(function (a) {
      var d = ix.df[a.t] || 0;
      if (!d) { var ex = expand(ix, a.t); if (!ex.length) return false; a.fuzzy = 1; }   // names / words the material never uses
      return d <= ix.n * 0.22 || a.abbr;                                                // too common to help
    });
    list.forEach(function (a) { a.score = idf(ix, a.fuzzy ? (expand(ix, a.t)[0] || {}).t || a.t : a.t) * (1 + Math.log(a.n)) * (a.abbr ? 1.6 : 1); });
    list.sort(function (a, b) { return b.score - a.score; });
    return list.slice(0, max).map(function (a) { return { t: a.t, w: a.w, abbr: a.abbr }; });
  }

  function looksPasted(text) {
    var s = String(text || '').trim();
    return s.length >= 110 || s.split(/\s+/).length >= 16 || /\n\s*(?:[a-d][.)]|\([a-d]\))\s/i.test(s);
  }

  // Search. query: string (typed) or {terms:[{t}], paste:true}. Returns ranked hits:
  // [{e (index entry), doc, score, cov (0..1 share of key-term weight matched), hits:{term:matchedIndexTerm}}]
  function search(ix, query, opts) {
    opts = opts || {};
    var terms;
    if (typeof query === 'string') {
      var seen = Object.create(null);
      terms = tokens(query).filter(function (x) { if (seen[x.t]) return false; seen[x.t] = 1; return true; });
    } else terms = query.terms || [];
    if (!terms.length) return { hits: [], terms: [], partial: false };
    var groups = terms.map(function (x) {
      var alts = expand(ix, x.t);
      var w = alts.length ? Math.max(0.4, idf(ix, alts[0].t)) : 0;
      return { t: x.t, w: w, alts: alts, word: x.w };
    }).filter(function (g) { return g.alts.length; });
    var totalW = groups.reduce(function (s, g) { return s + g.w; }, 0);
    if (!groups.length) return { hits: [], terms: terms, groups: [], partial: false };
    var res = [];
    ix.entries.forEach(function (e) {
      var sc = 0, got = 0, hits = {}, nGot = 0, firstPos = [];
      groups.forEach(function (g) {
        var best = 0, bt = null;
        for (var i = 0; i < g.alts.length; i++) {
          var a = g.alts[i], tf = e.tf[a.t]; if (!tf) continue;
          var s = a.f * ((e.title[a.t] ? 2.2 : 0) + 1 + 0.35 * Math.min(Math.log(tf) / Math.LN2, 3));
          if (s > best) { best = s; bt = a.t; }
        }
        if (best) { sc += g.w * best; got += g.w; nGot++; hits[g.t] = bt; firstPos.push(e.pos[bt]); }
      });
      if (!nGot) return;
      var cov = totalW ? got / totalW : 0;
      var near = 1;
      if (firstPos.length >= 2 && !opts.paste) near = nearBonus(firstPos);
      var lenNorm = 1 + 0.18 * Math.log(1 + e.len / 120) / Math.LN2;
      var typeW = opts.typeWeight && opts.typeWeight(e.doc) || 1;
      var score = sc / lenNorm * Math.pow(0.25 + cov, 2) * near * typeW;
      res.push({ e: e, doc: e.doc, score: score, cov: cov, n: nGot, hits: hits });
    });
    var all = groups.length, partial = false;
    if (!opts.paste && all > 1) {
      var full = res.filter(function (r) { return r.n === all; });
      if (full.length) res = full; else partial = true;
    }
    res.sort(function (a, b) { return b.score - a.score; });
    return { hits: res, terms: terms, groups: groups, partial: partial };
  }
  function nearBonus(lists) {
    // smallest window covering one position from each list (lists are short; greedy is fine)
    var ptr = lists.map(function () { return 0; }), best = Infinity;
    for (;;) {
      var lo = Infinity, hi = -Infinity, li = -1;
      for (var k = 0; k < lists.length; k++) { var v = lists[k][ptr[k]]; if (v < lo) { lo = v; li = k; } if (v > hi) hi = v; }
      if (hi - lo < best) best = hi - lo;
      ptr[li]++; if (ptr[li] >= lists[li].length) break;
    }
    var span = best - (lists.length - 1);
    return span <= 0 ? 1.45 : span <= 6 ? 1.25 : span <= 20 ? 1.08 : 1;
  }

  // Best sentence(s) for a snippet + the surface words to highlight.
  function snippet(text, hitTerms, maxLen) {
    maxLen = maxLen || 220;
    var p = plain(text);
    var want = Object.create(null); hitTerms.forEach(function (t) { want[t] = 1; });
    var sents = p.replace(/([.!?;:])\s+/g, '$1\u0001').split(/\u0001|\s+[•·]\s+/);
    var best = null, bestN = -1;
    sents.forEach(function (s, i) {
      var n = 0, got = Object.create(null);
      tokens(s, { index: 1 }).forEach(function (x) { if (want[x.t] && !got[x.t]) { got[x.t] = 1; n++; } });
      if (n > bestN) { bestN = n; best = i; }
    });
    var out = sents[best] || p;
    if (out.length < 90 && sents[best + 1]) out += ' ' + sents[best + 1];
    if (out.length > maxLen) out = out.slice(0, maxLen).replace(/\s\S*$/, '') + ' …';
    return { text: out, lead: best > 0 };
  }

  // Which words in `text` should be highlighted for these index terms (works on surface words).
  function highlightWords(text, hitTerms) {
    var want = Object.create(null); hitTerms.forEach(function (t) { want[t] = 1; });
    var marks = Object.create(null);
    tokens(text, { keepNumbers: true, index: 1 }).forEach(function (x) { if (want[x.t]) marks[x.w] = 1; });
    return Object.keys(marks);
  }

  return { plain: plain, stem: stem, words: words, tokens: tokens, buildIndex: buildIndex, expand: expand,
    keyTerms: keyTerms, looksPasted: looksPasted, search: search, snippet: snippet, highlightWords: highlightWords,
    editDist: editDist, ABBR: ABBR };
});
