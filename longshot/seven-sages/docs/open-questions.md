# Open questions: tickets 16, 31, 37, 44, 54, 55

Quotes are from Longshot's types (`types/longshot.d.ts`). Names not confirmed by a game run are marked.

## #16 Sages out of the world: built
- `actors.despawn`: "Takes away an actor the game has (one it placed, or made itself): the game's own delete."
- Built as a despawn, not a hide. `setVisible` leaves the model in place: "a hidden actor is still there, and still hits and can be hit." A hidden sage would still block and still talk.
- Only in `play`. A scene (`movie`) is never touched, and a sage found in a scene waits for play.
- Unconfirmed: the three actor files (`Npc_Kokiri_Saria_*`, `Npc_Goron_Darunia_*`, `Npc_Hylia_Sheik_*`). Read from flag-names.tsv only.
- Off by default (the `sages-away` setting): without a seed, removing them would lose Saria's Song, the Goron's Bracelet and the warp songs. The seed keeps those checks empty of anything needed.
- Risk: a story event that waits on a removed actor could stall. If a run shows that, switch to `setVisible(false)` for that sage.

## #31 Saria's Song climb: not built
- **Being built** as its own small mod with hook sites on the game's climbable-wall check, found 2026-12-25. The notes below are why scripts alone can't.
- No climb in the API. `player.state()` has no climbing field. Link has no velocity write: `PlayerState.velocity` is read-only.
- `player.setPosition`: "`exact` sets him there at once, with no collision". Stepping Link up a wall with it skips collision and has no climb animation. Sound: no.
- The original's climb is the `ClimbEverything` cheat, a game cheat CVar. Longshot exposes no such cheat here.
- Replacements for the player to pick (none needs a guessed name):
  1. Run speed: `player.setSpeedRate(rate, { gait: "run" })` for 20 seconds, ended on the title screen and on a load.
  2. Small enemies scatter: the Spooky Mask push from #55, for 20 seconds.
  3. Heart drip: `player.set({ life })` a quarter heart at a time for 20 seconds, capped at `maxLife`.

## #37 Nocturne, guards ignore Link: not built
- `actors.answer` answers only: "`isDead`... `isThrown`... `isPutAway`". No notice query. Nothing clears a target.
- `ActorInfo.target` is read-only: "Who it has in its sights... read from the game's code, not confirmed by a run yet."
- `content.tree` (needs `content.add`, not in `mod.toml`): "A new actor uses it where one of its components names it". A tree for an existing guard needs `content.changeActor`, which "changes one of the game's own actors". That is a build-time pack, the node names are from the game's AINB files (not here), and the guards' file names are unknown.
- Recommend: leave empty. A tree route is possible only after a pack build proves it. Replacements as for #31.

## #44 Farore's Wind anywhere: not built
- No API restriction is named. The rule is in the game, not Longshot. `travel.rs` only mentions the spell as a way out.
- Flags: `WarpPoint_FaroreWind` (struct: `Pos`, `BancName`), `Sequence_IsWarpByFaroreWind` (bool, the warp), `HavePlayedEvent.FaroreWind` (bool, set once, so it cannot count casts), `WarpPoint_FaoreWind_FirstTime` (sic, from the game).
- A cast cannot be told apart from these flags. Link's cast animation name is not known (`actors.animated` would show it on a run).
- Recommend: one probe run casting in a dungeon and outside. Log `actors.animated` names and the struct's values before and after each cast. Then decide.

## #54 Skull Mask, undead ignore Link: not built
- Freezing is not ignoring: "Holds the actor still... the game skips its whole update". Not built, as the brief says.
- Same wall as #37: no notice query, and `content.tree` / `content.changeActor` need a pack build. The Skull Mask also needs a tree per undead actor (ReDead, Stalchild, Stalfos, Poe, Wallmaster, Dead Hand), and the patch must leave the required Forest Temple Stalfos fight startable.
- Worn check for when it is built: `PlayerStatus.IsActiveHeadArmor` and `PlayerStatus.EquipHeadArmor` (text, `Armor_Child_Mask_Skull`, from longshot-src's debug cheats).

## #55 Spooky Mask, small enemies run: built, not seen in a run
- Push: `actors.setVelocity`, 3 m/s away from Link (the original's 5 units a frame at 20 a second), every 3 frames, within 400 units (about 12 m) of Link.
- Walls: no ray. A velocity write goes through the enemy's own collision ("a character's own behaviour sets its velocity again"), so the enemy should stop at a wall. Unconfirmed; add `world.ray` if one grinds.
- Mask: `PlayerStatus.IsActiveHeadArmor` = 1 and `PlayerStatus.EquipHeadArmor` = `Armor_Child_Mask_Spooky`, checked before any enemy list.
- Enemy names are prefixes from flag-names.tsv, unconfirmed as `ActorInfo.type`. Undead and bosses are not in the list.
