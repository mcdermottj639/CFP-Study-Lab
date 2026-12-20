# CFP Study Lab — search lab log

Branch `lab/search` only. Nothing here is in Jack's real app until he says "ship" in a chat.
Yardstick: `tests/fixtures/search-eval.json` scored by `tests/search-eval.test.cjs` (`--score` prints it).

## Rules (Jack, Dec 11 2026: "start a nightly 9pm opus lab to fine tune")
- Fine-tune the search only: matching, key terms for pasted questions, ranking, snippets, shorthand. No new features, no layout changes, no study content changes.
- Several changes a night are allowed (Dec 17 2026 update; was one a night). Measure each one separately on the same cases, then the combination, then fresh unseen wording. Keep only what holds: every node test passes, no case that was in the top 5 falls out, and no score drops. Otherwise `git checkout` the files back and log why.
- General rules only. Never special-case a yardstick case, its id or its wording.
- Yardstick cases are ORIGINAL wording. Never copy Kaplan, textbook or Jack's pasted question text into this public repo.
- `FLOOR` in the test only goes up.

## Scorecard (pasted questions; 44 cases since Dec 19, 1,914 indexed items)
| Build | Top 1 | Top 3 | Top 5 (Best match) | MRR | Key-term checks |
|---|---|---|---|---|---|
| v2.119.0 (before) | 27 | 28 | 28 | 0.948 | 21/35 |
| v2.119.1 (lab start, Dec 11) | 25 | 27 | 29 | 0.910 | 32/35 |
| lab night 1 (Dec 11): paste title boost 0.5 | 27 | 28 | 29 | 0.955 | 32/35 |
| night 2 (Dec 12): same code, 32 cases (new baseline) | 29 | 30 | 31 | 0.932 | 41/50 |
| night 3 (Dec 13): more question filler | 29 | 31 | 32 | 0.939 | 46/50 |
| night 4 (Dec 16): same code, 35 cases (new baseline) | 30 | 34 | 35 | 0.915 | 59/65 |
| night 5 (Dec 17): old code, 38 cases (new baseline) | 32 | 36 | 37 | 0.899 | 64/76 |
| night 5 (Dec 17): number words, shorthand, "current" rule, filler | 34 | 37 | 38 | 0.935 | 66/76 |
| night 6 (Dec 18): same code, 41 cases (new baseline) | 35 | 38 | 39 | 0.897 | 71/89 |
| night 7 (Dec 19): old code, 44 cases (new baseline) | 35 | 38 | 39 | 0.846 | 74/98 |
| night 7 (Dec 19): 39 shorthand pairs from the material + optional phrase words | 38 | 41 | 43 | 0.907 | 76/98 |

Typed short searches (18 cases Dec 17, 21 since Dec 19; pass = top 3):
| Build | Top 1 | Top 3 | MRR |
|---|---|---|---|
| main v2.122.0 (before) | 15 | 18 | 0.898 |
| night 5 (Dec 17) | 17 | 18 | 0.972 |
| night 7 (Dec 19): old code, 21 cases (new baseline) | 17 | 19 | 0.861 |
| night 7 (Dec 19) | 19 | 21 | 0.944 |

## Best build so far
Code: night 7 (Dec 19) = night 5 + shorthand the material defines, on `lab/search` only; NOT in main (main = v2.122.0 = night 3 code). Pasted, 44 cases: top 1 38, top 3 41, top 5 43/44, MRR 0.907, key terms 76/98 (the 41 older cases: 36/38/40, 0.913, 71/89). Typed, 21 cases: top 1 19, top 3 21/21, MRR 0.944 (the 18 older: 17/18, 0.972).

