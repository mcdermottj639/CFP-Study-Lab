# CFP Study Lab: read-aloud, podcast and Teach mode

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (e14938f) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you touch any speech or the scripts it reads. Search first (`grep -n "word" docs/claude/read-aloud.md`), then read those lines.

<!-- original lines 463-683 -->
### Read-aloud answer explanations (TTS, v2.52.0)
Every MCQ answer explanation carries a **🔊 Listen** button that reads the explanation
aloud using the browser's built-in **Web Speech API** (`speechSynthesis` +
`SpeechSynthesisUtterance`) — the OS's own voices, so it's **fully offline, no vendored
asset, no CDN, no `https://`** (doesn't violate the offline rule). Helpers live in
`src/study-home.src.html` just above `mcqRunner`: `ttsSupported()`, `ttsPlain(html)`
(strips tags/entities to plain text via a scratch `<div>`), `ttsStop()`, `ttsSpeak(el)`
(toggle: tapping the active button stops; only one utterance plays at a time via
`window._ttsBtn`), and `ttsBtn(html,label)` which returns the button markup (empty string
where TTS is unsupported, so it degrades gracefully). `ttsBtn(q.e)` is spliced into all
three explanation render points in `mcqRunner`: the instant-feedback reveal (`_pick`, v2.96.0), the
endless-quiz recap review, and the scored-exam results review. Speech is cancelled on
navigation — `_next`, exam-advance (`_pick`), `_endQuiz`, and `go()` all call `ttsStop()`
so audio never bleeds across questions/tabs. Button styles = `.tts-btn` (pill, filled while
`.speaking`) in the source `<style>` block.

**Voice selection (v2.54.0, corrected v2.57.0).** `ttsPickVoice()` (source, next to the TTS helpers)
honors **only an explicit pick** in `localStorage.cfpTtsVoice`; with no pick it returns `null` and
`ttsSpeak` leaves `u.voice` **unset**, so the OS uses its own default voice. `reader-tts.js` mirrors
this (`pickVoice()`). **Why not auto-pick "the best" voice? (the v2.54–2.56 bug)** iOS **hides the
Siri voices (Voice 1–5) from web pages** and **doesn't expose the "(Enhanced)/(Premium)" labels** —
`getVoices()` just lists plain names like "Ava". Crucially, **force-setting** a `getVoices()` entry on
iOS often selects the low-quality *compact* rendition, whereas leaving `voice` unset uses the
**enhanced/premium voice the user set as their device default**. So the old auto-rank
(`ttsScoreVoice`) actively made every surface robotic while the ⋯-picker *preview* (which set no
voice) sounded right — the reported symptom. Fix: **"Automatic" = device default (no `u.voice`)**; the
explicit list is mainly for desktop. The **⋯ Backup & tools panel** picker (`#cfpTkVoice` + ▶︎ preview,
writes `cfpTtsVoice`; repopulates on `voiceschanged` + modal open) leads with "Automatic (device
default) — recommended" and tells iOS users to set their default in Settings → Accessibility → Spoken
Content → Voices → English.

**Read-aloud is spread across the whole app (v2.53.0)** using the same helpers. `ttsRow(html,label)`
(next to `ttsBtn`) wraps a Listen button in a spaced row (empty string where unsupported):
- **Flashcards** (`flashcards.js`) — a 🔊 Listen on the card face reads the **question** (front),
  and after flip a "🔊 Read answer" reads the back. Buttons live in `#flashctrl` (OUTSIDE
  `#flashface`) so tapping them doesn't also flip the card. `draw()`/`flip()` call `ttsHalt()`
  (thin wrapper over `window.ttsStop`) so audio stops on card change / flip. This is the
  hands-free drilling path.
- **Module Hub** (`renderModuleHub`) — `ttsRow` on **Learning objectives** (reads all objs),
  **How it connects** (`MODSYN`), and the **Worked example** (`MODEX`).
- **Exam cheat sheet** (`openCheatSheet`) — a toolbar 🔊 Listen reads the prose parts
  (`MODCHEAT` mustKnow + traps + tips; key-numbers/term tables are skipped as they read poorly).
  `closeCheatSheet()` calls `ttsStop()`.
