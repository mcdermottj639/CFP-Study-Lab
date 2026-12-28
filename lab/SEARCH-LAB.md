# CFP Study Lab — search lab log

Branch `lab/search` only. Nothing here is in Jack's real app until he says "ship" in a chat.
Yardstick: `tests/fixtures/search-eval.json` scored by `tests/search-eval.test.cjs` (`--score` prints it).

## Rules (Jack, Dec 11 2026: "start a nightly 9pm opus lab to fine tune")
- Fine-tune the search only: matching, key terms for pasted questions, ranking, snippets, shorthand. No new features, no layout changes, no study content changes.
- Several changes a night are allowed (Dec 17 2026 update; was one a night). Measure each one separately on the same cases, then the combination, then fresh unseen wording. Keep only what holds: every node test passes, no case that was in the top 5 falls out, and no score drops. Otherwise `git checkout` the files back and log why.
- General rules only. Never special-case a yardstick case, its id or its wording.
- Yardstick cases are ORIGINAL wording. Never copy Kaplan, textbook or Jack's pasted question text into this public repo.
- `FLOOR` in the test only goes up.

## Scorecard (pasted questions; 62 cases since Dec 27, 1,914 indexed items)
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
| night 8 (Dec 20): 47 cases (new baseline; old and new code score the same on pasted) | 39 | 42 | 45 | 0.877 | 83/107 |
| Dec 23 extra round: old code, 50 cases (new baseline) | 39 | 42 | 46 | 0.830 | 90/117 |
| Dec 23 extra round: the measure the question asks for | 40 | 44 | 47 | 0.851 | 92/117 |
| Dec 23 evening: the topic a question names is the search | 42 | 47 | 49 | 0.897 | 105/117 |
| night 9 (Dec 24): old code, 53 cases (new baseline) | 43 | 48 | 51 | 0.872 | 111/129 |
| night 9 (Dec 24): single-use story words lose their chip; no typo guess for short words in a paste | 43 | 48 | 52 | 0.874 | 121/129 |
| night 10 (Dec 25): old code, 56 cases (new baseline) | 44 | 49 | 54 | 0.852 | 133/141 |
| night 10 (Dec 25): a long section counts by its best 60-word passage | 46 | 52 | 55 | 0.879 | 133/141 |
| night 11 (Dec 26): 59 cases (new baseline; old and new code score the same here) | 49 | 55 | 58 | 0.885 | 142/150 |
| night 12 (Dec 27): old code, 62 cases (new baseline) | 49 | 56 | 59 | 0.850 | 145/156 |
| night 12 (Dec 27): a choice worded unlike its title counts by the part the material knows | 51 | 57 | 60 | 0.876 | 145/156 |

Story questions that name their measure (new Dec 23; pass = right topic first / no story word among the key terms):
| Build | Tuned on (10) | Fresh, first ten, scored once | Fresh, second ten, scored once |
|---|---|---|---|
| v2.123.0 | 8 / 0 | 8 / 0 | 7 / 0 |
| Dec 23 evening | 10 / 10 | 8 / 6 | 10 / 5 |
| after the general fixes those two runs led to (no longer fresh) | 10 / 10 | 10 / 9 | 10 / 10 |

