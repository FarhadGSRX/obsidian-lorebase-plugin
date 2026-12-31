---
Type: info
Date Created: 2026-12-27
Last Updated: 2026-12-30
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

Libraries fully defined by the user. Adding a shelf from inside the plugin. Ratings, covers fetched from the web, statistics and custom groups for shelves. Conforming `shelves/`.

## Two designs

**A. An eighth media type,** as upstream would build it. The type list is repeated or branched on in more than 40 files, and each library carries templates, eight card-layout settings, provider fields and statistics. All of that would be merged again with each release, for a library with a handful of cards. Its articles would sit in the note's YAML, where Obsidian shows them as one unreadable property.

**B. Its own screen, reading Markdown lists.** Chosen. The code lives in `src/webShelves/`, and upstream's files change by a few lines each. The note is the only place that holds what has been read. It is already the form of fg's shelves: `## Section`, then `- [Title](address)`.

A lost because the merge cost never ends and most of what it brings isn't wanted. What B gives up: a shelf can't be rated, filtered with saved views, or put in a custom group.

## Note format

```markdown
---
url: https://example.org/contents
cover: optional image, a vault path or an address
feed: optional, a podcast's RSS feed or a YouTube channel's feed
---
## Section
### Subsection
- [ ] [Unread article](https://example.org/a)
- [x] [Read article](https://example.org/b) [[My own note]] ✅ 2026-12-27
- [-] [Skipped article](https://example.org/e)
- [ ] [Another](https://example.org/d), which [[Some note]] mentions
- [An article with no checkbox counts as unread](https://example.org/c)
```

The linked note is the wikilink straight after the address. Any other wikilink is the user's own text, and is never changed. Code blocks and comments are skipped.

An entry is its page address without the part after `#`, so two links into one chapter are one entry.

## Second round, 2026-12-28

fg's words: "We can follow the same pattern for Youtube Channels and Podcasts too then", and later: "I'm not sure we need another button or process apart from recognizing and linking a litnote joining the vault to its source shelf. this also isn't a requirement at all [...] tracking completion is more important than linking everything".

**Done means**

1. A shelf with a `feed` has a refresh button. New items go at the top of a `## <year>` section. No line already in the note changes, and checking twice adds nothing.
2. A podcast's whole feed fills an empty shelf. The script writes a YouTube channel's first list, under the channel's own playlists.
3. An entry shows a link to a note elsewhere in the vault whose `url` or `source` property is the entry's address. It appears when the note joins the vault and follows it when it's moved. Nothing is written, and a note linked by hand comes first.
4. A YouTube video is one entry, whichever of YouTube's usual addresses it has.

**When it goes wrong:** an address that isn't a feed, or a note whose end is inside an open code block: nothing is written, and a message says why.

**Known limits:** a podcast that gives an episode a page of its own and later reuses that page adds the episode twice (not seen in nine real feeds). With two notes for one page, one is shown. A podcast whose rows use audio addresses can't recognize a clip of an episode's page.

## Third round, 2026-12-30

Ordered by evo/media-mgr from fg's answers, for his podcasts and channels outside medicine: "Just a tick for finished, a [-] for skipped or otherwise", and shelves in `2-Domains/9-Rec/Media/Podcasts` and `YouTube` beside `Medicine/_ws/WebShelves`. How it looks and counts is in `_ws/Decisions.md`.

**Done means**

1. He can skip an entry that is to do, and bring it back. Only the box changes, in every row for that page.
2. Skipped entries are left out of To do, Done and the total, and can be listed by themselves. The refresh button never adds one again.
3. The settings take a list of folders, and the one folder saved by the older version still works.

**Known limits:** a row with no checkbox, or with another mark such as `[/]`, comes back as `[ ]` after a tick or a skip. A finished entry has to be unticked before it can be skipped.

**Tried in the real app:** on 2026-12-30 evo/media-mgr loaded it in fg's Obsidian on the Mac, set his three folders, and saw all 27 shelves. On 2026-12-31 the installed build ran in Obsidian 1.16.2 on a throwaway vault: tick, skip, the filters, undo, a typed `[-]`, the note link, refresh on the live feeds of Strong Medicine and IBCC Podcast, and adding and removing a folder all worked.

`_ws/scripts/site-list.mjs` writes the first version of a site's note from its contents pages. IBCC's page (2026-12-14) lists 289 chapters in 413 rows, because some sit under more than one heading.
