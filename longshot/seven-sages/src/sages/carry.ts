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
  posed = actors.poseBone(link, { bone: "Weapon_R", ...pose, mode: "set" });
  if (!posed || said) return;
  said = true;
  log.info("carry: what the sage carries is put between the hands");
}

export function start(): void {
  if (!supports("actors.poseBone", "carry")) return;
  frame.on(step);
}
