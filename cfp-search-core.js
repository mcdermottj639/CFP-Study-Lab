/* CFP Study Lab — search engine core (v2.119.0; paste-mode tuning v2.119.1). Dependency-free; runs in the browser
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
  var FILLER = toSet('following best describes describe describing statement statements true false correct incorrect accurate inaccurate answer answers option options choice choices regarding concerning except assume assuming assumed given based information client clients planner planners advisor would should could likely recommend recommended recommendation appropriate inappropriate consider considered considering following mr mrs ms dr year years old age aged currently current wants want wishes asked asks ask question questions situation scenario case concern concerned explain explains identify determine determined calculate calculated compute approximately approximate amount amounts following: which? i ii iii iv v vi a. b. c. d. none above below both only new better good owns owned section select selected statement following true? purchase? want? recently recent according accordingly calculation calculations respectively however therefore thus please note like know knows tell tells told say says said mention mentions mentioned indicate indicates indicated come comes came make makes made take takes took see had just must herself himself themselves happen happens happened since bought extra let rather comparing compare compares compared' +
    // Everyday adverbs and connectors (search lab, Dec 28 2026). Left out: even (break-even), entire (entire contract), back, put.
    ' never ever every still often always away entirely far got hoped sure simply twice mostly ahead already whether instead' +
    // Connectors and pronouns like "all" and "if" (search lab, Dec 30 2026). Left out: even (above), several (it lost a choices case).
    ' although though until till because unless whereas despite besides among throughout upon toward towards beyond behind across near another everyone everybody everything anyone anything someone somebody something nobody nothing enough whatever whenever whichever almost nearly quite perhaps maybe else otherwise meanwhile');
  // Pasted: "what kind of policy" asks nothing about kinds, and "for six months" is how long the story ran. "Like-kind",
  // "ten-year rule" and "seven-pay" keep their words. Five stays (search lab, Dec 30 2026: dropping it cost a top-3 place).
  var KINDOF = toSet('kind kinds sort sorts'), SPANNUM = toSet('two three four six seven eight nine ten eleven twelve'), SPAN = toSet('hours days weeks months years');
  // A filler word stays when it is the first half of a CFP term (search lab, Dec 17 2026: "current yield" lost "current").
  var KEEPNEXT = { current: toSet('yield ratio asset liability') };
  // "7-pay" and "seven pay", "5-year" and "five year" are the same words (a digit joined to a word by a hyphen).
  var NUMW = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };
  // In a typed search a number word sharpens the ranking but is not required: "10-year treasury" still finds
  // every treasury + year result, and "seven pay test" no longer fails when the material writes "7-pay".
  var SOFTNUM = toSet('two three four five six seven eight nine ten'.split(' ').map(stem).join(' '));

  // Common client first names used in question stories (paste mode only, and only when the pasted text
  // capitalizes every use). Names that double as CFP words are left out on purpose: bill, grant, mark,
  // frank, hope, cliff, sue, max, rich, penny, art, will, may, june, april, faith, joy, chase, miles, earl.
  var FIRST = toSet('aaron abby adam adrian aiden alan albert alex alexa alexander alexis alice alicia allen allison amanda amber amy andrea andrew andy angela anita ann anna anne annie anthony antonio ashley audrey austin barbara barry becky ben benjamin beth betty beverly billy blake bob bobby bonnie brad bradley brandon brenda brian brianna bruce bryan caleb cameron carl carla carlos carmen carol caroline carolyn carrie catherine cathy charles charlie charlotte cheryl chloe chris christian christina christine christopher cindy claire clara clarence cody colin connie connor craig crystal curtis cynthia daisy dan dana daniel danielle danny darlene darren dave david dawn dean deborah debra denise dennis derek diana diane dianne don donald donna doris dorothy doug douglas dustin dylan ed eddie edgar edith edna edward edwin eileen elaine eleanor elena eli elizabeth ella ellen emily emma eric erica erin ethan eugene eva evan evelyn felicia fiona florence frances francis fred frederick gabriel gail gary gavin george gerald gina gladys glen glenn gloria gordon grace graham greg gregory hal hank hannah harold harry heather heidi helen henry herbert holly howard ian irene isaac isabel isabella ivan jack jackie jacob jacqueline jake james jamie jan jane janet janice jared jasmine jason jay jean jeff jeffrey jen jenna jennifer jenny jeremy jerry jesse jessica jill jim jimmy joan joann joanne joe joel john johnny jon jonathan jordan jose joseph josh joshua joyce juan judith judy julia julian julie justin karen karl kate katherine kathleen kathryn kathy katie kayla keith kelly ken kenneth kevin kim kimberly kyle larry laura lauren laurie lawrence leah lee leo leon leonard leslie lillian linda lindsay lisa liz logan lois lori louis louise lucas lucy luis luke lydia lynn mabel maggie marcus margaret maria marie marilyn mario marion marjorie marlene marsha martha martin marvin mary mason matt matthew maureen megan melanie melinda melissa michael michele michelle mike mildred mitchell molly monica morgan nadia nancy naomi natalie natasha nathan neil nicholas nick nicole nina noah nora norma oliver olivia oscar paige pam pamela patricia patrick patty paul paula pauline peggy pete peter phil philip phillip phyllis priya rachel ralph randy raymond rebecca regina renee rhonda ricardo richard rick ricky rita robert roberta robin rodney roger ron ronald rosa rose rosemary roy ruby russell ruth ryan sally sam samantha samuel sandra sandy sara sarah scott sean seth shane shannon sharon shawn sheila shelly sherry shirley sophia sophie stacy stan stanley stella stephanie stephen steve steven stuart susan suzanne sylvia tamara tammy tanya tara ted teresa terri terry thelma theresa thomas tiffany tim timothy tina todd tom tommy tony tracy travis trevor troy tyler valerie vanessa vera veronica vicki victor victoria vincent violet virginia vivian walter wanda warren wayne wendy wesley whitney william willie yolanda yvonne zach zachary zoe');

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
    ['coi', 'cost of insurance'], ['ad&d', 'accidental death dismemberment'],
    ['moop', 'maximum out of pocket'], ['moop', 'out of pocket maximum'], ['moop', 'out of pocket limit'], ['moop', 'out of pocket max'], ['moop', 'max out of pocket'], ['oop', 'out of pocket'],
    ['ownocc', 'own occupation'], ['ownocc', 'own occ'], ['anyocc', 'any occupation'], ['anyocc', 'any occ'],
    ['regz', 'regulation z'], ['regz', 'reg z'], ['tila', 'truth in lending act'], ['tila', 'truth in lending'],
    // Shorthand the study material itself defines in brackets (search lab, Dec 19 2026). Phrases made only of everyday
    // words ("holding period return", "actual cash value") used to lose every word to the too-common filter in a paste.
    // Left out on purpose: pv, fv, di, vl (measured: pushed the right result from 1st to 2nd), go, tips, sec, rc.
    ['acv', 'actual cash value'], ['pap', 'personal auto policy'], ['bop', 'businessowners policy'],
    ['bop', 'business owners policy'], ['eia', 'equity indexed annuity'], ['eiul', 'equity indexed universal life'],
    ['boe', 'business overhead expense'], ['nar', 'net amount at risk'], ['nfip', 'national flood insurance program'],
    ['cpp', 'commercial package policy'], ['plup', 'personal liability umbrella policy'], ['um', 'uninsured motorist'],
    ['uim', 'underinsured motorist'], ['ltd', 'long term disability'], ['std', 'short term disability'],
    ['adl', 'activities of daily living'], ['hlv', 'human life value'], ['glwb', 'guaranteed lifetime withdrawal benefit'],
    ['gmib', 'guaranteed minimum income benefit'], ['gmab', 'guaranteed minimum accumulation benefit'],
    ['gmwb', 'guaranteed minimum withdrawal benefit'], ['rila', 'registered index linked annuity'],
    ['gdp', 'gross domestic product'], ['fmv', 'fair market value'], ['fcra', 'fair credit reporting act'],
    ['ecoa', 'equal credit opportunity act'], ['fcba', 'fair credit billing act'], ['apr', 'annual percentage rate'],
    ['aotc', 'american opportunity tax credit'], ['ear', 'effective annual rate'], ['hpr', 'holding period return'],
    ['oid', 'original issue discount'], ['noi', 'net operating income'], ['ips', 'investment policy statement'],
    ['taa', 'tactical asset allocation'], ['roe', 'return on equity'], ['eps', 'earnings per share'],
    ['dca', 'dollar cost averaging'], ['drip', 'dividend reinvestment plan'],
    ['pe', 'price to earnings'], ['pe', 'price earnings'], ['caprate', 'capitalization rate'], ['caprate', 'cap rate']
  ];
  var ALIAS = { copayment: 'copay', copayments: 'copay', copays: 'copay', ltci: 'ltc', nso: 'nqso', gst: 'gstt', roth: 'roth', '401k': '401k', mmf: 'mmf', sepira: 'sep' };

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
    var cut = false;
    if (/ing$/.test(w) && w.length > 5) { w = w.slice(0, -3); cut = true; }
    else if (/ed$/.test(w) && w.length > 4) { w = w.slice(0, -2); cut = true; }
    // deferr → defer, stopp → stop. Only after -ed/-ing, and never ll/ss/zz: "calls"/"calling" must stay with
    // "call" and "bills" with "bill" (v2.119.1 — a plural used to lose its last letter: calls → cal).
    if (cut && /([bdfgkmnprt])\1$/.test(w)) w = w.slice(0, -1);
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
      .replace(/\b([2-9]|10)-(?=[a-z])/g, function (_, n) { return NUMW[n] + ' '; })
      .replace(/ad\s*&\s*d/g, 'ad&d')
      .replace(/\bp\/(e|s|b|cf|fcf)\b/g, 'p$1')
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
        out.push({ t: hit.abbr, w: ws.slice(i, i + hit.toks.length).join(' '), abbr: 1, i: i, n: hit.toks.length });
        // Indexed text keeps the phrase's own words too, so "qualified longevity annuity" (no "contract")
        // still finds a card that spells out "Qualified Longevity Annuity Contract (QLAC)".
        if (opts.index) for (var q = 0; q < hit.toks.length; q++) if (!STOP[ws[i + q]] && !STOP[hit.toks[q]]) out.push({ t: hit.toks[q], w: ws[i + q] });
        // A typed search that spells the phrase out keeps its words as optional terms: they never filter a result out,
        // but a card that spells the phrase out still ranks above one that only mentions the shorthand in passing.
        if (opts.soft) for (var q2 = 0; q2 < hit.toks.length; q2++) if (!STOP[ws[i + q2]] && !STOP[hit.toks[q2]]) out.push({ t: hit.toks[q2], w: ws[i + q2], soft: 1 });
        i += hit.toks.length - 1; continue;
      }
      var t = st[i];
      // George is a scenario name in CFP questions, regardless of case or possessive.
      if (!opts.index && ws[i] === 'george') continue;
      if (STOP[ws[i]] || STOP[t]) continue;
      if (opts.paste && (FILLER[ws[i]] || FILLER[t]) && !(KEEPNEXT[ws[i]] && KEEPNEXT[ws[i]][st[i + 1]])) continue;
      if (opts.paste && ((KINDOF[ws[i]] && ws[i + 1] === 'of') || (SPANNUM[ws[i]] && SPAN[ws[i + 1]]))) continue;
      if (!/[a-z]/.test(t) && !opts.keepNumbers && !/^(401|403|457|529|1031|1035|2503|72|79|83|121|179|1244|6166|6013)$/.test(t)) continue;
      if (t.length < 2 && !ABBR_SET[t]) continue;
      out.push({ t: t, w: ws[i], i: i, n: 1 });
    }
    return out;
  }

  // ---- the measure a question asks for (search lab, Dec 23 2026) ----
  // "What is the conversion value of one bond?" names what the answer is about; the rating, the call date and the
  // analyst are side facts. Used in paste mode only. Counted: the phrase after "what is the", "calculate the",
  // "what ... does/would", or inside "what does ... mean". "What is this called?" and "which rule ..." ask FOR a name,
  // so they give nothing.
  var ASKEND = toSet('if when that who whom which does did do is are was were should would can could must will may mean means after before as using under assuming than while because used based be has have had it he she they you i we not where during until these those but');
  function askSentence(text) {
    var s = plain(text).replace(/\b(Mr|Mrs|Ms|Dr|St|vs|Inc|Co|U\.S)\./g, '$1').match(/[^.!?]*(?:\.\d[^.!?]*)*[.!?]?/g) || [];
    for (var i = s.length - 1; i >= 0; i--) if (/\?\s*$/.test(s[i]) || /^\s*(?:calculate|compute|determine|find|estimate)\b/i.test(s[i])) return s[i];
    return '';
  }
  // The words after the trigger, up to the first verb or punctuation mark (at most eight).
  function askWords(text) {
    var s = askSentence(text); if (!s || /\b(?:called|known as|termed|named)\b/i.test(s)) return [];
    var m = /\bwhat (?:does|do|did)\s+(.+?)\s+means?\b/i.exec(s) || /\bwhat\s+(?:is|are|was|were|will be|would be)\s+(.+)$/i.exec(s) ||
      /\b(?:calculate|compute|determine|find|estimate)\s+(.+)$/i.exec(s) || /\bwhat\s+((?!(?:is|are|was|were|will|would|does|do|did)\b).+)$/i.exec(s);
    if (!m) return [];
    var ws = m[1].replace(/[’']s\b/g, ' \u0001 ').replace(/s[’'](?=\s)/g, 's \u0001 ').replace(/-/g, ' ').split(/\s+/), out = [], prep = false;
    for (var i = 0; i < ws.length && out.length < 8; i++) {
      var w = ws[i].toLowerCase().replace(/[^a-z0-9&\u0001]/g, '');
      // An owner: "the bond's conversion value" → what follows it; "the Sharpe ratio of Ana's fund" → what comes before it.
      if (w === '\u0001') { if (prep) { out.pop(); break; } out = []; continue; }
      if (!w) continue;
      if (ASKEND[w]) break;
      if (/^(?:of|for|on|in|at|to|from|by|with|per)$/.test(w)) prep = true;
      out.push(w);
      if (/[,;:?.!()]$/.test(ws[i])) break;
    }
    return out;
  }
  function askTokens(text) {
    var seen = Object.create(null);
    return tokens(askWords(text).join(' ')).map(function (x) { return x.t; }).filter(function (t) { if (seen[t]) return false; seen[t] = 1; return true; });
  }
  // The longest run of those words that the material itself names: one title, card front or practice question's own ask
  // holds all of them ("total debt to income ratio" → debt income ratio). One plain word ("risk", "price") is too
  // general; one shorthand (HPR, NOI) is enough. A phrase that more than 2% of the material names says too little.
  function askedFor(ix, text) {
    var t = askTokens(text), most = Math.max(3, ix.n * 0.02);
    for (var n = t.length; n > 0; n--) for (var i = 0; i + n <= t.length; i++) {
      var run = t.slice(i, i + n), c = 0;
      if (n < 2 && !ABBR_SET[run[0]]) continue;
      for (var k = 0; k < ix.entries.length && c <= most; k++) if (holdsAll(ix.entries[k].head, run)) c++;
      if (c && c <= most) return run;
    }
    return [];
  }
  function holdsAll(head, run) { for (var i = 0; i < run.length; i++) if (!head[run[i]]) return false; return true; }

  // ---- the topic a question names (search lab, Dec 23 2026, evening) ----
  // Jack, about a story that ends "What is his total debt ratio?": "They're looking for debt ratio. Should be the one of
  // the easiest we have." The material names things in its titles, headings, card topics and formula names. When the
  // question sentence asks for one of those names, that name is the search: it leads the key terms as one chip, decides
  // the results, and another word stays only when the results for that name use it too. No name found: nothing changes.
  var PREP = toSet('of for on in at from by with per about against between within');
  // A title that lists several things names each of them: "Intrinsic & Time Value" → intrinsic value, time value;
  // "conversion value & premium" → conversion premium. Brackets hold another name: "real (inflation-adjusted) rate".
  function namesIn(title) {
    var out = [];
    function add(s, list) { var t = tokens(s).map(function (x) { return x.t; }); t.list = list; if (t.length && t.length <= 6) out.push(t); }
    plain(title).replace(/\s+EXAM$/, '').replace(/^Calc:\s*/, '').split(/\s+[\u00b7\u2022\u2014\u2013|-]\s+|[:;,]\s+/).forEach(function (part) {
      part = part.replace(/^M\d+\s+/, '');
      if (/^(?:LO\s*\d|Cheat sheet|Decision \d|TVM$)/i.test(part)) return;
      var b = /^(.*?)\s*\(([^)]+)\)\s*(.*)$/.exec(part);
      (b ? [b[1] + ' ' + b[3], b[2] + ' ' + b[3]] : [part]).forEach(function (f) {
        var c = f.split(/\s+(?:&|and|or|vs\.?|versus)\s+/i);
        add(f, c.length > 1); if (c.length < 2) return;
        var first = c[0].replace(/-/g, ' ').trim().split(/\s+/), last = c[c.length - 1].replace(/-/g, ' ').trim().split(/\s+/);
        c.forEach(function (x, i) {
          add(x);
          if (last.length > 1 && i < c.length - 1) add(x + ' ' + last[last.length - 1]);
          if (first.length > 1 && i) add(first.slice(0, -1).join(' ') + ' ' + x);
        });
      });
    });
    return out;
  }
  function ends(w) { return ASKEND[w] && w !== 'mean'; }                            // "the geometric mean" is a thing, not a verb
  // Runs of words with no verb, preposition or punctuation mark between them; tokens keep their place in the sentence.
  function phraseRuns(text) {
    var runs = [];
    plain(text).split(/[,;:?!]|\.(?=\s|$)/).forEach(function (seg) {
      var ws = words(seg), run = [], from = 0, prep = '';
      tokens(seg).forEach(function (x) {
        var cut = '';
        for (var k = from; k < x.i; k++) if (ends(ws[k]) || PREP[ws[k]] || ws[k] === 'and' || ws[k] === 'or') cut = ws[k];
        if (cut && run.length) { runs.push({ toks: run, prep: prep, seg: seg, ws: ws }); run = []; }
        if (cut || !run.length) prep = cut;
        run.push(x); from = x.i + x.n;
      });
      if (run.length) runs.push({ toks: run, prep: prep, seg: seg, ws: ws });
    });
    return runs;
  }
  function nameIndex(docs, entries) {
    var N = Object.create(null);
    docs.forEach(function (d, di) {
      var seen = Object.create(null), own = entries[di].named = Object.create(null);
      function mark(t, k) { var key = t.join(' '); if (seen[k + key]) return; seen[k + key] = 1; var n = N[key] = N[key] || { w: 0, t: 0, f: 0 }; n[k]++; }
      function inside(t, k) {
        for (var i = 0; i < t.length; i++) for (var n = 1; n <= 4 && i + n <= t.length; n++) if (n > 1 || ABBR_SET[t[i]]) mark(t.slice(i, i + n), k);
      }
      namesIn(d.title || '').forEach(function (t, i) { if (t.length > 1 || i === 0) { mark(t, 'w'); own[t.join(' ')] = 1; } if (!t.list) inside(t, 't'); });
      if (d.type === 'card') plain(d.text).split(' \u2014 ')[0].split(/[?.]\s/).slice(0, 1).forEach(function (front) {
        // "What is the conversion ratio formula?" is the card about the conversion ratio.
        var ask = runsOf(wanted(front.replace(/\([^)]*\)/g, ' ') + '?')), one = (ask[0] || []).filter(function (t) { return !TAIL[t]; });
        if (/^\s*what (?:is|are)\b/i.test(front) && one.length > 1 && one.length < 5) { mark(one, 'w'); mark(one, 't'); own[one.join(' ')] = 1; }
        // "What is the total debt (back-end) ratio" on the card Total debt ratio: back-end ratio is another name for it.
        var b = /^(.*?)\(([^)]+)\)(.*)$/.exec(front), T = tokens(d.title || '').map(function (x) { return x.t; });
        function runsOf(f) { return phraseRuns(f).map(function (r) { return r.toks.map(function (x) { return x.t; }); }); }
        (b ? [b[1] + b[3], b[2] + b[3]] : [front]).forEach(function (f) { runsOf(f).forEach(function (r) { inside(r, 'f'); }); });
        if (b && T.length > 1 && runsOf(b[1] + b[3]).some(function (r) { return T.every(function (t) { return r.indexOf(t) >= 0; }); })) {
          var other = runsOf(b[2] + b[3])[0] || []; if (other.length > 1) { mark(other, 'w'); mark(other, 't'); own[other.join(' ')] = 1; }
        }
      });
    });
    return N;
  }
  // The sentences that ask something, last one first: a question mark, "Calculate ...", or an unfinished statement in
  // front of the answer choices ("Her total debt ratio is closest to:").
  // "What type of risk does this show?" and "What emotional bias is this?" name the family and ask for the member: the
  // answer is one risk, one bias, and the section that explains it may never say "type of risk". So the family's name
  // does not decide alone (see byMember). "What current yield does it offer?" still names a measure, and so does a
  // pasted question that wants a number. Search lab, Dec 31 2026.
  var MEMBER = /\b(?:what|which)\s+(?:\w+\s+)?(?:types?|kinds?|sorts?|forms?|categor(?:y|ies)|class(?:es)?)\s+of\b/i;
  var FAMILY = /\bwhat\s+(?!(?:is|are|was|were|will|would|does|do|did|should|could|might|must|happens?|happened)\b)/i;
  var MEASURE = /\bwhat\s+(?:[\w-]+\s+){0,3}(?:returns?|rates?|yields?|prices?|values?|ratios?|percent(?:age)?|ranges?|payments?|premiums?|gains?|basis|amounts?|costs?|tax|income)\b/i;
  function asksForMember(text, s) {
    return MEMBER.test(s) || (FAMILY.test(s) && !/\bwhat (?:is|are|was|were)\b/i.test(s) && !MEASURE.test(s) && pasteKind(text) === 'concept');
  }
  function askParts(text) {
    var stemText = String(text == null ? '' : text).split(/\n\s*(?:\(?a[.)])\s/i)[0];
    var all = plain(stemText).replace(/\b(Mr|Mrs|Ms|Dr|St|vs|Inc|Co|U\.S)\./g, '$1').match(/[^.!?]*(?:\.\d[^.!?]*)*[.!?]?/g) || [], out = [];
    all = all.filter(function (x) { return /[a-z]/i.test(x); });
    for (var i = all.length - 1; i >= 0; i--) {
      var x = all[i].replace(/\([^)]*\)/g, ' '), open = i === all.length - 1 && !/\?\s*$/.test(x) &&
        /^(.+?)\s+(?:is|are|was|were|will be|would be|equals?)(?:\s+(?:closest|nearest|equal) to|\s+(?:approximately|about|most nearly))?\s*[:.]?\s*$/i.exec(x);
      if (/\b(?:called|known as|termed|named)\b/i.test(x)) continue;
      if (open) out.push({ np: open[1] });
      else if (/\?\s*$/.test(x) || /^\s*(?:calculate|compute|determine|find|estimate)\b/i.test(x)) out.push({ np: wanted(x), member: asksForMember(text, x), using: (/^\s*(?:using|under|applying|according to|based on|by)\s+([^,]+),/i.exec(x) || [])[1] });
    }
    return out;
  }
  // The part of a question that says what it wants: "what is the ...", "calculate ...", "closest to ...", "what would ... be".
  var GIVEN = toSet('with at by from per against within');                             // what follows is a given, not the ask
  function wanted(s) {
    var m = /\bwhat (?:does|do|did)\s+(.+?)\s+(?:mean|measure|represent)s?\b/i.exec(s) ||
      /\bwhat\s+(?:would|will|should|could|might|must)\s+(.+?)\s+be\b/i.exec(s) ||
      /\b(?:closest to|nearest to|equal to|about|regarding|concerning|measured by)\s+(.+)$/i.exec(s) ||
      /\b(?:what(?:[’']s|\s+(?:is|are|was|were|will be|would be))|how (?:much|large|big|high|low|long|great|many \w+) (?:is|are|was|were)|which of (?:the following|these) (?:is|are|represents?|equals?)|calculate|compute|determine|find|estimate)\s+(.+)$/i.exec(s) ||
      /\bwhat\s+((?!(?:is|are|was|were|will|would|does|do|did|should|could|might|must)\b).+)$/i.exec(s);
    if (!m) return '';
    var ws = m[1].split(/\s+/), out = [];
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i].toLowerCase().replace(/[^a-z]/g, '');
      if (ends(w) || GIVEN[w]) break;
      out.push(ws[i]); if (/[,;:?!.]$/.test(ws[i]) && !/^\d/.test(ws[i])) break;
    }
    return out.join(' ');
  }
  // How many teaching entries use these words side by side.
  function usedTogether(ix, t) {
    var c = 0;
    ix.entries.forEach(function (e) {
      if (e.doc.type === 'mcq' || !holdsAll(e.tf, t)) return;
      if (e.pos[t[0]].some(function (p) { for (var i = 1; i < t.length; i++) if (e.pos[t[i]].indexOf(p + i) < 0) return false; return true; })) c++;
    });
    return c;
  }
  var TAIL = toSet('formula calculation amount percentage percent figure number today now');
  function topicOf(ix, text) {
    var parts = askParts(text), most = Math.max(3, ix.n * 0.02), best;
    function size(x) { return x.abbr ? x.w.split(' ').filter(function (w) { return !STOP[w]; }).length : ABBR_SET[x.t] ? 2 : 1; }
    function consider(toks, plus, run) {
      var t = toks.map(function (x) { return x.t; }), n = ix.names[t.join(' ')], known = t.length === 1 && ABBR_SET[t[0]] && ix.edf[t[0]];
      if (!known && !(n && (n.w || n.t))) return;                                           // a card that only asks about it is not a title
      n = n || { w: 0, t: 0, f: 0 };
      var len = toks.reduce(function (a, x) { return a + size(x); }, 0);
      if (len < 2 && !(n.w && plus >= 1 && run.toks.length === 1)) return;          // one plain word: only when it is all the question asks for
      if (n.t > most) return;                                                       // names too much to say anything
      var sc = len + plus + (n.w ? 0.5 : n.t ? 0.2 : -1);                             // a name from a title beats a longer one only a card asks about
      if (!best || sc > best.sc) best = { sc: sc, t: t, toks: toks, run: run };
    }
    // A name counts only when it holds the noun the phrase ends on: "market risk premium" is a premium, not market risk.
    function endings(T) {
      var end = T.length, out = [];
      while (end > 1 && TAIL[T[end - 1].w]) end--;
      for (var i = Math.max(0, end - 5); i < end; i++) out.push(T.slice(i, end));
      return out;                                                                   // longest first
    }
    function windows(r, plus) {
      endings(r.toks).forEach(function (win) {
        if (win.length < 5) consider(win, plus, r);
        for (var g = 1; g < win.length - 1; g++) consider(win.slice(0, g).concat(win.slice(g + 1)), plus - 0.6, r);   // total debt (to income) ratio
      });
    }
    // "coefficient of determination", "rule of 72": the name itself holds the preposition
    function across(runs, plus) { if (runs[1] && /^(?:of|to|on|in|for)$/.test(runs[1].prep)) consider(runs[0].toks.concat(runs[1].toks), plus, { toks: runs[0].toks.concat(runs[1].toks), seg: runs[0].seg, ws: runs[0].ws }); }
    for (var q = 0; q < parts.length && !best; q++) {
      var member = parts[q].member;
      var runs = phraseRuns(parts[q].np), first = runs[0];
      if (first) {
        windows(first, 1);
        // "the price of the bond" is the bond price
        if (!best && runs[1] && runs[1].prep === 'of') for (var k = 1; k <= 2 && k <= runs[1].toks.length; k++) consider(runs[1].toks.slice(-k).concat(first.toks), 0.7, first);
        runs.slice(1).forEach(function (r) { windows(r, 0.5); });
        across(runs, 1);
        // "the bond's duration": one word can be the whole ask once its owner is set aside
        var owned = !best && /^(?:(?! (?:of|for|on|in|to) ).)*(?:[’']s|s[’']) (.+)$/i.exec(parts[q].np);
        if (owned) phraseRuns(owned[1]).slice(0, 1).forEach(function (r) { windows(r, 1); });
        // "geometric mean return": when the material hardly uses the whole phrase, the title at its front will do. It does
        // use "market risk premium", so that is not cut down to market risk.
        if (!best && first.toks.length > 2 && usedTogether(ix, first.toks.map(function (x) { return x.t; })) < 3) {
          windows({ toks: first.toks.slice(0, -1), seg: first.seg, ws: first.ws }, 0.2);
          if (best && !ix.names[best.t.join(' ')].w) best = null;
        }
        // "Using the CML, what is the expected return": the method named up front is the topic.
        if (!best && parts[q].using) phraseRuns(parts[q].using).slice(0, 1).forEach(function (r) { windows(r, 0.4); across(phraseRuns(parts[q].using), 0.4); });
        // Not a title anywhere, but words the cards and readers use together again and again ("present value").
        if (!best) endings(first.toks).forEach(function (win) {
          if (best || win.length < 2 || win.length > 4) return;
          var t = win.map(function (x) { return x.t; }), c = usedTogether(ix, t);
          if (c >= 10 && c <= ix.n * 0.05) best = { sc: 0, t: t, toks: win, run: first };
        });
      }
    }
    return best && { t: best.t, w: label(best), member: !!member };
  }
  // The topic as the person typed it: "Jensen's alpha", "after-tax return", "debt to income ratio".
  function label(b) {
    var at = b.toks.map(function (x) { return x.i; }), from = Math.min.apply(null, at), to = 0;
    b.toks.forEach(function (x) { to = Math.max(to, x.i + x.n); });
    var ws = b.run.ws.slice(from, to), re = new RegExp('(?:[A-Za-z]+-)*' + ws.map(function (w) { return w.replace(/[^a-z0-9]/g, '\\$&').replace(/^p(?=(?:e|s|b|cf|fcf)$)/, 'p\\/?'); }).join("(?:[’']s)?[^A-Za-z0-9]+") + '\\b', 'i'), m = re.exec(b.run.seg);
    return m ? m[0] : ws.join(' ');
  }

  // ---- index ----
  // docs: [{id, title, text, ...anything}] — text may be HTML; title is weighted higher.
  function buildIndex(docs) {
    var df = Object.create(null), edf = Object.create(null), hdf = Object.create(null), out = [];
    docs.forEach(function (d) {
      var tt = tokens(d.title || '', { index: 1 }), bt = tokens((d.title || '') + ' . ' + (d.text || ''), { index: 1 });
      var title = Object.create(null), tf = Object.create(null), pos = Object.create(null);
      tt.forEach(function (x) { title[x.t] = 1; });
      bt.forEach(function (x, i) { tf[x.t] = (tf[x.t] || 0) + 1; (pos[x.t] = pos[x.t] || []).push(i); });
      Object.keys(tf).forEach(function (k) { df[k] = (df[k] || 0) + 1; if (d.type !== 'mcq') edf[k] = (edf[k] || 0) + 1; });
      // head = what the result is about: its title and a card's front, or a practice question's own ask.
      var head = Object.create(null);
      if (d.type === 'mcq') askTokens(plain(d.text).split('?')[0] + '?').forEach(function (t) { head[t] = 1; });
      else {
        tt.forEach(function (x) { head[x.t] = 1; });
        if (d.type === 'card') tokens(plain(d.text).split(' \u2014 ')[0], { index: 1 }).forEach(function (x) { head[x.t] = 1; });
      }
      out.push({ doc: d, title: title, tf: tf, pos: pos, len: bt.length, head: head, headN: Object.keys(head).length });
      if (d.type !== 'mcq') Object.keys(head).forEach(function (k) { hdf[k] = (hdf[k] || 0) + 1; });
    });
    var vocab = Object.keys(df);
    // hdf = how many teaching docs name a term in their title or card front.
    // edf = how many TEACHING docs (cards, readers, cheat sheets, formulas — everything but question stems) use a term.
    return { entries: out, df: df, edf: edf, hdf: hdf, n: out.length, vocab: vocab, byLen: groupByLen(vocab), names: nameIndex(docs, out) };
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

  // ---- answer choices (search lab, Dec 26 2026) ----
  // A question is usually pasted with its choices, and one long section that mentions all four used to lead. When at
  // least two choices are things the material names or explains, a result about ONE of them is lifted; which one leads
  // is still up to the question's own words. Lettered choices ("A. ...", "(b) ..."), or, without letters, three to six
  // short lines after the line that asks.
  function choicesOf(text) {
    var s = String(text == null ? '' : text).replace(/\r\n?/g, '\n'), re = /(^|\s)\(?([A-Fa-f])[.)][ \t]*(?=\S)/g, at = [], m, i;
    while ((m = re.exec(s))) {
      var k = m[2].toLowerCase().charCodeAt(0) - 97, up = m[2] < 'a', x = { from: m.index, to: re.lastIndex, up: up };
      if (k === at.length && (!k || up === at[0].up)) at.push(x);
      else if (!k && at.length < 2) at = [x];
    }
    if (at.length > 1) return at.map(function (a, n) { return plain(s.slice(a.to, n + 1 < at.length ? at[n + 1].from : s.length).split('\n')[0]); });
    var lines = s.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    for (i = lines.length - 1; i >= 0; i--) if (/[?:]$/.test(lines[i])) break;
    var opt = lines.slice(i + 1);
    return i < 0 || opt.length < 3 || opt.length > 6 || opt.some(function (l) { return l.split(/\s+/).length > 12; }) ? [] : opt;
  }
  function sideBySide(e, t) {
    return holdsAll(e.tf, t) && e.pos[t[0]].some(function (p) { for (var i = 1; i < t.length; i++) if (e.pos[t[i]].indexOf(p + i) < 0) return false; return true; });
  }
  // The choices the material knows: a title, or words that some of it (at most 5%) uses side by side. Numbers and
  // whole-sentence choices are left out. "HSA (Health Savings Account)" counts under either name.
  // A choice worded a little differently counts by the longest part of it the material knows ("disability waiver of
  // premium rider" is the waiver of premium, "the debt snowball approach" the debt snowball). That part must carry at
  // least half of the choice's weight and belong to no other choice; one word alone must be rare (at most 3%).
  // Search lab, Dec 27 2026: a share of 0.4 scores the same, 0.6 and 0.7 less.
  function knownChoices(ix, text) {
    var seen = Object.create(null), out = [], left = [], most = ix.n * 0.05, edf = ix.edf || ix.df;
    function known(t) {
      var k = t.join(' '); if (ix.names[k] && ix.names[k].w) return true;
      var n = usedTogether(ix, t); return n > 0 && n <= most;
    }
    function add(t) { var k = t.join(' '); if (!seen[k]) { seen[k] = 1; out.push({ k: k, t: t }); } }
    function weight(t) { return t.reduce(function (a, x) { return a + idf(ix, x); }, 0); }
    var all = choicesOf(text).map(function (c) {
      var b = /^(.*?)\(([^)]*)\)(.*)$/.exec(c);
      return (b ? [b[1] + b[3], b[2]] : [c]).map(function (f) { return tokens(f).map(function (x) { return x.t; }); })
        .filter(function (t) { return t.length && t.length <= 5; });
    });
    function shared(part) {
      var p = ' ' + part.join(' ') + ' ';
      return all.filter(function (forms) { return forms.some(function (t) { return (' ' + t.join(' ') + ' ').indexOf(p) >= 0; }); }).length > 1;
    }
    all.forEach(function (forms) {
      var whole = forms.filter(known)[0];
      if (whole) add(whole); else if (forms[0]) left.push(forms[0]);
    });
    left.forEach(function (t) {
      var sum = weight(t), best = null;
      for (var n = t.length - 1; n > 0 && !best; n--) for (var i = 0; i + n <= t.length; i++) {
        var part = t.slice(i, i + n), sh = weight(part) / sum;
        if (sh < 0.5 || (best && best.sh >= sh)) continue;
        if (n === 1 && (/\d/.test(part[0]) || !(edf[part[0]] <= ix.n * 0.03))) continue;
        if (!shared(part) && known(part)) best = { t: part, sh: sh };
      }
      if (best) add(best.t);
    });
    return out.length > 1 ? out : [];
  }
  // How far an entry is about a choice: 1 its title names it, 0.8 its title or card front holds it, 0.5 its text does.
  // A practice question lists choices of its own, so only its title counts.
  function aboutChoice(e, c) {
    return e.named[c.k] ? 1 : e.doc.type === 'mcq' || !sideBySide(e, c.t) ? 0 : holdsAll(e.head, c.t) ? 0.8 : 0.5;
  }

  // Paste mode: pick the key terms of a whole question.
  // v2.119.1 (Jack, Dec 11 2026: a major-medical deductible/coinsurance question surfaced "george", "recently",
  // "according" and "calculations" as key terms and dropped "deductible"). Rare is not the same as important:
  //  - story words — terms that only ever appear in question stems, never in the teaching material — drop out
  //    (that is where client names and incidental verbs live);
  //  - a capitalized first name drops out even when a case study uses it;
  //  - the weight is rarity x how established the term is in the teaching material, so a concept word the
  //    readers and cards use often ("deductible") outranks a rare incidental one. That weight (imp) only
  //    decides WHICH ten terms are kept; search() still ranks by plain rarity (measured best on the yardstick,
  //    tests/fixtures/search-eval.json).
  function capInfo(text) {
    var cap = Object.create(null), low = Object.create(null), m, re = /[A-Za-z][A-Za-z]*/g, t = plain(text);
    while ((m = re.exec(t))) {
      var w = m[0], l = w.toLowerCase();
      if (/^[A-Z][a-z]+$/.test(w)) cap[l] = 1; else if (/^[a-z]/.test(w)) low[l] = 1;
    }
    return { cap: cap, low: low };
  }
  // opts.words: only single words, without the topic the question names (its chip was dropped).
  function keyTerms(ix, text, max, opts) {
    max = max || 10;
    var topic = topicOf(ix, text), family = null, inTopic = Object.create(null);
    if (topic && topic.member) { family = topic; topic = null; }
    if (topic) topic.t.concat(tokens(topic.w, { index: 1 }).map(function (x) { return x.t; })).forEach(function (t) { inTopic[t] = 1; });
    var toks = tokens(text, { paste: true }), agg = Object.create(null), order = [], ci = capInfo(text);
    var edf = ix.edf || ix.df, satN = Math.log(1 + 12);
    toks.forEach(function (x) {
      if (!agg[x.t]) { agg[x.t] = { t: x.t, w: x.w, n: 0, abbr: !!x.abbr }; order.push(x.t); }
      agg[x.t].n++;
    });
    var list = order.map(function (k) { return agg[k]; }).filter(function (a) {
      if (!a.abbr && FIRST[a.w] && ci.cap[a.w] && !ci.low[a.w]) return false;               // a client's first name
      var d = ix.df[a.t] || 0;
      if (!d) {                                                                              // a word the app never uses
        if (ci.cap[a.w] && !ci.low[a.w]) return false;                                      //   a name → no fuzzy guess
        // A pasted question is spelled correctly, so a short unknown word is another word, not a typo
        // ("player" is not "payer"): guess only a longer form, or one letter off in a word of 7+ letters.
        var ex = expand(ix, a.t).filter(function (x) { return x.t.lastIndexOf(a.t, 0) === 0 || (a.t.length >= 7 && x.f >= 0.8); });
        if (!ex.length) return false; a.fuzzy = ex[0].t;
      }
      a.ref = a.fuzzy || a.t;
      a.e = edf[a.ref] || 0;
      if (!a.e && !a.abbr && !/\d/.test(a.t)) return false;                                 // story word: question stems only
      return (ix.df[a.ref] || 0) <= ix.n * 0.22 || a.abbr;                                   // too common to help
    });
    list.forEach(function (a) {
      // established = used by several teaching docs, and mostly by teaching docs rather than question stories
      var d = ix.df[a.ref] || 1;
      var sat = a.abbr || /\d/.test(a.t) ? 1 : Math.min(1, 0.55 + 0.45 * Math.log(1 + a.e) / satN) * (0.6 + 0.4 * Math.min(1, a.e / d));
      a.imp = idf(ix, a.ref) * sat * (a.fuzzy ? 0.7 : 1) * (a.abbr ? 1.6 : 1);
      a.score = a.imp * (1 + 0.5 * Math.log(a.n));
    });
    if (topic) {
      list = list.filter(function (a) { return !inTopic[a.t]; });
      if (!opts || !opts.words) return [{ t: topic.t.join(' '), w: topic.w, phrase: topic.t }].concat(alongside(ix, topic, list, pasteKind(text)));
    }
    // The words of the measure the question asks for always get a slot, and carry the whole phrase to search().
    var ask = topic ? [] : askedFor(ix, text), asked = Object.create(null); ask.forEach(function (t) { asked[t] = 1; });
    function byScore(a, b) { return b.score - a.score; }
    var top = list.sort(function (a, b) { return (asked[b.t] || 0) - (asked[a.t] || 0) || byScore(a, b); }).slice(0, max).sort(byScore);
    // A word that a single card, formula or reader section uses, and no title or card front names, is a story
    // word ("garage", "cousin"): it loses its chip, and nothing takes its place.
    var solid = top.filter(function (a) { return a.e > 1 || (ix.hdf && ix.hdf[a.ref]) || a.abbr || /\d/.test(a.t) || asked[a.t]; });
    if (solid.length >= 3) top = solid;
    // As with a named topic, everyday words take no chip here either.
    if (family) { solid = top.filter(function (x) { return !EVERYDAY[x.w]; }); if (solid.length >= 3) top = solid; }
    ask.chips = top.filter(function (a) { return asked[a.t]; }).length;
    var choices = knownChoices(ix, text), kept = Object.create(null); top.forEach(function (a) { kept[a.t] = 1; });
    choices.forEach(function (c) { c.chips = c.t.filter(function (t) { return kept[t]; }); });
    if (family) family.chips = family.t.filter(function (t) { return kept[t]; });
    return top.map(function (a) {
      var o = { t: a.t, w: a.w, abbr: a.abbr, imp: Math.round(a.score * 1000) / 1000 };
      if (asked[a.t]) o.ask = ask;
      if (choices.length) o.choices = choices;
      if (family) o.family = family;
      return o;
    });
  }

  // Which of the question's other words belong with its topic: the ones that at least two of the first five cards,
  // formulas, cheat sheets or reader sections about it use right beside it. A practice question's own story does not
  // count, and neither do everyday words. Four at most. The whole question settles which entries come first
  // here, so "intrinsic value" in a dividend story looks at stock valuation and not at options.
  // Everyday words that are never a study term on their own: adverbs, ordinals, amounts and the verbs of any story.
  var EVERYDAY = toSet('back later ago away along around together still yet already soon now today twice late early every way long some first last next put puts get gets got give gives gave use uses used using find finds found keep keeps kept');
  function alongside(ix, topic, list, kind) {
    var lead = { t: topic.t.join(' '), w: topic.w, phrase: topic.t };
    var top = search(ix, { terms: [lead].concat(list) }, { paste: true, typeWeight: typeWeight(kind) }).hits
      .filter(function (h) { return h.doc.type !== 'mcq'; }).slice(0, 5);
    list.forEach(function (a) {
      a.near = 0;
      if (!EVERYDAY[a.w]) top.forEach(function (h) {
        var at = h.e.pos[a.ref];
        if (at && topic.t.some(function (t) { return (h.e.pos[t] || []).some(function (p) { return at.some(function (q) { return Math.abs(p - q) <= 10; }); }); })) a.near++;
      });
    });
    return list.filter(function (a) { return a.near > 1; }).sort(function (a, b) { return b.near - a.near || b.imp - a.imp; }).slice(0, 4)
      .map(function (a) { return { t: a.t, w: a.w, abbr: a.abbr, imp: Math.round(a.score * 1000) / 1000 }; });
  }

  // Is the pasted question asking for a number? Then a worked question or formula is the best match.
  // "What return should she require", "what current yield does it offer" ask for a number too (search lab, Dec 20 2026).
  function pasteKind(text) {
    var s = plain(text), nums = (s.match(/\$\s?\d|\d\s?%|\b\d{1,3}(?:,\d{3})+\b/g) || []).length;
    return nums >= 2 && /\b(how much|calculate|compute|what (?:is|are|was|will be|would be) (?:the|his|her|their) |amount|must \w+ pay|what (?:\w+ ){0,2}(?:return|rate|yield|price|value|ratio|percentage|range|payment|premium|gain|basis) |will \w+ (?:pay|receive|owe))\b/i.test(s) ? 'calc' : 'concept';
  }

  // How much each kind of result counts. Readers explain, so they lead by default; when the pasted question
  // wants a number, a worked practice question or a formula is the better first answer.
  function typeWeight(kind) {
    return function (d) {
      if (kind === 'calc') return d.type === 'mcq' ? 1.3 : d.type === 'calc' ? 1.35 : 1;
      return d.type === 'reader' ? 1.12 : d.type === 'cheat' ? 1.05 : 1;
    };
  }

  function looksPasted(text) {
    var s = String(text || '').trim();
    return s.length >= 110 || s.split(/\s+/).length >= 16 || /\n\s*(?:[a-d][.)]|\([a-d]\))\s/i.test(s);
  }

  // A short question typed in everyday words ("how long does cobra last", "what does a positive alpha mean").
  // Its everyday words sharpen the order but are not required, and when fewer than THIN results hold every other word,
  // results that miss one of them are listed too: before, one page that happened to hold them all hid the right card.
  // Keyword searches ("zero coupon bond") are unchanged. Search lab, Jan 1 2027.
  var ASKS = /^\s*(?:what|whats|which|who|whose|when|where|why|how|is|are|was|were|does|do|did|can|could|should|will|would|must|if|explain)\b/i;
  var THIN = 5, TALKW = 0.15;
  // FILLER without the words that are half of a study term (put option, own occupation, information ratio, case study ...).
  var TALK = (function () {
    var o = toSet('find finds found include includes included offered type types kind kinds sort steps difference differences different mean means work works let lets keep keeps give gives get gets got go goes use uses used using need needs count counts happening try look learn show thing things way ways people person much big bigger really actually exactly treated handled');
    Object.keys(FILLER).forEach(function (w) { o[w] = 1; });
    'option options own owns owned information case section statement statements current entire age aged client clients planner planners advisor recommendation recommendations assumed new extra even'.split(' ').forEach(function (w) { delete o[w]; });
    return o;
  })();
  function asksInWords(q) { return ASKS.test(q) || /\?\s*$/.test(q) || words(q).length >= 7; }

  // Search. query: string (typed) or {terms:[{t}], paste:true}. Returns ranked hits:
  // [{e (index entry), doc, score, cov (0..1 share of key-term weight matched), hits:{term:matchedIndexTerm}}]
  function search(ix, query, opts) {
    opts = opts || {};
    var terms, talk = false;
    if (typeof query === 'string') {
      talk = asksInWords(query);
      var seen = Object.create(null), digit = Object.create(null);
      // "5 year rule" typed with a bare digit reads as "five year rule" (an optional number word, see SOFTNUM).
      query = query.replace(/\b([2-9]|10)\s+(?=[a-z])/gi, function (_, n) { digit[NUMW[n]] = n; return NUMW[n] + ' '; });
      var all0 = tokens(query, { soft: 1 }), hard = Object.create(null);
      all0.forEach(function (x) { if (digit[x.w]) x.w = digit[x.w]; });
      if (talk) {
        var said = all0.filter(function (x) { return !x.soft && !x.abbr && !digit[x.w] && TALK[x.w]; });
        if (all0.filter(function (x) { return !x.soft && !SOFTNUM[x.t]; }).length - said.length >= 2) said.forEach(function (x) { x.soft = TALKW; });
      }
      all0.forEach(function (x) { if (!x.soft) hard[x.t] = 1; });
      terms = all0.filter(function (x) { if (seen[x.t] || (x.soft && hard[x.t])) return false; seen[x.t] = 1; return true; });
    } else terms = query.terms || [];
    if (!terms.length) return { hits: [], terms: [], partial: false };
    var lead = terms.filter(function (x) { return x.phrase; })[0];
    if (lead) return searchTopic(ix, lead, terms, opts);
    var groups = terms.map(function (x) {
      var alts = expand(ix, x.t);
      var w = alts.length ? Math.max(0.4, idf(ix, alts[0].t)) : 0;
      return { t: x.t, w: x.soft ? w * x.soft : w, alts: alts, word: x.w, soft: x.soft };
    }).filter(function (g) { return g.alts.length; });
    var maxW = groups.reduce(function (m, g) { return Math.max(m, g.w); }, 0) || 1;
    var totalW = groups.reduce(function (s, g) { return s + g.w; }, 0);
    if (!groups.length) return { hits: [], terms: terms, groups: [], partial: false };
    // A result that is about the measure the question asks for (its title, card front or own ask names it) is lifted,
    // up to 3x for the whole phrase, less when its title also lists other things. Dropping one of the phrase's chips
    // switches this off. Search lab, Dec 23 2026: strength 2-4 and damping 0.05-0.2 score about the same.
    var withAsk = terms.filter(function (x) { return x.ask; }), ask = withAsk.length && withAsk.length === withAsk[0].ask.chips ? withAsk[0].ask : null;
    var askW = ask ? ask.map(function (t) { return Math.max(0.4, idf(ix, t)); }) : [], askSum = askW.reduce(function (a, b) { return a + b; }, 0);
    function about(e) {
      var got = 0; ask.forEach(function (t, i) { if (e.head[t]) got += askW[i]; });
      return Math.pow(got / askSum, 2) / (1 + 0.1 * Math.max(0, e.headN - ask.length));
    }
    // Naming a choice counts like two of the question's rarest words. Dropping a choice's chip switches that choice off.
    var on = Object.create(null); terms.forEach(function (x) { on[x.t] = 1; });
    var choices = ((terms.filter(function (x) { return x.choices; })[0] || {}).choices || []).filter(function (c) { return holdsAll(on, c.chips); });
    var choiceW = choices.length ? 2 * maxW : 0; totalW += choiceW;
    var res = [];
    ix.entries.forEach(function (e) {
      var sc = 0, got = 0, hits = {}, nGot = 0, nReq = 0, firstPos = [];
      groups.forEach(function (g) {
        var best = 0, bt = null;
        for (var i = 0; i < g.alts.length; i++) {
          var a = g.alts[i], tf = e.tf[a.t]; if (!tf) continue;
          // Title boost: strong for a typed search (2-3 words naming a topic), small for a pasted question —
          // one of ten pasted key terms in a title ("performance") is weak evidence and used to outrank the
          // result that matched the question's specific words (search lab, Dec 11 2026: 2.2 → 0.5 in paste mode).
          // Typed: the boost follows the word's rarity among the typed words, so a title that holds only the common
          // word ("bias" in "anchoring bias") no longer outranks the item about the rare one (search lab, Dec 20 2026).
          var s = a.f * ((e.title[a.t] ? (opts.paste ? 0.5 : 2.2 * g.w / maxW) : 0) + 1 + 0.35 * Math.min(Math.log(tf) / Math.LN2, 3));
          if (s > best) { best = s; bt = a.t; }
        }
        if (best) { sc += g.w * best; got += g.w; nGot++; if (!SOFTNUM[g.t] && !g.soft) nReq++; hits[g.t] = bt; firstPos.push(e.pos[bt]); }
      });
      var part = 0, pick = null;
      choices.forEach(function (c) { var p = aboutChoice(e, c); if (p > part) { part = p; pick = c; } });
      if (pick) {
        sc += choiceW * part; got += choiceW * part; nGot = nGot || 1;
        pick.t.forEach(function (t) { if (e.tf[t] && !hits[t]) hits[t] = t; });
      }
      if (!nGot) return;
      var cov = totalW ? got / totalW : 0;
      var near = 1;
      if (firstPos.length >= 2 && !opts.paste) near = nearBonus(firstPos);
      if (opts.paste && nGot > 1 && e.len > PASSAGE) near = Math.pow(inPassage(e, groups, hits), 1.5);
      // Paste: long sections pay a little more for their length (search lab, Dec 28 2026: 0.22-0.25 gain, 0.3 loses a first place).
      var lenNorm = 1 + (opts.paste ? 0.25 : 0.18) * Math.log(1 + e.len / 120) / Math.LN2;
      var typeW = opts.typeWeight && opts.typeWeight(e.doc) || 1;
      var score = sc / lenNorm * Math.pow(0.25 + cov, 2) * near * typeW * (ask ? 1 + 2 * about(e) : 1) *
        ((opts.paste || talk && groups.length > 2) && e.doc.type === 'card' && e.headN <= SHORTFRONT ? 1 + (talk ? 0.75 : 0.5) * frontShare(e, groups, hits, totalW) : 1);
      res.push({ e: e, doc: e.doc, score: score, cov: cov, n: nGot, req: nReq, hits: hits });
    });
    var all = groups.length, partial = false;
    if (!opts.paste && all > 1) {
      var need = groups.filter(function (g) { return !SOFTNUM[g.t] && !g.soft; }).length;
      var full = need ? res.filter(function (r) { return r.req === need; }) : res.filter(function (r) { return r.n === all; });
      if (!full.length) partial = true;
      else if (talk && need > 1 && full.length < THIN) res = res.filter(function (r) { return r.req >= need - 1; });
      else res = full;
    }
    res.sort(function (a, b) { return b.score - a.score; });
    // Dropping a chip that the family's name holds switches this off.
    if (opts.paste && terms[0].family && holdsAll(on, terms[0].family.chips)) res = byMember(ix, terms, res, opts);
    return { hits: res, terms: terms, groups: groups, partial: partial };
  }
  // A question that asks for one member of a family ("what type of risk"): the order its own words give and the order the
  // family's name gives are merged by place, so a result that leads either list is near the top. The question's
  // own words count double. Search lab, Dec 31 2026: K 1-8 and W 0.5-2 score about the same.
  function byMember(ix, terms, res, opts) {
    var f = terms[0].family, lead = { t: f.t.join(' '), w: f.w, phrase: f.t }, place = Object.create(null), K = 3, W = 0.5;
    var rest = terms.filter(function (x) { return f.t.indexOf(x.t) < 0; }).map(function (x) { return { t: x.t, w: x.w }; });
    searchTopic(ix, lead, [lead].concat(rest), opts).hits.forEach(function (h, i) { place[h.doc.id] = W / (K + i); });
    var key = res.map(function (h, i) { return { h: h, s: 1 / (K + i) + (place[h.doc.id] || 0), i: i }; });
    key.sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    return key.map(function (x) { x.h.score = x.s; return x.h; });
  }
  // The topic decides: its results come in the order a typed search for it gives, and the other key terms only settle
  // which of them comes first. n counts chips, so the badge matches what is on screen.
  function searchTopic(ix, lead, terms, opts) {
    var rest = terms.filter(function (x) { return x !== lead; }), also = Object.create(null);
    var base = search(ix, { terms: lead.phrase.map(function (t) { return { t: t, w: t }; }) }, { typeWeight: opts.typeWeight });
    if (rest.length) search(ix, { terms: rest }, { paste: true }).hits.forEach(function (h) { also[h.doc.id] = h; });
    base.hits.forEach(function (h) {
      var x = also[h.doc.id], hits = {};
      Object.keys(h.hits).forEach(function (k) { hits[k] = h.hits[k]; });
      if (x) Object.keys(x.hits).forEach(function (k) { hits[k] = x.hits[k]; });
      h.score *= (1 + (x ? x.cov : 0)) * (h.e.named[lead.t] ? 1.25 : 1);
      h.n = (h.req === lead.phrase.length ? 1 : 0) + (x ? x.n : 0); h.hits = hits;
    });
    base.hits.sort(function (a, b) { return b.score - a.score; });
    return { hits: base.hits, terms: terms, groups: base.groups, partial: base.partial };
  }
  // Pasted questions: a long reader section uses "work", "put" and "month" somewhere, far apart, and used to beat the
  // short card that is about the question. So an entry longer than one passage counts for the share of its matched
  // weight that its best passage holds. Search lab, Dec 25 2026: 60 words at power 1.5; 45-65 words at power 1 also gain.
  var PASSAGE = 60;
  function inPassage(e, groups, hits) {
    var occ = [], n = Object.create(null), tot = 0, cur = 0, best = 0, j = 0;
    groups.forEach(function (g) {
      if (!hits[g.t]) return;
      tot += g.w; n[g.t] = 0;
      e.pos[hits[g.t]].forEach(function (p) { occ.push({ p: p, g: g }); });
    });
    occ.sort(function (a, b) { return a.p - b.p; });
    occ.forEach(function (o) {
      if (!n[o.g.t]++) cur += o.g.w;
      while (o.p - occ[j].p > PASSAGE) { if (!--n[occ[j].g.t]) cur -= occ[j].g.w; j++; }
      if (cur > best) best = cur;
    });
    return tot ? Math.min(1, best / tot) : 1;
  }
  // Pasted questions: a card whose front asks about the question's words is a better sign than one that only mentions them
  // on its back, so it is lifted by the share of the key-term weight its title and front hold (up to 1.5x). Only short
  // fronts count: a long one tells a story of its own. Search lab, Dec 29 2026: 0.4-0.5 gain, 0.6 loses a first place.
  var SHORTFRONT = 10;
  function frontShare(e, groups, hits, totalW) {
    var got = 0; groups.forEach(function (g) { if (hits[g.t] && e.head[hits[g.t]]) got += g.w; });
    return got / totalW;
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

  // The passage to show under a result: the run of sentences, list items or table cells (up to maxLen characters) that
  // holds the most matched terms. Cells and list items are kept apart with a dot, and a run never stops at a bare
  // "Withdrawals:". Search lab, Dec 25 2026 (it used to be the single best sentence, often a table heading).
  function snippet(text, hitTerms, maxLen) {
    maxLen = maxLen || 220;
    var want = Object.create(null); hitTerms.forEach(function (t) { want[t] = 1; });
    var bits = [];
    String(text == null ? '' : text).replace(/<\/(?:td|th|tr|li|p|div|h[1-6]|summary|caption|dt|dd)>|<br\s*\/?>/gi, '\u0001').split('\u0001').forEach(function (block) {
      var first = true;
      plain(block).replace(/([.!?;])\s+/g, '$1\u0001').split(/\u0001|\s+[\u2022\u00b7]\s+/).forEach(function (sent) {
        // A sentence longer than the snippet is cut into pieces, so the piece with the terms can be shown.
        var ws = sent.split(' '), step = sent.length > maxLen ? 8 : ws.length;
        for (var i = 0; i < ws.length; i += step) {
          var s = ws.slice(i, i + step).join(' '); if (!/[a-z0-9]/i.test(s)) continue;
          var got = Object.create(null); tokens(s, { index: 1 }).forEach(function (x) { if (want[x.t]) got[x.t] = 1; });
          bits.push({ s: s, got: Object.keys(got), sep: first && i === 0 ? ' \u00b7 ' : ' ', open: i + step < ws.length });
          first = false;
        }
      });
    });
    if (!bits.length) return { text: '', lead: false };
    var best = null;
    bits.forEach(function (b, i) {
      if (i && !b.got.length) return;
      var out = '', end = i, seen = Object.create(null), n = 0, last = i, cut = '';
      for (var j = i; j < bits.length; j++) {
        var add = (j > i ? (/[.!?;:]$/.test(out) ? ' ' : bits[j].sep) : '') + bits[j].s;
        if (j > i && out.length + add.length > maxLen) break;
        out += add; end = j;
        bits[j].got.forEach(function (t) { if (!seen[t]) { seen[t] = 1; n++; last = j; cut = out; } });
      }
      if (!best || n > best.n) best = { n: n, i: i, end: end, last: last, out: out, cut: cut || out };
    });
    // Past the last matched term, keep going only while the snippet is short or ends on a label.
    var text1 = best.cut, k = best.last;
    while (k < best.end && (text1.length < 90 || /:$/.test(text1) || bits[k].open)) { k++; text1 += (/[.!?;:]$/.test(text1) ? ' ' : bits[k].sep) + bits[k].s; }
    if (text1.length > maxLen) text1 = text1.slice(0, maxLen).replace(/\s\S*$/, '') + ' \u2026';
    else if (bits[k].open) text1 += ' \u2026';
    return { text: text1, lead: best.i > 0 };
  }

  // Which words in `text` should be highlighted for these index terms (works on surface words).
  function highlightWords(text, hitTerms) {
    var want = Object.create(null); hitTerms.forEach(function (t) { want[t] = 1; });
    var marks = Object.create(null);
    tokens(text, { keepNumbers: true, index: 1 }).forEach(function (x) { if (want[x.t]) marks[x.w] = 1; });
    return Object.keys(marks);
  }

  // Both search boxes commit the user's current text independently of ranking or result count.
  function bindQuestionSave(input, button, write, feedback) {
    var timer, dirty = false;
    function commit() {
      clearTimeout(timer);
      var text = input.value.trim();
      if (!text || !dirty) return true;
      try {
        write(text);
        dirty = false;
        feedback('Saved');
        return true;
      } catch (e) {
        feedback('Couldn’t save on this device. Tap Save question to retry.');
        return false;
      }
    }
    function changed(immediate) {
      clearTimeout(timer);
      dirty = !!input.value.trim();
      button.disabled = !dirty;
      feedback('');
      if (dirty) {
        if (immediate) commit();
        else timer = setTimeout(commit, 1200);
      }
    }
    input.addEventListener('beforeinput', function () {
      if (input.value && input.selectionStart === 0 && input.selectionEnd === input.value.length) commit();
    });
    input.addEventListener('input', function (e) { changed(e.inputType === 'insertFromPaste'); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) commit(); });
    button.onclick = function () { dirty = true; commit(); };
    window.addEventListener('pagehide', commit);
    document.addEventListener('visibilitychange', function () { if (document.hidden) commit(); });
    button.disabled = true;
    return { commit: commit, changed: changed };
  }

  function questionId(text) {
    var norm = text.toLowerCase().replace(/\s+/g, ' ').trim(), h = 2166136261;
    for (var i = 0; i < norm.length; i++) { h ^= norm.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'p' + (h >>> 0).toString(36);
  }

  return { topicOf: topicOf, bindQuestionSave: bindQuestionSave, questionId: questionId, plain: plain, stem: stem, words: words, tokens: tokens, buildIndex: buildIndex, expand: expand,
    keyTerms: keyTerms, choicesOf: choicesOf, askedFor: askedFor, pasteKind: pasteKind, typeWeight: typeWeight, looksPasted: looksPasted, search: search, snippet: snippet, highlightWords: highlightWords,
    editDist: editDist, ABBR: ABBR };
});
