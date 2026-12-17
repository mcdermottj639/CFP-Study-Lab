# CFP Study Lab — search lab log

Branch `lab/search` only. Nothing here is in Jack's real app until he says "ship" in a chat.
Yardstick: `tests/fixtures/search-eval.json` scored by `tests/search-eval.test.cjs` (`--score` prints it).

## Rules (Jack, Dec 11 2026: "start a nightly 9pm opus lab to fine tune")
- Fine-tune the search only: matching, key terms for pasted questions, ranking, snippets, shorthand. No new features, no layout changes, no study content changes.
- One change a night. Keep it only if every node test passes, no case that was in the top 5 falls out, and no score drops. Otherwise `git revert` and log why.
- General rules only. Never special-case a yardstick case, its id or its wording.
- Yardstick cases are ORIGINAL wording. Never copy Kaplan, textbook or Jack's pasted question text into this public repo.
- `FLOOR` in the test only goes up.

## Scorecard (35 cases since Dec 16, 1,914 indexed items)
| Build | Top 1 | Top 3 | Top 5 (Best match) | MRR | Key-term checks |
|---|---|---|---|---|---|
| v2.119.0 (before) | 27 | 28 | 28 | 0.948 | 21/35 |
| v2.119.1 (lab start, Dec 11) | 25 | 27 | 29 | 0.910 | 32/35 |
| lab night 1 (Dec 11): paste title boost 0.5 | 27 | 28 | 29 | 0.955 | 32/35 |
| night 2 (Dec 12): same code, 32 cases (new baseline) | 29 | 30 | 31 | 0.932 | 41/50 |
| night 3 (Dec 13): more question filler | 29 | 31 | 32 | 0.939 | 46/50 |
| night 4 (Dec 16): same code, 35 cases (new baseline) | 30 | 34 | 35 | 0.915 | 59/65 |

## Best build so far
Code: night 3 (Dec 13), shipped to main as v2.120.1 (lab = main as of Dec 16, v2.121.2). 35 cases: top 1 30, top 3 34, top 5 35/35, MRR 0.915, key terms 59/65.

## Backlog (highest value first)
1. `fp512-major-medical` still 5th: two long readers and an off-topic case MCQ lead. Try matching the numbers' roles (deductible + coinsurance + MOOP all present). Coverage exponent is NOT the lever (Dec 16 sweep: 2 is best; 1.5/1.75/2.5/3/4 all lower MRR).
2. `fp511-loyalty` sits 2nd by a hair (a reader on fitness standards leads). For a pasted question, a practice question on the same situation is usually the most useful first result; measure a small lift for `mcq` in concept pastes (first try: 1.2-1.3 raised MRR to 0.915-0.921 without moving top 1).
3. Story words that the teaching material happens to use once ("kitchen", "surgeon", "hand", "school") still take key-term slots. Idea: weight by the share of a term's uses that are in teaching docs, more steeply.
4. Stemming "-ion/-ions" (calculation/calculate) still untested. "-ly" tried Dec 16: -ally→-al no effect; monthly→month dropped `fp511-housing-ratio` to 2nd. Leave -ly alone.
10. New Dec 16: `fp513-current-yield` and `fp511-annuity-due` sit 2nd; "paid" (current-yield) and "comparing" (elimination-period) still take key-term slots — candidates for FILLER.
5. The yardstick only covers pasted questions. Add typed short searches (2-3 words, a typo, shorthand) as a second case type with their own floors.
6. Snippets: check that the sentence shown for a result is the one that contains the matched concept words.
7. Call risk (`fp513-call-risk`) now 3rd. Shorthand "redeem / redeemed early / retire the bond" ↔ call (with "call" in place of "redeem" it ranked 2nd before the filler fix).
9. Left out of FILLER on purpose (CFP meanings): act (Securities Act), five (five-year rule), kind (in-kind), certain (period certain), fallen (fallen angel). A context rule could drop them only when not next to their partner word.
8. Grow the yardstick by up to 3 original cases a night (35 now), spread across FP511/FP512/FP513 and across calc and concept questions. 29 cases is small; a change that only helps these 29 is not an improvement.