## Backlog (highest value first)
1. `fp512-major-medical` still 5th: two long readers and an off-topic case MCQ lead. Try matching the numbers' roles (deductible + coinsurance + MOOP all present). Coverage exponent is NOT the lever (Dec 16 sweep: 2 is best).
1a. Story-heavy pastes (new Dec 18): `fp513-conversion-value` 7th (`fp512-acv-roof` 12th → 4th on Dec 19 through the ACV shorthand). Side facts (analyst, memo, roof, contractor) take most of the ten key-term slots. Best lead so far: co-occurrence re-weighting (a key term counts for more when it shares documents with the other key terms; pool 20, mix 0.4-0.6): 41 cases top 1 35 → 36, top 5 39 → 40, key terms 71 → 77, no case worse inside the top 5. NOT kept: on 9 fresh questions it was 1 better, 4 worse (a right annuity-tax question fell out of the top 5). Before retrying, write explicit targets for 10+ fresh questions and score them; try counting co-occurrence in cards/questions only for the pick while leaving the search weights alone. Patch is not in the repo; rebuild from this description.
2. Story words still take key-term slots: kitchen, surgeon, hand, school, whether, next, rank, fail, implement, eight, time. Dec 18: most story words sit in 1-6 documents and concept words in 8+, but a steeper low-use penalty (floor 0.55 → 0.15) was also a wash on fresh questions; the question sentence is NOT the lever (boosting its words 1.3-3x in the pick or in ranking lowered top 1/top 3). A steeper teaching-share weight is NOT the lever (Dec 17: 0.2/0.8 and 0/1 push major-medical 5th → 9th; 0.4/0.6 and share² change nothing). Next idea: drop a term when most of its teaching uses are in long readers only (never a card/cheat/formula title).
3. Typed "7 pay" (no hyphen) still misses the 7-pay test (13th): a bare digit is dropped. Try keeping a 1-2 digit number when the next word forms a known digit-word pair in the index.
4. Stemming: "-ibility/-ability → -ible/-able" moved no yardstick rank but widened "portability" 3 → 8 results (finds "portable"); needs typed cases that depend on it before it can be kept. "-ity" lost a key-term check; "-tion" no effect; "-ly" (Dec 16) hurt. Leave those three alone.
5. `fp511-loyalty` 2nd and `fp511-reg-z` 2nd: a reader on a neighbouring rule leads. An `mcq` lift in concept pastes is NOT the lever (Dec 17: 1.1-1.4 moved nothing; reader weight 1.0/1.05 moved nothing).
6. Call risk (`fp513-call-risk`) 3rd. An alias redeem → call is NOT the lever (Dec 17: 3rd → 9th, "call" also means options). Try a two-word rule: "redeem" next to "issuer/bond".
7. `t-fp511-anchoring` (typed "anchoring bias") 2nd: a question titled with another bias leads because the title holds "bias". Try: title boost only for the rarest matched word.
8. Snippets: check that the sentence shown for a result is the one that contains the matched concept words (no yardstick yet).
9. Left out of FILLER on purpose (CFP meanings): act, five, kind, certain, fallen, paid (Dec 17: "paid" as filler dropped current-yield 2nd → 8th), start, put, series. The KEEPNEXT rule added Dec 17 (filler kept in front of its partner word) could later carry these the other way round.
10. Grow the yardstick by up to 3 original pasted cases a night (44 now) and typed cases as gaps are found (21 now), spread across FP511/FP512/FP513.
11. Everyday-word phrases with no shorthand in the material still lose every word in a paste ("conversion value", "replacement cost", "present value", "disability income", "whole life"). pv / fv / di / vl as shorthand are NOT the lever (Dec 19: own-occ and annuity-due 1st → 2nd). Try: keep a too-common word as a key term when the paste repeats it next to the same neighbour and the index has that pair in a card or formula title.
12. Typed shorthand phrases: the saved-search term list now also holds the phrase's words ("holding period return" + holding, period, return). Check in a real browser that highlights and the saved list read well; trim to the typed phrase if not.
13. `t-fp513-hpr` 3rd: two practice questions titled the same lead the definition card. Same family as backlog 7.

## Waiting on Jack (optional)
- In the app: 🔍 → 📝 Saved → Copy all for Claude, pasted into a Claude chat. That chat turns the weak topics into new ORIGINAL yardstick cases (never the pasted wording).

