# CFP Study Lab: Module Hub, readers and slide decks

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (e14938f) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you touch a reader, a cheat sheet, a slide deck or the Module Hub. Search first (`grep -n "word" docs/claude/readers-and-modules.md`), then read those lines.

<!-- original lines 1163-1399 -->
## Module Hub (per-module deep dive — Modules tab)
Each course card on the Modules tab has a **"📂 N modules — tap to deep-dive"** button
(`courseModuleList` in `src/study-home.src.html`) that jumps STRAIGHT into the first
openable module's **Module Hub** (`#modhub` section, rendered by `renderModuleHub`) — no
intermediate list (v2.48.0; the old `<details>` module list was dropped since the hub's
own M1/M2/… `moduleSwitcher` chips navigate between modules faster than scrolling a list). A module is openable if it
has tagged cards/MCQs **or** authored teaching content (then it shows a "guide" badge,
e.g. FP511 M8 Case Study which has no cards). The hub assembles, all scoped to that one
module: learning-objectives self-check, "how it connects"
synthesis, a worked example, an auto quick-reference cheat-sheet (the module's cards),
module mastery %, item counts, and launch buttons (`studyScoped` → `window.MODF`-scoped).
(v2.66.0: the **📖 Deep-dive reader** button was REMOVED from the "Study this module"
quick-nav row — the reader now lives only on the Modules-tab course card alongside the AI
whole-course deck — and a **📄 Cheat sheet** button (`openCheatSheet`, shown when the module
has cards or `MODCHEAT` content) was added in its place. The `hasReader` const was dropped.):
**Flashcards**, **Readiness check** (`runAdaptive` — adaptive PRACTICE: instant feedback,
pool tiered missed→unseen→rest, not scored), and **Exam** (`runModuleExam` — exam-style:
answer all then a scored verdict + ⚠ weak-spot tags with reader/cheat-sheet links + a
collapsible full review; `mcqRunner(...,{exam:true})` defers feedback and `onDone` stores
`S.modReady[course_mod]` incl. `prev` for the ▲/▼ delta). Exam button shows "· limited"
when a module has <8 MCQs; hidden under 3 (e.g. Case Study). Self-check state =
`S.objChecked[course_mod]`. The hub header also has a **module switcher** (`moduleSwitcher`): ‹ Prev / Next › + M# chips to jump straight to another module's hub without returning to the module map (only openable modules are clickable). New state keys: `modReady`, `objChecked` (migrated in `load()`).

- **Calculator drills are module-tagged:** each `CALCGEN` generator in `src/study-home.src.html` has a `mods:[..]` array (a drill can belong to several modules). The Module Hub shows the **Calc drills** button only when a generator matches that module, and `runCalc` filters by `window.MODF` so a module-scoped launch runs only its drills (course-wide runs all). FP511 calc lives on M3/M4/M7; FP512 on M2/M4/M7.
- **Authored content lives in `module-content.js`** (loaded before `flashcards.js`,
  precached in `sw.js`): `MODOBJ[course][mod]` (objective strings), `MODSYN[course][mod]`
  (synthesis paragraph), `MODEX[course][mod]` (`{title, html}` worked example),
  `MODCHEAT[course][mod]` (`{keyNumbers:[[label,detail]], mustKnow:[], traps:[], tips:[]}`),
  `TAB_MAP[course][mod]` (reader tab id), `READER_MAP[course]` (reader path). The engine
  reads these with graceful fallbacks, so adding a course = add entries here, no engine change.

### Printable exam cheat sheet (Module Hub → "Exam cheat sheet")
`openCheatSheet(course,mod)` (in `src/study-home.src.html`) renders a full-screen,
**print-to-PDF** sheet from `MODCHEAT` + the module's cards: gradient header, ★ key
numbers grid, must-know rules beside ⚠ traps / ✓ tips boxes, and a two-column term
reference. `buildCheatHTML()` builds it; `ensureCheatCSS()` injects the `ck-*` styles
incl. an `@media print` block that hides everything but `#cheatPrint` (so "Save as PDF /
Print" outputs only the sheet, full-width, color-exact). Case-study modules author only
`mustKnow`+`tips` (no key-numbers/traps) so they render lighter. The hub shows the button
when a module has cards OR `MODCHEAT` content.
- **Visual upgrade (v2.64.0).** The `ck-*` styles were restyled to the warm visual-deck
  aesthetic (same data, no content change): key numbers render as **accent-bordered stat
  tiles** (responsive `auto-fit` grid, per-domain accent from `DOMAINS[].c`), must-know sits
  in its own **gold `.ck-know` box** beside warm-red `.ck-traps` / green `.ck-tips`, and the
  header gradient is green→domain-accent→terracotta. A `@media(max-width:560px)` rule
  collapses the key-number/main grids and term columns to 1-up on phones. This was the
  "option 2" chosen over building standalone per-module HTML visual guides — it upgrades the
  look of **every** FP511/FP512 module's cheat sheet at once with one styling change, and the
  static `INFOGRAPHICS` images were deliberately kept as-is (still surfaced on the "Visual
  guide" card).

**Global quick references** (the `KEYS` and `TIPS` data): `runKeys()` / `runTips()` render
into the SAME printable overlay via `openRefOverlay(html)` (reuses `#cheatWrap`/`ensureCheatCSS`).
They are NOT module-scoped study modes — they live as **"Quick references"** buttons on the
Dashboard and atop the Modules tab (📊 Key numbers · 🎯 Exam tips & traps), and were removed
from the Study `#studyMode` dropdown in v2.13.1.

## Interactive Readers
> **STANDING RULE — readers are the COMPLETE visualized source of truth.** Each course's
> reader must contain EVERYTHING in that course's textbook — every concept the flashcards,
> MCQs, or exam cheat-sheets (`MODCHEAT`) teach must also be explained in the reader. The
> **textbooks are the authority**, stored in Google Drive under **`CFP → Textbooks`** (each
> course as a whole PDF, plus split halves, e.g. `FP512 Modules 1-4` / `5-8`). When you add or
> revise a course — or whenever asked to check — run a **coverage cross-check**: extract the
> distinct card/MCQ topics + `MODCHEAT` key terms per course, grep the reader text, and confirm
> each concept is present (verify the *concept*, not just the phrase — many are worded
> differently). Fill any genuine gap with a concise, style-matched entry in the right tab,
> grounded in the textbook (the audited cards are a faithful textbook distillation and fine to
> ground from). This applies to ALL future courses (FP513+). (History: a v2.11.x audit added
> physical-hazard, 1035 exchange, Section 132 fringes, mutual-vs-stock, yield curve, financial
> therapy, cultural humility, PTIN, mortgage points, written-disclosure list, BOP-vs-CPP, etc.)

### Deep-knowledge layer — readers are the DEEP-understanding surface (v2.69.0)
The readers were re-roled as the **deep-understanding / reference layer** (vs. the slide decks'
visual first-pass). Rationale: the decks and readers had drifted to the *same altitude*; the
reader's unique job is the "why," the full mechanics, the exceptions, and the cross-module
picture a slide can't hold. Both readers now carry **five additive patterns** (existing content
untouched — every original table/box/chart stays; the new depth sits *behind* toggles and in
dedicated blocks). All content is **textbook-verified** (grounded via researcher passes over the
FP511/FP512 Modules PDFs in `CFP → Textbooks`; worked examples reuse the textbooks' own numbers).
- **1 · Depth stratification** — opt-in `🔬 Go deeper` expandables (`.deep-toggle` + a
  collapsed body). FP512 reuses `data-toggle`/`.collapsible-content.collapsed`/`.toggle-icon`;
  FP511 reuses its `data-t`/`.cc.closed`/`.tog`. Both start collapsed so the deep content is
  read-on-demand and wires into each reader's existing collapsible JS with **no new script**.
- **2 · Worked mechanics** (`.worked`) — a calc fully worked with formula, **calculator
  keystrokes** (`.keys`, dark terminal block), a `.wrong` common-wrong-method callout, and a
  `.tryit` variant. Examples use the textbook's framings: FP512 coinsurance (Zachary→$17,750),
  HLV (2.9126%→$1,281,305), exclusion ratio (Clara), §79 imputed income (Table I, John→$552),
  Part D, DI taxation; FP511 debt ratios (Grace), TVM keystrokes, 3-step education funding
  (Mary→$29,391/$3,434), AOTC ($800 refund), money illusion.
- **3 · Confused pairs** (`.confuse` + a `.tell` "how to tell them apart") — the two-plausible-
  answer distinctions (HO-3 vs HO-5, GMIB/GMWB/GLWB, MEC vs non-MEC, own-occ vs any-occ,
  cognitive vs emotional bias, fiduciary vs suitability, 529 vs Coverdell, AOTC vs LLC, …).
- **4 · Cross-module synthesis** (`.synth`) — tables/callouts that span modules/courses
  (annuity-vs-life-vs-IRA taxation; risk-process ↔ FP511 7-step planning process; life §101
  income-free-but-estate-included → FP516).
- **5 · Primary-source anchoring** — inline `.srcref` chips (`IRC §72`, `§1035`, `NAIC #275`,
  `DEFRA 1984`, `SECURE 2.0`, CFP Board Standards, etc.) + a per-tab `.sources` footer. Where a
  textbook names a concept but not the code number (e.g. FP512 names DEFRA 1984 / TAMRA 1988 for
  the §7702 / §7702A concepts), the footer says so. **All FP512 dollar figures are 2025-vintage**
  (the 2026 course text still prints 2025 limits; 2026 Medicare wasn't published at press time).
- CSS lives in each reader's own `<style>` block (a `DEEP READER LAYER` comment section). Colors
  use the readers' existing light-mode hues, so the **filter-based dark mode inverts them for
  free** — no dark-mode-specific rules needed. Coverage: FP512 ~15 go-deeper / 10 worked / 16
  confused / 5 synth / 9 sources; FP511 ~2 go-deeper / 5 worked / 12 confused / 1 synth / 6
  sources. When adding a new course reader (FP513+), author these five patterns from the start.

`apps/fp511-reading.html`, `apps/fp512-reading.html` — standalone long-form reading
docs (their own styling). They have injected: a "Home" button (back to `../index.html`),
SW registration, and the shared **reader theme** (`reader-theme.css` + `reader-theme.js`,
injected by `scripts/inject_reader_theme.mjs`). Theme = warm canvas + dark mode that
**syncs with the app** via the shared `cfpTheme` localStorage key (filter-based dark
mode on a content wrapper so fixed buttons/charts stay correct). Their Chart.js and
(FP512) MathJax are vendored locally (`vendor/chart.umd.js`, `vendor/mathjax/tex-mml-svg.js`).
- **Back to Module / Modules (v2.46.0, always-shown v2.70.0).** Opening a reader from a Module Hub
  (`openReaderTab`) stashes `sessionStorage.cfpReaderReturn = "COURSE/mod"`; `reader-theme.js`
  injects a **`#rdrBack`** pill (outlined so it reads distinct from the solid Home/Theme pills).
  As of **v2.70.0 the back pill is ALWAYS shown** (readers AND decks) so there's a one-tap path
  back into the modules area regardless of how you opened it: with `cfpReaderReturn` set it reads
  **‹ Module N** → `../index.html#m/COURSE/mod` (the exact hub); course-wide (flag cleared) it reads
  **‹ Modules** → `../index.html#modules` (the Modules tab / module map). The app's hash handler
  (`openFromHash`, next to `#m/` routing) now also recognizes **`#modules`** → `go('modules')`.
  Home still → Dashboard. **Slide decks** carry the identical logic in their own inline chrome
  script (`#dkBack`, baked into every `apps/*-slides.html` — no separate injector; update the block
  in each deck file). The Modules-tab course-card reader link still clears the flag on click so a
  course-wide open shows **‹ Modules**, not a stale module number.
- **Portrait overflow fixes (v2.46.0, in `reader-theme.css`/`.js`, so every reader benefits).**
  Wide tables were clipped past the right edge in portrait (`.collapsible-content{overflow:hidden}`
  with no scroll — you had to rotate to landscape). `reader-theme.js` now wraps each `<table>` in a
  `.tbl-scroll` div (`overflow-x:auto`) so it swipes horizontally; long words/inline content wrap
  (`overflow-wrap:break-word`); and `.key-list li` (which is `display:flex`, so mixed inline content
  became non-wrapping flex items) is overridden to `display:block` with a hanging ▸ marker. Verified
  headless at 390px: zero elements overflow the viewport outside a `.tbl-scroll` on either reader.
- **Top menu bar — all chrome in ONE fixed top toolbar (v2.105.0, in `reader-theme.css`/`.js` +
  `deck-chrome.js`).** Replaces the old floating pills/FABs that covered reader content and kept popping
  back in as you scrolled (the v2.72.7 `rdr-hidechrome` auto-hide-on-scroll was **removed**). `reader-theme.js`
  now builds a fixed `#rdrChrome` bar pinned to the top: **left group** = ‹ Back / ⌂ Home / 🌙 Theme;
  **right group** = the 👩‍🏫 Teach / 🎙️ Podcast / 🔍 search controls. Home is the reader's injected `#fpslHome`
  moved into the bar (styles stripped); Back + Theme are created there. The FAB scripts mount into it:
  `reader-theme.js` exposes `window.__rdrChromeR` (right group) / `window.__rdrChromeL`, and `reader-tts.js`
  (`#rtFab`, `#rtTeachFab`) + `reader-search.js` (`#rsFab`) append into `window.__rdrChromeR || document.body`
  (so on a **deck**, where there's no bar, they stay floating — decks are handled separately, see below).
  CSS: `#rdrChrome .rdr-cbtn, #rdrChrome #rtFab/#rtTeachFab/#rsFab` normalize every control into a compact
  33px chip (2-id selectors override each FAB's own fixed-position styling); `order:` sets the visual order;
  a `@media(max-width:430px)` rule drops the Back/Home/Theme word labels to icons so all six fit one row on a
  phone (Teach + Podcast keep labels). `body.rdr-topbar` shifts the sticky `.tab-nav` down by `--rdrChromeH`
  (measured in JS, `sizeBar()`) and pads `#rdrWrap` so content clears the bar. During playback
  `body.rt-on #rdrChrome` slides the whole bar up out of the way (the docked `#rtBar` player has its own Stop).
  Reader-agnostic (FP511/FP512, both themes). **Decks (`apps/*-slides.html`) use the SAME bar via shared
  `deck-chrome.js`** (precached in `sw.js`, in `CORE_ASSETS`; loaded by every deck BEFORE `reader-tts.js` so
  `window.__rdrChromeR` exists when the Teach FAB mounts): it injects its own bar CSS, builds `#rdrChrome`,
  creates Back/Home + relocates the deck's existing `#tgl` Theme button (keeps its handler), and moves the
  deck progress bar `#prog` to ride the very top edge above the bar. Decks are **Teach-only** (Kaplan decks
  get 👩‍🏫 Teach in the right group via `reader-tts.js`; the 4 AI decks don't load `reader-tts.js`, so their
  bar is just Back/Home/Theme). This replaced the per-deck inline `deck-chrome-injected` block (the old
  bottom-left `#dkHome`/`#dkBack` pills) — all 17 decks now carry a single
  `<!-- deck-chrome-injected --><script src="../deck-chrome.js"></script>` include instead. Adding a new
  reader/deck needs no engine change (the bar auto-builds).
- **Phone-only vertical table stacking (v2.106.0, `responsive-tables.js`, shared across readers AND decks).**
  On the phone (`@media(max-width:560px)`) the horizontal `.tbl-scroll` swipe was still awkward for the
  wide comparison tables — you had to scroll sideways to see cut-off columns (the user's iPhone report).
  `responsive-tables.js` (self-contained: injects its own `<style id="rt-stack-css">` + processes tables;
  idempotent; re-runs on `load` and a `rt:rescan` event) converts every `<table>` on phone-width into a
  **stack of vertical cards** — one card per `<tbody>` row, each cell shown as a `data-rtlabel` (its
  `<thead>` column header, read from the table's own last header row) rendered as an uppercase label above
  the value; `thead` is hidden, and any wrapping `.tbl-scroll` gets `.rt-open` (overflow visible, no border).
  Wider screens keep the normal table untouched. Reader/deck-agnostic via `var(--green/--card/--muted)`
  fallbacks. **Loaded by all 20 `apps/*.html`** (18 decks via a `<script src="../responsive-tables.js">`
  before `</body>`; both readers via the injector's new `responsive-tables-injected` marker in
  `inject_reader_theme.mjs`). Precached in `sw.js` `CORE_ASSETS`. Verified headless at 390px: zero horizontal
  overflow across both readers (all tabs) + a sample of decks; every table stacked + labeled. New course
  readers/decks (FP513+) get it automatically (injector for readers; add the one `<script>` tag to a new deck).
- **Reader deep-linking:** both readers honor a URL hash (`…#annuities`) to open a
  specific tab — the Module Hub uses this. FP511 defers the initial hash open to the
  `load` event (its chart fns are defined late); FP512 opens it in `DOMContentLoaded`.
  Tab ids per module are in `TAB_MAP`. If you re-import a reader artifact, re-add the
  hash-open snippet near `activateTab('overview')` / the tab `go()` setup.
- **In-reader search** (`reader-search.js`, shared; injected by `inject_reader_theme.mjs` with its own `reader-search-injected` marker, precached in `sw.js`): a floating 🔍 opens a search panel that indexes EVERY tab + collapsible section (even hidden ones — native find-in-page can't), lists hits as **Tab › Section** + snippet, and on tap switches tab, expands the section, scrolls, and highlights. Reader-agnostic: maps sections→tabs by probing which `.active` panel contains them, and drives navigation by clicking the existing `.tab-btn`/section headers — so it works on FP511, FP512, and future readers with no per-reader code.
- **Reader read-aloud / "podcast mode"** (`reader-tts.js`, shared; injected by `inject_reader_theme.mjs` with its own `reader-tts-injected` marker, precached in `sw.js`): a floating 🎙️ Podcast FAB reads the **whole reader** aloud block-by-block via the offline Web Speech API, **flowing automatically across all tabs** (press play once, hands-free), highlighting + auto-scrolling each block and auto-expanding collapsed sections as it reaches them, with a ⏮/⏸/⏭/⏹ + speed control strip. **Resumes where you left off** (per-reader `localStorage` bookmark → FAB shows 🎧 Resume), keeps the screen awake (Wake Lock), and recovers if the OS stops speech while backgrounded. Reader-agnostic (tabs = `.tab-btn`, reading root = largest `.active` panel). A separate **👩‍🏫 Teach** FAB (`reader-teach.js`) instead speaks a **teacher's explanation** of the current tab (not verbatim) while auto-scrolling/expanding each section — pilot: FP512 » Insurance Principles. See the "Reader read-aloud" + "Teach mode" subsections under the Study engine for the full mechanics.

### Visual slide decks — native HTML, Kaplan vs AI (v2.62.0)
The **"Slide deck"** card no longer opens raw PDFs. Each course's slides are rebuilt as
**standalone responsive HTML "visual decks"** in `apps/` (`fp512-m{1..8}-kaplan-slides.html`,
`fp511-m{2,4,5,6,7}-kaplan-slides.html`, `fp511-ai-slides.html`, `fp512-ai-slides.html`,
`fp512-m{1,2}-ai-slides.html`) — mobile-first,
offline, self-contained (inline SVG charts, no CDN; only the vendored `../vendor/fonts`
Dancing-Script woff2), authored light-mode inside `#rdrWrap`. They turn the source slides'
dense text into comparison tables, stat tiles, SVG charts, colour-coded trap/tip callouts, a
styled worked-example (`.calc`), and tap-to-reveal quiz cards (`.quiz <details>`). The shared
component CSS + progress-bar/theme `<script>` live in the M3 template
(`apps/fp512-m3-kaplan-slides.html`) and are copied verbatim into each deck. **Chrome (Back / Home /
Theme) lives in the shared top menu bar built by `deck-chrome.js`** (v2.105.0 — see the "Top menu bar"
bullet in Interactive Readers above): every deck loads `<script src="../deck-chrome.js"></script>` (via
the `deck-chrome-injected` marker) which builds the fixed `#rdrChrome` top bar and relocates the deck's
inline `#tgl` Theme button into it. This replaced the old bottom-left `#dkHome`/`#dkBack` floating pills
(formerly injected by a one-off `inject_deck_chrome.mjs`). The decks pre-wrap `#rdrWrap`, so
`reader-theme.js` still bails (its own `if(#rdrWrap)return`) — `deck-chrome.js` is the deck equivalent,
and the decks keep their own theme toggle/dark-mode (synced via `cfpTheme`) instead of the reader-theme
bundle. Kaplan decks additionally load `reader-tts.js`, whose 👩‍🏫 Teach FAB mounts into the deck bar.
- **Data: `window.DECKS`** (hand-authored in `module-content.js`, OUTSIDE the sync_media
  GEN markers) = `{ COURSE: { mod: [ {src, title, kind} ] } }`, `kind ∈ 'kaplan'|'ai'`. Module 0
  = whole-course deck (shown on the Modules-tab course card via `courseSlides`). Add a deck =
  drop the `apps/*.html` + add an entry here (no engine change); also add it to `CORE_ASSETS`
  in `sw.js` (decks ARE precached — they're small HTML) and bump versions.
- **`openDeck(course,mod,idx)`** (in `src/study-home.src.html`, next to `openReaderTab`) opens
  a deck full-screen like a reader: for a module deck it sets `sessionStorage.cfpReaderReturn`
  (so the deck's back pill → `../index.html#m/COURSE/mod`), for a whole-course deck (mod 0) it
  clears it (Home → dashboard). `deckKindBadge(kind)` renders the green **KAPLAN** / purple
  **AI** pill so the two sources are always visually distinct (Module-Hub "Slide deck" card,
  quick-jump button, and course card). The old PDF path (`window.SLIDES` + `openSlides` iframe
  viewer) is now **dead code** (left defined, unreferenced) — the raw NotebookLM PDFs still
  sit in `assets/slides/` and `SLIDES` is still regenerated by `sync_media.mjs`, but nothing
  surfaces them anymore (they can be deleted later). `INFOGRAPHICS`/`VIDEO` are unchanged.
- The 13 Kaplan decks are grounded in the College for Financial Planning® (Kaplan) course
  slides (FP512 M1–M8; FP511 M2,4,5,6,7 — the user hadn't uploaded FP511 M1/M3/M8 as of
  v2.63.0); the 4 AI decks in the NotebookLM PDFs (badged AI — the M7 Kaplan deck also corrects a source HSA-limit typo
  $8,500→$8,550; a few FP511 Kaplan decks reconstructed image-only source slides from the
  published CFP Board Code, flagged inline).
- **Whole-course AI decks = audited "High-Yield Exam Review" decks (v2.74.0).** The two module-0
  AI decks (`fp511-ai-slides.html`, `fp512-ai-slides.html`) were retitled from "Full-course
  walkthrough" to **"High-yield exam review"** (DECKS titles + in-deck `<title>`/h1/`.sub`) and
  **fully audited**: every figure/rule cross-checked against the textbook-audited repo sources
  (MODCHEAT, `content/*.json`, the readers); wrong NotebookLM claims fixed (e.g. the FP512
  risk-management matrix quadrants were flat-out wrong; collateral-source-vs-indemnity;
  HIPAA LTC trigger) or removed when unverifiable (e.g. "spend 10% of income on risk
  protection", 2503(b)/(c) trust rows); high-yield gaps filled from MODCHEAT/cards (FP511
  gained a whole Domain A Code & Standards section; FP512's M2/M5/M7 placeholder sections got
  real content: HO forms, PAP, COBRA/Medicare/HSA numbers, §79/§125). Sections now carry
  exam-domain weights (FP511 = A 8% + B 15% + H 7% = 30%; FP512 = C 11%); the old "verify
  figures" footer warning now states figures were cross-checked (AI provenance badge kept).
  These decks are the exam-cram surface; the readers remain the complete deep-dive.
  **The FP512 content pass is DONE** (v2.63.0): the
  genuinely-new facts were cross-checked into the flashcards (+24) and MCQs (+8) in
  `content/fp512-textbook.*.json` and into `apps/fp512-reading.html` (M3 settlement options,
  M7 group carve-out & §79 70/85 tests, inherited-annuity taxation, punitive-damages, ACA metal
  tiers, HIPAA-qualified LTC, etc.). An equivalent FP511 content cross-check is not yet done.
