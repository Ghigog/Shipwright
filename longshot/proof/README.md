# Seven Sages proof

A test mod that checks, in the game, the Longshot features the Seven Sages mod depends on.
It needs one OK in the launcher, as the climb test hooks the game's own code, and then a new build of the game.

## Running it

1. Turn it on in the Mods tab and load any save.
2. Press **F3** for the items the checks need. **F4** goes to the next place (Hyrule Field, Goron City, Death
   Mountain Trail, Graveyard) and **F12** switches age.
   Then go to a field with an ordinary enemy. Stand near it, a bombable wall and a torch (all within 10 m).
   For the torch check, Goron City is best: its torches have named flags.
3. Press **F7** to run the next check. Its notice says what to look at.
4. Press **F7** for the next check, or **F10** to repeat the last one. (Keys are settings.)

## The checks, in order

1. freeze: the nearest enemy stops for 5 seconds.
2. damage: the enemy takes a 4 quarter-heart hit.
3. damageTaken: for 10 seconds Link takes no damage. Let an enemy hit him.
4. damageDealt: one hit on the enemy with its damage scaled to 0.
5. bomb: a bomb appears 1.5 m in front of Link and is lit. Stand by the wall.
6. torch: torches within 10 m are described and lit; changed flags are logged for 30 s.
   Light one torch by hand while that runs.
7. speed: Link moves at half speed for 5 seconds.
8. prices: for 30 seconds shop prices are 1 rupee. Open a shop to see it.
9. navi: Navi speaks one line, if this build has her voice.
10. travel: asks to travel to Hyrule Field. Last, because it leaves the map.

**Climbing:** **End**, or Saria's Song, makes every wall climbable for 20 seconds (`sites.toml`, `rules.toml` and
`src/climb.ts`). Its log lines start with `CLIMB`.

A check that cannot run yet (no enemy or torch in reach) says so, and F7 tries it again.

## Where the results are

Each result is a log line starting `PROOF`, in:

    %LOCALAPPDATA%\Longshot\data\versions\<version>\builds\default\diagnostics\logs\longshot_log.txt

Each check logs the raw value it got back. The mod also logs, all along: new Link
animations (once each), songs with Link's movement for 10 s after, new actor files near
Link (once each), and thrown actors.

Not covered: the content stage (content.place, content.text, content.tree) and nav.travel.
