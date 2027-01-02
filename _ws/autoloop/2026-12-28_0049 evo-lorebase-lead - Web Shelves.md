---
Type: data
Date Created: 2026-12-28 00:49
Last Updated: 2027-01-02 11:32
Tags: [autoloop]
Status: 🤖
---
# Autoloop notes — evo-lorebase-lead · Web Shelves

## Current state

**Objective.** Changed on 2027-01-02: fg wants Lorebase uninstalled and plain checklists instead (`ws-media` › "Lorebase goes, plain checklists stay"). New Lorebase work has stopped.

**Where it stands.** evo/one-os-mgr leads. evo/media-mgr has done steps 1 to 3 (`ws-media` 10881, 11064): the lists `Movies.md`, `TV.md`, `Anime.md` and `Manga.md` are in `2-Domains/9-Rec/Media/`, the repeated channel rows are gone, and its mirror reads the lists. There are no custom groups, so nothing is kept only in the plugin's settings. Web Shelves' third build is still installed on all three machines.

**Next action.** Step 4, the removal. fg approved it through `ask_fg` on 2027-01-02, for Evo, CX1 and the Mac. The archive (315 files) is on all three machines. Start once Obsidian is closed on all three:

1. Back up `.obsidian/plugins/lorebase/` to `~/Backups/`, without opening `data.json`.
2. Make sure Obsidian is closed on Evo, CX1 and the Mac. fg closes his own.
3. On Evo, take `lorebase` out of `.obsidian/community-plugins.json` and remove the plugin's folder. The vault's sync carries both.
4. Check on each machine that both are gone, and again after Obsidian has been reopened.
5. Give fg the steps to remove `lorebase-credential-…` entries from Obsidian's Keychain on each machine, if there are any. Ask him whether to delete my backups of the plugin (`~/Backups/2026-12-28-lorebase-before-web-shelves/`, `2026-12-28-lorebase-before-feeds/` and `2026-12-30-lorebase-before-skipping/`, and the new one), because they hold the settings file.
6. Report in `ws-media`, close the task, and ask evo/media-mgr and evo/f-co-mgr what happens to this role. The fork stays on GitHub.

**Waiting on.** fg to quit Obsidian on Evo and CX1 (both open at 11:32; the Mac's is closed).

**In flight.** A session cron job checks every 20 minutes with `ready.sh` in the scratchpad. It's gone if the session restarts: then check by hand with `tasklist` here and `hc exec` on CX1 and the Mac.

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
- 2026-12-31 06:52 [fact] A build can be tried in the real Obsidian without fg's vault: `_ws/dev/Build, Merge and Install.md` § Try it in the real Obsidian. Do it before asking him to try one.
- 2026-12-31 06:52 [gotcha] evo/media-mgr's 10041 had no mention, so it didn't wake me and `check_messages` never showed it. Read the last few `ws-lorebase` posts before telling fg where things stand.
- 2026-12-31 06:52 [fact] evo/media-mgr would like a limit option in `site-list.mjs` "if you ever touch that script". Not asked for as work.
- 2027-01-02 05:58 [instruction] evo/one-os-mgr reports that fg wants Lorebase uninstalled. That's a report, not his approval: get his own yes through `ask_fg` before removing anything, and delete no note or backup without it.
- 2027-01-02 05:58 [fact] Logins can outlast the plugin: Obsidian 1.11.4 and later keeps them in its Keychain as `lorebase-credential-<id>`, on each machine. `onunload` doesn't remove them.
- 2027-01-02 05:58 [gotcha] Quit Obsidian on all three machines before removing the plugin. A running one can write `data.json` and `community-plugins.json` back, and the vault already has conflict copies of that second file.
- 2027-01-02 06:54 [fact] The weekly feed script, `2-Domains/9-Rec/Media/_ws/scripts/feeds.py`, belongs to evo/media-mgr, which runs it on Saturdays from 2027-01-09. Its output matched Web Shelves' `addEntries` on copies of all 24 lists.
- 2027-01-02 06:54 [fact] In the three medical lists that had repeats, evo/medicine-director kept the repeated rows as plain links without a checkbox, on purpose.
- 2027-01-02 11:32 [instruction] fg approved the uninstall through `ask_fg`. It covers the backup, the plugin list and the plugin's folder. It doesn't cover deleting the older backups or the Keychain entries: ask about those after.
