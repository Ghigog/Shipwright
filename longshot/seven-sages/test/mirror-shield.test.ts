import type { FakeGame, Tests } from "longshot/testing";

// The bench keeps frozen actors; the typed game does not list them yet.
const frozen = (game: FakeGame, key: string): boolean => (game as unknown as { isFrozen(k: string): boolean }).isFrozen(key);

const ENEMY = { type: "Enemy_Bokoblin", file: "En_Bb_A_01", life: 8, maxLife: 8 } as const;

/** Link at the origin, facing +z (yaw 0), with the Mirror Shield set. The sages' home travel reloads the map a few seconds into a new save, which ends stuns, so it is let finish first. */
async function raisedSetup(game: FakeGame): Promise<void> {
  game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
  await game.frames(30 * 12, { dt: 1 / 30 });
  game.setEquipment("shield", "Weapon_Shield_Mirror");
  await game.frames(2);
}

export default {
  "holding the shield up stuns the enemy in front for 4 seconds": {
    run: async (game, assert) => {
      await raisedSetup(game);
      game.setActor("bokoblin", { ...ENEMY, position: { x: 0, y: 0, z: 4 } });
      await game.frames(2);
      game.hold("r", 3000);
      await game.frames(2);
      assert.ok(frozen(game, "bokoblin"), "stunned at once");
      await game.frames(30 * 3, { dt: 1 / 30 });
      assert.ok(frozen(game, "bokoblin"), "still stunned at 3 seconds");
      await game.frames(30 * 2, { dt: 1 / 30 });
      assert.ok(!frozen(game, "bokoblin"), "free again after 4 seconds");
    },
  },
  "an enemy that was just stunned gets about 4 seconds of rest before it can be caught again": {
    run: async (game, assert) => {
      await raisedSetup(game);
      game.setActor("bokoblin", { ...ENEMY, position: { x: 0, y: 0, z: 4 } });
      game.hold("r", 3000);
      await game.frames(2);
      await game.frames(30 * 5, { dt: 1 / 30 });
      assert.ok(!frozen(game, "bokoblin"), "free at 5 seconds");
      await game.frames(30 * 2, { dt: 1 / 30 });
      assert.ok(!frozen(game, "bokoblin"), "still resting at 7 seconds");
      await game.frames(30 * 2, { dt: 1 / 30 });
      assert.ok(frozen(game, "bokoblin"), "caught again once the rest is over");
    },
  },
  "a hit wakes a stunned enemy": {
    run: async (game, assert) => {
      await raisedSetup(game);
      game.setActor("bokoblin", { ...ENEMY, position: { x: 0, y: 0, z: 4 } });
      game.hold("r", 3000);
      await game.frames(2);
      assert.ok(frozen(game, "bokoblin"), "stunned");
      game.damage({ target: "bokoblin", hit: 2, sourceKind: "player" });
      await game.frames(2);
      assert.ok(!frozen(game, "bokoblin"), "a hit frees it");
    },
  },
  "an enemy the shield is not pointed at is left alone": {
    run: async (game, assert) => {
      await raisedSetup(game);
      game.setActor("behind", { ...ENEMY, position: { x: 0, y: 0, z: -4 } });
      game.hold("r", 3000);
      await game.frames(4);
      assert.ok(!frozen(game, "behind"), "behind Link, not in the cone");
    },
  },
  "without the Mirror Shield, holding the shield button does nothing": {
    run: async (game, assert) => {
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
      await game.frames(2);
      game.setEquipment("shield", "Weapon_Shield_Hylian");
      game.setActor("bokoblin", { ...ENEMY, position: { x: 0, y: 0, z: 4 } });
      game.hold("r", 3000);
      await game.frames(4);
      assert.ok(!frozen(game, "bokoblin"), "no Mirror Shield, no stun");
    },
  },
  "a locked-on enemy is the one stunned": {
    run: async (game, assert) => {
      await raisedSetup(game);
      game.setActor("near", { ...ENEMY, position: { x: 0, y: 0, z: 3 } });
      game.setActor("locked", { ...ENEMY, position: { x: 2, y: 0, z: 6 } });
      game.setTarget("locked");
      game.hold("r", 3000);
      await game.frames(4);
      assert.ok(frozen(game, "locked"), "the lock-on is stunned");
      assert.ok(!frozen(game, "near"), "the nearer one in front is not");
    },
  },
  "a stunned enemy is freed when the save loads": {
    run: async (game, assert) => {
      await raisedSetup(game);
      game.setActor("bokoblin", { ...ENEMY, position: { x: 0, y: 0, z: 4 } });
      game.hold("r", 2);
      await game.frames(2);
      game.loadSlot(1);
      await game.frames(2);
      assert.ok(!frozen(game, "bokoblin"), "a load frees it");
    },
  },
} satisfies Tests;
