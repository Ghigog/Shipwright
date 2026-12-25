// The sage select screen (#8): the words and the layout, with no game in them, so tests can read them. The window that
// shows them is select-view.ts, and setup.ts opens it on a new save.
import { kitLines } from "./kits.ts";
import { SAGES, type Sage } from "./sages.ts";

/**
 * The ring, as a 3 x 3 grid read row by row: six medallions round Zelda at the centre. Each cell is an index into SAGES,
 * or null for an empty cell. Clockwise from the top left, the ring is SAGES' own order.
 */
export const RING: readonly (number | null)[] = [0, 1, 2, null, 6, null, 5, 4, 3];

/** The setting's value that means "ask me": one past the last sage, as mod.toml's options list it. */
export const ASK = SAGES.length;

/** A new save's sage from the setting: a sage's index, or "ask" (also for a value the setting never has). */
export function settingChoice(value: unknown): number | "ask" {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < SAGES.length ? value : "ask";
}

/** The side panel's lines for a sage: name, home, age and the kit as the game gives it. */
export function panelLines(sage: Sage): string[] {
  return [sage.name, `Home: ${sage.home}`, `Age: ${sage.age === "adult" ? "Adult" : "Child"}`, "Starting kit:", ...kitLines(sage)];
}

// Nothing starts here: main.ts calls start() on every feature. setup.ts opens the window on a new save.
export function start(): void {}
