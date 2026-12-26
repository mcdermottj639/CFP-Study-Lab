# CFP Study Lab: coach, spaced repetition, practice modes, analytics

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (e14938f) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you touch the daily coach, card scheduling, study modes, the exam simulators, readiness or the exam schedule. Search first (`grep -n "word" docs/claude/study-engine.md`), then read those lines.

<!-- original lines 369-462 -->
### Daily learning coach (v2.113.0)
Jack approved the complete engagement proposal on October 13, 2026 ("Do it all").
The **Today** tab now leads with a 3/10/25-minute guided session, saved resume,
flexible weekly goals, a small comeback session after 3 missed days, and a weekly
review. Free study and existing filters/instant feedback remain available.

- `coach-core.js` is a dependency-free browser/Node module for local-calendar days,
  review ranking/scheduling, weekly statistics, retention, reminder eligibility and
  idempotent merges. `coach.js` owns the UI; `coach.css` follows the existing warm
  palette; `coach-cases.js` contains ten original fictional client teach-backs with
  exact links to the existing course readers and explicit self-check lists.
- The build loads core in the head, then cases/UI/activity after module-content,
  MCQ explanations and flashcards, **before** gist sync. All five assets are precached.
- Guided sessions use 3, 6 or 13 distinct question families (subject to available
  scoped questions), an explanation/recall card for 10/25 minutes, and a client
  teach-back. Due questions are ranked first, then weak/unseen items; current course
  and nearest outstanding deadline supply the focus. Existing calculation generators
  supply varied numbers. Time budgets are estimates of session size, not countdowns
  that force an answer. Never silently generate financial rules or missing courses.
- State is additive under `S.coach`: settings, completed events, review records,
  an active session, activeUpdatedAt, measured time segments and reminder skips.
  Question snapshots and answers persist on every interaction. Completing a session
  writes an active-session tombstone, so an older synced session does not resurrect it.
  Merge uses unique attempt IDs where present; legacy entries are retained.
- Reviews require a correct response on a **later local day** before counting as
  retained. Same-day retries never raise retained counts. Correct later checks use
  3/7/14/30-day intervals; misses return the following day. Due items are suggestions,
  not gates. No confidence question was reintroduced. Standard quizzes also feed
  the coach review queue. Three free-study answers/grades count a weekly study day;
  repeated sessions that day do not inflate the day count.
- Client explanations can be spoken aloud with an optional 60-second timer or typed.
  Checklist coverage is **self-assessment**, never automated grading, exam accuracy,
  or evidence of mastery. Notes stay in the same personal saved/synced progress.
- `study-activity.js` measures visible activity in study flows/readers/decks, flushes
  local time segments every ~15 seconds, excludes hidden/idle/suspended time, and
  recognizes active audio. The 90-second inactivity cutoff resumes on interaction.
  Cross-tab storage updates merge new records. Earlier 25-second-per-interaction
  estimates are preserved as legacy activity counters, not relabeled measured time.
  Reader/deck injection is shared via `scripts/inject_reader_theme.mjs` for future files.
- Progress now calculates A/B/H from their **own** domain-tagged evidence. Coverage
  recognizes stable generator keys. Per-domain exam evidence uses the most recent 100
  tagged exam attempts. Course progress and loaded blueprint coverage are separate
  from weighted full-exam progress; **none is a pass probability**. Old trend points
  remain saved; only metric-version-2 snapshots appear in the new trend line.
  The old confidence-vs-accuracy chart is replaced by flashcard recall-rating counts:
  MCQs never supplied real confidence after the old confidence prompt was removed.
- Weekly accuracy takes the first attempt for each distinct question key that week;
  the UI explicitly says those questions may have been seen in previous weeks.
- Settings support weekly study/case goals, default duration, reminder weekdays/time,
  in-app reminder suppression after today's completed practice, and an ICS calendar
  export. **No background push service or assistant automation was created.** Calendar
  alerts require the user's import and are independent of app completion. Time uses
  the device's local calendar; new installs do not invent an exam date. Existing dates
  and all prior progress are preserved.