- **Quick references** (`runKeys`/`runTips` via `openRefOverlay(html, readable)`) — pass a plain-text
  `readable` string to get a toolbar Listen (Key numbers and Exam tips & traps).

### Reader read-aloud — "podcast mode" (TTS, v2.53.0; whole-reader flowing + resume v2.71.0)
`reader-tts.js` (shared, injected after `reader-theme.js`/`reader-search.js` by
`inject_reader_theme.mjs` with its own `reader-tts-injected` marker; precached in `sw.js`;
in `CORE_ASSETS`) adds a floating **🎙️ Podcast** FAB (right side, stacked above the 🔍 search FAB)
that reads the reader aloud via `speechSynthesis` — fully offline, OS voices, no vendored
asset. It highlights (`.rt-hi`) + auto-scrolls each block and **auto-expands a collapsed section**
when it reaches text inside it (clicks the `.collapsible-header`/`.ch`).

**Podcast: whole-reader flowing + resume-where-you-left-off (v2.71.0).** The FAB was reworked from
"read the active tab" into a **podcast that plays the whole reader top-to-bottom, flowing across every
tab automatically** — press play once, put the phone down. `buildPlaylist()` clicks through **all**
`.tab-btn`s and `collect()`s each into ONE flat `playlist` of `{el,text,tab,tabLabel}` in document
order; because `tab.click()` switches tabs synchronously with no repaint (same trick
`reader-search.js` uses) this pre-collect causes **no visible flicker** and restores the originally-
active tab at the end. Playback walks the flat list; `focusTab(unit)` switches the active tab only
when a block lives on a different tab. **A manual tab tap JUMPS playback to that tab** (`jumpToTab` →
first playlist entry on that tab) rather than stopping — you navigate the audio by tapping tabs
(v2.72.5); our own auto-advance switches are ignored (guarded by an `autoSwitch` flag). Use the bar's
⏹ to stop.
- **Resume.** Position is bookmarked in `localStorage['cfpPodcast:'+<reader file>]` (per reader) on
  every block, on pause, on stop, and on `visibilitychange`-hidden — `{pos, txt(first 40 chars), n(playlist
  length)}`. `start()` resumes from the bookmark only if `n` still matches the current playlist length
  **and** the block text still matches (else falls back to the top). The FAB reads **🎧 Resume** when a
  bookmark with `pos>0` exists, else **🎙️ Podcast** (`reflectFab()`); **⏹ Stop** while playing.
  Reaching the end (`finish()`) **clears** the bookmark; a manual `stop()` **keeps** it so Resume works.
- **Screen stays awake** while playing via the Wake Lock API (`requestWake()`/`releaseWake()`, silent
  no-op where unsupported) so a hands-free listen isn't cut short by the display sleeping. Re-acquired
  on `visibilitychange`-visible.
- **Background recovery.** The OS may kill speech when the screen locks / tab is hidden (iOS does).
  On `visibilitychange`-visible, if we should be talking but aren't (`!sp.speaking && !sp.pending`) it
  **re-speaks the current block** so you never lose your place. (True lock-screen playback isn't
  possible with the Web Speech API without a vendored audio asset, which the offline rule forbids.)
- `onerror` advances via a 60 ms `setTimeout` (like `onend`'s `GAP`), `gen`-guarded — so a fast error
  chain over the now-hundreds-of-blocks playlist can't recurse synchronously deep enough to blow the
  stack. Double-tap-to-start and the ¶ counter operate over the whole-reader playlist (the counter
  shows `<tab label> · ¶ pos/total`).

### Reader "Teach mode" — a teacher talks you through it (TTS, v2.72.0)
Distinct from the verbatim podcast: **Teach mode** speaks a **conversational teacher's script** (the
"why," the plain-English version, the gotchas) while the reader **auto-scrolls to and expands the
section being taught** — "a teacher walking you through it as you scan," which the literal read-aloud
isn't. Same offline OS voice; different *words*. Built as a second mode inside the SAME player
(`reader-tts.js`) so it reuses the docked bar, pause/resume, speed, wake lock, and background recovery.
- **Content lives in `reader-teach.js`** (shared; injected BEFORE `reader-tts.js` by
  `inject_reader_theme.mjs`'s pattern with its own `reader-teach-injected` marker — currently injected
  via a one-off perl edit, add it to the injector if re-importing a reader; precached in `sw.js`, in
  `CORE_ASSETS`): `window.READER_TEACH[<reader file>][<tab data-tab>] = [ {at, say}, … ]`. `at` = a
  substring matched (case-insensitive) against a section header (`.collapsible-header`/`.ch`/`h1-4`) in
  that tab's panel; `say` = the narration. **Grounded strictly in the reader's own textbook-verified
  content** (the CLAUDE.md standing rule permits grounding from the audited reader). Add a tab/course =
  add an entry here, **no engine change**.
