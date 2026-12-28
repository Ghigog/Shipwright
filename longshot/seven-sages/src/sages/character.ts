// The save's sage is also who Link looks like, for the whole save, when snaildev99's OoT Character Select is installed (#65).
// That mod keeps the chosen character as a number in the save and reads it when the game makes Link's model. Here the number is
// held to the sage's, so a pick on its Characters page doesn't last. Without it the number doesn't exist, and nothing here
// does anything. Seven Sages ships none of its files.
import { flags, frame, state, update } from "longshot/game";
import input from "longshot/input";
import log from "longshot/log";
import player from "longshot/player";
import { save } from "longshot/storage";
import { CHARACTER_FLAG, CHARACTER_SWAP_FLAG } from "../core/names.ts";
import { characterFor } from "./characters.ts";
import { comingAge } from "./coming.ts";
import { isCovered } from "./cover.ts";
import { travelling } from "./home.ts";
import { SAGES, type Age } from "./sages.ts";

// The same keys setup.ts keeps these under.
const SAGE_KEY = "sage";
const HOME_DONE_KEY = "homeDone";

/** Seconds of play, with no cutscene or load, before the first swap (less while the cover hides it), and before asking again
 *  for one that did not come. */
const CALM = 3;
const CALM_COVERED = 0.5;
const AGAIN = 8;
/** Seconds the - menu stays open before it is closed. */
const OPEN = 1;
const MOST_TRIES = 4;

/**
 * Link was made before the number was right, so he still looks like someone else. Only Character Select can make him again, as
 * the - menu closes, so the menu is opened and closed for the player. Null: he looks right.
 */
let swap: { readonly age: Age; tries: number; seen: boolean } | null = null;
/** Who waits for Link to look right, and the seconds they still wait. */
let waiting: { left: number; then: () => void } | null = null;
let mode = "";
let clock = 0;

const savedSage = () => SAGES.find((s) => s.id === save.get(SAGE_KEY)) ?? null;

/** A new save's sage is still at the other age: the age change will make Link again. */
function ageComing(): boolean {
  const sage = savedSage();
  return sage !== null && save.get(HOME_DONE_KEY) !== true && state().age !== sage.age;
}

/** Whether Link looks like the save's sage, or nothing here can still make him so. */
function looksRight(): boolean {
  const sage = savedSage();
  const age = state().age;
  if (!sage || !flags.has(CHARACTER_FLAG) || !flags.has(CHARACTER_SWAP_FLAG) || ageComing()) return true;
  return !!age && !swap && flags.get(CHARACTER_FLAG) === characterFor(sage, age);
}

/** Calls `then` once Link looks like the sage, or after `seconds` of real time without it. A load forgets it. */
export function whenRight(seconds: number, then: () => void): void {
  waiting = { left: seconds, then };
}

/** Holds the number to the sage's. Character Select's own swap is left to finish first. */
function hold(): void {
  const sage = savedSage();
  const age = state().age;
  if (!sage || !age) return;
  // The game makes Link anew when his age changes, with the number as it is by then.
  if (swap && swap.age !== age) swap = null;
  const coming = comingAge();
  const want = characterFor(sage, coming ?? age);
  if (flags.get(CHARACTER_FLAG) === want) return;
  if (!swap && flags.has(CHARACTER_SWAP_FLAG) && flags.get(CHARACTER_SWAP_FLAG) === 1) return;
  if (!flags.set(CHARACTER_FLAG, want)) return;
  log.info(`${sage.name}: character ${want}`);
  // (for a coming age he is about to be made again anyway)
  if (!coming) swap = { age, tries: 0, seen: false };
}

function stepSwap(dt: number): void {
  const now = state().mode;
  clock = now === mode ? clock + dt : 0;
  mode = now;
  if (!swap || !flags.has(CHARACTER_SWAP_FLAG)) return;
  if (flags.get(CHARACTER_SWAP_FLAG) === 1) swap.seen = true;
  else if (swap.seen) {
    log.info("character: Link was made again");
    swap = null;
    return;
  }
  if (now === "play" && player.state() !== null && !travelling() && !ageComing()) {
    if (clock < (swap.tries > 0 ? AGAIN : isCovered() ? CALM_COVERED : CALM)) return;
    if (swap.tries >= MOST_TRIES) {
      // The switch stays on, so the next time the player closes the - menu does it.
      log.warn("character: the - menu did not open; the swap waits for the player to use it");
      swap = null;
      return;
    }
    if (!flags.set(CHARACTER_SWAP_FLAG, 1)) return;
    swap.tries++;
    clock = 0;
    input.press("minus");
  } else if (now === "paused" && swap.tries > 0 && clock >= OPEN) {
    clock = 0;
    input.press("minus");
  }
}

export function start(): void {
  // A load makes Link from the number in the save.
  save.loaded.on(() => (swap = waiting = null));
  update.on(() => {
    if (flags.has(CHARACTER_FLAG) && state().mode === "play" && player.state() !== null) hold();
  });
  // (`frame`, as the menu has to be closed again while the game is paused)
  frame.on(({ dt }) => {
    stepSwap(dt);
    if (!waiting) return;
    waiting.left -= dt;
    if (waiting.left > 0 && !looksRight()) return;
    const { then } = waiting;
    waiting = null;
    then();
  });
}
