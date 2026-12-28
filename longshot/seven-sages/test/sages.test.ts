import type { FakeGame, Tests } from "longshot/testing";
import { type Bench, covered, pick, press, screens } from "./pick.ts";

const MIDO = "KokiriForest_Npc_Kokiri_Mido_Child_Blocker";
const WEST_GATE = "Gerudo_phantomdesert_gate";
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
  "the cover is up from the first frame until the sage is home, and never stays": async (game, assert) => {
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 90);
    assert.ok(covered(game), "the player may take as long as they like to pick");
    const { element } = screens(game).at(-1)!;
    press(element, "sage-impa");
    press(screens(game).at(-1)!.element, "begin");
    await seconds(game, 1);
    assert.ok(covered(game) && travels(game).length === 0, "still covered before the journey");
    await seconds(game, 30);
    assert.deepEqual(travels(game), ["Graveyard"]);
    assert.ok(!covered(game), "home, and the picture is back");
  },
  "a journey the game never allows still gives the picture back": async (game, assert) => {
    pick(game, 4);
    const never = game as unknown as { setAgeAnswer(a: object): void };
    for (let i = 0; i < 60; i++) never.setAgeAnswer({ done: false, map: null, why: "an event is playing" });
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 70);
    assert.ok(!covered(game));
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
  "loading the save goes home again, at either age": async (game, assert) => {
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
    assert.equal(travels(game).length, 3, "an adult Saria goes home too");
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
    pick(game, 0);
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
  "the select screen holds the game still, asks once more, and Back returns to the ring": async (game, assert) => {
    const bench = game as unknown as Bench;
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 20);
    const last = () => screens(game).at(-1)!;
    assert.ok(bench.held, "held still");
    assert.equal(game.grants.length, 0, "nothing given before the choice");
    assert.deepEqual(travels(game), []);
    assert.ok(!press(last().element, "begin"), "a medallion comes first");
    press(last().element, "sage-saria");
    assert.ok(!press(last().element, "sage-ruto"), "the ring waits while it asks");
    (last().element as { props: { onClose(): void } }).props.onClose();
    press(last().element, "sage-saria");
    press(last().element, "back");
    press(last().element, "sage-impa");
    press(last().element, "begin");
    await seconds(game, 40);
    assert.ok(!bench.held && !last().isMounted, "the screen is gone and the game runs");
    assert.deepEqual(travels(game), ["Graveyard"]);
    assert.ok(game.grants.some((g) => g.item === "Item_Hookshot"), "Impa's kit");
  },
  "the stick chooses the medallion it points at, and Back on the ring keeps the screen": async (game, assert) => {
    const bench = game as unknown as Bench & { stick: { x: number; y: number } };
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 20);
    const screen = screens(game).at(-1)!;
    const chosen = () => JSON.stringify(screen.element).match(/"focusKey":"sage-(\w+)"[^{}]*"selected":true/)?.[1];
    bench.stick = { x: 0, y: -1 };
    await game.frames(3);
    assert.equal(chosen(), "ruto");
    bench.stick = { x: 0, y: 0 };
    await game.frames(3);
    assert.equal(chosen(), "ruto", "it stays when the stick rests");
    (screen.element as { props: { onClose(): void } }).props.onClose();
    await game.frames(3);
    assert.equal(screens(game).at(-1), screen, "the same screen");
    assert.ok(screen.isMounted && bench.held);
  },
  "a seed made for a sage offers only that sage, and items it gave aren't given again": async (game, assert) => {
    const bench = game as unknown as Bench;
    game.setFlag("SevenSages.Seed.impa", 0);
    game.setHeld("Item_Hookshot", 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 2);
    const last = () => screens(game).at(-1)!;
    assert.ok(!press(last().element, "sage-saria") && !press(last().element, "back"), "no other sage");
    (last().element as { props: { onClose(): void } }).props.onClose();
    assert.ok(press(last().element, "begin"));
    await seconds(game, 40);
    assert.deepEqual(travels(game), ["Graveyard"]);
    const items = game.grants.map((g) => g.item);
    assert.ok(!items.includes("Item_Hookshot") && items.includes("Item_GlassTruth"), items.join());
  },
  "a save keeps its sage: no load asks again": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 40);
    load(game, 0);
    game.enterMap("Hyrule Field", { age: "child" });
    await seconds(game, 20);
    assert.equal(screens(game).length, 1);
  },
  "loading another save while the screen is up asks again for that save": async (game, assert) => {
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 2);
    load(game, 1);
    await seconds(game, 2);
    assert.deepEqual(screens(game).map((m) => m.isMounted), [false, true], "the old screen closed, a new one open");
  },
  "loading Zelda at the adult age sends her to Hyrule Field, and keeps her age": async (game, assert) => {
    pick(game, 6);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 40);
    assert.deepEqual(travels(game), ["Hyrule Castle"]);
    load(game, 0);
    game.enterMap("Hyrule Field", { age: "adult" });
    await seconds(game, 40);
    assert.deepEqual(travels(game), ["Hyrule Castle", "Hyrule Field"], "sent to where she can't be shut in");
    assert.equal(game.state().age, "adult", "no age change");
  },
  "a scene that starts at home after a load is not left in the dark": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 40);
    load(game, 0);
    game.enterMap("Hyrule Field", { age: "adult" });
    await seconds(game, 0.5);
    assert.ok(covered(game), "dark on the way home");
    game.setState({ mode: "movie" });
    await seconds(game, 1);
    assert.ok(covered(game), "still dark for a short one");
    await seconds(game, 2);
    assert.ok(!covered(game), "the scene is seen");
  },
  "a scene in a new save's opening does not show Link": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 0.5);
    assert.ok(covered(game));
    game.setState({ mode: "movie" });
    await seconds(game, 5);
    assert.ok(covered(game), "still dark");
  },
  "a child Nabooru, who has no fortress to go to, is taken to Gerudo Valley": async (game, assert) => {
    pick(game, 5);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 40);
    assert.deepEqual(travels(game), ["Gerudo Fortress"]);
    load(game, 0);
    game.enterMap("Hyrule Field", { age: "child" });
    await seconds(game, 40);
    assert.deepEqual(travels(game), ["Gerudo Fortress", "Gerudo Valley"]);
    assert.equal(game.state().age, "child", "no age change");
  },
} satisfies Tests;
