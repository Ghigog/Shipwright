import type { FakeGame, Tests } from "longshot/testing";

/** The mod's setting on, as for a Seven Sages seed. (Bench only.) */
const away = (game: FakeGame): FakeGame => {
  (game as unknown as { settings: Record<string, boolean> }).settings["sages_away"] = true;
  return game;
};

const SARIA = { type: "Npc_Kokiri_Saria_Child", file: "Npc_Kokiri_Saria_Child" };
const MIDO = { type: "Npc_Kokiri_Mido_Child", file: "Npc_Kokiri_Mido_Child" };

export default {
  "with the setting off, as it starts, Saria stays": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setActor("saria", SARIA);
    await game.frames(5);
    assert.equal(game.actors({ key: "saria" }).length, 1);
  },
  "Saria, Darunia and Sheik are gone once the map is in play": {
    run: async (game, assert) => {
      away(game).enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      await game.frames(2);
      game.setActor("saria", SARIA);
      game.setActor("darunia", { type: "Npc_Goron_Darunia_Child", file: "Npc_Goron_Darunia_Child" });
      game.setActor("sheik", { type: "Npc_Hylia_Sheik_Adult", file: "Npc_Hylia_Sheik_Adult" });
      await game.frames(3);
      assert.equal(game.actors({ key: "saria" }).length, 0, "Saria");
      assert.equal(game.actors({ key: "darunia" }).length, 0, "Darunia");
      assert.equal(game.actors({ key: "sheik" }).length, 0, "Sheik");
    },
  },
  "a sage who appears during a scene stays until play comes back": {
    run: async (game, assert) => {
      away(game).enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      await game.frames(2);
      game.setState({ mode: "movie" });
      game.setActor("saria", SARIA);
      await game.frames(10);
      assert.equal(game.actors({ key: "saria" }).length, 1, "not touched in a scene");
      game.setState({ mode: "play" });
      await game.frames(3);
      assert.equal(game.actors({ key: "saria" }).length, 0, "taken away once play is back");
    },
  },
  "a Seven Sages seed takes them away with the setting off": {
    run: async (game, assert) => {
      game.setFlag("SevenSages.Seed.impa", true);
      game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      await game.frames(2);
      const gone = ["Npc_Kokiri_Saria_Child_SacredForestMeadow", "Npc_Zora_Ruto_Adult_001", "Npc_Zora_Ruto_Child_001", "Npc_Gerudo_Nabooru_Child", "Npc_Hylia_Impa_Child", "Npc_Hylia_Zelda_Child", "Npc_Hylia_Zelda_Adult", "EftLoc_FinalBattleField_ZeldaMagic_00"];
      const kept = ["EftLoc_FinalBattleField_Cloud_00"];
      for (const file of [...gone, ...kept]) game.setActor(file, { type: file, file });
      await game.frames(3);
      for (const key of gone) assert.equal(game.actors({ key }).length, 0, `${key} goes`);
      for (const key of kept) assert.equal(game.actors({ key }).length, 1, `${key} is no sage`);
    },
  },
  "without a seed, adult Zelda and child Ruto stay even with the setting on, or the game could not be finished": {
    run: async (game, assert) => {
      away(game).enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      game.setActor("zelda", { type: "Npc_Hylia_Zelda_Adult", file: "Npc_Hylia_Zelda_Adult" });
      game.setActor("ruto", { type: "Npc_Zora_Ruto_Child_001", file: "Npc_Zora_Ruto_Child_001" });
      await game.frames(3);
      assert.equal(game.actors({ key: "zelda" }).length, 1);
      assert.equal(game.actors({ key: "ruto" }).length, 1);
    },
  },
  "other villagers are left alone": {
    run: async (game, assert) => {
      away(game).enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
      game.setActor("mido", MIDO).setActor("son", { type: "Npc_Goron_DaruniaJr_Adult", file: "Npc_Goron_DaruniaJr_Adult" });
      game.setActor("saria", SARIA);
      await game.frames(3);
      assert.equal(game.actors({ key: "mido" }).length, 1, "Mido stays");
      assert.equal(game.actors({ key: "son" }).length, 1, "Darunia's son stays");
      assert.equal(game.actors({ key: "saria" }).length, 0, "Saria goes");
    },
  },
} satisfies Tests;