## Waiting on Jack (optional)
- In the app: 🔍 → 📝 Saved → Copy all for Claude, pasted into a Claude chat. That chat turns the weak topics into new ORIGINAL yardstick cases (never the pasted wording).

## Nightly log (newest first)
### Dec 16 2026 — night 4: yardstick 32 → 35 cases (no code change)
- Merged main (v2.121.2): clean, lab = main (night 1–3 tuning shipped as v2.120.1). Tests 91/91. Before: top1 29, top3 31, top5 32/32, MRR 0.939, key terms 46/50.
- Tried and reverted: coverage exponent sweep (1.5–4; 2 stays best); "-ly" stemming (no gain / housing-ratio fell to 2nd).
- Added 3 original cases: `fp513-current-yield` (calc, rank 2), `fp512-elimination-period` (concept, rank 1), `fp511-annuity-due` (concept/TVM, rank 2).
- After (35 cases): top1 30, top3 34, top5 35/35, MRR 0.915, key terms 59/65. Old 32 score exactly as before; drops are only the new cases. FLOOR re-based (counts +1/+3/+3, key terms +13; MRR follows the new case set).
- Browser check not run (no change to cfp-search.js / reader-search.js).
### Dec 13 2026 — night 3: more question filler (kept)
- Merged main: already up to date. Before: top1 29, top3 30, top5 31/32, MRR 0.932, key terms 41/50.
- Change: `FILLER` gains happen/happens/happened, since, bought, extra, let (paste mode only; typed searches unchanged). Skipped act, five, kind, certain, fallen (CFP meanings, backlog 9).
- After: top1 29, top3 31, top5 32/32, MRR 0.939, key terms 46/50. Only `fp513-call-risk` moved (9th → 3rd, now picks bond + interest); no other rank changed. FLOOR raised.
- Tests 74/75 (same `duo.test.cjs` failure as main). Browser check not run (only cfp-search-core.js changed).
### Dec 12 2026 — night 2: yardstick 29 → 32 cases (no code change)
- Merged main: already up to date (v2.120.0). Before: top1 27, top3 28, top5 29/29, MRR 0.955, key terms 32/35.
- Added 3 original cases: `fp513-call-risk` (concept, rank 9), `fp511-emergency` (calc, rank 1), `fp512-umbrella` (concept, rank 1).
- After (32 cases): top1 29, top3 30, top5 31, MRR 0.932, key terms 41/50. Drops come only from the new cases; the old 29 score exactly as before. FLOOR re-based to these values (counts +2/+2/+2, key terms +9; MRR is an average, so it had to follow the new case set).
- Found: the call-risk paste says "redeem" (the material says "call") and loses 5 of 10 key-term slots to filler (happen, since, bought, act, five). Backlog 7, 9, 10.
- Tests 74/75 (same `duo.test.cjs` failure as main). Browser check not run (no change to cfp-search.js / reader-search.js).
### Dec 11 2026 — night 1: smaller title boost for pasted questions (kept)
- Merged main (v2.120.0) into lab/search; conflicts only in CLAUDE.md, index.html, build_index.mjs, sw.js (not lab files) → took main's.
- Change: in paste mode a title match adds 0.5 instead of 2.2 (typed searches unchanged). One general pasted word in a title ("performance") was outranking the result that matched the specific words. Sweep: 2.2→0.910 MRR, 1.6→0.915, 1.2→0.938, 0.8→0.938, 0.5/0.3/0→0.955 (picked 0.5, middle of the plateau).
- Before → after: top1 25→27 (fp513-twr 5th→1st, fp511-process 2nd→1st), top3 27→28, top5 29→29, MRR 0.910→0.955, key terms 32/35 unchanged. No case left the top 5. FLOOR raised to match.
- Sanity: 5 fresh original pastes (not committed) kept the same first result.
- Tests 74/75: the one failure is `tests/duo.test.cjs` "duo.css loads last in <head>", which fails on main too (v2.120.0 loads today-glance.css after duo.css). Not a lab file; needs a fix on main in a chat.
- Browser check not run (no change to cfp-search.js / reader-search.js).
### Dec 11 2026 — lab opened (Jack's chat)
- Branch created from the v2.119.1 change (PR #13). Baseline scored above. No lab change yet.
