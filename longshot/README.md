# Seven Sages for Longshot

The Seven Sages mod rebuilt for the Ocarina of Time remake on [Longshot](https://longshot.magicbean.dev) 4.3.1. The
original (the Ship of Harkinian version) stays in `soh/`; nothing here is built with it. Work is tracked in the issues
labelled `seven-sages-port`.

| Folder | What it is |
| --- | --- |
| `seven-sages/` | The mod itself, a Longshot script mod in TypeScript |
| `proof/` | A separate mod for checking untested Longshot features in the game, and the climb test for Saria's Song |
| `clawshot/` | The Seven Sages seed preset for the Clawshot randomizer |
| `docs/` | What the original's enhancement preset needs in the remake |
| `tools/bench/` | A small fake game, so the tests run without the game or Longshot |

No game files, generated seeds or Longshot's own type files belong in this folder.

## Checking a change

```sh
node longshot/tools/bench/run.mjs                      # the mod's tests (Node 22.15 or later)
node longshot/tools/bench/run.mjs longshot/proof       # the proof mod's
cd longshot/seven-sages && Longshot.exe mod types      # once, and after each Longshot update: writes types/
Longshot.exe mod check --types && Longshot.exe mod test   # Longshot's own check, which has the last word
```

## How the mod is laid out

- `src/core/`: what every feature shares. Song and warp detection, magic, timers, area effects, names, units.
- `src/songs/`, `src/items/`, `src/sages/`: one file for each feature, exporting `start()`. `src/main.ts` calls them all.
- `test/`: one test file for each feature.

## Conventions

- A feature never edits another feature, and never writes magic, timers or freezes on its own: `src/core/` does that.
- Every song effect goes through `onFreeSong` or `onDeclinedWarp`, so it is paid for once and never fires at a puzzle.
- Holding an enemy still goes through `core/freeze.ts`, and Link's speed through `core/speed.ts`: a mod has one of each.
- Timed effects use `buff` or `drip`. They pause with the game and end when a save loads.
- Ask `supports(feature, name)` before using anything the types mark Preview, and do nothing without it.
- Numbers a player would notice are named constants at the top of the file, with the unit in the comment.
- A name read from the game (an actor, a flag) goes in `src/core/names.ts` with where it came from. Unconfirmed ones say so.
