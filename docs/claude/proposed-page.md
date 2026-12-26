# CLAUDE.md — CFP Study Home

Context for future sessions. Read this before changing anything.

This page holds what every job needs. The whole old file is in `docs/claude/`, moved word for word on December 24, 2026. The table at the end says which notes file to open for which job.
New release notes go in the notes files: at the top of `docs/claude/release-log.md`, not on this page.

> **Keep this file current.** Whenever you change the architecture, build pipeline,
> data model, content taxonomy, or add a feature/course, update the relevant
> section here in the SAME change (and bump the version example below if you
> shipped). Future sessions rely on this file being accurate — don't wait to be asked.

> **STANDING RULE — fix what's cheap to fix.** The user's instruction: *"Fix any issue
> that's easily fixable always."* If you notice a small, low-risk defect while working —
> a missing dark-mode override, a contrast or overflow problem, a stale comment, a broken
> link — just fix it in the same change and say so, rather than reporting it and waiting.
> This does NOT extend to risky or wide-reaching edits (schema/data migrations, deleting
> content, rewriting a subsystem, changing the brand palette) — flag those instead.

## What this is
An installable, **fully offline** Progressive Web App (PWA) to study for the
CFP® exam, deployed on GitHub Pages. One single app — no separate sub-apps in
the UI — plus three long-form **Interactive Readers** reachable from the Modules tab.

- **Live URL:** https://mcdermottj639.github.io/CFP-Study-Lab/
- **Repo:** `mcdermottj639/CFP-Study-Lab` (public — required for free GitHub Pages)
- **Releases** go through review and deploy from `main`.
- The app is **standalone/offline**: no external CDNs, no analytics, no backend.
  Progress is saved per-device in `localStorage` key `cfpStudyHome.v1`.

## Rules that never leave this page

### Textbook, Kaplan and private data (the repo is public)

- **Never commit the PDF or extracted text** (repo is public). Verbatim-overlap check: `FP513_SRC=<private dir> python3 content/fp513/validate.py mN` (rejects any 12-word run from the book).
- Module 9 is an ORIGINAL case (Calloway family) — never import the textbook's Madison case or practice questions.
- **Kaplan question text lives only in the user's saved progress/gist — never commit it** (repo is public); when Jack hands over an export, write NEW original questions on the weak topics (same rule as the FP513 build).
- Search yardstick: ORIGINAL paste-style questions (never Kaplan/textbook wording — the repo is public; a test checks none is in the bank).
- Saved-search review: The browser has write-only access through `public.cfp_submit_review`. Keep the sync ID, credential and question text out of the repository.
- Sync: The token is pasted once and kept ONLY in this device's `localStorage` (`cfpGistToken`; never in the repo). keep the token gist-scoped only.
- **Offline-rule exception:** `cfp-gist-sync.js` (api.github.com) is the ONE served file allowed to contain `https://`.
- never hot-link Drive.
- No private data belongs in these files. (`study-data.js`, `study-studio.js`)

### Study content and scoring

- Never silently generate financial rules or missing courses.
- `mergeState` must be idempotent: `merge(x,x)` stringify-equals `x`. Anything that touches saved progress has to keep that.
- history is never deleted.
- Practice heuristics only — **never a pass probability**; nothing is auto-passed or locked.
- Checklist coverage is **self-assessment**, never automated grading, exam accuracy, or evidence of mastery.
- **Do this as a `stem`, never by rewriting `q.q`.** Question text is the key for `mcq-why.js` rationales and for `mcqKey()`/`S.mcqDue` SRS history (case-study facts)
- Studio activity: These are not part of `cfpStudyHome.v1`, cloud sync, course reset, Friday review, official scores or scheduling.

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
> ground from). This applies to ALL future courses (FP513+).

### The nightly labs

- **Search lab** Works ONLY on branch **`lab/search`** (never `main`; Pages deploys from `main` only). Its log is `lab/SEARCH-LAB.md` on that branch. **Nothing reaches `main` until Jack says "ship" in a chat** — then a chat merges `lab/search` by PR with a version bump.

## How it's built (IMPORTANT — index.html is generated, don't hand-edit it)
`index.html` is **built** from a source artifact + overlays. Editing it directly
will be overwritten on the next build. The real sources are:

