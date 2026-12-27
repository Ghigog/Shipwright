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
/** Character Select puts a still bone "Fx_..." above each joint. As a child the one above the wrist is at the elbow, and the joints alone
 *  hold well. As an adult it is 11 cm away, and the left forearm stuck out to the side: very likely the reach takes it for the elbow and
 *  turns it. So these are set back too, as an adult only. */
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
  const arms = (bones ?? []).filter((b) => JOINTS.includes(b.name) || (age === "adult" && STILL.includes(b.name)));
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
