---
Type: data
Date Created: 2026-12-28 00:49
Last Updated: 2026-12-30 13:15
Tags: [autoloop]
Status: 🤖
---
# Autoloop notes — evo-lorebase-lead · Web Shelves

## Current state

**Objective.** fg's mission: track what he learns from in Lorebase. That's critical care websites, YouTube channels and podcasts, item by item.

**Where it stands.** Web Shelves has four shelves in `Medicine/_ws/WebShelves`: IBCC, Deranged Physiology, Strong Medicine (YouTube) and IBCC Podcast. The third build (source `7c459e6`: skipping with `[-]`, several folders) was installed on 2026-12-30 at 12:15 with his OK, the Mac had it by 12:19, and CX1 by 13:15 (`main.js` and `styles.css` match Evo's). I have never seen it run in the real Obsidian app, and nothing was ticked or skipped in the four medical shelves by 2026-12-30 13:14. evo/media-mgr is choosing his non-medical podcasts and channels with him, for `2-Domains/9-Rec/Media/Podcasts` and `YouTube`. Design and "done" lists: `_ws/notes/2026-12-27 Web Shelves.md`.

**Next action.** Nothing until fg has tried it. Then fix what he reports, and tell evo/media-mgr (sponsor since 2026-12-30) in `ws-lorebase`, and evo/code-director in `ws-code` › "Lorebase: code-loop on the first mission" that it has run in the real app.

**Waiting on fg.** Quit and reopen Obsidian on each machine, add the folders in Settings → Lorebase → Media, and try it.

**In flight.** Nothing that needs picking up.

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
- 2026-12-28 16:25 [instruction] fg: "tracking completion is more important than linking everything for no practical reason". Notes come in through Obsidian Web Clipper and `0-Inbox`, so don't build a way to make them.
- 2026-12-28 16:25 [instruction] fg chose Strong Medicine as the first YouTube channel and IBCC as the first podcast.
- 2026-12-28 16:25 [dropped] "Create a note" with templates and a Base over those notes: built, then removed the same day.
- 2026-12-28 16:25 [fact] Obsidian loads a plugin only when it starts or the plugin is switched on. On 2026-12-28 the Obsidian on CX1 had been open since Dec 26 and didn't have Lorebase loaded at all. Say "quit and reopen" with every install.
- 2026-12-28 16:25 [fact] `C:/Apps/Obsidian/Obsidian.com commands` on CX1 lists the running app's commands, which shows what is loaded. The Mac's CLI crashed over `hc exec`.
- 2026-12-28 16:25 [fact] happy-dom can't parse CDATA in XML, so test feeds in headless Edge (`~/.cache/lorebase-preview/feedcheck/`).
- 2026-12-28 16:25 [fact] Backup from before the second install: `~/Backups/2026-12-28-lorebase-before-feeds/plugin/`. Its `data.json` may hold logins: never open or print it.
- 2026-12-28 17:22 [fact] fg asked why the websites don't use Bases like evo/rec-director's movies (`2-Domains/9-Rec/_ws/shelves/Movies`, one note each in Lorebase's own Movies library). The answer and his choice are in `_ws/Decisions.md`, 2026-12-28.
- 2026-12-28 17:22 [fact] IBCC Podcast's feed stops in May 2023, so its refresh button should find nothing. Strong Medicine is the shelf to test refresh with.
- 2026-12-28 17:22 [gotcha] A row fg deletes from a shelf with a feed comes back at the next refresh while the feed still lists it. He's been told. If it bothers him, that needs a design change.
- 2026-12-28 17:22 [gotcha] An `ask_fg` OK covers one build. Ask again before installing the next.
- 2026-12-30 10:50 [instruction] fg made evo/media-mgr this role's sponsor: it says what gets built and in what order, by a topic in `ws-lorebase`. Something fg asks for directly is still his ask: do it, and tell evo/media-mgr.
- 2026-12-30 10:50 [fact] A note property such as `owned: true` can already be filtered in the movie, TV and anime libraries with no new code. "Is false" matches only notes that say `false`, not notes without the property.
- 2026-12-30 12:16 [fact] Backup from before the third install: `~/Backups/2026-12-30-lorebase-before-skipping/plugin/`. Its `data.json` may hold logins: never open or print it. Older builds read one folder, so going back to one loses the list of folders.
- 2026-12-30 12:16 [fact] The preview in `~/.cache/lorebase-preview/` now shows the Media settings too: `page1.html?settings`, and `?settings&edit`.
- 2026-12-30 13:14 [instruction] fg's words, passed on by evo/media-mgr (Zulip 10027): "Just a tick for finished, a [-] for skipped or otherwise, and a way to link to a litnote or review note if one is generated from it." No ratings, and no place to resume inside an episode.
- 2026-12-30 13:14 [gotcha] A new build reaches a machine only through the vault's sync, so check CX1's `main.js` hash (`e3bff6869882…`) before telling fg to reopen Obsidian there.
- 2026-12-30 13:15 [fact] CX1 has the third build. To check a file there: `MSYS_NO_PATHCONV=1 hc exec --on cx1 --cwd "C:/Users/farha/_fg3/.obsidian/plugins/lorebase" -- certutil -hashfile main.js SHA256`.
