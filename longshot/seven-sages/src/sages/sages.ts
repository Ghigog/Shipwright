// The seven sages as data. The order is the sage setting's order: mod.toml's options list the same names in the same order.
// Ages and the original's homes come from soh's savefile.cpp (sSageDefinitions). Kits are not here yet; a kit can be a
// field of its own on each entry when it comes.
import type { Vec3 } from "longshot";

export type Age = "child" | "adult";

/** What the world opens for a sage. world.ts turns each one into flags. */
export type Opening = "zorasFountain" | "wellDrained" | "daruniaDoors" | "gerudoWestGate";

export interface Sage {
  readonly id: string;
  readonly name: string;
  /** A travel.rs destination name, or null when no confirmed name exists: then nothing sends Link there. */
  readonly home: string | null;
  /** Where inside `home` the sage stands. Null: Link arrives at the destination's own arrival point. Needs reading in game. */
  readonly spot: Vec3 | null;
  /** The age the sage starts at. Link is set to it before he is sent home. */
  readonly age: Age;
  readonly opens: readonly Opening[];
}

export const SAGES: readonly Sage[] = [
  // Lon Lon Ranch tower is not a travel.rs destination (the names there are the Debug tab's), so there is no name to travel to. Unconfirmed.
  { id: "rauru", name: "Rauru", home: null, spot: null, age: "adult", opens: [] },
  // The original spawns on the warp pad at the top of the meadow. The meadow's own arrival is its south side. Spot needs reading in game.
  { id: "saria", name: "Saria", home: "Sacred Forest Meadow", spot: null, age: "child", opens: [] },
  // The original spawns in his chamber. The destination arrives on the mountain trail side. Spot needs reading in game.
  { id: "darunia", name: "Darunia", home: "Goron City", spot: null, age: "child", opens: ["daruniaDoors"] },
  // The original spawns at the mouth of the King Zora tunnel. Spot needs reading in game.
  { id: "ruto", name: "Ruto", home: "Zora's Fountain", spot: null, age: "child", opens: ["zorasFountain"] },
  // The original spawns in the graveyard proper. The destination arrives at its Kakariko side. Spot needs reading in game.
  { id: "impa", name: "Impa", home: "Graveyard", spot: null, age: "adult", opens: ["wellDrained"] },
  // Only the adult has a map here. The arrival is the west gate, from the Haunted Wasteland, which is where the original spawns her.
  { id: "nabooru", name: "Nabooru", home: "Gerudo Fortress", spot: null, age: "adult", opens: ["gerudoWestGate"] },
  // The original spawns in the castle garden, which is a different scene. The destination arrives at the castle entrance. Spot needs reading in game.
  { id: "zelda", name: "Zelda", home: "Hyrule Castle", spot: null, age: "child", opens: [] },
];
