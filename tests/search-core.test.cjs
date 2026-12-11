/* v2.119.0 search engine (cfp-search-core.js) — pure Node, no jsdom needed. */
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const C = require(path.resolve(__dirname, '..', 'cfp-search-core.js'));

const DOCS = [
  { id: 'rmd', title: 'Annuity Tax', text: 'Qualified annuities are subject to required minimum distributions at age 73.' },
  { id: 'qlac', title: 'QLAC', text: 'Qualified Longevity Annuity Contract — a deferred income annuity funded from an IRA; exempt from RMD timing until 85.' },
  { id: 'dur', title: 'Duration', text: 'Macaulay duration is the weighted average time to receive cash flows. Higher coupon means lower duration.' },
  { id: 'cvx', title: 'Convexity', text: 'Total price change = change from duration + change from convexity. Positive convexity cushions losses.' },
  { id: 'amort', title: 'Loan Amortization', text: 'Use END mode for loan amortization schedules; early payments are mostly interest.' },
  { id: '1035', title: '1035 Exchange', text: 'Annuity to annuity is allowed. You cannot exchange an annuity into life insurance. Basis carries over.' },
  { id: '401k', title: 'Plan loans', text: 'A 401(k) plan may allow loans up to $50,000; a 403(b) may as well.' },
  { id: 'ltc', title: 'Long-Term Care', text: 'Long-term care insurance pays for custodial care; benefit triggers are 2 of 6 ADLs.' },
  { id: 'misc', title: 'Risk', text: 'Pure risk has only a chance of loss. Speculative risk can gain or lose.' }
];
const ix = C.buildIndex(DOCS);
const ids = (r) => r.hits.map((h) => h.doc.id);

test('shorthand and the full phrase find each other (RMD ↔ required minimum distribution)', () => {
  assert.deepEqual(C.tokens('Required Minimum Distributions').map((x) => x.t), ['rmd']);
  const a = ids(C.search(ix, 'rmd')), b = ids(C.search(ix, 'required minimum distributions'));
  assert.ok(a.includes('rmd') && a.includes('qlac'), a);
  assert.ok(b.includes('rmd') && b.includes('qlac'), b);
  // long-term care ↔ ltc ↔ ltci alias
  assert.equal(ids(C.search(ix, 'ltci'))[0], 'ltc');
});

test('a phrase spelled out still matches its own words without the last one (qualified longevity annuity)', () => {
  assert.equal(ids(C.search(ix, 'qualified longevity annuity'))[0], 'qlac');
});

test('any word order, plurals, small typos and prefixes', () => {
  assert.equal(ids(C.search(ix, 'duration convexity'))[0], 'cvx');
  assert.equal(ids(C.search(ix, 'convexity duration'))[0], 'cvx');
  assert.equal(ids(C.search(ix, 'dureation convexity'))[0], 'cvx');      // typo
  assert.equal(ids(C.search(ix, 'convexities'))[0], 'cvx');              // plural
  assert.equal(ids(C.search(ix, 'amortiz'))[0], 'amort');                // prefix
  assert.equal(ids(C.search(ix, '401(k) loans'))[0], '401k');            // 401(k) kept whole
  assert.equal(C.stem('deferred'), C.stem('deferring'));
  assert.equal(C.stem('required'), C.stem('require'));
});

test('results with every word come first; partial flag only when none has them all', () => {
  const r = C.search(ix, 'duration coupon');
  assert.equal(r.partial, false); assert.deepEqual(ids(r), ['dur']);
  const p = C.search(ix, 'convexity amortization');
  assert.equal(p.partial, true); assert.ok(ids(p).includes('cvx') && ids(p).includes('amort'));
  assert.deepEqual(ids(C.search(ix, 'zzzz qqqq')), []);
});

test('paste mode: filler and names drop out, key CFP terms stay, ranking finds the right section', () => {
  const q = `Jim, age 62, owns a variable annuity with a cost basis of $80,000. He wants to exchange it for life insurance.
Which of the following statements regarding a Section 1035 exchange is CORRECT?
A. The gain is taxed  B. Basis carries over  C. Not allowed  D. None of the above`;
  assert.equal(C.looksPasted(q), true); assert.equal(C.looksPasted('rmd inherited'), false);
  const kt = C.keyTerms(ix, q).map((k) => k.t);
  assert.ok(kt.includes('1035') && kt.includes('exchang'), kt);
  ['jim', 'following', 'correct', 'statement', 'which', 'section'].forEach((w) => assert.ok(!kt.includes(C.stem(w)) && !kt.includes(w), w + ' should be dropped: ' + kt));
  const r = C.search(ix, { terms: C.keyTerms(ix, q) }, { paste: true });
  assert.equal(ids(r)[0], '1035');
  assert.ok(r.hits[0].cov > 0.5);
});

test('snippet picks the sentence with the most matched terms; highlight words are surface forms', () => {
  const sn = C.snippet(DOCS[2].text, ['coupon', 'durat'].map(C.stem));
  assert.match(sn.text, /Higher coupon/);
  const w = C.highlightWords('Required minimum distributions (RMDs) apply.', ['rmd']);
  assert.ok(w.includes('rmds') && w.includes('required minimum distributions'), w);
});

test('HTML in source text is stripped and entities decoded', () => {
  assert.equal(C.plain('A &amp; B <b>bold</b>&nbsp;x &rsquo;s'), "A & B bold x 's");
  const ix2 = C.buildIndex([{ id: 1, title: 'x', text: '<p>Net&nbsp;unrealized appreciation</p>' }]);
  assert.equal(C.search(ix2, 'nua').hits.length, 1);
});
