---
Type: Code-Project
Workspace: Node
Upstream: https://github.com/murchi1k/obsidian-lorebase-plugin.git
Date Created: 2026-12-27 23:00
Last Updated: 2026-12-27 23:20
Tags: [code, fork, obsidian-plugin, typescript]
Status: 🚧
---
# Lorebase

> fg's fork of [murchi1k/obsidian-lorebase-plugin](https://github.com/murchi1k/obsidian-lorebase-plugin) (MIT), an Obsidian plugin that tracks games, anime, films, series, books, manga and music as notes. The fork is `FarhadGSRX/obsidian-lorebase-plugin`, and it is public.

**Upstream takes no pull requests.** Its author stopped accepting them at 4.0.0 (`src/releases/community.ts`), so this fork is fg's own version of the plugin, not a route for sending changes back.

## Branch model

| Branch | What it is | Rule |
|---|---|---|
| `main` | A mirror of `upstream/main` | Fast-forward only. Never commit here |
| `fg-main` | fg's version, and the GitHub default branch | Upstream is merged into it. Never rebased or force-pushed. Our commits go here |

On `fg-main`, the built files `main.js` and `styles.css` stay as upstream committed them. Never commit our own build of them. The reason and the merge steps are in [[Code/Lorebase/_ws/dev/Build, Merge and Install|Build, Merge and Install]].

`_ws/`, `+Intro.md` and `CLAUDE.md` are committed on `fg-main` only. If upstream takes pull requests again, cut each branch from `main`, so they can't reach it.
