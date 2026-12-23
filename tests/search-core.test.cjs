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

// ---- v2.119.1: paste-mode tuning (a pasted major-medical question surfaced the client's name, "recently" and "according") ----
const DOCS2 = DOCS.map((d) => Object.assign({ type: 'card' }, d)).concat([
  { id: 'hp', type: 'reader', title: 'Health plan cost sharing', text: 'The deductible is paid first. Coinsurance then splits covered expenses until the maximum out-of-pocket (MOOP) is reached. A major medical policy has a deductible, coinsurance and a stop-loss.' },
  { id: 'hp2', type: 'card', title: 'Health Plans', text: 'What is a deductible? The amount the insured pays before the plan pays. Coinsurance applies after the deductible.' },
  { id: 'hp3', type: 'card', title: 'Health Plans', text: 'Coinsurance is the percentage split after the deductible. Medical expense plans cap it with an out of pocket maximum.' },
  { id: 'q1', type: 'mcq', title: 'Health Insurance', text: 'Walter recently bought a boat after a trip to the emergency room. Wilhelmina has a $1,000 deductible, 20% coinsurance and a $5,000 MOOP. With $25,000 of expenses the client pays $5,000.' },
  { id: 'q2', type: 'mcq', title: 'Options', text: 'An investor writes covered calls against 100 shares. A covered call caps the upside.' },
  { id: 'tb', type: 'card', title: 'Treasury bills', text: 'A T-bill is sold at a discount. Treasury bills mature in one year or less.' }
]).concat(Array.from({ length: 40 }, (_, i) => ({ id: 'pad' + i, type: 'card', title: 'Estate note ' + i, text: 'A probate estate passes under the will; item ' + i + ' concerns trusts and gifting.' })));
// (the 40 padding cards keep "deductible" under the too-common-to-help cutoff, as in the real 1,900-doc index)
const ix2 = C.buildIndex(DOCS2);

test('paste mode drops client names and story words, and keeps the concept words (deductible, coinsurance, MOOP)', () => {
  // original wording (never paste a real course question into this public repo)
  const q = `Walter recently went to the emergency room and was billed $3,400. His major medical policy has a $2,000 deductible, an 80% coinsurance provision and a $6,000 maximum out of pocket (MOOP).
According to your calculations, how much of the medical expense must Walter pay?`;
  const kt = C.keyTerms(ix2, q).map((k) => k.t);
  ['deductibl', 'coinsuranc', 'moop'].forEach((t) => assert.ok(kt.includes(t), t + ' should be a key term: ' + kt));
  ['walter', 'recently', 'recent', 'accord', 'calculation', 'calculat', 'emergency', 'room'].forEach((t) => assert.ok(!kt.includes(t), t + ' should be dropped: ' + kt));
  assert.equal(kt[0], 'moop', 'the shorthand the question names leads: ' + kt);
  assert.equal(C.pasteKind(q), 'calc');
  const r = C.search(ix2, { terms: C.keyTerms(ix2, q) }, { paste: true, typeWeight: C.typeWeight(C.pasteKind(q)) });
  assert.deepEqual(ids(r).slice(0, 2).sort(), ['hp', 'q1'], 'the worked question and the cost-sharing section lead: ' + ids(r).slice(0, 4));
});

