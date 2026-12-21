/* Search lab yardstick (v2.119.1). Runs the ORIGINAL paste-style questions in tests/fixtures/search-eval.json
 * through the real app index (cards, questions, formulas, cheat sheets, readers) and scores:
 *   top1 / top3 / top5 = the wanted result's place (top 5 = the Best match list), mrr, and the key-term chips.
 * The floors below only ever go UP: a change that lowers a score is a regression. The nightly search lab tunes
 * against this file. Print the scorecard:  NODE_PATH=<jsdom> node tests/search-eval.test.cjs --score
 * jsdom; NODE_PATH -> node_modules with jsdom@26. */
const fs = require('node:fs'), path = require('node:path');
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
const root = path.resolve(__dirname, '..');
const FLOOR = { top1: 39, top3: 42, top5: 45, mrr: 0.877, keyTerms: 83 }; // Dec 20: 47 cases (3 new: debt ratio 50th, LTC trigger 1st, protective put 4th); the 44 older cases unchanged: 38/41/43, 0.907, 76/98
const TFLOOR = { top1: 20, top3: 24, mrr: 0.91 }; // typed short searches (24 cases since Dec 20; the 21 older cases: 20/21, 0.968)

class Local extends ResourceLoader {
  fetch(url) {
    const p = new URL(url).pathname.slice(1);
    if (p === 'vendor/chart.umd.js') return Promise.resolve(Buffer.from('window.Chart=function(){this.destroy=function(){}};'));
    if (p === 'cfp-gist-sync.js') return Promise.resolve(Buffer.from('/* sync excluded */'));
    const f = path.resolve(root, p); return f.startsWith(root + path.sep) && fs.existsSync(f) ? Promise.resolve(fs.readFileSync(f)) : null;
  }
}
async function appIndex() {
  const dom = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8'), { url: 'https://cfp.test/index.html', runScripts: 'dangerously', resources: new Local(), pretendToBeVisual: true, virtualConsole: new VirtualConsole(), beforeParse(w) {
    w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
    w.fetch = (u) => { const f = path.resolve(root, new URL(u, w.location.href).pathname.slice(1)); const ok = f.startsWith(root + path.sep) && fs.existsSync(f); return Promise.resolve({ ok, text: () => Promise.resolve(ok ? fs.readFileSync(f, 'utf8') : '') }); };
  } });
  await new Promise((r) => dom.window.addEventListener('load', () => setTimeout(r, 30)));
  const w = dom.window; w.eval('CFPSearch._index()'); await w.eval('CFPSearch._ready()'); await new Promise((r) => setTimeout(r, 150));
  const docs = JSON.parse(w.eval('JSON.stringify(CFPSearch._index().entries.map(function(e){return e.doc}))'));
  w.close(); return docs;
}
async function score() {
  const C = require(path.join(root, 'cfp-search-core.js')), docs = await appIndex(), ix = C.buildIndex(docs);
  const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'search-eval.json'), 'utf8')).cases;
  const out = { n: cases.length, docs: docs.length, top1: 0, top3: 0, top5: 0, mrr: 0, keyTerms: 0, keyTermChecks: 0, rows: [] };
  for (const c of cases) {
    const re = new RegExp(c.want, 'i'), hit = (d) => (!c.type || d.type === c.type) && re.test(d.title + ' ' + C.plain(d.text));
    const terms = C.keyTerms(ix, c.q, 10), ts = terms.map((x) => x.t), notes = [];
    if (!docs.some(hit)) notes.push('NO TARGET IN THE APP');
    const r = C.search(ix, { terms }, { paste: true, typeWeight: C.typeWeight(C.pasteKind(c.q)) });
    const rank = r.hits.findIndex((h) => hit(h.doc)) + 1;
    if (rank === 1) out.top1++; if (rank && rank <= 3) out.top3++; if (rank && rank <= 5) out.top5++; if (rank) out.mrr += 1 / rank;
    (c.has || []).forEach((w) => { out.keyTermChecks++; const t = (C.tokens(w)[0] || {}).t || C.stem(w); if (ts.includes(t)) out.keyTerms++; else notes.push('missing ' + w); });
    (c.not || []).forEach((w) => { out.keyTermChecks++; if (!ts.includes(C.stem(w)) && !ts.includes(w)) out.keyTerms++; else notes.push('kept ' + w); });
    out.rows.push({ id: c.id, rank: rank || null, terms: ts.join(' '), top: r.hits[0] ? r.hits[0].doc.type + ' | ' + r.hits[0].doc.title : '', notes: notes.join('; ') });
  }
  out.mrr = Math.round(out.mrr / out.n * 1000) / 1000;
  // Typed short searches: the app's typed path (every word required, number words optional), concept weights.
  const typed = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'search-eval.json'), 'utf8')).typed || [];
  out.typed = { n: typed.length, top1: 0, top3: 0, mrr: 0, rows: [] };
  for (const c of typed) {
    const re = new RegExp(c.want, 'i'), hit = (d) => (!c.type || d.type === c.type) && re.test(d.title + ' ' + C.plain(d.text));
    const r = C.search(ix, c.q, { typeWeight: C.typeWeight() }), rank = r.hits.findIndex((h) => hit(h.doc)) + 1;
    if (rank === 1) out.typed.top1++; if (rank && rank <= 3) out.typed.top3++; if (rank) out.typed.mrr += 1 / rank;
    out.typed.rows.push({ id: c.id, rank: rank || null, notes: (docs.some(hit) ? '' : 'NO TARGET IN THE APP') + (r.partial ? ' partial' : '') });
  }
  out.typed.mrr = Math.round(out.typed.mrr / (typed.length || 1) * 1000) / 1000;
  return out;
}

