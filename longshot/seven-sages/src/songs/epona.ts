// Epona's Song: run faster (#29).
import { buff } from "../core/timers.ts";
import { onFreeSong } from "../core/songs.ts";
import player from "longshot/player";

/** How much faster Link runs, times his own speed. */
const RATE = 1.5;
/** Seconds of game time the boost lasts. */
const SECONDS = 60;

// Playing the song again only restarts the time: onStart runs once, so the rate never stacks.
const boost = buff({
  onStart: () => player.setSpeedRate(RATE),
  onEnd: () => player.clearSpeedRate(),
});

export function start(): void {
  onFreeSong("eponasSong", () => boost.start(SECONDS));
}
