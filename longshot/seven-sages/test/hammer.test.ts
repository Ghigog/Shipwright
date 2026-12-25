import type { Tests } from "longshot/testing";

// The bench's extras (tools/bench/fake.mjs), which the game's own types do not declare.
type Bench = {
  animate(key: string, name: string): void;
  isFrozen(key: string): boolean;
  spawns: { key: string; type: string; position: { x: number; y: number; z: number } }[];
};
const bench = (game: unknown): Bench => game as Bench;

const origin = { x: 0, y: 0, z: 0 };
const near = { x: 2, y: 0, z: 0 }; // inside the 2.9 m reach
const far = { x: 5, y: 0, z: 0 };
const boulder = { x: 1, y: 0, z: 0 };
const farBoulder = { x: 8, y: 0, z: 0 };

const tektite = (game: { setActor(key: string, spec: object): unknown }, key: string, position: object) =>
  game.setActor(key, { type: "Enemy_Tektite", file: "En_Tite_A_01", life: 4, position });

export default {
  "a ground strike stuns the enemies near Link, not the far ones": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    tektite(game, "near", near);
    tektite(game, "far", far);
    await game.frames(2);
    bench(game).animate("Player", "VoiceHammerAttackVertical");
    await game.frames(40);
    assert.equal(bench(game).isFrozen("near"), true, "stunned");
    assert.equal(bench(game).isFrozen("far"), false, "out of reach");
  },
  "the stun comes after the swing, not on the frame it starts": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    tektite(game, "near", near);
    await game.frames(2);
    bench(game).animate("Player", "VoiceHammerAttackVertical");
    await game.frames(10);
    assert.equal(bench(game).isFrozen("near"), false, "not yet");
  },
  "the stun ends after a few seconds": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    tektite(game, "near", near);
    await game.frames(2);
    bench(game).animate("Player", "VoiceHammerAttackVertical");
    await game.frames(40);
    assert.equal(bench(game).isFrozen("near"), true, "stunned");
    await game.frames(60 * 6);
    assert.equal(bench(game).isFrozen("near"), false, "up again");
  },
  "a side swing stuns nothing": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    tektite(game, "near", near);
    await game.frames(2);
    bench(game).animate("Player", "VoiceHammerAttackHorizontal");
    await game.frames(60);
    assert.equal(bench(game).isFrozen("near"), false);
  },
  "a walk, or no swing at all, stuns nothing": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    tektite(game, "near", near);
    await game.frames(2);
    bench(game).animate("Player", "Walk");
    await game.frames(60);
    assert.equal(bench(game).isFrozen("near"), false);
  },
  "a hit on a stunned enemy frees it": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    tektite(game, "near", near);
    await game.frames(2);
    bench(game).animate("Player", "VoiceHammerAttackVertical");
    await game.frames(40);
    assert.equal(bench(game).isFrozen("near"), true, "stunned");
    game.damage({ target: "near", hit: 1, sourceKind: "player", damageType: "hammer" });
    await game.frames(2);
    assert.equal(bench(game).isFrozen("near"), false, "woken by the hit");
  },
  "one swing stuns and blasts once, though the game asks twice": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("rock", { file: "Obj_BrokenRock_A_01", position: boulder });
    await game.frames(2);
    bench(game).animate("Player", "VoiceHammerAttackVertical");
    bench(game).animate("Player", "VoiceHammerAttackVertical");
    await game.frames(40);
    assert.equal(bench(game).spawns.length, 1, "one bomb");
  },
  "a ground strike lights a bomb on a boulder in reach": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("rock", { file: "Obj_BrokenRock_A_01", position: boulder });
    await game.frames(2);
    bench(game).animate("Player", "VoiceHammerAttackVertical");
    await game.frames(40);
    assert.equal(bench(game).spawns.length, 1);
    assert.equal(bench(game).spawns[0].type, "Weapon_Bomb");
    assert.equal(bench(game).spawns[0].position.x, boulder.x, "on the boulder");
  },
  "a plain swing with nothing breakable near makes no bomb": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("rock", { file: "Obj_BrokenRock_A_01", position: farBoulder });
    await game.frames(2);
    bench(game).animate("Player", "VoiceHammerAttackVertical");
    await game.frames(40);
    assert.equal(bench(game).spawns.length, 0);
  },
  "the bomb's blast does not hurt Link, and it does again once the window ends": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: origin });
    game.setActor("rock", { file: "Obj_BrokenRock_A_01", position: boulder });
    await game.frames(2);
    bench(game).animate("Player", "VoiceHammerAttackVertical");
    await game.frames(40);
    assert.equal(game.damage({ hit: 4, sourceKind: "other", damageType: "bomb" }).hit, 0, "blocked");
    await game.frames(30 * 10, { dt: 1 / 30 });
    assert.equal(game.damage({ hit: 4, sourceKind: "other", damageType: "bomb" }).hit, 4, "back to normal");
  },
} satisfies Tests;
