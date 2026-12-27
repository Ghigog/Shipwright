// Link's grown-up gear is made to his size and drawn over whoever he looks like, so a sage in the gauntlets was a pair of gloves
// with a small Saria inside (#65). On a save whose sage is drawn by OoT Character Select these pieces are hidden. They still work,
// and what is held in the hand (hammer, bow, shield) is left alone, as it fits.
import actors from "longshot/actors";
import { flags, frame, state } from "longshot/game";
import log from "longshot/log";
import { save } from "longshot/storage";
import { CHARACTER_FLAG } from "../core/names.ts";
import { isCovered } from "./cover.ts";

/** The actors' files (Pack/Actor). */
const GEAR = [
  "Armor_Adult_Gauntlet_Silver",
  "Armor_Adult_Gauntlet_Gold",
  "Armor_Adult_Goron",
  "Armor_Adult_Zora",
  "Armor_Adult_HeavyBoot",
  "Armor_Adult_HoverBoot",
] as const;

/** Seconds between looks. The game may show a piece again, such as when it is put on. */
const EVERY = 0.25;
/** For this long after a cover goes, and under it, every frame is looked at: Link's gauntlets were seen for a moment after a load. */
const FRESH = 3;

let clock = 0;
let fresh = 0;
const said = new Set<string>();

function hide(): void {
  // (0 is Link himself, whom it all fits)
  if (typeof save.get("sage") !== "string" || !flags.has(CHARACTER_FLAG) || !flags.get(CHARACTER_FLAG)) return;
  for (const file of GEAR) {
    for (const piece of actors.list({ file })) {
      if (piece.visible === false || !actors.setVisible(piece.actor, false) || said.has(file)) continue;
      said.add(file);
      log.info(`gear: ${file} is hidden, as it is made for Link`);
    }
  }
}

export function start(): void {
  frame.on(({ dt }) => {
    clock += dt;
    fresh = isCovered() ? FRESH : fresh - dt;
    if ((clock < EVERY && fresh <= 0) || state().mode !== "play") return;
    clock = 0;
    hide();
  });
}
