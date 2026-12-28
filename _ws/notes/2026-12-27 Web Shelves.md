---
Type: info
Date Created: 2026-12-27
Last Updated: 2026-12-27
---
# Web Shelves

Size medium, rigor normal. Upstream issue [#47](https://github.com/murchi1k/obsidian-lorebase-plugin/issues/47) asks for custom libraries.

## What fg asked

- "I would like to add certain websites in which we can track particular articles/posts", for example the Internet Book of Critical Care (IBCC) and Deranged Physiology.
- Tell him if a library that already exists, or Custom Groups, would do.
- "I also want to extend this idea to Podcasts too, as well as videos from highly educational youtube channels" (said while this was being built).
- Work directly in `Medicine/_ws/WebShelves`, not in a throwaway vault. The `shelves` folder beside it will be conformed to the same form later.

## What we added

One screen for all three kinds, with cards grouped by subfolder. One card per site, with every article listed. Each entry tracks to do or done, the date, its link, and optionally one of fg's own notes. He was offered these picks and told us to go ahead with the folder, so they are ours to change if he objects.

## Done means

1. fg opens Web Shelves from Lorebase's library switcher, its ribbon menu or a command, and sees a card for each note in the folder, with how much of it he has done.
2. He opens a card and sees its sections. He can search, and show only what's to do or done.
3. Clicking a title opens the page. Clicking its circle marks it done with today's date, or to do again.
4. The note holds the record, as ordinary Markdown he can read and tick without the plugin. Nothing else in the note changes.
5. An article listed twice counts once, and both rows change together.
6. IBCC and Deranged Physiology are there with all their chapters.
7. The seven stock libraries work as before.

**When it goes wrong:** no folder set, or an empty one, says what to do. A note with no links shows as an empty shelf. A note changed elsewhere, or removed while open, shows its new state. A failed save says so and leaves the row as it was.

## Out of scope

Libraries fully defined by the user. Adding or refreshing a shelf from inside the plugin, new podcast and video episodes included: that comes next. Ratings, covers fetched from the web, statistics and custom groups for shelves. Conforming `shelves/`.

## Two designs

**A. An eighth media type,** as upstream would build it. The type list is repeated or branched on in more than 40 files, and each library carries templates, eight card-layout settings, provider fields and statistics. All of that would be merged again with each release, for a library with a handful of cards. Its articles would sit in the note's YAML, where Obsidian shows them as one unreadable property.

**B. Its own screen, reading Markdown lists.** Chosen. The code lives in `src/webShelves/`, and upstream's files change by a few lines each. The note is the only place that holds what has been read. It is already the form of fg's shelves: `## Section`, then `- [Title](address)`.

A lost because the merge cost never ends and most of what it brings isn't wanted. What B gives up: a shelf can't be rated, filtered with saved views, or put in a custom group.

## Note format

```markdown
---
url: https://example.org/contents
cover: optional image, a vault path or an address
---
## Section
### Subsection
- [ ] [Unread article](https://example.org/a)
- [x] [Read article](https://example.org/b) [[My own note]] ✅ 2026-12-27
- [ ] [Another](https://example.org/d), which [[Some note]] mentions
- [An article with no checkbox counts as unread](https://example.org/c)
```

The linked note is the wikilink straight after the address. Any other wikilink is the user's own text, and is never changed. Code blocks and comments are skipped.

An entry is its page address without the part after `#`, so two links into one chapter are one entry.

`_ws/scripts/site-list.mjs` writes the first version of a site's note from its contents pages. IBCC's page (2026-12-14) lists 289 chapters in 413 rows, because some sit under more than one heading.
