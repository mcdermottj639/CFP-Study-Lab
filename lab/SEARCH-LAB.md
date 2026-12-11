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

## Best build so far
v2.119.1 (branch start).

## Backlog (highest value first)
1. `fp513-twr` ranks 2nd-6th: the question has only general words (evaluate, deposits, withdrawals, manager). Long reader sections match many general words; look at length normalization or at weighting adjacent word pairs ("deposits and withdrawals") for pasted questions.
2. `fp511-loss-aversion`, `fp511-loyalty`, `fp511-process` sit 2nd by a hair. For a pasted question, a practice question on the same situation is usually the most useful first result; measure a small lift for `mcq` in concept pastes (first try: 1.2-1.3 raised MRR to 0.915-0.921 without moving top 1).
3. Story words that the teaching material happens to use once ("kitchen", "surgeon", "hand", "school") still take key-term slots. Idea: weight by the share of a term's uses that are in teaching docs, more steeply.
4. Stemming: "-ly" (annually/annual, monthly/month) and "-ion/-ions" (calculation/calculate) do not meet. Measure before changing; a stem change touches every search.
5. The yardstick only covers pasted questions. Add typed short searches (2-3 words, a typo, shorthand) as a second case type with their own floors.
6. Snippets: check that the sentence shown for a result is the one that contains the matched concept words.
7. Grow the yardstick by up to 3 original cases a night, spread across FP511/FP512/FP513 and across calc and concept questions. 29 cases is small; a change that only helps these 29 is not an improvement.

## Waiting on Jack (optional)
- In the app: 🔍 → 📝 Saved → Copy all for Claude, pasted into a Claude chat. That chat turns the weak topics into new ORIGINAL yardstick cases (never the pasted wording).

## Nightly log (newest first)
### Dec 11 2026 — lab opened (Jack's chat)
- Branch created from the v2.119.1 change (PR #13). Baseline scored above. No lab change yet.