test('a first name is dropped only when capitalized; a word used only in question stories never becomes a key term', () => {
  // "wilhelmina" appears only in a question stem (type mcq) → story word, even though the index knows it
  const kt = C.keyTerms(ix2, 'Wilhelmina has a plan with a large deductible and coinsurance. Which of the following statements about how the deductible works is correct for her policy this year?').map((k) => k.t);
  assert.ok(!kt.includes('wilhelmina') && kt.includes('deductibl'), kt);
  assert.equal(ix2.edf.wilhelmina, undefined); assert.equal(ix2.df.wilhelmina, 1);
  // lowercase "grace" (grace period) is a concept, not a name
  const ix3 = C.buildIndex(DOCS2.concat([{ id: 'gp', type: 'card', title: 'Grace period', text: 'The grace period keeps the policy in force for 31 days after a missed premium. During grace the insurer still pays.' }]));
  const lower = C.keyTerms(ix3, 'During the grace period after a missed premium, which of the following statements best describes whether the life insurance policy remains in force?').map((k) => k.t);
  assert.ok(lower.includes(C.stem('grace')), lower);
  const name = C.keyTerms(ix3, 'Grace missed a premium on her life insurance policy last month. Which of the following statements best describes whether the policy remains in force today?').map((k) => k.t);
  assert.ok(!name.includes(C.stem('grace')), name);
});

test('"maximum out of pocket", "out-of-pocket maximum" and MOOP all meet; copayment ↔ copay', () => {
  assert.deepEqual(C.tokens('maximum out of pocket').map((x) => x.t), ['moop']);
  assert.deepEqual(C.tokens('out-of-pocket maximum').map((x) => x.t), ['moop']);
  assert.equal(ids(C.search(ix2, 'moop'))[0], 'hp');
  assert.ok(ids(C.search(ix2, 'out of pocket maximum')).includes('hp3'));
  assert.equal(C.tokens('copayments')[0].t, C.tokens('copay')[0].t);
});

test('plurals keep their last letter: calls ↔ call, bills ↔ bill (deferred still meets deferring)', () => {
  assert.equal(C.stem('calls'), C.stem('call')); assert.equal(C.stem('calling'), C.stem('call'));
  assert.equal(C.stem('bills'), C.stem('bill')); assert.equal(C.stem('sells'), C.stem('selling'));
  assert.equal(C.stem('deferred'), C.stem('deferring')); assert.equal(C.stem('stopped'), C.stem('stop'));
  assert.equal(ids(C.search(ix2, 'covered call'))[0], 'q2'); assert.equal(ids(C.search(ix2, 'covered calls'))[0], 'q2');
  assert.equal(ids(C.search(ix2, 't-bills'))[0], 'tb'); assert.equal(ids(C.search(ix2, 'treasury bill'))[0], 'tb');
});

test('pasteKind: a question asking for a number is "calc", a which-statement question is "concept"', () => {
  assert.equal(C.pasteKind('A bond pays a 5% coupon and yields 6%. Calculate the price of the $1,000 bond.'), 'calc');
  assert.equal(C.pasteKind('Which of the following statements regarding a Section 1035 exchange is CORRECT?'), 'concept');
  const w = C.typeWeight('calc'); assert.ok(w({ type: 'mcq' }) > w({ type: 'reader' }));
  const t = C.typeWeight(); assert.ok(t({ type: 'reader' }) > t({ type: 'mcq' }));
});

test('George is never a query term in typed or pasted searches', () => {
  const index = C.buildIndex([
    { id: 'story', type: 'reader', title: 'George', text: 'George reads the handbook.' },
    { id: 'bond', type: 'card', title: 'Bond duration', text: 'Duration measures price sensitivity.' },
    ...Array.from({length: 12}, (_, i) => ({id: 'other'+i, type: 'card', title: 'Other', text: 'Estate planning'}))
  ]);
  for (const name of ['George', 'george', 'GEORGE', "george’s", "George's"]) {
    assert.deepEqual(C.search(index, name + ' duration').hits.map(h => h.doc.id), ['bond']);
    assert.deepEqual(C.keyTerms(index, name + ' duration').map(t => t.w), ['duration']);
  }
});

