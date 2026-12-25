import type { Tests } from "longshot/testing";

const HOVER = "Armor_Adult_HoverBoot";

export default {
  "Hover Boots make Link 1.35 times as fast, and taking them off puts him back to normal": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    await game.frames(2);
    game.setEquipment("boots", HOVER);
    await game.frames(2);
    assert.equal(game.speedRate, 1.35, "faster in the Hover Boots");
    game.setEquipment("boots", null);
    await game.frames(2);
    assert.equal(game.speedRate, 1, "normal once they come off");
  },
  "Epona's Song multiplies with the Hover Boots, and only its own part ends": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.setEquipment("boots", HOVER);
    await game.frames(2);
    game.playSong("eponasSong");
    await game.frames(66);
    assert.ok(Math.abs(game.speedRate - 1.35 * 1.5) < 1e-9, `both: ${game.speedRate}`);
    await game.frames(30 * 61, { dt: 1 / 30 });
    assert.ok(Math.abs(game.speedRate - 1.35) < 1e-9, `the boots' part stays: ${game.speedRate}`);
  },
  "boots changed in the pause menu count once play is back": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    await game.frames(2);
    game.setState({ mode: "paused" });
    game.setEquipment("boots", HOVER);
    await game.frames(3);
    assert.equal(game.speedRate, 1, "the game takes no rate in a pause");
    game.setState({ mode: "play" });
    await game.frames(2);
    assert.equal(game.speedRate, 1.35);
  },
  "a save that loads with no boots on keeps Link at normal pace": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    await game.frames(2);
    game.setEquipment("boots", HOVER);
    await game.frames(2);
    game.setEquipment("boots", null);
    await game.frames(2);
    game.loadSlot(1);
    await game.frames(4);
    assert.equal(game.speedRate, 1, "no boots, so normal after the load");
  },
  "a save that loads with Hover Boots on gives the speed back with them": {
    run: async (game, assert) => {
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      await game.frames(2);
      game.setEquipment("boots", HOVER);
      await game.frames(2);
      game.loadSlot(1);
      await game.frames(4);
      assert.equal(game.speedRate, 1.35, "worn boots are read again after a load");
    },
  },
  "setting Hover Boots as not worn gives no speed": {
    run: async (game, assert) => {
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      await game.frames(2);
      game.setEquipment("boots", HOVER, { worn: false });
      await game.frames(2);
      assert.equal(game.speedRate, 1, "not worn, so not fast");
    },
  },
} satisfies Tests;
