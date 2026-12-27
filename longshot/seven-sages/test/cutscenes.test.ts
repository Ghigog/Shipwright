import type { FakeGame, Tests } from "longshot/testing";

const skipBits = (game: FakeGame): number | undefined => (game as unknown as { snapshot: { skipBits?: number } }).snapshot.skipBits;

export default {
  "scenes are skipped from the start, with the game's own bit": async (game, assert) => {
    await game.frames(2);
    assert.equal(skipBits(game), 4);
  },
} satisfies Tests;
