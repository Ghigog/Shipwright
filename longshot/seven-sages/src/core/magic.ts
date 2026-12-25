// Link's magic meter. Everything that spends or gives magic goes through here.
import { flags } from "longshot/game";
import player from "longshot/player";
import { say } from "./log.ts";
import { MAGIC_FLAG, MAGIC_MAX_FLAG } from "./names.ts";

export interface Meter {
  readonly current: number;
  readonly max: number;
}

/** The meter now, or null when Link has none yet or the game can't say. */
export function meter(): Meter | null {
  if (!player.state() || !flags.has(MAGIC_FLAG) || !flags.has(MAGIC_MAX_FLAG)) return null;
  const max = flags.get(MAGIC_MAX_FLAG);
  return max > 0 ? { current: flags.get(MAGIC_FLAG), max } : null;
}

/** Writes the meter, held to its size. False when the game isn't in play. */
export function setMagic(value: number): boolean {
  const m = meter();
  if (!m) return false;
  return flags.set(MAGIC_FLAG, Math.round(Math.min(m.max, Math.max(0, value))));
}

/** Magic paid through `spend` so far. A feature that watches the meter uses it to tell a price from a spell. */
let paid = 0;
export const totalPaid = (): number => paid;

/** Takes `cost` magic, all or nothing. Tells the player when there isn't enough. */
export function spend(cost: number): boolean {
  const m = meter();
  if (!m || m.current < cost) {
    say("magic", m ? "Not enough magic" : "You have no magic yet", 3);
    return false;
  }
  if (!setMagic(m.current - cost)) return false;
  paid += cost;
  return true;
}
