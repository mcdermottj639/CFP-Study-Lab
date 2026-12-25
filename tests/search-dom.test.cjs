/* v2.119.0 app-wide search + saved pasted questions + reader deep link. jsdom; NODE_PATH -> node_modules with jsdom@26. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');
const root = path.resolve(__dirname, '..');
const opened = []; test.after(() => opened.forEach((d) => d.window.close()));
class Local extends ResourceLoader {
  fetch(url) {
    const p = new URL(url).pathname.slice(1);
    if (p === 'vendor/chart.umd.js') return Promise.resolve(Buffer.from('window.Chart=function(){this.destroy=function(){}};'));
    if (p === 'cfp-gist-sync.js') return Promise.resolve(Buffer.from('/* sync excluded */'));
    const f = path.resolve(root, p); return f.startsWith(root + path.sep) && fs.existsSync(f) ? Promise.resolve(fs.readFileSync(f)) : null;
  }
}
function localFetch(w) {
  return (u) => {
    const p = new URL(u, w.location.href).pathname.slice(1), f = path.resolve(root, p);
    const ok = f.startsWith(root + path.sep) && fs.existsSync(f);
    return Promise.resolve({ ok, text: () => Promise.resolve(ok ? fs.readFileSync(f, 'utf8') : '') });
  };
}
async function open(file = 'index.html', saved, hash = '') {
  const errors = [], vc = new VirtualConsole(); vc.on('jsdomError', (e) => errors.push(e.message));
  const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'), { url: 'https://cfp.test/' + file + hash, runScripts: 'dangerously', resources: new Local(), pretendToBeVisual: true, virtualConsole: vc, beforeParse(w) {
    w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {}; w.confirm = () => true; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
    w.fetch = localFetch(w);
    if (saved) w.localStorage.setItem('cfpStudyHome.v1', saved);
  } });
  opened.push(dom);
  await new Promise((r) => dom.window.addEventListener('load', () => setTimeout(r, 30)));
  return { dom, w: dom.window, errors, eval: (s) => dom.window.eval(s), $: (s) => dom.window.document.querySelector(s), $$: (s) => [...dom.window.document.querySelectorAll(s)],
    saved: () => JSON.parse(dom.window.localStorage.getItem('cfpStudyHome.v1') || '{}') };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function type(a, text) {
  const i = a.$('#csInput'); i.value = text; i.dispatchEvent(new a.w.Event('input', { bubbles: true })); await wait(260);
}
const PASTE = `Jim, age 62, owns a variable annuity with a cost basis of $80,000 and a current value of $140,000. He wants to exchange it for a new annuity with long-term care riders. Which of the following statements regarding a Section 1035 exchange is CORRECT?
A. The gain is taxed at exchange
B. The basis carries over
C. An annuity can be exchanged for life insurance
D. None of the above`;

test('search bar sits under the header; one search covers cards, questions, formulas, cheat sheets and readers', async () => {
  const a = await open();
  const bar = a.$('#csBar'); assert.ok(bar); assert.equal(bar.previousElementSibling.id, 'appHeader');
  bar.click(); assert.ok(a.$('#csModal.on'));
  await a.eval('CFPSearch._ready()'); await wait(50);
  await type(a, 'qlac');
  const types = a.$$('.cs-row .cs-ty').map((x) => x.textContent);
  assert.ok(a.$$('.cs-list')[0].querySelectorAll('.cs-row').length <= 5, 'Best match is at most 5');
  assert.ok(a.$('.cs-body').textContent.includes('QLAC'));
  await type(a, 'holding period return');
  const all = a.eval('CFPSearch._state.last.hits.map(h => h.doc.type)');
  ['reader', 'mcq', 'card'].forEach((t) => assert.ok(all.includes(t), t + ' missing: ' + [...new Set(all)]));
  await type(a, 'duration convexity');
  assert.ok(a.eval('CFPSearch._state.last.hits.some(h => h.doc.type === "calc" || h.doc.type === "cheat")'));
  // reader hits carry the file + tab for the deep link
  const rd = a.eval('CFPSearch._state.last.hits.find(h => h.doc.type === "reader").doc');
  assert.match(rd.file, /^apps\/fp51\d-reading\.html$/); assert.ok(rd.tab && rd.title);
  assert.ok(types.length > 0);
  assert.deepEqual(a.errors, []);
});

