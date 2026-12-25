import type { FakeGame, Tests } from "longshot/testing";

const MIDO = "KokiriForest_Npc_Kokiri_Mido_Child_Blocker";
const WEST_GATE = "Gerudo_phantomdesert_gate";
/** The mod setting, as a player would have picked it before the new save. (Bench only.) */
const pick = (game: FakeGame, sage: number): void => {
  (game as unknown as { settings: Record<string, number> }).settings.sage = sage;
};
const travels = (game: FakeGame): string[] => (game as unknown as { travels: string[] }).travels;
const worldState = (game: FakeGame, name: string): boolean | null =>
  (game as unknown as { worldState(n: string): boolean | null }).worldState(name);
const load = (game: FakeGame, slot: number): void => void (game as unknown as { loadSlot(n: number): void }).loadSlot(slot);
const seconds = (game: FakeGame, n: number): Promise<unknown> => game.frames(n * 30, { dt: 1 / 30 });

export default {
  "a new save makes Link the sage's age and takes him home, once": async (game, assert) => {
    pick(game, 4);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 40);
    assert.equal(game.state().age, "adult", "Impa is an adult");
    assert.deepEqual(travels(game), ["Graveyard"]);
    game.enterMap("Hyrule Field");
    await seconds(game, 40);
    assert.deepEqual(travels(game), ["Graveyard"], "leaving home is allowed");
  },
  "a refused age change is asked again": async (game, assert) => {
    pick(game, 4);
    const refuse = { done: false, map: null, why: "an event is playing" };
    const answers = game as unknown as { setAgeAnswer(a: object): void };
    answers.setAgeAnswer(refuse);
    answers.setAgeAnswer(refuse);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 60);
    assert.equal(game.state().age, "adult");
    assert.deepEqual(travels(game), ["Graveyard"]);
  },
  "loading the save goes home again, but not at the other age": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 40);
    assert.deepEqual(travels(game), ["Sacred Forest Meadow"]);
    load(game, 0);
    game.enterMap("Hyrule Field");
    await seconds(game, 40);
    assert.equal(travels(game).length, 2, "home again after the load");
    load(game, 0);
    game.enterMap("Hyrule Field", { age: "adult" });
    await seconds(game, 40);
    assert.equal(travels(game).length, 2, "an adult Saria stays where the save is");
    assert.equal(game.state().age, "adult");
  },
  "the setting never changes a save that has begun": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 40);
    pick(game, 4);
    load(game, 0);
    game.enterMap("Hyrule Field");
    await seconds(game, 40);
    assert.equal(game.state().age, "child");
    assert.ok(!travels(game).includes("Graveyard"));
  },
  "Mido and the west gate are open from the start, and only written once": async (game, assert) => {
    game.setFlag(MIDO, 1).setFlag(WEST_GATE, 0);
    game.enterMap("KokiriForest_Child");
    await game.frames(5);
    assert.equal(game.flag(MIDO), 0);
    assert.equal(game.flag(WEST_GATE), 1);
    game.setFlag(MIDO, 1);
    load(game, 0);
    game.enterMap("KokiriForest_Child");
    await game.frames(5);
    assert.equal(game.flag(MIDO), 1, "a later load leaves the world as the save has it");
  },
  "only Nabooru starts with the guards' trust": async (game, assert) => {
    pick(game, 5);
    game.enterMap("KokiriForest_Child");
    await game.frames(5);
    assert.equal(worldState(game, "gerudoCard"), true);
  },
  "nothing happens on the title screen": async (game, assert) => {
    game.setFlag(MIDO, 1);
    await seconds(game, 20);
    assert.equal(game.flag(MIDO), 1);
    assert.equal(travels(game).length, 0);
  },
} satisfies Tests;
