import type { Tests } from "longshot/testing";

export default {
  "Epona's Song makes Link 1.5 times as fast for 60 seconds, then normal again": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("eponasSong");
    await game.frames(66);
    assert.equal(game.flag("PlayerStatus.MP"), 120, "paid");
    assert.equal(game.speedRate, 1.5, "boosted");
    await game.frames(30 * 59, { dt: 1 / 30 });
    assert.equal(game.speedRate, 1.5, "still boosted at 59 seconds");
    await game.frames(30 * 2, { dt: 1 / 30 });
    assert.equal(game.speedRate, 1, "back to normal after 60 seconds");
  },
  "playing it again starts the time over, and the boost doesn't stack": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("eponasSong");
    await game.frames(66);
    await game.frames(30 * 40, { dt: 1 / 30 });
    game.playSong("eponasSong");
    await game.frames(66);
    assert.equal(game.flag("PlayerStatus.MP"), 0, "paid again");
    // 40 seconds after the replay: the first song alone would have ended by now
    await game.frames(30 * 40, { dt: 1 / 30 });
    assert.equal(game.speedRate, 1.5, "time started over at the replay");
    await game.frames(30 * 21, { dt: 1 / 30 });
    assert.equal(game.speedRate, 1, "ends 60 seconds after the replay");
  },
  "the boost carries across maps": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("eponasSong");
    await game.frames(66);
    game.enterMap("test-castle");
    await game.frames(30 * 10, { dt: 1 / 30 });
    assert.equal(game.speedRate, 1.5, "still boosted in the next map");
  },
  "loading a save ends the boost": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("eponasSong");
    await game.frames(66);
    game.loadSlot(1);
    await game.frames(2);
    assert.equal(game.speedRate, 1, "a load clears it");
  },
  "with too little magic the song does nothing": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 119);
    await game.frames(2);
    game.playSong("eponasSong");
    await game.frames(30 * 5, { dt: 1 / 30 });
    assert.equal(game.speedRate, 1, "not boosted");
    assert.equal(game.flag("PlayerStatus.MP"), 119, "magic kept");
  },
} satisfies Tests;
