import type { FakeGame, Tests } from "longshot/testing";

// The bench keeps the spawns and messages; the typed game does not list them yet.
const bench = (game: FakeGame) => game as unknown as { spawns: unknown[]; notices: unknown[] };

// Ticket 50 is ruled out (see src/items/deku-shield.ts), so there is no flame to test. This checks the part a player
// could notice if a flame were wrongly added: a Deku Shield next to an unlit torch lights nothing, shows no message, spawns nothing.
// Counted from after the sages' own home travel has settled, which posts messages of its own.
export default {
  "carrying the Deku Shield near a torch lights nothing and adds nothing": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    game.setActor("torch", { file: "Obj_CandleStick_A_01", position: { x: 1, y: 0, z: 0 } });
    await game.frames(30 * 12, { dt: 1 / 30 });
    const before = { spawns: bench(game).spawns.length, notices: bench(game).notices.length, lights: game.lights.length };
    game.setEquipment("shield", "Weapon_Shield_Deku");
    await game.frames(30 * 5, { dt: 1 / 30 });
    assert.equal(game.lights.length, before.lights, "no torch lit");
    assert.equal(bench(game).spawns.length, before.spawns, "no flame spawned");
    assert.equal(bench(game).notices.length, before.notices, "no message");
  },
} satisfies Tests;
