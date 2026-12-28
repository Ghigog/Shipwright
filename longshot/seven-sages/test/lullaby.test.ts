import type { FakeActorSpec, FakeGame, Tests } from "longshot/testing";

// Whether the game holds the actor still (the bench's extra; the game's test types don't have it).
const frozen = (game: FakeGame, key: string): boolean =>
  (game as FakeGame & { isFrozen(key: string): boolean }).isFrozen(key);

// Casts Zelda's Lullaby at full magic, with Link standing at the origin.
const cast = async (game: FakeGame): Promise<void> => {
  game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
  game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
  // (long enough for the new save's journey home to be over: a change of map wakes everyone)
  await game.frames(30 * 25, { dt: 1 / 30 });
  game.playSong("zeldasLullaby");
  await game.frames(66);
};

const octorok = (x: number): FakeActorSpec => ({ type: "Enemy_Octorok", life: 8, maxLife: 8, position: { x, y: 0, z: 0 } });

export default {
  "enemies nearby stop for 15 seconds, then move again": async (game, assert) => {
    game.setActor("near", octorok(2));
    await cast(game);
    assert.equal(frozen(game, "near"), true, "stopped as the song is played");
    await game.frames(30 * 14, { dt: 1 / 30 });
    assert.equal(frozen(game, "near"), true, "still stopped at 14 seconds");
    await game.frames(30 * 2, { dt: 1 / 30 });
    assert.equal(frozen(game, "near"), false, "moving again after 15 seconds");
  },
  "the tune's own 11 second scene is not taken for a puzzle's": async (game, assert) => {
    game.setActor("near", octorok(2));
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    await game.frames(30 * 25, { dt: 1 / 30 });
    game.playSong("zeldasLullaby");
    game.setState({ mode: "movie" });
    await game.frames(334, { dt: 1 / 30 });
    game.setState({ mode: "play" });
    await game.frames(45, { dt: 1 / 30 });
    assert.equal(frozen(game, "near"), true);
    assert.equal(game.flag("PlayerStatus.MP"), 120);
  },
  "an enemy far off is not stopped": async (game, assert) => {
    game.setActor("near", octorok(2));
    game.setActor("far", octorok(40));
    await cast(game);
    assert.equal(frozen(game, "near"), true);
    assert.equal(frozen(game, "far"), false);
  },
  "a boss is not stopped": async (game, assert) => {
    game.setActor("boss", { type: "Boss_Ganondorf", life: 40, maxLife: 40, position: { x: 2, y: 0, z: 0 } });
    game.setActor("near", octorok(3));
    await cast(game);
    assert.equal(frozen(game, "boss"), false, "bosses never sleep");
    assert.equal(frozen(game, "near"), true);
  },
  "a hit wakes the enemy that was hit and no other": async (game, assert) => {
    game.setActor("hit", octorok(2));
    game.setActor("other", octorok(3));
    await cast(game);
    game.damage({ target: "hit", hit: 2, sourceKind: "player" });
    await game.frames(2);
    assert.equal(frozen(game, "hit"), false, "awake after being hit");
    assert.equal(frozen(game, "other"), true, "the other still sleeps");
  },
  "leaving the area wakes them all": async (game, assert) => {
    game.setActor("near", octorok(2));
    await cast(game);
    assert.equal(frozen(game, "near"), true);
    game.enterMap("test-cave");
    await game.frames(2);
    assert.equal(frozen(game, "near"), false, "a new map ends the sleep");
  },
  "without the song nothing stops": async (game, assert) => {
    game.setActor("near", octorok(2));
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    await game.frames(300);
    assert.equal(frozen(game, "near"), false);
  },
  "with too little magic nothing stops": async (game, assert) => {
    game.setActor("near", octorok(2));
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 119);
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
    await game.frames(2);
    game.playSong("zeldasLullaby");
    await game.frames(66);
    assert.equal(frozen(game, "near"), false);
  },
} satisfies Tests;
