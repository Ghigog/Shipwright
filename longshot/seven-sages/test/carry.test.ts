// Saria's bones as the game had them while Dylan held a bomb as a child (2026-12-27): each in the space of the one above it.
import type { FakeGame, Tests } from "longshot/testing";
import { pick } from "./pick.ts";
import { betweenHands, type Bone, inModel } from "../src/sages/hold.ts";

type Three = [number, number, number];
const READ: [string, string | null, Three, Three][] = [
  ["Root", null, [0, 0, 0], [0, 0, 0]],
  ["Fx_Skl_Root", "Root", [0, 0.015, 0], [0, 0, 0]],
  ["Skl_Root", "Fx_Skl_Root", [0.002, 0.575, 0.002], [0, 0, 0]],
  ["Spine_1", "Skl_Root", [0.001, 0, 0], [89.736, -0.006, 94.467]],
  ["Fx_Spine_2", "Spine_1", [0.013, 0, 0], [0, 0, 0]],
  ["Spine_2", "Fx_Spine_2", [0.108, 0, 0], [0.120, 0, 1.064]],
  ["Fx_Clavicle_R", "Spine_2", [-0.013, 0, -0.005], [0, 0, 0]],
  ["Clavicle_R", "Fx_Clavicle_R", [0.120, -0.013, -0.030], [40.642, 0.139, -179.263]],
  ["Fx_Arm_1_R", "Clavicle_R", [0.019, 0, 0.003], [0, 0, 0]],
  ["Arm_1_R", "Fx_Arm_1_R", [-0.092, 0, -0.016], [-148.903, 50.520, 174.323]],
  ["Fx_Arm_2_R", "Arm_1_R", [-0.019, 0, 0], [0, 0, 0]],
  ["Arm_2_R", "Fx_Arm_2_R", [-0.148, 0, 0], [0, 0, 23.487]],
  ["Fx_Wrist_R", "Arm_2_R", [0, 0, 0], [0, 0, 0]],
  ["Wrist_R", "Fx_Wrist_R", [-0.140, 0, 0], [50.533, 42.924, -37.747]],
  ["Weapon_R", "Wrist_R", [-0.075, 0, -0.027], [0, -89.980, 0]],
  ["Fx_Clavicle_L", "Spine_2", [-0.013, 0, 0.005], [0, 0, 0]],
  ["Clavicle_L", "Fx_Clavicle_L", [0.120, -0.013, 0.030], [-40.642, -0.139, 0.737]],
  ["Fx_Arm_1_L", "Clavicle_L", [-0.019, 0, -0.003], [0, 0, 0]],
  ["Arm_1_L", "Fx_Arm_1_L", [0.092, 0, 0.016], [-148.871, 50.463, 173.928]],
  ["Fx_Arm_2_L", "Arm_1_L", [0.019, 0, 0], [0, 0, 0]],
  ["Arm_2_L", "Fx_Arm_2_L", [0.148, 0, 0], [-0.001, 0, 24.305]],
  ["Fx_Wrist_L", "Arm_2_L", [0, 0, 0], [0, 0, 0]],
  ["Wrist_L", "Fx_Wrist_L", [0.140, 0, 0], [50.925, 42.404, -38.154]],
  ["Weapon_L", "Wrist_L", [0.060, 0.003, 0.029], [90, 80, 90]],
];
const BONES: Bone[] = READ.map(([name, above, [x, y, z], [yaw, pitch, roll]], index) => ({
  name,
  index,
  parent: READ.findIndex(([n]) => n === above),
  translation: { x, y, z },
  rotation: { yaw, pitch, roll },
}));
const CHARACTER = "CharacterMenu_SelectedCharacter";
interface Posing {
  pose: readonly Bone[] | null;
  posed: Record<string, { mode: string; rotation: Bone["rotation"] }>;
}
const posing = (game: FakeGame): Posing => game as unknown as Posing;
const begin = async (game: FakeGame, character: boolean): Promise<void> => {
  pick(game, 1);
  if (character) game.setFlag(CHARACTER, 2);
  game.enterMap("KokiriForest_Child", { age: "child" });
  posing(game).pose = BONES;
  await game.frames(300, { dt: 1 / 30 });
  game.setActor("bomb", { file: "Item_Bomb", position: { x: 0, y: 1.2, z: 0 }, lift: "carried" });
  await game.frames(3);
};

export default {
  "the bomb's bone goes from beside the head to between the hands": (_game, assert) => {
    const was = inModel(BONES, "Weapon_R")!;
    assert.ok(was.x < -0.1, "read in the game: at the right hand");
    const held = BONES.map((b) => (b.name === "Weapon_R" ? { ...b, ...betweenHands(BONES, "child")! } : b));
    const now = inModel(held, "Weapon_R")!;
    assert.ok(Math.abs(now.x) < 0.01 && Math.abs(now.y - 1.177) < 0.01 && Math.abs(now.z) < 0.01, JSON.stringify(now));
    const up = inModel(held, "Weapon_R", { x: 0, y: 1, z: 0 })!;
    const front = inModel(held, "Weapon_R", { x: 0, y: 0, z: 1 })!;
    assert.ok(up.y - now.y > 0.999 && front.z - now.z > 0.999, "upright, and facing where Link does");
  },
  "a model without hands is left alone": (_game, assert) => {
    assert.equal(betweenHands(BONES.slice(0, 3), "child"), null);
  },
  "a sage's bone is posed only while something is carried": async (game, assert) => {
    await begin(game, true);
    assert.equal(posing(game).posed.Weapon_R?.mode, "set");
    const wrist = BONES.find((b) => b.name === "Wrist_L")!;
    assert.deepEqual(posing(game).posed.Wrist_L?.rotation, wrist.rotation, "the left hand stays as the animation has it");
    assert.equal(Object.keys(posing(game).posed).length, 7, "both arms");
    game.setActor("bomb", { lift: "lifting" });
    await game.frames(3);
    assert.equal(posing(game).posed.Weapon_R?.mode, "set", "from the moment it is taken out");
    game.setActor("bomb", { lift: "thrown" });
    await game.frames(3);
    assert.deepEqual(posing(game).posed, {}, "the hand is the game's again");
  },
  "as an adult the bones between the arm's joints are held still too": async (game, assert) => {
    await begin(game, true);
    game.enterMap("Hyrule Field", { age: "adult" });
    await game.frames(300, { dt: 1 / 30 });
    game.setActor("bomb", { file: "Item_Bomb", position: { x: 0, y: 1.2, z: 0 }, lift: "carried" });
    await game.frames(3);
    assert.equal(game.state().age, "adult");
    assert.deepEqual(posing(game).posed.Fx_Wrist_L?.rotation, { yaw: 0, pitch: 0, roll: 0 });
    assert.equal(Object.keys(posing(game).posed).length, 13, "both arms, with the bones between");
  },
  "Link's own hands are never touched": async (game, assert) => {
    await begin(game, false);
    assert.deepEqual(posing(game).posed, {});
  },
} satisfies Tests;
