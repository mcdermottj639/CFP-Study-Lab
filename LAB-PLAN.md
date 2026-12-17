# CFP Study Lab — nightly plan (branch lab/study)

## Rules (short)
lab/study only; never main/deploy/version bumps. No content, grading or saved-progress changes (new optional fields only). Never touch search files (lab/search owns them). One measured change a night; keep only if all tests pass and the score doesn't drop. Own implementation of published formulas; no Kaplan/textbook text.

## Scheduler found (Dec 16)
- Flashcards: **SM-2 variant**, `gradeCard()` in `src/study-home.src.html` (~line 641). Grades 0-3; Again resets, Hard ease -0.15 / x1.2, Good x ease, Easy ease +0.15 / x ease*1.3; first steps 1/3 days (Easy 4/6); cap 365d. State `S.cards["c<i>"]={ease,intj,reps,lapses,due,last}`.
- Coach questions: fixed ladder 3/7/14/30 days, `coach-core.js` `schedule()`, state `S.coach.reviews`.
- Not FSRS. FSRS added as `fsrs-core.js` (dependency-free, NOT loaded by the app yet).
- FSRS source: open-spaced-repetition FSRS-4.5 published formulas + default parameters (MIT licence). Own code.

## Scorecard
| Date | Tests | Scheduler tests | Sim reviews/day @0.90 (FSRS vs SM-2) | Recall error vs 0.90 (FSRS vs SM-2) | Forecast topic coverage |
|---|---|---|---|---|---|
| Dec 16 | 87/87 | 6/6 | 6.95 vs 8.70 | 0.014 vs 0.035 | 0 / n/a (not built) |
| Dec 17 | 103/103 (main moved to 45ed791; 97 before) | 6/6 | unchanged | unchanged | 9/9 modules on synthetic data (engine only, not in the app) |

Sim = `node lab/sim-scheduler.cjs [target]`: 400 cards, 15 new/day, 180 days, 5 seeds, same simulated learner for both. It is a model, not Jack's real memory; real gain needs his review logs.

## Best build so far
fsrs-core.js + lab/sim-scheduler.cjs (Dec 16); fp513-forecast.js (Dec 17, pure engine, not wired).

## Backlog
1. Wire FSRS behind a Settings switch (recall target default 0.90; SM-2 stays default; new optional `S.cards[k].fs={s,d}` field written alongside SM-2 fields, never replacing them; map grade 0-3 to 1-4; convert existing cards on first switch from ease/intj without deleting). Needs src edit + rebuild + browser check at 390/320.
2. (engine done Dec 17: `fp513-forecast.js`, 6 tests; recency-weighted Beta posterior, half-life 21d, min 8 answers, card self-grades ignored; NOT yet loaded/rendered, not in sw.js CORE_ASSETS) Wire into Today: forecast row per module + start session on `weakest()` via `CFPCoach.launch(min,null,{course:'FP513',mod})`; needs build_index load + browser check at 390/320 and Duo. Original item: FP513 readiness forecast by topic from saved review results, "not enough data (n)" where thin; start sessions on the weakest topic.
- Discovery: coach ladder 3/7/14/30 could also use FSRS intervals later.
- Discovery: sim could fit its learner parameters to Jack's real review log (export needed).

## Nights without a kept change: 0

## Log
- Dec 17: reviewed main 45ed791 (tests 97/97 before). Added fp513-forecast.js + 6 tests; 103/103. Kept. Wiring (FSRS switch and forecast UI) still needs a src/build edit plus browser checks; next night do the forecast wiring. Real-data calibration still needs Jack's review log.
- Dec 16: first run. Found SM-2. Added fsrs-core.js, simulator, 6 tests. Kept. Wiring and forecast not started.
