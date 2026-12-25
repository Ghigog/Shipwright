// When a song counts as played freely, and when a warp was turned down. Every song effect hangs off these two.
import actors from "longshot/actors";
import { after, mapLoading, songPlayed, state } from "longshot/game";
import type { Song, Subscription } from "longshot";
import player from "longshot/player";
import { supports } from "./log.ts";
import { spend } from "./magic.ts";
import { GOSSIP_STONE, TIME_BLOCK } from "./names.ts";
import { SONG_COST, metres } from "./units.ts";

export type WarpSong =
  | "minuetOfForest"
  | "boleroOfFire"
  | "serenadeOfWater"
  | "requiemOfSpirit"
  | "nocturneOfShadow"
  | "preludeOfLight";

/** Things that answer a song themselves, and how near Link must be for the song to be theirs. */
const LISTENERS: readonly { file: RegExp; within: number; songs?: readonly Song[] }[] = [
  { file: GOSSIP_STONE, within: metres(120) },
  { file: TIME_BLOCK, within: metres(300), songs: ["songOfTime"] },
  // the frogs, the scarecrow and the Door of Time: names still to be read in game by the probe
  { file: /Frog|Scarecrow|Bonooru|DoorOfTime|TimeTemple_Door/i, within: metres(300) },
];

/** Whether something near Link is waiting for this song, so the mod must leave it alone. */
export function playedForSomething(song: Song): boolean {
  const at = player.state()?.position;
  if (!at) return true;
  const reach = Math.max(...LISTENERS.map((l) => l.within));
  return actors.list({ near: { position: at, within: reach } }).some((a) => {
    const p = a.position;
    if (!p) return false;
    const d = Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z);
    return LISTENERS.some((l) => l.file.test(a.file) && d <= l.within && (!l.songs || l.songs.includes(song)));
  });
}

/** Seconds of play to wait after a song, so a puzzle's cutscene or a load has begun if there is going to be one. */
const SETTLE = 1;

let pending: Subscription[] = [];
const cancel = (): void => {
  for (const s of pending) s.off();
  pending = [];
};

/** Runs `then` after `seconds` of play, unless a map load or another song comes first. */
function settle(seconds: number, then: () => void): void {
  cancel();
  let mode = "play";
  // game.after only counts time in play, so a movie seen meanwhile means the song started a scene
  const watch = mapLoading.on(cancel);
  pending = [
    watch,
    after(seconds / 2, () => (mode = state().mode)),
    after(seconds, () => {
      cancel();
      if (mode === "play" && state().mode === "play") then();
    }),
  ];
}

/** Pays for a song and runs its effect, when it was played freely. */
export function onFreeSong(song: Song, effect: () => void, cost = SONG_COST): void {
  if (!supports("game.songPlayed", song)) return;
  songPlayed.on(
    () => {
      if (playedForSomething(song)) return;
      settle(SETTLE, () => {
        if (spend(cost)) effect();
      });
    },
    { song },
  );
}