test('course filter narrows results; empty search shows tips; no-match explains course coverage', async () => {
  const a = await open(); a.$('#csBar').click();
  assert.match(a.$('.cs-body').textContent, /Paste a whole question/);
  await type(a, 'annuity');
  const n = a.$$('.cs-row').length + 0, total = a.eval('CFPSearch._state.last.hits.length');
  a.$('.cs-chip[data-c="FP511"]').click();
  const f = a.eval('CFPSearch._state.last.hits.filter(h => h.doc.course === "FP511").length');
  assert.ok(f < total); assert.ok(n > 0);
  a.$('.cs-chip[data-c="ALL"]').click();
  await type(a, 'xyzzyq qwvbnmk');
  assert.match(a.$('.cs-body').textContent, /FP511–FP513/);
});

test('detail view for a card and a question shows the content with highlights and the correct answer', async () => {
  const a = await open(); a.$('#csBar').click();
  await type(a, 'qlac');
  const rows = a.$$('.cs-row'); const i = a.eval('CFPSearch._state.last.hits.slice(0,5).findIndex(h => h.doc.type === "mcq")');
  assert.ok(i >= 0); rows[i].click();
  assert.ok(a.$('.cs-card')); assert.ok(a.$('.cs-opts li.ok')); assert.ok(a.$('.cs-card mark'));
  a.$('#csBack').click(); assert.ok(a.$('.cs-row'));
});

test('pasted question: key-term chips, saved once to S.stuckQs (no duplicates), note + delete, export text', async () => {
  const a = await open(); a.$('#csBar').click(); await a.eval('CFPSearch._ready()');
  await type(a, PASTE);
  const chips = a.$$('.cs-key').map((x) => x.textContent);
  assert.ok(chips[0] === '1035 exchange' && chips.includes('annuity'), chips);
  assert.ok(!chips.some((c) => /^(jim|following|correct|which)$/i.test(c)), chips);
  a.eval('CFPSearch._flush()');
  let s = a.saved(); assert.equal(s.stuckQs.length, 1);
  const q = s.stuckQs[0];
  assert.equal(q.text, PASTE); assert.equal(q.course, 'FP512'); assert.ok(q.terms.includes('1035 exchange')); assert.equal(q.top.length, 3);
  // dropping a chip re-ranks but keeps one saved entry; same paste again = same entry
  a.$('.cs-key').click(); a.eval('CFPSearch._flush()');
  await type(a, PASTE + ' '); a.eval('CFPSearch._flush()');
  assert.equal(a.saved().stuckQs.length, 1);
  // opening a result records it
  a.$('.cs-row:not([data-id^="r"])') && a.$$('.cs-row').find((r) => !/^r/.test(r.dataset.id)).click();
  assert.ok(a.saved().stuckQs[0].opened.length >= 1);
  // saved list: note, export, delete
  a.$('#csSavedBtn').click();
  const note = a.$('.cs-noteIn'); note.value = 'Answer B'; note.dispatchEvent(new a.w.Event('input')); await wait(600);
  assert.equal(a.saved().stuckQs[0].note, 'Answer B');
  const ex = a.eval('CFPSearch._export()');
  assert.match(ex, /Key terms: .*1035/); assert.match(ex, /My note: Answer B/); assert.ok(ex.includes(PASTE));
  a.$('[data-act=del]').click();
  s = a.saved(); assert.equal(s.stuckQs.length, 0); assert.ok(s.stuckDel[q.id] > 0);
  // Short typed searches use the same saved history.
  a.$('#csSavedBtn').click(); await type(a, 'duration'); a.$('#csSave').click();
  assert.deepEqual(a.saved().stuckQs.map(q => q.text), ['duration']);
  assert.deepEqual(a.errors, []);
});

