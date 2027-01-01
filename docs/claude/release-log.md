# CFP Study Lab: release notes, v2.115.0 to v2.127.0

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (e14938f) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you need to know why something is the way it is, or you touch the Duo layouts, Studio, Search or the saved questions. New release notes go at the top of this file. Search first (`grep -n "word" docs/claude/release-log.md`), then read those lines.

### v2.127.0 — pace to the FP513 deadline (study lab)
Jack, Dec 31 2026: "Ship it" for the CFP Study Lab. Read-only and always on; no study content, scoring or saved-progress change.
- The Plan's forecast card and Studio's Today say how many of the 48 objectives his current pace reaches by the course deadline. Details: the Dec 25 line under "Study lab controls" below.

### v2.126.0 — long sections count by their best passage, better previews (search lab night 10)
Jack, Dec 25 2026: "Ship the search lab". Search only: no study content, scoring or progress changes.
- **Pasted questions (`search`, `inPassage` in `cfp-search-core.js`):** an entry longer than 60 words counts for the share of its
  matched weight that its best 60 words hold (power 1.5), so a long reader section no longer wins on scattered everyday words.
  Typed searches are unchanged.
- **Previews (`snippet`):** the run of sentences, list items or table cells (up to maxLen) with the most matched terms; never
  stops at a bare label. The yardstick scores this too (`SEARCH-EVAL-SNIPPETS`).
- **Yardstick:** 56 pasted cases, old to new code: 44/49/54 to 46/52/55, MRR 0.852 to 0.879. What was tried and dropped: `lab/SEARCH-LAB.md`.

