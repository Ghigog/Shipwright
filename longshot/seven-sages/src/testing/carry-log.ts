// Where a carried thing really is, against the hand that should hold it: a bomb floats beside Saria's head, though the model
// files say it should not. While Link carries something, its place and his bones from both hands up to the root are logged as
// the game has them, for the sums to be done afterwards.
import type { ActorInfo, BoneState, Vec3 } from "longshot";
import actors from "longshot/actors";
import { frame, state } from "longshot/game";
import log from "longshot/log";
import player from "longshot/player";
import { testing } from "./keys.ts";

/** Seconds between readings, and for how long into a hold. */
const EVERY = 0.3;
const UNTIL = 3;
/** What is carried is this near to Link, in metres. */
const REACH = 3;
/** The game holds a carried bomb to Weapon_R. The bones a hold moves are read each time; the chain up to the root once. */
const HAND = "Weapon_R";
const MOVED = [HAND, "Weapon_L", ...["L", "R"].flatMap((s) => ["Arm_1_", "Arm_2_", "Wrist_", "Fx_Arm_1_", "Fx_Arm_2_", "Fx_Wrist_"].map((b) => b + s))];

const say = (result: string): void => log.info(`test carry: ${result}`);
const point = (p: Vec3 | null): string => (p ? [p.x, p.y, p.z].map((n) => n.toFixed(3)).join(",") : "?");
const turn = (r: { yaw: number; pitch: number; roll: number } | null): string =>
  r ? [r.yaw, r.pitch, r.roll].map((n) => n.toFixed(1)).join(",") : "?";

/** A bone and every one above it, each in its parent's space: name, place, yaw/pitch/roll. */
function chain(bones: readonly BoneState[], name: string): string {
  const parts: string[] = [];
  let bone = bones.find((b) => b.name === name);
  while (bone && parts.length < 40) {
    parts.push(`${bone.name} ${point(bone.translation)} ${turn(bone.rotation)}`);
    const { parent } = bone;
    bone = bones.find((b) => b.index === parent);
  }
  return parts.join(" < ") || `no ${name}`;
}

let held = 0;
let next = 0;
let rooted = false;

/** What Link lifts or carries. (Looked for each frame: `actors.lifted` stays silent for a bomb taken from the items.) */
function carried(): ActorInfo | null {
  const at = player.state()?.position;
  if (!at || state().mode !== "play") return null;
  return actors.list({ near: { position: at, within: REACH } }).find((a) => a.lift === "lifting" || a.lift === "carried") ?? null;
}

export function start(): void {
  frame.on(({ dt }) => {
    const thing = testing() ? carried() : null;
    const link = player.actor();
    if (!thing || !link) {
      held = next = 0;
      rooted = false;
      return;
    }
    // (from the first frame on, as the first call only asks the game for the skeleton)
    const bones = held <= UNTIL ? actors.pose(link.actor) : null;
    held += dt;
    if (!bones || held < next || next > UNTIL) return;
    next += EVERY;
    say(
      `${state().age} +${held.toFixed(2)} s ${thing.lift} ${thing.file} at ${point(thing.position)} turned ${turn(thing.rotation)}; Link at ${point(link.position)} turned ${turn(link.rotation)}`,
    );
    const moved = MOVED.flatMap((name) => bones.filter((b) => b.name === name));
    say(moved.map((b) => `${b.name} ${point(b.translation)} ${turn(b.rotation)}`).join(" | "));
    if (rooted) return;
    rooted = true;
    say(chain(bones, HAND));
  });
}
