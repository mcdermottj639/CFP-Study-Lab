# CFP Study Lab: build, cards, questions, new courses

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (e14938f) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you rebuild the app, or add or change a card, a question, a tier or a course. Search first (`grep -n "word" docs/claude/build-and-content.md`), then read those lines.

<!-- original lines 931-1162 -->
## How it's built (IMPORTANT — index.html is generated, don't hand-edit it)
`index.html` is **built** from a source artifact + overlays. Editing it directly
will be overwritten on the next build. The real sources are:

- `src/study-home.src.html` — the original app (the "CFP Study Home" artifact,
  built originally in Claude "cowork"). This is the upstream UI/engine.
- `scripts/build_index.mjs` — wraps the source into `index.html`, applying:
  1. `viewport-fit=cover`; PWA `<head>` (manifest, apple meta, icons, theme,
     early dark-mode applier)
  2. Chart.js CDN → local `vendor/chart.umd.js` (offline)
  3. A **Backup & tools** panel (⋯ top-right): export/import progress, dark-mode
     toggle, reset, version stamp (`APP_VERSION`)
  4. Service-worker registration with **auto-reload on `controllerchange`**
  5. A fresh **warm design system** (`<style id="freshUI">`): sand/terracotta
     palette, gradient accents, **Dancing Script** title, **mobile bottom tab
     bar**, plus an opt-in **warm dark mode** (`html[data-theme="dark"]`)
  6. **De-cowork FIXES**: the source had live Google-Drive/Kyle connectors that
     don't work in a deployed app. These regex-replace `moduleLinks()` to link
     directly to the local readers, no-op `loadDrive()`, drop the "Refresh from
     Drive" button and the "Push to Kyle" card (that tab is now **Settings**).
     If you re-import a newer source artifact, **check these FIXES still match.**
- `scripts/add_content.mjs add` — merges study content into `index.html`'s
  `CARDS`/`MCQ` arrays (see Content below). Run **after** build_index.

### Rebuild from scratch
```
node scripts/build_index.mjs            # reads src/study-home.src.html -> index.html
node scripts/add_content.mjs add        # merges content/ + applies fixups/replace
```
After any change, bump versions so devices update (see Versioning), commit, and
merge to `main` to deploy.

## Content pipeline (flashcards & questions)
Study content lives as JSON in `content/`, kept separate from the app so new
courses drop in without touching the engine. `add_content.mjs`:
- merges `content/*.cards.json` (`{m,d,t,f,b}`) and `content/*.mcqs.json`
  (`{m,d,t,q,o:[],a,e}`) into `index.html`'s arrays (de-duped by front/question,
  parse-validated, idempotent)
- applies `content/fixups.json` — corrections to **existing** cards matched by
  front text: `{ "f": "<front to match>", "b": "<new back>", "f2": "<new front?>" }`
- applies `content/replace.json` — literal `[{from,to}]` swaps across all fields
- `content/_audit.json` is the saved output of a past semantic review (not used at build)

