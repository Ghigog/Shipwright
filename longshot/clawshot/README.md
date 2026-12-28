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
# a real seed to play beside OoT Character Select (see below)
python seven_sages.py --sage impa --seed abc --out /path/to/empty/folder \
  --clawshot /path/to/clawshot --romfs /path/to/your/romfs --beside "/path/to/OoT Character Select"
# print the command and the kit
python seven_sages.py --sage impa --seed abc --out /path/to/empty/folder --dry-run
```

`CLAWSHOT_DIR` and `OOT_ROMFS` can replace `--clawshot` and `--romfs`. `--seed` takes a number or any text. You need
`git`, and either `uv` or a Python with Clawshot's dependency (`zstandard`). Besides Clawshot's `spoiler.json`, the
output holds `seven_sages.json` (sage, age, home, and the kit: what the seed gives, what the mod gives, what is never relied on).

## Where each seed starts

`sages.toml` says how each sage begins, and `patches/0004-sage-start.patch` (ticket 20) makes Clawshot fill and prove the
seed from there:

- **Age and home.** The search starts at the sage's home, at their age, instead of child Link's house.
- **Kit.** The seed counts on every lasting item in the kit. Clawshot can't start with the Lens of Truth or the Gerudo
  Card, so the Seven Sages mod gives those and the logic counts on them. Things that run out are never relied on.
- **No second copy** of a kit item is hidden in the world; its place holds rupees. An upgrade loses one copy per level.
- **Rauru, Impa and Nabooru become a child by the mod's Song of Time**: an ocarina, the song and a magic meter, in
  Hyrule Field. The Door of Time can't open for them first, since it waits for two scenes only a child can play. The seed
  always leaves those items in reach when a child is needed.
- **Night, for those three,** counts only once the clock runs (after Zelda and the first walk into the field, as a child).
- The mod takes a sage home on each load, so home counts as a place they can always get back to at their own age. At the
  other age it isn't counted on, only checked (2026-12-27): with nothing but the kit, every sage can walk from their
  `reload` place to all that is in reach from the Temple of Time or Hyrule Field. Check again when a `reload` changes.

**These seeds need the Seven Sages mod.** It sets the age and home, gives the rest of the kit and changes the song.

The mod's half is `../seven-sages/src/sages/` (`sages.ts`, `kits.ts`). A test fails when the two disagree.
A real seed also adds the flag `SevenSages.Seed.<id>` to the game's list, so the mod can tell whose seed it is by whether
the flag exists. It was in the first real seed's flag list; the mod reading it in the game is untried.

## Playing beside OoT Character Select

Both mods change `RSDB/ActorInfo` and `GameData/GameDataList`. By its 4.3.1 source, Longshot takes each of those whole
from the mod that is lowest in its list, so without a merge the seed loses its flags or the characters lose theirs.
`--beside MOD` writes both mods' changes into the seed (`merge_beside.py`); `--merge-seed SEED` does it for a seed you have.

- **Put the merged seed below the other mod in Longshot's list**, and make it again when that mod is updated.
- Longshot merges the text archives and the size table by itself, so those stay as they are, apart from the seed's own
  size entries for the two merged tables.
- Tried on the first real seed (Impa) with Character Select: all changes of both were there on a separate count. Not played yet.
- It stops, and says where, if both mods change one thing differently or share a file it doesn't know.
- The merged seed holds game data and the other mod's rows. Keep it on your own computer.

## Checking that seeds can be finished

```sh
python check_sages.py --seeds 20 --clawshot /path/to/clawshot     # every sage; --sages impa rauru for some
```

Every seed made with `--logic-only` is finished twice: by Clawshot's own search, and by `replay.py`, a plain walk from the
sage's home that shares the rules but not the search. Both must take exactly the same items.

## Settings

`preset.toml` holds them; `PRESET.md` has the verdict on each of the 65 original ones. Songs anywhere, the
excluded checks and the open forest have no override. The one addition to the original choices is Clawshot's `Gift`
shuffle (gifts and songs): without it songs cannot move and the excluded checks keep their vanilla items.

Every story skip Clawshot has is on (`[skips]` in `preset.toml`): the opening, Saria at the door, the Deku Tree's talks, the
owl, Saria's goodbye, Zelda's courtyard and the first sword pull. Clawshot calls most of them experimental. They don't
change where items are. Boss intros stay. The other sages' scenes and song lessons go with `patches/0005`.

A new save starts with every small key of the Forest, Fire, Water, Shadow and Spirit Temples and the Gerudo Training
Ground, one for each lock (`[start_keys]` in `preset.toml`, `patches/0006-start-keys.patch`). With Saria's Song a lock can
be reached by climbing before the ones the logic opens first, and a key spent there could be the one a seed needs
elsewhere. The chests those keys were in hold junk; boss keys stay hidden. Set `enabled = false` to put the keys back,
which is only safe if nobody can climb inside those places. It needs a new game, and is untried in the real game.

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

`patches/0005-sages-away.patch` takes the other sages out of a sage's seed (the seed's sage is one of them). It has no option:

- `clawshot/patch/sages_away.toml` lists each place a story script starts a sage's scene. The scene is stepped over there,
  never cut short from inside, so the story steps around it stay the game's own. What it gave (a medallion, a stone, the
  Light Arrows spot's item) arrives in the plain item window. A script that differs from the table is refused.
- Song lessons never play and give nothing. The logic holds only junk there (`exclude_locations` in `preset.toml`).
- Nobody answers Saria's Song.
- The world starts as if child Link had met Zelda: no courtyard, no send-off, and the third stone doesn't start her escape.
  Malon and Talon are home. The logic starts from the same place. Zelda's Letter comes with the mod's kit
  (`[forced] mod_items`), because the gate to Death Mountain asks for it.
- The characters themselves are taken away by the mod (`seven-sages/src/sages/absent.ts`).
- The finale has no Zelda. The tower's fall leads straight to the last field, so there is no escape. The Master Sword comes
  back in the dark between the two halves of the fight, Ganon is held down by his own timing, and his end leads to the
  credits. Zelda's few spoken lines during the fight (`advise12` and its neighbours) come from Ganon's own files and stay.
- Jabu-Jabu needs no Ruto. The holes open on arrival, the switch for two asks for the player alone, the door that closed
  when its switch was let go stays open, and Big Octo's fight starts at his door. Two of the dungeon's room files change by
  one value each.
- Still there: Nabooru's knight fight keeps its intro, as in the original mod.

Checked against the game's own scripts (all edits fit together) and in unit tests on invented ones. **Not yet played.**

## Known limits

- **No real seed has been played.** One was made from the game files (Impa, 2026-12-26). `--logic-only` uses an upper bound on which gifts can move (the game
  files can only hold more of them vanilla), so a real run may still refuse or differ. Rewriting Darunia's gift is
  untried in game.
- **Untried in game: an adult who never drew the sword.** Clawshot's adult rules assume Link once did. If some adult event
  in the remake waits for that, a seed for Rauru, Impa or Nabooru could ask for something that isn't there yet.
- **Tunics on a shop shelf stay for sale.** Every other copy of a sage's plain kit items leaves the world. A Gerudo Card
  also stays at its native check, because Clawshot never moves it.
- Ruto's open Zora's Fountain is not in the seed. Settings marked `missing` in `PRESET.md` are not applied.

## Updating the pin, and tests

Change `commit` in `UPSTREAM`, rebase the patch if it no longer applies, then run the tests against the new checkout:

```sh
python -m pytest -q longshot/clawshot/test_seven_sages.py    # no checkout needed; some tests skip
CLAWSHOT_DIR=<clone> SOH_PRESET="<original json>" python -m pytest -q longshot/clawshot/test_seven_sages.py
```
