// A bomb held by Saria was sideways, beside her head (#65). The game holds it to the bone Weapon_R, which on a sage stays in the right
// hand's grip instead of going between the hands. While a sage carries something it is put there, from where the hands are.
import actors from "longshot/actors";
import { flags, frame, state } from "longshot/game";
import log from "longshot/log";
import player from "longshot/player";
import { save } from "longshot/storage";
import { supports } from "../core/log.ts";
import { CHARACTER_FLAG } from "../core/names.ts";
import { betweenHands } from "./hold.ts";

/** Both arms, from the shoulder down. The game's own reach for the bomb still aims at the old grip, and turned the left hand inward
 *  after a second. actors.pose gives the arms as the animation has them, before that reach, so they are set back to that. */
const JOINTS = ["Arm_1_L", "Arm_2_L", "Wrist_L", "Arm_1_R", "Arm_2_R", "Wrist_R"];
/** Character Select puts a still bone "Fx_..." above each joint. With only the joints set back, the
 *  left forearm stuck out to the side in game: very likely the reach takes the bone above the wrist for the elbow and turns that. */
const STILL = JOINTS.map((name) => `Fx_${name}`);
const NO_TURN = { yaw: 0, pitch: 0, roll: 0 };
/** What is held to Weapon_R is this near to Link, in metres. */
const REACH = 3;

let posed = false;
let said = false;

function carrying(): boolean {
  if (state().mode !== "play" || typeof save.get("sage") !== "string") return false;
  if (!flags.has(CHARACTER_FLAG) || !flags.get(CHARACTER_FLAG)) return false;
  const at = player.state()?.position;
  return !!at && actors.list({ near: { position: at, within: REACH } }).some((a) => a.lift === "lifting" || a.lift === "carried");
}

function step(): void {
  const link = player.actor()?.actor;
  if (!link) return void (posed = false);
  const { age } = state();
  const bones = age && carrying() ? actors.pose(link) : null;
  const pose = bones && age ? betweenHands(bones, age) : null;
  if (!pose) {
    if (posed) actors.clearPose(link);
    posed = false;
    return;
  }
  const arms = (bones ?? []).filter((b) => JOINTS.includes(b.name) || STILL.includes(b.name));
  posed = actors.setPose(link, [
    { bone: "Weapon_R", ...pose, mode: "set" },
    ...arms.map(({ name, translation, rotation }) => ({
      bone: name,
      translation,
      rotation: STILL.includes(name) ? NO_TURN : rotation,
      mode: "set" as const,
    })),
  ]);
  if (!posed || said) return;
  said = true;
  log.info("carry: what the sage carries is put between the hands");
}

export function start(): void {
  if (!supports("actors.setPose", "carry")) return;
  frame.on(step);
}