- **Player mechanics.** A second **👩‍🏫 Teach** FAB (`#rtTeachFab`, purple, stacked above the 🎙️ Podcast
  FAB) shows whenever the reader has any narration (`readerHasTeach()`; hidden while playing).
  **Whole-reader walkthrough (v2.72.3):** `start('teach')` builds a playlist across **every** tab in order
  (`buildTeachPlaylist` clicks through all tabs synchronously like `buildPlaylist`, restoring the active
  tab — no flicker), so teach **flows tab to tab start-to-finish** just like the read podcast (playback
  auto-switches tabs via `focusTab`). It **starts at the tab you're currently on** and plays to the end
  (from the first tab = the whole reader; resume-bookmark overrides). Each `{at,say}` → an anchor element +
  entries for the script grouped into **flowing multi-sentence chunks** (`chunkSay`, ≤260 chars — engine
  carries intonation across sentences instead of hard-stopping, the v2.72.1 "less stiff" fix; under iOS's
  long-utterance cut-off), all sharing the anchor. `reveal()` expands a collapsed section header
  (class-based: FP512 `.collapsed`, FP511 `.closed`; clicks only when actually collapsed) and, via
  `lastRevealEl`, **scrolls once per section** instead of re-yanking on every sentence.
- **Reposition mid-lesson (v2.72.5).** While playing, tapping a **tab** jumps the teacher to that tab
  (`jumpToTab`), and **double-tapping a section** jumps to that section's narration (`teachIndexForNode`
  maps the tapped node → its section header → the teach entry anchored to it). Read mode's double-tap
  starts the verbatim read from the tapped word instead (only when not already teaching).
- **Two independent whole-reader bookmarks.** `bmKey()` switches by mode: read = `cfpPodcast:<file>`,
  teach = `cfpTeach:<file>` (both per reader now that teach also flows across the whole reader). Each FAB
  reflects its own Resume state (`reflectFab`/`updateTeachFab`): 🎧 Resume / 👩‍🏫 Resume lesson. Reaching
  the end clears that mode's bookmark; a manual stop keeps it. Double-tap-to-start always forces `mode='read'`.
- **STATUS: complete + coverage-audited for FP511 + FP512.** Every tab of both readers is authored —
  **FP511: 9 tabs / 42 sections; FP512: 11 tabs / 52 sections; ~28k words total** — each grounded strictly
  in that tab's own extracted reader text and matching the pilot voice, with **every anchor runtime-verified**
  against a real section header (`.collapsible-header`/`.ch`). Built in two passes: (1) a per-tab authoring
  pass (one subagent per tab; shared brief + a `scratch_tabs.json` extraction of each tab's headers+text),
  then (2) a **coverage-audit pass** where an agent per reader compared each tab's narration against its
  full reader text and flagged untaught material, and a per-gap-tab expansion pass folded those items into
  the right sections (e.g. FP512 principles gained the Paul v. Virginia → US v. Southeastern Underwriters →
  McCarran-Ferguson case chain; FP511 statements gained the whole mortgage/leasing block; plus QLAC caps,
  Medigap K/L, HRA variants, LTC deduction limits, the 5 unnamed cognitive biases, FCBA, etc.). Assembled +
  anchor-validated + runtime-smoke-tested (all 20 tabs play, anchors resolve, no errors) by a scratch
  harness. To revise a tab, edit its entries in `reader-teach.js`. **When adding a new course reader
  (FP513+), author Teach narration for its tabs the same way (author pass, then coverage audit).**

### Teach mode on the per-module Kaplan slide decks (TTS, v2.75.0; all 13 decks v2.76.0)
The same 👩‍🏫 Teach walkthrough now runs on the **per-module Kaplan visual decks**
(`apps/fp5XX-mN-kaplan-slides.html`), not just the readers — the user wanted a teacher to talk them
through a specific module's deck (the verbatim Podcast stays a reader-only thing they listen to for the
whole course). Decks are **Teach-ONLY** (a visual deck of stat tiles/tables reads poorly aloud, so no
🎙️ Podcast FAB is shown).
- **Engine reuse, not a fork.** `reader-tts.js` was generalized: a deck is a single vertical-scroll page
  with **no `.tab-btn` and no collapsibles** (it wraps its content in `#rdrWrap` and carries its own inline
  Home/Back/Theme chrome). The engine now detects a deck — `isDeck = no .tab-btn && #rdrWrap present &&
  window.DECK_TEACH[FILE] has entries` — and if so runs teach over a **flat, tab-less playlist**
  (`buildDeckTeachPlaylist`) instead of the tab-flowing reader playlists. It reuses the whole shared player
  (docked bar, speed, resume bookmark `cfpTeach:<deck file>`, wake lock, background recovery, ☰ Contents,
  scroll+highlight). `body.rt-deck` drops the Teach FAB to the base slot (no Podcast FAB beneath it) and the
  `body.rt-on` hide-rule also hides the decks' `#dkHome`/`#dkBack`/`#tgl` while the bar is up. Double-tap a
  slide → start/reposition the teacher there (`deckTeachIndexForNode` maps a tapped node → its `.slide`/`.sect`
  heading anchor). If a deck has no `DECK_TEACH` entry the engine early-returns (harmless), so the two script
  tags can sit in any deck safely.
