// What makes a play test quick on a fresh save: every item, the other age, and places to stand.
import { after, flags, state } from "longshot/game";
import items from "longshot/items";
import log from "longshot/log";
import player from "longshot/player";
import { notify } from "longshot/ui";
import world from "longshot/world";

const say = (what: string, result: string): void => log.info(`test ${what}: ${result}`);

/** Everything Link can carry, by the names the earlier test mod gave in the game: upgrades smallest first, ammo after its bag. */
const KIT: readonly (readonly [item: string, count?: number])[] = [
  ["Item_Melody_ZeldaLullaby"],
  ["Item_Melody_EponaSong"],
  ["Item_Melody_SariaSong"],
  ["Item_Melody_SunSong"],
  ["Item_Melody_TimeSong"],
  ["Item_Melody_StormSong"],
  ["Item_Melody_ForestMinuet"],
  ["Item_Melody_FireBolero"],
  ["Item_Melody_WaterSerenade"],
  ["Item_Melody_ShadowNocturne"],
  ["Item_Melody_SpiritRequiem"],
  ["Item_Melody_LightPrelude"],
  ["Item_Ocarina_Fairy"],
  ["Item_Ocarina_Time"],
  ["Item_Ocarina_Time"],
  ["Item_FairyBless_MP"],
  ["Item_FairyBless_MPDouble"],
  ["Item_FairyBless_MPDouble"],
  ["Item_DinFire"],
  ["Item_FaroreWind"],
  ["Item_NayruLove"],
  ["Weapon_Sword_Kokiri"],
  ["Weapon_Sword_Master"],
  ["Weapon_Sword_Biggoron"],
  ["Weapon_Shield_Deku"],
  ["Weapon_Shield_Hylian"],
  ["Weapon_Shield_Mirror"],
  ["Armor_Adult_Goron"],
  ["Armor_Adult_Zora"],
  ["Armor_Adult_HeavyBoot"],
  ["Armor_Adult_HoverBoot"],
  ["Item_Gauntlet_Goron"],
  ["Armor_Adult_Gauntlet_Silver"],
  ["Armor_Adult_Gauntlet_Silver"],
  ["Armor_Adult_Gauntlet_Gold"],
  ["Armor_Adult_Gauntlet_Gold"],
  ["Item_Scale_Silver"],
  ["Item_Scale_Gold"],
  ["Item_Scale_Gold"],
  ["Item_Wallet_Medium"],
  ["Item_Wallet_Large"],
  ["Item_Wallet_Large"],
  ["Item_BombBag_Small"],
  ["Item_BombBag_Medium"],
  ["Item_BombBag_Medium"],
  ["Item_BombBag_Large"],
  ["Item_BombBag_Large"],
  ["Item_Quiver_Small"],
  ["Item_Quiver_Medium"],
  ["Item_Quiver_Medium"],
  ["Item_Quiver_Large"],
  ["Item_Quiver_Large"],
  ["Item_BulletBag_Small"],
  ["Item_BulletBag_Medium"],
  ["Item_BulletBag_Medium"],
  ["Item_BulletBag_Large"],
  ["Item_BulletBag_Large"],
  ["Item_StickBag_Small"],
  ["Item_StickBag_Medium"],
  ["Item_StickBag_Medium"],
  ["Item_StickBag_Large"],
  ["Item_StickBag_Large"],
  ["Item_NutBag_Small"],
  ["Item_NutBag_Medium"],
  ["Item_NutBag_Medium"],
  ["Item_NutBag_Large"],
  ["Item_NutBag_Large"],
  ["Weapon_Range_Bow"],
  ["Weapon_Range_SlingShot"],
  ["Item_Arrow_Fire"],
  ["Item_Arrow_Ice"],
  ["Item_Arrow_Light"],
  ["Item_Bomb", 20],
  ["Item_Bombchu", 10],
  ["Item_Arrow_Normal", 30],
  ["Item_DekuSeed", 30],
  ["Item_DekuStick", 10],
  ["Item_DekuNut", 20],
  ["Item_Hookshot"],
  ["Item_Longshot"],
  ["Item_Longshot"],
  ["Item_Hammer"],
  ["Item_Boomerang"],
  ["Item_GlassTruth"],
];

/** Each upgrade above another: an item is not given to Link when he holds one listed after it. */
const TIERS: readonly (readonly string[])[] = [
  ["Item_FairyBless_MP", "Item_FairyBless_MPDouble"],
  ["Item_Ocarina_Fairy", "Item_Ocarina_Time"],
  ["Item_Gauntlet_Goron", "Armor_Adult_Gauntlet_Silver", "Armor_Adult_Gauntlet_Gold"],
  ["Item_Scale_Silver", "Item_Scale_Gold"],
  ["Item_Hookshot", "Item_Longshot"],
  ["Item_Wallet_Medium", "Item_Wallet_Large"],
  ...["BombBag", "Quiver", "BulletBag", "StickBag", "NutBag"].map((bag) =>
    ["Small", "Medium", "Large"].map((size) => `Item_${bag}_${size}`)),
];
const has = (item: string): boolean => {
  const tier = TIERS.find((t) => t.includes(item)) ?? [item];
  return tier.slice(tier.indexOf(item)).some((i) => (items.held(i) ?? 0) > 0);
};

/** First the castle: which side of its broken bridge an adult arrives on decides if Zelda can load there. Then enemies, torches,
 *  boulders and bombable walls. */
const PLACES = ["Hyrule Castle", "Hyrule Field", "Goron City", "Death Mountain Trail", "Graveyard"] as const;

const ready = (): boolean => state().mode === "play" && player.state() !== null;

let giving = false;

/** Gives what Link lacks and fills his hearts and magic. Pressing it again only fills them. */
export async function giveKit(): Promise<void> {
  if (giving || !ready()) return;
  giving = true;
  try {
    const waiting: string[] = [];
    for (const [item, count = 1] of KIT) {
      if (has(item)) continue;
      // (a grant the game can't place yet never settles, so none may hold up the rest)
      const late = new Promise<"late">((done) => after(3, () => done("late")));
      const r = await Promise.race([items.grant(item, { count, show: false }).catch((e: Error) => e.message), late]);
      if (r !== "given" && r !== "known") waiting.push(`${item} (${r})`);
    }
    say("kit", waiting.length === 0 ? "all given" : `not given: ${waiting.join(", ")}`);
    after(1, () => {
      const life = player.state()?.maxLife;
      if (life) player.set({ life });
      const most = flags.has("PlayerStatus.MPMax") ? flags.get("PlayerStatus.MPMax") : 0;
      if (most > 0) flags.set("PlayerStatus.MP", most);
      notify("You have everything, with full hearts and magic.", { key: "test", seconds: 5 });
    });
  } finally {
    giving = false;
  }
}

/** The other age, for the hammer (adult) or the slower start (child). */
export async function switchAge(): Promise<void> {
  if (!ready()) return;
  const r = await player.setAge(state().age === "adult" ? "child" : "adult");
  say("age", JSON.stringify(r));
}

let place = 0;

/** Takes Link to the next place of the list. The game takes one trip in 8 seconds. */
export async function nextPlace(): Promise<void> {
  if (!ready()) return;
  const to = PLACES[place];
  const r = await world.travel(to);
  say("place", `${to} -> ${JSON.stringify(r)}`);
  if (r.done) place = (place + 1) % PLACES.length;
  else notify("Not yet. Wait a few seconds and press it again.", { key: "test", seconds: 5 });
}
