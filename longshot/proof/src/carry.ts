// Where a carried thing really is, against the hand that should hold it: a bomb floats beside Saria's head, though the model
// files say it should not. While Link carries something, its place and his bones from both hands up to the root are logged as
// the game has them, for the sums to be done afterwards.
import type { ActorLiftEvent, BoneState, Vec3 } from "longshot";
import actors from "longshot/actors";
import { after } from "longshot/game";
import player from "longshot/player";
import { proof } from "./checks.ts";

/** Seconds after the lift. (The first reading only asks the game for the skeleton.) */
const LOOKS = [0.2, 1, 2];
/** The game holds a carried bomb to Weapon_R. */
const HANDS = ["Weapon_R", "Weapon_L"];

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

function look(e: ActorLiftEvent, seconds: number): void {
  const thing = actors.info(e.actor);
  const link = player.actor();
  if (!thing || !link || thing.lift !== "carried") return;
  const bones = actors.pose(link.actor);
  if (!bones) return;
  proof("carry", `+${seconds} s ${e.file} at ${point(thing.position)} turned ${turn(thing.rotation)}; Link at ${point(link.position)} turned ${turn(link.rotation)}`);
  for (const hand of HANDS) proof("carry", chain(bones, hand));
}

actors.lifted.on((e) => {
  for (const s of LOOKS) after(s, () => look(e, s));
});
