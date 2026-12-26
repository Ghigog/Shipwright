import type { Tests } from "longshot/testing";

// The bench keeps the notices the mod shows; the typed game doesn't list them yet.
const noticesOf = (game: object) => (game as { notices: { text: string }[] }).notices;

export default {
  "playing without finding anything shows no item notice": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    await game.frames(30 * 5, { dt: 1 / 30 });
    assert.equal(noticesOf(game).length, 0, "nothing to explain yet");
  },
  "finding Song of Time explains it once per save": {
    run: async (game, assert) => {
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      await game.frames(2);
      await game.give("Item_Melody_TimeSong");
      await game.frames(2);
      const lines = () => noticesOf(game).filter((n) => n.text.startsWith("Song of Time"));
      assert.equal(lines().length, 1, "explained when found");
      await game.give("Item_Melody_TimeSong");
      await game.frames(2);
      assert.equal(lines().length, 1, "not again in the same save");
    },
  },
} satisfies Tests;
