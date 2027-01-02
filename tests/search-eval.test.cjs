/* Search lab yardstick (v2.119.1). Runs the ORIGINAL paste-style questions in tests/fixtures/search-eval.json
 * through the real app index (cards, questions, formulas, cheat sheets, readers) and scores:
 *   top1 / top3 / top5 = the wanted result's place (top 5 = the Best match list), mrr, and the key-term chips.
 * The floors below only ever go UP: a change that lowers a score is a regression. The nightly search lab tunes
 * against this file. Print the scorecard:  NODE_PATH=<jsdom> node tests/search-eval.test.cjs --score
 * jsdom; NODE_PATH -> node_modules with jsdom@26. */
const fs = require('node:fs'), path = require('node:path');
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
const root = path.resolve(__dirname, '..');
const FLOOR = { top1: 56, top3: 64, top5: 69, mrr: 0.824, keyTerms: 175 }; // Dec 31: 74 cases (3 new, questions that ask for one member of a family: 2nd, 2nd, 5th; old code on the 74: 56/62/66, 0.809, 174/191). MRR is a new baseline because of the new cases only; the first 71 hold 0.842 in OLDER. Before that: Dec 30: 71 cases (3 new: 1st, 1st, 52nd; old code on the 71: 54/60/65, 0.819, 164/185). MRR is a new baseline because of the 52nd only; the first 68 hold 0.849 in OLDER. Before that: Dec 29: 68 cases (3 new: 1st, 9th, 4th, the same on the old code: 54/60/64, 0.849, 160/176). MRR is a new baseline because of the new cases only; the first 65 hold 0.867 in OLDER. Before that: Dec 28: 65 cases (3 new: 37th, 1st, 1st; old code on the 65: 53/59/62, 0.866, 151/166). MRR is a new baseline because of the 37th only; the first 62 hold 0.877 in OLDER. Before that: Dec 27: 62 cases (3 new, choices worded unlike the material: 1st, 1st, 11th; old code on the 62: 49/56/59, 0.850). The 59 older cases keep their own floors in OLDER. Before that: Dec 26: 59 cases (3 new, pasted with their choices, 1st on the old code too; the 56 older ones hold 46/52/55, 0.879, 133/141). Before that: Dec 25: 56 cases (3 new: 1st, 1st, 5th; old code on the 56: 44/49/54, 0.852); the 53 older cases go 43/48/52, 0.874 -> 44/50/52, 0.887. Dec 24: 53 cases (3 new: margin call 1st, stagflation 4th, morale hazard 4th; old code on the 53: 43/48/51, 0.872, 111/129); the 50 older cases hold 42/47/49, 0.897 and rise 105 -> 109 of 117 key terms. Earlier: Dec 23: 50 cases (3 new: weighted beta 1st, insurable interest 24th, future value 12th); the 47 older cases: 39/43/46, 0.882, 85/107 (were 39/42/45, 0.877, 83). Dec 23, evening: the topic a question names became the search, 40/44/47, 0.851, 92 -> these
const OLDER = [{ n: 59, top1: 49, top3: 55, top5: 58, mrr: 0.886, keyTerms: 143, shown: 0.745 }, { n: 62, top1: 51, top3: 57, top5: 60, mrr: 0.877, keyTerms: 146, shown: 0.738 }, { n: 65, top1: 53, top3: 59, top5: 62, mrr: 0.867, keyTerms: 153, shown: 0.738 }, { n: 68, top1: 54, top3: 60, top5: 64, mrr: 0.849, keyTerms: 161, shown: 0.738 }, { n: 71, top1: 56, top3: 62, top5: 66, mrr: 0.842, keyTerms: 170, shown: 0.736 }]; // the first 59, 62, 65, 68 and 71 cases on their own: adding cases never loosens these
const AFLOOR = { asks: { first: 10, clean: 10, lead: 10 }, asksFresh: { first: 20, clean: 19, lead: 19 } }; // questions that name what they ask for (Dec 23)
const SFLOOR = { shown: 0.734, labels: 0 }; // Dec 31: 74 cases, 0.734 on the old code too; the first 71 keep 0.736 in OLDER. Before that: Dec 30: 71 cases. The first 68 rose 0.740 -> 0.742 and keep 0.738 in OLDER; on the 3 new ones other results lead now and show less (all 71: 0.741 on the old code). Before that: Dec 27: 62 cases; the 59 older ones still hold 0.741 (floor in OLDER), the new ones show short cards that share few words with the question. Meaning: snippets under the first five results of every pasted case: share of matched terms on screen, and how many stop at a bare label (Dec 25; before: 0.571 and 49)
const BFLOOR = { top1: 17, top3: 36, top5: 39 }; // the app's own questions pasted with their choices, 46 of them (Dec 29: 16 / 36 / 39; Dec 28: 15 / 35 / 39; Dec 27: 13 / 35 / 39; Dec 26: 11 / 34 / 38; before: 4 / 22 / 25)
const TFLOOR = { top1: 24, top3: 27, mrr: 0.938 }; // typed short searches, 27 cases since Jan 1 (3 new typed questions, 1st; the old code did not find them: 21/24, 0.827). Before that: 24 cases, 21/24, 0.931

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
    // Formula entries carry random practice numbers, so a near tie could flip between two runs of the same code (Dec 29).
    let seed = 1; w.Math.random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
    w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
    w.fetch = (u) => { const f = path.resolve(root, new URL(u, w.location.href).pathname.slice(1)); const ok = f.startsWith(root + path.sep) && fs.existsSync(f); return Promise.resolve({ ok, text: () => Promise.resolve(ok ? fs.readFileSync(f, 'utf8') : '') }); };
  } });
  await new Promise((r) => dom.window.addEventListener('load', () => setTimeout(r, 30)));
  const w = dom.window; w.eval('CFPSearch._index()'); await w.eval('CFPSearch._ready()'); await new Promise((r) => setTimeout(r, 150));
  const docs = JSON.parse(w.eval('JSON.stringify(CFPSearch._index().entries.map(function(e){return e.doc}))'));
  docs.bank = JSON.parse(w.eval('JSON.stringify(MCQ.map(function(q){return{q:q.q,o:q.o,a:q.a}}))'));
  w.close(); return docs;
}
async function score() {
  const C = require(path.join(root, 'cfp-search-core.js')), docs = await appIndex(), ix = C.buildIndex(docs);
  const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'search-eval.json'), 'utf8')).cases;
  const out = { n: cases.length, docs: docs.length, top1: 0, top3: 0, top5: 0, mrr: 0, keyTerms: 0, keyTermChecks: 0, rows: [], snip: { n: 0, shown: 0, labels: 0 }, older: [] };
  for (const c of cases) {
    const re = new RegExp(c.want, 'i'), hit = (d) => (!c.type || d.type === c.type) && re.test(d.title + ' ' + C.plain(d.text));
    const terms = C.keyTerms(ix, c.q, 10), ts = terms.flatMap((x) => x.phrase || [x.t]), notes = [];
    if (!docs.some(hit)) notes.push('NO TARGET IN THE APP');
    const r = C.search(ix, { terms }, { paste: true, typeWeight: C.typeWeight(C.pasteKind(c.q)) });
    r.hits.slice(0, 5).forEach((h) => {
      const want = [...new Set(Object.values(h.hits))], sn = C.snippet(h.doc.text, want, 200).text, on = new Set(C.tokens(sn, { index: 1 }).map((x) => x.t));
      out.snip.n++; out.snip.shown += want.filter((t) => on.has(t)).length / want.length; if (/:\s*\u2026?$/.test(sn)) out.snip.labels++;
    });
    const rank = r.hits.findIndex((h) => hit(h.doc)) + 1;
    if (rank === 1) out.top1++; if (rank && rank <= 3) out.top3++; if (rank && rank <= 5) out.top5++; if (rank) out.mrr += 1 / rank;
    (c.has || []).forEach((w) => { out.keyTermChecks++; const t = (C.tokens(w)[0] || {}).t || C.stem(w); if (ts.includes(t)) out.keyTerms++; else notes.push('missing ' + w); });
    (c.not || []).forEach((w) => { out.keyTermChecks++; if (!ts.includes(C.stem(w)) && !ts.includes(w)) out.keyTerms++; else notes.push('kept ' + w); });
    if (OLDER.some((o) => o.n === out.rows.length + 1)) out.older.push({ n: out.rows.length + 1, top1: out.top1, top3: out.top3, top5: out.top5, mrr: out.mrr, keyTerms: out.keyTerms, shown: out.snip.shown, sn: out.snip.n });
    out.rows.push({ id: c.id, rank: rank || null, terms: ts.join(' '), top: r.hits[0] ? r.hits[0].doc.type + ' | ' + r.hits[0].doc.title : '', notes: notes.join('; ') });
  }
  out.mrr = Math.round(out.mrr / out.n * 1000) / 1000;
  out.older.forEach((o) => Object.assign(o, { mrr: Math.round(o.mrr / o.n * 1000) / 1000, shown: Math.round(o.shown / o.sn * 1000) / 1000 }));
  out.snip.shown = Math.round(out.snip.shown / out.snip.n * 1000) / 1000;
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
  // Questions that name what they ask for: the right topic first, its chip in front, and no story word among the chips.
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'search-eval.json'), 'utf8')), toks = (t, o) => C.tokens(t, o).map((x) => x.t);
  for (const set of ['asks', 'asksFresh']) {
    const o = out[set] = { n: file[set].length, first: 0, clean: 0, lead: 0, rows: [] };
    for (const c of file[set]) {
      const re = new RegExp(c.want, 'i'), hit = (d) => re.test(d.title + ' ' + C.plain(d.text)), kt = C.keyTerms(ix, c.q, 10);
      const r = C.search(ix, { terms: kt }, { paste: true, typeWeight: C.typeWeight(C.pasteKind(c.q)) }), rank = r.hits.findIndex((h) => hit(h.doc)) + 1;
      const ok = new Set(toks(c.ok + ' ' + c.ask, { index: 1, keepNumbers: 1 }).concat(toks(c.ask))), story = kt.filter((k) => !(k.phrase || [k.t]).every((t) => ok.has(t))).map((k) => k.w);
      const lead = toks(kt[0].w).join(' ') === toks(c.ask).join(' ');
      if (rank === 1) o.first++; if (!story.length) o.clean++; if (lead) o.lead++;
      o.rows.push({ id: c.id, rank: rank || null, terms: kt.map((k) => k.w).join(', '), notes: (docs.some(hit) ? '' : 'NO TARGET IN THE APP') + (story.length ? ' story words: ' + story.join(', ') : '') + (lead ? '' : ' other chip first') });
    }
  }
  // The app's own questions pasted WITH their choices, when the right choice is a title in the material and the question
  // does not say it: the place of the first card, reader, formula or cheat sheet titled with that choice. The question
  // itself does not count. Nothing is copied here: the questions are read from the app.
  const b = out.bank = { n: 0, top1: 0, top3: 0, top5: 0 }, key = (t) => toks(t).join(' ');
  docs.bank.forEach((m, i) => {
    const q = C.plain(m.q), o = (m.o || []).map(C.plain), right = o[m.a] || '', k = key(right.replace(/\(.*?\)/g, ''));
    const named = (e) => e.doc.type !== 'mcq' && e.named[k];
    if (q.length < 50 || !k || toks(right).length > 5 || key(q).includes(k) || !ix.entries.some(named)) return;
    const text = q + '\n' + o.map((x, j) => 'ABCDEF'[j] + '. ' + x).join('\n');
    const r = C.search(ix, { terms: C.keyTerms(ix, text, 10) }, { paste: true, typeWeight: C.typeWeight(C.pasteKind(text)) });
    const rank = r.hits.filter((h) => h.doc.id !== 'q' + i).findIndex((h) => named(h.e)) + 1;
    b.n++; if (rank === 1) b.top1++; if (rank && rank <= 3) b.top3++; if (rank && rank <= 5) b.top5++;
  });
  return out;
}

