// Each sage's starting kit (#9) and what they wear from it (#10). Pure data: the names are the game's own (the probe's
// EVERYTHING list, the Longshot API's examples) and the amounts are soh's savefile.cpp. setup.ts grants and wears them.
// Order: magic first (the meter must exist before the spells that need it), then bags, then the rest, then ammo.
import type { EquipmentSlot } from "longshot";
import type { Sage } from "./sages.ts";

export interface KitItem {
  /** The name the panel shows; empty for what it leaves out. */
  readonly label: string;
  /** The game's actor name, as items.grant takes it. */
  readonly item: string;
  /** How many: ammo's amount, or 1. */
  readonly count: number;
}

/** Something from the kit that Link can put on, in a slot the game gives it. */
export interface Wear {
  readonly slot: EquipmentSlot;
  readonly item: string;
}

export interface Kit {
  readonly items: readonly KitItem[];
  readonly wear: readonly Wear[];
}

/** The magic meter (240 is one full meter in this game's units). */
export const MAGIC_ITEM = "Item_FairyBless_MP";
/** The magic meter and double magic: what the kit fills once the meter exists. */
export const isMagic = (item: string): boolean => item.startsWith("Item_FairyBless_");

const MAGIC: KitItem = { label: "Magic meter", item: MAGIC_ITEM, count: 1 };
const GORON_TUNIC = "Armor_Adult_Goron";
const ZORA_TUNIC = "Armor_Adult_Zora";
const IRON_BOOTS = "Armor_Adult_HeavyBoot";
const HOVER_BOOTS = "Armor_Adult_HoverBoot";
const BUNNY_HOOD = "Armor_Child_Mask_Bunny";
const MIRROR_SHIELD = "Weapon_Shield_Mirror";

export const KITS: Readonly<Record<string, Kit>> = {
  // The Stone of Agony is left out: in the remake it only senses Gold Skulltulas, which is no use to a starting kit.
  // Its ammo count is the Bow's quiver (30), as the Bow option gives it; not yet confirmed in game.
  rauru: {
    items: [
      MAGIC,
      { label: "Megaton Hammer", item: "Item_Hammer", count: 1 },
      { label: "Bow", item: "Weapon_Range_Bow", count: 1 },
      // The bow's own quiver and arrows are given too: whether the remake's bow brings them is not known, and extra ones do no harm.
      { label: "Quiver", item: "Item_Quiver_Small", count: 1 },
      { label: "Arrows", item: "Item_Arrow_Normal", count: 30 },
      { label: "Light Arrows", item: "Item_Arrow_Light", count: 30 },
    ],
    wear: [],
  },
  // Sticks and nuts amounts as soh's GiveLinkDekuSticks(10) and GiveLinkDekuNuts(20). The game has no room for either before
  // their bags (seen in the game: the grants waited for good), so the smallest bags come first.
  saria: {
    items: [
      MAGIC,
      { label: "Fairy Ocarina", item: "Item_Ocarina_Fairy", count: 1 },
      { label: "Saria's Song", item: "Item_Melody_SariaSong", count: 1 },
      { label: "", item: "Item_StickBag_Small", count: 1 },
      { label: "", item: "Item_NutBag_Small", count: 1 },
      { label: "Deku Sticks", item: "Item_DekuStick", count: 10 },
      { label: "Deku Nuts", item: "Item_DekuNut", count: 20 },
    ],
    wear: [],
  },
  // The bombchus fill the 20 bag the original gives (its "Bombchu Bag (20)" option).
  darunia: {
    items: [
      { label: "Bomb Bag", item: "Item_BombBag_Small", count: 1 },
      { label: "Bombs", item: "Item_Bomb", count: 20 },
      { label: "Goron's Bracelet", item: "Item_Gauntlet_Goron", count: 1 },
      { label: "Goron Tunic", item: GORON_TUNIC, count: 1 },
      { label: "Bombchus", item: "Item_Bombchu", count: 20 },
    ],
    wear: [{ slot: "tunic", item: GORON_TUNIC }],
  },
  ruto: {
    items: [
      { label: "Golden Scale", item: "Item_Scale_Gold", count: 1 },
      { label: "Iron Boots", item: IRON_BOOTS, count: 1 },
      { label: "Zora Tunic", item: ZORA_TUNIC, count: 1 },
    ],
    wear: [
      { slot: "tunic", item: ZORA_TUNIC },
      { slot: "boots", item: IRON_BOOTS },
    ],
  },
  // The Bunny Hood is a mask, so it goes in the accessory slot. Its item name is not confirmed by the probe.
  impa: {
    items: [
      MAGIC,
      { label: "Bunny Hood", item: BUNNY_HOOD, count: 1 },
      { label: "Hookshot", item: "Item_Hookshot", count: 1 },
      { label: "Lens of Truth", item: "Item_GlassTruth", count: 1 },
    ],
    wear: [{ slot: "accessory", item: BUNNY_HOOD }],
  },
  // The Gerudo Card is not granted here: world.ts already sets it as a world state, and granting it again would double it.
  nabooru: {
    items: [
      { label: "Hover Boots", item: HOVER_BOOTS, count: 1 },
      { label: "Mirror Shield", item: MIRROR_SHIELD, count: 1 },
    ],
    wear: [
      { slot: "boots", item: HOVER_BOOTS },
      { slot: "shield", item: MIRROR_SHIELD },
    ],
  },
  // Double magic is a second grant after the meter, as the original's magic level 2.
  zelda: {
    items: [
      MAGIC,
      { label: "Double magic", item: "Item_FairyBless_MPDouble", count: 1 },
      { label: "Farore's Wind", item: "Item_FaroreWind", count: 1 },
      { label: "Nayru's Love", item: "Item_NayruLove", count: 1 },
      { label: "Din's Fire", item: "Item_DinFire", count: 1 },
      { label: "Ocarina of Time", item: "Item_Ocarina_Time", count: 1 },
      { label: "Zelda's Lullaby", item: "Item_Melody_ZeldaLullaby", count: 1 },
    ],
    wear: [],
  },
};

/**
 * What every sage also starts with in a Seven Sages seed: Zelda is not there to write her letter, and the gate to Death
 * Mountain asks for it. The seed's logic counts on these (longshot/clawshot/preset.toml, `[forced] mod_items`).
 */
export const SEED_ITEMS: readonly KitItem[] = [{ label: "Zelda's Letter", item: "Item_ZeldaLetter", count: 1 }];

export const kitOf = (sage: Sage): Kit => KITS[sage.id];

/** The kit as the panel words it: each item once, with its amount when it is more than one. */
export const kitLines = (sage: Sage): string[] =>
  kitOf(sage).items.filter((i) => i.label !== "").map((i) => (i.count > 1 ? `${i.label} x${i.count}` : i.label));