test('sync merge: saved questions union by id (newer wins), deletes stick, merge(x,x) is idempotent, old saves untouched', async () => {
  const a = await open();
  const m = (x, y) => a.eval(`JSON.stringify(cfpMergeState(${JSON.stringify(x)}, ${JSON.stringify(y)}))`);
  const A = { stuckQs: [{ id: 'p1', ts: 10, text: 'one', note: '' }, { id: 'p2', ts: 10, text: 'two' }] };
  const B = { stuckQs: [{ id: 'p1', ts: 20, text: 'one', note: 'newer' }, { id: 'p3', ts: 5, text: 'three' }], stuckDel: { p2: 15 } };
  const out = JSON.parse(m(A, B));
  assert.deepEqual(out.stuckQs.map((q) => q.id).sort(), ['p1', 'p3']);
  assert.equal(out.stuckQs.find((q) => q.id === 'p1').note, 'newer');
  assert.equal(m(out, out), JSON.stringify(out));
  // re-pasted after the delete (ts newer than the tombstone) comes back
  const back = JSON.parse(m(out, { stuckQs: [{ id: 'p2', ts: 99, text: 'two' }] }));
  assert.ok(back.stuckQs.some((q) => q.id === 'p2'));
  // a save without these keys gains none
  const plain = JSON.parse(m({ streak: 1 }, { streak: 2 }));
  assert.ok(!('stuckQs' in plain) && !('stuckDel' in plain));
});

test('reader deep link opens the section, highlights the words and offers ◀ Results; in-reader search is word-order tolerant', async () => {
  const hash = '#rs=' + ['annuities', 'Payout Options & Taxation', '1035|basis'].map(encodeURIComponent).join('~');
  const r = await open('apps/fp512-reading.html', null, hash);
  // The highlight runs on a separate timer after indexing and opening the tab.
  // Wait for that result even when other suites are busy building the readers.
  for (let n = 0; n < 100 && !r.$('mark.rs-hi'); n++) await wait(20);
  assert.ok(r.$('#rsBack')); assert.ok(r.$$('mark.rs-hi').length > 0);
  assert.ok(r.$('.tab-btn.active').getAttribute('data-tab') === 'annuities');
  assert.equal(r.w.location.hash, '');
  // smart search inside the reader (core loaded by reader-search.js)
  assert.ok(r.w.CFPSearchCore);
  r.$('#rsFab').click(); const i = r.$('#rsInput'); i.value = 'inherted annuity rmds'; i.dispatchEvent(new r.w.Event('input')); await wait(250);
  assert.ok(r.$$('.rs-item').length > 0, r.$('#rsCount').textContent);
  assert.ok(r.$('#rsAll').style.display !== 'none');
  assert.deepEqual(r.errors.filter((e) => !/getContext/.test(e)), []);   // jsdom has no canvas (reader charts)
});

test('#search= hash (from a reader’s "Search all courses") opens the app search with that text', async () => {
  const a = await open('index.html', null, '#search=' + encodeURIComponent('duration convexity'));
  await wait(300);
  assert.ok(a.$('#csModal.on')); assert.equal(a.$('#csInput').value, 'duration convexity');
  assert.equal(a.w.location.hash, '');
});

