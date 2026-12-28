// Iron and Hover Boots (#51). Their speed goes through core/speed.ts. The other parts of the ticket are ruled out, see below.
//
// Not built, and why:
// - Knockback: a hit's knockback is set by the game in the hit's own frame, and setVelocity lands "at the actor's next
//   update", so a write here would come after Link has already moved. Cutting it short would be a race, not a resist.
// - Sliding on steep ground: the slide is the game's physics, run every update. A velocity written each frame would
//   fight it, and the doc gives no order between the two.
// - Hover jump at the end of a hover: nothing reads whether Link is hovering or when a hover ends. Only his velocity
//   and his stick are readable, which cannot tell a hover's end from a fall.
// Underwater Iron Boots keep the speed factor. The sinking that the Water Temple's puzzles use is the boots' own gravity,
// which a speed rate does not touch, so no puzzle needs the slow pace. Needs a check in game.
import { flags, frame, state } from "longshot/game";
import items from "longshot/items";
import log from "longshot/log";
import player from "longshot/player";
import { save } from "longshot/storage";
import { HOVER_BOOTS, IRON_BOOTS, setSpeedFactor } from "../core/speed.ts";

const IRON = "Armor_Adult_HeavyBoot";
const HOVER = "Armor_Adult_HoverBoot";

/** A save has just loaded: what Link wears is read once he is in play, because a load is not an equipment change. */
let readAfterLoad = false;

function wear(item: string | null): void {
  setSpeedFactor("ironBoots", item === IRON ? IRON_BOOTS : null);
  setSpeedFactor("hoverBoots", item === HOVER ? HOVER_BOOTS : null);
}

/** What boots Link has on, from his flags. Nothing when he has none on, or when this build can't say. */
function readWorn(): void {
  let item: string | null = null;
  try {
    if (items.equipmentWorn("boots") === true) item = flags.text("PlayerStatus.EquipBoot") || null;
  } catch (e) {
    log.warn(`boots: cannot read what Link wears (${(e as Error).message})`);
  }
  wear(item);
}

export function start(): void {
  items.equipmentChanged.on((e) => {
    if (e.slot === "boots") wear(e.item);
  });
  save.loaded.on(() => {
    readAfterLoad = true;
  });
  // (every frame, but the check is one flag until a load; the read waits for Link, since a load may save its first frames on the title)
  frame.on(() => {
    if (readAfterLoad && state().mode === "play" && player.state()) {
      readAfterLoad = false;
      readWorn();
    }
  });
}
