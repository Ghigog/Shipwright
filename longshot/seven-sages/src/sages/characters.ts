// The sages' numbers in OoT Character Select's list, with no game in them, so tests can read them. character.ts uses them.
import type { Age, Sage } from "./sages.ts";

/** Character Select's numbers (its mods/npc_characters.py, FEATURED, from 2). 0 is Link. */
const CHARACTERS: Record<string, number | Record<Age, number>> = {
  rauru: 18,
  saria: 2,
  darunia: 16,
  ruto: { child: 6, adult: 12 },
  impa: 10,
  nabooru: 13,
  zelda: { child: 4, adult: 8 },
};

/** Character Select's number for a sage at an age. */
export function characterFor(sage: Sage, age: Age): number {
  const c = CHARACTERS[sage.id];
  return typeof c === "number" ? c : c[age];
}
