// When a song counts as played freely, and when a warp was turned down. Every song effect hangs off these two.
import actors from "longshot/actors";
import { frame, songPlayed, state } from "longshot/game";
import type { Song, Subscription } from "longshot";
import player from "longshot/player";
import { supports } from "./log.ts";
import { spend } from "./magic.ts";
import { GOSSIP_STONE, KNOWS_SARIA, TIME_BLOCK } from "./names.ts";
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
  { file: KNOWS_SARIA, within: metres(300), songs: ["sariasSong"] },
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

/** Seconds of play to wait after a song, so a puzzle's scene or a load has begun if there is going to be one. */
const SETTLE = 1;
/**
 * A scene that starts with the song and lasts longer than this many seconds is a puzzle's answer, not the tune playing.
 * Seen in the game: Sun's Song 6.2 s, Epona's Song 8.3 s, Zelda's Lullaby 11.1 s. The other songs are not measured yet.
 */
const LONGEST_TUNE = 14;

let watch: Subscription | null = null;
const cancel = (): void => {
  watch?.off();
  watch = null;
};

/** Runs `then` once Link has been in play for a moment, unless a scene, a load or another song comes first. With `answered`, the song
 *  has a scene of its own, as long as the player reads it, and that is waited out. */
function settle(then: () => void, answered: boolean): void {
  cancel();
  let played = 0;
  let scene = 0;
  // (every frame, not game.after or game.update: those stand still in a scene, and would never see it)
  watch = frame.on(({ dt }) => {
    const { mode } = state();
    if (mode === "movie") {
      scene += dt;
      if (answered) played = 0;
      else if (played > 0 || scene > LONGEST_TUNE) cancel();
    } else if (mode === "loading" || mode === "title") cancel();
    else if (mode === "play") {
      played += dt;
      if (played < SETTLE) return;
      cancel();
      then();
    }
  });
}

/** Pays for a song and runs its effect, when it was played freely. */
export function onFreeSong(song: Song, effect: () => void, { cost = SONG_COST, answered = false } = {}): void {
  if (!supports("game.songPlayed", song)) return;
  songPlayed.on(
    () => {
      if (playedForSomething(song)) return;
      settle(() => {
        if (spend(cost)) effect();
      }, answered);
    },
    { song },
  );
}
