import type { Tests } from "longshot/testing";

// The bench's extras (tools/bench/fake.mjs), which the game's own types do not declare.
type Bench = {
  animate(key: string, name: string): void;
  isFrozen(key: string): boolean;
  spawns: { key: string; type: string; position: { x: number; y: number; z: number } }[];
};
const bench = (game: unknown): Bench => game as Bench;

const origin = { x: 0, y: 0, z: 0 };
const inReach = { x: 2, y: 0, z: 0 }; // inside the 3.9 m reach
const outOfReach = { x: 6, y: 0, z: 0 };

export default {
  "Din's Fire blasts a bombable boulder in its reach": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("rock", { file: "Obj_BrokenRock_A_01", position: inReach });
    await game.frames(2);
    bench(game).animate("Player", "ShootDinFire");
    await game.frames(2);
    assert.equal(bench(game).spawns.length, 1);
    assert.equal(bench(game).spawns[0].type, "Weapon_Bomb");
    assert.equal(bench(game).spawns[0].position.x, inReach.x, "on the boulder");
  },
  "a boulder out of its reach is left alone": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("rock", { file: "Obj_BrokenRock_A_01", position: outOfReach });
    await game.frames(2);
    bench(game).animate("Player", "ShootDinFire");
    await game.frames(2);
    assert.equal(bench(game).spawns.length, 0);
  },
  "a hammer-only boulder doesn't break": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("bronze", { file: "Obj_BrokenRock_A_02", position: inReach });
    await game.frames(2);
    bench(game).animate("Player", "ShootDinFire");
    await game.frames(2);
    assert.equal(bench(game).spawns.length, 0);
  },
  "a walk makes no bomb": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("rock", { file: "Obj_BrokenRock_A_01", position: inReach });
    await game.frames(2);
    bench(game).animate("Player", "Walk");
    await game.frames(2);
    assert.equal(bench(game).spawns.length, 0);
  },
  "one cast blasts once, though the game asks twice": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("rock", { file: "Obj_BrokenRock_A_01", position: inReach });
    await game.frames(2);
    bench(game).animate("Player", "ShootDinFire");
    bench(game).animate("Player", "ShootDinFire");
    await game.frames(2);
    assert.equal(bench(game).spawns.length, 1);
  },
  "the blast does not hurt Link": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("rock", { file: "Obj_BrokenRock_A_01", position: inReach });
    await game.frames(2);
    bench(game).animate("Player", "ShootDinFire");
    await game.frames(2);
    assert.equal(game.damage({ hit: 4, sourceKind: "other", damageType: "bomb" }).hit, 0, "blocked");
  },
} satisfies Tests;
