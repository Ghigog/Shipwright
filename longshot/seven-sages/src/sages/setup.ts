// A new Seven Sages save (#7, #11, #13). The sage is chosen once, the first time Link is in play on a save with none stored.
// Later loads of that save bring him home once. The mod plays in its own save folder (mod.toml: saves = "separate").
import { mapLoaded, state } from "longshot/game";
import player from "longshot/player";
import settings from "longshot/settings";
import { save } from "longshot/storage";
import { goHome, setUp } from "./home.ts";
import { SAGES, type Sage } from "./sages.ts";
import { applyWorld, worldFor, type Change } from "./world.ts";

/** The save keys: the sage's id, and whether the world's changes were all taken. */
const SAGE_KEY = "sage";
const WORLD_DONE_KEY = "worldDone";

/** Set by a load, used by the first map after it: a load brings the sage home once, and no area change does. */
let homePending = false;
/** The world's changes not yet taken. Kept for the next map load, since they can only be written in play. */
let todo: Change[] = [];

const inPlay = (): boolean => state().mode === "play" && player.state() !== null;

const storedSage = (): Sage | null => SAGES.find((s) => s.id === save.get(SAGE_KEY)) ?? null;

/** Takes the setting's sage for this save, and sets them up. The setting is read only here, never again for this save. */
function choose(): void {
  const index = settings.get("sage");
  const sage = SAGES[typeof index === "number" ? index : 0] ?? SAGES[0];
  save.set(SAGE_KEY, sage.id);
  void setUp(sage);
}

export function start(): void {
  save.loaded.on(() => {
    homePending = save.has(SAGE_KEY);
    todo = [];
  });
  mapLoaded.on(() => {
    const home = homePending;
    homePending = false;
    if (!inPlay()) return;
    if (!save.has(SAGE_KEY)) choose();
    const sage = storedSage();
    if (!sage) return;
    if (home) void goHome(sage);
    if (save.get(WORLD_DONE_KEY) !== true) {
      todo = applyWorld(todo.length > 0 ? todo : worldFor(sage));
      if (todo.length === 0) save.set(WORLD_DONE_KEY, true);
    }
  });
}
