// Epona's Song: run faster (#29).
import { setSpeedFactor } from "../core/speed.ts";
import { buff } from "../core/timers.ts";
import { onFreeSong } from "../core/songs.ts";

/** How much faster Link runs, times his own speed. */
const RATE = 1.5;
/** Seconds of game time the boost lasts. */
const SECONDS = 60;

// Playing the song again only restarts the time: onStart runs once, so the rate never stacks.
const boost = buff({
  onStart: () => setSpeedFactor("epona", RATE),
  onEnd: () => setSpeedFactor("epona", null),
});

export function start(): void {
  onFreeSong("eponasSong", () => boost.start(SECONDS));
}
