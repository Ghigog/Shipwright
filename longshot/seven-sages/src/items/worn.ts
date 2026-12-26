// What Link wears now: his tunic, and the item on D-pad Up (a mask) while it is on. Kept from items.equipmentChanged,
// and read from the flags when a save loads, because a load is not a change.
import { flags, update } from "longshot/game";
import { equipmentChanged } from "longshot/items";
import player from "longshot/player";
import { save } from "longshot/storage";

export interface Worn {
  /** The tunic by its actor name (`Armor_Adult_Goron`); null for the Kokiri Tunic, or none. */
  readonly tunic: string | null;
  /** The item on D-pad Up by its actor name (`Armor_Child_Mask_Goron`), while it is on; null when off. */
  readonly accessory: string | null;
}

// Flag names from flag-names.tsv. A text flag reads "" when it holds nothing.
const TUNIC = "PlayerStatus.EquipArmor";
const UP_ITEM = "PlayerStatus.EquipHeadArmor";
const UP_ON = "PlayerStatus.IsActiveHeadArmor";

const NOTHING: Worn = { tunic: null, accessory: null };
let worn: Worn = NOTHING;
/** Read from the flags on the next frame Link is in play: at the start, and after each load. */
let readPending = true;
let watching = false;

const text = (name: string): string | null => flags.text?.(name) || null;

function readFlags(): Worn {
  return { tunic: text(TUNIC), accessory: flags.get(UP_ON) === 1 ? text(UP_ITEM) : null };
}

/** What Link wears now. Nothing on the title screen. */
export function wearing(): Worn {
  return worn;
}

/** Keeps `wearing()` up to date. Each feature that reads it calls this in its start; the listeners are made once. */
export function watchWorn(): void {
  if (watching) return;
  watching = true;
  equipmentChanged.on((e) => {
    if (e.slot === "tunic") worn = { ...worn, tunic: e.item };
    else if (e.slot === "accessory") worn = { ...worn, accessory: e.item };
  });
  save.loaded.on(() => {
    readPending = true;
  });
  update.on(() => {
    if (!player.state()) {
      worn = NOTHING;
      readPending = true;
    } else if (readPending) {
      readPending = false;
      worn = readFlags();
    }
  });
}
