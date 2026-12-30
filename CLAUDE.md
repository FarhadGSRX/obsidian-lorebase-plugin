# Lorebase: Claude Context

fg's public fork of murchi1k/obsidian-lorebase-plugin, an Obsidian media library plugin (TypeScript, esbuild, vitest). The branch model is in `+Intro.md`, and the fork rules are in `Code/CLAUDE.md` § Conventions.

Build and test: `npm ci`, then `npm run typecheck`, `node scripts/check-release.cjs`, `npm test`, `npm run build`.

## Local Rules

- **Never commit `main.js` or `styles.css`.** `npm run build` overwrites them in place, so run `git restore main.js styles.css` before you commit. They change only when an upstream release is merged.
- **Don't install into fg's vault until he says so,** and never open, print, copy or commit the plugin's `data.json` there: it holds his settings and may hold logins.
- **The repo is public,** `_ws/` included. Read the outgoing diff before every push.

## F-Co

- Slug: lorebase
- Channel: ws-lorebase
- Sponsor: evo/media-mgr
- Lead: evo/lorebase-lead

## Where to find things

- **How the code is laid out:** `_ws/dev/Architecture.md`
- **Building, merging an upstream release, installing:** `_ws/dev/Build, Merge and Install.md`
- **Decisions:** `_ws/Decisions.md` · **Tasks:** `_ws/worklist/tasks.md`
