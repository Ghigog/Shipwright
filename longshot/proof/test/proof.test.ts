import type { Tests } from "longshot/testing";

// The bench keeps an animate() that testing.d.ts does not list yet.
const animate = (game: object, key: string, name: string) =>
  (game as { animate(key: string, name: string): unknown }).animate(key, name);

/** The log lines that contain a text, in order. */
const lines = (game: { logs: { text: string }[] }, text: string) => game.logs.filter((l) => l.text.includes(text));

export default {
  "a new Link animation is logged once, and another actor's is not": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    await game.frames(2);
    animate(game, "Player", "Hammer_Swing");
    animate(game, "Player", "Hammer_Swing");
    game.setActor("octo", { file: "Enemy_Octorok", position: { x: 30, y: 0, z: 0 } });
    animate(game, "octo", "Roll_Away");
    await game.frames(3);
    assert.equal(lines(game, "passive animation: Hammer_Swing").length, 1, "once, however often it plays");
    assert.equal(lines(game, "Roll_Away").length, 0, "an enemy's animation is not Link's");
  },
  "a song logs Link's movement for 10 s, then stops": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    await game.frames(2);
    game.playSong("songOfStorms");
    await game.frames(30 * 11, { dt: 1 / 30 });
    assert.equal(lines(game, "passive song: songOfStorms").length, 1, "the song");
    assert.equal(lines(game, "passive movement").length, 10, "ten samples, one a second");
    await game.frames(30 * 5, { dt: 1 / 30 });
    assert.equal(lines(game, "passive movement").length, 10, "no more samples after the 10 s");
  },
  "an actor near Link is logged once by its file, and a far one is not": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    game.setActor("frog", { file: "Obj_Frog_A", position: { x: 3, y: 0, z: 0 } });
    game.setActor("far", { file: "Obj_FarAway", position: { x: 40, y: 0, z: 0 } });
    await game.frames(30 * 7, { dt: 1 / 30 });
    assert.equal(lines(game, "passive actor: Obj_Frog_A").length, 1, "near, once");
    assert.equal(lines(game, "Obj_FarAway").length, 0, "out of 15 m, not logged");
  },
  "with no Link on screen nothing breaks": async (game, assert) => {
    await game.frames(30 * 5, { dt: 1 / 30 });
    assert.equal(lines(game, "passive actor").length, 0, "nothing to scan");
    assert.equal(lines(game, "passive movement").length, 0, "no movement without Link");
  },
  "the kit key gives what Link lacks and fills his magic, and the place key travels": async (game, assert) => {
    game.enterMap("KokiriForest_Child").setPlayer({ life: 4, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 0);
    game.setHeld("Item_Hammer", 1);
    await game.frames(5);
    // (the bench presses by the setting's id, the game by its key)
    game.input.tapKey("kit");
    await game.frames(300);
    const given = game.grants.map((g) => g.item);
    assert.ok(given.includes("Item_DinFire"));
    assert.ok(!given.includes("Item_Hammer"), "not what he has");
    assert.equal(game.player()?.life, 12);
    assert.equal(game.flag("PlayerStatus.MP"), 240);
    game.input.tapKey("place");
    await game.frames(5);
    assert.equal(game.state().map, "Hyrule Field");
  },
} satisfies Tests;
