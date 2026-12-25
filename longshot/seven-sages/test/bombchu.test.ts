import type { FakeGame, Tests } from "longshot/testing";

/** What was lit, as the bench keeps it. (Bench only.) */
const lit = (game: FakeGame): string[] => (game as unknown as { lights: string[] }).lights;

async function field(game: FakeGame): Promise<void> {
  game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
  game.setActor("chu", { type: "Weapon_Bombchu", file: "Weapon_Bombchu", shootable: true });
  await game.frames(2);
}

export default {
  "a targeted Bombchu is set off by the attack button, once": async (game, assert) => {
    await field(game);
    game.setTarget("chu");
    await game.frames(2);
    game.hold("b", 3);
    await game.frames(5);
    assert.deepEqual(lit(game), ["chu"]);
  },
  "with no Bombchu targeted, the attack button is left alone": async (game, assert) => {
    await field(game);
    game.hold("b", 3);
    await game.frames(5);
    game.setTarget("chu");
    await game.frames(2);
    game.setTarget(null);
    await game.frames(2);
    game.hold("b", 3);
    await game.frames(5);
    assert.deepEqual(lit(game), []);
  },
} satisfies Tests;
