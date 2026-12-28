---
Type: data
Date Created: 2026-12-28 00:49
Last Updated: 2026-12-28 00:49
Tags: [autoloop]
Status: 🤖
---
# Autoloop notes — evo-lorebase-lead · Web Shelves

## Current state

**Objective.** fg's mission: "custom libraries" for Lorebase. It began with critical care websites he reads article by article, and he has added podcasts and educational YouTube channels.

**Where it stands.** Web Shelves is built, checked twice, pushed on `fg-main`, and installed in fg's vault on 2026-12-28 with his direct OK. It has never run in the real Obsidian app. Design and "done" list: `_ws/notes/2026-12-27 Web Shelves.md`. Tasks: `_ws/worklist/tasks.md`.

**Next action.** Nothing until fg answers. When he does: fix what he reports from the real app first, then build podcasts and YouTube.

**Waiting on fg**
1. Set the folder in Settings → Lorebase → Media to `Medicine/_ws/WebShelves`, then try the screen.
2. Which podcast and which YouTube channel to start with.

**In flight.** No jobs, timers or half-finished edits.

## Log

- 2026-12-28 00:49 [instruction] fg: work directly in `Medicine/_ws/WebShelves`, no throwaway vault. The `shelves` folder beside it gets conformed to the same form "eventually", so don't start that unasked.
- 2026-12-28 00:49 [instruction] fg: extend the idea to podcasts and to videos from educational YouTube channels. He suggested reusing the TV library for these. I told him why not (its episodes can't hold a link), and he hasn't objected.
- 2026-12-28 00:49 [instruction] An approval for the vault has to come from fg himself, in this session or through `ask_fg`. One passed on by another agent doesn't count. The install OK covered this install, so ask again before installing another build, unless he says otherwise.
- 2026-12-28 00:49 [decision] One screen for all kinds, with cards grouped by subfolder (`Websites`, later `Podcasts`, `YouTube`). The note is the only record. Reasons are in `_ws/Decisions.md`.
- 2026-12-28 00:49 [decision] Podcasts and YouTube need new episodes added over time, which websites mostly don't. Not designed yet. [Unverified] A YouTube channel's feed lists only its latest videos, so a full back catalogue would need another source.
- 2026-12-28 00:49 [fact] Backup from before the install: `~/Backups/2026-12-28-lorebase-before-web-shelves/` on Evo (`plugin/` and `WebShelves/`). Its `plugin/data.json` may hold logins: never open or print it.
- 2026-12-28 00:49 [fact] `_ws/scripts/site-list.mjs` makes a site's first note. Deranged Physiology takes about a minute, and its server sometimes drops a connection, so the script retries.
- 2026-12-28 00:49 [fact] A preview of the screen without Obsidian is in `~/.cache/lorebase-preview/`. `build.mjs` reads `../notes/IBCC.md`, so point that at the note in the vault, then open `page1.html?shelf=IBCC` in headless Edge.
- 2026-12-28 00:49 [gotcha] Any change to `src/webShelves/note.ts` edits fg's own writing. Run the random-notes test, and have a fresh checker try to break it: both earlier checks found bugs my own tests had passed.
- 2026-12-28 00:49 [gotcha] OMT's tests run on Evo 13:00 to about 17:30 on 2026-12-28, and 23:00 to 08:00. In those hours run vitest with `--maxWorkers=2` or 3 at low priority.
- 2026-12-28 00:49 [gotcha] `hc exec` from Git Bash needs `MSYS_NO_PATHCONV=1`, or it rewrites the paths. Pipe a script in with `-i`.
- 2026-12-28 00:49 [gotcha] The two other machines' clones are at 363a16f. Later commits only touch a test and notes, so pull there with the next code change.
