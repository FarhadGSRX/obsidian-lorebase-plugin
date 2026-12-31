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

## Try it in the real Obsidian

Do this before asking fg to try a build. It uses its own profile and a throwaway vault, so his vault and settings aren't touched.

1. Make a vault folder with the build's `main.js`, `styles.css` and `manifest.json` in `.obsidian/plugins/lorebase/`, a small `data.json` of your own, never his, and `["lorebase"]` in `.obsidian/community-plugins.json`.
2. Make a profile folder. Copy his `%APPDATA%/obsidian/obsidian-<version>.asar` into it to test the version he runs, and write `obsidian.json`: `{"vaults":{"aaaabbbbccccdddd":{"path":"<vault>","ts":1767180000000,"open":true}}}`.
3. Start `C:\Program Files\Obsidian\Obsidian.exe` with `--user-data-dir=<profile>`, `--remote-debugging-port=9377` and `--remote-allow-origins=*`, and keep its process id.
4. Drive it with `node _ws/scripts/obsidian-eval.mjs <script.js> [shot.png]`. In the first script, call `app.plugins.setEnable(true)`, then `app.plugins.enablePluginAndSave('lorebase')`. Two dialogs come up at the start ("Do you trust the author of this vault?" and Lorebase's "What's new"), so close both.
5. Settings open in a window of their own. Reach it through `app.setting.activeTab.containerEl`, and give `Settings` as the third argument for a picture of it.
6. End that process id and its children when you're done, and no other Obsidian.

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
