# CFP Study Lab — search lab log

Branch `lab/search` only. Nothing here is in Jack's real app until he says "ship" in a chat.
Yardstick: `tests/fixtures/search-eval.json` scored by `tests/search-eval.test.cjs` (`--score` prints it).

## Rules (Jack, Dec 11 2026: "start a nightly 9pm opus lab to fine tune")
- Fine-tune the search only: matching, key terms for pasted questions, ranking, snippets, shorthand. No new features, no layout changes, no study content changes.
- One change a night. Keep it only if every node test passes, no case that was in the top 5 falls out, and no score drops. Otherwise `git revert` and log why.
- General rules only. Never special-case a yardstick case, its id or its wording.
- Yardstick cases are ORIGINAL wording. Never copy Kaplan, textbook or Jack's pasted question text into this public repo.
- `FLOOR` in the test only goes up.

## Scorecard (29 cases, 1,914 indexed items)
| Build | Top 1 | Top 3 | Top 5 (Best match) | MRR | Key-term checks |
|---|---|---|---|---|---|
| v2.119.0 (before) | 27 | 28 | 28 | 0.948 | 21/35 |
| v2.119.1 (lab start, Dec 11) | 25 | 27 | 29 | 0.910 | 32/35 |
| lab night 1 (Dec 11): paste title boost 0.5 | 27 | 28 | 29 | 0.955 | 32/35 |

## Best build so far
Lab night 1 (Dec 11): v2.120.0 + paste-mode title boost 0.5. Top 1 27, top 3 28, top 5 29/29, MRR 0.955, key terms 32/35.

## Backlog (highest value first)
1. `fp512-major-medical` still 5th: two long readers and an off-topic case MCQ lead. For calc pastes, try matching the numbers' roles (deductible + coinsurance + MOOP all present) or a stronger coverage exponent.
2. `fp511-loyalty` sits 2nd by a hair (a reader on fitness standards leads). For a pasted question, a practice question on the same situation is usually the most useful first result; measure a small lift for `mcq` in concept pastes (first try: 1.2-1.3 raised MRR to 0.915-0.921 without moving top 1).
3. Story words that the teaching material happens to use once ("kitchen", "surgeon", "hand", "school") still take key-term slots. Idea: weight by the share of a term's uses that are in teaching docs, more steeply.
4. Stemming: "-ly" (annually/annual, monthly/month) and "-ion/-ions" (calculation/calculate) do not meet. Measure before changing; a stem change touches every search.
5. The yardstick only covers pasted questions. Add typed short searches (2-3 words, a typo, shorthand) as a second case type with their own floors.
6. Snippets: check that the sentence shown for a result is the one that contains the matched concept words.
7. Call risk: a fresh original paste about bonds repaid early when rates fall found no call-risk result in the top 3 (annuity reader led). Add it as a case and see why.
8. Grow the yardstick by up to 3 original cases a night, spread across FP511/FP512/FP513 and across calc and concept questions. 29 cases is small; a change that only helps these 29 is not an improvement.

## Waiting on Jack (optional)
- In the app: 🔍 → 📝 Saved → Copy all for Claude, pasted into a Claude chat. That chat turns the weak topics into new ORIGINAL yardstick cases (never the pasted wording).

## Nightly log (newest first)
### Dec 11 2026 — night 1: smaller title boost for pasted questions (kept)
- Merged main (v2.120.0) into lab/search; conflicts only in CLAUDE.md, index.html, build_index.mjs, sw.js (not lab files) → took main's.
- Change: in paste mode a title match adds 0.5 instead of 2.2 (typed searches unchanged). One general pasted word in a title ("performance") was outranking the result that matched the specific words. Sweep: 2.2→0.910 MRR, 1.6→0.915, 1.2→0.938, 0.8→0.938, 0.5/0.3/0→0.955 (picked 0.5, middle of the plateau).
- Before → after: top1 25→27 (fp513-twr 5th→1st, fp511-process 2nd→1st), top3 27→28, top5 29→29, MRR 0.910→0.955, key terms 32/35 unchanged. No case left the top 5. FLOOR raised to match.
- Sanity: 5 fresh original pastes (not committed) kept the same first result.
- Tests 74/75: the one failure is `tests/duo.test.cjs` "duo.css loads last in <head>", which fails on main too (v2.120.0 loads today-glance.css after duo.css). Not a lab file; needs a fix on main in a chat.
- Browser check not run (no change to cfp-search.js / reader-search.js).
### Dec 11 2026 — lab opened (Jack's chat)
- Branch created from the v2.119.1 change (PR #13). Baseline scored above. No lab change yet.