// Search lab, Dec 17 2026 (night 5).
test('a digit joined to a word is the number word: "7-pay" ↔ "seven pay", "5-year" ↔ "five year"', () => {
  assert.deepEqual(C.words('fails the 7-pay test under the 5-year rule'), ['fails', 'the', 'seven', 'pay', 'test', 'under', 'the', 'five', 'year', 'rule']);
  assert.deepEqual(C.words('a 401(k) loan, $7 fee, 110-volt, 2 of 6 ADLs'), ['a', '401k', 'loan', '$7', 'fee', '110', 'volt', '2', 'of', '6', 'adls']);
  const docs = [
    { id: 'mec', title: 'MEC', text: 'A policy that fails the 7-pay test becomes a modified endowment contract.' },
    { id: 'pay', title: 'Pay test', text: 'An unrelated pay test for a plan.' },
    { id: 'tsy', title: 'Treasury notes', text: 'A Treasury note matures in 2 to 10 years; the 10-year note is the benchmark.' },
    { id: 'bill', title: 'Treasury bills', text: 'A Treasury bill matures within one year.' }
  ], x = C.buildIndex(docs);
  const r = C.search(x, 'seven pay test');
  assert.equal(r.partial, false); assert.equal(r.hits[0].doc.id, 'mec');
  assert.equal(C.search(x, '7-pay test').hits[0].doc.id, 'mec');
  // a number word sharpens the ranking but is not required in a typed search
  const t = C.search(x, 'ten year treasury');
  assert.equal(t.partial, false); assert.deepEqual(t.hits.map((h) => h.doc.id), ['tsy', 'bill']);
});

test('"current" stays a key word in front of yield / ratio / assets / liabilities, and is filler elsewhere', () => {
  const tk = (s) => C.tokens(s, { paste: true }).map((x) => x.t);
  assert.ok(tk('What is the current yield of the bond?').includes('current'));
  assert.ok(tk('Compute her current ratio from current assets and current liabilities.').includes('current'));
  assert.ok(!tk('She is currently employed and her current employer offers a plan.').includes('current'));
  assert.ok(!tk('Rather than compare the two, which is better?').some((t) => t === 'rather' || t === 'compar'));
});

test('new shorthand: own/any occupation, Reg Z ↔ Regulation Z, Truth in Lending ↔ TILA, out-of-pocket max ↔ MOOP', () => {
  const t = (s) => C.tokens(s).map((x) => x.t);
  assert.deepEqual(t('own occupation'), ['ownocc']); assert.deepEqual(t('own-occ'), ['ownocc']); assert.deepEqual(t('any occupation'), ['anyocc']);
  assert.deepEqual(t('Reg Z'), ['regz']); assert.deepEqual(t('Regulation Z'), ['regz']);
  assert.deepEqual(t('Truth in Lending Act'), ['tila']); assert.deepEqual(t('truth in lending'), ['tila']);
  assert.deepEqual(t('out of pocket max'), ['moop']); assert.deepEqual(t('max out-of-pocket'), ['moop']);
  // the words of the phrase are still indexed, so "occupation" alone keeps finding it
  assert.ok(C.tokens('own occupation', { index: 1 }).some((x) => x.t === 'occupation'));
});

test('shorthand the material defines: ACV, HPR, IPS, NOI, GDP, ADL … meet their spelled-out phrase', () => {
  const t = (s) => C.tokens(s).map((x) => x.t);
  assert.deepEqual(t('actual cash value'), ['acv']); assert.deepEqual(t('holding period return'), ['hpr']);
  assert.deepEqual(t('investment policy statement'), ['ips']); assert.deepEqual(t('net operating income'), ['noi']);
  assert.deepEqual(t('gross domestic product'), ['gdp']); assert.deepEqual(t('activities of daily living'), ['adl']);
  assert.deepEqual(t('ADLs'), ['adl']); assert.deepEqual(t('long-term disability'), ['ltd']); assert.deepEqual(t('long-term care'), ['ltc']);
  assert.deepEqual(t('equity-indexed annuity'), ['eia']); assert.deepEqual(t('equity-indexed universal life'), ['eiul']);
  // present value / future value / disability income stay plain words (as shorthand they pushed the right result down)
  assert.deepEqual(t('present value'), ['present', 'valu']); assert.deepEqual(t('disability income'), ['disability', 'incom']);
  const ix = C.buildIndex([
    { id: 'a', title: 'Insurance Limits', text: 'ACV = replacement cost minus depreciation.' },
    { id: 'b', title: 'Homeowners', text: 'The roof is settled at actual cash value, not replacement cost.' },
    { id: 'c', title: 'Whole Life', text: 'Cash value grows tax deferred; the actual premium is level.' }
  ]);
  // both spellings find both items, and the item that only shares the everyday words is not a match
  assert.deepEqual(C.search(ix, 'actual cash value').hits.map((h) => h.doc.id).sort(), ['a', 'b']);
  assert.deepEqual(C.search(ix, 'acv').hits.map((h) => h.doc.id).sort(), ['a', 'b']);
  // a pasted question keeps the phrase as one key term even though each of its words is common
  const kt = C.keyTerms(ix, 'After a storm the couple learned that their policy pays actual cash value on the roof. What does actual cash value mean for the claim they are about to file?', 10);
  assert.ok(kt.some((x) => x.t === 'acv'));
});

