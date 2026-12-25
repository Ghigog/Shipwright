// When a warp song was turned down. The game tells us a warp song was played, not what the player answered.
import { mapLoading, songPlayed, state, update } from "longshot/game";
import type { Subscription } from "longshot";
import player from "longshot/player";
import { supports } from "./log.ts";
import { spend } from "./magic.ts";
import { playedForSomething, type WarpSong } from "./songs.ts";
import { SONG_COST } from "./units.ts";

/** Link walking again (metres a second) is how we know he stayed: he stands still for the question and the warp. */
const WALKING = 0.5;
/** Seconds he must have been walking for, so a nudge as the warp starts isn't taken for staying. */
const SURE = 0.4;
/** Seconds of play after which the song is forgotten. */
const FORGET = 60;

let watching: Subscription[] = [];
const cancel = (): void => {
  for (const s of watching) s.off();
  watching = [];
};

/** Pays for a warp song and runs its effect, when it was played freely and the warp was declined. */
export function onDeclinedWarp(song: WarpSong, effect: () => void, cost = SONG_COST): void {
  if (!supports("game.songPlayed", song)) return;
  songPlayed.on(
    () => {
      cancel();
      if (playedForSomething(song)) return;
      let walked = 0;
      let waited = 0;
      watching = [
        mapLoading.on(cancel),
        update.on(({ dt }) => {
          if (state().mode !== "play") return;
          waited += dt;
          const v = player.state()?.velocity;
          walked = v && Math.hypot(v.x, v.z) > WALKING ? walked + dt : 0;
          if (walked >= SURE) {
            cancel();
            if (spend(cost)) effect();
          } else if (waited > FORGET) cancel();
        }),
      ];
    },
    { song },
  );
}
