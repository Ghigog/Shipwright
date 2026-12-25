// Ammunition for the warp songs that refill it (#33 Minuet, #34 Bolero). Each kind is filled to its bag's size, and only
// when Link has the bag, and the weapon or item it needs. The game holds an ammo grant that has no room until there is
// room, so a grant is never bigger than the room left.
import { flags } from "longshot/game";
import items from "longshot/items";

/** A kind of ammunition: its item, its bags from the smallest with the most each holds, and what Link must hold to use it. */
export interface Ammo {
  readonly item: string;
  readonly bags: readonly (readonly [bag: string, most: number])[];
  /** Items Link must hold as well, such as the bow for arrows. */
  readonly needs?: readonly string[];
  /** A flag that says Link has got the item, for Bombchus: they are both the item and the ammunition, so a count of 0 is not enough. */
  readonly gotFlag?: string;
}

// Sizes from the game's bags (seen in game, as the probe's notes say). Bombchus use the Bomb Bag's sizes here, unconfirmed:
// the original gives them a flat 50.
const STICK_BAGS = [["Item_StickBag_Small", 10], ["Item_StickBag_Medium", 20], ["Item_StickBag_Large", 30]] as const;
const NUT_BAGS = [["Item_NutBag_Small", 20], ["Item_NutBag_Medium", 30], ["Item_NutBag_Large", 40]] as const;
const BOMB_BAGS = [["Item_BombBag_Small", 20], ["Item_BombBag_Medium", 30], ["Item_BombBag_Large", 40]] as const;
const BULLET_BAGS = [["Item_BulletBag_Small", 30], ["Item_BulletBag_Medium", 40], ["Item_BulletBag_Large", 50]] as const;
const QUIVER_BAGS = [["Item_Quiver_Small", 30], ["Item_Quiver_Medium", 40], ["Item_Quiver_Large", 50]] as const;

export const STICKS: Ammo = { item: "Item_DekuStick", bags: STICK_BAGS };
export const NUTS: Ammo = { item: "Item_DekuNut", bags: NUT_BAGS };
export const BOMBS: Ammo = { item: "Item_Bomb", bags: BOMB_BAGS };
export const BOMBCHUS: Ammo = { item: "Item_Bombchu", bags: BOMB_BAGS, gotFlag: "IsGet.Item_Bombchu" };
export const SEEDS: Ammo = { item: "Item_DekuSeed", bags: BULLET_BAGS, needs: ["Weapon_Range_SlingShot"] };
export const ARROWS: Ammo = { item: "Item_Arrow_Normal", bags: QUIVER_BAGS, needs: ["Weapon_Range_Bow"] };

/** The most Link can hold with his biggest bag, or null when he has none of this ammunition's bags. */
function limitOf(a: Ammo): number | null {
  for (const [bag, most] of [...a.bags].reverse()) if ((items.held(bag) ?? 0) > 0) return most;
  return null;
}

/** Whether Link has what this ammunition needs beyond its bag. */
function hasNeeds(a: Ammo): boolean {
  if (a.gotFlag && !(flags.has(a.gotFlag) && flags.get(a.gotFlag) > 0)) return false;
  return (a.needs ?? []).every((n) => (items.held(n) ?? 0) > 0);
}

/** Fills each kind to its bag's size. A kind Link lacks the bag or the weapon for gets nothing, and so does one the game can't say of. */
export function refillAmmo(kinds: readonly Ammo[]): void {
  for (const a of kinds) {
    const limit = limitOf(a);
    if (limit === null || !hasNeeds(a)) continue;
    const have = items.held(a.item);
    if (have === null || have >= limit) continue;
    void items.grant(a.item, { count: limit - have, show: false });
  }
}
