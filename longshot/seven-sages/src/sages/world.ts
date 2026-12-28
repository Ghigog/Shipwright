// The world a sage starts in (#13), and Mido's path (#60). Each change is one the game saves with the file, so it is made
// once, on a new save. They are only taken in play, so the caller keeps what was not taken and tries again.
import { flags } from "longshot/game";
import world from "longshot/world";
import type { Opening, Sage } from "./sages.ts";

/** A game flag, or one of the world states Longshot knows by name. */
export type Change = { readonly flag: string; readonly value: number } | { readonly state: string; readonly value: boolean };

/** For every sage, as in the original. */
const EVERYONE: readonly Change[] = [
  // Mido and the boy at the forest's exit, for a child (the same two switches Clawshot's open forest sets)
  { flag: "KokiriForest_Npc_Kokiri_Mido_Child_Blocker", value: 0 },
  { flag: "KokiriForest_Npc_Kokiri_007_Child_Blocker_00", value: 0 },
  // Mido in the Lost Woods, for an adult. Unconfirmed: by its name.
  { flag: "KokiriForest_Npc_Kokiri_Mido_Adult_Blocker", value: 0 },
  // The fortress's west gate, which a guard opens by setting this (Clawshot's notes).
  { flag: "Gerudo_phantomdesert_gate", value: 1 },
  // The front door of Darunia's chamber. Unconfirmed: by its name. No flag is known for the back door or his first scene.
  { flag: "IsZeldaLullabyPlayed_DaruniaEntrance", value: 1 },
];

const OPENINGS: Record<Opening, readonly Change[]> = {
  // King Zora only follows his quest's step, which a script can't write.
  zorasFountain: [],
  // Unknown. KakarikoVillage_Npc_Hylia_009_Child_DeleteWaterPlane may be the village well; BottomOfTheWell_Room_01_* is the
  // puzzle inside, and must be left alone.
  wellDrained: [],
  // Part of her kit, and without it the guards jail her on her own doorstep.
  gerudoCard: [{ state: "gerudoCard", value: true }],
};

/** The changes a sage's new save needs. */
export function worldFor(sage: Sage): Change[] {
  return [...EVERYONE, ...sage.opens.flatMap((o) => OPENINGS[o])];
}

/** Writes what the game takes now. Returns what it did not take. */
export function applyWorld(changes: readonly Change[]): Change[] {
  return changes.filter((c) => !("flag" in c ? flags.set(c.flag, c.value) : world.setState(c.state, c.value)));
}