test('a typed phrase that is shorthand keeps its words as optional terms: they rank, they never filter', () => {
  const ix = C.buildIndex([
    { id: 'def', title: 'Holding Period Return', text: 'What is the holding period return formula? HPR = (ending value - beginning value + income) / beginning value.' },
    { id: 'aside', title: 'Return building blocks', text: 'Annualize an HPR with the geometric formula. HPR is not annual. Compare HPR only over equal periods. HPR ignores time.' },
    { id: 'none', title: 'Bond holding', text: 'The holding period for a long-term gain is more than one year; the return is taxed at lower rates.' }
  ]);
  const r = C.search(ix, 'holding period return');
  assert.deepEqual(r.hits.map((h) => h.doc.id), ['def', 'aside']);
  assert.equal(r.partial, false);
});

test('a pasted question that asks "what return / yield / price …" with two amounts wants a number (search lab, Dec 20 2026)', () => {
  assert.equal(C.pasteKind('The market should return 9% and bills yield 3%. What return should an investor require from a fund with a beta of 1.4?'), 'calc');
  assert.equal(C.pasteKind('A bond with a 6% coupon trades at $920. What current yield does it offer?'), 'calc');
  assert.equal(C.pasteKind('What return measure removes the effect of deposits and withdrawals?'), 'concept');
  assert.equal(C.pasteKind('Which statement about the 80% coinsurance clause on a $300,000 home is correct?'), 'concept');
});

test('typed search: a title that holds only the common word does not outrank the item about the rare word', () => {
  const docs = [{ id: 'rare', title: 'Behavioral finance', text: 'Anchoring bias: clinging to a first number such as a purchase price.' },
    { id: 'common', title: 'Recency bias', text: 'Recent events get too much weight; compare with anchoring on a first number.' }];
  for (let i = 0; i < 12; i++) docs.push({ id: 'b' + i, title: 'Bias ' + i, text: 'Another bias that investors show.' });
  const r = C.search(C.buildIndex(docs), 'anchoring bias');
  assert.equal(r.hits[0].doc.id, 'rare');
  assert.equal(C.search(C.buildIndex(docs), 'recency bias').hits[0].doc.id, 'common');
});

