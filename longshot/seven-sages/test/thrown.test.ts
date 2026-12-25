import type { FakeGame, Tests } from "longshot/testing";

const ENEMY = { type: "Enemy_Tektite", file: "En_Tite_A_01", life: 40, maxLife: 40 };
const lifeOf = (game: FakeGame, key: string): number | null => game.actors({ key })[0]?.life ?? null;

/** Link throws `file` from x = 0: it flies to x = 5 in half a second and breaks there. */
async function throwIt(game: FakeGame, file: string, speed = 10): Promise<void> {
  game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
  game.setActor("near", { ...ENEMY, position: { x: 5.5, y: 0, z: 0 } }).setActor("far", { ...ENEMY, position: { x: 12, y: 0, z: 0 } });
  game.setActor("thing", { type: file, file, lift: "carried" });
  await game.frames(2);
  game.setActor("thing", { lift: "thrown", thrownVelocity: { x: speed, y: 0, z: 0 } });
  for (let i = 1; i <= 30; i++) {
    game.setActor("thing", { position: { x: (speed / 10) * (i / 6), y: 0, z: 0 } });
    await game.frames(1);
  }
  game.removeActor("thing");
  await game.frames(30);
}

export default {
  "a thrown pot hits the enemy it lands near, once": async (game, assert) => {
    await throwIt(game, "Obj_Pot_A_01");
    assert.equal(lifeOf(game, "near"), 39);
    assert.equal(lifeOf(game, "far"), 40, "out of reach");
  },
  "a thrown boulder hits harder than a thrown pot": async (game, assert) => {
    await throwIt(game, "Obj_BrokenRock_A_01");
    assert.equal(lifeOf(game, "near"), 36);
  },
  "a dropped boulder does nothing": async (game, assert) => {
    await throwIt(game, "Obj_BrokenRock_A_01", 0.5);
    assert.equal(lifeOf(game, "near"), 40);
  },
  "a thrown bomb is left to its own blast": async (game, assert) => {
    await throwIt(game, "Weapon_Bomb");
    assert.equal(lifeOf(game, "near"), 40);
  },
} satisfies Tests;
