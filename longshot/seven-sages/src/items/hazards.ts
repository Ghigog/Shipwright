// What protects Link from fire: Nayru's Love, the Goron Tunic and the Goron Mask (#43, #52, #56). One rule, for fire
// only: the game has no damage type for ice, so the Zora Tunic and Mask have nothing to match (docs/hazards.md).
import { flags, update } from "longshot/game";
import type { Rule } from "longshot";
import player from "longshot/player";
import { damageTaken } from "longshot/rules";
import { save } from "longshot/storage";
import { supports } from "../core/log.ts";
import { watchWorn, wearing } from "./worn.ts";

// Names from flag-names.tsv and the probe's item list. Nayru's Love's timer is a float, seconds left.
const NAYRU_TIME = "PlayerStatus.NayruLoveTime";
const GORON_TUNIC = "Armor_Adult_Goron";
const GORON_MASK = "Armor_Child_Mask_Goron";

let fire: Rule | null = null;
let canRule = false;

/** Holds the fire rule on or off. It is only touched when the answer changes, so checking it every frame is cheap. */
function holdFire(on: boolean): void {
  if (on === (fire !== null)) return;
  if (on) {
    if (!canRule) return;
    fire = damageTaken.add({ scale: 0, where: { target: "Player", damageType: "fire" } });
  } else {
    fire?.remove();
    fire = null;
  }
}

export function start(): void {
  canRule = supports("rules.damageTaken", "the fire protection");
  watchWorn();
  save.loaded.on(() => holdFire(false));
  update.on(() => {
    if (!player.state()) {
      holdFire(false);
      return;
    }
    const worn = wearing();
    const goron = worn.tunic === GORON_TUNIC || worn.accessory === GORON_MASK;
    holdFire(goron || (flags.exists(NAYRU_TIME) && (flags.getFloat(NAYRU_TIME) ?? 0) > 0));
  });
}