/* Search lab, Dec 23 2026: what a pasted question asks for. */
const ASK_DOCS = [
  { id: 'calc', type: 'calc', title: 'Convertible bond — conversion value & premium', text: 'Conversion value = shares per bond x stock price.' },
  { id: 'mcq', type: 'mcq', title: 'Convertibles', text: "Each bond can be exchanged for 40 shares and the stock is at $25. What is the bond's conversion value? $1,000 · $900 — Shares times the stock price." },
  { id: 'side', type: 'reader', title: 'Convertible bonds and ratings', text: 'A rating agency grades the issuer of convertible bonds. An analyst checks the rating.' },
  { id: 'sharpe', type: 'card', title: 'Risk measures', text: 'What is the Sharpe ratio? — Excess return per unit of standard deviation.' },
  { id: 'hpr', type: 'card', title: 'Returns', text: 'What is the holding period return formula? — HPR = (end - start + income) / start.' }
].concat(Array.from({ length: 12 }, (_, i) => ({ id: 'x' + i, type: 'card', title: 'Price and value ' + i, text: 'A price note ' + i + ' — Price, value and ratio are common words here.' })));
test('asked-for measure: only a phrase the material names, never the question\'s side facts or a question that asks for a name', () => {
  const ix = C.buildIndex(ASK_DOCS), ask = (q) => C.askedFor(ix, 'An analyst wrote a memo about a utility. ' + q).join(' ');
  assert.equal(ask('What is the conversion value?'), 'conversion valu');
  assert.equal(ask("What is the utility bond's conversion value today?"), 'conversion valu');
  assert.equal(ask('Calculate the conversion value using the closing price.'), 'conversion valu');
  assert.equal(ask("What is the Sharpe ratio of Ana's fund?"), 'sharp ratio', 'the owner after "of" does not hide the measure');
  assert.equal(ask('What is the 3.5-year holding period return?'), 'hpr', 'one shorthand is enough; a decimal does not end the sentence');
  assert.equal(ask('What is the conversion value?\nA. $1,000.50\nB. $900\nC. Neither of these'), 'conversion valu', 'pasted answer options change nothing');
  ['What is the price?', 'What is this conversion value called?', 'Which bond has the higher conversion value?', 'What is the memo deadline?', 'How much does she pay?', 'The conversion value is $1,000.'].forEach((q) => assert.equal(ask(q), '', q));
});
test('asked-for measure: it keeps a key-term slot and lifts results about it; dropping its chip switches that off', () => {
  const ix = C.buildIndex(ASK_DOCS), q = 'An analyst follows the rating of a utility that has issued convertible bonds. Each bond can be exchanged for 40 shares, and the stock is at $25, up from $22. What is the conversion value?';
  const kt = C.keyTerms(ix, q, 10), on = C.search(ix, { terms: kt }, { paste: true });
  assert.ok(kt.some((k) => k.t === 'conversion')); assert.ok(['calc', 'mcq'].includes(on.hits[0].doc.id), 'the worked conversion value leads');
  const plain = C.search(ix, { terms: kt.map((k) => ({ t: k.t, w: k.w })) }, { paste: true });
  assert.equal(plain.hits[0].doc.id, 'side', 'without it the side facts win (the miss this fixes)');
  const dropped = kt.filter((k) => k.t !== 'conversion'), off = C.search(ix, { terms: dropped }, { paste: true });
  assert.equal(off.hits[0].doc.id, 'side'); assert.deepEqual(off.hits.map((h) => h.score), C.search(ix, { terms: dropped.map((k) => ({ t: k.t, w: k.w })) }, { paste: true }).hits.map((h) => h.score));
  assert.equal(kt.length, new Set(kt.map((k) => k.t)).size); assert.ok(C.keyTerms(ix, q, 3).length <= 3, 'never more terms than asked for');
});
test('typed search: a bare digit before a word is an optional number word ("5 year rule" = "five-year rule")', () => {
  const ix = C.buildIndex([{ id: 'five', title: 'Roth accounts', text: 'The 5-year rule: earnings are tax free only after five years.' }, { id: 'r72', title: 'Rule of 72', text: 'Rule: years to double = 72 / rate. A quick year rule.' }, { id: 'y', title: 'Calendar', text: 'A tax year rule for estates.' }]);
  const r = C.search(ix, '5 year rule'); assert.equal(r.hits[0].doc.id, 'five'); assert.equal(r.hits.length, 3, 'the number sharpens the order and never filters'); assert.equal(r.partial, false);
  assert.ok(r.groups.some((g) => g.word === '5') && !r.groups.some((g) => g.word === 'five'), 'the saved term list keeps what was typed');
});
