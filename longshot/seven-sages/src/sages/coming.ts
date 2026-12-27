// The age this mod is about to give Link. The game makes him, and the figure of him in the pause menu, while the new age's map
// loads, from the character number as it is then. So the number has to be the new age's before the change (Ruto and Zelda have two).
import { frame, state } from "longshot/game";
import { save } from "longshot/storage";
import type { Age } from "./sages.ts";

/** The longest a change takes to come, in seconds, and how long the old age's number has to come back when it doesn't. */
const LONGEST = 15;
const BACK = 1;

let coming: { readonly age: Age; left: number } | null = null;

/** Call this just before asking for an age, and with Link's own age when it was refused. */
export function becoming(age: Age): void {
  coming = { age, left: age === state().age ? BACK : LONGEST };
}

export const comingAge = (): Age | null => coming?.age ?? null;

export function start(): void {
  save.loaded.on(() => (coming = null));
  frame.on(({ dt }) => {
    if (!coming || (coming.left -= dt) > 0) return;
    const { age } = state();
    coming = age && age !== coming.age ? { age, left: BACK } : null;
  });
}
