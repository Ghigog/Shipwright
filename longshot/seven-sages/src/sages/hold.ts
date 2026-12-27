// Where Weapon_R, the bone a carried bomb follows, has to be so that the bomb is between the hands, and upright. No game in it, so tests can
// read it. carry.ts uses it.
import type { Vec3 } from "longshot";

export interface Bone {
  readonly name: string;
  readonly index: number;
  readonly parent: number;
  readonly translation: Vec3;
  readonly rotation: { readonly yaw: number; readonly pitch: number; readonly roll: number };
}
type Matrix = readonly (readonly [number, number, number])[];

/** Weapon_R from the middle of the wrists, in Link's own pose for holding a bomb (Pose_Bomb), in metres. */
const FROM_WRISTS = { child: { x: 0, y: 0.014, z: -0.028 }, adult: { x: 0, y: -0.031, z: -0.053 } } as const;
/** More bones above another than any skeleton has. */
const DEEPEST = 64;

/** Longshot's own R = Ry(yaw) Rx(-pitch) Rz(roll), in degrees. */
function matrix({ yaw, pitch, roll }: Bone["rotation"]): Matrix {
  const rad = Math.PI / 180;
  const [sy, cy, sp, cp] = [Math.sin(yaw * rad), Math.cos(yaw * rad), Math.sin(pitch * rad), Math.cos(pitch * rad)];
  const [sr, cr] = [Math.sin(roll * rad), Math.cos(roll * rad)];
  return [
    [cy * cr - sy * sp * sr, -cy * sr - sy * sp * cr, sy * cp],
    [cp * sr, cp * cr, sp],
    [-sy * cr - cy * sp * sr, sy * sr - cy * sp * cr, cy * cp],
  ];
}

/** Its angles back again, as Longshot makes them. */
function angles(m: Matrix): Bone["rotation"] {
  const deg = 180 / Math.PI;
  const pitch = Math.asin(Math.max(-1, Math.min(1, m[1][2]))) * deg;
  if (Math.abs(m[1][2]) > 0.9999) return { yaw: Math.atan2(-m[2][0], m[0][0]) * deg, pitch, roll: 0 };
  return { yaw: Math.atan2(m[0][2], m[2][2]) * deg, pitch, roll: Math.atan2(m[1][0], m[1][1]) * deg };
}

const out = (m: Matrix, v: Vec3, t: Vec3): Vec3 => ({
  x: m[0][0] * v.x + m[0][1] * v.y + m[0][2] * v.z + t.x,
  y: m[1][0] * v.x + m[1][1] * v.y + m[1][2] * v.z + t.y,
  z: m[2][0] * v.x + m[2][1] * v.y + m[2][2] * v.z + t.z,
});
/** The way back: `m` turns only, so its transpose undoes it. */
const back = (m: Matrix, v: Vec3, t: Vec3): Vec3 => {
  const [x, y, z] = [v.x - t.x, v.y - t.y, v.z - t.z];
  return {
    x: m[0][0] * x + m[1][0] * y + m[2][0] * z,
    y: m[0][1] * x + m[1][1] * y + m[2][1] * z,
    z: m[0][2] * x + m[1][2] * y + m[2][2] * z,
  };
};

/** A bone and every one above it, itself first. Null when it isn't there. */
function chain(bones: readonly Bone[], name: string): Bone[] | null {
  const up: Bone[] = [];
  let bone = bones.find((b) => b.name === name);
  while (bone && up.length < DEEPEST) {
    up.push(bone);
    const { parent } = bone;
    bone = bones.find((b) => b.index === parent);
  }
  return up.length > 0 ? up : null;
}

/** A place in a bone's own space, in the model's. */
export function inModel(bones: readonly Bone[], name: string, place: Vec3 = { x: 0, y: 0, z: 0 }): Vec3 | null {
  return chain(bones, name)?.reduce((v, b) => out(matrix(b.rotation), v, b.translation), place) ?? null;
}

/** Weapon_R's place and turn in the right wrist's space that hold a bomb between the hands, upright and facing where Link does, as
 *  Pose_Bomb has it. Null when the model has no such hands. */
export function betweenHands(bones: readonly Bone[], age: "child" | "adult"): Pick<Bone, "translation" | "rotation"> | null {
  const wrists = chain(bones, "Wrist_R");
  const right = inModel(bones, "Wrist_R");
  const left = inModel(bones, "Wrist_L");
  if (!wrists || !right || !left) return null;
  const from = FROM_WRISTS[age];
  const goal = { x: (right.x + left.x) / 2 + from.x, y: (right.y + left.y) / 2 + from.y, z: (right.z + left.z) / 2 + from.z };
  // The model's own axes, seen from the wrist: each column is one of them, turned back through every bone from the root down.
  const none = { x: 0, y: 0, z: 0 };
  const axis = (v: Vec3): Vec3 => wrists.reduceRight((w, b) => back(matrix(b.rotation), w, none), v);
  const [x, y, z] = [axis({ x: 1, y: 0, z: 0 }), axis({ x: 0, y: 1, z: 0 }), axis({ x: 0, y: 0, z: 1 })];
  return {
    translation: wrists.reduceRight((v, b) => back(matrix(b.rotation), v, b.translation), goal),
    rotation: angles([[x.x, y.x, z.x], [x.y, y.y, z.y], [x.z, y.z, z.z]]),
  };
}
