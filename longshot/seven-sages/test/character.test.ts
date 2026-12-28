// The sage's own model through OoT Character Select (#65). The bench has no such mod, so a test sets its two flags itself and
// plays the part of the game's - menu.
import type { FakeGame, Tests } from "longshot/testing";
import { covered, pick } from "./pick.ts";
import { characterFor } from "../src/sages/characters.ts";
import { SAGES } from "../src/sages/sages.ts";

const CHARACTER = "CharacterMenu_SelectedCharacter";
const SWAP = "CharacterMenu_FieldSwapPending";
interface Bench {
  writes: { flag?: string }[];
  presses: string[];
  travels: string[];
  loadSlot(n: number): void;
  setState(s: { mode: string }): void;
}
const bench = (game: FakeGame): Bench => game as unknown as Bench;
const seconds = (game: FakeGame, n: number): Promise<unknown> => game.frames(n * 30, { dt: 1 / 30 });
/** A new save as the sage at this place in SAGES, with Character Select on. */
const begin = (game: FakeGame, sage: number): void => {
  pick(game, sage);
  game.setFlag(CHARACTER, 0).setFlag(SWAP, 0);
  game.enterMap("KokiriForest_Child", { age: "child" });
};
/** The ages Link has been until he travels home. */
const agesUntilHome = async (game: FakeGame): Promise<string[]> => {
  const ages = [game.state().age!];
  for (let i = 0; i < 3000 && bench(game).travels.length === 0; i++) {
    await game.frames(1, { dt: 1 / 30 });
    if (game.state().age !== ages.at(-1)) ages.push(game.state().age!);
  }
  return ages;
};
/** Runs until a mod presses a button. */
const untilPressed = async (game: FakeGame, count: number): Promise<void> => {
  for (let i = 0; i < 60 && bench(game).presses.length < count; i++) await seconds(game, 1);
};
/** The - menu opens at the mod's press, is closed by its next, and Character Select makes Link again. */
const menuSwaps = async (game: FakeGame): Promise<void> => {
  const before = bench(game).presses.length;
  bench(game).setState({ mode: "paused" });
  await untilPressed(game, before + 1);
  bench(game).setState({ mode: "play" });
  await game.frames(5);
  game.setFlag(SWAP, 0);
  await game.frames(5);
};

export default {
  "every sage has their own number": (_game, assert) => {
    assert.deepEqual(SAGES.map((s) => characterFor(s, s.age)), [18, 2, 16, 6, 10, 13, 4]);
  },
  "a new save becomes its sage by going to the other age and back, under the cover": async (game, assert) => {
    begin(game, 1);
    await game.frames(5);
    assert.equal(game.flag(CHARACTER), 2, "Saria");
    const ages = await agesUntilHome(game);
    assert.deepEqual(ages, ["child", "adult", "child"], "the game makes him, and the pause menu's figure, as the age changes");
    assert.deepEqual(bench(game).travels, ["Sacred Forest Meadow"]);
    await seconds(game, 60);
    assert.deepEqual(bench(game).presses, [], "no menu is opened for it");
    assert.ok(!covered(game));
  },
  "Zelda's number is the new age's before each change": async (game, assert) => {
    begin(game, 6);
    const numbers = new Map<string, number>();
    let age = "child";
    for (let i = 0; i < 3000 && bench(game).travels.length === 0; i++) {
      const before = game.flag(CHARACTER);
      await game.frames(1, { dt: 1 / 30 });
      if (game.state().age !== age) numbers.set((age = game.state().age!), before!);
    }
    assert.deepEqual([...numbers], [["adult", 8], ["child", 4]]);
  },
  "a menu that never opens is given up, and left for the player's own": async (game, assert) => {
    begin(game, 1);
    await seconds(game, 60);
    game.setFlag(CHARACTER, 101);
    await seconds(game, 120);
    assert.equal(bench(game).presses.length, 4);
    assert.equal(game.flag(SWAP), 1);
  },
  "no button is pressed in a cutscene": async (game, assert) => {
    begin(game, 1);
    await seconds(game, 60);
    bench(game).setState({ mode: "movie" });
    game.setFlag(CHARACTER, 101);
    await seconds(game, 60);
    assert.deepEqual(bench(game).presses, []);
    bench(game).setState({ mode: "play" });
    await seconds(game, 5);
    assert.deepEqual(bench(game).presses, ["minus"], "once it is over");
  },
  "a sage at the other age is made by the age change, not the menu": async (game, assert) => {
    begin(game, 4);
    await seconds(game, 60);
    assert.equal(game.state().age, "adult");
    assert.equal(game.flag(CHARACTER), 10, "Impa");
    assert.deepEqual(bench(game).presses, []);
  },
  "Zelda grows up with Link": async (game, assert) => {
    begin(game, 6);
    await seconds(game, 60);
    assert.equal(game.flag(CHARACTER), 4);
    game.enterMap("Hyrule Field", { age: "adult" });
    await game.frames(5);
    assert.equal(game.flag(CHARACTER), 8);
    await untilPressed(game, 1);
    await menuSwaps(game);
    assert.deepEqual(bench(game).presses, ["minus", "minus"], "made again as the adult, by the menu opened and closed");
    await seconds(game, 60);
    assert.equal(bench(game).presses.length, 2, "once is enough");
  },
  "another character doesn't last": async (game, assert) => {
    begin(game, 1);
    await seconds(game, 60);
    // picked on the Characters page, whose own swap runs first
    game.setFlag(CHARACTER, 101).setFlag(SWAP, 1);
    await game.frames(5);
    assert.equal(game.flag(CHARACTER), 101, "its swap is left to finish");
    game.setFlag(SWAP, 0);
    await game.frames(5);
    assert.equal(game.flag(CHARACTER), 2);
    await untilPressed(game, 1);
    assert.equal(bench(game).presses.length, 1, "made Saria again");
  },
  "a load needs no swap": async (game, assert) => {
    begin(game, 1);
    await seconds(game, 60);
    bench(game).loadSlot(0);
    game.enterMap("Hyrule Field");
    await seconds(game, 60);
    assert.deepEqual(bench(game).presses, []);
  },
  "without Character Select nothing is written or pressed": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 60);
    assert.deepEqual(bench(game).writes.filter((w) => w.flag?.startsWith("CharacterMenu_")), []);
    assert.deepEqual(bench(game).presses, []);
  },
} satisfies Tests;