Questions pasted WITH their answer choices (new Dec 26; the app's own 46 questions whose right choice is a title; pass = place of a card, reader, formula or cheat sheet with that title):
| Build | Top 1 | Top 3 | Top 5 |
|---|---|---|---|
| night 10 (Dec 25) | 4 | 22 | 25 |
| night 11 (Dec 26): a result about one of the choices is lifted | 11 | 34 | 38 |
| night 12 (Dec 27): choices worded a little differently count too | 13 | 35 | 39 |

Typed short searches (18 cases Dec 17, 21 Dec 19, 24 since Dec 20; pass = top 3):
| Build | Top 1 | Top 3 | MRR |
|---|---|---|---|
| main v2.122.0 (before) | 15 | 18 | 0.898 |
| night 5 (Dec 17) | 17 | 18 | 0.972 |
| night 7 (Dec 19): old code, 21 cases (new baseline) | 17 | 19 | 0.861 |
| night 7 (Dec 19) | 19 | 21 | 0.944 |
| night 8 (Dec 20): old code, 24 cases (new baseline) | 19 | 24 | 0.889 |
| night 8 (Dec 20): title boost follows the word's rarity | 20 | 24 | 0.910 |
| Dec 23 extra round: a typed digit is an optional number word | 21 | 24 | 0.931 |

## Best build so far
Code: night 12 (Dec 27) = v2.126.0 (main, which holds night 10) + the lift for a result about one of the pasted choices (night 11) + choices worded a little differently from their title (night 12), on `lab/search` only. Pasted, 62 cases: top 1 51, top 3 57, top 5 60, MRR 0.876, key terms 145/156 (the 59 older cases unchanged: 49/55/58, 0.885, 142/150). With choices, 46: 13/35/39. Typed, 24 cases: top 1 21, top 3 24/24, MRR 0.931. Story questions that name their measure: 10/10 and 20/20 right first. Snippets under the first five results: 74% of the matched terms on screen, none stops at a bare label.

## Backlog (highest value first)
1. `fp512-major-medical` still 5th: two long readers and an off-topic case MCQ lead. Try matching the numbers' roles (deductible + coinsurance + MOOP all present). Coverage exponent is NOT the lever (Dec 16 sweep: 2 is best).
1a. Story-heavy pastes. Dec 23: solved for questions that NAME a measure the material names ("what is the conversion value"): `fp513-conversion-value` 7th → 3rd, `fp511-debt-ratio` 50th → 14th, 20 fresh questions 7 → 14 in first place. Side facts still fill 7-8 of the ten slots. Next step: when a measure is found, count the other terms for less (or keep fewer of them); measure on `fp511-debt-ratio` and `fp511-future-value` (12th, was 91st) plus fresh questions. Earlier lead, not kept: co-occurrence re-weighting (Dec 18: better on the yardstick, 1 better and 4 worse on fresh questions).
1b. The biggest gap left (new Dec 23; confirmed Dec 24: 9 of 28 fresh descriptive questions sit outside the top 5, e.g. rule of 72 20th, emergency fund 28th, adverse selection 35th, prior-coverage credit 96th): questions that ask FOR a name ("what is this called?", "which measure ...", "which rule ..."). Fresh examples: which return measure removes cash flows 25th, stagflation 53rd, `fp512-insurable-interest` 24th. The answer word is not in the paste, so the clue is the description. NOT the lever (Dec 24 extra round, 18 fresh name-asking questions at 8/10/11, MRR 0.551): a lift for results whose matched words sit close together (window 12-40 words, strength 0.5-2: fresh +0 to +1 in the top 3, yardstick loses a first place at every setting); weighting a word by how often items repeat it (fresh top 5 11 -> 12-13, yardstick first places 43 -> 38-41); a card and cheat-sheet lift when the question asks for a name (x1.3-2: one fresh case 5th -> 1st, the rest slip, stagflation and morale hazard 4th -> 5th or out). What is left is wording: the question paraphrases the definition, so shared words are few and everyday. Using the noun after "which" is NOT the lever (Dec 23: `fp513-twr` 1st → 3rd, `fp511-annuity-due` 1st → 4th). Try matching the asking sentence alone against card backs (definitions). Dec 25: passage scoring helps here (15 unseen questions: top 5 8 -> 11, top 3 4 -> 8), but paraphrase still misses (rule of 72 50th, free look 77th, money illusion 91st). NOT the lever (Dec 25): letting the top 20-100 results vote for the names they mention (yardstick top 3 or top 5 drops at every setting, also on top of passage scoring); a word profile for each name built from the words around it across the material (same).
2. Story words still take key-term slots: hand, school, whether, next, rank, fail, implement, eight, time, dentist, grocery, chain, college (two or more teaching items use them). Dec 24: the single-use ones (kitchen, surgeon, garage, cousin) now lose their chip. NOT the lever (Dec 24): dropping them BEFORE the pick so other words fill the slots (1 or 2 or 3 teaching items: 1-2 yardstick cases leave the top 5); a 'keeps company' gate (a term must sit within 12-30 words of another question term in 2-5 teaching items: 1-2 cases leave the top 5, first places 42 -> 38-41); raising the single-use line to 2 or 3 items (`fp511-loss-aversion` 1st -> 2nd, `fp512-ltc-trigger` 1st -> 3rd). Dec 18: most story words sit in 1-6 documents and concept words in 8+, but a steeper low-use penalty (floor 0.55 → 0.15) was also a wash on fresh questions; the question sentence is NOT the lever (boosting its words 1.3-3x in the pick or in ranking lowered top 1/top 3). A steeper teaching-share weight is NOT the lever (Dec 17: 0.2/0.8 and 0/1 push major-medical 5th → 9th; 0.4/0.6 and share² change nothing). Title use is NOT the lever (Dec 20): a lift for terms any title uses (x1.15-2, min 1-3 titles) dropped 2 cases out of the top 5; a lift for word pairs that sit together in a title (x1.3-3, with or without letting too-common words through) lost a top-5 or top-1 case at every setting. More terms is NOT the lever either (Dec 20): 12 or 14 terms, or 2-10 extra terms at 0.3-0.7 weight, lift fresh questions (top 3 7 → 9-10 of 12) but drop 1-2 yardstick cases out of the top 5; ranking by the pick weight instead of plain rarity loses 1-2 first places. Next idea: split the pick by sentence role (amounts' own sentence vs the rest) only for calc pastes.
3. Done Dec 23 (typed "5 year rule" 2nd → 1st; 8 other typed searches with a digit kept their rank).
4. Stemming: "-ibility/-ability → -ible/-able" moved no yardstick rank but widened "portability" 3 → 8 results (finds "portable"); needs typed cases that depend on it before it can be kept. "-ity" lost a key-term check; "-tion" no effect; "-ly" (Dec 16) hurt. Leave those three alone.
5. `fp511-loyalty` 2nd and `fp511-reg-z` 2nd: a reader on a neighbouring rule leads. An `mcq` lift in concept pastes is NOT the lever (Dec 17: 1.1-1.4 moved nothing; reader weight 1.0/1.05 moved nothing).
6. Call risk (`fp513-call-risk`) 3rd. An alias redeem → call is NOT the lever (Dec 17: 3rd → 9th, "call" also means options). Try a two-word rule: "redeem" next to "issuer/bond".
7. Done Dec 20 (`t-fp511-anchoring` 2nd → 1st). Open from the same family: `t-fp512-term-insurance` 2nd (a long-term care reader leads "term insurance") and `t-fp512-replacement-cost` 2nd (a wash-sale formula titled "replacement shares" leads).
8. Done Dec 25: snippets show the passage with the most matched terms, scored in the yardstick (`SEARCH-EVAL-SNIPPETS`). Open: count the rarer matched words for more, so "spend / money / savings" does not decide the passage alone. NOT the lever (Dec 27): a second passage behind "…" in the leftover room (74% -> 77-81% of the terms on screen, but it reads wrong: "Cash Surrender Value … Use CV to buy term" puts one option's meaning on another); cutting long sentences into finer pieces (no gain).
9. Left out of FILLER on purpose (CFP meanings): act, five, kind, certain, fallen, paid (Dec 17: "paid" as filler dropped current-yield 2nd → 8th), start, put, series. The KEEPNEXT rule added Dec 17 (filler kept in front of its partner word) could later carry these the other way round.
10. Grow the yardstick by up to 3 original pasted cases a night (62 now) and typed cases as gaps are found (24 now), spread across FP511/FP512/FP513.
11. Everyday-word phrases ("conversion value", "future value", "replacement cost") now count when the question asks for them (Dec 23). They still lose every word when they appear only in the story. pv / fv / di / vl as shorthand are NOT the lever (Dec 19). Try: keep a too-common word when the index has the same word pair in a card or formula title.
12. Done Dec 23: checked in a real browser at 390 and 960. The saved list repeated the phrase ("holding period return, holding, period, return"); it now lists what was typed. Highlights read well.
13. `t-fp513-hpr` 3rd: two practice questions titled the same lead the definition card. The rarity-scaled title boost did not move it (Dec 20).
14. Calc pastes whose question names the measure without "what is the" ("what yield", "what return") now count as calc. Still concept: "how many years", "what number of". Add only with fresh cases that need them.
15. Client names outside the `FIRST` list still take a slot when two or more case items use them (Lena, Omar); single-use ones (Yusuf, Dmitri) went Dec 24. Try a rule instead of a longer list: a word capitalized mid-sentence in the paste and never lower-case in the material is a name. Checked Dec 24 (extra round), not built: 218 words fit, and beside the names sit Equifax, Experian, Nasdaq, Fitch, Morningstar, Russell, Wilshire, Ginnie/Fannie/Freddie/Sallie Mae, Kahneman, Tversky and Congress, which a question may be about. The rule needs a second signal that tells Omar from Equifax before it can be tried.
16. Questions pasted with choices (new Dec 26). Done Dec 27: a choice worded a little differently from its title. Open: `fp513-worded-straddle` 11th (a story with prices where calls and puts are everywhere; "straddle" itself gets no chip); a card that explains several choices at once sits behind the reader section; "yes" and "no" choices take a chip; an unfinished statement above bare number lines hides the measure it names. NOT the lever: key terms from the question alone, without the choices (the app's own questions gain, but 14 fresh ones fall 10/13/13 -> 8/11/11); lifting titles only (fresh first places 10 -> 8); dropping the kind word the choices share ("rider", "approach") from the chips (Dec 27: held-out top 5 23 -> 21).

## Waiting on Jack (optional)
- Say "ship the search lab" for nights 11 and 12 (Dec 26 and 27: a question pasted with its answer choices finds the right card more often). Night 10 is live since v2.126.0.
- In the app: 🔍 → 📝 Saved → Copy all for Claude, pasted into a Claude chat. That chat turns the weak topics into new ORIGINAL yardstick cases (never the pasted wording).

## Nightly log (newest first)
### Dec 27 2026, night 12: answer choices worded a little differently from their title (kept)
- Run 8:40-8:53 PM ET (scheduled). Reviewed: main `2830650` (v2.126.0 = night 10, live; unchanged since last night), lab `5b248d2`; nothing to merge. The attached clone was used (no `add_repo` tool). HQ notes read first: 2026-12-21 ANSWERED (this entry); 2026-12-24 saved-search review ANSWERED (no new eligible example). No newer note.
- Before: tests 159/159; pasted 59: 49/55/58, MRR 0.885, key terms 142/150; with choices 46: 11/34/38; typed 21/24, 0.931; asks 10/10/10, 20/19/19.
- Finding: last night's lift needs two choices written exactly as the material writes them. "Disability waiver of premium rider", "The debt snowball approach" or "The grace period provision" switched it off for the whole question.
- Test sets: 28 fresh original questions with such choices, targets (the card on the right choice) written before the change; 14 to tune on, 14 scored once per build. Plus the app's own questions whose explanation names a title the question and the wrong choices do not, split odd/even.
- Measured alone:
  - A. An unknown choice counts by its longest part the material knows (at least half of its weight, shared with no other choice, a lone word in at most 3% of entries). Tuned on: 0/8/9 -> 2/10/12, MRR 0.300 -> 0.453. Unseen 14: 1/6/7 -> 1/9/10, 0.292 -> 0.359. App questions, right choice is a title (46): 11/34/38 -> 13/35/39; explanation names it, held out (52): 10/18/22 -> 11/19/23, tuned on (48): 5/14/18 both, MRR 0.239 -> 0.236. Shares of 0.4-0.5 score the same, 0.6-0.7 less. Kept.
  - B. Drop the kind word the choices share from the chips: held-out top 5 23 -> 21. Rejected.
  - C. "Morale" and "moral" as two words (they share a stem): one place lost, none gained, the same entries hold both. Rejected.
  - D. Previews with a second passage: more terms on screen, but it can pin one option's meaning on another. Rejected (backlog 8).
- Slipped with A: two of the 28 fresh ones by one place (elimination period 1st -> 2nd, parent loan 6th -> 7th).
- Yardstick: +3 original pasted cases with reworded choices, old -> new code: `fp511-worded-negative-amortization` 7th -> 1st, `fp512-worded-extended-term` 3rd -> 1st, `fp513-worded-straddle` (calc-like story) 38th -> 11th. The first two topics were also in the tuning set, so they guard rather than prove.
- FLOOR: raised for counts. MRR (0.885 -> 0.876) and the preview share (0.74 -> 0.738) are new baselines for 62 cases, because of the three added cases only. The 59 older cases now have their own check with every old floor (0.885 and 0.74 included), and they hold it. On the 62 the new code shows 73.8% of matched terms, the old 74.2%: the better card shares fewer words with the question.
- After: tests 160/160 (`NODE_PATH=/tmp/jsd/node_modules node --test tests/*.test.cjs`; 1 new unit test, it fails on last night's code). Search time unchanged (4.6 ms here, was 4.7). `tests/duo-browser.cjs`: 58 checks ok, exit 0. INCOMPLETE: a physical phone; the search box inside a reader with a pasted question.
- Nights in a row without a kept code change: 0. Next: backlog 16 (the straddle case), then 1. Owner: the lab. Waiting on Jack: "ship the search lab" for nights 11 and 12.
### Dec 26 2026, night 11: questions pasted with their answer choices (kept)
- Run from 8:40 PM ET (scheduled). Reviewed: main `2830650` (v2.126.0 = night 10, live), lab `754ac45`; merged, one conflict in this file only ("Waiting on Jack", main's line taken). The attached clone was used (no `add_repo` tool). Open and left alone: draft #23. HQ notes read first: 2026-12-21 ANSWERED (this entry); 2026-12-24 saved-search review ANSWERED (no new eligible example).
- Before: tests 157/157; pasted 56: 46/52/55, MRR 0.879, key terms 133/141; typed 21/24, 0.931; asks 10/10/10, 20/19/19.
- Finding: no yardstick case had answer choices, although a real paste usually does. The words of all four choices then counted together, so a long section that lists them all led and the card about one of them sat lower.
- Change (`cfp-search-core.js` only): the choices are read (lettered, on one line, or 3-6 bare short lines). When at least two are things the material names or explains, a result about ONE of them is lifted: full strength for its title, 0.8 for a card front, 0.5 for its text. The question's own words still decide which choice leads. Dropping a choice's chip switches it off. Chips are unchanged, and so is every paste without choices.
- Test sets: the app's own questions with their choices (the question itself left out), split in half, one half tuned on and the other scored once per build; plus two sets of 14 fresh original questions, targets written before scoring.
  - Right choice is a title, tuned on (26): 1/10/12 -> 5/18/21. Held out (20): 3/12/13 -> 6/16/17.
  - Another entry on the question's topic, tuned on (296): 71/153/187 -> 76/166/194. Held out (267): 67/145/177 -> 71/148/179.
  - Fresh, first 14 (used to choose the strength): 10/13/13 -> 10/13/13. Fresh, second 14, scored once: 7/11/11 -> 10/11/12, none worse.
  - An earlier build (titles only, no choice words among the key terms) also gained on the held-out half (3/12/13 -> 9/17/18) but lost on fresh questions; rejected (backlog 16).
- Limit: the 46 app questions need a right choice that is a title, so that score favors this change. The held-out topic gain is small.
- Yardstick: +3 original pasted cases with choices (1st on old and new code, so they guard, not prove) and the 46-question choices score with its own floor. FLOOR raised.
- After: tests 159/159 (`NODE_PATH=/tmp/jsd/node_modules node --test tests/*.test.cjs`, exit 0; 2 new unit tests). A search takes about 3.2 ms (was 2.6). `tests/duo-browser.cjs`: 58 checks ok, exit 0. One real-browser look at 390 px with a pasted question and choices, done after the first push of this entry: results show, no sideways overflow, no page error; the right bias came 2nd there, behind a question about another choice. INCOMPLETE: a physical phone; the search box inside a reader with a pasted question.
- Nights in a row without a kept code change: 0. Next: backlog 16 (choices worded differently from their title), then 1. Owner: the lab. Waiting on Jack: "ship the search lab" for tonight only.
### Dec 25 2026, night 10: a long section counts by its best passage; previews show the passage that matched (kept)
- Run 8:40-8:55 PM ET (scheduled). Lab base `45dc9de`; main was `89e02e0` (v2.125.0 = night 9, live) at the start and `b4c6aaf` (short project page, no search change) before saving; both merged clean. The attached clone was used (no `add_repo` tool). Open and left alone: draft #23. HQ notes read first: 2026-12-21 ANSWERED (this entry); 2026-12-24 saved-search review ANSWERED (no new eligible example).
- Before: tests 155/155; pasted 53: 43/48/52, MRR 0.874, key terms 121/129; typed 24: 21/24, 0.931; asks 10/10/10, 20/19/19.
- Finding: in descriptive questions the first places went to long reader sections that use everyday words ("work", "put", "month") far apart.
- Fresh original questions, targets written before any change: 20 to tune on, 15 kept aside and scored once per build.
- Measured alone:
  - A. In a paste, an entry longer than 60 words counts for the share of its matched weight that sits in its best 60 words (power 1.5). Yardstick 53: 43/48/52 -> 44/50/52, MRR 0.874 -> 0.887. Tuned on: 2/2/6 -> 3/6/7, 0.185 -> 0.264. Unseen 15: 3/4/8 -> 4/8/11, 0.323 -> 0.431. The app's own 510 long questions, each looking for another entry on its topic: 92/230/289 -> 105/253/313. Windows of 45-65 words at power 1 also gain; power 2 and more loses a top-5 case. Kept. This replaces the evidence; the Dec 24 lift for close words only added to it.
  - B. Results vote for the names they mention; C. a word profile per name: yardstick top 3 or top 5 drops at every setting, alone or (B) on top of A. Rejected.
  - D. Previews: the run of sentences, list items or table cells (up to 200 characters) with the most matched terms, cells kept apart by a dot. Same results, old -> new preview (530 shown): matched terms on screen 72% -> 83%, stopped at a bare label ("Withdrawals:") 93 -> 0, answer visible in the title or preview 292 -> 323 of 383. Kept.
- Slipped: `fp511-loyalty` 2nd -> 3rd; two of the 35 fresh ones lost ground (zero-coupon 4th -> 11th, subrogation 11th -> 17th) and strong form went 1st -> 3rd.
- Yardstick: +3 original pasted (`fp511-mental-accounting` 4th -> 1st, `fp512-cabin-coinsurance` calc 1st, `fp513-reinvestment-risk` 8th -> 5th) and a snippet score with its own floor. 56 cases, old -> new: 44/49/54 -> 46/52/55, MRR 0.852 -> 0.879. FLOOR raised.
- After: tests 157/157 on the merged base (`NODE_PATH=/tmp/jsd/node_modules node --test tests/*.test.cjs`; 2 new unit tests, both fail on last night's code). Typed and asks unchanged. A search takes about 3.2 ms (was 2.8). One real-browser look at 390 px: previews read well, no overflow, no page error. `tests/duo-browser.cjs`: 58 checks ok, exit 0. INCOMPLETE: a physical phone.
- Nights in a row without a kept code change: 0. Next: backlog 1 (`fp512-major-medical`, still 5th) and the open part of 8. Owner: the lab. Waiting on Jack: "ship the search lab" for tonight only.
### Dec 24 2026, extra round (not a night): descriptive questions, three ranking levers measured, none kept
- Run 9:40-9:47 PM ET, manual fire (Jack's "Extra round for every lab" card, 8:25 PM ET). Reviewed: main `e14938f` (v2.124.0, live, holds everything up to night 8), lab `514cf59` (night 9); main already merged, nothing new. No `add_repo` tool; the attached clone was used. HQ notes read first: 2026-12-21 ANSWERED (this entry); 2026-12-24 saved-search review ANSWERED (no new candidate); 2026-12-18 next test ANSWERED Dec 23.
- Before = after (no code change): tests 151/151 (`NODE_PATH=/tmp/jsd/node_modules node --test tests/*.test.cjs`, exit 0); pasted 53: 43/48/52, MRR 0.874, key terms 121/129; typed 24: 21/24, 0.931; asks 10/10/10 and 20/19/19.
- Goal: backlog 1b, questions that describe something and ask for its name. 18 fresh original questions with written targets (not committed), scored before any change: top 1 8, top 3 10, top 5 11, MRR 0.551.
- Each measured alone on the yardstick and the 18:
  - A. Lift results whose matched words sit within one short passage (12, 25 or 40 words; strength 0.5, 1, 2): fresh top 3 10 -> 10-11, top 5 unchanged; yardstick first places 43 -> 42 at every setting (`fp513-twr` or `fp511-annuity-due` 1st -> 2nd/3rd). Rejected.
  - B. Weigh each word by how often items that use it repeat it (concept words repeat, story words do not): fresh top 5 11 -> 12-13; yardstick first places 43 -> 38-41, MRR 0.874 -> 0.824-0.854. Rejected.
  - C. Card and cheat-sheet lift when the last sentence asks for a name (x1.3 to x2): fresh MRR 0.551 -> 0.59-0.60 from one case (5th -> 1st), five others slip; yardstick `fp511-stagflation` and `fp512-morale-hazard` 4th -> 5th, out of the top 5 at x1.6. Rejected.
  - Backlog 15 (a rule for client names): looked at the material first; institution names fit the same pattern. Not built.
- Finding: the misses are paraphrase, not ranking. The right card shares one or two everyday words with the question. No yardstick case added (night 9 already added three today). Browser check not run (no file but this log changed). INCOMPLETE: snippets (backlog 8) still unmeasured.
- Decision: keep night 9 as the best build. Next test: backlog 1 (`fp512-major-medical`, roles of the numbers) or 11, which have a lexical handle; revisit 1b only with a new kind of evidence (e.g. everyday-to-term word pairs taken from the material's own definitions). Owner: the lab. Waiting on Jack: "ship the search lab" for night 9 only.
### Dec 24 2026 — night 9: single-use story words lose their chip; short unknown words get no typo guess (kept)
- Run 8:40-8:58 PM ET (scheduled). Lab base `582cd23`. Main moved during the run: `b4efda2` (v2.123.0) at the start, `e14938f` (v2.124.0, pull request #27, merged 8:45 PM ET) before saving. v2.124.0 carries the Dec 23 evening search change, so that one is live. Merged it into the lab: clean, the three search files matched. Open, left untouched: draft PRs #23, #25, #26. No `add_repo` tool; the attached clone was used. HQ notes read first: 2026-12-21 ANSWERED (this entry); 2026-12-24 saved-search review ANSWERED (no new candidate to test). Tests before (on `582cd23`): 145/145; pasted 50: 42/47/49, MRR 0.897, key terms 105/117; typed 24: 21/24, 0.931; asks 10/10/10, 20/19/19.
- Goal: questions that never name what they ask for keep the word-by-word search, and its chips were full of story words (cousin, wedding, garage, hygienist).
- Method: 18 fresh questions with written targets scored before any change (top 1 9, top 3 12, top 5 14, MRR 0.630), then 10 more unseen written after and scored once. Not committed, except the three added to the yardstick.
- Each measured alone on the same cases:
  - A. Company gate (a term stays only if teaching items use it near another question term): yardstick loses 1-2 top-5 cases at every setting. Rejected.
  - B. Drop words that 1-3 teaching items use and no title names, before the pick: yardstick 42/47/49 -> 41-42/46/47-48. Rejected.
  - C. Same test for one item only, AFTER the pick, nothing fills the slot: yardstick ranks unchanged except `fp512-insurable-interest` 24th -> 25th, key terms 105 -> 109; fresh top 5 14 -> 15. At 2 or 3 items two first places are lost. Kept at one.
  - D. In a paste, an unknown word gets a typo guess only as a longer form or one letter off in a word of 7+ letters (the old guesses: player -> payer, eighteen -> tighten, shingles -> single, stalled -> small). `fp512-insurable-interest` 24th -> 22nd, nothing else moves. Typed searches unchanged. Kept.
- C + D together: 50 older cases 42/47/49, MRR 0.897 -> 0.897, key terms 105 -> 109 of 117; fresh 18: top 5 14 -> 15, MRR 0.630 -> 0.638, 2 better, none worse. Unseen 10: top 5 5 -> 6, MRR 0.296 -> 0.334; 2 better (12th -> 4th, 5th -> 2nd), 2 worse (3rd -> 4th, 35th -> 47th).
- Yardstick: +3 original pasted (`fp513-margin-call` calc 1st, `fp511-stagflation` concept 6th -> 4th, `fp512-morale-hazard` concept 5th -> 4th). 53 cases, old -> new code: 43/48/51 -> 43/48/52, MRR 0.872 -> 0.874, key terms 111 -> 121 of 129. FLOOR set to the new values (MRR follows the larger set; the 50 older cases hold 0.897). Typed and asks floors unchanged.
- Tests after, on the merged base: 151/151 (v2.124.0 added 5 tests; `NODE_PATH=/tmp/jsd/node_modules node --test tests/*.test.cjs`, exit 0; 1 new unit test that fails on last night's code). One older unit test on a 22-item toy index expected more than 4 leftover words after the topic chip is dropped; it now expects more than 3 (a single-use word went). Browser check not run (only cfp-search-core.js changed). INCOMPLETE: snippets unmeasured (backlog 8); descriptive questions (backlog 1b) not improved: 9 of the 28 fresh questions stay outside the top 5.
- Nights in a row without a kept code change: 0. Next owner: the lab (backlog 1b: match the asking sentence against card backs). Waiting on Jack: "ship the search lab" for tonight's change only. The baseline before tonight's change was not re-scored after the merge (the search files were identical, so the 8:41 PM numbers stand).
### Dec 23 2026, evening: a pasted question searches for what it asks (kept, waits for Jack)
- Jack, 5:54 PM, about a story that ends "What is his total debt ratio?": "This should be so simple. They're looking for debt ratio. Should be the one of the easiest we have." v2.123.0 put the right result first, but 7 of its 10 key terms were story words and the top card read 4/10.
- Merged main b4efda2 (v2.123.0) first: clean, same tree. Before: pasted 40/44/47, MRR 0.851, key terms 92/117; typed 21/24, 0.931.
- Change: titles, headings, card topics and formula names are now a list of names (a title that lists several things names each; brackets hold another name; a card front "What is the X?" names X). When the question sentence asks for one of them, that name is one chip, it leads, and the results are the ones a typed search for it gives. At most four other words stay, and only words that two of the first five cards, formulas or reader sections about it use within ten words of it. The other key terms only settle the order inside the topic. The badge counts chips. Dropping the topic chip brings the old word-by-word search back.
- Measured, not kept: treating any name MENTIONED in the question sentence as the search (top1 42 -> 35, top5 49 -> 47: "which part of Medicare ..." is not a question about Medicare). Names that only a card front contains somewhere (whole bank: more misses on "net loss", "taxable gain", "ending values").
- Settings swept: weight of the other key terms 0.5 / 1 / 1.5 / 2 / 3 (1 kept), lift for an entry with exactly this title 1 to 1.6 (1.25 kept).
- One case slipped: `fp513-ddm` 1st -> 2nd (intrinsic value: an option question now sits above the stock one). Up: `fp511-debt-ratio` 14th -> 1st, `fp511-future-value` 12th -> 1st, `fp512-acv-roof` 4th -> 1st, `fp513-conversion-value` 3rd -> 2nd.
- Wider check, nothing committed: each of the app's 313 own long questions pasted, first other entry with the same topic title. top1 52 -> 64, top3 154 -> 161, top5 193 -> 193.
- New yardstick sets `asks` (10, tuned on) and `asksFresh` (20). Fresh scores were taken once each, before any fix: first ten 8 right first and 6 without a story word, second ten 10 and 5. The misses had general causes (bracketed names, "mean" read as a verb, names that hold "of", a few everyday words), fixed after scoring.
- Still open: "At what price will he get a margin call?" and other questions that never ask for a thing by name keep the word-by-word search, story words included.
- Tests after: see the pull request. Browser check at 320, 390, 466 and 960 wide: no sideways scroll, no page errors. Picture: `lab/search-topic-before-after.png`.
### Dec 23 2026 — EXTRA ROUND (manual, not counted as a night): the measure a question asks for (kept)
- Run 5:21-5:35 PM ET (Jack approved one extra round for Dec 23). Reviewed main `45ed791` (v2.122.0, unchanged since night 5), lab base `dbc71c3`, merge: already up to date. Draft PR #23 into `lab/search` left untouched. HQ notes read first: 2026-12-21 ANSWERED; 2026-12-18 (try the requested operation in the final question) ANSWERED by this entry. Tests before: 98/98; pasted 47: 39/42/45, MRR 0.877, key terms 83/107; typed 24: 20/24, 0.910.
- FINISHED. A. In a paste, the phrase after "what is the ...", "calculate the ...", "what ... does it", or in "what does ... mean" is read as the measure, if one title, card front or practice question's own ask names it (one shorthand such as HPR is enough, one plain word is not, and a phrase that over 2% of the material names is ignored). Its words always get a key-term slot, and results about that measure are lifted up to 3x. Dropping its chip switches the lift off. Dec 18 boosted every word of the question sentence and lost cases; this uses only the named measure.
- Method: 20 fresh story-heavy questions with written targets scored before any change, 20 more unseen written after it and scored once, no retuning on them. Not committed, except the three added to the yardstick.
  - Slot alone: yardstick 39/42/45, 0.878; fresh top 1 7 → 10, top 5 15 → 17. Lift alone: 39/43/46, 0.884; fresh 11 and 17. Both: 39/43/46, 0.882, key terms 83 → 85; fresh 14 and 17, MRR 0.539 → 0.792, 7 better, none worse. Kept together. Strength 2-4 and damping 0.05-0.2 sit on one plateau.
  - Unseen 20: top 1 14 → 15, top 3 15 → 17, top 5 16 → 17, MRR 0.755 → 0.810. 3 better, 2 worse (both 1st → 2nd: "estimated value of the building" now shares first place with a P/E question; "income tax treatment" is read as "income tax", too general).
  - Rejected: reading any ask, including "which measure ..." and "what is this called?": fresh top 1 up to 15 of 20, but `fp513-twr` 1st → 3rd, `fp511-annuity-due` 1st → 4th, `fp512-acv-roof` 4th → 12th.
- B. Typed: a bare 2-10 before a word is an optional number word. `t-fp511-five-year` 2nd → 1st; 8 other typed searches with a digit unchanged. Kept (backlog 3). C. Saved list for a typed phrase shows it once (backlog 12, `cfp-search.js`). Kept.
- The question in draft PR #23: worked conversion-value question 10th → 2nd, inside its top-5 target, so its `todo` can become a normal test. Inside the readers (same engine, small index): FP513 top 3 28 → 31 of 41, FP511 and FP512 unchanged.
- Yardstick: +3 original pasted (`fp513-weighted-beta` calc 4th → 1st, `fp512-insurable-interest` concept 24th, `fp511-future-value` calc 91st → 12th). Same 50 cases, old → new code: 39/42/46 → 40/44/47, MRR 0.830 → 0.851, key terms 90 → 92 of 117. Typed 24: top 1 20 → 21, MRR 0.910 → 0.931. No case dropped. FLOOR and TFLOOR set to these values (the pasted MRR floor follows the larger set; the 47 older cases rose to 0.882).
- Tests after: 102/102 (exit 0; 4 new: 3 engine tests that fail on night 8 code, 1 saved-list test); duo-browser 58 ok, exit 0; own check in Chromium at 390 and 960: paste, drop a chip, typed searches, saved list, no page errors, no sideways scroll. Index build and search time unchanged. INCOMPLETE: snippets unmeasured (backlog 8); physical phone not checked.
- LEFT for tonight's normal run: backlog 1a's next step or 1b. Nothing here needs redoing. Nights in a row without a kept code change: 0. Waiting on Jack: "ship the search lab" for nights 5, 7, 8 and this round.
### Dec 20 2026 — night 8: typed title boost follows the word's rarity + wider "asks for a number" detector (kept)
- Run 8:40-8:49 PM ET (scheduled). Reviewed main `45ed791` (v2.122.0, unchanged since night 5), lab base `e10c455`, merge: already up to date. Open: draft PR #23 into `lab/search` (unchanged since Dec 18; left untouched). No `add_repo` tool again; the attached clone was used. Tests before: 96/96; pasted 44: 38/41/43, MRR 0.907, key terms 76/98; typed 21: 19/21, 0.944.
- Method: 26 fresh questions with written targets (12 story-heavy pasted, 14 typed) scored before any change (pasted 5/7/9 of 12; typed top 1 11, top 3 14 of 14), then 22 more unseen (8 pasted, 14 typed) written after. Not committed, except the six added to the yardstick.
- Each measured alone on the same cases:
  - A. Typed: the title boost (2.2) is multiplied by the word's rarity relative to the rarest typed word. `t-fp511-anchoring` 2nd → 1st; no other typed rank moved on the yardstick, the 14 fresh or the 14 unseen (one unseen first result changed to an equally right item). Power 0.5 / 1 / 2 score the same; 1 kept. Kept.
  - B. A paste with two amounts that asks "what return / rate / yield / price / value / ratio / range / payment / premium / gain / basis" counts as a calculation. Yardstick ranks unchanged (capm and tey switch to calc, still 1st); fresh CAPM question 7th → 4th; on unseen calc questions a formula now leads instead of a reader in 3 of 8 (ranks by target unchanged). Kept.
  - C. Lift for key terms a title uses: 2 yardstick cases fall out of the top 5 at x1.15. Rejected.
  - D. Lift for key-term pairs that sit together in a title: loses a top-5 or top-1 case at every setting; fresh unchanged. Rejected.
  - E. 12-14 key terms, or extra terms at reduced weight: fresh better, yardstick loses 1-2 top-5 cases. Rejected.
  - F. Ranking by the pick weight (idf x established) instead of plain rarity: top 1 38 → 36-37. Rejected (same answer as v2.119.1).
- A + B together, 44 + 21 older cases: pasted identical (38/41/43, 0.907, 76/98); typed top 1 19 → 20, MRR 0.944 → 0.968. Unseen 22: no case worse.
- Yardstick: +3 original pasted (`fp511-debt-ratio` calc 50th, `fp512-ltc-trigger` concept 1st, `fp513-protective-put` concept 4th) and +3 typed (`t-fp512-replacement-cost` 2nd, `t-fp512-term-insurance` 2nd, `t-fp511-five-year` 2nd). 47 pasted, old = new code: 39/42/45, MRR 0.877, key terms 83/107 (drops come only from the new cases). Typed 24, old → new: top 1 19 → 20, top 3 24 → 24, MRR 0.889 → 0.910. FLOOR and TFLOOR set to these values.
- Tests after: 98/98 (`NODE_PATH=/tmp/jsd/node_modules node --test tests/*.test.cjs`, exit 0; 2 new unit tests, the ranking one fails on night 7 code). Browser check not run (only cfp-search-core.js changed). INCOMPLETE: backlog 12 real-browser look still open; snippets unmeasured; story-heavy calc pastes (backlog 1a) not improved tonight.
- Nights in a row without a kept code change: 0. Next owner: the lab (backlog 3, then 1a with the sentence-role idea). Waiting on Jack: "ship the search lab" for nights 5, 7 and 8.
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