The overlays it applies are listed in `docs/claude/build-and-content.md`.

### Rebuild from scratch
```
node scripts/build_index.mjs            # reads src/study-home.src.html -> index.html
node scripts/add_content.mjs add        # merges content/ + applies fixups/replace
```
After any change, bump versions so devices update (see Versioning), commit, and
merge to `main` to deploy.

## Service worker / versioning / deploy
- `sw.js` `VERSION` and `build_index.mjs` `APP_VERSION` should be bumped together
  (current: `v2.122.0`) on every shippable change so installed apps auto-update
  (install does a `cache: 'reload'` fetch; page reloads on `controllerchange`).
- `sw.js` precaches `CORE_ASSETS` (index, manifest, apps/readers, vendor, icons,
  theme files). Add new shipped assets there.
- Deploy = push to `main` → `.github/workflows/deploy-pages.yml` (GitHub Pages via
  Actions) auto-deploys. Repo must stay public; Pages source = "GitHub Actions".
- Standard flow: work on the working branch, then `git checkout main`, merge
  `--no-ff`, push main, checkout back. Retry pushes with backoff on network errors.

## Gotchas
- **Never hand-edit `index.html`** — change `src/`, `content/`, or `scripts/` and rebuild.
- `build_index.mjs` FIXES use regex against the (minified) source — if the source
  artifact is updated, re-verify each FIX still matches (it logs a WARNING if not).

## Testing

- `node --test tests/*.test.cjs`, the existing `tests/duo-browser.cjs` and `tests/studio-browser.cjs`. The latter uses an isolated browser, synthetic records, an ephemeral local HTTP server and the actual service worker. Set PLAYWRIGHT_MODULE and PLAYWRIGHT_CHROMIUM_EXECUTABLE when installed externally.
- Run `node --test tests/*.test.cjs` with jsdom 26, then the Studio and Duo browser suites with Playwright. Check a cold offline reader, back navigation, printed totals and the right-side status area.

## Where things are

| Part | Files |
|---|---|
| App shell and engine | `src/study-home.src.html` (source), `index.html` (built), `flashcards.js`, `sw.js` |
| Studio and Today | `study-*.js`, `study-*.css`, `study-studio.html`, `today-glance.*` |
| FP513 | `fp513-*.js`, `content/fp513/` |
| Coach | `coach*.js`, `coach.css` |
| Search | `cfp-search-core.js`, `cfp-search.js`, `reader-search.js` |
| Cards, questions, tiers | `content/*.json`, `card-tiers.js`, `mcq-why*.js`, `module-content.js` |
| Readers and decks | `apps/`, `reader-*.js`, `deck-*.js` |
| iPhone Duo | `duo.js`, `duo.css` |
| Sync | `cfp-gist-sync.js`, `cfp-review-sync.js`, `sql/` |
| Build scripts, media | `scripts/`, `assets/` |

## Which notes file to open

| Before you | Open |
|---|---|
| Rebuild the app, or add or change a card, a question, a tier or a course | `docs/claude/build-and-content.md` (authoring rules, stems, adding a course) |
| Touch FP513, its calculators or its Today page | `docs/claude/fp513.md` |
| Touch the coach, card scheduling, study modes, simulators, readiness or the schedule | `docs/claude/study-engine.md` |
| Touch a reader, a cheat sheet, a slide deck or the Module Hub | `docs/claude/readers-and-modules.md` |
| Touch speech | `docs/claude/read-aloud.md` |
| Add or remove a picture, audio, video, an EPUB or an icon | `docs/claude/media.md` (storage budget: compress audio before committing) |
| Change colors, type or dark mode | `docs/claude/look.md` |
| Touch sync, saved progress, the service worker or a release | `docs/claude/sync-and-deploy.md` |
| Touch the Duo, Studio, Search or saved questions, or ask why something is the way it is | `docs/claude/release-log.md` (search by version, file or feature) |
| Want the old top of this page | `docs/claude/overview.md` |

`docs/claude/MIGRATION.json` lists every moved block with its hash, and `tests/claude-docs.test.cjs` checks them.