- Source availability rechecked in Drive on October 13: only FP511/FP512 textbooks
  and course slides are present; a search for FP513–518 returned none. Upcoming courses
  stay visibly awaiting source material and contribute no coverage. Supplied 2026
  course editions contain some 2025 figures; alignment to the user's particular exam
  tax tables is **not verified**. Source/year detail is available in every guided step.
- Corrected one reader inconsistency: FP512 disability's confused-definitions block
  conflated modified own-occupation with a split definition. It now matches the same
  reader's table and the audited textbook cards; e-reader exports were regenerated.

Validation: `node --test tests/coach-core.test.cjs`; DOM integration requires `jsdom`
(`NODE_PATH=<external-jsdom-node_modules> node --test tests/coach-dom.test.cjs`).
16 tests cover timezones/DST, review retention, idempotent sync, session recovery,
3/10/25-minute completion, case self-checks, safe notes, legacy saves, domain evidence,
free-study behavior, active time, reminders and offline/source links. These are
**DOM/engine checks, not rendered browser QA**. The browser plugin was unavailable in
this implementation environment. No real user progress was read or modified by tests.

### Study engine / spaced repetition (SM-2)
The Study tab's scheduler lives in `src/study-home.src.html`. Flashcards use a
simplified **SM-2** algorithm (not the old Leitner boxes):
- Per-card state in `S.cards["c"+index]` = `{ease, intj(interval days), reps,
  lapses, due, last, leech, flag}`. `gradeCard(i, grade)` takes `grade` 0=Again
  1=Hard 2=Good 3=Easy (still accepts the legacy boolean). `srsMigrate()` upgrades
  old `{box}` saves in place.
