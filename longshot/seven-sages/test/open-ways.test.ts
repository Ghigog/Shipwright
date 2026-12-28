import type { Tests } from "longshot/testing";

const WALL = { type: "FldObj_AirWall_Player_Unridable", file: "FldObj_AirWall_Player_Unridable" };
const DOOR = { x: -6.9448, y: 118.4879, z: -117.5982 };
const ABOVE = { x: -8.6679, y: 122.8666, z: -128.8285 };

export default {
  "the two invisible walls at the Forest Temple go, any other stays": async (game, assert) => {
    game.enterMap("SacredForestMeadow").setPlayer({ life: 12, maxLife: 12 });
    game.setActor("door", { ...WALL, position: DOOR }).setActor("above", { ...WALL, position: ABOVE });
    game.setActor("other", { ...WALL, position: { x: 10, y: 100, z: -50 } });
    await game.frames(4);
    assert.equal(game.actors({ key: "door" }).length, 0, "in front of the door");
    assert.equal(game.actors({ key: "above" }).length, 0, "above the door");
    assert.equal(game.actors({ key: "other" }).length, 1, "the rest of the meadow's");
  },
  "a wall at the same place in another map stays": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setActor("door", { ...WALL, position: DOOR });
    await game.frames(4);
    assert.equal(game.actors({ key: "door" }).length, 1);
  },
} satisfies Tests;
