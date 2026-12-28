---
Type: info
Date Created: 2026-12-27
Last Updated: 2026-12-27
---
# Architecture

How upstream's 4.0.1 is put together: a first read, not a full audit. Each library item is one Markdown note, and its YAML properties are the data.

## Where things are

| Path | What it does |
|---|---|
| `src/main.ts` | The plugin class: loads and migrates settings, creates every service, registers the view, commands and settings tab, runs the syncs |
| `src/types/index.ts` | All shared types: the seven media items, `LorebaseSettings`, and `LorebasePluginInterface` (what the rest of the code may ask of the plugin) |
| `src/constants.ts` | `DEFAULT_SETTINGS`, icons, limits |
| `src/views/LibraryView.ts` + `views/library/` | The library screen: a virtual grid, scrolling, context menu, release calendar |
| `src/components/` | Pieces of UI: `Toolbar`, `GameCard` (the card for every media type), editors' controls |
| `src/modals/` | Edit, add, import, statistics and sync windows |
| `src/services/<Media>Service.ts` | One per kind: `Game`, `Anime`, `Video` (films and series), `Reading` (books and manga), `Music`. Each reads notes from its folder into items |
| `src/services/MetadataService.ts` | Writes note properties through Obsidian's `processFrontMatter`, using the template's own property names. `MusicService` writes its own as well |
| `src/services/IntegrationService.ts` + `integrations/providers/` | Online search and details, one file per source (IGDB, TMDB, AniList, Open Library and others), and note creation |
| `src/services/integrations/template*.ts` | Note templates and property renaming |
| `src/services/*SyncService.ts` | Account sync: Steam, AniList, Trakt, PlayStation |
| `src/services/media/` | Logic without UI: filtering, saved views, progress, statistics |
| `src/services/CredentialStore.ts` | Keeps logins in Obsidian's Secret Storage (1.11.4 or later) and only references to them in `data.json` |
| `src/webShelves/` | **Ours, not upstream's.** The Web Shelves screen: `note.ts` reads and edits a shelf note, `feed.ts` reads a podcast or YouTube feed, `WebShelfService.ts` loads the folder and finds the notes about its entries, `WebShelvesView.ts` draws it, `index.ts` connects it to the plugin. Design: [[Code/Lorebase/_ws/notes/2026-12-27 Web Shelves\|Web Shelves]] |
| `src/settings/` | The settings tab, one file per section, and `settingsNormalization.ts` for cleaning up saved values |
| `src/localization/` | English, Russian, Ukrainian and Chinese text |
| `src/releases/` | The What's New window. Its `README.md` lists upstream's release steps |
| `src/styles.entry.css` | Imports the stylesheets. `mobile.css` must stay last |
| `tests/` | vitest, with a stand-in for the Obsidian API in `tests/mocks/obsidian.ts` |

## How an item flows

1. **Read:** the view asks each media service for its items. The service parses the properties Obsidian has already cached for the notes in its folder.
2. **Show:** filters, sorting and groups come from the saved view state, and the virtual grid draws only the cards on screen.
3. **Change:** an editor or a menu action calls the service's update, which writes the note through `MetadataService`. The note is the record. `data.json` holds settings, saved views and sync state.
4. **Add:** `IntegrationService` searches a source, gets the details, fills the template and creates the note.

## Good to know before changing it

- **A new setting** touches the type, `DEFAULT_SETTINGS`, `loadSettings` in `main.ts` (much of it is checked by hand there) and a settings section.
- **New text** in upstream's screens needs all four languages (Web Shelves is English only): the main table is typed so that a missing one fails the typecheck.
- **Property names belong to the user.** Templates can rename them, so don't read or write a fixed name without the alias step.
- **`main.ts`, `LibraryView.ts` and `IntegrationService.ts` are over 2,300 lines each.** Put new code in new files and keep the edits there small, so releases merge easily.
