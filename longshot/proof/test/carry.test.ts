import type { Tests } from "longshot/testing";

const zero = { x: 0, y: 0, z: 0 };
const level = { yaw: 0, pitch: 0, roll: 0 };
const bone = (name: string, index: number, parent: number, x: number) =>
  ({ name, alias: null, index, parent, translation: { x, y: 1, z: 0 }, rotation: level, scale: { x: 1, y: 1, z: 1 } });

export default {
  "a carried bomb is logged with the hand's bones up to the root, until it is put down": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: zero });
    (game as unknown as { pose: object[] }).pose = [bone("Skl_Root", 0, -1, 0), bone("Wrist_R", 1, 0, 0.1), bone("Weapon_R", 2, 1, 0.2)];
    game.setActor("bomb", { file: "Item_Bomb", position: { x: 0, y: 1.5, z: 0 }, lift: "carried" });
    await game.frames(45, { dt: 1 / 30 });
    const lines = game.logs.map((l) => l.text).filter((t) => t.includes("PROOF carry"));
    assert.ok(lines.some((t) => t.includes("Item_Bomb at 0.000,1.500,0.000")), lines.join("\n"));
    assert.ok(lines.some((t) => /Weapon_R 0\.200.* < Wrist_R 0\.100.* < Skl_Root 0\.000/.test(t)));
    const before = lines.length;
    game.setActor("bomb", { lift: "thrown" });
    await game.frames(60, { dt: 1 / 30 });
    assert.equal(game.logs.filter((l) => l.text.includes("PROOF carry")).length, before, "nothing once it has left the hands");
  },
} satisfies Tests;
