// On the fake game: Longshot.exe mod test. It reaches the sites with made-up registers; no wall is involved.

import type { Tests } from "longshot/testing";

const CLIMB = 2 ** 40;

export default {
  "only a flagless wall is answered, only while on, and it ends after 20 seconds": {
    fake: true,
    timeout: 8000,
    run: async (game, assert) => {
      const wall = (flags: number) => game.sites.reach("climb.wall", { flags: BigInt(flags), type: 6 }).answer;
      const probe = (flags: number) => game.sites.reach("climb.probe", { flags: BigInt(flags), type: 6 }).answer;
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      await game.frames(2);
      assert.deepEqual([wall(0), probe(0)], [false, false], "off at the start");
      game.playSong("sunsSong");
      await game.frames(2);
      assert.equal(wall(0), false, "another song does nothing");
      game.playSong("sariasSong");
      await game.frames(2);
      assert.deepEqual([wall(0), probe(0)], [true, true], "on");
      assert.deepEqual([wall(2), probe(8), wall(CLIMB)], [false, false, false], "a flagged wall is the game's");
      await game.frames(30 * 15, { dt: 1 / 30 });
      game.input.tapKey("End");
      await game.frames(30 * 15, { dt: 1 / 30 });
      assert.equal(wall(0), true, "the key starts the 20 seconds again");
      await game.frames(30 * 6, { dt: 1 / 30 });
      assert.deepEqual([wall(0), probe(0)], [false, false], "over");
      const said = (part: string) => game.logs.some((l) => l.text.includes(part));
      assert.ok(said("CLIMB start") && said("CLIMB second") && said("CLIMB end: time is up"), "logged");
    },
  },

  "the title screen and a save load end it at once": {
    fake: true,
    run: async (game, assert) => {
      const on = () => game.sites.reach("climb.wall", { flags: 0n, type: 6 }).answer;
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      await game.frames(2);
      game.input.tapKey("End");
      await game.frames(2);
      assert.equal(on(), true, "on");
      game.setState({ mode: "title" });
      await game.frames(2);
      assert.equal(on(), false, "off at the title");
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      await game.frames(2);
      game.input.tapKey("End");
      await game.frames(2);
      assert.equal(on(), true, "on again");
      game.loadSlot(1);
      await game.frames(2);
      assert.equal(on(), false, "off after a load");
    },
  },
} satisfies Tests;
