# CFP Study Lab: the top of the old page

> **ARCHIVE / REFERENCE — not default context.** Moved word for word from the repo-root `CLAUDE.md` (e14938f) on December 24, 2026. Where this text and the root `CLAUDE.md` disagree, the root page wins.

> Open it when: you want the first lines of the old page as they were. Search first (`grep -n "word" docs/claude/overview.md`), then read those lines.

<!-- original lines 1-27 -->
# CLAUDE.md — CFP Study Home

Context for future sessions. Read this before changing anything.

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
