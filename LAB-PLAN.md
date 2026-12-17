# CFP Study Lab — nightly plan (branch lab/study)

## Rules (short)
lab/study only; never main/deploy/version bumps. No content, grading or saved-progress changes (new optional fields only). Never touch search files (lab/search owns them). Several measured changes a night are allowed (Dec 17 direction; replaces the old one-change rule): each judged on its own, all checks rerun together, kept only if every test passes and the score doesn't drop. Own implementation of published formulas; no Kaplan/textbook text.

## Scheduler found (Dec 16)
- Flashcards: **SM-2 variant**, `gradeCard()` in `src/study-home.src.html` (~line 641). Grades 0-3; Again resets, Hard ease -0.15 / x1.2, Good x ease, Easy ease +0.15 / x ease*1.3; first steps 1/3 days (Easy 4/6); cap 365d. State `S.cards["c<i>"]={ease,intj,reps,lapses,due,last}`.
- Coach questions: fixed ladder 3/7/14/30 days, `coach-core.js` `schedule()`, state `S.coach.reviews`.
- Not FSRS. FSRS is `fsrs-core.js` (dependency-free). Since Dec 17 run 2 it is loaded in the lab build and used only when Settings → Study lab → "FSRS review dates" is on (default off, target 0.80/0.85/0.90/0.95, default 0.90).
- Discovery (Dec 17): flashcard `due` dates are computed by SM-2 but nothing in the app uses them (decks are built from unseen / need work / known). So the FSRS switch adds the only due-date surface: a "Due for review (lab scheduler)" card filter. FSRS memory lives in `localStorage['cfp:lab:fsrs:v1']` ({s,d,last} per card), never in `S`; a card without lab memory starts from its SM-2 interval and ease. SM-2 keeps writing `S.cards` unchanged either way (test compares on vs off byte for byte).
- FSRS source: open-spaced-repetition FSRS-4.5 published formulas + default parameters (MIT licence). Own code.

## Scorecard
| Date | Tests | Scheduler tests | Sim reviews/day @0.90 (FSRS vs SM-2) | Recall error vs 0.90 (FSRS vs SM-2) | Forecast topic coverage |
|---|---|---|---|---|---|
| Dec 16 | 87/87 | 6/6 | 6.95 vs 8.70 | 0.014 vs 0.035 | 0 / n/a (not built) |
| Dec 17 | 109/109 after run 2 (103/103 after run 1; 97 before; main 45ed791) | 6/6 + 6 lab wiring tests | unchanged (6.95 vs 8.70) | unchanged (0.014 vs 0.035) | run 2: on Today in the lab app; 340/340 FP513 question keys map to a module, 9/9 modules reachable from real-shaped answers (run 1: engine only; real answers carry no `lo`, so they reached 0 modules) |

Sim = `node lab/sim-scheduler.cjs [target]`: 400 cards, 15 new/day, 180 days, 5 seeds, same simulated learner for both. It is a model, not Jack's real memory; real gain needs his review logs.

## Best build so far
lab/study after Dec 17 run 2: `study-lab.js` connects both engines to the app (forecast card on Today with a Start-on-weakest button; Settings → Study lab switches for weakest-start and FSRS + recall target), all off by default. Engines: fsrs-core.js + lab/sim-scheduler.cjs (Dec 16), fp513-forecast.js (Dec 17).

## Backlog
Done Dec 17 run 2 (kept for history): former items 1 and 2 — FSRS behind a Settings switch; forecast on Today + start on the weakest module.
1. Calibrate on real data: fit the simulator's learner (and later FSRS weights) to Jack's own review log. Blocked: needs an export of his saved progress (waiting on Jack). Until then the 6.95 vs 8.70 reviews/day figure is a model.
2. Forecast by learning objective (48 LOs) inside a module, and a forecast trend (was X last week). Engine change + test; no new data needed.
3. FSRS for coach question reviews (fixed 1/3/7/14/30 ladder in `coach-core.js` `schedule()`), opt-in, shadow due date kept beside `S.coach.reviews` in a lab key.
4. Show the FSRS due count on Today when the switch is on (now only in Settings and the Study filter).
5. Not the lab's to fix: `tests/studio-browser.cjs` test 22 ("full canvas stays primary with a folded sensor and legacy preferences") fails on unchanged main 45ed791 too (25/26 before and after). Owner: whoever ships Studio/main.
- Discovery: sim could fit its learner parameters to Jack's real review log (export needed).

## Nights without a kept change: 0

## Log
- Dec 17, run 2 (01:14–01:35 ET; base lab/study 042a32c, main 45ed791 unchanged since run 1, no open lab claims): same night as run 1, not counted as another night. Scope: connect the two tested engines to the app. Added `study-lab.js` (loaded last by build_index; fsrs-core.js, fp513-forecast.js, study-lab.js added to sw.js precache list, VERSION untouched), a 4-line `due` branch in flashcards.js, and forecast module lookup by question key first (integrated-case answers now count as Module 9). Evidence: node 109/109 (was 103); duo-browser 58 ok, exit 0; studio-browser 25/26 with the same single failure on the untouched baseline worktree; own Playwright check at 320x690, 390x844, 466x677, 960x676, 1280x800 in light and dark = 10/10 (no page errors, no sideways scroll, Start button 44px, 9 rows on one line each, Settings toggles work, fixture cards unchanged). One defect found and fixed in the run (forecast value wrapped into a 34px column). Sim rerun: unchanged. Kept. Limits: Book/Top-bottom poses covered only by duo-browser's existing checks, not a forecast-specific assertion (INCOMPLETE); physical phone not checked; gain on real memory unproven without Jack's log. Next owner: lab (backlog 2), Jack (export for backlog 1, "ship it").
- Dec 17: reviewed main 45ed791 (tests 97/97 before). Added fp513-forecast.js + 6 tests; 103/103. Kept. Wiring (FSRS switch and forecast UI) still needs a src/build edit plus browser checks; next night do the forecast wiring. Real-data calibration still needs Jack's review log.
- Dec 16: first run. Found SM-2. Added fsrs-core.js, simulator, 6 tests. Kept. Wiring and forecast not started.
