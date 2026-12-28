import type { Tests } from "longshot/testing";

export default {
  "Song of Storms costs half a meter, then refills it all": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 120);
    await game.frames(2);
    game.playSong("songOfStorms");
    await game.frames(66);
    assert.equal(game.flag("PlayerStatus.MP"), 0, "paid");
    await game.frames(30 * 185, { dt: 1 / 30 });
    assert.equal(game.flag("PlayerStatus.MP"), 240, "full, never past the meter");
  },
  "with too little magic nothing happens": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 119);
    await game.frames(2);
    game.playSong("songOfStorms");
    await game.frames(30 * 25, { dt: 1 / 30 });
    assert.equal(game.flag("PlayerStatus.MP"), 119);
  },
  "a song played at a gossip stone is left alone": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 200);
    game.setActor("stone", { file: "Obj_GossipStone_A_01", position: { x: 2, y: 0, z: 0 } });
    await game.frames(2);
    game.playSong("songOfStorms");
    await game.frames(300);
    assert.equal(game.flag("PlayerStatus.MP"), 200);
  },
} satisfies Tests;
