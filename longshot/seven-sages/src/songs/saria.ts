// Saria's Song: any wall can be climbed for 20 seconds (#31). The game's own climb does it: rules.toml answers its wall tests on
// whichever thread asks, and this only publishes the switch. Walls marked slippery, and uneven ones, stay as they are (Dylan,
// 2026-12-27, who saw it work in the game).
import { stopping } from "longshot";
import type { Subscription } from "longshot";
import { after, frame, state } from "longshot/game";
import { publish, sites } from "longshot/hooks";
import log from "longshot/log";
import { save } from "longshot/storage";
import { say } from "../core/log.ts";
import { onFreeSong } from "../core/songs.ts";

const SECONDS = 20;

/** The sites the climb works by. (The others only read, for climb-log.ts.) */
const NEEDED = ["wall", "probe", "cast1", "cast2", "cast3", "collect", "flag", "marks"].map((n) => `climb.${n}`);

let timer: Subscription | null = null;

function stop(why: string, tell = true): void {
  if (!timer) return;
  timer.off();
  timer = null;
  publish({ on: 0 });
  log.info(`Saria's Song: climbing is over (${why})`);
  if (tell) say("climb", "Climbing is back to normal");
}

export function start(): void {
  const missing = sites().filter((s) => NEEDED.includes(s.name) && !s.built);
  if (missing.length > 0) {
    log.warn(`Saria's Song: stays off, as this build of the game lacks ${missing.map((s) => `${s.name} (${s.why})`).join(", ")}`);
    return;
  }
  // (Saria answers it with a talk, which the player reads in their own time)
  onFreeSong("sariasSong", () => {
    timer?.off();
    timer = after(SECONDS, () => stop("time is up"));
    publish({ on: 1 });
    log.info(`Saria's Song: any wall can be climbed for ${SECONDS} seconds`);
    say("climb", `Climb any wall for ${SECONDS} seconds`);
  }, { answered: true });
  save.loaded.on(() => stop("a save was loaded", false));
  stopping.on(() => stop("the mod stops", false));
  frame.on(() => {
    if (timer && state().mode === "title") stop("the title screen", false);
  });
}