- **Content lives in `deck-teach.js`** (shared; **flat** per-deck list, unlike the reader's tab-keyed
  `READER_TEACH`): `window.DECK_TEACH[<deck file>] = [ {at, say}, … ]` in **slide order**, where `at` matches a
  substring of a deck heading (`.sect h2` / `.slide h3`, case-insensitive) and `say` is the narration
  (chunked at playback into flowing multi-sentence utterances). Grounded strictly in that deck's own
  Kaplan-sourced/audited slide content, matching the reader Teach voice. Precached in `sw.js`
  (`CORE_ASSETS`); each teachable deck loads `../deck-teach.js` then `../reader-tts.js` before `</body>`.
- **STATUS: complete — all 13 Kaplan per-module decks** (FP512 M1–M8 + FP511 M2,4,5,6,7). **352 `{at,say}`
  entries** total (each deck = its LO-section intros + one per slide; quiz sections skipped), grounded
  strictly in each deck's own Kaplan-sourced/audited slides and matching the pilot voice. Authored by one
  grounded author per deck (each read only its own deck + a pre-extracted heading brief), then a single
  verification gate confirmed **every anchor resolves to a real heading, in document order, across all 12**
  (`scratchpad/assemble.mjs`), and a headless pass smoke-tested a sample (Teach FAB shows, no Podcast FAB,
  chunks flow, zero console errors). Each deck loads `../deck-teach.js` + `../reader-tts.js` before
  `</body>`. To add a new course's decks (FP513+): author a flat `DECK_TEACH` list against that deck's slide
  headings, add the two `<script>` tags — no engine change. (The whole-course AI decks are intentionally
  left Teach-free.)

