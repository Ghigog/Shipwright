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
  "a new save becomes its sage, with no button for the player to press": async (game, assert) => {
    begin(game, 1);
    await game.frames(5);
    assert.equal(game.flag(CHARACTER), 2, "Saria");
    await untilPressed(game, 1);
    assert.deepEqual(bench(game).presses, ["minus"]);
    await game.frames(2);
    assert.equal(game.flag(SWAP), 1, "the menu is asked to make Link again");
    assert.ok(covered(game), "under the cover, so Link is never seen");
    assert.deepEqual(bench(game).travels, [], "Saria first, and only then home");
    await menuSwaps(game);
    assert.deepEqual(bench(game).presses, ["minus", "minus"]);
    await seconds(game, 60);
    assert.equal(bench(game).presses.length, 2, "once is enough");
    assert.deepEqual(bench(game).travels, ["Sacred Forest Meadow"]);
    assert.ok(!covered(game));
  },
  "a menu that never opens is given up, and left for the player's own": async (game, assert) => {
    begin(game, 1);
    await seconds(game, 120);
    assert.equal(bench(game).presses.length, 4);
    assert.equal(game.flag(SWAP), 1);
  },
  "no button is pressed in a cutscene": async (game, assert) => {
    begin(game, 1);
    await seconds(game, 14);
    const before = bench(game).presses.length;
    bench(game).setState({ mode: "movie" });
    await seconds(game, 60);
    assert.equal(bench(game).presses.length, before);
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
    await untilPressed(game, 1);
    await menuSwaps(game);
    assert.equal(game.flag(CHARACTER), 4);
    game.enterMap("Hyrule Field", { age: "adult" });
    await game.frames(5);
    assert.equal(game.flag(CHARACTER), 8);
    await untilPressed(game, 3);
    assert.equal(bench(game).presses.length, 3, "made again as the adult");
  },
  "another character doesn't last": async (game, assert) => {
    begin(game, 1);
    await untilPressed(game, 1);
    await menuSwaps(game);
    // picked on the Characters page, whose own swap runs first
    game.setFlag(CHARACTER, 101).setFlag(SWAP, 1);
    await game.frames(5);
    assert.equal(game.flag(CHARACTER), 101, "its swap is left to finish");
    game.setFlag(SWAP, 0);
    await game.frames(5);
    assert.equal(game.flag(CHARACTER), 2);
    await untilPressed(game, 3);
    assert.equal(bench(game).presses.length, 3, "made Saria again");
  },
  "a load needs no swap": async (game, assert) => {
    begin(game, 1);
    await untilPressed(game, 1);
    await menuSwaps(game);
    bench(game).loadSlot(0);
    game.enterMap("Hyrule Field");
    await seconds(game, 60);
    assert.equal(bench(game).presses.length, 2);
  },
  "without Character Select nothing is written or pressed": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 60);
    assert.deepEqual(bench(game).writes.filter((w) => w.flag?.startsWith("CharacterMenu_")), []);
    assert.deepEqual(bench(game).presses, []);
  },
} satisfies Tests;
