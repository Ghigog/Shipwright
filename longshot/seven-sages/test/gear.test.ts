import type { FakeGame, Tests } from "longshot/testing";
import { pick } from "./pick.ts";

const CHARACTER = "CharacterMenu_SelectedCharacter";
const GLOVES = "Armor_Adult_Gauntlet_Gold";
const seconds = (game: FakeGame, n: number): Promise<unknown> => game.frames(n * 30, { dt: 1 / 30 });
const wear = (game: FakeGame, key: string, file: string): void =>
  void (game as unknown as { setActor(k: string, a: object): void }).setActor(key, { file, type: file, visible: true, position: { x: 0, y: 0, z: 0 } });
const shown = (game: FakeGame, key: string): boolean =>
  (game as unknown as { actor(k: string): { visible: boolean } }).actor(key).visible;

export default {
  "Link's gauntlets are hidden on a sage, and hidden again when the game shows them": async (game, assert) => {
    pick(game, 1);
    game.setFlag(CHARACTER, 0).setFlag("CharacterMenu_FieldSwapPending", 0);
    game.enterMap("KokiriForest_Child", { age: "child" });
    await seconds(game, 2);
    wear(game, "gloves", GLOVES);
    wear(game, "hammer", "Weapon_Hammer");
    await seconds(game, 1);
    assert.equal(shown(game, "gloves"), false);
    assert.equal(shown(game, "hammer"), true, "what is held stays");
    wear(game, "gloves", GLOVES);
    await seconds(game, 1);
    assert.equal(shown(game, "gloves"), false);
  },
  "without Character Select the player is Link, and keeps his gauntlets": async (game, assert) => {
    pick(game, 1);
    game.enterMap("KokiriForest_Child", { age: "child" });
    wear(game, "gloves", GLOVES);
    await seconds(game, 2);
    assert.equal(shown(game, "gloves"), true);
  },
} satisfies Tests;
