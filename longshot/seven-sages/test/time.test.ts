import type { Tests } from "longshot/testing";
import { covered, pick } from "./pick.ts";

export default {
  "Song of Time switches adult to child and back, for half a meter each": async (game, assert) => {
    game.enterMap("test-field", { age: "adult" }).setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(90);
    assert.equal(game.state().age, "child", "child now");
    assert.equal(game.flag("PlayerStatus.MP"), 120, "paid half");
    game.setFlag("PlayerStatus.MP", 240);
    game.playSong("songOfTime");
    await game.frames(90);
    assert.equal(game.state().age, "adult", "adult again");
  },
  "Link comes back to the spot he played at, not the map's entrance": async (game, assert) => {
    const spot = { x: 40, y: 1, z: -25 };
    game.enterMap("HyruleField_Child", { age: "child" }).setPlayer({ life: 12, maxLife: 12, position: spot });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(90);
    game.setPlayer({ position: { x: 0, y: 0, z: 0 } });
    await game.frames(120);
    const at = game.player()!.position!;
    assert.deepEqual([at.x, at.z], [spot.x, spot.z]);
  },
  "the dark comes before the age changes, and goes once Link is back": async (game, assert) => {
    pick(game, 1);
    game.enterMap("HyruleField_Child", { age: "child" }).setPlayer({ life: 12, maxLife: 12 });
    await game.frames(60 * 40);
    assert.ok(!covered(game), "Saria is home");
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(70);
    assert.ok(covered(game) && game.state().age === "child", "dark, and still a child");
    await game.frames(240);
    assert.equal(game.state().age, "adult");
    assert.ok(!covered(game));
  },
  "a scene that starts in the new age is not left in the dark": async (game, assert) => {
    pick(game, 1);
    game.enterMap("SacredForestMeadow_Child", { age: "child" }).setPlayer({ life: 12, maxLife: 12 });
    await game.frames(60 * 40);
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("songOfTime");
    for (let i = 0; i < 300 && game.state().age === "child"; i++) await game.frames(1);
    assert.equal(game.state().age, "adult");
    game.setState({ mode: "movie" });
    assert.ok(covered(game), "dark on arrival");
    await game.frames(60 * 3);
    assert.ok(!covered(game), "the scene is seen");
  },
  "with too little magic the age stays put": async (game, assert) => {
    game.enterMap("test-field", { age: "adult" }).setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 119);
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(90);
    assert.equal(game.state().age, "adult");
    assert.equal(game.flag("PlayerStatus.MP"), 119, "magic kept");
  },
  "beside a time block the song is left to the puzzle": async (game, assert) => {
    game.enterMap("test-field", { age: "adult" }).setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    game.setActor("block", { file: "Obj_SongOfTimeBlock_A_01", position: { x: 2, y: 0, z: 0 } });
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(90);
    assert.equal(game.state().age, "adult", "no age change");
    assert.equal(game.flag("PlayerStatus.MP"), 240, "no magic taken");
  },
  "well away from a time block the song works": async (game, assert) => {
    game.enterMap("test-field", { age: "adult" }).setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    game.setActor("block", { file: "Obj_SongOfTimeBlock_A_01", position: { x: 30, y: 0, z: 0 } });
    await game.frames(2);
    game.playSong("songOfTime");
    await game.frames(90);
    assert.equal(game.state().age, "child");
  },
} satisfies Tests;
