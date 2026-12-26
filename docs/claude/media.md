# CFP Study Lab: infographics, audio, video, e-books, icons

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (e14938f) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you add or remove a picture, a slide PDF, audio, video, an EPUB or an icon. Search first (`grep -n "word" docs/claude/media.md`), then read those lines.

<!-- original lines 1400-1580 -->
## Per-module media — infographics & slide decks (Module Hub)
Each Module Hub can show, under "Study this module", a **"Visual guide"** card (one-page
**infographic** images), a **"Slide deck"** card (native **HTML visual decks** — see the
"Visual slide decks" section just above; formerly NotebookLM slide PDFs), and a
**"Video"** card (NotebookLM/AI **video clips**), each scoped to that one module. All open a
full-screen popup or page; `renderModuleHub` reads the data maps with a graceful empty-default (no
card when a module has none). All in `src/study-home.src.html`:
- **Quick-jump buttons (v2.41.0).** The **"Study this module"** launch row gets a
  **📊 Visual guide**, **📊 Slide deck**, and **🎬 Video** button whenever that module has
  `INFOGRAPHICS`/`DECKS`/`VIDEO`. **Behavior (v2.67.0):** with exactly ONE item the button
  opens it directly (`openInfographic`/`openDeck`/`openVideo(course,mod,0)`); with MORE THAN
  ONE it instead **smooth-scrolls down to that section's card** via `hubScroll(id)` (the
  `#hubInfo`/`#hubDecks`/`#hubVideo` cards) so you pick from the full list rather than getting
  a guessed item-0 (label also pluralizes when >1). The fuller preview cards below list every
  item. (The **📖 Deep-dive reader** button was removed from this row in v2.66.0 — see the
  Module Hub section; the Slide-deck button uses `openDeck`/`window.DECKS`, not the dead PDF
  `openSlides`/`SLIDES` path.)
- **Infographics** — data `window.INFOGRAPHICS` (course → module → `[{src,title}]`).
  Thumbnail grid; `openInfographic`/`closeInfographic` show the image in `#infoWrap`
  (styles via `ensureInfoCSS`); tap backdrop or ✕ to close.
- **Slide decks** — data `window.SLIDES` (same shape). Labeled buttons; `openSlides`/
  `closeSlides` render the PDF in a full-screen `<iframe id="slideFrame">` inside
  `#slideWrap` (styles via `ensureSlideCSS`). The toolbar has an **⤢ Open** link
  (`target="_blank"`) as a fallback because **iOS Safari can't render a PDF inside an
  iframe**.
- **Videos (v2.42.0)** — data `window.VIDEO` (course → module → `[{src,title}]`; also
  supports whole-course under module 0). Labeled 🎬 buttons; `openVideo`/`closeVideo` render
  a full-screen HTML5 `<video id="videoEl" controls autoplay playsinline>` inside `#videoWrap`
  (styles via `ensureVideoCSS`); `closeVideo` pauses before clearing so audio stops. Keep
  clips as **H.264 video + AAC audio in MP4** — the most iOS-/Safari-compatible format (don't
  transcode NotebookLM MP4s to WebM; that *loses* Safari support). NB open-source Chromium
  can't decode H.264, so headless-browser tests show `error:4` even though real Safari/Chrome
  play fine — verify the file *serves* + the element gets the right `src`, not pixels.
  - **Toggleable captions (v2.97.0).** Drop a caption file next to a video, named the same
    (`FP512-M5-Health-Insurance-Review.vtt`, or a `.srt` which `sync_media.mjs` auto-converts to
    `.vtt` via `srtToVtt()`), and `sync_media` adds a `cc:'assets/video/….vtt'` field to that
    `window.VIDEO` entry. `openVideo` then renders a `<track kind="captions" … default>` so the
    HTML5 player shows a **CC toggle on PC and iPhone** (iOS exposes it in the native fullscreen
    controls). Filename-driven and a **no-op when no caption file exists** (no `cc`, no track).
    `.vtt` is runtime-cached like the video (same-origin SW path), so it's offline after first
    online view. Producing the caption text needs an external transcript/auto-caption — the
    sandbox has no speech-to-text.
