// Seven Sages proof: a test mod that checks in the game the Longshot features the Seven Sages port depends on.
// F8 runs the next check and its notice says what to look at; F9 repeats the last one. Every result is a log line
// "PROOF <name>: <result>" (diagnostics/logs/longshot_log.txt). Passive logs run all along: new Link animations, the
// songs played with Link's movement after each, new actors near Link, and the thrown actors.

import { has } from "longshot";
import type { Feature } from "longshot";
import actors from "longshot/actors";
import { after, frame, mapLoaded, songPlayed, state } from "longshot/game";
import log from "longshot/log";
import player from "longshot/player";
import { CHECKS, proof, runCheck } from "./checks.ts";
import { giveKit, nextPlace, switchAge } from "./kit.ts";

/** The features this file and the checks use; the log says which this build lacks. */
const FEATURES: readonly Feature[] = [
  "actors.freeze",
  "actors.damage",
  "actors.damaged",
  "actors.thrown",
  "actors.spawn",
  "actors.light",
  "actors.materials",
  "actors.animated",
  "actors.removed",
  "rules.damageTaken.add",
  "rules.damageDealt.add",
  "rules.prices.add",
  "game.flagsChanged",
  "game.songPlayed",
  "player.setSpeedRate",
  "player.clearSpeedRate",
  "navi.say",
  "world.travel",
  "input.action",
];

function safeHas(f: Feature): boolean {
  try {
    return has(f);
  } catch {
    return false;
  }
}

/** Where an actor is, for the log: metres, one decimal place. */
function at(p: { x: number; y: number; z: number } | null | undefined): string {
  return p ? `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}` : "?";
}

// ---- passive logs ----

/** Each Link animation name is logged once per session: the names of the hammer, Din's Fire and the rest. */
const seenAnimations = new Set<string>();
if (safeHas("actors.animated")) {
  actors.animated.on((e) => {
    if (e.type !== "Player" || seenAnimations.has(e.name)) return;
    seenAnimations.add(e.name);
    proof("passive animation", `${e.name} (slot ${e.slot}, ${e.result})`);
  });
}

if (safeHas("actors.thrown")) {
  actors.thrown.on((e) => proof("actors.thrown", `${e.file || e.type} was thrown`));
}

/**
 * Each song, with Link's movement for the 10 s after it: how a declined warp looks (Link does not travel, and
 * the samples show whether he moved at all).
 */
if (safeHas("game.songPlayed")) {
  songPlayed.on((e) => {
    proof("passive song", `${e.song} (${e.source}) on ${state().map}`);
    // The modes the game goes through after a song: whether the tune, a puzzle's scene or the warp question counts as play.
    let mode = "";
    let seconds = 0;
    const modes = frame.on(({ dt }) => {
      seconds += dt;
      if (state().mode !== mode) proof("passive mode", `+${seconds.toFixed(1)} s: ${(mode = state().mode)}`);
      if (seconds > 15) modes.off();
    });
    for (let s = 1; s <= 10; s++) {
      after(s, () => {
        const me = player.actor();
        proof("passive movement", `+${s} s: at ${at(me?.position)}, speed ${me?.speed ?? "?"}, onGround ${me?.onGround ?? "?"}`);
      });
    }
  });
}

if (safeHas("game.mapLoaded")) {
  mapLoaded.on((e) => proof("passive map", `${e.map} (from ${e.from ?? "none"})`));
}

/** Each actor file near Link is logged once per session: the frogs, the scarecrow, the Door of Time, bombable rocks. */
const seenActors = new Set<string>();
function scanNear(): void {
  const me = player.actor();
  if (me?.position) {
    for (const a of actors.list({ near: { position: me.position, within: 15 } })) {
      if (!a.file || a.file === "Player" || seenActors.has(a.file)) continue;
      seenActors.add(a.file);
      const p = a.position;
      const d = p ? Math.hypot(p.x - me.position.x, p.y - me.position.y, p.z - me.position.z) : NaN;
      proof("passive actor", `${a.file} (type ${a.type}) about ${d.toFixed(1)} m away`);
    }
  }
  after(2, scanNear);
}
after(2, scanNear);

// ---- the checks, on keys ----

let next = 0;
let last = -1;
let busy = false;

async function press(): Promise<void> {
  if (busy) return;
  busy = true;
  try {
    if (next >= CHECKS.length) {
      next = 0;
      proof("checks", "all have run; the next F8 starts again at the first");
      return;
    }
    const i = next;
    if (await runCheck(i)) {
      last = i;
      next = i + 1;
    }
  } finally {
    busy = false;
  }
}

async function repeat(): Promise<void> {
  if (busy) return;
  if (last < 0) {
    proof("repeat", "nothing has run yet: press F8 first");
    return;
  }
  busy = true;
  try {
    await runCheck(last);
  } finally {
    busy = false;
  }
}

async function bindKeys(): Promise<void> {
  if (!safeHas("input.action")) {
    proof("keys", "this build has no input.action: the checks can't be started by key");
    return;
  }
  const input = await import("longshot/input");
  input.action("check").pressed.on(() => void press());
  input.action("repeat").pressed.on(() => void repeat());
  const tell = (what: string) => (e: Error) => proof(what, `failed: ${e.message}`);
  input.action("kit").pressed.on(() => void giveKit().catch(tell("kit")));
  input.action("place").pressed.on(() => void nextPlace().catch(tell("place")));
  input.action("age").pressed.on(() => void switchAge().catch(tell("player.setAge")));
}

// ---- start ----

const missing = FEATURES.filter((f) => !safeHas(f));
log.info(`PROOF started: ${CHECKS.length} checks; features missing: ${missing.join(", ") || "none"}`);
void bindKeys().catch((e: Error) => log.warn(`PROOF keys: ${e.name}: ${e.message}`));
