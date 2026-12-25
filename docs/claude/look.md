# CFP Study Lab: how it looks

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (e14938f) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you change colors, type or dark mode. Search first (`grep -n "word" docs/claude/look.md`), then read those lines.

<!-- original lines 716-785 -->
### Classical restyle — the editorial layer (v2.112.0)
The app's look was moved from soft "product UI" (gradients, pill tabs, big radii, drop
shadows) to a **printed-page language**: flat warm paper, 2px rules instead of boxes, serif
figures with tabular numerals, uppercase letterspaced kickers, and justified prose. Built from
a Claude Design "CFP Study Redesign — Classical" mock.
- **Where it lives:** ONE block at the very END of `FRESH_UI` in `scripts/build_index.mjs`,
  marked `CLASSICAL — editorial restyle`. It is **purely additive** — it is appended last and
  overrides the rules above without deleting any of them, so **deleting that one block returns
  the app to the previous look**. No markup, content JSON, or engine JS was touched (verified:
  the rebuilt `index.html` diff was **152 added lines, 0 deleted**, all CSS).
- **The palette was deliberately NOT changed.** The design's own colours were rejected; every
  existing token (`--bg`/`--card`/`--ink`/`--muted`/`--line`/`--brand`/`--good`/`--warn`/`--bad`
  and the whole warm dark mode) is reused unchanged. The block adds only **`--serif`**
  (`ui-serif`/Iowan Old Style/Georgia stack — system fonts, so no new vendored asset and the
  offline rule holds), **`--rule`** (a firmer draw of `--line`: `#d9c9ae` light / `#4a3b2e` dark)
  and **`--rad`** (6px, near-square).
- **h1 stays Dancing Script** — it's the brand and the app icon; a script display face over a
  serif body is a traditional editorial pairing. `h2`/`h3`, `.kpi` and `.flash` take the serif.
- **`.sub` became the kicker** (11px, uppercase, .13em tracking). Two exceptions are carved out
  because they are sentences, not labels: `#appHeader .sub` and `h2+.sub` (the Module-map line).
  **If you add a `.sub` that is prose, put it directly after an `h1`/`h2` or it will uppercase.**
- **Desktop nav is a ruled masthead** (serif tabs, accent underline on active); the **mobile
  bottom icon bar is preserved** — the emoji `::before` icons are hidden on desktop only and
  restored in the block's own `max-width:780px` query. `.tabs` keeps an opaque background
  because it is `position:sticky`.
- **The mobile bar MUST re-declare `margin:0` (v2.112.1).** The Classical block's desktop
  `.tabs` rule sets `margin:12px 0 20px` and sits **later in the file** than freshUI's earlier
  `@media(max-width:780px)` block (media queries carry no extra priority — same specificity, so
  source order decides), so it wins at phone width too. On a `position:fixed;bottom:0` bar a
  `margin-bottom` **lifts it off the bottom edge** and page content scrolls visibly through the
  gap underneath. Shipped broken in v2.112.0; fixed by adding `margin:0` to the block's own
  mobile `.tabs` rule. **Any property the desktop `.tabs` rule sets must be re-declared in the
  mobile one**, not just the ones that look mobile-specific.
- **Gotchas for future edits:** `.kpi` needs `background:none!important` +
  `-webkit-text-fill-color:currentColor!important` to undo the old gradient text-clip;
  `.bar>i` and `.expl` need `!important` to beat rules written earlier in the file; `.pill`
  is left unbordered so inline status colours survive (inline style wins over the sheet).
- **Three pre-existing defects were fixed in the same pass** (standing rule): the phone
  overflow on the Study tab (`.row` was a flex item at `min-width:auto`, so the widest
  `<select>`'s intrinsic width pushed it past the card — 3px before, 6px once borders went to
  2px; fixed with `.row,.row>*{min-width:0}` + `max-width:100%` on fields), three `.pill`s
  carrying an inline cold blue-grey (`#eef0f6`/`#f0f2f8`) left over from the original blue
  design system, and the **Today's focus banner** (`renderTodayFocus`, v2.95.0) which hardcoded
  `background:#f4ecdf` with no dark counterpart and so rendered as a bright cream panel with
  its headline text invisible in dark mode.
- **Verification harness worth re-running after any style change:** a headless pass over all
  five tabs × light/dark that asserts (a) zero horizontal overflow at 390px and 1200px,
  (b) zero console errors, (c) **no element with a light computed background AND light computed
  text** (the light-on-light detector that found the focus-banner bug), and (d) a functional
  smoke test — flashcard flip + SM-2 grade writes `S.cards`, quiz option click renders `.expl`
  and logs an attempt, `#m/FP512/1` opens the Module Hub, `openCheatSheet` opens. Runtime data
  counts are asserted too (579 cards / 421 MCQs / 8 scenarios / 32 MCQ generators / 579 tiers).

### Dark-mode overrides for late-added surfaces (v2.111.0)
The freshUI dark palette in `build_index.mjs` overrides each hardcoded light background
individually, so **any surface added to `src/study-home.src.html` after that palette was written
stays a bright panel in dark mode unless you add a matching override.** Four had drifted:
`.whynot` (+ `.wn-h`/`.wn-you`), `.casebox`, `.tts-btn` (+`:hover`), and `.btn.ghost`. All now have
warm-dark counterparts next to the existing `html[data-theme="dark"] .expl` rule. Measured contrast
after the fix: 7.3–13.8 in dark, 4.7–15.5 in light.
- **When you add a styled surface, add its dark rule in the same change.** To audit, scan the
  source `<style>` block for `background:#<light hex>` and check each selector has an
  `html[data-theme="dark"]` counterpart in `build_index.mjs`.
- The study scope bar `#studyBar` is deliberately **opaque `var(--card)`**, not translucent —
  content scrolls under it and bled through at 8% alpha.
- **Known, deliberately not changed:** `.tts-btn`/`.btn.ghost` are brand-orange on white in light
  mode (contrast 3.85, under AA for 12.5px text). That's the app-wide `--brand` on a light surface,
  not a local defect — fixing it means darkening the brand colour everywhere, so it needs a
  design decision rather than a drive-by fix.
