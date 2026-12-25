// What makes the checks quick to reach on a fresh save: the items they need, the other age, and places to stand.
import { after, flags, state } from "longshot/game";
import items from "longshot/items";
import player from "longshot/player";
import { notify } from "longshot/ui";
import world from "longshot/world";
import { proof } from "./checks.ts";

/** Item names as the earlier test mod gave them in the game. */
const KIT: readonly (readonly [item: string, count?: number])[] = [
  ["Item_FairyBless_MP"],
  ["Item_FairyBless_MPDouble"],
  ["Item_Ocarina_Time"],
  ["Item_Melody_ZeldaLullaby"],
  ["Item_Melody_EponaSong"],
  ["Item_Melody_SunSong"],
  ["Item_Melody_TimeSong"],
  ["Item_Melody_SariaSong"],
  ["Item_Melody_StormSong"],
  ["Item_Melody_ForestMinuet"],
  ["Item_Melody_FireBolero"],
  ["Item_Melody_WaterSerenade"],
  ["Item_Melody_SpiritRequiem"],
  ["Item_Melody_LightPrelude"],
  ["Weapon_Sword_Kokiri"],
  ["Weapon_Sword_Master"],
  ["Weapon_Shield_Hylian"],
  ["Item_Hammer"],
  ["Item_DinFire"],
  // (with no strength, the item button takes no bomb out of the bag)
  ["Item_Gauntlet_Goron"],
  ["Item_BombBag_Small"],
  ["Item_Bomb", 10],
  ["Item_StickBag_Small"],
  ["Item_DekuStick", 5],
  ["Item_Quiver_Small"],
  ["Weapon_Range_Bow"],
];

/** Enemies, then torches, then boulders and bombable walls. */
const PLACES = ["Hyrule Field", "Goron City", "Death Mountain Trail", "Graveyard"] as const;

const ready = (): boolean => state().mode === "play" && player.state() !== null;

let giving = false;

/** Gives what Link lacks and fills his hearts and magic. Pressing it again only fills them. */
export async function giveKit(): Promise<void> {
  if (giving || !ready()) return;
  giving = true;
  try {
    const waiting: string[] = [];
    for (const [item, count = 1] of KIT) {
      if ((items.held(item) ?? 0) > 0) continue;
      // (a grant the game can't place yet never settles, so none may hold up the rest)
      const late = new Promise<"late">((done) => after(3, () => done("late")));
      const r = await Promise.race([items.grant(item, { count, show: false }).catch((e: Error) => e.message), late]);
      if (r !== "given" && r !== "known") waiting.push(`${item} (${r})`);
    }
    proof("kit", waiting.length === 0 ? "all given" : `not given: ${waiting.join(", ")}`);
    after(1, () => {
      const life = player.state()?.maxLife;
      if (life) player.set({ life });
      const most = flags.has("PlayerStatus.MPMax") ? flags.get("PlayerStatus.MPMax") : 0;
      if (most > 0) flags.set("PlayerStatus.MP", most);
      notify("You have the test kit, with full hearts and magic.", { key: "proof", seconds: 5 });
    });
  } finally {
    giving = false;
  }
}

/** The other age, for the hammer (adult) or the slower start (child). */
export async function switchAge(): Promise<void> {
  if (!ready()) return;
  const r = await player.setAge(state().age === "adult" ? "child" : "adult");
  proof("player.setAge", JSON.stringify(r));
}

let place = 0;

/** Takes Link to the next place of the list. The game takes one trip in 8 seconds. */
export async function nextPlace(): Promise<void> {
  if (!ready()) return;
  const to = PLACES[place];
  const r = await world.travel(to);
  proof("place", `${to} -> ${JSON.stringify(r)}`);
  if (r.done) place = (place + 1) % PLACES.length;
  else notify("Not yet. Wait a few seconds and press it again.", { key: "proof", seconds: 5 });
}
