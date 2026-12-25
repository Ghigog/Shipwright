// The checks, one per F8 press, in order. Each logs its results as PROOF lines and says in a notice what to look at.
// A check that cannot run yet (no enemy near, no torch) returns the reason, and the same press can be made again.

import type { ActorDamage, ActorEvent, ActorInfo, Rule } from "longshot";
import actors from "longshot/actors";
import { after, flagsChanged } from "longshot/game";
import log from "longshot/log";
import player from "longshot/player";
import rules from "longshot/rules";
import { notify } from "longshot/ui";
import world from "longshot/world";

const NO_LINK = "Link is not in play yet. Load a save and walk onto a field first.";
const NO_ENEMY = "No enemy within 15 m. Walk up to an ordinary field enemy, then press F8 again.";

/** The bomb's actor file, as the API's own notes name its type. Unconfirmed as a spawn: the log line shows what it made. */
const BOMB = "Weapon_Bomb";
/** Torches by their file names, as the original game names them (CandleStick, Torch). Unconfirmed in Longshot. */
const TORCH = /CandleStick|Torch/;
/** Goron City's torches are the only ones whose flags are named (GoronCity_Candle01_ON), so the flag watch says most there. */
const TORCH_FLAGS = "GoronCity_Candle";

/** One line of results: `PROOF <name>: <result>`. */
export function proof(name: string, result: string): void {
  log.info(`PROOF ${name}: ${result}`);
}

/** A value as the log shows it: JSON, so a raw return reads as it was. */
export function show(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}

/** A call's raw return, or the error it threw, as text. */
function raw(call: () => unknown): string {
  try {
    return show(call());
  } catch (e) {
    return `threw ${(e as Error).name}: ${(e as Error).message}`;
  }
}

/** Link's snapshot, or null when there is no Link (title screen, between maps). */
function link(): ActorInfo | null {
  return player.actor();
}

/** The nearest ordinary enemy (type Enemy_*) within a distance of Link, nearest first. */
function enemyNear(within: number): ActorInfo | undefined {
  const me = link();
  if (!me?.position) return undefined;
  return actors.list({ typePrefix: "Enemy_", near: { position: me.position, within }, nearest: true, limit: 1 })[0];
}

/**
 * The first event `keep` accepts, or null after `seconds` of game time. Its listener is removed once it has an answer.
 */
function nextEvent<T>(
  on: (listener: (e: T) => void) => { off(): void },
  keep: (e: T) => boolean,
  seconds: number,
  done: (e: T | null) => void,
): void {
  let sub: { off(): void } | null = null;
  let ended = false;
  const end = (e: T | null) => {
    if (ended) return;
    ended = true;
    sub?.off();
    done(e);
  };
  sub = on((e) => {
    if (keep(e)) end(e);
  });
  after(seconds, () => end(null));
}

/** Link's point `metres` in front of him, from his yaw (0 faces +z; the convention is unconfirmed). */
function inFront(me: ActorInfo, metres: number): { x: number; y: number; z: number } {
  const p = me.position ?? { x: 0, y: 0, z: 0 };
  const yaw = ((me.rotation?.yaw ?? 0) * Math.PI) / 180;
  return { x: p.x + metres * Math.sin(yaw), y: p.y, z: p.z + metres * Math.cos(yaw) };
}

// ---- the checks ----

/** 1. Freeze: a field enemy stops for 5 seconds. */
async function freeze(): Promise<string | void> {
  const enemy = enemyNear(15);
  if (!enemy) return NO_ENEMY;
  proof("actors.freeze", `${raw(() => actors.freeze(enemy.actor, true))} (${enemy.file})`);
  notify("The enemy ahead should freeze for 5 seconds. Watch it stop, then move again.", { key: "proof", seconds: 8 });
  after(5, () => proof("actors.freeze (thaw)", raw(() => actors.freeze(enemy.actor, false))));
}

/** 2. Damage: a hit of 4 quarter hearts on the enemy, read back from the damaged event. */
async function damage(): Promise<string | void> {
  const me = link();
  if (!me) return NO_LINK;
  const enemy = enemyNear(15);
  if (!enemy) return NO_ENEMY;
  const before = enemy.life;
  const r = raw(() => actors.damage(enemy.actor, 4, me.actor));
  nextEvent<ActorDamage>(
    (fn) => actors.damaged.on(fn),
    (e) => e.key === enemy.key,
    2,
    (e) =>
      proof(
        "actors.damage",
        `${r}; hit ${e ? e.amount : "none seen"}, enemy life ${before} -> ${e ? e.life : "?"}`,
      ),
  );
  notify("The enemy ahead should take 1 heart of damage (4 quarter hearts).", { key: "proof", seconds: 6 });
}

