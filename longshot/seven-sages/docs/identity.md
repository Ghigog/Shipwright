# Sage identity: #15 verdicts, and what a script can recolour (#14)

Values: `src/sages/palette.ts`, from `SevenSagesSageCosmetics.cpp`. Callers: `sageColour(role)` in `src/sages/colours.ts`.

## #15: the parts of a sage's identity

| Part | Verdict | Reason |
| --- | --- | --- |
| HUD layout | No | `setHudVisibility` hides only the minimap, lock-on and the D-pad icons. Moving the rest means `hideGameHud()` (its doc is one line, with no element list) and redrawing hearts, magic, buttons and rupees by hand. Too much for a shift in position. |
| Body proportions | No | The API scales only the mod's own world models (`setScale`). Nothing scales Link or another actor. |
| Fairy | No, not per save | Models change through the content stage (`content.actor`, `content.modelOf`), which runs at game start from profile settings. A save's scope reads its default there. |
| Voice and instrument | No | `actors.playSound` plays only the keys an actor already has. New sounds are `content.sound`, applied at game start, so not per save. Navi says only the game's own lines (`navi.lines()`). |

No part is a yes, so #15 has no sub-tickets.

## #14: what a script can recolour

- **Tunics: no.** `setMaterialVisible` hides a material and sets no colour. Content skins apply at game start only.
- **Hearts, magic, buttons: no, for the game's own HUD.** The HUD can't hide them one by one. A mod-drawn HUD could read life, max life, rupees (`player.state()`) and magic (`player.magic()`), but `hideGameHud` is undocumented, so it is not built.
- **Rings (`core/area.ts`): yes.** `gfx.world.circle` takes a colour.
- **Temporary hearts: yes.** They are the mod's own `Icon`, which takes a `tint`.
- **Notices: no.** `notify` takes text, `key` and `seconds`, and draws in the player's theme.
- **Spells and effects: no.** `particles.replace` swaps one game effect for another. `gfx.programs.afterDraw` tints a whole render program, and no program keys are documented.

## Build-time route for tunics (not built; needs the game)

1. Find Link's model and its tunic material names: `Longshot.exe mod shapes` (reads the game's files). Link's actor name and texture names are unconfirmed.
2. Make per-sage tunic PNGs (the game reads no JPEG) with the values in `palette.ts`: Kokiri = base, Goron and Zora = its shades.
3. Serve them with `content.actorChange({ actor, skin: { <texture name>: "skins/<file>.png" } })`. Longshot builds the skin on the player's PC from their own game, so no game file ships. Unconfirmed for Link: that his actor takes a `skin`.
4. Gap: the content stage runs once at game start, so one skin set is live per session. A per-sage set would be chosen by a profile-scope setting, not per save.
5. Check with `Longshot.exe mod check --types && Longshot.exe mod test`.

## Who uses them

- The rings of the Lullaby and the hammer (`visibleColour()`). Rauru's own colour is near black, so he gets his magic colour, white.
- The temporary hearts of the Sun's Song, the same way.

## Shades (Kokiri / Goron / Zora / Double Defence)

- Rauru: 45,45,45 / 17,17,17 / 140,140,140 / 17,17,17
- Saria: 110,225,70 / 61,124,39 / 175,239,153 / 61,124,39
- Darunia: 215,75,20 / 118,41,11 / 233,156,126 / 118,41,11
- Ruto: 40,130,220 / 22,72,121 / 137,186,236 / 22,72,121
- Impa: 130,60,170 / 72,33,94 / 186,148,208 / 72,33,94
- Nabooru: 235,190,20 / 129,105,11 / 244,219,126 / 129,105,11
- Zelda: 225,225,225 / 124,124,124 / 253,253,253 / 124,124,124

## The sage's own model (#65)

`src/sages/character.ts` makes the save's sage the character of snaildev99's
[OoT Character Select](https://github.com/snaildev99/OoT-Character-Select) (0.2.2), when that mod is on. Confirmed in game: the mod
runs on Longshot 4.3.1, and a new save's Link became Saria by himself. Seen in game too: the start as Saria, and no gloves on adult Saria.

- The number is held to the sage's for the whole save. Ruto and Zelda have a child and an adult model, and change with Link.
- A new model needs Link made again. An age change and a load do that. Otherwise Character Select does it as the - menu closes, so
  the mod opens and closes that menu once by itself. A map change alone does not make Link again (read in the log).
- The pause menu's figure is an actor of its own (`PouchPlayer_Child`, `_Adult`). The game makes it as a map loads, but only when there
  is none or its age is wrong, so in a new game it stayed Link. A new save's sage of Link's own age therefore goes to the other age
  and back on the way home (`home.ts`, `remake`), which makes both him and the figure, and needs no - menu. `coming.ts` sets the
  number to the new age's before each change our mod asks for. Known gap: at the Door of Time the figure of Ruto and Zelda is made
  with the old age's number, until the next load.
- `cover.ts` puts a dark cover with the sage's medallion over the picture, from a new save's first frame until the sage is made and
  home. The sage is made before the journey (unless an age change will do it), so Link is not seen. It goes by itself after 60 s.
- Saria, Darunia, Rauru, Impa and Nabooru have one model, used at both ages. No sage but Ruto and Zelda has a second in the game.
- The game holds a bomb to `Weapon_R` (`PlayerLifterParam`). In Link's pose that bone goes between the hands. Read in the game on
  Saria, it stays in the right hand's grip instead, 13 cm to the side as a child, though the wrists are where the pose puts them.
  What stops it is not known. `carry.ts` poses the bone between the wrists, upright, while something is lifted or carried. Seen in
  game: the bomb follows. About a second later the left hand turned
  inward: the game's hand IK (`HandIKSettingsParam`, `Player_Child_Lift`) reaches for points around `Weapon_R`, very likely where the
  animation has it and not where we put it. So the arms are set back to the animation's too.
  Seen in game: as a child both hands hold the bomb. As an adult the left forearm stuck out to the side. The IK very likely takes the
  parent of the wrist for the elbow, which on a sage is Character Select's still bone `Fx_Wrist_L`: at the elbow as a child, 11 cm away
  as an adult. So as an adult those bones are set back too. That part is not yet seen in game.
- The pause menu's figure wears gauntlets, tunics and boots of its own, which exist only while the menu is up, when a script can hide
  nothing. `longshot/tools/hide_gear.py` makes copies of those six pieces, from the player's own game, that draw nothing and hide
  nothing on the wearer. Its output goes into the installed mod's `romfs` and never into this repository. Seen in game: no gauntlets. Known
  cost: the gauntlets and boots also draw nothing when picked up, as they share the model, and plain Link looks bare-handed.
- Link's adult gauntlets, Goron and Zora tunics, and Iron and Hover Boots are models of his size, drawn over the sage. `gear.ts`
  hides them on every sage. They also hide some of the wearer's own materials by name (`Mt_Glove...`, `Mt_Boots...`, the tunic's), so
  a sage whose model uses such a name could lose that part: to look for in game.
- To take the Characters page out of the - menu, move two files out of the installed `OoT Character Select/romfs/Sequence`:
  `ImportantMenu.module.ainb` (L and ZL on Key Items) and `MinusMenu.module.ainb` (the way to the page). The game then uses its
  own two. Keep `MinusMenuToMain.module.ainb`, which holds the swap. Read from its `mods/build.py`, not yet tried.
