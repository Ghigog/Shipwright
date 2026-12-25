// Link's magic meter. Everything that spends or gives magic goes through here.
import { flags, state } from "longshot/game";
import player from "longshot/player";
import { say } from "./log.ts";
import { MAGIC_FLAG, MAGIC_MAX_FLAG } from "./names.ts";

export interface Meter {
  readonly current: number;
  readonly max: number;
}

/** Our own write this frame. The game takes it after the frame, so until then a read would still give the old value. */
let written = { frame: -1, value: 0 };

/** The meter now, or null when Link has none yet or the game can't say. */
export function meter(): Meter | null {
  if (!player.state() || !flags.has(MAGIC_FLAG) || !flags.has(MAGIC_MAX_FLAG)) return null;
  const max = flags.get(MAGIC_MAX_FLAG);
  if (max <= 0) return null;
  return { current: written.frame === state().frame ? written.value : flags.get(MAGIC_FLAG), max };
}

/** Writes the meter, held to its size. False when the game isn't in play. */
export function setMagic(value: number): boolean {
  const m = meter();
  if (!m) return false;
  const next = Math.round(Math.min(m.max, Math.max(0, value)));
  if (!flags.set(MAGIC_FLAG, next)) return false;
  written = { frame: state().frame, value: next };
  return true;
}

/** Magic paid through `spend` so far. A feature that watches the meter uses it to tell a price from a spell. */
let paid = 0;
export const totalPaid = (): number => paid;

/**
 * Takes `cost` magic, all or nothing. Tells the player when there isn't enough. `asSpell`: it is part of a spell's or an arrow's
 * price, so it isn't counted in `totalPaid` and Requiem of Spirit gives it back.
 */
export function spend(cost: number, asSpell = false): boolean {
  const m = meter();
  if (!m || m.current < cost) {
    say("magic", m ? "Not enough magic" : "You have no magic yet", 3);
    return false;
  }
  if (!setMagic(m.current - cost)) return false;
  if (!asSpell) paid += cost;
  return true;
}