## Nightly log (newest first)
### Dec 19 2026 — night 7: shorthand the material defines + optional phrase words for typed searches (kept)
- Run 8:40-8:48 PM ET (scheduled). Reviewed main `45ed791` (v2.122.0, unchanged since night 5), lab base `57d7658`, merge: already up to date. Open: draft PR #23 into `lab/search` (unchanged since Dec 18; left untouched). No `add_repo` tool again; the attached clone was used. Tests before: 94/94; pasted 41: 35/38/39, MRR 0.897, key terms 71/89; typed 18: 17/18, 0.972.
- Goal: phrases made of everyday words. In a paste, "holding period return" or "actual cash value" lost every word to the too-common filter, so the story words filled the ten slots. Typed, "actual cash value" missed items that only say "ACV".
- Method fixed first, as night 6 asked: 28 fresh questions with written targets (12 pasted, 16 typed) scored before any change, then 20 more unseen (8 pasted, 12 typed) written after it. Not committed, except the six added to the yardstick.
- Each measured alone on the same cases:
  - A. 39 shorthand pairs the material itself defines in brackets and uses both ways (ACV, PAP, BOP, EIA, EIUL, BOE, NAR, NFIP, CPP, PLUP, UM, UIM, LTD, STD, ADL, HLV, GLWB, GMIB, GMAB, GMWB, RILA, GDP, FMV, FCRA, ECOA, FCBA, APR, AOTC, EAR, HPR, OID, NOI, IPS, TAA, ROE, EPS, DCA, DRIP): 41 cases 35/38/39 → 36/38/40, MRR 0.897 → 0.913 (acv-roof 12th → 4th, reg-z 2nd → 1st), nothing worse. Fresh pasted: top 1 5 → 6, top 3 7 → 11, top 5 9 → 12 of 12. Fresh typed: top 3 14 → 15 of 16, but top 1 12 → 11 (a typed phrase became one token and lost the "spelled out in the title" signal).
  - B. pv, fv, di, vl, sec, fha as shorthand: own-occ and annuity-due 1st → 2nd. Rejected, not in the code.
  - C. A typed phrase that is shorthand keeps its words as optional terms (rank only, never filter; same idea as the optional number words). Alone: no rank moves anywhere. With A: fresh typed top 1 12 → 13, top 3 14 → 16 of 16, MRR 0.818 → 0.885. Kept as a pair with A.
- A + C on the 20 unseen questions: pasted top 1 5 → 7, top 5 6 → 7 of 8, MRR 0.713 → 0.891; typed top 1 9 → 10, top 3 11 → 12 of 12; no case worse. One fresh paste moved 1st → 2nd (APR vs EAR: the reader section on the same topic now leads the practice question).
- Yardstick: +3 original pasted cases (`fp513-hpr` calc 7th → 1st, `fp513-ips-minimum` 6th → 2nd, `fp511-gdp-recession` 7th → 1st) and +3 typed (`t-fp512-acv` 4th → 1st, `t-fp513-noi` none → 1st, `t-fp513-hpr` 3rd → 3rd). Same 44 pasted cases, old → new code: top 1 35 → 38, top 3 38 → 41, top 5 39 → 43/44, MRR 0.846 → 0.907, key terms 74 → 76 of 98. Typed 21: top 1 17 → 19, top 3 19 → 21, MRR 0.861 → 0.944. The older 41 + 18 cases hold or improve (typed 18 unchanged). FLOOR and TFLOOR set to the new values (typed MRR follows the larger set).
- Tests after: 96/96 (`NODE_PATH=/tmp/jsd/node_modules node --test tests/*.test.cjs`, exit 0; 2 new unit tests). Browser check not run (only cfp-search-core.js changed). INCOMPLETE: no real-browser look at highlights / the saved term list for typed shorthand phrases (backlog 12); snippets unmeasured.
- Nights in a row without a kept code change: 0. Next owner: the lab (backlog 11, then 1a). Waiting on Jack: "ship the search lab" for nights 5 and 7.
### Dec 18 2026 — night 6: story-heavy questions measured; three key-term ideas tried, none kept (no code change)
- Run 8:40-8:47 PM ET (scheduled). Reviewed main `45ed791` (v2.122.0, unchanged since night 5), lab base `03c65db`, merge: already up to date. Open: draft PR #23 into `lab/search` (a todo test for a convertible-bond conversion-value miss, opened today); the lab does not merge PRs and left it untouched. Tests before: 94/94; pasted 38: 34/37/38, MRR 0.935, key terms 66/76; typed 18: 17/18, 0.972.
- Goal: the PR #23 kind of miss. A calculation question padded with side facts ranks its worked question 7th-10th because 6-8 of the ten key terms are side facts.
- Each measured alone on the same cases, then on 12 fresh questions (not all committed):
  - Co-occurrence re-weighting of the key-term pick (pool 20, mix 0.5; stable for mix 0.4-0.6, pool 20-26, two overlap measures): 38 cases top 1 34 → 35 (reg-z 2nd → 1st), key terms 66 → 68, nothing worse; 41 cases 35/38/39 → 36/38/40, MRR 0.897 → 0.911, key terms 71 → 77. Fresh questions outside the yardstick: 1 better, 4 worse. Not kept (helps the listed cases, not new wording).
  - Steeper penalty for words few teaching items use (floor 0.55 → 0.15): 38 cases unchanged ranks, key terms +1; 41 cases top 5 39 → 40, key terms 71 → 78; fresh questions again mixed (3 better, 4 worse). Not kept.
  - Question-sentence words weighted 1.3-3x (in the pick, or in ranking only): top 1/top 3 fell (annuity-due 1st → 2nd-15th, major-medical 5th → 10th). Rejected.
  - Both together: own-occ 1st → 2nd. Rejected.
