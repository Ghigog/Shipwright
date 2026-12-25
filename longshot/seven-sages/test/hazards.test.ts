import type { FakeGame, Tests } from "longshot/testing";

// Link in play at full life, on a test field.
const inPlay = async (game: FakeGame): Promise<void> => {
  game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
  await game.frames(2);
};

/** Hits Link with fire on the ground or in a blow and returns what he took. */
const fireHit = (game: FakeGame, hit = 4): number => game.damage({ hit, sourceKind: "other", damageType: "fire" }).hit;

export default {
  "a fire hit lands in full with no protection": async (game, assert) => {
    await inPlay(game);
    assert.equal(fireHit(game), 4);
  },
  "the Goron Tunic takes all the fire out of a fire hit": async (game, assert) => {
    await inPlay(game);
    game.setEquipment("tunic", "Armor_Adult_Goron");
    await game.frames(2);
    assert.equal(fireHit(game), 0);
  },
  "the Goron Tunic's protection ends when it comes off": async (game, assert) => {
    await inPlay(game);
    game.setEquipment("tunic", "Armor_Adult_Goron");
    await game.frames(2);
    game.setEquipment("tunic", null);
    await game.frames(2);
    assert.equal(fireHit(game), 4);
  },
  "the Goron Mask protects like the tunic, and only while worn": async (game, assert) => {
    await inPlay(game);
    game.setEquipment("accessory", "Armor_Child_Mask_Goron");
    await game.frames(2);
    assert.equal(fireHit(game), 0, "worn");
    game.setEquipment("accessory", null);
    await game.frames(2);
    assert.equal(fireHit(game), 4, "taken off");
  },
  "the Zora Tunic does not stop fire": async (game, assert) => {
    await inPlay(game);
    game.setEquipment("tunic", "Armor_Adult_Zora");
    await game.frames(2);
    assert.equal(fireHit(game), 4);
  },
  "Nayru's Love stops fire while its timer runs, and not after": async (game, assert) => {
    await inPlay(game);
    game.setFlag("PlayerStatus.NayruLoveTime", 10);
    await game.frames(2);
    assert.equal(fireHit(game), 0, "shield up");
    game.setFlag("PlayerStatus.NayruLoveTime", 0);
    await game.frames(2);
    assert.equal(fireHit(game), 4, "shield down");
  },
  "a hit with no damage type, such as fire on the ground, is not stopped": async (game, assert) => {
    await inPlay(game);
    game.setEquipment("tunic", "Armor_Adult_Goron");
    await game.frames(2);
    assert.equal(game.damage({ hit: 4, sourceKind: "other", damageType: null }).hit, 4, "no type to match");
  },
  "a bomb's blast is not stopped by the fire protection": async (game, assert) => {
    await inPlay(game);
    game.setEquipment("tunic", "Armor_Adult_Goron");
    await game.frames(2);
    assert.equal(game.damage({ hit: 4, sourceKind: "other", damageType: "bomb" }).hit, 4);
  },
} satisfies Tests;
