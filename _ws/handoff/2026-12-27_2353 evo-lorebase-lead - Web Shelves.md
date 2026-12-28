---
Type: data
Date Created: 2026-12-27
Last Updated: 2026-12-27
---
# Handoff: Web Shelves, before a restart

**Where it stands.** Web Shelves is built and committed on `fg-main` here (`36de5fe`, `6e4cf12`), and **not pushed**: the independent check found bugs to fix first (below). Typecheck, all 2,066 tests and the build pass. The design and the "done" list are in [[Code/Lorebase/_ws/notes/2026-12-27 Web Shelves|Web Shelves]].

**In fg's vault already,** at his word: `Medicine/_ws/WebShelves/Websites/`, with IBCC (289 chapters) and Deranged Physiology (1,579 articles). They work as plain notes. **The plugin itself is still stock 4.0.1.** He hasn't been asked about installing yet.

**Next**
1. Fix the findings below, test first. Then a fresh checker looks at the fixes.
2. Run the whole check, read the outgoing diff, push `fg-main`, then pull on the other two machines.
3. Ask fg whether to install. The steps are in [[Code/Lorebase/_ws/dev/Build, Merge and Install|Build, Merge and Install]]. Then set the folder in Settings → Lorebase → Media, and try it in the real app.
4. Then podcasts and YouTube: one shelf of each, and a way to add new episodes.

**To see the screen without Obsidian:** a small preview is in `~/.cache/lorebase-preview/` (`build.mjs` bundles the real view with a stub of Obsidian's API). It reads `../notes/IBCC.md`, so point that at the note in the vault.

## What the check found

**Fixed on 2026-12-28,** each with a test that failed first, except one part of 5: `[/]` and `[-]` still come back as `[ ]` after being ticked and unticked, because the note doesn't record what they were. Obsidian's own checkbox does the same.

Ticking and unticking held up: nothing outside the ticked rows changed. Still to fix:

1. **Serious.** `note.ts`, `linkEntryNote`: linking or removing a note deletes other wikilinks on the line, and on every row for the same page. Touch only the exact link shown, where the plugin writes it (straight after the web link). A wikilink anywhere else is the user's own text, and shouldn't count as the linked note.
2. **Medium.** `WebShelvesView.refresh`: renaming an open shelf leaves the old heading, and "Open the note" opens the old path. A changed `url` stays stale too.
3. **Medium.** `main.ts`, `showLibraryMenu`: `if (!changed) return;` makes the ribbon do nothing for the library you came from, once Web Shelves has replaced its tab.
4. **Medium.** Untested: the file events, restoring the saved shelf, the switcher both ways, the command, and the note-link write from the menu.
5. **Low.** Odd Markdown: an inline code span in triple backticks at the start of a line hides every later entry; a fence opened on a bullet, and links inside comments, count as entries; links in callouts don't; `[/]` and `[-]` come back as `[ ]`; `[T](url 'tip')` and doubly nested parentheses are misread.
6. **Low.** Keyboard focus is lost after each tick.

**A second check, on the fixes,** found two bugs they had brought in, now fixed the same way: a note link could land inside a web link that was misread, and `%%` in a sentence or an unclosed code block could hide later entries. The rules are stricter now: an address is only read where it's safe to edit around it, only the date that ends the line is ours, and a multi-line comment has to start its line. Its random test (285,000 edits) then came back clean.

**When `shelves/` is conformed:** one line in `Pulmonology.md`, "A Review of ACR/CHEST Clinical Practice Guidelines…", has an address cut off by an old import, with no closing bracket. It won't be listed until that's repaired.

**Tell fg:** Books and Custom Groups were ruled out, and why, belongs in Decisions. The name is Web Shelves, not "MedLearn - Websites". 60 of IBCC's 289 pages are listed under more than one title, so ticking "Monomorphic VT storm" also ticks "Torsade de pointes".
