---
Type: info
Date Created: 2026-12-27
Last Updated: 2026-12-27
---
# Build, Merge and Install

## Build and check

Node 24, as in upstream's CI.

```bash
npm ci
npm run typecheck
node scripts/check-release.cjs
npm test
npm run build
```

Baseline on Windows, 2026-12-27, unchanged 4.0.1: all pass, 2,041 tests in 177 files in about 15 s. The build then matched the committed `main.js` and `styles.css` exactly.

- `npm run build` writes `main.js` and `styles.css` over the tracked copies. Run `git restore main.js styles.css` when you've taken what you need.
- npm warns that esbuild's install script is blocked. The build works without it.
- `npm audit` reports one high finding, `ws`, which comes in through the test library happy-dom. It isn't in the plugin.
- `scripts/docs/` and `scripts/benchmarks/` need a `docs/` folder that upstream doesn't publish, so they don't run here.

## Merge an upstream release

```bash
git fetch upstream --tags
git switch main && git merge --ff-only upstream/main && git push origin main
git switch fg-main && git merge main
```

1. If `--ff-only` fails, upstream rewrote its history. Stop and find out what changed before going on.
2. Resolve conflicts in the source by hand. If `main.js` or `styles.css` conflicts, a build of ours was committed by mistake: take upstream's with `git checkout main -- main.js styles.css`.
3. Run the whole check above, then `git restore main.js styles.css`.
4. Read what changed in settings loading (`loadSettings` in `src/main.ts`): it rewrites saved settings, and an older version may not read them back.
5. Read the outgoing diff, then push `fg-main`.

## Install into fg's vault

**Only when fg has said so.** The target is `$FG_VAULT_ROOT/.obsidian/plugins/lorebase/`. Never open or copy its `data.json`.

1. Try the change first in a throwaway vault with made-up notes, outside the synced vault.
2. From a clean `fg-main` with the whole check passing, build and copy three files:

   ```bash
   npm run build
   cp main.js styles.css manifest.json "${FG_VAULT_ROOT:-$HOME/_fg3}/.obsidian/plugins/lorebase/"
   git restore main.js styles.css
   ```

3. Turn the plugin off and on in Obsidian, then open the library and check the change.
4. The vault's sync carries the plugin folder to the other machines. Each one loads it the next time Obsidian or the plugin restarts.

**To undo:** the stock files are on upstream's [releases page](https://github.com/murchi1k/obsidian-lorebase-plugin/releases), and are the committed copies on `main`. If our version changed how settings are saved, say so to fg before installing, because the stock files don't undo that.

**If Obsidian offers a Lorebase update,** don't click it: merge the release here and install again. An update puts the stock build back.