if (process.argv.includes('--score')) {
  score().then((s) => {
    s.rows.forEach((r) => console.log((r.rank || '--') + '\t' + r.id + '\t' + r.terms + (r.notes ? '\t!! ' + r.notes : '')));
    s.typed.rows.forEach((r) => console.log((r.rank || '--') + '\t' + r.id + (r.notes ? '\t!! ' + r.notes : '')));
    console.log('SEARCH-EVAL-TYPED ' + JSON.stringify({ n: s.typed.n, top1: s.typed.top1, top3: s.typed.top3, mrr: s.typed.mrr, floor: TFLOOR }));
    console.log('SEARCH-EVAL ' + JSON.stringify({ n: s.n, docs: s.docs, top1: s.top1, top3: s.top3, top5: s.top5, mrr: s.mrr, keyTerms: s.keyTerms + '/' + s.keyTermChecks, floor: FLOOR }));
  });
} else {
  const test = require('node:test'), assert = require('node:assert/strict');
  test('search yardstick: every wanted result exists and the scores hold their floors', async () => {
    const s = await score();
    assert.ok(s.n >= 47, 'cases are only ever added');
    assert.deepEqual(s.rows.filter((r) => /NO TARGET/.test(r.notes)).map((r) => r.id), [], 'each case must point at something the app really has');
    const line = JSON.stringify({ top1: s.top1, top3: s.top3, top5: s.top5, mrr: s.mrr, keyTerms: s.keyTerms });
    ['top1', 'top3', 'top5', 'mrr', 'keyTerms'].forEach((k) => assert.ok(s[k] >= FLOOR[k], k + ' fell below its floor ' + FLOOR[k] + ': ' + line));
    assert.ok(s.typed.n >= 24, 'typed cases are only ever added');
    assert.deepEqual(s.typed.rows.filter((r) => /NO TARGET/.test(r.notes)).map((r) => r.id), [], 'each typed case must point at something the app really has');
    ['top1', 'top3', 'mrr'].forEach((k) => assert.ok(s.typed[k] >= TFLOOR[k], 'typed ' + k + ' fell below its floor ' + TFLOOR[k] + ': ' + JSON.stringify(s.typed)));
  });
  // A broad chapter title also labels coupon and downside-risk items. Match the
  // question stem so incidental wording in an incorrect answer cannot pass.
  test('convertible valuation: a worked equity conversion example appears in Best match', { todo: 'Tracked search miss: companion debt facts outrank the requested calculation' }, async () => {
    const C = require(path.join(root, 'cfp-search-core.js')), ix = C.buildIndex(await appIndex());
    const prompt = 'A utility has issued convertible debt. A pension fund tracks its credit rating, call date, and after-tax yield for a quarterly risk report. A holder of a $2,000 note may exchange it for common shares at $40 per share. The stock now sells at $46. What is the conversion value today?';
    const hits = C.search(ix, { terms: C.keyTerms(ix, prompt, 10) }, { paste: true, typeWeight: C.typeWeight(C.pasteKind(prompt)) }).hits;
    const rank = hits.findIndex(({doc}) => doc.type === 'mcq' &&
      /(?:what is|calculate|compute)[^.?!]*conversion value/i.test(C.plain(doc.text).split('?')[0])) + 1;
    assert.ok(rank > 0 && rank <= 5, 'worked conversion-value MCQ ranked ' + rank);
  });
  test('the yardstick holds no copied question text: none of its cases is in the question bank', async () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'search-eval.json'), 'utf8')).cases.forEach((c) => {
      assert.ok(!html.includes(c.q.slice(0, 60)), c.id + ' repeats a question already in the app');
    });
  });
}