- Yardstick: +3 original story-heavy cases: `fp513-conversion-value` (calc, 7th), `fp512-acv-roof` (concept, 12th), `fp511-referral-fee` (concept, 1st). 41 cases, same code: top1 35, top3 38, top5 39/41, MRR 0.897, key terms 71/89. The 38 older cases score exactly as before; drops come only from the new cases. FLOOR re-based (counts +1/+1/+1, key terms +5; MRR follows the new set). Typed unchanged.
- Tests after: 94/94 (`NODE_PATH=/tmp/jsd/node_modules node --test tests/*.test.cjs`, exit 0). Browser check not run (no change to cfp-search.js / reader-search.js). INCOMPLETE: fresh-question check was read by eye, without written targets; snippets unmeasured.
- Setup note: this run had no `add_repo` tool; the repo was already attached and cloned, so the run went ahead.
- Nights in a row without a kept code change: 1. Next owner: the lab (backlog 1a). PR #23: its owner decides; the same miss is now tracked by `fp513-conversion-value`. Waiting on Jack: "ship the search lab" for night 5.
### Dec 17 2026 — night 5: typed searches measured for the first time; five connected fixes (kept)
- Run 8:40-8:50 PM ET (scheduled). Reviewed main `45ed791` (v2.122.0; last verified `7e8c329`): no search file changed on main, merge clean, no open PRs, no other run in flight. Lab base `17f2bc1`. Tests before: 91/91; pasted 35: top1 30, top3 34, top5 35, MRR 0.915, key terms 59/65.
- Found by typing 40 short searches: "seven pay test" returned no full match (material writes "7-pay"), "reg z" lost the "z" and led with an annuity reader, "out of pocket max" found 1 result, "own occupation" lost "own" (stop word); pasted "current yield" lost "current" (filler).
- Each measured alone on the 35 pasted + 18 typed cases (typed before: top1 14*, top3 17*; *one case pattern was wrong, corrected before: 15/18):
  - filler + rather, compare/compares/compared/comparing: annuity-due 2nd → 1st, key terms +1. Kept.
  - "current" kept in front of yield/ratio/asset/liability: key terms +1; with the filler change current-yield 2nd → 1st. Kept.
  - digit-word → number word ("7-pay" = "seven pay", "5-year" = "five year"): typed seven-pay 3rd → 1st. Alone it made "10-year treasury" partial and "3-year lookback" 6 → 1 results, so number words are now optional in typed searches (they sharpen the order, never filter). Kept as a pair.
  - shorthand: own/any occupation, Reg Z = Regulation Z, Truth in Lending = TILA, "out of pocket max" = MOOP: typed reg-z 3rd → 1st, "out of pocket max" 1 → 9 results. Kept. (A plain max → maximum alias was not used: a client named Max would become the key term "maximum".)
  - Rejected, no code kept: mcq lift 1.1-1.4 and reader weight 1.0/1.05 in concept pastes (no rank moved); "paid", "start", "put", "series" as filler (worse or nothing); steeper teaching-share (major-medical 5th → 9th); redeem → call alias (call-risk 3rd → 9th); stems -ity, -tion, -ibility (no gain).
- Combination on unseen wording (8 pasted + 8 typed, written after the changes, not all committed): top1 12 → 14, top 5 13 → 15 of 16, MRR 0.800 → 0.911; nothing got worse. Still failing: typed "7 pay" (backlog 3).
- Yardstick: +3 original pasted cases (`fp511-reg-z` 8th → 2nd, `fp511-current-ratio` 1st, `fp513-yield-order` 1st) and a new typed case type (18 cases, own floors `TFLOOR`). Same 38 pasted cases, old → new code: top1 32 → 34, top3 36 → 37, top5 37 → 38/38, MRR 0.899 → 0.935, key terms 64 → 66 of 76. Typed: top1 15 → 17, top3 18 → 18, MRR 0.898 → 0.972. FLOOR and TFLOOR set to the new values.
- Tests after: 94/94 (`NODE_PATH=/tmp/jsd/node_modules node --test tests/*.test.cjs`, exit 0; 3 new unit tests). Browser check not run (only cfp-search-core.js changed). INCOMPLETE: no real-browser check of chips/highlight for "7-pay" (highlight marks "pay", not the digit); snippets unmeasured.
- Rule aligned: "one change a night" → several, each measured separately (rules above). CLAUDE.md still says one change a night; it is outside the lab's files, fix on the next ship.
- Next owner: the lab (backlog 2 or 3). Waiting on Jack: say "ship the search lab" to put night 5 in the real app.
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
