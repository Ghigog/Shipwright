// Why a climb ends, for the log: Saria fell at the top of a wall instead of getting onto it (seen in the game, 2026-12-27), 10 s before
// the song was over. Only reads. To be taken out, with its three sites, once the cause is known.
import { frame, state } from "longshot/game";
import { captures, sites } from "longshot/hooks";
import log from "longshot/log";
import player from "longshot/player";

const hits = new Map<string, number>();
let climbing = false;
let since = 0;
/** Seconds since the game last ran a climb, and what it held then. */
let idle = 0;
let tick = "none";

const nums = (name: string): number[][] => captures(name).records.map((r) => r.values.map((v) => Math.round(Number(v) * 100) / 100));

function where(): string {
  const { map, age } = state();
  const at = player.state()?.position;
  return `${map} ${age} at ${at ? [at.x, at.y, at.z].map((n) => n.toFixed(2)).join(",") : "?"}`;
}

/** What each site of the climb was hit since the last time this was asked. */
function counted(): string {
  const line = [...hits].map(([name, n]) => `${name.slice("climb.".length)}=${n}`).join(" ");
  hits.clear();
  return line;
}

export function start(): void {
  if (!sites().some((s) => s.name === "climb.ended" && s.built)) return;
  frame.on(({ dt }) => {
    for (const { name, hits: n } of sites()) if (name.startsWith("climb.")) hits.set(name, (hits.get(name) ?? 0) + n);
    for (const [bits, count, x, z] of nums("enter")) {
      climbing = true;
      since = 0;
      log.info(`climb: starts, ${where()}; detector=0x${(bits ?? 0).toString(16)} hits=${count} direction x=${x} z=${z}`);
      counted();
    }
    const ticks = captures("tick");
    if (ticks.count > 0) {
      idle = 0;
      tick = ticks.last?.values.join(",") ?? tick;
    } else idle += dt;
    const [a, b, c] = [nums("endA"), nums("endB"), nums("endC")];
    a.forEach(([status, why, mode, type], i) => {
      const [bits, bits2, now, wait] = b[i] ?? [];
      climbing = false;
      log.info(
        `climb: let go, ${where()}; status=${status} why=${why} mode=${mode} type=${type} points=${(c[i] ?? []).slice(0, 3).join("/")} ` +
          `+216c=0x${(bits ?? 0).toString(16)} +2170=0x${(bits2 ?? 0).toString(16)} state=${now} +7c=${wait} +88=${c[i]?.[3]}; tick ${tick}; ${counted()}`,
      );
    });
    since += dt;
    if (!climbing || since < 0.5) return;
    since = 0;
    // (a pull-up over the top ends a climb without a let-go)
    climbing = idle < 0.5;
    log.info(`climb: ${climbing ? "" : "over without a let-go, "}${where()}; tick ${tick}; ${counted()}`);
  });
}
