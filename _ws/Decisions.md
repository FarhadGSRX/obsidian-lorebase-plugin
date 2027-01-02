---
Type: data
Date Created: 2026-12-27
Last Updated: 2027-01-02
---
# Decisions — Lorebase

> Append-only, reverse-chron. Each entry: date · decision · rationale · alternatives rejected.

## 2027-01-02 · Lorebase leaves the vault, and its areas become plain checklists

**Decision.** No new Lorebase work (evo/media-mgr, this role's sponsor). Movies, TV, anime and manga become one checklist each, the Web Shelves notes stay as they are, and then the plugin is removed from fg's vault on all three machines, once he has said yes to the removal himself. The fork stays on GitHub.

**Rationale.** fg finds the plugin more than he needs. What he wants is organized lists with a mark for started, finished or skipped, and how far he's got (reported by evo/one-os-mgr, `ws-media` 10859). The Web Shelves notes were kept as plain Markdown, so they carry over without a conversion.

**Alternatives rejected.** Keep the plugin for Web Shelves only: a large plugin, and a fork to merge at every release, for what a checklist already does.

**Consequences.** A page listed in several places has to be ticked in each, so repeated rows should be dropped first. New podcast episodes come from a script that evo/media-mgr runs every week. Custom groups live only in the plugin's settings, so they're checked before the removal.

## 2026-12-30 · An entry can be skipped, and shelves can sit in several folders

**Decision.** `- [-]` means skipped. Skipped entries are left out of the total ("1 of 2 done · 1 skipped") and have their own filter. A button on each row that is still to do skips it, and clicking its circle brings it back. Skipping writes no date. Web Shelves reads a list of folders. Shelves from all of them share one screen, under one heading for each kind: a note goes under the first folder below the shelves' folder, or under that folder's own name when it sits directly in it.

**Rationale.** fg: "Just a tick for finished, a [-] for skipped or otherwise". He wants shelves outside medicine where he can see them, in `2-Domains/9-Rec/Media/Podcasts` and `YouTube`, while `Medicine/_ws/WebShelves` stays. `[-]` is already the vault's mark for cancelled.

**Alternatives rejected.** Skip only in the row's menu: two clicks for something he may do to hundreds of episodes. A skip button on finished rows too: one wrong click would lose the date. A separate heading for each folder: two headings called Podcasts.

**Consequences.** Going back to an older build loses the list of folders, and it has to be set again. Every note in a shelves folder becomes a shelf, so his notes about episodes go somewhere else.

## 2026-12-28 · Web Shelves tracks what's done, and only recognizes notes

**Decision.** The checklist stays the record of what a site, channel or podcast holds and what fg has finished. When a note anywhere in the vault names an entry's address in its `url` or `source` property, the entry shows a link to it. The match is made each time the shelves load and is never written down. New episodes come from the shelf's `feed:`, when fg clicks the refresh button.

**Rationale.** fg asked why the websites don't use Bases and Lorebase's own features, as his movies do. A Base has one row for each note and can't read a checklist inside one, and a note for every article would mean 1,868 nearly empty ones. He chose notes for "only the ones i care about, keep the checklist", then said they will come in through Obsidian Web Clipper and `0-Inbox`, and that "tracking completion is more important than linking everything for no practical reason".

**Alternatives rejected.** A "Create a note" button with templates and a Base over those notes: built, then removed the same day at fg's word, because Web Clipper already does it. Writing the found link into the shelf: an edit to his note that has to be kept right. Ticking an entry when its note arrives: a clipped page isn't a read one. Checking feeds on opening: three synced machines could each write the same episodes.

**Consequences.** Plain Bases should have been compared in the first design, and wasn't. YouTube's feed lists only the latest 15 videos, so the script writes a channel's first list, and the screen says so when some may have been missed. A row fg deletes comes back at the next check while the feed still lists it.

## 2026-12-27 · Web Shelves is its own screen, and the note is the record

**Decision.** Websites, podcasts and video channels share one new screen, Web Shelves. Each is a Markdown note of links under headings, and ticking an entry edits that note. The code lives in `src/webShelves/`. Cards are grouped by subfolder.

**Rationale.** fg asked for websites first, then said the same idea should cover podcasts and YouTube channels. All three are lists of links to tick off, and that is already the form of his shelves. The note works without the plugin. Upstream's files change by about 35 lines, so releases stay easy to merge. The full comparison is in [[Code/Lorebase/_ws/notes/2026-12-27 Web Shelves|the design note]].

**Alternatives rejected.** Books, with a note for each article: IBCC alone would need 289 notes, and nothing would show how much of a site is done. Custom Groups: they only collect items that are already in a library. An eighth media type: more than 40 upstream files, merged again with every release. The TV library for YouTube: its episodes can't hold a link. One library for each kind: three copies of the same screen.

**Consequences.** A shelf can't be rated, put in a custom group or counted in Statistics.

## 2026-12-27 · Our build keeps the plugin's id and version

**Decision.** Our build goes into the vault's existing `lorebase` plugin folder, with upstream's id and version number. When Obsidian offers a Lorebase update, that's the signal to merge the release here, not to click Update.

**Rationale.** The same id keeps fg's settings, hotkeys and views. Obsidian (1.16.2, read in its app code) offers an update when the catalog's version is newer than the installed one, and it replaces `main.js`, `styles.css` and `manifest.json` only when someone clicks. It doesn't touch `data.json`. An accidental click, "Update all" included, costs one reinstall.

**Alternatives rejected.** A new id (`lorebase-fg`): it starts with empty settings and new command ids, and both plugins could run on the same notes. A very high version number, so that no update is offered: the plugin compares its version with the last one seen to decide when to show What's New, and saves the highest, so a return to the stock version would stay silent. It would also hide the update signal.

**Consequences.** Look at this again if our version drifts so far that upstream's releases no longer matter to it.

## 2026-12-27 · Our builds are never committed

**Decision.** `main.js` and `styles.css` on `fg-main` stay byte for byte as upstream committed them. We build locally, copy the result to where it's needed, and restore the two files.

**Rationale.** If only upstream changes them, git takes its copy with no conflict. Tested on a scratch clone, merging 4.0.1 into a branch cut from 4.0.0: with only a source change of ours, the merge was clean; with a build of ours committed, `main.js` conflicted. Nothing needs our build in git, because the vault's own sync carries the installed plugin. It also keeps about 7.6 MB of minified text out of every commit.

**Alternatives rejected.** Commit our build and rebuild after each merge: a conflict every release, and a merge that happens to come out clean could leave a mixed bundle that nobody notices. Remove the two files from `fg-main`: every upstream release that changes them would conflict.

**Consequences.** On `fg-main` the committed `main.js` doesn't match the source once we change something. Always build; never install the committed copy.

## 2026-12-27 · SVG files are checked out with LF

**Decision.** `.gitattributes` on `fg-main` has one more line, `*.svg text eol=lf`.

**Rationale.** Upstream's file doesn't list SVG, so Windows checked one out with CRLF. The build puts that file inside `styles.css`, so a Windows build differed from upstream's. With the line, a build of unchanged 4.0.1 source matches both committed files exactly, which makes "does the build reproduce upstream's?" a usable check.
