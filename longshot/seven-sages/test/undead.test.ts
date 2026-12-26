import type { Tests } from "longshot/testing";

const NOT_BUILT = "Skull Mask is not built (#54): no way to make undead ignore Link in the API";

export default {
  "the Spooky Mask: a small enemy runs from Link while it is worn": {
    run: async (game, assert) => {
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
      game.setEquipment("accessory", "Armor_Child_Mask_Spooky");
      game.setActor("keese", { type: "Enemy_Keese", file: "Enemy_Keese", life: 1, maxLife: 1, position: { x: 3, y: 0, z: 0 } });
      await game.frames(6);
      assert.ok((game.actors({ key: "keese" })[0]?.velocity?.x ?? 0) > 1, "away from Link");
    },
  },
  "the Spooky Mask leaves a Stalchild alone (undead belong to the Skull Mask)": {
    run: async (game, assert) => {
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
      game.setEquipment("accessory", "Armor_Child_Mask_Spooky");
      game.setActor("stalchild", { type: "Enemy_Stalchild", file: "Enemy_Stalchild", life: 2, maxLife: 2, position: { x: 3, y: 0, z: 0 } });
      await game.frames(6);
      assert.equal(game.actors({ key: "stalchild" })[0]?.velocity ?? null, null, "not pushed");
    },
  },
  "the Skull Mask makes undead ignore Link (not built)": { skip: NOT_BUILT, run: async () => {} },
} satisfies Tests;