- **Audio podcasts (v2.73.0)** — data `window.AUDIO` (course → module → `[{src,title}]`; module 0 =
  whole-course), for **NotebookLM Audio Overviews** (natural-voice "deep dive" episodes — the real human-
  sounding narration the offline TTS Teach/Podcast can't do). Surfaced as a **🎧 Podcast** card + quick-jump
  button in the Module Hub (and a 🎧 link on the course card for whole-course/module-0 episodes via
  `courseAudio`). `openAudio`/`closeAudio` render a **docked mini-player** (`#audioMini`, v2.73.4) — a
  compact bar above the bottom tab bar (`bottom:calc(56px + safe-area)`, `z-index:100005` so it floats
  over cheat-sheet/infographic overlays), NOT full-screen, so the podcast **keeps playing while you
  browse** the module hub / a cheat sheet / flashcards (it lives on `<body>` and in-app navigation
  doesn't remove it; opening a full *reader* is a separate page so playback pauses there). Title + ⤢-open
  fallback + ✕, then `<audio id="audioEl" controls autoplay>`; `closeAudio` pauses first. **Resume-where-
  you-left-off (v2.73.5):** the position is saved to `localStorage['cfpAudioPos:'+src]` on timeupdate
  (throttled), pause, close, and page-hide/background (`audioSaveCurrent`), and restored on
  `loadedmetadata` when you reopen; clears at end. **Keeps playing into the whole-course exam-review deck
  (v2.73.5):** while the mini-player is open (`podcastOpen()`), `openDeck` opens the deck in an in-app
  iframe overlay (`#deckWrap` → `openDeckOverlay`/`closeDeckOverlay`, z-index 100002 under the mini-player's
  100005) instead of a full navigation, so the audio doesn't stop; same-origin, so it hides the deck's own
  Home/back pills inside the frame and exits via the overlay ✕. (Full *readers* are still a real navigation
  → the podcast pauses+saves there; the readers have their own audio.) Files live in **`assets/audio/`** (`.m4a`/`.mp3`/`.aac`/`.ogg`),
  **NOT precached** — runtime-cached on first play via the SW range branch below. **M4A (AAC) is the ideal
  format** (native iOS/Safari playback, already compressed). Watch file size: **GitHub caps files at 100 MB**,
  and a raw NotebookLM export can exceed that — transcode down first (e.g. `ffmpeg -i in.m4a -c:a aac -b:a
  64k -ac 1 out.m4a`) so it fits the repo and caches well on a phone. Binary media can't be pulled through
  the Drive MCP tool at size (base64 overflows context) — get files in by **uploading them into the chat**
  (they land on disk) and copying into `assets/audio/`.
- **Media length badges (v2.88.0).** `sync_media.mjs` parses each video/audio file's real
  duration from its MP4/M4A `mvhd` atom (`probeDur()` — offline, no ffprobe) and writes a
  `dur` (seconds) field into the `window.VIDEO`/`window.AUDIO` entries. The Module Hub's 🎬
  video and 🎧 podcast buttons render a length chip via `mediaLen(g)` (in
  `src/study-home.src.html`, next to `openVideo`) — e.g. a full ~10-min lesson reads distinctly
  from a ~1-min high-yield clip, and a ~24-min podcast is labelled as such. `dur` is optional:
  if the atom can't be read the chip is simply omitted. Re-run `sync_media.mjs` after adding
  media to populate it.
- **SW range-safe media caching (v2.42.0).** `<video>`/`<audio>` fetch with a `Range` header,
  and the Cache API can't store/replay a `206`. So `sw.js`'s same-origin handler has a
  `req.headers.has('range')` branch that refetches the **full** file (no Range → `200`),
  caches it keyed by URL, and returns it (browsers accept a `200` for a Range request) — so
  runtime-cached video plays offline on later views.
- **Whole-course slide decks (Modules-tab course card, v2.36.0)** — a per-course deck lives
  under **module `0`** (`SLIDES[course][0]`). `courseSlides(course)` renders it as a **📑 link
  on the course card in `renderModules`, right under "📖 Open interactive reader" and above the
  "📂 N modules — tap to deep-dive" list** (the user wanted the course-wide NotebookLM slides
  reachable there for quick access). It reuses the same `openSlides(course,0,i)` viewer; module 0
  is never a real Module Hub so it only ever surfaces on the course card. Filename = **`FP<course>[-Free
  Text Title].pdf`** (NO `-M<module>` segment, e.g. `FP511.pdf` → default "Slide deck"); `sync_media.mjs`
  routes any `-M#`-less file to module 0 via its `NAME_COURSE` fallback. Same offline behavior as
  module slide PDFs (runtime-cached, not precached).
- **Files are LOCAL (offline rule).** Source media lives in Google Drive under
  **`CFP → Infographics`** and **`CFP → Slides Notebook LM`** — pull into the repo (or the
  user uploads here); never hot-link Drive. Storage split by size:
  - `assets/infographics/` images → stored as **WebP** (~0.4–0.5 MB each) and **precached**
    by `sw.js` into an **unversioned** `fpsl-media` cache (`MEDIA_ASSETS`), so they survive
    version bumps without re-downloading (kept out of the versioned core/runtime caches;
    `activate` cleanup excludes `MEDIA_CACHE`). **Convert source PNGs to WebP on ingestion**
    (`ffmpeg -i in.png -c:v libwebp -quality 92 out.webp`) — a text-dense 1536-wide guide goes
    ~4.5 MB PNG → ~0.4 MB WebP (10×) with text still crisp; q92 is the safe floor for dense
    tables. iOS Safari 14+/Chrome decode WebP fine. (v2.45.0 converted the original 9 PNGs; the
    old `.png` blobs may linger orphaned in existing devices' unversioned `fpsl-media` cache —
    harmless, browser-evictable.)
  - `assets/slides/` PDFs (~20–25 MB each), `assets/video/` clips (MP4), and `assets/audio/`
    podcasts (M4A/MP3) → **NOT precached** (too big for install); they're **runtime-cached on
    first view/play** by the SW's same-origin path (video/audio via the Range-safe branch above),
    so they're offline after being opened once online. Watch repo size as media piles up (GitHub:
    100 MB/file hard limit, ~1 GB repo soft) — compress or rehost if it grows. NotebookLM **video**
    exports as MP4 (fine); NotebookLM **audio** exports as WAV or a hefty M4A — transcode/compress
    down (target ~64 kbps: `ffmpeg -i in.m4a -c:a aac -b:a 64k -ac 1 out.m4a`) so it fits under the
    100 MB file limit and caches well on a phone.
  - **STANDING RULE — storage budget (media accumulates in git history).** A normal delete
    (`git rm`) removes a file from the live app/deploy immediately (the deployed PWA + phone
    precache only ever contain CURRENT files — history never ships), but it does NOT shrink the
    `.git` history on disk, so the repo size grows monotonically under casual add/delete. That
    history IS reclaimable — it's not permanent: purge a blob from all past commits with
    `git filter-repo` (or BFG) + a force-push to main (heavier one-time op; safe here since it's a
    single-user repo that deploys from main). So: delete media anytime to slim the app; run a
    history rewrite only when the repo itself approaches the limit. Budget against GitHub's
    **~1 GB repo/Pages soft limit** (100 MB/file hard).
    **As of v2.88.0: `.git` ≈ 470 MB, `assets/` ≈ 420 MB (audio 281 · video 121 · rest 18) — about
    half the soft limit for 2 courses.** At this density each further course adds ~250–400 MB, so
    all of FP513–518 would blow past 1 GB. Therefore: **always compress audio to ~64 kbps MONO
    before committing** (`-b:a 64k -ac 1` — a ~24-min NotebookLM episode goes ~23 MB → ~11 MB, no
    audible loss for speech); keep video's audio track ≤96 kbps and resolution modest. The sandbox
    ffmpeg is a Playwright video-only build and **can't transcode AAC/H.264**, so compression must
    happen before upload (the user already runs a compressor; ask for 64 kbps mono if files arrive
    large). If a future multi-course push still approaches the limit, move `assets/audio`+`video`
    to **Git LFS** (its free tier is only 1 GB, so compression comes first) — never rehost to an
    external host (breaks the offline rule).
- **Adding one is filename-driven, no engine change.** Name the file
  `FP<course>-M<module>[-Free Text Title].<ext>` (title optional → "Visual guide" /
  "Slide deck" / "Video" / "Podcast"; e.g. `FP512-M1-Insurance-and-Risk-Management-Guide.png`,
  `FP512-M1-Principles-of-Insurance.pdf`, `FP512-M2-High-Yield-Property-and-Casualty-Rules.mp4`,
  `FP512-M1-Mechanics-of-Financial-Risk.m4a`) — or `FP<course>[-Title].<ext>` with no `-M#`
  for a **whole-course** deck (→ module 0, shown on the course card; see above) — drop it in `assets/infographics/`,
  `assets/slides/`, or `assets/video/`, then run **`node scripts/sync_media.mjs`** — it regenerates the
  `window.INFOGRAPHICS` + `window.SLIDES` + `window.VIDEO` blocks in `module-content.js` and the
  `MEDIA_ASSETS` precache list in `sw.js` (delimited by `/* INFOGRAPHICS-GEN-START/END */`
  and `/* SLIDES-GEN-START/END */` markers — don't hand-edit between them). Then rebuild
  (`build_index` + `add_content`), bump versions, deploy. Multiple files per module are
  supported.

## E-reader exports — EPUB for the XTEINK X4 (`scripts/build_epub.mjs`)
The user has an **XTEINK X4** pocket e-ink reader (4.3", 800×480, no backlight, physical
page-turn buttons, native **EPUB/TXT**) for passive on-the-go review. The app's
interactivity (SRS grading, TTS/Teach, adaptive quizzing) doesn't port to a page-turn
device, so instead `scripts/build_epub.mjs` emits **reflowable EPUB study documents from
the same sources the app already uses** — one source of truth, regenerate after content
changes. These are **one-directional**: reading on the device does NOT sync progress back.
- **Zero dependencies / offline-safe.** EPUB is written by a tiny **pure-JS ZIP writer**
  (STORE method + CRC32, no `npm install`, no `zlib`); output is **EPUB 2.0 + toc.ncx** for
  broad cheap-reader compatibility. All XHTML is emitted fresh (inline-whitelist sanitizer
  `inlineXhtml()` — keeps `b/i/em/strong/sup/sub/br`, decodes entities, re-escapes) so every
  file is guaranteed well-formed. There is **no package.json** (it's git-ignored) and none is
  needed. Validate with: unzip + `xmllint --noout` over every `*.xhtml/*.opf/*.ncx`.
- **Run:** `node scripts/build_epub.mjs` → writes **`dist/ereader/`** (committed, so they're
  also downloadable from the live Pages URL and importable on the phone). 8 files, per course
  (FP511/FP512): `*-Flashcards.epub` (one Q per screen, answer on page-turn via `page-break`),
  `*-MCQ-Practice.epub` (Q+options, then answer + explanation + "why the others are wrong"
  from `mcq-why.js`), `*-Exam-Cram.epub` (per-module `MODCHEAT` key-numbers/must-know/traps/
  tips + `MODOBJ`/`MODSYN`), `*-Reader.epub` (each reader tab → a chapter, reflowed to plain
  prose — scripts/svg/canvas/buttons/nav dropped, **tables linearized to bullet rows** since
  480px can't hold them, collapsible/`.ch` headers → `<h3>`, trailing "EXAM" badge stripped).
- **Data sources:** `content/*.{cards,mcqs}.json`, `mcq-why.js` (`window.MCQWHY`),
  `module-content.js` (`MODCHEAT`/`MODOBJ`/`MODSYN`, loaded via a `window` shim), and
  `apps/*-reading.html`. Grouping matches the Study tab by parsing **`MODMETA`/`TOPIC_MOD`**
  out of `src/study-home.src.html` (`moduleOf`). **Adding a course (FP513+) needs no engine
  change** — once its content JSON, reader, and `MODMETA`/`TOPIC_MOD`/`MODCHEAT` entries exist,
  `build_epub.mjs` picks it up (extend the `['FP511','FP512']` course loop at the bottom).
  NB the reader panel-id prefix differs per reader (`panel-` FP511 vs `tab-` FP512).

## Icons
- App icon = cursive **"CFP"** (Dancing Script) on **deep green `#1f4d3a`**
  (green chosen so it's NOT confused with Claude's orange app icon).
- Generated by `scripts/generate_icons.mjs` (renders SVG→PNG via `@resvg/resvg-js`,
  font `vendor/fonts/DancingScript-700.ttf`). To regenerate:
  `npm i @resvg/resvg-js && node scripts/generate_icons.mjs`
- `scripts/generate_icons.py` is the OLD pure-Python block-letter generator
  (superseded by the .mjs script; kept for reference only).
- iOS caches home-screen icons. When the icon changes, bump the `?v=N` query on
  the `apple-touch-icon`/`favicon` links in `build_index.mjs`, and the user must
  **delete + re-add** the home-screen icon.
