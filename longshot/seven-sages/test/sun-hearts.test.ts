import type { FakeGame, Tests } from "longshot/testing";

// Casts Sun's Song at full magic, with Link at full life.
const cast = async (game: FakeGame, pieces = 0): Promise<void> => {
  game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
  game.setPlayer({ life: 12, maxLife: 12, heartPieces: pieces });
  await game.frames(2);
  game.playSong("sunsSong");
  await game.frames(66);
};

/** Hits Link and lets the mod answer it, as it does within a frame or two. */
const hurt = async (game: FakeGame, hit: number): Promise<number | null | undefined> => {
  game.damage({ hit, sourceKind: "other" });
  await game.frames(3);
  return game.player()?.life;
};

export default {
  "Sun's Song gives one heart: a hit past it takes only the rest": async (game, assert) => {
    game.enterMap("test-field");
    await cast(game);
    assert.equal(await hurt(game, 6), 10, "the pool's 4 quarters took 4 of the 6");
    await game.frames(2);
    assert.equal(await hurt(game, 2), 8, "the pool is gone, so the next hit lands in full");
  },
  "each heart piece adds a quarter heart to the pool": async (game, assert) => {
    game.enterMap("test-field");
    await cast(game, 3);
    assert.equal(await hurt(game, 8), 11, "pool of 7: 8 minus 7 is 1");
  },
  "a hit the pool covers fully doesn't take life": async (game, assert) => {
    game.enterMap("test-field");
    await cast(game);
    assert.equal(await hurt(game, 3), 12);
  },
  "small hits wear the pool down one after another": async (game, assert) => {
    game.enterMap("test-field");
    await cast(game);
    assert.equal(await hurt(game, 3), 12);
    assert.equal(await hurt(game, 3), 10, "1 left in the pool, 2 land");
  },
  "a Link the pool would save survives a hit that is past his life": async (game, assert) => {
    game.enterMap("test-field");
    await cast(game);
    game.setPlayer({ life: 2 });
    await game.frames(2);
    assert.ok(((await hurt(game, 5)) ?? 0) > 0, "alive: the pool covered it");
    assert.equal(await hurt(game, 5), 0, "and the pool is spent");
  },
  "a hit bigger than life plus the pool still kills him": async (game, assert) => {
    game.enterMap("test-field");
    await cast(game);
    game.setPlayer({ life: 2 });
    await game.frames(2);
    assert.equal(await hurt(game, 7), 0, "7 minus 4 is 3, more than his 2");
  },
  "recasting fills the pool back up and never stacks": async (game, assert) => {
    game.enterMap("test-field");
    await cast(game);
    game.playSong("sunsSong");
    await game.frames(66);
    assert.equal(await hurt(game, 6), 10, "still a pool of 4, not 8");
  },
  "healing doesn't refill the pool": async (game, assert) => {
    game.enterMap("test-field");
    await cast(game);
    assert.equal(await hurt(game, 5), 11);
    await game.frames(2);
    game.setPlayer({ life: 12 });
    assert.equal(await hurt(game, 2), 10, "healed to 12, and the pool is still empty");
  },
  "loading a save empties the pool": async (game, assert) => {
    game.enterMap("test-field");
    await cast(game);
    game.loadSlot(1);
    await game.frames(2);
    assert.equal(await hurt(game, 2), 10, "no pool left after the load");
  },
  "without the song, hits land in full": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    await game.frames(2);
    assert.equal(await hurt(game, 6), 6);
  },
  "with too little magic the pool doesn't appear": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 119);
    await game.frames(2);
    game.playSong("sunsSong");
    await game.frames(66);
    assert.equal(await hurt(game, 6), 6);
  },
} satisfies Tests;
