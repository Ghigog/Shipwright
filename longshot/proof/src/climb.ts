// Saria's Song or the "climb" key: any wall can be climbed for 20 seconds of play. The walls are answered by
// rules.toml, on whichever thread tests them; this script only publishes the switch, and logs.

import { stopping } from "longshot";
import { after, frame, songPlayed, state } from "longshot/game";
import { captures, publish, sites } from "longshot/hooks";
import { action } from "longshot/input";
import log from "longshot/log";
import { save } from "longshot/storage";
import { notify } from "longshot/ui";

const SECONDS = 20;
/** Each site, and the capture that counts the hits it answered. */
const SITES = [
  ["climb.wall", "wall"],
  ["climb.probe", "probe"],
] as const;

let timer: { off(): void } | null = null;
let hits = [0, 0];
let sinceLog = 0;

function report() {
  const parts = SITES.map(([site, capture], i) => {
    const c = captures(capture);
    const types = [...new Set(c.records.map((r) => r.values[0]))].sort((a, b) => Number(a) - Number(b));
    return `${site} hits=${hits[i]} answered=${c.count} types=[${types.join(",")}]`;
  });
  log.info(`CLIMB second: ${parts.join("; ")}`);
  hits = [0, 0];
  sinceLog = 0;
}

function stop(why: string, tell = true) {
  if (!timer) return;
  timer.off();
  timer = null;
  publish({ on: 0 });
  report();
  log.info(`CLIMB end: ${why}`);
  if (tell) notify("Climbing is back to normal", { key: "climb" });
}

function start(why: string) {
  if (state().mode === "title") {
    log.info(`CLIMB not started: ${why}, on the title screen`);
    return;
  }
  const list = sites();
  log.info(`CLIMB start: ${why}; sites ${JSON.stringify(list)}`);
  if (SITES.some(([name]) => !list.some((s) => s.name === name && s.built))) {
    log.warn("CLIMB not started: a site is not in this build");
    notify("Climb test: rebuild the game for mods first", { key: "climb" });
    return;
  }
  if (timer) timer.off();
  else {
    for (const [, capture] of SITES) captures(capture); // (what was counted before is dropped)
    hits = [0, 0];
    sinceLog = 0;
  }
  timer = after(SECONDS, () => stop("time is up"));
  publish({ on: 1 });
  notify("Climb any wall for 20 seconds", { key: "climb" });
}

songPlayed.on(() => start("Saria's Song"), { song: "sariasSong" });
action("climb").pressed.on(() => start("key"));
save.loaded.on(() => stop("a save was loaded"));
stopping.on(() => stop("the mod stops", false));

frame.on(({ dt }) => {
  if (!timer) return;
  if (state().mode === "title") return stop("the title screen");
  const list = sites();
  SITES.forEach(([name], i) => (hits[i] = (hits[i] ?? 0) + (list.find((s) => s.name === name)?.hits ?? 0)));
  sinceLog += dt;
  if (sinceLog >= 1) report();
});

log.info(
  `CLIMB loaded: sites ${sites()
    .map((s) => `${s.name} built=${s.built} ${s.why}`)
    .join("; ")}`,
);