**Docked player bar + no-clutter layout (v2.60.0).** `#rtBar` is a **full-width bar docked at the
bottom** (not a centered pill — it was colliding with Home/Theme/search). `showBar(on)` toggles it,
sets `body.rt-on`, and while playing **hides the 🎧 `#rtFab` + 🔍 `#rsFab`** AND the
`#fpslHome`/`#rdrTheme`/`#rdrBack` pills (v2.72.7 — they used to be *lifted above* the bar but covered
content just above it; the bar has its own Stop, and nav returns after stopping). The bar has a
**☰ Contents** button (v2.72.6), ⏮ ⏭ prev/next, ⏸/▶ pause,
⏹ stop, a **reading-speed button** (`.rt-speed`, v2.58.0 — taps cycle `RATES` = 0.8/1/1.25/1.5/1.75/2×,
persisted in `localStorage.cfpTtsRate`), and a `¶ n/total` counter.
**Contents / table of contents (v2.72.6).** The ☰ button opens `#rtToc`, a bottom-sheet overlay listing
every **tab → section** for the current playlist (`buildTOC`): a group row per tab + a jumpable row per
section (teach = each distinct anchor; read = each `.collapsible-header`/`.ch` block), the current
section marked **▶ now** (`.rt-toc-cur`, auto-scrolled into view). Tapping a section `jump()`s playback
there and closes; backdrop/✕/Esc close. Labels come from `tocLabel()` (strips toggle glyphs + trailing
EXAM). Reader-agnostic — derived entirely from the playlist, so it works in both modes on any reader.
**Natural pacing (v2.60.0).** `u.rate = RATE_BASE(0.95) × rate` (so "1×" is an unhurried default, not
the old rushed 1.0); each block's text gets a sentence-final period (`sentence()`) so blocks don't run
together; and a **light gap** (`gapMs()` — 150 ms read / 70 ms teach, v2.72.1; was a fixed 220 ms that
read halting/stiff) is inserted between blocks on natural advance (a `setTimeout` inside `onend`,
re-checking the `gen`/`paused` guard) — a human breath instead of a continuous rush. Reader-agnostic: the reading root
is the largest `.active` panel (same convention `reader-search.js` uses), so it works on FP511, FP512,
and any future reader with **no per-reader code**. A **generation counter** (`gen`) guards the
utterance `onend` chain so cancel/skip/pause never double-advance. Pause re-speaks the current block
on resume (robust on iOS). A **manual** tab tap now jumps playback to that tab (v2.72.5, see above)
rather than stopping; `pagehide`/`beforeunload` save the bookmark then stop; when the tab is **hidden**
it saves the bookmark and keeps state so it can recover on return (see Podcast section above).
**Double-click / double-tap a word → start reading from there (v2.59.0).** A `dblclick` listener
(desktop) maps the click to its block via `unitIndexForNode()` and starts/jumps there; for leaf blocks
it computes `wordLevelText()` (a Range from the block start to the double-click selection) so a long
paragraph starts at the *exact word*, delivered as a one-shot `startOverride` on the first utterance.
A `touchend` double-tap detector (≤350 ms, <28 px) does the same at block granularity (no reliable
tap selection). If not already playing it collects + begins; if playing it `jump()`s.

**Generic collector — reads EVERYTHING, flowing (v2.56.0).** The original tag-whitelist collector
(`p/li/h*`) silently skipped anything in a styled `<div>` (callout boxes, stat tiles, cards). `collect()`
now walks the panel DOM generically and returns `[{el,text}]` units in document order:
- `isLeafBlock(el)` = has text and **every child element is inline** (`INLINE` set) → so div-based
  content is read, not just the whitelist. Containers with block children are recursed into.
- `isCompactGroup(el)` = a small container (2–6 all-leaf children, combined text ≤120 chars) is read as
  ONE phrase, so stat tiles read "15% CFP® Exam Weight" instead of choppy "15%" … "Exam Weight".
- **Tables are expanded row-by-row** (`pushTable`): each `<tr>` becomes its own unit (its own highlight),
  text = row header (first `<th>`) + each cell paired with its column header (top `<th>` row) → a matrix
  reads as flowing sentences and never hits the iOS long-utterance cut-off. Cells are not collected as
  leaves (no double-read). `<canvas>/<svg>/<img>/<button>/<nav>` etc. are skipped (`SKIP` set), as is
  `aria-hidden`.
- `blockText()` strips leading/trailing collapse-toggle glyphs (`TOGGLE` set incl. U+2212 minus,
  dashes, triangles/chevrons) so "Course Scope & Module Map −" doesn't read "…Map minus". Applied to
  leaf AND compact-group text.
- **Flow:** natural advance (from `onend`) does NOT call `sp.cancel()` before the next utterance (only
  start/skip/resume do) — removes the inter-block gap/clip so it reads continuously. Rate 0.96.

**Voice on the reader (v2.56.0 fix).** iOS/Safari populate `getVoices()` asynchronously (empty on first
call). The app warmed voices via its ⋯ picker but the reader didn't, so it fell back to the robotic
default even when the user had Ava selected. `reader-tts.js` now warms voices at load (`sp.getVoices()`
+ a `voiceschanged` listener) and `start()` gates the first utterance on `ensureVoices()` (waits for the
voice list, 300 ms fallback), so `pickVoice()` sees the real list and uses the chosen/best voice.