/** 3. rules.damageTaken: for 10 s the hits Link takes are scaled to 0; the next hit on Link is logged. */
async function damageTaken(): Promise<string | void> {
  const me = link();
  if (!me) return NO_LINK;
  const rule = rules.damageTaken.add({ scale: 0 });
  proof("rules.damageTaken.add", show(rule));
  const before = me.life;
  nextEvent<ActorDamage>(
    (fn) => actors.damaged.on(fn),
    (e) => e.type === "Player",
    10,
    (e) => {
      // (also tells us whether a hit cut to nothing is still reported, which the temporary hearts rely on)
      const now = link()?.life;
      const told = e ? `a hit was reported with amount ${e.amount}` : "no hit was reported (none landed, or a hit of 0 isn't told)";
      proof("rules.damageTaken", `${now === before ? "life kept" : "LIFE LOST"}, ${before} -> ${now}; ${told}`);
    },
  );
  after(10, () => proof("rules.damageTaken (rule ends)", raw(() => rules.remove(rule))));
  notify("For 10 seconds Link takes no damage. Let an enemy hit him at least once and watch his life.", {
    key: "proof",
    seconds: 10,
  });
}

/** 4. rules.damageDealt: a hit on the enemy at scale 0 for the one hit, then the rule is removed. */
async function damageDealt(): Promise<string | void> {
  const me = link();
  if (!me) return NO_LINK;
  const enemy = enemyNear(15);
  if (!enemy) return NO_ENEMY;
  const rule = rules.damageDealt.add({ scale: 0 });
  proof("rules.damageDealt.add", show(rule));
  const before = enemy.life;
  // (a rule applies from the next frame)
  let r = "";
  after(0.2, () => (r = raw(() => actors.damage(enemy.actor, 4, me.actor))));
  after(2.5, () => {
    const now = actors.info(enemy.actor)?.life;
    proof("rules.damageDealt", `${r}; ${now === before ? "works, life kept" : "LIFE CHANGED"}, ${before} -> ${now ?? "gone"}`);
    rules.remove(rule);
  });
  notify("The enemy ahead should take no damage from this hit. Its life should not drop.", {
    key: "proof",
    seconds: 6,
  });
}

/** 5. A bomb spawned 1.5 m in front of Link, then lit, to see whether it breaks a bombable wall. */
async function bomb(): Promise<string | void> {
  const me = link();
  if (!me) return NO_LINK;
  const key = await actors.spawn({ type: BOMB, position: inFront(me, 1.5) }).catch((e: Error) => {
    proof("actors.spawn", `threw ${e.name}: ${e.message}`);
    return null;
  });
  proof("actors.spawn", `${BOMB} -> ${show(key)}`);
  if (!key) return;
  const made = actors.list({ key })[0];
  proof("actors.spawn (what appeared)", made ? `type ${made.type}, file ${made.file}, at ${show(made.position)}` : "not in the list");
  if (made) proof("actors.light (bomb)", raw(() => actors.light(made.actor)));
  nextEvent<ActorEvent>(
    (fn) => actors.removed.on(fn),
    (e) => e.key === key,
    6,
    (e) => proof("bomb", e ? "removed within 6 s (it went off)" : "still there after 6 s"),
  );
  notify("A bomb appeared in front of Link and was lit. Watch whether a bombable wall breaks.", {
    key: "proof",
    seconds: 8,
  });
}

