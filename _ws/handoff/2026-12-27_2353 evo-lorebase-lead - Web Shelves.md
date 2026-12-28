---
Type: data
Date Created: 2026-12-27
Last Updated: 2026-12-27
---
# Handoff: Web Shelves, before a restart

**Where it stands.** Web Shelves is built and committed on `fg-main` here (`36de5fe`, `6e4cf12`), and **not pushed**: the independent check hadn't finished. Typecheck, all 2,066 tests and the build pass. The design and the "done" list are in [[Code/Lorebase/_ws/notes/2026-12-27 Web Shelves|Web Shelves]].

**In fg's vault already,** at his word: `Medicine/_ws/WebShelves/Websites/`, with IBCC (289 chapters) and Deranged Physiology (1,579 articles). They work as plain notes. **The plugin itself is still stock 4.0.1.** He hasn't been asked about installing yet.

**Next**
1. The checker was a subagent, so a restart ends it. If no report came back, start a new one on `48406da..HEAD` with fg's request and the "done" list, and ask it to try to damage a note through `src/webShelves/note.ts`.
2. Fix what it finds, run the whole check, read the outgoing diff, push `fg-main`, then pull on the other two machines.
3. Ask fg whether to install. The steps are in [[Code/Lorebase/_ws/dev/Build, Merge and Install|Build, Merge and Install]]. Then set the folder in Settings → Lorebase → Media, and try it in the real app.
4. Then podcasts and YouTube: one shelf of each, and a way to add new episodes.

**To see the screen without Obsidian:** a small preview is in `~/.cache/lorebase-preview/` (`build.mjs` bundles the real view with a stub of Obsidian's API). It reads `../notes/IBCC.md`, so point that at the note in the vault.
