# CFP Study Lab: sync, offline, versions, gotchas

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (e14938f) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you touch sync, merging saved progress, the service worker or a release. Search first (`grep -n "word" docs/claude/sync-and-deploy.md`), then read those lines.

<!-- original lines 1581-1670 -->
## Cloud sync & mergeable memory (opt-in)
Cross-device progress sync, layered on top of the offline-first localStorage store
(the app is 100% functional offline; sync is opt-in). The **mergeable-memory core**
(`mergeState(a,b)` in `src/study-home.src.html`, exposed as `window.cfpMergeState`)
reconciles two saves field-by-field so devices combine instead of clobbering: union
seen/flags/objectives, most-recent-wins per card (`_mergeCard`), de-dupe attempts/misses
by `ts` **or content hash when ts-less**, max streak/sessions, higher mcq box. **Import**
(Backup panel) offers Merge (uses this) or Replace. The sync backend (below) reuses the
same merge. **`mergeState` must be idempotent** (`merge(x,x)` stringify-equals `x`, incl.
key set — don't synthesize keys like `lastBackup` that `a` lacks) — the gist sync reloads
when a load-time merge changes local state, so a non-idempotent merge spins the page in an
endless reload loop (the v2.23.0 ts-less-attempt + synthesized-`lastBackup` bugs; both fixed
v2.24.0/v2.25.0). As a backstop `cfp-gist-sync.js` reloads **at most once per tab session**
via a **`sessionStorage` flag** (`cfpGistReloaded`). NB it MUST be sessionStorage, not a
module variable — a module flag resets on every reload and so can't break a cross-reload
loop (that was the v2.24.0 `reloadOnce` miss). Verify idempotency by running `merge(x,x)`.

> **History — Google Drive sync removed in v2.23.0.** The original backend (`cfp-sync.js`,
> v2.15.0) synced to the Drive app-data folder via Google Identity Services (GIS). GIS
> access tokens expire ~hourly and the only silent refresh relies on a hidden-iframe read
> of the Google session cookie — which iOS blocks inside an installed standalone PWA, and
> which (after the v2.21.0 on-load auto-refresh) tripped Safari's "allow … to sign in"
> prompt on **every load**, on both iPhone and desktop. It was deleted in favor of the
> popup-free GitHub Gist backend. `cfp-sync.js` no longer exists; if you ever reintroduce
> a Google backend, do NOT auto-run a silent token request on load.

### GitHub Gist sync — popup-free (v2.22.0, sole backend since v2.23.0)
**Why it's used:** a GitHub **personal access token (classic, `gist` scope)** does NOT
expire, so sync is fully silent on every platform (no popup ever, including the installed
iPhone PWA) — unlike Google's short-lived session tokens.
- **`cfp-gist-sync.js`** (loaded after `flashcards.js`; precached in `sw.js`): stores the
  save as one file (`cfp-study-progress.json`) in a **secret gist** via the GitHub REST
  API (`https://api.github.com/gists`). The token is pasted once and kept ONLY in this
  device's `localStorage` (`cfpGistToken`; never in the repo); the gist id is cached in
  `cfpGistId`. Flow: connect (paste token) → `findGist()` (lists the user's gists and
  links to the one holding our filename, so a 2nd device with the SAME token auto-joins,
  else `createGist`) → pull+merge+push (+reload if changed). `save()` is wrapped → 5s
  debounced silent `pushOnly`; on tab-hide → `pushOnly`; on load (if connected) →
  pull+merge+push once. All silent because the PAT never expires. Reuses
  `window.cfpMergeState`. A "Create a token (gist scope)" link points at GitHub's
  prefilled token page.
- **Tradeoff to remember:** the `gist` scope is all-or-nothing (the token can read/write
  ALL the user's gists, not just ours). Acceptable for a single-user personal app; keep
  the token gist-scoped only. Token lives in `localStorage`, so a future XSS would expose
  it — the app renders no untrusted HTML, so the surface is minimal.
- **Offline-rule exception:** `cfp-gist-sync.js` (api.github.com) is the ONE served file
  allowed to contain `https://`. It only reaches the network when the user has connected
  (a token is saved), so the core app stays dependency-free/offline.

### Backup & tools panel (⋯)
The ⋯ modal (built in `build_index.mjs`'s `TOOLKIT`) holds: dark-mode toggle, **Reset all
progress**, the version stamp, and the GitHub auto-sync UI (injected by `cfp-gist-sync.js`).
The manual **Export / Import progress** buttons were **removed in v2.23.0** (redundant once
auto-sync exists; the user asked to drop them) — the merge path (`window.cfpMergeState`)
they used still exists and is now driven only by the gist sync.

## Offline / fonts / vendored assets
Everything is local — repo scan for `https://` in served files must stay empty
(the only exceptions are `cfp-sync.js` (Google Drive) and `cfp-gist-sync.js`
(GitHub gist), the opt-in cloud-sync backends — see above).
- `vendor/chart.umd.js` (Chart.js 4.5.0), `vendor/mathjax/tex-mml-svg.js`
- `vendor/fonts/dancing-script-latin-{400,700}-normal.woff2` (title font, `@font-face`)
- App body uses system fonts; title uses Dancing Script.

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
- The flashcard runner is overridden by `flashcards.js` (Term/Definition first,
  Shuffle/In-order, Auto-flip **preview**, **Again/Hard/Good/Easy grading**,
  keyboard shortcuts `Space`=flip · `1-4`=grade · `f`=flag, selectable session
  length, flag/star, and same-day session resume via `localStorage.cfpFlashSession`).
  It replaces `window.runFlash` and relies on the app globals `dueReviews,
  newCards, newRemainingToday, hardCards, filt, CARDS, shuffle, gradeCard,
  toggleFlag, go, S, save` plus `window.MODF` / `window.SESSLEN` / `moduleOf`.
  Each graded card also pushes a confidence-calibration attempt into `S.attempts`
  so flashcards show up in Analytics (Again→guess/wrong … Easy→confident/right).
- The source has an inert `MOBILE_TPL` string (old Kyle payload) containing a
  second `<style>`/`<title>` — it's not live DOM; ignore it.
- `build_index.mjs` FIXES use regex against the (minified) source — if the source
  artifact is updated, re-verify each FIX still matches (it logs a WARNING if not).