if (process.argv.includes('--score')) {
  score().then((s) => {
    s.rows.forEach((r) => console.log((r.rank || '--') + '\t' + r.id + '\t' + r.terms + (r.notes ? '\t!! ' + r.notes : '')));
    s.typed.rows.forEach((r) => console.log((r.rank || '--') + '\t' + r.id + (r.notes ? '\t!! ' + r.notes : '')));
    ['asks', 'asksFresh'].forEach((k) => { s[k].rows.forEach((r) => console.log((r.rank || '--') + '\t' + r.id + '\t' + r.terms + (r.notes ? '\t!! ' + r.notes : ''))); console.log('SEARCH-EVAL-' + k.toUpperCase() + ' ' + JSON.stringify({ n: s[k].n, first: s[k].first, clean: s[k].clean, lead: s[k].lead, floor: AFLOOR[k] })); });
    console.log('SEARCH-EVAL-CHOICES ' + JSON.stringify({ ...s.bank, floor: BFLOOR }));
    console.log('SEARCH-EVAL-SNIPPETS ' + JSON.stringify({ ...s.snip, floor: SFLOOR }));
    console.log('SEARCH-EVAL-TYPED ' + JSON.stringify({ n: s.typed.n, top1: s.typed.top1, top3: s.typed.top3, mrr: s.typed.mrr, floor: TFLOOR }));
    s.older.forEach((o, i) => console.log('SEARCH-EVAL-OLDER ' + JSON.stringify({ ...o, floor: OLDER[i] })));
    console.log('SEARCH-EVAL ' + JSON.stringify({ n: s.n, docs: s.docs, top1: s.top1, top3: s.top3, top5: s.top5, mrr: s.mrr, keyTerms: s.keyTerms + '/' + s.keyTermChecks, floor: FLOOR }));
  });
} else {
  const test = require('node:test'), assert = require('node:assert/strict');
  test('search yardstick: every wanted result exists and the scores hold their floors', async () => {
    const s = await score();
    assert.ok(s.n >= 74, 'cases are only ever added');
    assert.deepEqual(s.rows.filter((r) => /NO TARGET/.test(r.notes)).map((r) => r.id), [], 'each case must point at something the app really has');
    const line = JSON.stringify({ top1: s.top1, top3: s.top3, top5: s.top5, mrr: s.mrr, keyTerms: s.keyTerms });
    ['top1', 'top3', 'top5', 'mrr', 'keyTerms'].forEach((k) => assert.ok(s[k] >= FLOOR[k], k + ' fell below its floor ' + FLOOR[k] + ': ' + line));
    ['top1', 'top3', 'top5', 'mrr', 'keyTerms', 'shown'].forEach((k) => OLDER.forEach((o, i) => assert.ok(s.older[i][k] >= o[k], 'the first ' + o.n + ' cases, ' + k + ' fell below ' + o[k] + ': ' + JSON.stringify(s.older[i]))));
    assert.ok(s.snip.shown >= SFLOOR.shown && s.snip.labels <= SFLOOR.labels, 'snippets fell below ' + JSON.stringify(SFLOOR) + ': ' + JSON.stringify(s.snip));
    ['top1', 'top3', 'top5'].forEach((k) => assert.ok(s.bank[k] >= BFLOOR[k], 'questions with choices, ' + k + ' fell below ' + BFLOOR[k] + ': ' + JSON.stringify(s.bank)));
    assert.ok(s.typed.n >= 27, 'typed cases are only ever added');
    assert.deepEqual(s.typed.rows.filter((r) => /NO TARGET/.test(r.notes)).map((r) => r.id), [], 'each typed case must point at something the app really has');
    ['top1', 'top3', 'mrr'].forEach((k) => assert.ok(s.typed[k] >= TFLOOR[k], 'typed ' + k + ' fell below its floor ' + TFLOOR[k] + ': ' + JSON.stringify(s.typed)));
  });
  test('a story question that names its measure: right topic first, its chip leads, no story word stays', async () => {
    const s = await score();
    ['asks', 'asksFresh'].forEach((k) => {
      assert.deepEqual(s[k].rows.filter((r) => /NO TARGET/.test(r.notes)).map((r) => r.id), [], 'each case must point at something the app really has');
      ['first', 'clean', 'lead'].forEach((f) => assert.ok(s[k][f] >= AFLOOR[k][f], k + ' ' + f + ' fell below ' + AFLOOR[k][f] + ': ' + JSON.stringify(s[k].rows.filter((r) => r.rank !== 1 || r.notes))));
    });
  });
  test('the yardstick holds no copied question text: none of its cases is in the question bank', async () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const file = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'search-eval.json'), 'utf8'));
    file.cases.concat(file.asks, file.asksFresh).forEach((c) => {
      assert.ok(!html.includes(c.q.slice(0, 60)), c.id + ' repeats a question already in the app');
    });
  });
}
