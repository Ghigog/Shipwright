// Says what each changed item or song does, once per save, when Link first gets it (#58).
// The native pickup text can't be changed by a script, so this uses a notice instead.
import { granted } from "longshot/items";
import { save } from "longshot/storage";
import { say } from "../core/log.ts";

interface Line {
  /** The game's name of the item, as `items.granted` gives it. */
  item: string;
  text: string;
}

const LINES: readonly Line[] = [
  { item: "Item_Melody_ZeldaLullaby", text: "Zelda's Lullaby: nearby enemies stop still for 15 seconds." },
  { item: "Item_Melody_EponaSong", text: "Epona's Song: run 1.5 times as fast for 60 seconds. Playing it again restarts that." },
  { item: "Item_Melody_SunSong", text: "Sun's Song: adds temporary hearts that take hits first. They don't refill." },
  { item: "Item_Melody_TimeSong", text: "Song of Time: switch between child and adult anywhere." },
  { item: "Item_Melody_StormSong", text: "Song of Storms: slowly refills your magic meter." },
  { item: "Item_Melody_ForestMinuet", text: "Minuet of Forest: say no to the warp to refill sticks, nuts, seeds and arrows." },
  { item: "Item_Melody_FireBolero", text: "Bolero of Fire: say no to the warp to refill bombs and Bombchus." },
  { item: "Item_Melody_WaterSerenade", text: "Serenade of Water: say no to the warp to heal slowly, a full bar in about 3 minutes." },
  { item: "Item_Melody_SpiritRequiem", text: "Requiem of Spirit: say no to the warp for 20 seconds of free spells and magic arrows." },
  { item: "Item_Melody_LightPrelude", text: "Prelude of Light: say no to the warp to be spared a killing hit for 20 seconds." },
  { item: "Item_Hammer", text: "Megaton Hammer: a ground smash stuns enemies close by and breaks boulders." },
  { item: "Item_Arrow_Fire", text: "Fire Arrows: leave a patch of fire for 3 seconds." },
  { item: "Item_Arrow_Ice", text: "Ice Arrows: leave a freezing field for 2 seconds." },
  { item: "Item_Arrow_Light", text: "Light Arrows: six times as strong, for half a magic meter." },
  { item: "Weapon_Shield_Mirror", text: "Mirror Shield: raise it to stun what it points at for 4 seconds." },
  { item: "Armor_Adult_HoverBoot", text: "Hover Boots: run about a third faster." },
  { item: "Armor_Child_Mask_Spooky", text: "Spooky Mask: small creatures run from you while you wear it." },
  { item: "Armor_Child_Mask_Goron", text: "Goron Mask: protects you from fire attacks while you wear it." },
  { item: "Item_NayruLove", text: "Nayru's Love: also protects you from fire attacks while it lasts." },
  { item: "Item_DinFire", text: "Din's Fire: the blast also breaks the boulders a bomb would break." },
];

const byItem = new Map(LINES.map((l) => [l.item, l]));

export function start(): void {
  granted.on((e) => {
    const line = byItem.get(e.item);
    if (!line || !e.currentSave) return;
    // Once per save: the save's own data holds the mark, so a load of that save doesn't say it again.
    const key = `explained:${line.item}`;
    if (save.has(key)) return;
    save.set(key, true);
    say(key, line.item.startsWith("Item_Melody_") ? `${line.text} Costs half a magic meter.` : line.text, 8);
  });
}