test('short searches autosave, immediate close commits the latest input, and reload preserves both', async () => {
  const a = await open();
  a.$('#csBar').click();
  await type(a, 'What is DV01?');
  await wait(1250);
  assert.equal(a.$('#csSaveStatus').textContent, 'Saved');
  const i = a.$('#csInput');
  i.value = 'No matching result xyzzy?';
  i.dispatchEvent(new a.w.Event('input'));
  a.$('#csClose').click();
  const b = await open('index.html', JSON.stringify(a.saved()), '#saved-questions');
  assert.deepEqual(b.$$('.cs-sqt').map(el => el.textContent), ['No matching result xyzzy?', 'What is DV01?']);
});

test('a search inside the reader is available in the main Saved questions list', async () => {
  const r = await open('apps/fp512-reading.html');
  r.$('#rsFab').click();
  const i = r.$('#rsInput');
  i.value = 'What is an annuity?';
  i.dispatchEvent(new r.w.Event('input'));
  r.$('#rsClose').click();
  const key = Object.keys(r.w.localStorage).find(k => k.startsWith('cfp:reader-question:'));
  assert.ok(key);
  const a = await open();
  a.w.localStorage.setItem(key, r.w.localStorage.getItem(key));
  a.w.dispatchEvent(new a.w.Event('pageshow'));
  assert.equal(a.saved().stuckQs[0].text, i.value);
  assert.equal(a.w.localStorage.getItem(key), null);
});

test('saved history and export refresh old keyword chips without changing the original record', async () => {
  const record = { id: 'historic', text: PASTE, ts: 12345, note: 'Review exchange rules', terms: ['george', 'recently'], top: [], opened: [] };
  const a = await open('index.html', JSON.stringify({ stuckQs: [record] }), '#saved-questions');
  await a.eval('CFPSearch._ready()');
  const terms = a.$$('.cs-sqk span').map(el => el.textContent);
  assert.ok(terms.includes('1035 exchange'));
  assert.ok(!terms.includes('george') && !terms.includes('recently'));
  assert.match(a.eval('CFPSearch._export()'), /Key terms: .*1035/);
  assert.deepEqual(a.saved().stuckQs[0], record);
});

test('saved typed searches list what was typed: a phrase once, a number as its digit', async () => {
  const a = await open(); a.$('#csBar').click();
  await type(a, 'holding period return'); await wait(1250);
  await type(a, '5 year rule'); a.$('#csClose').click();
  const rows = a.saved().stuckQs.map((q) => [q.text, q.terms]);
  assert.deepEqual(rows.find((r) => r[0] === 'holding period return')[1], ['holding period return']);
  assert.deepEqual(rows.find((r) => r[0] === '5 year rule')[1], ['5', 'year', 'rule']);
  assert.deepEqual(a.errors, []);
});

test('a pasted story searches for what it asks: one topic chip first, the badge counts the chips on screen, dropping the chip searches the other words', async () => {
  const a = await open(); a.$('#csBar').click(); await a.eval('CFPSearch._ready()');
  const q = 'Terrence just got back from a ski trip with his brother and is reviewing an application his lender mailed him last week. He earns $7,200 a month before taxes. His rent is $1,500, his car payment is $380, and the minimums on two credit cards come to $140. What is his total debt ratio?';
  await type(a, q);
  const chips = () => a.$$('.cs-key').map((x) => x.textContent), badge = () => a.$('.cs-row .cs-cov').textContent.split('/').map(Number);
  assert.equal(chips()[0], 'total debt ratio'); assert.ok(chips().length <= 5, chips());
  assert.match(a.$('.cs-row .cs-ti').textContent, /debt ratio/i);
  assert.equal(badge()[1], chips().length); assert.ok(badge()[0] >= 1 && badge()[0] <= badge()[1]);
  a.$('.cs-key').click();
  assert.ok(a.$('.cs-key').classList.contains('off')); assert.ok(chips().length > 5, 'the other words come back');
  assert.equal(badge()[1], chips().length - 1, 'a dropped chip is not counted');
  a.$('.cs-key').click();
  assert.equal(chips()[0], 'total debt ratio'); assert.ok(chips().length <= 5 && !a.$('.cs-key.off'));
});
