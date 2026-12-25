# Seven Sages on Clawshot (overlay)

We do not keep a fork of Clawshot. This folder is a small overlay that runs Clawshot's own command line
(`python -m clawshot`) with the Seven Sages options. Upstream is pinned in `UPSTREAM`.

| File | What it is |
| --- | --- |
| `UPSTREAM` | the repository URL and the pinned commit |
| `seven_sages.py` | builds Clawshot's argument list for one sage and runs it (`--dry-run` only prints it) |
| `preset.toml` | the forced options and the Seven Sages choices |
| `sages.toml` | each sage: name, age, home, kit Clawshot can start with, and the kit items it cannot |
| `PRESET.md` | verdict on every one of the 65 settings in the original preset |
| `test_seven_sages.py` | pytest; needs no game files |

## Run

```sh
python seven_sages.py --sage impa --seed abc --out /path/to/empty/folder --dry-run
CLAWSHOT_DIR=/path/to/clawshot OOT_ROMFS=/path/to/your/romfs \
  python seven_sages.py --sage impa --seed abc --out /path/to/empty/folder
```

`--seed` takes a number or any text (the same text always gives the same seed). `--clawshot` and `--romfs` may be
given instead of the environment variables. Clawshot needs its own dependencies (`zstandard`); with `uv` installed
the wrapper runs Clawshot through `uv run --project <clawshot>`. Generation writes `<out>/romfs`, `<out>/spoiler.json`
(Clawshot's) and `<out>/seven_sages.json` (sage, age, home, kit passed, kit not passed).

Every run prints the kit it passes and the kit it cannot pass. Nothing is dropped silently.

## What is forced, and why

- `--songs anywhere`: the sages who taught songs are gone (ticket 19).
- `--exclude-locations` with the nine checks no sage can reach: Saria's song, Darunia's gift, the six Sheik songs and
  the Light Arrows scene. Names come from `src/clawshot/data/world/*.toml` (the test checks them against a clone).
- `--forest open`: Mido steps aside and the forest exit is open (ticket 60). Only added if the Clawshot in use lists
  `open` for `--forest`. The original's `ClosedForest = Off` means the same thing.
- No option changes these. The wrapper has no override flags, and the tests check that the forced options are present
  and that `--skip`, `--songs song` and `--forest closed` never appear.

## Kits

Each kit item is passed as a starting item where Clawshot's audited list (`generate/starting.py`) has it. Not passed:
Deku Sticks and Deku Nuts (Clawshot offers only the bag capacity), Bombchu Bag (Darunia), Bunny Hood and Lens of Truth
(Impa; masks and the Lens are refused), Gerudo Card (Nabooru). Starting age and place are not in Clawshot, so every
seed starts as a normal child at the normal spawn; `sages.toml` records the age and home for the spoiler only.

## Known blockers (not faked around)

1. **The nine exclusions need game files.** Clawshot checks that an excluded check holds no progression. Those nine
   checks keep their vanilla items unless a Gift shuffle moves them, and the Gift shuffle reads the romfs census
   (`gifts.seed_setup`). Clawshot refuses the seed before any fill, with `Excluded locations still hold unshuffled
   progression`. A logic-only run with the nine excluded refused all 35 sage seeds the same way.
2. **Door of Time open conflicts with the Scrub shuffle.** Clawshot refuses `door_of_time = open` with the Chest, Shop,
   Scrub and Token shuffles on, because of `age_return_guarantee`: the return kit needs Sarias Song and the Ocarina at
   checks the adult cannot reach first, and Sarias Song is one of the nine. With Scrub off, the same door setting
   passes the refusal and fills (one-seed diagnostic). Changing `age_return_guarantee` is a logic override Clawshot
   allows, but nothing here turns it off; the choice belongs to the maintainers.
3. **The Scrub shuffle fails the logic fill.** In a logic-only run without the nine exclusions, every one of the 35
   sage seeds (5 per sage, 2 fill attempts each) failed with `no beatable fill`; the reasons seen include
   `no reachable location for 'Buy Deku Nut (5)'` and `'Buy Half Milk'`. Chest, Chest+Shop and Chest+Token fill
   (one seed each). The preset's Scrub shuffle is the setting to decide on.
4. **Starting age and place**: not supported by Clawshot (its research list).

## Pulling Clawshot upstream changes

1. `git -C <clawshot> fetch origin` and check out the new commit in a scratch clone (do not edit the read-only clone).
2. Update `commit` in `UPSTREAM`. Check that `--forest` still lists `open`, that the nine names still exist
   (`CLAWSHOT_DIR=<clone> python -m pytest longshot/clawshot`), and that the kit names still exist.
3. Re-run `SOH_PRESET=<original json> CLAWSHOT_DIR=<clone> python -m pytest longshot/clawshot`.
4. Update `PRESET.md` for any option that changed.

## Tests

```sh
python -m pytest -q longshot/clawshot/test_seven_sages.py                      # no game files, no clone
CLAWSHOT_DIR=<clone> python -m pytest -q longshot/clawshot/test_seven_sages.py  # also checks names and flags
CLAWSHOT_DIR=<clone> SOH_PRESET="<original json>" python -m pytest -q longshot/clawshot/test_seven_sages.py
```

With a clone, the run needs the clone's dependencies (`uv` in that folder), since the kit-name test imports Clawshot.
