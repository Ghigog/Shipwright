import type { FakeGame, Tests } from "longshot/testing";
import { pick } from "./pick.ts";

const seconds = (game: FakeGame, n: number): Promise<unknown> => game.frames(n * 30, { dt: 1 / 30 });
/** The grants made so far, as "item" or "item xN" in the order they were made. */
const granted = (game: FakeGame): string[] => game.grants.map((g) => (g.count > 1 ? `${g.item} x${g.count}` : g.item));
const MAGIC = "Item_FairyBless_MP";
const DOUBLE = "Item_FairyBless_MPDouble";

export default {
  "Saria starts with her kit, in order, with her ammo": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 2);
    assert.deepStrictEqual(granted(game), [
      MAGIC,
      "Item_Ocarina_Fairy",
      "Item_Melody_SariaSong",
      "Item_StickBag_Small",
      "Item_NutBag_Small",
      "Item_DekuStick x10",
      "Item_DekuNut x20",
    ]);
  },
  "Zelda starts with double magic after the meter, then her spells": async (game, assert) => {
    pick(game, 6);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 2);
    assert.deepStrictEqual(granted(game), [
      MAGIC,
      DOUBLE,
      "Item_FaroreWind",
      "Item_NayruLove",
      "Item_DinFire",
      "Item_Ocarina_Time",
      "Item_Melody_ZeldaLullaby",
    ]);
  },
  "a bag comes before its ammo, and magic before anything": async (game, assert) => {
    pick(game, 2);
    game.enterMap("GoronCity", { age: "child" });
    await seconds(game, 2);
    const names = game.grants.map((g) => g.item);
    assert.ok(names.indexOf("Item_BombBag_Small") < names.indexOf("Item_Bombchu"), "the bag first");
    assert.deepStrictEqual(granted(game).slice(-1), ["Item_Bombchu x20"], "bombchus, the bag's 20, come last");
  },
  "Rauru's kit has no Stone of Agony": async (game, assert) => {
    pick(game, 0);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 2);
    assert.ok(!game.grants.some((g) => /Stone/.test(g.item)), "no Stone of Agony");
    assert.deepStrictEqual(granted(game), [MAGIC, "Item_Hammer", "Weapon_Range_Bow", "Item_Quiver_Small", "Item_Arrow_Normal x30", "Item_Arrow_Light x30"]);
  },
  "Nabooru is not granted a Gerudo Card: the world already gives it": async (game, assert) => {
    pick(game, 5);
    game.enterMap("KokiriForest_Child", { age: "adult" });
    await seconds(game, 2);
    assert.ok(!game.grants.some((g) => /Gerudo/.test(g.item)), "no card item");
    assert.deepStrictEqual(granted(game), ["Armor_Adult_HoverBoot", "Weapon_Shield_Mirror"]);
  },
  "in a seed every sage also has Zelda's Letter": async (game, assert) => {
    game.setFlag("SevenSages.Seed.ruto", true);
    pick(game, 3);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 2);
    assert.deepStrictEqual(granted(game).slice(-1), ["Item_ZeldaLetter"]);
  },
  "the kit is granted once: a load does not grant it again": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 2);
    const first = game.grants.length;
    game.loadSlot(0);
    game.enterMap("Hyrule Field");
    await seconds(game, 2);
    assert.strictEqual(game.grants.length, first, "no second kit");
  },
  "nothing is granted on the title screen": async (game, assert) => {
    pick(game, 1);
    await seconds(game, 5);
    assert.strictEqual(game.grants.length, 0);
  },
  "the magic meter is filled once, when the meter exists": async (game, assert) => {
    pick(game, 0);
    game.enterMap("KokiriForest_Child", { age: "adult" });
    await seconds(game, 2);
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 0);
    await seconds(game, 1);
    assert.equal(game.flag("PlayerStatus.MP"), 240, "full once the meter is there");
    game.setFlag("PlayerStatus.MP", 30);
    await seconds(game, 2);
    assert.equal(game.flag("PlayerStatus.MP"), 30, "not filled again");
  },
  "Zelda's meter is filled to its doubled size": async (game, assert) => {
    pick(game, 6);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 2);
    game.setFlag("PlayerStatus.MPMax", 480).setFlag("PlayerStatus.MP", 0);
    await seconds(game, 1);
    assert.equal(game.flag("PlayerStatus.MP"), 480, "two meters for double magic");
  },
} satisfies Tests;
