import type { Tests } from "longshot/testing";

export default {
  "Song of Time switches adult to child and back, for half a meter each": async (game, assert) => {
    game.enterMap("test-field", { age: "adult" }).setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(66);
    assert.equal(game.state().age, "child", "child now");
    assert.equal(game.flag("PlayerStatus.MP"), 120, "paid half");
    game.setFlag("PlayerStatus.MP", 240);
    game.playSong("songOfTime");
    await game.frames(66);
    assert.equal(game.state().age, "adult", "adult again");
  },
  "with too little magic the age stays put": async (game, assert) => {
    game.enterMap("test-field", { age: "adult" }).setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 119);
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(66);
    assert.equal(game.state().age, "adult");
    assert.equal(game.flag("PlayerStatus.MP"), 119, "magic kept");
  },
  "beside a time block the song is left to the puzzle": async (game, assert) => {
    game.enterMap("test-field", { age: "adult" }).setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    game.setActor("block", { file: "Obj_SongOfTimeBlock_A_01", position: { x: 2, y: 0, z: 0 } });
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(66);
    assert.equal(game.state().age, "adult", "no age change");
    assert.equal(game.flag("PlayerStatus.MP"), 240, "no magic taken");
  },
  "well away from a time block the song works": async (game, assert) => {
    game.enterMap("test-field", { age: "adult" }).setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    game.setActor("block", { file: "Obj_SongOfTimeBlock_A_01", position: { x: 30, y: 0, z: 0 } });
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(66);
    assert.equal(game.state().age, "child");
  },
} satisfies Tests;
