// The world a sage starts in (#13), and Mido's path (#60). Each change is a flag the game saves with the file, so it
// is made once, on a new save. flags.set only works in play, so the caller keeps what was not taken and tries again.
import { flags } from "longshot/game";
import type { Opening, Sage } from "./sages.ts";

export interface Change {
  readonly flag: string;
  readonly value: number;
}

/** Mido stands aside for every sage at both ages (#60): both child blockers that #60 names, set to 0. */
const MIDO: readonly Change[] = [
  { flag: "KokiriForest_Npc_Kokiri_Mido_Child_Blocker", value: 0 },
  { flag: "KokiriForest_Npc_Kokiri_007_Child_Blocker_00", value: 0 },
];

/** Each opening as flags. An empty list means no flag is confirmed yet, so the opening does nothing (see the report). */
const OPENINGS: Record<Opening, readonly Change[]> = {
  // Unconfirmed: no flag in flag-names.tsv is clearly King Zora's "moved" flag. Candidates: Npc_KingZora_Near, _Far, _Right.
  zorasFountain: [],
  // Unconfirmed meaning: the two names exist, and drained is taken to be the stopped water and the lowered level.
  wellDrained: [
    { flag: "BottomOfTheWell_Room_01_StopWater", value: 1 },
    { flag: "BottomOfTheWell_Room_01_WaterLevel_Down", value: 1 },
  ],
  // Unconfirmed: the name matches the Lullaby's condition for the front shutter. The back door's flag is not found, and the
  // first meeting scene is not skipped (no flag found for it).
  daruniaDoors: [{ flag: "IsZeldaLullabyPlayed_DaruniaEntrance", value: 1 }],
  // Unconfirmed: no flag is clearly the west gate. Candidate: Gerudo_phantomdesert_gate.
  gerudoWestGate: [],
};

/** The changes a sage's new save needs: Mido's path, then the sage's own openings. */
export function worldFor(sage: Sage): Change[] {
  return [...MIDO, ...sage.opens.flatMap((o) => OPENINGS[o])];
}

/** Writes what the game takes now. Returns what it did not take, which waits for the next map load. */
export function applyWorld(changes: readonly Change[]): Change[] {
  return changes.filter((c) => !flags.set(c.flag, c.value));
}
