import type { Tests } from "longshot/testing";

const MIDO_BLOCKER = "KokiriForest_Npc_Kokiri_Mido_Child_Blocker";
const MIDO_GUARD = "KokiriForest_Npc_Kokiri_007_Child_Blocker_00";

export default {
  "a new save starts the setup once: Mido's path is open from the start": async (game, assert) => {
    game.setFlag(MIDO_BLOCKER, 1).setFlag(MIDO_GUARD, 1);
    game.enterMap("KokiriForest_Child");
    await game.frames(3);
    assert.equal(game.flag(MIDO_BLOCKER), 0, "Mido's blocker is off");
    assert.equal(game.flag(MIDO_GUARD), 0, "the second blocker is off");
  },
  "a reload of that save does not run the setup again": async (game, assert) => {
    game.setFlag(MIDO_BLOCKER, 1).setFlag(MIDO_GUARD, 1);
    game.enterMap("KokiriForest_Child");
    await game.frames(3);
    assert.equal(game.flag(MIDO_BLOCKER), 0, "the first play did the setup");
    game.setFlag(MIDO_BLOCKER, 1);
    game.loadSlot(0).enterMap("KokiriForest_Child");
    await game.frames(3);
    assert.equal(game.flag(MIDO_BLOCKER), 1, "the reload leaves the world as the save has it");
  },
  "a load with no play writes nothing": async (game, assert) => {
    game.setFlag(MIDO_BLOCKER, 1).setFlag(MIDO_GUARD, 1);
    game.loadSlot(0);
    await game.frames(3);
    assert.equal(game.flag(MIDO_BLOCKER), 1, "still on the title screen, so nothing is set");
    assert.equal(game.flag(MIDO_GUARD), 1);
  },
} satisfies Tests;
