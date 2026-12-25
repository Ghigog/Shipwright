// A new Seven Sages save (#7, #11, #13). The sage is chosen once, the first time Link is in play on a save with none stored.
// Later loads of that save bring the sage home once. The mod has its own save folder (mod.toml: saves = "separate").
import { mapLoaded, state, update } from "longshot/game";
import player from "longshot/player";
import settings from "longshot/settings";
import { save } from "longshot/storage";
import { bringHome } from "./home.ts";
import { SAGES, type Sage } from "./sages.ts";
import { applyWorld, worldFor, type Change } from "./world.ts";

/** Kept in the save: the sage's id, whether they have been set at home once, and whether the world's changes were taken. */
const SAGE_KEY = "sage";
const HOME_DONE_KEY = "homeDone";
const WORLD_DONE_KEY = "worldDone";

/** True from a load until Link is first in play after it. */
let justLoaded = true;
let todo: Change[] | null = null;

const inPlay = (): boolean => state().mode === "play" && player.state() !== null;

/** The save's sage. On a new save, the one in the settings, which is read only then. */
function sageOfSave(): Sage {
  const stored = SAGES.find((s) => s.id === save.get(SAGE_KEY));
  if (stored) return stored;
  const index = settings.get("sage");
  const sage = SAGES[typeof index === "number" ? index : 0] ?? SAGES[0];
  save.set(SAGE_KEY, sage.id);
  return sage;
}

function begin(): void {
  const sage = sageOfSave();
  // Once settled, a sage at the other age stays where the save is: their home may be another place then.
  const settled = save.get(HOME_DONE_KEY) === true;
  if (!settled || state().age === sage.age) bringHome(sage, () => save.set(HOME_DONE_KEY, true));
  todo = save.get(WORLD_DONE_KEY) === true ? null : worldFor(sage);
}

function openWorld(): void {
  if (!todo) return;
  todo = applyWorld(todo);
  if (todo.length > 0) return;
  todo = null;
  save.set(WORLD_DONE_KEY, true);
}

export function start(): void {
  save.loaded.on(() => {
    justLoaded = true;
    todo = null;
  });
  update.on(() => {
    if (!justLoaded || !inPlay()) return;
    justLoaded = false;
    begin();
    openWorld();
  });
  mapLoaded.on(openWorld);
}
