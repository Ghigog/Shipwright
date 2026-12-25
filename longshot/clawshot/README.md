# Seven Sages on Clawshot (overlay)

Not a fork: this folder runs [Clawshot](https://github.com/hiKareeem/clawshot)'s own command line with the Seven
Sages settings, from a temporary copy of your checkout with `patches/*.patch` applied. Your checkout is not changed.
`UPSTREAM` pins the commit the patch was made for.

## Run

```sh
# a real seed (mod folder), from your own game files
python seven_sages.py --sage impa --seed abc --out /path/to/empty/folder \
  --clawshot /path/to/clawshot --romfs /path/to/your/romfs
# fill and check only, no game files: writes spoiler.json, no mod
python seven_sages.py --sage impa --seed abc --out /path/to/empty/folder --clawshot /path/to/clawshot --logic-only
# print the command and the kit
python seven_sages.py --sage impa --seed abc --out /path/to/empty/folder --dry-run
```

`CLAWSHOT_DIR` and `OOT_ROMFS` can replace `--clawshot` and `--romfs`. `--seed` takes a number or any text. You need
`git`, and either `uv` or a Python with Clawshot's dependency (`zstandard`). Besides Clawshot's `spoiler.json`, the
output holds `seven_sages.json` (sage, age, home, kit passed and not passed).

## Settings

`preset.toml` holds them; `PRESET.md` has the verdict on each of the 65 original ones. Songs anywhere, the nine
excluded checks and the open forest have no override. The one addition to the original choices is Clawshot's `Gift`
shuffle (gifts and songs): without it songs cannot move and the nine checks keep their vanilla items.

## The patch

`patches/0001-seven-sages-exclusions.patch` changes nothing unless checks are excluded:

- Clawshot always leaves Darunia's gift vanilla (it is where child strength comes from), then refuses to exclude it.
  The patch lets it move when it is excluded, so it holds junk. Logic never counts on a child finding the Goron's
  Bracelet anywhere else, so child strength is in logic only through Darunia's own kit.
- Clawshot's check of exclusions, run before it opens the game files, skipped the Scrub shuffle's own setup and
  dropped its unmovable-gift list, and so refused seeds that could be filled ("no compatible capacity").

`patches/0002-chests-first.patch` (ticket 21) adds a chest-first step to Clawshot's fill. The wrapper turns it on; set
`CLAWSHOT_CHEST_FIRST=0` for the stock fill. With it on:

- Important items (progression) take reachable empty chests first. One name in eight is held back: it skips that step
  and prefers any other reachable spot, and takes a chest only when none is reachable.
- Priority items take the chests that are left, before junk. Junk fills the non-chest spots first.
- A chest-first attempt that fails is filled again the stock way for that attempt, so the flag never makes a seed
  unfillable that stock fills. `--logic-only` prints how often that happened (`fallbacks`).
- Beatability is still checked by Clawshot's own logic. The flag is not part of the `CS1` settings string, and stock
  Clawshot knows nothing of it, so a seed is reproduced only through this wrapper with the same flag. `seven_sages.json`
  records it as `chest_first`.
- Some chests still hold junk (about 8 to 16 of 179, against about 31 in a stock fill): ammunition, capacity upgrades and
  200-rupee gifts are placed by Clawshot's own earlier steps, before the chest-first one.
- The cited original (`fill.cpp` in the Shipwright checkout) has no chest-first code, so the rule follows ticket 21's text.

`--logic-only` prints a `chest counts:` line: chests, chests holding junk (neither progression nor priority), important
items, and important items outside chests (over the shuffled locations).

`patches/0003-chest-size.patch` (ticket 22) adds `clawshot/patch/chest_size.py`: a big chest for important items,
Heart Containers, Double Defense and bottles, a small one otherwise. **It is OFF: nothing calls it.** A chest's size is
its actor name (`Obj_TBox_A_01` small, `Obj_TBox_A_02` big, `clawshot/chest_openings.py`), and the opening event and
the dungeon-item grant follow that name (`source_for`; `plan.py` refuses a small chest for any dungeon item but a small
key). So a swap is more than the name, and whether the swapped chest opens and counts correctly needs the game files.
It is unit-tested on made-up records only. Wiring it into `plan.py` waits for that check.

## Known limits

- **No real seed has been made or played.** `--logic-only` uses an upper bound on which gifts can move (the game
  files can only hold more of them vanilla), so a real run may still refuse or differ. Rewriting Darunia's gift is
  untried in game.
- **Age and home are not in the logic.** Clawshot cannot start elsewhere, so every seed is proven beatable for a
  child at the normal spawn, not for an adult Rauru, Impa or Nabooru at their homes.
- **Kits are partial.** Not passed: Deku Sticks and Nuts (Saria), Bombchu Bag (Darunia), Bunny Hood and Lens of Truth
  (Impa), Gerudo Card (Nabooru). Something else has to give them.
- **Tunics can still be found.** Darunia's Goron Tunic and Ruto's Zora Tunic each have a second copy that stays in
  the world.
- Ruto's open Zora's Fountain is not in the seed. Settings marked `missing` in `PRESET.md` are not applied.

## Updating the pin, and tests

Change `commit` in `UPSTREAM`, rebase the patch if it no longer applies, then run the tests against the new checkout:

```sh
python -m pytest -q longshot/clawshot/test_seven_sages.py    # no checkout needed; some tests skip
CLAWSHOT_DIR=<clone> SOH_PRESET="<original json>" python -m pytest -q longshot/clawshot/test_seven_sages.py
```