### Flashcard authoring rules (STANDING — apply to ALL cards, every course)
Cards must be **atomic** so SM-2 grading and the `needwork`/`unseen`/`known` buckets
work at the right granularity (one missed term shouldn't force re-drilling a whole
cluster). The `f` (front) must be a real **question/prompt**, never a bare topic label
(no `"f":"Types of Insurance Agents"`). The "Definition first" toggle already gives the
def→term direction for free, so **do NOT author reverse-clone cards.** Decide a card's
shape by what it is:
- **Unrelated facts bundled together** (e.g. "How is ACV calculated, and what is
  subrogation?") → **split into separate atomic cards**, no list card. Test: if the two
  halves would never share one exam question, they don't share a card.
- **A term-set you must recall as a group** (contract characteristics, agent types,
  agent-authority types, contract-dispute doctrines) → **one list card** ("Name the four
  characteristics…") **+ one atomic card per term** ("What makes a contract *unilateral*?").
- **A binary / small contrast** (moral vs. morale, mutual vs. stock, pure vs. speculative,
  contributory vs. comparative) → **keep as ONE "distinguish X from Y" card.** Don't
  atomize — splitting adds friction with no learning gain.
- **A checklist of conditions/steps** (insurable-risk elements, 5 contract requirements,
  7-step RM process) → the **list card** is the primary target; only atomize an item that
  carries standalone definitional weight.

When two decks teach the same concept (the original app `CARDS` in `src/study-home.src.html`
vs. `content/*.cards.json`), **de-dupe to one keeper** — the de-dupe is by exact front text,
so differently-worded duplicates both survive unless you remove one. Policy: **content JSON is
the home**; author the reconciled atomic/list cards there and strip the duplicates out of the
source `CARDS` array. **STATUS: complete for FP511 + FP512** — every module of both courses
was reconciled this way (FP512 M1 in v2.18.0; all remaining FP511 M1–7 and FP512 M2–8 in
v2.19.0 via a 14-module author→QA agent pass). As a result **ALL FP511/FP512 flashcards now
live in `content/*.cards.json`** (the app `CARDS` array no longer contains any FP511/FP512
flashcards — only their MCQs remain in source). `content/extra.cards.json` is now empty and
`content/fixups.json` was cleared (its 3 corrections are baked into the reconciled cards).
Future courses (FP513+) should be authored atomic from the start, so this de-dupe step won't
recur — but keep applying the shape rules above.

### Card exam-likelihood tiers (`content/card-tiers.json`)
Every flashcard carries an **exam-likelihood tier** so study time can be aimed at what the CFP
Board actually tests. Data lives in **`content/card-tiers.json`**: `{ tiers: { "<exact card front
text>": 1|2|3 } }` — keyed by front text, the same key the content pipeline already de-dupes on
(all 579 fronts are unique, verified). Tiers: **1 = high yield / most likely on the Board exam**,
**2 = moderate / somewhat likely**, **3 = low yield** (course-and-textbook detail that sits outside
the Board's Principal Knowledge Topics). The file also carries `_counts` for a quick sanity check.
- **Basis:** judgment against the CFP Board **Principal Knowledge Topics + blueprint domain
  weights**, NOT an official CFP Board source — it's an informed prioritization, not an answer key.
- **Tier 3 ≠ wrong or useless.** Those cards are still faithful to the textbook and the FP511/FP512
  **course module exams still test them** — the tier only predicts the *Board* exam. Don't delete
  tier-3 cards on the strength of this file.
- **Current split (as of v2.106.0, 579 cards):** T1 238 (41.1%) · T2 233 (40.2%) · T3 108 (18.7%).
  By course — FP511: 87/93/53 (37.3/39.9/22.7%); FP512: 151/140/55 (43.6/40.5/15.9%). The
  tier-3 weight is concentrated in FP511 Domain H (Psychology, 43% tier 3 — Social Penetration
  Theory, the five named counseling schools, money-disorder vocabulary) and in FP512's Veterans
  Benefits / Business Risk / EIUL crediting-method blocks.
- **Adding a course (FP513+):** author tiers for its cards in `content/card-tiers.json`, then
  re-run `node scripts/build_card_tiers.mjs`. An **untiered card passes EVERY tier filter** by
  design, so a new course is never silently hidden from study before it has been tiered.

**Tier filter in the Study tab (v2.107.0).** The tier data is surfaced as a fourth Study-tab
picker, `#studyTier` → `window.TIERF` ∈ `all | 12 | 1 | 2 | 3` ("Skip least likely" = `12`).
- **`card-tiers.js`** (generated by **`scripts/build_card_tiers.mjs`** from `content/card-tiers.json`
  — *don't hand-edit it*) sets `window.CARDTIER` = front text → tier. Loaded after `mcq-why.js` in
  `build_index.mjs`, precached in `sw.js` `CORE_ASSETS`. The generator validates tier values and
  warns on cards with no tier / tier entries matching no card (a renamed front).
- **Engine helpers** live next to `filt()` in `src/study-home.src.html`: `cardTier(c)` (returns
  1/2/3, or **0 = untiered**), `tierOk(c)` (the filter predicate — untiered always passes), and
  `tierCounts(mod)` (per-tier counts of in-scope cards).
- **Where it bites:** `flashcards.js` `buildDeck()` applies it to **both** paths — the normal deck
  and the flagged/leech (`hard`) pool — so "tier 1 only" means the same thing everywhere. It
  composes with the course + sub-module + card-status filters. `tierPass()` falls back to keeping
  the card if `tierOk` is missing, so a failed `card-tiers.js` load can never empty the deck.
- **Tiers are authored per FLASHCARD, not per MCQ**, so `studyScopeSync()` **dims** the tier picker
  outside the `flash`/`hard` modes rather than pretending it applies to question modes. `startBtn`,
  `studyScoped()`, and `studyDomain()` all read the picker into `window.TIERF`.
- The flashcard **same-day resume key** includes the tier (alongside course/sub-module/mode/filter),
  so switching tier starts a fresh deck instead of resuming a mismatched one. The "Nothing to
  study" empty state names the active tier so a narrow filter doesn't read as "this module is empty."

Taxonomy (the `d` domain code drives analytics / exam-weight readiness):
| m | course | d | domain | weight |
|---|---|---|---|---|
| FP511 | General FP, Conduct & Psychology | A | Conduct & Regulation | 8% |
| FP511 | | B | General Principles | 15% |
| FP511 | | H | Psychology | 7% |
| FP512 | Risk, Insurance & Benefits | C | Risk Mgmt & Insurance | 11% |
| FP513 | Investment Planning | D | Investment | 17% |
| FP514 | Income Tax Planning | E | Tax | 14% |
| FP515 | Retirement | F | Retirement | 18% |
| FP516 | Estate Planning | G | Estate | 10% |

Current content: **FP511 + FP512 + FP513** (883 cards, 779 MCQs incl. 18 generated), textbook-grounded
and audited. All flashcards are atomic/list-shaped (see authoring rules above). **FP514–518 are "coming soon"** placeholders — the user has NO
textbooks for them yet and will drop each into the Google Drive `CFP` folder when
available. `MODULES`/`DOMAINS` in the source already scaffold all 8.

### PDF extraction bleed — check this when authoring MCQs (fixed v2.108.0)
The original source `MCQ` array (in `src/study-home.src.html`, NOT the content JSON) carried
**PDF text-extraction bleed** from the textbook: an explanation would end correctly, then run on
into `<page#> <module#> <Module Title> INTRODUCTION <the whole next module's intro prose>`.
**8 explanations** were affected (1,342–2,627 chars against a 155-char median) and **31 options**
had a page number glued to the end (`"A.M. Best 39"`, `"I, II, III, and IV 276"`) — **7 of those
sat on the keyed correct answer**, which made the right option visually identifiable without
knowing the material. All 39 were cleaned in v2.108.0; flashcards and question text were audited
and were clean.
- **When importing a new course (FP513+), scan for this before shipping.** Cheap detectors:
  explanation length outliers (flag > ~600 chars against the median), the markers
  `INTRODUCTION` / `LEARNING OBJECTIVE` / `After completing this module` / `This module introduces
  you`, and options matching `/[A-Za-z).’"]\s+\d{1,3}$/`. Beware two legitimate matches of that
  last pattern: `"N of 6"` (ADL-count answers) and `"…RMDs at age 73"`.
- **Editing option text is coupled to `mcq-why.js`**, which is keyed by *exact* option string —
  renaming an option without re-keying `MCQWHY` silently orphans its "why the others are wrong"
  rationale. Fix both in one pass and verify: every `MCQWHY` option key must match a real option
  (v2.108.0 verified 1,142 rationales, 0 orphaned). Question text was left untouched, so
  `mcqKey()`/`S.mcqDue` SRS history survived the cleanup.

### Case-study questions need their fact pattern (`stem`) — fixed v2.109.0
The 10 FP512 MCQs with topic **`"Insurance in the Plan"`** are the textbook's **Module 9 practice
questions** (Nicholas & Katie Madison case study, pp. 321–323) and were imported **without the case
fact pattern** (pp. 311–321). Six were therefore **unanswerable in the app** — the fire-loss question
asks you to apply the 80% coinsurance rule but never states the **$225,000 replacement value**; the
DI, medical, auto, and HSA questions were missing their benefit/deductible figures. (The user hit
this in a quiz and asked "where did you give me the home value?")
- **Fix:** `MADISON_FACTS` in `src/study-home.src.html` (immediately after the `MCQ` array) is a list
  of `[question-text-fragment, facts HTML]` pairs; each matched question gets **only the case facts it
  actually needs** as `q.stem`. `mcqRunner`'s `draw()` already renders `q.stem` in a `.casebox`, so
  the facts appear above the question in **every** mode (quiz, exam, mock, review, the exam-version
  simulators). The assignment loop **`console.warn`s if a fragment matches ≠1 question**, so a later
  edit to question text can't silently orphan a fact panel. v2.109.0 also added the same `.casebox`
  render to the **two post-hoc review blocks** (`endlessRecap` + `examResults`), which previously
  replayed a case question with no case.
- **Per-question facts, not one shared case panel** — the user studies on a phone without the
  textbook open, so each question must stand alone. The variable-annuity question needs no panel
  (its stem is self-contained) and correctly has none.
- **Do this as a `stem`, never by rewriting `q.q`.** Question text is the key for `mcq-why.js`
  rationales and for `mcqKey()`/`S.mcqDue` SRS history — editing facts into the question text would
  orphan both (see the PDF-extraction-bleed section for the same coupling on option text).
  `mcqFresh()` preserves `stem` (`Object.assign({},q,v)`), so generator-backed items are fine too.
- **Provenance: verbatim from the textbook.** Source = **`FP512 Module 9 Case Study.pdf`** in Drive
  `CFP → Textbooks` (id `1-GPti33iyFkJWL1Hw19VSwraIxF5cQQV`), which the user split out because the
  case is unreachable otherwise: it sits **after** Module 8, so no "Modules 5-8" file contains it
  (they stop at p. 309), `read_file_content` caps at ~375k chars (~p. 296), and
  `download_file_content` on the 7.7 MB full textbook kills the Drive MCP session.
  **The $225,000 replacement value is footnote 3 to the Statement of Financial Position (p. 320)**,
  not the insurance narrative — that's why it never made it into the imported questions.
- **Two facts an earlier reconstruction got wrong**, both corrected against the real case: Nicholas
  is **not** the sole earner (salary $70,000; Katie is returning to part-time work at a projected
  $50,000), and the **$2,500 is the family maximum out-of-pocket**, not a family deductible (the
  textbook's own HSA answer key conflates the two as "$500 per person × 5"; the keyed answer is
  unaffected, since a $500 per-person deductible is plainly below the HDHP minimum either way).
- **The Madison case runs through FP511–FP516** ("presented in all six education courses", p. 312),
  each course asking about its own subject matter. So **FP513+ will import their own Madison question
  sets** — expect the same missing-fact pattern and attach facts the same way from the same PDF.
- **When importing a new course, check for orphaned case questions**: any MCQ whose stem refers to a
  named family/entity ("the Madisons'", "his policy", "their plan") or whose explanation introduces a
  figure absent from the question text is missing its case. Attach the facts as a `stem`, or put the
  item in `SCENARIOS` (which carries a per-set `stem` natively).

### Per-module filtering (sub-modules within a course)
The Study tab can filter flashcards & quizzes down to a single **module within a
course** (e.g. "FP512 → Module 4 — Annuities"), in addition to the whole-course
filter. How it works (all in `src/study-home.src.html`, defined next to `MODULES`):
- `MODMETA` — `{ course: { moduleNumber: "Module name" } }`, mirroring the 8-module
  maps in the Interactive Readers' "Course Scope & Module Map" tables.
- `TOPIC_MOD` — `{ course: { "<topic t>": moduleNumber } }`. A card/MCQ's module is
  derived from its `t` (topic) via `moduleOf(x)` (0 = unmapped). **The data has no
  module field** — this topic→module lookup is the only thing that assigns modules,
  so it must cover BOTH the fine-grained `content/*.json` topics AND the coarse
  module-level topics shipped by the original app cards (e.g. "Life Insurance").
- `window.MODF` holds the active sub-module ("ALL" or a number); `filt()` and
  `runFlash()` (and `flashcards.js`'s deck builder) honor it. The `#studyModuleNum`
  `<select>` is populated by `fillModuleNumSelect()` and only lists modules that
  actually have content; it resets to "All modules" when the course changes.
- Validate coverage after editing: every card/MCQ topic should map (generic
  "FP511 textbook" MCQs are intentionally left unmapped → "All modules" only).

### Adding a new course (the standard request)
1. User puts the new course's textbook in their Drive `CFP` folder.
2. Generate `content/fp51X.cards.json` + `fp51X.mcqs.json` grounded ONLY in that
   textbook (tag with the right `m`/`d` from the table). Past method: download the
   PDFs from Drive (MCP `Google_Drive`), decode base64 to disk, read with the Read
   tool, author concise exam-focused Q&A. Quality > quantity; flag anything uncertain.
3. **Create a matching Interactive Reader** for the course (the user wants one per
   course) and run `node scripts/inject_reader_theme.mjs apps/fp51X-reading.html`.
   Link it from `moduleLinks()` in `build_index.mjs`.
4. **Add the course to the per-module filter:** in `src/study-home.src.html` add a
   `MODMETA.FP51X` entry (module names = the reader's module map) and `TOPIC_MOD.FP51X`
   mapping every topic you used to its module number. Without this the new course's
   flashcards/quizzes won't be filterable by module (they'd all be "unmapped").
5. `node scripts/add_content.mjs add`, bump versions, deploy.
6. **Add Module Hub content** for the course in `module-content.js` (`MODOBJ`,
   `MODSYN`, optional `MODEX`, plus `TAB_MAP.FP51X` and `READER_MAP.FP51X`). See
   the Module Hub section below.