/** 6. Torches within 10 m: what they are, try to light each, then log the flags that change while one is lit by hand. */
async function torch(): Promise<string | void> {
  const me = link();
  if (!me?.position) return NO_LINK;
  const near = actors
    .list({ near: { position: me.position, within: 10 }, nearest: true })
    .filter((a) => TORCH.test(a.file));
  if (near.length === 0) return "No torch within 10 m. Walk up to a torch, then press F8 again.";
  const torches = near.slice(0, 8);
  for (const t of torches) {
    let materials = "?";
    try {
      materials = (actors.materials(t.actor) ?? []).map((m) => m.name).join(",") || "none";
    } catch (e) {
      materials = `threw ${(e as Error).message}`;
    }
    proof("torch", `${t.file}: type ${t.type}, behaviour ${show(t.behaviour)}, materials ${materials}`);
  }
  for (const t of torches) proof("actors.light", `${t.file} -> ${raw(() => actors.light(t.actor))}`);

  let changes = 0;
  const sub = flagsChanged.on(
    (e) => {
      for (const c of e.changes) if (changes++ < 30) proof("flags changed", `${c.flag} ${c.previous} -> ${c.value}`);
    },
    { prefix: TORCH_FLAGS },
  );
  after(30, () => {
    sub.off();
    proof("flags watch", `ended after 30 s with ${changes} changes`);
  });
  notify("Now light one torch by hand (a Deku Stick or Din's Fire). Flags that change are logged for 30 s.", {
    key: "proof",
    seconds: 10,
  });
}

/** 7. player.setSpeedRate: half speed for 5 s. */
async function speed(): Promise<string | void> {
  if (!link()) return NO_LINK;
  proof("player.setSpeedRate", raw(() => player.setSpeedRate(0.5)));
  after(5, () => proof("player.clearSpeedRate", raw(() => player.clearSpeedRate())));
  notify("Link should move at half speed for 5 seconds. Walk and watch.", { key: "proof", seconds: 6 });
}

/** 8. rules.prices: for 30 s every shop price is 1 rupee. Needs a shop to show it. */
async function prices(): Promise<string | void> {
  let rule: Rule;
  try {
    rule = rules.prices.add({ price: 1 });
  } catch (e) {
    proof("rules.prices.add", `threw ${(e as Error).name}: ${(e as Error).message}`);
    return;
  }
  proof("rules.prices.add", show(rule));
  after(30, () => proof("rules.prices (rule ends)", raw(() => rules.remove(rule))));
  notify("For 30 seconds every shop price is 1 rupee. Open a shop to see it.", { key: "proof", seconds: 8 });
}

/** 9. navi.say: one of Navi's lines, if this build has her voice. */
async function navi(): Promise<string | void> {
  let mod: typeof import("longshot/navi").default;
  try {
    mod = (await import("longshot/navi")).default;
  } catch (e) {
    proof("navi.say", `longshot/navi did not load here: ${(e as Error).message}`);
    return;
  }
  const lines = mod.lines();
  const line = lines.includes("Attention_00") ? "Attention_00" : lines[0];
  if (!line) return proof("navi.say", "the game has no lines to say");
  proof("navi.say", `${line} -> ${raw(() => mod.say(line))}`);
  notify(`Navi should speak (line ${line}). Listen for her voice.`, { key: "proof", seconds: 6 });
}

/** 10. world.travel to Hyrule Field: the answer is logged raw. Last in the list: it leaves the map. */
async function travel(): Promise<string | void> {
  if (!link()) return NO_LINK;
  const target = "Hyrule Field";
  let answer: string;
  try {
    answer = show(await world.travel(target));
  } catch (e) {
    answer = `threw ${(e as Error).name}: ${(e as Error).message}`;
  }
  proof("world.travel", `${target} -> ${answer}`);
  notify(`Asked to travel to ${target}. Watch Link for 10 seconds: the log has the answer.`, {
    key: "proof",
    seconds: 8,
  });
}

export const CHECKS: readonly { readonly name: string; readonly run: () => Promise<string | void> }[] = [
  { name: "freeze", run: freeze },
  { name: "damage", run: damage },
  { name: "damageTaken", run: damageTaken },
  { name: "damageDealt", run: damageDealt },
  { name: "bomb", run: bomb },
  { name: "torch", run: torch },
  { name: "speed", run: speed },
  { name: "prices", run: prices },
  { name: "navi", run: navi },
  { name: "travel", run: travel },
];

/** Runs check `i`. Resolves true when it ran; false when it is waiting for something (its notice says what). */
export async function runCheck(i: number): Promise<boolean> {
  const check = CHECKS[i];
  let waiting: string | void;
  try {
    waiting = await check.run();
  } catch (e) {
    proof(check.name, `threw ${(e as Error).name}: ${(e as Error).message}`);
    return true;
  }
  if (waiting) {
    notify(waiting, { key: "proof", seconds: 8 });
    return false;
  }
  return true;
}