- **Card filter (the primary flashcard control)** — `#studySession` select →
  `window.CARDFILTER` ∈ `all | unseen | needwork | known`. `cardStatus(i)` classifies
  each card: `unseen` (no SRS state), `needwork` (flag/leech/`lapses>=1`/`ease<2.5` —
  i.e. you pressed Hard/Again), else `known`. `flashcards.js` builds the deck from the
  in-scope cards filtered by status (no count cap, no due-date gating). Grading still
  updates ease/lapses (that's what drives the buckets) — it just no longer schedules a
  "due date." Same-day resume keys on course+sub-module+mode+**filter**.
  (History: the old spaced-rep "due today" / session-length count model — `dueCards`,
  `dueReviews`, `newPerDay`, `SESSLEN` — was removed in v2.13.0 in favor of this; those
  fns/`S.newPerDay` may still exist but are no longer surfaced.)
- Dashboard KPI shows **Unseen cards** (`unseenCount()`); the Module Hub shows
  per-module **unseen** counts (`moduleUnseenCount`). The separate **Hard cards** mode
  (`#studyMode`, `hardCards()`) is kept as-is, independent of the card filter. (Its
  dropdown label is **"Flagged & leech cards"** as of v2.20.0 to disambiguate it from the
  card filter's "Need more work" bucket — same `hard`/`runHard` mechanics.)


<!-- original lines 684-715 -->
### Exam-version simulators + "why not the others?" + expectations (v2.61.0)
Built from a recent test-taker's exam-day debrief (the real CFP® exam ships in **three
forms** — Theory / Math / Case-Study — and a given sitting leans heavily one way; the hard
part is choosing between *two very plausible answers*; and breadth means some studied topics
never appear). Three coordinated additions, all in `src/study-home.src.html` unless noted:
- **Exam-version simulator modes** — a third `#studyMode` optgroup ("Exam-version simulators"):
  `vtheory` → `runTheoryExam`, `vmath` → `runMathExam`, `vcase` → `runCaseExam`. All are
  **scored** (`mcqRunner(...,{exam:true})` — answer all, then a verdict), mirroring the real
  deferred-feedback exam. `mcqSplit(mod)` partitions in-scope `MCQ` into `math` (has a `g`
  generator field) vs `theory` (no `g`). **Theory** = concept-heavy (≤20 theory + up to 2
  calc). **Math** = the generator-backed calc questions (fresh numbers) + a few concepts;
  flags "limited calc content" when thin. **Case** = up to 3 `SCENARIOS` sets flattened, each
  item carrying its own `stem` (global — scenarios have no module map, so `vcase` is in
  `GLOBAL_MODES`). `mcqRunner.draw()` renders `q.stem` in a `.casebox` above the question when
  present. `vtheory`/`vmath` honor course/module scope; only `vcase` is global.
- **"Why the other answers are wrong"** — per-distractor rationale (`whyNotHtml(q,picked)`,
  next to `mcqKey`) reads `window.MCQWHY` (**`mcq-why.js`**, loaded after `module-content.js`,
  precached in `sw.js`, in `CORE_ASSETS`), keyed by **exact question text → {exact wrong-option
  text: rationale}**. Spliced into all three explanation render points (instant-feedback
  reveal, endless recap review, exam results review; exam/recap pass `r.picked` so the user's
  pick is bold-tagged). **Only stable-text theory MCQs are covered** — generator (`g`) questions
  reshuffle their option text every serve so they're intentionally excluded. Degrades to nothing
  when a question has no entry. **Coverage: all 381 theory MCQs, 1,142 rationales.** Regenerate
  via the merge harness in the session scratchpad (`scratch_merge_why.mjs`) which validates every
  key against the live bank (drops unmatched question/option text, strips any correct-option
  leak) before writing `mcq-why.js`. Styles: `.whynot`/`.wn-h`/`.wn-you` in the source `<style>`.
- **Exam-day expectations** reference (`runExpectations()`, `EXPECT` data) — a printable overlay
  (reuses `openRefOverlay`) surfaced as a **🎓 Exam-day expectations** button in both "Quick
  references" rows (Dashboard + Modules tab), alongside Key numbers / Exam tips.
- **Scenario bank grew 2 → 8** (added FP511 cash-flow + fiduciary/conflicts, FP512 auto-PAP,
  disability-income, life-needs-analysis, Medicare/LTC) so `vcase`/`runScenario` feel substantial.


<!-- original lines 786-930 -->
### Study focus mode — a started session owns the screen (v2.110.0)
The Study tab used to keep the whole filter card (4 selects + Start) above `#studyArea`, so every
question started ~590px down the page on a phone: you scrolled past the pickers to read the
question, then scrolled again to reach the answer and Next. Fixed with a **focus mode** in
`src/study-home.src.html`:
- **`studyFocus(on)`** toggles **`body.study-focus`**, which hides `#studySetup` (the filter card,
  newly id'd) and `#appHeader` (the title block, newly id'd) and reveals **`#studyBar`** — a slim
  sticky one-liner showing the active scope (`studyLabel()` reads the pickers → "FP512 · Module 4 ·
  Quiz") with a **⚙ Filters** button that exits focus and brings the pickers back. It also scrolls
  to top. `#studyBar` carries `padding-right:48px` to clear the fixed ⋯ toolkit button.
- **Wired into every launcher**: the `startBtn` handler, `studyScoped()`, and `studyDomain()` all
  call `studyFocus(true)` after dispatching to the runner. `go()` calls `studyFocus(false)` when
  navigating to any tab that isn't `study`, so the pickers are back next time you open Study.
- **Sticky Next (`.revnext`)** — `mcqRunner._pick` wraps the Next button in `.revnext`
  (`position:sticky;bottom`, offset by the bottom tab bar under 780px) so a long explanation never
  puts Next out of reach, and scrolls `#rev` into view on tap so the explanation never starts below
  the fold. The band is a **solid `var(--card)` with a `border-top`** — a `linear-gradient` to
  `rgba(255,255,255,0)` interpolates through white and flashed grey in dark mode.
- Measured at 390×844: question top **593px → 150px**, all options on screen, and Next stayed on
  screen across a run of questions. Reader/mode-agnostic — flashcards, quiz, exam, and the
  simulators all benefit with no per-mode code.

### Study mode dropdown — scoped vs. global (v2.20.0)
The `#studyMode` `<select>` is split into two `<optgroup>`s by what the course/sub-module
pickers actually affect, so the UI stops pretending scope applies when it doesn't:
- **"This course / module"** (honor `studyModule`+`studyModuleNum`+`CARDFILTER`): `flash`,
  `hard`, `quiz`, `exam`, `calc`.
- **"Across the whole exam"** (ignore all three pickers): `mcqreview` (`mcqDuePool()`),
  `mock` (`runMock`, blueprint-weighted), `scenario`, `ethics` (`d==="A"`). `runScenario`
  was **globalized** in v2.20.0 (uses the full `SCENARIOS` list instead of `filt(SCENARIOS,mod)`,
  which silently dead-ended under a specific module since scenarios have no topic→module map).
- `studyScopeSync()` (wired in `fillModuleSelect` + on `#studyMode` change; `GLOBAL_MODES`
  set) **dims** the three scope selects (opacity + tooltip) when a global mode is picked.
- **`exam` now routes to the scored `runModuleExam`** (was the unscored instant-feedback
  `runExam`, which duplicated `quiz`). So a Study-tab "Exam (scored)" is the SAME exam-style,
  deferred-feedback, verdict-producing run as the Module Hub's Exam — and when a specific
  module is selected it writes `S.modReady[course_mod]`, feeding the readiness composite and
  Analytics exam scoreboard (course-wide / `MODF==="ALL"` runs score but save no badge).
  `runExam` is now dead code (left defined, unreferenced). **Quiz** is an **endless**
  instant-feedback practice (v2.49.0): `runQuiz` calls `mcqRunner` with `{endless:true,
  restartMod:mod}` (no `limit`) — the runner keeps serving questions, **reshuffling the full
  in-scope pool each time it's exhausted** (`fullPool`/`draw()` loop) so it never hits the
  "complete" screen. **Instant-feedback reveal (v2.96.0):** tapping an option in a non-exam run
  (`_pick`) now reveals correct/wrong + explanation + Next **immediately** — the old
  confidence-calibration gate (a Guess/Unsure/Confident step in a `#conf` div that dimmed the
  options via `.dim` while it waited, which users read as "frozen / can't change my answer") was
  removed. MCQ attempts now log a neutral confidence (`record(oi,2)`); flashcard grading still
  supplies real confidence. The scored **exam** path (`_pick` with `exam`) is unchanged (lock +
  advance, reveal at the end). A persistent **"■ End & see recap"** button (`window._endQuiz`) lets you
  stop any time; the header shows a running `Q{answered+1} · {correct}/{answered} correct`
  counter. Ending calls `endlessRecap()` → score %, verdict, and **"🎯 Areas to work on"**
  (missed topics ranked by miss-count) + a collapsible review of missed questions, with
  Keep-practicing (`runQuiz(restartMod)`) / Dashboard / Analytics buttons. `mcqRunner` now
  tracks `answered` and accumulates `results` when `exam||endless` (was exam-only).
- **Leeches**: `lapses>=8` flags `leech`. **Flag/star** via `toggleFlag(i)`.
  `hardCards()` (flagged ∪ leech ∪ `ease<=2.0`) powers the **Hard cards** mode.
- **MCQ misses** schedule into `S.mcqDue[mcqKey(q)]` (Leitner ladder) via
  `mcqSchedule()`; the **Review missed questions** mode (`mcqDuePool()`) resurfaces
  them; they retire after enough correct answers. `mcqKey(q)` = `q.g || q.q` (see
  dynamic MCQs below).
- **Dynamic number MCQs (`MCQGEN`, v2.51.0)** — calculation-style bank questions get
  **fresh numbers on every serve** (the user was seeing e.g. the Zachary coinsurance
  question with identical numbers over and over). The `MCQGEN` map (in
  `src/study-home.src.html`, `/* MCQGEN-START */…END */` block next to `CALCGEN`) holds
  32 parameterized generators (coinsurance, TVM family, Section 79 imputed income,
  exclusion ratio, EIA/EIUL participation, UL Option A/B, MOOP, misstatement-of-age, …);
  a bank question opts in via a **`g` field** naming its generator (29 tagged in the source
  `MCQ` array + 3 in `content/fp512-textbook.mcqs.json`; `add_content.mjs` passes `g`
  through untouched). `mcqRunner` maps `mcqFresh()` over its pool per pass (and per endless
  reshuffle), so EVERY MCQ mode — readiness check, quiz, exam, mock, review — serves fresh
  numbers; distractors are generated from the same wrong-method logic as the originals
  (e.g. "forgot the deductible"). `mcqKey()` returns the stable `g` id so SRS scheduling,
  `markSeen`, and miss records survive the changing text (misses also store `g`;
  `mcqKeyMigrate()` at boot moves old text-keyed `mcqDue`/`seen` entries to `g` ids).
  A generator returns `null` on option-collision and `mcqFresh` retries (30×); each accepts
  an optional `fx` fixed-inputs object so tests can pin the original bank numbers — the
  regression+fuzz harness lives in the session scratchpad (`test-mcqgen.js`), pinning all
  32 against the original answers. Static-fact numeric questions (FDIC $250k, COBRA months,
  Coverdell $2,000…) are deliberately NOT tagged. NB the original `tax.medded` bank item was
  arithmetically wrong ($30,000−$15,000 keyed as "$14,500"); the generator computes correctly.
  When authoring generator code that gets spliced into the source, never use `String.replace`
  with the block as replacement — `$'` inside JS strings is a special replacement pattern
  (use index slicing).
- **Mastery coverage** uses DISTINCT items seen (`S.seen[mod]` via `markSeen()`),
  not attempt count, so re-drilling one card no longer inflates readiness.
- **Mock exam** samples WITHOUT replacement and reports any per-domain shortfall
  instead of silently duplicating questions.
- Study UI adds a **session-length** select (`#studySession` → `window.SESSLEN`)
  honored by both the flashcard deck and `mcqRunner`, plus the Hard-cards and
  Review-missed modes in `#studyMode`.

### Readiness composite & Analytics (v2.17.0)
Exam-readiness is no longer a flat `accuracy×coverage`. `domainReadiness(d)` blends
three transparent 0..1 sub-scores per domain — **Coverage** (`seenCount/totalItems`),
**Accuracy** (`domainAccuracy()`, weighting graded quizzes/exams above softer flashcard
self-grades: `accWeight()` = exam 1.15 · mcq/legacy 1.0 · card 0.5), and **Exam**
(`domainExam()` = mean of the latest module-exam scores in `S.modReady` for that course) —
with weights **cov .30 / acc .40 / exam .30** renormalized over present signals (Exam only
once taken), times a light **recency decay** (`daysSinceMod`, full ≤14d easing to a 0.85
floor by ~90d). `readiness()` then **blueprint-weights** these across the 8 domains by `d.w`
(unchanged). So module Exam scores now actually move the dashboard number. Historical note: before v2.113.0, A/B/H shared course-level signals. The coach release now uses distinct domain-tagged evidence (see above). Attempts now carry a **`src`** field
(`'exam'|'mcq'|'card'`); set in `mcqRunner.record` and `flashcards.js`.
- **Dashboard:** `#readyDrivers` sub-line ("X% covered · Y% accuracy · Z% exam avg",
  thin-data flagged under 8 answers) via `readinessBreakdown()`; `#readyTrend` inline-SVG
  **sparkline** of `S.history` (daily readiness snapshot written by `snapshotReadiness()` in
  `renderDash`, merged by date, capped 180); `dueReexam()` (exams >21 days old) adds a
  re-exam nudge to the today-plan. The domain chart now plots `domainReadiness().score`
  (was `masteryPct`).
- **Analytics page (`renderAnalytics`)** adds: **Biggest gaps** (`#gapList`, domains ranked
  by `exam weight × (1−readiness)` = points left on the table, each with a Study→ launch via
  `studyDomain(course,mode)` — course-wide sibling of `studyScoped`); **Module exam scoreboard**
  (`#examBoard`, latest %/▲▼/date/due-flag, Re-take→); **Card status by course** (`#cardStatusBoard`,
  known/needwork/unseen bar via `cardStatusCounts`); **actionable Weak topics** (`#weakTopicsBoard`,
  one-tap Drill→ scoped by `TOPIC_MOD`); plus thin-data flags on the calibration note.
- New state: `S.history` (array of `{d:ymd,r:readiness}`; defaulted in `load()`, merged in
  `mergeState`). `S.attempts[].src` is additive (legacy attempts treated as `mcq` weight).

### Exam schedule & pacing (v2.94.0)
Per-**course** deadlines + a CFP exam-day countdown, integrated into the Dashboard. (The user's
program sets a due date per *course* — e.g. FP512 due Sep 6 — not per module.) All in
`src/study-home.src.html`:
- **State:** `S.courseDue` = `{ COURSE: "YYYY-MM-DD" }`, `S.coursePassed` = `{ COURSE: true }`, plus the
  pre-existing `S.examDate` (the final CFP board exam). Defaulted in `load()` (migrated for old saves) and
  in the `S` init object. **`mergeState`** unions them — `courseDue` keeps this device's value else takes
  incoming, `coursePassed` is OR-wins — **guarded (`if(a.x||b.x)`) so `merge(x,x)` never synthesizes a key**
  and stays idempotent (required, or the gist sync reload-loops — see the sync section).
- **Dashboard card** (`#schedCard`, rendered by `renderSchedule()` inside `renderDash`): a big days-to-CFP-exam
  KPI + an editable exam-day `<input type=date>`, then one row per active course (name, editable due date,
  "passed" checkbox, and an on-track status). Only courses with content (`status!=='upcoming'`) or an
  already-set date/passed show. Inline editors call `setExamDate`/`setCourseDue`/`setCoursePassed` → `save()`
  + re-render.
- **On-track logic:** `courseReadinessPct(course)` = blueprint-weighted mean of that course's `domainReadiness`
  scores; `courseStatus(c)` returns passed ✓ / overdue / "on track" (≥70% ready) / "behind" (<70% & ≤10 days
  left) / "keep going". `courseSchedChip(c)` adds a compact 📅 due/passed pill to each **Modules-tab course
  card** (next to `statusPill` in `renderModules`). Colors are inline semantic (green/amber/red), readable in
  both themes. No new engine deps — a new course auto-appears once it has content or a date.
  **Once a course is marked passed, its date `<input>` is hidden** (renderSchedule shows only the
  passed checkbox + ✓ status — the deadline is moot).
- **🎯 Today's focus banner (v2.95.0)** — prepended to the Dashboard "Study this today" card by
  `renderTodayFocus()` (via `focusTarget()`). Picks the single highest-value target: the course with
  the **nearest not-passed deadline** (else the current module's course), then within it the **weakest
  module** (lowest `moduleMastery`, tie-broken by most unseen cards, skipping modules with no cards). Renders
  a one-line "Focus: FP512 Module N — Name (X% ready) · D days to your FP512 deadline" with a **Drill it →**
  button (`studyScoped(course,mod,'quiz')`, or `studyDomain` if no module resolves).
