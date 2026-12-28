// Mirror Shield stuns (#49): holding the shield up stuns what Link aims at for 4 seconds, then it rests for 4.
//
// What a script can see: the shield button (pad R, assumed to be the shield's, unconfirmed for this build) and what is in the
// shield slot. Not the game's own "raised" state, which is not read anywhere in the API, so a held R with the shield
// set down (a roll, a swing) would also count. The Mirror Shield's own animations are not named by the API either.
import actors from "longshot/actors";
import gfx from "longshot/gfx";
import { after, flags, frame, mapLoading, state, update } from "longshot/game";
import input from "longshot/input";
import items from "longshot/items";
import log from "longshot/log";
import player from "longshot/player";
import { save } from "longshot/storage";
import type { ActorInfo, Subscription, Vec3 } from "longshot";
import { hold } from "../core/freeze.ts";
import { isBoss, isEnemy } from "../core/names.ts";
import { metres } from "../core/units.ts";

const MIRROR = "Weapon_Shield_Mirror";
/** Seconds a stunned enemy stays still. */
const STUN_SECONDS = 4;
/** Seconds after the stun ends before the same enemy can be caught again. */
const REST_SECONDS = 4;
/** Reach of the beam: the original's 400 units (SevenSagesMirrorShield.cpp, BEAM_RANGE). */
const RANGE = metres(400);
/** Half the beam's width, as a cosine: 20 degrees, as the original has it. */
const CONE = Math.cos(Math.PI / 9);
/** Chest height, where the beam starts: the original's 40 units. */
const CHEST = metres(40);
/** Closer than this there is no direction to aim in (the original's one-unit test). */
const TOO_CLOSE = metres(1);
const BEAM = { color: "#ffe066", width: 3 } as const;

/** Enemies that may not be caught: stunned now, or still resting. */
const resting = new Set<string>();
/** Timers still to run, so a load can end them. */
const timers = new Set<Subscription>();
let beam: { setPoints(a: Vec3, b: Vec3): void; release(): void } | null = null;
let mirror = false;
let readAfterLoad = false;

function later(seconds: number, then: () => void): void {
  const t = after(seconds, () => {
    timers.delete(t);
    then();
  });
  timers.add(t);
}

function stun(target: ActorInfo): void {
  hold([target], STUN_SECONDS);
  resting.add(target.key);
  later(STUN_SECONDS + REST_SECONDS, () => resting.delete(target.key));
}

/** Ends every rest, and the beam. A map or a save loading does this (and core/freeze.ts lets the stunned go). */
function reset(): void {
  for (const t of timers) t.off();
  timers.clear();
  resting.clear();
  beam?.release();
  beam = null;
}

function catchable(a: ActorInfo): boolean {
  return isEnemy(a.type) && !isBoss(a.type) && !isBoss(a.file) && a.life !== null && a.life > 0 && a.position !== null && !resting.has(a.key);
}

/** The nearest catchable enemy in the cone ahead of Link. Rotation's yaw: 0 faces +z, 90 faces +x. */
function nearestInCone(at: Vec3, yaw: number): ActorInfo | null {
  const rad = (yaw * Math.PI) / 180;
  const fx = Math.sin(rad);
  const fz = Math.cos(rad);
  let best: ActorInfo | null = null;
  let bestDistance = Infinity;
  for (const a of actors.list({ typePrefix: "Enemy_", near: { position: at, within: RANGE } })) {
    if (!catchable(a) || !a.position) continue;
    const dx = a.position.x - at.x;
    const dz = a.position.z - at.z;
    const d = Math.hypot(dx, dz);
    if (d < TOO_CLOSE || (dx * fx + dz * fz) / d < CONE) continue;
    if (d < bestDistance) {
      best = a;
      bestDistance = d;
    }
  }
  return best;
}

/** What Link aims at: his lock-on when he has one, else the nearest enemy in front of him. */
function aimed(me: ActorInfo, at: Vec3): ActorInfo | null {
  const locked = player.target();
  if (locked) return catchable(locked) ? locked : null;
  return me.rotation ? nearestInCone(at, me.rotation.yaw) : null;
}

function drop(): void {
  beam?.release();
  beam = null;
}

update.on(() => {
  // Cheap first: nothing below runs unless the Mirror Shield is set and the shield button is held.
  if (!mirror || state().mode !== "play" || !input.pad.state().buttons.r) return drop();
  const me = player.actor();
  if (!me?.position || !me.rotation) return drop();
  const eye = { x: me.position.x, y: me.position.y + CHEST, z: me.position.z };
  const target = aimed(me, me.position);
  if (target) stun(target);
  // the beam ends on the target's chest, or runs the full reach ahead when there is none
  const yaw = (me.rotation.yaw * Math.PI) / 180;
  const end = target?.position
    ? { ...target.position, y: target.position.y + CHEST }
    : { x: eye.x + Math.sin(yaw) * RANGE, y: eye.y, z: eye.z + Math.cos(yaw) * RANGE };
  if (beam) beam.setPoints(eye, end);
  else beam = gfx.world.line(eye, end, BEAM);
});

function readMirror(): void {
  try {
    mirror = flags.text("PlayerStatus.EquipShield") === MIRROR;
  } catch (e) {
    mirror = false;
    log.warn(`mirror shield: cannot read the shield slot (${(e as Error).message})`);
  }
}

export function start(): void {
  items.equipmentChanged.on((e) => {
    if (e.slot === "shield") mirror = e.item === MIRROR;
  });
  mapLoading.on(reset);
  save.loaded.on(() => {
    reset();
    readAfterLoad = true;
  });
  frame.on(() => {
    if (state().mode === "title") {
      mirror = false;
      reset();
    } else if (readAfterLoad && state().mode === "play" && player.state()) {
      readAfterLoad = false;
      readMirror();
    }
  });
}
