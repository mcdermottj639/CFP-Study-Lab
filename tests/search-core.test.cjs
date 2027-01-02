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
  const kt = C.keyTerms(ix, q).flatMap((k) => k.phrase || [k.t]);                    // "1035 exchange" is one chip since Dec 23 2026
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
test('asked-for measure that no title names: it keeps a key-term slot and lifts results about it; dropping its chip switches that off', () => {
  const ix = C.buildIndex(ASK_DOCS.map((d) => (d.id === 'calc' ? { ...d, title: 'Convertible bond math' } : d))), q = 'An analyst follows the rating of a utility that has issued convertible bonds. Each bond can be exchanged for 40 shares, and the stock is at $25, up from $22. What is the conversion value?';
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

// ---- the topic a question names (Jack, Dec 23 2026: "They're looking for debt ratio. Should be the one of the easiest we have") ----
const TOPIC_DOCS = [
  { id: 'tdr', type: 'card', title: 'Total debt ratio', text: 'What is the total debt (back-end) ratio and its benchmark? — Total monthly debt payments / monthly gross income; benchmark 36%.' },
  { id: 'min', type: 'card', title: 'Total debt ratio', text: 'Which payment amount is used in the total debt ratio? — The minimum required payment, not the actual payment.' },
  { id: 'calc', type: 'calc', title: 'Debt ratios', text: 'Total monthly debt / monthly gross income = total debt ratio.' },
  { id: 'q1', type: 'mcq', title: 'Total debt ratio', text: 'A lender reviews an application for a car. The total debt ratio is measured against: gross income · net income' },
  { id: 'price', type: 'calc', title: 'Bond price (semiannual)', text: 'Price = coupons and par discounted at the market yield.' },
  { id: 'jensen', type: 'card', title: "Jensen's Alpha", text: "What is the formula for Jensen's alpha? — Fund return minus the return its beta called for, using the market risk premium." },
  { id: 'pe', type: 'card', title: 'P/E and PEG Ratios', text: 'What does the P/E ratio say? — Price per share / earnings per share.' },
  { id: 'risk', type: 'reader', title: 'LO 6.1.2 · Market risk', text: 'Market risk cannot be diversified away; the market risk premium pays for it. A trip, a week, a lender, an application and a car are story words.' },
  { id: 'dur', type: 'card', title: 'Duration', text: 'What does duration measure? — How far a bond price moves when rates change, with no market risk premium in it.' },
  { id: 'iv', type: 'card', title: 'Intrinsic & Time Value', text: 'What is the intrinsic value of a call? — Stock price minus strike price.' },
  { id: 'geo', type: 'card', title: 'Arithmetic & Geometric Mean', text: 'Which is larger? — The arithmetic mean, unless every return is the same.' },
  { id: 'rate', type: 'card', title: 'Real (inflation-adjusted) rate', text: 'How do you find it? — (1 + nominal) / (1 + inflation) - 1.' }
].concat(Array.from({ length: 10 }, (_, i) => ({ id: 'z' + i, type: 'card', title: 'Coverage note ' + i, text: 'Insurance note ' + i + ' — A policy pays the owner. An application goes to a lender or an insurer in a week.' })));
const STORY = 'Sam just got back from a trip and is reviewing an application his lender sent last week. He earns $7,000 a month gross. The minimum payment on his car is $400. ';
test('the topic a question names is one chip: it leads the key terms and decides the results, and story words go', () => {
  const ix = C.buildIndex(TOPIC_DOCS), kt = C.keyTerms(ix, STORY + 'What is his total debt ratio?', 10);
  assert.equal(kt[0].w, 'total debt ratio'); assert.deepEqual(kt[0].phrase, ['total', 'debt', 'ratio']);
  const rest = kt.slice(1).map((k) => k.w); assert.ok(rest.length <= 4, rest);
  ['got', 'trip', 'reviewing', 'lender', 'car', 'week', 'application', 'back', 'last'].forEach((w) => assert.ok(!rest.includes(w), w + ' is a story word: ' + rest));
  ['month', 'gross'].forEach((w) => assert.ok(rest.includes(w), w + ' belongs with the topic: ' + rest));
  const r = C.search(ix, { terms: kt }, { paste: true, typeWeight: C.typeWeight('calc') });
  assert.ok(['tdr', 'min', 'q1'].includes(r.hits[0].doc.id), r.hits.map((h) => h.doc.id)); assert.ok(r.hits.every((h) => h.doc.type !== 'reader' && !/^z/.test(h.doc.id)), 'nothing without the topic');
  r.hits.forEach((h) => assert.ok(h.n >= 1 && h.n <= kt.length, 'the badge counts chips: ' + h.n + '/' + kt.length));
});
test('the topic is found however the question is put', () => {
  const ix = C.buildIndex(TOPIC_DOCS), topic = (q) => (C.topicOf(ix, STORY + q) || {}).w || '';
  assert.equal(topic('Calculate his total debt ratio.'), 'total debt ratio');
  assert.equal(topic('What would his total debt ratio be?'), 'total debt ratio');
  assert.equal(topic('Which of the following is closest to his total debt ratio?\nA. 21%\nB. 36%'), 'total debt ratio');
  assert.equal(topic('His total debt ratio is closest to:\nA. 21%\nB. 36%'), 'total debt ratio', 'an unfinished statement in front of the choices');
  assert.equal(topic('What is his total debt to income ratio, and does it meet the guideline?'), 'total debt to income ratio', 'one word in between');
  assert.equal(topic('What is his total debt ratio? Is that acceptable?'), 'total debt ratio', 'an earlier question counts when the last one names nothing');
  assert.equal(topic('What is his back-end ratio?'), 'back-end ratio', 'a card front that brackets another name for its own title');
  assert.equal(topic('Find the real rate return on the account.'), 'real rate', 'a trailing word the material never uses with the name');
  assert.equal(topic("What is Jensen's alpha for the fund?"), "Jensen's alpha", 'an owner inside a name stays');
  assert.equal(topic("What is the stock's P/E ratio?"), 'P/E ratio');
  assert.equal(topic('What is the geometric mean?'), 'geometric mean', 'mean is a noun here');
  assert.equal(topic('What is the real rate?'), 'real rate'); assert.equal(topic('What is the inflation-adjusted rate?'), 'inflation-adjusted rate');
  assert.equal(topic('What is the time value of the option?'), 'time value', 'a title that lists two things names each of them');
  assert.deepEqual(C.topicOf(ix, STORY + 'What is the price of the bond?').t, ['bond', 'pric'], 'the price of the bond is the bond price');
  assert.equal(topic("What is the bond's duration?"), 'duration', 'one word is enough when it is a whole title and all that is asked');
});
test('no topic, no change: the question must ask for the thing a title names', () => {
  const ix = C.buildIndex(TOPIC_DOCS), none = (q) => assert.equal(C.topicOf(ix, STORY + q) || null, null, q);
  none('What is the market risk premium?');                                            // a premium, not market risk
  none('What is this total debt ratio called?'); none('Which lender should he choose if his total debt ratio is high?');
  none('How much does he pay?'); none('What is the price?'); none('His total debt ratio worries him.');
  const q = STORY + 'What is the market risk premium?';
  assert.ok(C.keyTerms(ix, q, 10).every((k) => !k.phrase), 'word by word, as before');
});
test('dropping the topic chip goes back to the other words', () => {
  const ix = C.buildIndex(TOPIC_DOCS), kt = C.keyTerms(ix, STORY + 'What is his total debt ratio?', 10, { words: true });
  assert.ok(kt.length > 3 && kt.every((k) => !k.phrase && !k.ask && !['total', 'debt', 'ratio'].includes(k.t)), kt.map((k) => k.w).join(' '));
});

test('pasted question: a word one teaching item uses and no title names loses its chip; a short unknown word gets no typo guess', () => {
  const ix2 = C.buildIndex(DOCS.concat([
    { id: 'case', title: 'Case notes', text: 'The client keeps a boat in the garage.' },
    { id: 'payer', title: 'Premium payer', text: 'The payer of the premium is often the owner. A payer may differ from the insured.' },
    { id: 'wd', title: 'When to withdraw', text: 'An owner may withdraw basis first from a non-MEC policy.' }
  ]));
  const q = 'A baseball player keeps bonds in his garage. He withdrew cash from a policy to buy them. Does convexity or loan amortization matter more to him?';
  const kt = C.keyTerms(ix2, q, 10), ws = kt.map((k) => k.w);
  assert.ok(ws.includes('convexity') && ws.includes('amortization'), ws.join());
  assert.ok(!ws.includes('garage'), 'a story word that only one item uses: ' + ws.join());
  assert.ok(!ws.includes('player'), '"player" is not a typo of "payer": ' + ws.join());
  assert.ok(ws.includes('withdrew'), 'a longer word one letter off still finds its term: ' + ws.join());
  assert.ok(ws.length <= 10 && ws.length >= 3);
});

test('a pasted question: a short card about it beats a long section that uses its words far apart (Dec 25)', () => {
  const pad = (n) => Array.from({ length: n }, (_, i) => 'filler' + String.fromCharCode(97 + i % 26) + String.fromCharCode(97 + (i / 26 | 0))).join(' ');
  const docs = [
    { id: 'long', type: 'reader', title: 'Fund rules', text: ['coupon', 'reinvest', 'lower', 'rates'].map((w) => (w + ' ').repeat(8) + pad(70)).join(' ') },
    { id: 'card', type: 'card', title: 'Bond risk', text: 'What happens when coupon payments must be put to work at lower rates? — The investor can only reinvest them for less.' },
  ].concat(DOCS);
  const ix = C.buildIndex(docs), terms = ['coupon', 'reinvest', 'lower', 'rates'].map((w) => ({ t: C.stem(w), w }));
  assert.equal(C.search(ix, { terms }, { paste: true }).hits[0].doc.id, 'card');
});

test('snippet shows a passage: cells stay apart, a label brings its text, long sentences open at the matched part (Dec 25)', () => {
  const cells = '<table><tr><th>Plan</th><th>Rule</th></tr><tr><td>COBRA</td><td>Withdrawals:</td><td>Coverage continues for 18 months</td></tr></table>';
  const a = C.snippet(cells, ['withdrawal'], 200).text;
  assert.match(a, /Withdrawals: Coverage continues for 18 months/);
  assert.match(C.snippet(cells, ['plan', 'rule'], 200).text, /Plan · Rule/);
  const two = C.snippet('Premiums are level. A deductible applies first. The coinsurance share comes next. Nothing else matters here at all today.', ['deductibl', 'coinsuranc'], 200);
  assert.match(two.text, /deductible applies first\. The coinsurance share/);
  const long = C.snippet(Array(60).fill('ordinary').join(' ') + ' then immunization matches duration to the goal ' + Array(40).fill('words').join(' '), ['immunization', 'duration'].map(C.stem), 120);
  assert.match(long.text, /immunization matches duration/); assert.ok(long.lead); assert.ok(long.text.length <= 122);
  assert.deepEqual(C.snippet('', ['x'], 100), { text: '', lead: false });
});

test('answer choices: read with letters, on one line, or as bare lines; ordinary text has none (Dec 26)', () => {
  const four = ['Duration', 'Convexity', 'QLAC', 'Risk'];
  assert.deepEqual(C.choicesOf('Which one?\nA. Duration\nB. Convexity\nC. QLAC\nD. Risk\nExplanation: see the card.'), four);
  assert.deepEqual(C.choicesOf('Which one? (a) Duration (b) Convexity (c) QLAC (d) Risk'), four);
  assert.deepEqual(C.choicesOf('The best word is:\r\n\r\nDuration\r\nConvexity\r\nQLAC\r\nRisk'), four);
  assert.deepEqual(C.choicesOf('She has a hepatitis A. infection and two bonds. What now?'), []);
  assert.deepEqual(C.choicesOf('Facts:\nAge 40\nTwo children\nOne house\nWhat should she do first?'), []);
  assert.deepEqual(C.choicesOf(''), []);
});

test('a question pasted with its choices leads with the card about one choice, not a section that lists them all (Dec 26)', () => {
  const docs = [
    { id: 'list', type: 'reader', title: 'Bias overview', text: 'Investors show many habits: herding, anchoring, framing and endowment. An investor sticks to numbers seen first.' },
    { id: 'anch', type: 'card', title: 'Anchoring', text: 'What does an investor with this habit do? \u2014 Sticks to the first price seen.' },
    { id: 'herd', type: 'card', title: 'Herding', text: 'What does a follower do? \u2014 Copies the crowd.' },
    { id: 'frame', type: 'card', title: 'Framing', text: 'Why does wording matter? \u2014 The same facts sound different.' },
  ].concat(DOCS), ix = C.buildIndex(docs);
  const q = 'An investor sticks to the first price he saw and will not sell for less. Which habit is this?\nA. Herding\nB. Anchoring\nC. Framing\nD. Endowment';
  const kt = C.keyTerms(ix, q, 10), first = (terms) => C.search(ix, { terms }, { paste: true }).hits[0].doc.id;
  assert.equal(first(kt), 'anch');
  assert.equal(first(kt.map(({ choices, ...k }) => k)), 'list', 'without the choices the long list led');
  const lift = (terms, id) => C.search(ix, { terms }, { paste: true }).hits.find((h) => h.doc.id === id);
  assert.ok(!(lift(kt.filter((k) => k.t !== 'herd'), 'herd') || {}).cov, 'dropping its chip switches a choice off');
  assert.ok(C.keyTerms(ix, q.replace(/\n[\s\S]*/, ''), 10).every((k) => !k.choices), 'no choices, nothing changes');
  assert.ok(C.keyTerms(ix, 'What does the investor in this story pay in total for all of it?\nA. $1,000\nB. $1,300\nC. $2,000', 10).every((k) => !k.choices), 'numbers name nothing');
});

test('a choice worded a little differently counts by the part the material knows (Dec 27)', () => {
  const docs = [
    { id: 'list', type: 'reader', title: 'Policy riders', text: 'Riders and options an insured may add: waiver of premium, guaranteed insurability, accidental death. A disabled insured keeps the policy.' },
    { id: 'wop', type: 'card', title: 'Waiver of premium', text: 'What happens to the bill? \u2014 A disabled insured stops paying.' },
    { id: 'gio', type: 'card', title: 'Guaranteed insurability', text: 'What may be bought later? \u2014 More cover, no exam.' },
    { id: 'snow', type: 'card', title: 'Debt payoff methods', text: 'What is the snowball? \u2014 Smallest balance first.' },
  ].concat(DOCS), ix = C.buildIndex(docs);
  const known = (opts) => (C.keyTerms(ix, 'A disabled insured stops paying and keeps the policy. Which one is this?\n' + opts.map((o, i) => 'ABCD'[i] + '. ' + o).join('\n'), 10)[0].choices || []).map((c) => c.k);
  const wop = C.tokens('waiver of premium').map((x) => x.t).join(' '), gio = C.tokens('guaranteed insurability').map((x) => x.t).join(' ');
  assert.deepEqual(known(['Waiver of premium', 'Guaranteed insurability']), [wop, gio], 'exact titles, as before');
  assert.deepEqual(known(['Waiver of premium rider', 'Guaranteed insurability rider']), [wop, gio], 'a kind word at the end does not hide the title');
  assert.deepEqual(known(['Waiver of premium for a child', 'Waiver of premium for a spouse']), [], 'a part two choices share tells them apart from nothing');
});

test('pasted: everyday adverbs take no key-term slot, but typed searches and break-even keep their words (Dec 28)', () => {
  const docs = [{ id: 'never', type: 'card', title: 'Never events', text: 'What are they? \u2014 Errors that always count, still, whether or not they already happened; break-even too.' },
    { id: 'even', type: 'card', title: 'Break-even point', text: 'When is it reached? \u2014 When the gain covers the premium, never before; even then it still depends.' }].concat(DOCS), ix = C.buildIndex(docs);
  const kt = C.keyTerms(ix, 'She has never sold and still insists, whether or not it already happened, that the premium always covers the break-even point. Which one is it?', 10).map((x) => x.t);
  ['never', 'still', 'whether', 'already', 'always'].forEach((w) => assert.ok(!kt.includes(C.stem(w)), w));
  assert.ok(kt.includes('even'), 'break-even keeps its second half');
  assert.equal(C.search(ix, 'never events').hits[0].doc.id, 'never', 'a typed search uses every word');
});
test('pasted: of two entries with the same matched words, length counts for more than in a typed search (Dec 28)', () => {
  const pad = Array.from({ length: 200 }, (_, i) => 'pad' + String.fromCharCode(97 + i % 26) + String.fromCharCode(97 + (i / 26 | 0))).join(' ');
  const docs = [{ id: 'short', type: 'reader', title: 'One', text: 'zebra quagga' }, { id: 'long', type: 'reader', title: 'Two', text: 'zebra quagga ' + pad }].concat(DOCS), ix = C.buildIndex(docs);
  const gap = (paste) => { const h = C.search(ix, { terms: [{ t: 'zebra', w: 'zebra' }, { t: 'quagga', w: 'quagga' }] }, { paste }).hits, s = (id) => h.find((x) => x.doc.id === id).score; return s('short') / s('long'); };
  assert.ok(gap(true) > gap(false) && gap(false) > 1);
});
test('pasted: a card whose short front asks about the words beats one that only mentions them; a story front gets no lift (Dec 29)', () => {
  const docs = [{ id: 'back', type: 'card', title: 'Alpha', text: 'What is it? \u2014 The zebra and the quagga.' }, { id: 'front', type: 'card', title: 'Alpha', text: 'What is the zebra quagga? \u2014 It is this one.' },
    { id: 'story', type: 'card', title: 'Alpha', text: 'The zebra quagga walked past river, mountain, valley, forest, desert, island, harbor, village, castle? \u2014 It.' }].concat(DOCS), ix = C.buildIndex(docs);
  const sc = (paste, type) => { const h = C.search(ix, { terms: [{ t: 'zebra', w: 'zebra' }, { t: 'quagga', w: 'quagga' }] }, { paste }).hits; return (id) => h.find((x) => x.doc.id === id).score; };
  const p = sc(true), t = sc(false);
  assert.ok(p('front') / p('back') > 1.3, 'the front counts in a paste');
  assert.ok(p('story') <= p('back'), 'a front that tells a story does not');
  assert.ok(Math.abs(t('front') / t('back') - 1) < 0.05, 'typed searches are unchanged');
});
test('pasted: "kind of", a story\'s length in months or years and connectors take no key-term slot; like-kind, ten-year rule and typed words stay (Dec 30)', () => {
  const docs = [{ id: 'k', type: 'card', title: 'Like-kind exchange', text: 'What kind of property? \u2014 Real property of like kind, held until another is found within six months; nothing else.' },
    { id: 't', type: 'card', title: 'Ten-year rule', text: 'Who must use it? \u2014 An heir empties the account in ten years, although someone else may not.' }].concat(DOCS), ix = C.buildIndex(docs);
  const kt = (q) => C.keyTerms(ix, q, 10).map((x) => x.t);
  const a = kt('What kind of property may the heir pick within six months or ten years, until another account is found, although nothing else and someone else is held?');
  ['kind', 'six', 'ten', 'until', 'another', 'although', 'nothing', 'someone', 'else'].forEach((w) => assert.ok(!a.includes(C.stem(w)), w));
  assert.ok(a.includes('heir') && a.includes('account'));
  assert.ok(C.tokens('a like-kind exchange', { paste: true }).some((x) => x.w === 'kind'), 'like-kind keeps its words');
  assert.ok(C.tokens('the ten-year rule and the seven-pay test', { paste: true }).filter((x) => x.w === 'ten' || x.w === 'seven').length === 2);
  assert.ok(C.tokens('within five years', { paste: true }).some((x) => x.w === 'five'), 'five stays');
  assert.ok(C.tokens('what kind of property until six months').some((x) => x.w === 'until'), 'a typed search uses every word');
});
test('pasted: "what type of risk" does not hide the section that never says so; "what current yield" is still the topic (Dec 31)', () => {
  const docs = [{ id: 'list', type: 'card', title: 'Type of risk', text: 'Name each type of risk. \u2014 Market, business, tax.' }, { id: 'list2', type: 'reader', title: 'Type of risk overview', text: 'Every type of risk on one page.' },
    { id: 'fx', type: 'reader', title: 'Foreign shares', text: 'When the euro weakened against the dollar, the investor lost money on shares in Paris: that is currency risk.' },
    { id: 'cy', type: 'card', title: 'Current yield', text: 'What is it? \u2014 The annual coupon over the price of the bond.' }].concat(DOCS), ix = C.buildIndex(docs);
  const q = 'An investor sold her shares in Paris and lost money because the euro had weakened against the dollar. What type of risk does this show?';
  const kt = C.keyTerms(ix, q, 10), ids = (t) => C.search(ix, { terms: t }, { paste: true }).hits.map((h) => h.doc.id);
  assert.ok(C.topicOf(ix, q).member && kt[0].family && !kt.some((x) => x.phrase), 'the family is a hint, not the topic');
  assert.ok(ids(kt).slice(0, 3).includes('fx') && ids(kt).includes('list'), 'both the section and the list of the family are found');
  const off = kt.filter((x) => x.t !== 'risk' && x.t !== 'type');
  assert.equal(ids(off)[0], 'fx', 'dropping the chips of the family switches the hint off');
  assert.ok(C.keyTerms(ix, 'A dealer offers a bond with an annual coupon of 5% for $940. What current yield does it offer?', 10)[0].phrase, 'a measure stays the topic');
  assert.ok(!C.topicOf(ix, 'The coupon is paid twice a year. What is the current yield?').member);
});
test('typed question: everyday words are not required and a page that holds every word does not hide the right card; keyword searches stay strict (Jan 1)', () => {
  const docs = [{ id: 'cash', type: 'reader', title: 'Ratios overview', text: 'A good reserve ratio helps. Current bills are paid first, and the reserve sits beside the liquid ratio page.' },
    { id: 'res', type: 'card', title: 'Reserve ratio', text: 'Which reserve ratio level is preferred? \u2014 Above one.' },
    { id: 'col', type: 'reader', title: 'Collar page', text: 'To remove a collar, replace the hedge and its margin; a collar risk note.' },
    { id: 'hdg', type: 'card', title: 'Collar hedge', text: 'How does a collar hedge work? \u2014 Buy a put and write a call.' }].concat(DOCS), ix = C.buildIndex(docs);
  const a = C.search(ix, 'what is a good reserve ratio');
  assert.equal(a.partial, false); assert.equal(a.hits[0].doc.id, 'res', '"good" ranks but never filters');
  const b = C.search(ix, 'how do you remove a collar hedge');
  assert.equal(b.partial, false); assert.ok(b.hits.some((h) => h.doc.id === 'hdg'), 'an entry that misses one word is listed too');
  assert.ok(!C.search(ix, 'remove collar hedge').hits.some((h) => h.doc.id === 'hdg'), 'a keyword search still needs every word');
  assert.ok(C.search(ix, 'what is a put option').groups.every((g) => !g.soft), 'option is a study word');
});