### Study lab controls (released in v2.123.0, PR #24; newer lab work stays on branch `lab/study`)
- `study-lab.js` loads last (after `study-learning.js`, with `fsrs-core.js` and `fp513-forecast.js`; all three in `sw.js` `CORE_ASSETS`). It injects its own CSS and never writes `S`.
- Today: `#labForecast` card before `#coachHome` — FP513 forecast per module from quiz/coach/calc answers (question key → module via `moduleOf`; flashcard self-grades ignored; under 8 different questions shows "not enough data (n)"), with a Start button for the weakest measured module. Since Dec 18: each module row opens its learning objectives (question key → `q.lo`, floor 4 questions), a 7-day change chip (`FP513FORECAST.trend`, computed from the answers' own dates, nothing stored), the Start button also passes the module's weakest measured objective as `lo`, and with FSRS on a "N flashcards due for review" line whose Review button starts the real flashcard runner with the `due` filter. Forecast half-life is 10 days (chosen on `lab/sim-forecast.cjs`).
- Settings → Study lab (`#labSettings`, both off by default, stored in `localStorage['cfp:lab:v1']`): "Start FP513 sessions on my weakest measured module" (wraps `CFPCoach.launch`; a hand-picked module/objective in `cfp:fp513-sel` wins) and "FSRS review dates for flashcards" + recall target. FSRS memory is `localStorage['cfp:lab:fsrs:v1']`; SM-2 `gradeCard` output is unchanged. The switch adds a `due` option to `#studySession`, handled in `flashcards.js` `buildDeck()` via `CFPLAB.dueTest()`.
- Studio (Dec 20): `study-lab.js` wraps `StudyMetrics.snapshot()` to add a `lab` block (weakest measured module: numbers, ids and module name only) and a `labweak` action; `study-home.js` `today()` renders one "Weakest module" row from it. With the weakest-start switch on (no hand pick, no active session) the snapshot's `focus` follows the weakest module so the Studio headline matches the session.
- Dec 23: Studio's Today prints the app version beside the date (snapshot `app: {version, test}`, read from the Backup & tools version line; "Test copy" anywhere but the live address) and carries the weakest measured module in the headline card. Third switch "No early repeats in coach sessions" (`cfg().fresh`, off by default): wraps `CFPCoachCore.rankQuestions` and `FP513COURSE.prioritize` so a question last answered right waits behind everything else until its review date; order only, nothing removed, nothing written.
- Dec 25 (released in v2.127.0): pace to the course deadline. `FP513FORECAST.pace()` counts objectives tried / proficient now and 21 days ago with the Today card's own rules (a test compares it with `FP513COURSE.loStatus()`), gives objectives per week and a straight-line projection to `S.courseDue.FP513`; under 8 answers or 3 days of history it says "not enough data (n)". Shown as `#labPace` in the forecast card and as a "Pace" row on Studio's Today (snapshot `lab.pace`, numbers and a date only). No deadline or a past one: no line. Window chosen on `lab/sim-pace.cjs`.
- Simulators (models, not Jack's memory): `lab/sim-scheduler.cjs`, `lab/sim-forecast.cjs`, `lab/sim-sessions.cjs` (runs the real coach in jsdom; `--policies a,b` picks what to compare), `lab/sim-pace.cjs` (how far the pace projection lands from what the simulated learner reached). Layout check for the Studio pace row in Book and Top·bottom: `lab/check-pace-pose.cjs`.
- Tests: `tests/study-lab.test.cjs` and `tests/fp513-forecast.test.cjs` (jsdom). Plan and log: `LAB-PLAN.md`.

<!-- original lines 28-262 -->
### iPhone Duo layouts — book, seated, flat (v2.115.0)
Jack, Nov 17 2026: *"I want this to be duo optimized too. With vertical fold, book half fold. Every way we
can do it but especially like a book."* Layout only — no content, scoring or data changes. Ported from
Sports Hub's `duo.js` (v372–v378); detection rules and Safari scrolling rules are the same.
- **Files:** `duo.js` + `duo.css` (precached). The app loads `duo.css` LAST in `<head>` (after FRESH_UI, via
  `build_index.mjs`) and `duo.js` after `fp513-course.js`. Readers get both via `inject_reader_theme.mjs`'s
  `duo-injected` marker (runs after `reader-theme.js` builds the chrome); `fp513-reading.html` inherits it
  from the FP512 shell in `build_fp513.mjs`.
- **Detection:** Viewport Segments (`window.viewport.segments`, CSS `env(viewport-segment-*)` fallback) +
  Device Posture; side-by-side segments → `html[data-duo-pose="book"]` (`--fold-left/--fold-right`),
  stacked → `"seated"` (`--fold-top/--fold-bottom`), ≥24px gutter; posture `continuous` = flat. Folding fires
  no resize, so it listens to the media queries, posture, visualViewport, visibility + a 1s poll (only when a
  fold API exists). **Manual override:** Settings → "Fold layout (iPhone Duo)" (Automatic / Book / Top·bottom /
  Off) or `?duo=book|seated|off|auto`, stored in `localStorage['cfp:duo-mode']`; a manual Book/Seated with
  no sensor data splits at the middle. Settings shows a `fold: …` diagnostic line for screenshots.
- **App, book:** fixed LEFT page `#duoL` (header, tabs, `#fp513Today`, plus Today → `#coachHome`,
  Analytics → `#coachAnalytics` + `#fp513Analytics`), own scroll; RIGHT page = `.wrap` as a fixed scroller.
  Nodes move with comment placeholders and go home on every route/pose change (`restoreAll`).
  **Study/coach spread:** when a live question card exists (`#rev`/`#calcrev`/`#flashctrl` in `#studyArea`,
  or `#coach .c-card` with `.c-question`) the card is split into `.duo-lp` (question + options) and
  `.duo-rp` (answer/explanation/why-not/Next, sticky) on either side of the crease. Flashcards: front left,
  answer cloned to the right page on flip (back nodes wrapped in `span.duo-backtext`).
- **App, seated:** `#duoTop` above the fold mirrors the live question (MCQ/calc/coach; flashcard face, tap
  forwards to `#flashface`) or the FP513 compass with Continue/Read/Calc forwarding clicks to the real
  `[data-fp5=…]` buttons; every route scrolls below the fold in `.wrap`; `#tabs` moves to `<body>` as the
  fixed bottom bar (`--duo-nav` measured). The mirrored question is hidden below (`body[data-duo-top=q|flash]`).
- **Readers:** `#duoToc` (title, every tab, this tab's sections, "◀ reading" marker) on the left page (book) or
  top half (seated); `#rdrWrap` becomes the fixed scroller on the other side; `.tab-nav` hidden. Handles both
  reader dialects (`.section-panel`/`.collapsible-header` and FP511's `.panel`/`.ch`).
- **Flat folded/open:** slim one-row header on short screens (`max-height:720px and min-width:420px`);
  `html.pf-side-status` clears the ~100px status-icon strip for the header and `#studyBar`.
- **Safari rules kept:** document locked (`html,body{overflow:hidden}`), an inner element scrolls, no
  `position:fixed` element inside a scroller (the browser test asserts it).
- **Tests:** `tests/duo.test.cjs` (every `duo.css` selector keyed to a pose/strip/duo element; loading in app,
  readers, SW). `tests/duo-browser.cjs` (optional; `PLAYWRIGHT_MODULE=… PLAYWRIGHT_CHROMIUM_EXECUTABLE=…`)
  emulates the fold with CDP `displayFeature` — book 951×676 offset 475, seated 466×677 offset 339, seated
  1280×900, manual `?duo=book`, and flat 466/960/390 — 26 checks. The pipeline test's version check now
  compares `sw.js` VERSION with `APP_VERSION` instead of a pinned string.
- **Not done (SUPERSEDED v2.117.0 — decks now load duo):** ~~Kaplan/AI slide decks don't load `duo.js`~~. Physical iPhone Duo not verified.
- **v2.115.1 (same day) — Jack's phone showed no change when folded.** WebKit: Viewport Segments + Device
  Posture are a developer preview behind Safari feature flags (https://webkit.org/blog/18486/), and Sports Hub
  v379 already saw Safari report no segment geometry on his phone. So: a visible **📖 Book** button (`#duoBtn`;
  fixed beside ⋯ in the app, in the reader chrome's left group) shows on the big inner screen
  (`html.duo-big` = both sides ≥ 600px) and splits at the middle — Book when landscape, top/bottom when
  portrait; tap again (✕ Single page) = `off`. Manual book/seated and posture-only `folded` (no segments)
  also split at the middle, but never on the folded outer screen. Header countdown shows "N days" on short
  screens (the label ran under ⋯), and the FP513 card's days badge clears the status strip.

- **v2.117.0 (Nov 17 2026) — Duo finished across the app + Continue FP513 fix.** Jack: *"Finish the CFP Duo
  experience consistently across the entire app"* and, for the book view, *"context-aware, so the two pages work
  together"* (reading = contents | lesson; flashcards = question | answer; practice = question + choices |
  explanation; calc = problem + inputs | formula + solution; Teach = outline + position | synced content; exam
  review = topics + weak areas | explanations; analytics = modules + overview | detail).
  - **Slide decks now load `duo.css`/`duo.js`** (all 18 `apps/*-slides.html`, `<!-- duo-injected -->` after
    `deck-chrome.js`; `build_fp513_deck.mjs` inherits it from the FP512 AI shell). `IS_DECK` = `#rdrWrap` +
    `.sect/.slide`, no tabs. Book/seated: `#duoToc` lists every `.sect` (LO/module label + title) with the current
    section's `.slide` h3s nested; FP513 decks also show **Weak areas** (modules <70% with ≥2 answers + weakest LOs)
    from `localStorage['cfp:fp513-weak']` — a read-only cache `fp513-course.js` `cacheWeak()` writes on each Today
    render (never read by the app, never touches `S` or scoring). Tap a weak module → its section.
  - **Collapsible contents:** "Full page ⇥" in the contents header sets `html.duo-wide` (text spans both pages);
    `#duoTocBtn` "☰ Contents" in the bar brings the split back. In-memory only (temporary by design).
  - **Persistent navigation:** tapping a tab/section highlights it instantly, scrolls the right page, and the
    position (tab + section label) is saved per file in `localStorage['cfp:duo-pos:<file>']`; restored the next
    time the book/seated view opens (a `#hash` deep link wins).
  - **Teach mode:** the narrated block's section gets `.teach` ("🔊 teaching") on the left page and is kept in view;
    while the player is up the contents/text use the hidden bar's space and clear the docked player.
  - **Status areas:** with `html.pf-side-status` the reader/deck bar drops the top safe-area band (the Duo's icons
    are a right-side strip) and keeps its right end clear; the book right page gets a float "notch" (`::before`,
    `--duo-r` × 150/110px) so only its top-right corner steps around the icons; seated contents pad right.
    `#duoBtn` is now hidden on the folded outer screen in readers/decks too (`#rdrChrome .rdr-cbtn` had beaten
    `#duoBtn{display:none}`). Short screens (`html.duo-short`): tighter deck header/top padding.
  - **Labels:** header countdown reads "N days to CFP exam" (short screens) / "days to CFP exam"; the FP513 card
    badge reads "N days of Kaplan access" with the access end date in its title.
  - **Calc spread:** right page placeholder says the formula, steps and solution open there after Check.
  - **Continue FP513 bug (Jack's report):** `CFPCoach.launch` with a course override no longer resumes another
    course's unfinished session — it is **parked** in `S.coach.parked[course]` (or `parked.mixed`), shown on the
    coach home as "Saved … session · step N — Resume it" (`unpark`), and a parked session for the requested course
    is resumed instead of building a new one. The plain Start button still resumes whatever is active. Course
    sessions take due reviews **only from their own course**; the FP511/FP512 retention item was removed from
    FP513 sessions. **Mixed review · all courses** (`launch(min,'mixed')`) holds cumulative review. `coach-core`
    `normalize`/`merge` carry `parked` only when present (merge(x,x) stays idempotent). Regression test in
    `tests/fp513-dom.test.cjs`.
  - Tests: 47/47 node (`NODE_PATH=<jsdom@26>`), `tests/duo-browser.cjs` 51/51. Physical iPhone Duo not verified.

### v2.122.0 — Full view, interactive readers and cheat sheets

- Full view is the initial mode on every new tab, even if a previous release saved Book or the browser reports a crease. A manual choice is scoped to the current browsing session via `sessionStorage['cfp:duo-mode']`. Settings → Follow fold opts into the existing sensor logic. Explicit URL overrides remain supported. This supersedes the prior default and localStorage behavior.
- `study-learning.js` and `study-learning.css` are offline dependencies. The app loads them via `scripts/build_index.mjs`. All three interactive references load the same files via `reader-theme.js`. Section selectors and footers keep the original chapter text, bookmarks, search and audio anchors. Keep narration focused on the authored material.
- Course → Cheat sheet opens the selected module and returns to the same Studio selection. The screen references use the original print renderer as the source of all formulas, rules, traps, tips and term pairs. Preserve Listen and the full print view when filtering or hiding answers. Match any changes to `TAB_MAP` with the reader lookup in `study-learning.js`.
- FP513 Module 4 uses the original 15-year, $1,000, 4% semiannual bond. The chart and the duration estimate use the same unrounded cash flows. A sheet link carries the course, module and numeric yield. The browser's history entry holds the reader position. The exam check is ungraded. It must never write attempts, edits to the course, grades or sync state.
- Run `node --test tests/*.test.cjs` with jsdom 26, then the Studio and Duo browser suites with Playwright. Check a cold offline reader, back navigation, printed totals and the right-side status area. The automatic fold tests opt in explicitly. Verify an actual Duo separately.

### v2.121.2 — Library practice setup

- The native course pages are outside the Studio dialog. On a single screen, the header clears the top inset and the study wrapper takes over when starting an activity hides that header. Keep the first card below the sticky Filters bar.
- On narrow practice forms, Course and Module share one row if they fit. Which cards and Exam priority keep full rows. In Book with a side status strip, Search and the setup heading reserve their own horizontal space, so this setup skips the generic right-page float. Studio, scoring, progress and native selectors are unchanged.
- Keep `cfp-search.js` after the header markup. It mounts the Search button before Duo moves the header at DOMContentLoaded. Otherwise a cold Book launch can leave Search inside the hidden left page when switching to one page.
- On narrow phones, a saved exam date keeps the countdown beside the title. Short phones and the Seated lower pane use smaller gaps around full-height touch controls. Reopening Filters during a Book spread puts setup on the left, so its title and Search use the full page width.
- The Studio browser suite covers Library → Flashcards, selecting a module, the first card and return at 320 × 568, 320 × 620 and 390 × 844 with insets. It checks the countdown, Seated Start button, Book Filters and reopening Search after Book → Single page. These are Chromium layout checks. Verify on physical devices separately.

### v2.121.1 — phone navigation and study access

- The parent `#studySurface` owns system insets. Do not reapply the same `env(safe-area-inset-bottom)` in the Studio iframe. On the folded 461 × 678 layout this doubled a 34px inset. Keep the upper-right status area clear on entry and after selecting a module. The Studio test emulates the insets across transitions, including Book and seated. A forced class alone cannot test duplicated insets.
- The Course tab lists nine modules. Selecting one shows a single detail with All modules on a phone, or the selected module alongside the list on a spread. The selected module stays the same across posture changes.
- Search and Library are separate actions. Library links to the original study controls, review, saved searches, analytics and score log. Activity shortcuts set the existing mode selector and wait for Start. The Study setup shows relevant labeled filters without replacing the native selects. Keep supplemental practice and course attempts separate. No sync, scheduling or scoring changes.

### v2.121.0 — Studio and the course library

- The installed app still starts at `index.html`. The generated page loads `study-shell.css` before Duo and loads `study-metrics.js` and `study-shell.js` after the original engine. Use the same two-step rebuild described below. The Study Lab overlay is a same-origin modal containing `study-studio.html`, which has its own UI without any copy of the course engine. A missing child or unsupported modal falls back to the course app.
- Fresh entry opens Today, unless an active guided session or an in-progress exercise resumes. A specific module, reader, search, coach or Studio deep link wins. `#studio/lesson`, `#studio/quiz`, `#studio/lab`, `#studio/clients`, `#studio/map` and `#studio/progress` go to Studio. `#dash` opens the course plan. Library opens native tools. Studio in that navigation returns to the mounted view. Keep controls reachable when the center fold changes and when the status strip is on the right.
- `StudyMetrics.snapshot()` reads the existing coach, schedule, course, official attempts and content domains. It returns counts, status and identifiers, excluding saved question text. Use the existing engine for scoring, coach and reader links via `StudyMetrics.action`. The first/later graph groups FP513 non-card keyed attempts by local week. It counts the first answer for each question, then the first retry on each subsequent day. This descriptive trend is distinct from the original retained-objective count. Studio activity never increments course minutes while a native question is obscured. Active media keeps its usual behavior.
- `study-home.js` renders Today and Progress. `study-data.js` holds 48 original, supplementary objective checks with source URLs, an original illustration and the roadmap. `study-studio.js` covers exercises, diagnostic calculation examples, client practice and simulations. No private data belongs in these files. `study-fonts.css` contains local font data and OFL notices. All dependencies are precached. Authenticated reads bypass the worker cache.
- `study-session.js` stores extra activity on the device. `cfp:studio:v1` contains the current exercise, draft and inputs, `cfp:studio:stars:v1` contains starred exercise IDs, and `cfp:studio:journal:v1` contains response IDs, choices, confidence and times. These are not part of `cfpStudyHome.v1`, cloud sync, course reset, Friday review, official scores or scheduling. Use only fictional information when practicing client explanations. Search on the full library still uses the original save, matching and review paths.
- Release checks include `node --test tests/*.test.cjs`, the existing `tests/duo-browser.cjs` and `tests/studio-browser.cjs`. The latter uses an isolated browser, synthetic records, an ephemeral local HTTP server and the actual service worker. Set PLAYWRIGHT_MODULE and PLAYWRIGHT_CHROMIUM_EXECUTABLE when installed externally. Verify cold starts, native links, session recovery, offline reload and single-writer reconnect. Check a physical foldable separately. Multi-device reconciliation is a separate project. No change to Gist, private review or their merge semantics in this release.

### v2.120.4 — private saved-search review
The enrolled app sends saved question text, keywords, top match labels, record IDs/timestamps and deletions to the private `cfp_review.saved_questions` table. The source is local saved progress. `cfp-review-sync.js` backfills on launch and retries offline work on reconnect, with per-record acknowledgements. The browser has write-only access through `public.cfp_submit_review`. A domain-specific device credential is derived locally from the enrolled private sync ID. Keep the sync ID, credential and question text out of the repository. The schema is in `sql/cfp-review.sql`. The Friday review uses the Supabase administrative connector for reads.

### v2.120.3 — scenario names and old saved chips
George is ignored in query tokens in every capitalization, including possessives, before fuzzy matching. Saved pasted questions and their exports recalculate chips with the current search index. Viewing history preserves the original question, timestamp, notes, and historical result list.

### v2.120.2 — save every search
Both the app and the interactive readers autosave typed and pasted searches and offer **Save question** and **Saved questions**. Paste, Enter, leaving search, opening a result or the saved list, and backgrounding flush pending text. Typing also saves after a 1.2-second pause. Normalized text identifies the record; a different search keeps its own entry. Save feedback follows a successful local write. Reader pages write a per-question localStorage inbox entry that the app imports into its existing saved-question history. The former 300-row and 4,000-character limits no longer discard history. Gist sync and export use the existing format.

### v2.120.1 — search lab shipped (nights 1–3)
Jack, Dec 13 2026: "Ship the CFP improvements" (the nightly search lab's changes on `lab/search`, merged by PR).
- **Paste-mode title boost 0.5** (was 2.2; typed searches unchanged): one general pasted word in a title no longer
  outranks the result matching the specific words.
- **More question filler** in `FILLER`: happen(s/ed), since, bought, extra, let. Left out on purpose (CFP meanings):
  act, five, kind (in-kind), certain (period certain), fallen (fallen angel).
- **Yardstick 29 → 32 original cases.** Scores: top1 29, top3 31, top5 32/32, MRR 0.939, key terms 46/50 (`FLOOR` raised).
- Cheap fix: `tests/duo.test.cjs` "duo.css loads last" now allows the v2.120.0 `today-glance.css` + `today-glance.js`
  after it (was failing on main since v2.120.0). Tests 75/75 node, `duo-browser.cjs` all passed.
- The nightly lab keeps working on `lab/search`; its log is `lab/SEARCH-LAB.md` (now also on main).

### v2.120.0 — Phase 3 Today layout (kit tiles, space pass, glance card)
Jack, Dec 11 2026 (Duet promo plan, Phase 3): *"As much as we can I want us filling space… numbers and stats as much
as we can should be up at top visual on first view and left page in book while deeper info is below and right
page."* Built and checked in the LAB first, then brought here on his "CFP Study Lab".
- **`today-glance.css`** (loaded after `duo.css` by `build_index.mjs`, precached in `sw.js`): Duet kit colour tokens
  (green/red/amber/blue/slate, light + `html[data-theme="dark"]`), tile look for the FP513 Attempted/Proficient/
  Recalled-later stats, tighter header and spacing so the first screen carries numbers, and a Top·bottom (seated)
  fix: the Duo button no longer covers the module line.
- **`today-glance.js`**: the header countdown hides when no date is set; the intro becomes one line
  "Target: <exam>"; a **glance card** (`#todayGlance`) before `#fp513Today` shows the course path
  (FP511 → FP512 → FP513 → CFP exam, each with date/days or "Set a date"), this week (study days, day streak,
  study hours, unseen cards, Mon–Sun strip, Start my session) and **pace** (unseen cards ÷ days to the next exam,
  rounded up).
- Tests: `tests/duo-browser.cjs` all passed (58 ok), node tests without jsdom 27/27 (coach-core, fp513-calc,
  fp513-pipeline, duo). The jsdom tests (coach-dom, fp513-dom, fp513-today, search-*) were **not run** here
  (jsdom not installed). Layout check 320/390/Book/Top·bottom: main fails Top·bottom (Duo button covers the module
  line), this version passes 4/4. Physical iPhone Duo not verified.

### v2.119.1 — paste-mode search tuning + the search lab (yardstick, practice-copy builder)
Jack, Dec 11 2026: pasted a major-medical deductible/coinsurance question; the key terms were "george, recently,
according, calculations…", "deductible" was missing, and the worked MOOP question sat 7th. Then: *"Do all we can
to improve and start a nightly 9pm opus lab to fine tune using the lab we have."*
- **`keyTerms` (paste mode) — rare is not the same as important.** `buildIndex` now also counts `edf` = how many
  TEACHING docs (everything except `type:'mcq'` question stems) use a term. A term the teaching material never
  uses is a **story word** (client names, incidental verbs) and is dropped; a capitalized first name (`FIRST`,
  names that double as CFP words left out) is dropped even when a case study uses it; a capitalized unknown word
  gets no fuzzy guess. Selection weight = rarity × how established the term is in teaching docs. More question
  filler (`recently`, `according`, `calculations`…). The weight only picks WHICH ten terms; `search()` still ranks by
  plain rarity (measured best on the yardstick).
- **`pasteKind(text)`** → `'calc'` when the paste has ≥2 amounts and asks for a number; `typeWeight(kind)` (moved
  into the core so the app and the yardstick share it) then lifts worked questions (1.3) and formulas (1.35) above
  readers. Typed searches and concept pastes keep reader 1.12 / cheat 1.05.
- **Shorthand:** MOOP ↔ "maximum out of pocket" / "out-of-pocket maximum/limit", OOP, copayment ↔ copay.
- **Stem fix:** a plural used to lose its last letter when it ended in a double consonant (`calls` → `cal`, so
  "covered calls" never met "covered call"; same for bills, sells). Undoubling now happens only after -ed/-ing and
  never for ll/ss/zz.
- **`cfp-search.js`:** reader sections titled "Jump to a learning objective" (a list of links) are not indexed.
- **Yardstick — `tests/fixtures/search-eval.json` + `tests/search-eval.test.cjs`.** 29 ORIGINAL paste-style
  questions (never Kaplan/textbook wording — the repo is public; a test checks none is in the bank), each with the
  result it should surface and key-term expectations, scored on the real app index: top1/top3/top5 (top 5 = Best
  match), MRR, key-term checks. `FLOOR` in the test only ever goes up. Print it:
  `NODE_PATH=<jsdom> node tests/search-eval.test.cjs --score`. v2.119.0 → v2.119.1: top5 28 → 29 of 29, key-term
  checks 21 → 32 of 35, top1 27 → 25 (two near-ties flipped; first targets for the lab), MRR 0.948 → 0.910.
- **Search lab (nightly scheduled task, about 9 PM ET, Opus).** Works ONLY on branch **`lab/search`** (never `main`;
  Pages deploys from `main` only). Its log is `lab/SEARCH-LAB.md` on that branch.
  One change a night to `cfp-search-core.js` / `cfp-search.js` / `reader-search.js`, kept only if every test passes
  and no yardstick score drops; it may add original cases. **Nothing reaches `main` until Jack says "ship" in a
  chat** — then a chat merges `lab/search` by PR with a version bump.
- **`scripts/build_lab.mjs [outDir] [label]`** builds a practice copy from the checkout: every app file except
  `assets/` media, no service worker, no gist sync, a PRACTICE COPY ribbon; it prints the `{as,path}` list for a
  multi-file artifact publish. **Not published yet:** the LAB artifact (a private link, left out)
  is still the Dec 7 single-file copy of v2.118.2, which has no search. Publishing an artifact requires the
  publisher to have read every file (about 6 MB here), so the nightly lab does not refresh it.
- Tests: 75/75 node (`search-core` 12, `search-eval` 2), `duo-browser.cjs` all passed; real-Chrome paste check at 390px.

### v2.119.0 — one search for everything + saved pasted questions
Jack, Dec 10–11 2026: searching for a tough practice question was hard (exact phrase only, one reader at a
time, cards/questions not searchable). He picked smart matching + one app-wide search + paste-the-question,
and: *"when I paste a full question it should save that question so we can use it to better our tests for the real test"*.
- **`cfp-search-core.js`** (head, precached; also loaded by readers on demand) — dependency-free engine, Node-testable:
  light stemming, stop words, CFP shorthand ↔ phrase (`ABBR`: RMD, ILIT, QTIP, NUA, LTC, QLAC…; indexed text keeps
  the phrase words too), 401(k)/403(b) kept whole, typo (edit distance 1; 2 for ≥8 letters) + prefix expansion,
  IDF ranking × coverage² × nearness, title boost. Typed searches: results with every word first (`partial` when none).
  Paste mode (`looksPasted`: ≥110 chars / ≥16 words / A–D options): `keyTerms` drops question filler (`FILLER`) and
  words the material never uses (client names), keeps rare terms, max 10.
- **`cfp-search.js` + `cfp-search.css`** (after `study-activity.js`, before gist sync): `#csBar` is inserted right AFTER
  `#appHeader` (a sibling — the Duo short-screen header is a no-wrap row); hidden with the header in study-focus/coach.
  Full-screen `#csModal` (appended to `<body>`, not inside a scroller). Sources: `CARDS`, `MCQ` (+ `MCQWHY` why-nots),
  `CALCGEN` (name + one `gen()` sample: formula/steps), `MODCHEAT`, and the three readers fetched from `apps/*-reading.html`
  (precached) and parsed with DOMParser (`.section-panel#tab-x` / FP511 `.panel#panel-x` ↔ `.tab-btn[data-tab]`).
  UI: course chips (All/FP511/FP512/FP513), paste key-term chips (tap to drop), **Best match** (top 5), the rest folded by
  source. Card/question/formula → in-panel detail (correct option marked, why-nots). Cheat sheet → `openCheatSheet`.
  Reader → `apps/fpX-reading.html#rs=<tab>~<title>~<w1|w2>`; `sessionStorage['cfp:search-return']` reopens the results on
  return (15 min). `index.html#search=<q>` opens the panel (used by the readers' "Search all courses").
- **Saved pasted questions:** `S.stuckQs = [{id:'p'+fnv(text), ts, text≤4000, terms[], top[3]{type,course,title}, course
  (guess), opened[≤8], note}]` (cap 300), `S.stuckDel = {id: ts}` tombstones. Saved 1.2s after a paste settles and on close /
  result tap; one entry per paste (edits update it; same text again = same id). 📝 Saved: note per question, delete,
  **Copy all for Claude** / **Download .txt** (`exportText`). `mergeState` unions by id (newer `ts` wins), tombstone wins unless
  the copy is newer; keys never synthesized; merge(x,x) idempotent. Synced by the existing gist sync. **Kaplan question text
  lives only in the user's saved progress/gist — never commit it** (repo is public); when Jack hands over an export, write
  NEW original questions on the weak topics (same rule as the FP513 build).
- **`reader-search.js`:** loads `../cfp-search-core.js` and ranks sections with it (fallback: old exact phrase), handles the
  `#rs=` deep link (opens tab + section, highlights the words, `#rsBack` "◀ Results" pill), and shows "Search all courses ›".
- Read-only toward progress: no grading/scheduling/card state touched. Tests: `tests/search-core.test.cjs` (7),
  `tests/search-dom.test.cjs` (7; stubs `fetch` with local files). 68/68 node, `duo-browser.cjs` 58/58.

### v2.118.2 — tab bar blocked by the toast; session length stuck at 3
Jack, Nov 18 2026: after Continue learning then back to Today he could not tap the module tab for a few seconds,
and Continue learning "just keeps giving me 3 question warm ups".
- **Toast swallowed taps.** `.toast` is `position:fixed;bottom:18px;z-index:50` and had no `pointer-events:none`, so on
  screens ≤780px it sat on the fixed bottom tab bar and took every tap on the middle tabs, shown or faded (opacity 0).
  Seen after Continue learning resumed a saved session ("Resuming your saved FP513 session…") then back to Today.
  Fix in `build_index.mjs` FRESH_UI: `pointer-events:none`, and ≤780px the toast sits above the tab bar.
  Present since v2.113.0 (the resume toast); not introduced by v2.118.0.
- **Session length.** `launch()` no longer writes `settings.minutes`. A 3-minute comeback start (or a client case, 10)
  used to save itself as the length, so Continue learning kept building 3-question sessions. The length now changes
  only from the 3/10/25 picker on Today or Study coach preferences. Devices already saved at 3 stay at 3 until changed.
- **Tests:** `coach-dom` +1 (length not rewritten); `duo-browser` +2 (phone/folded: tabs tappable under a message) and
  the seated-forward check now runs at 676×951 (manual Top·bottom never applied at 960×676, so it could not pass).
