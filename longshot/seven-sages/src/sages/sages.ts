// The seven sages as data. The order is the sage setting's order: mod.toml's options list the same names in the same order.
// Ages and the original's homes come from soh's savefile.cpp (sSageDefinitions). Kits are not here yet; a kit can be a
// field of its own on each entry when it comes.
import type { Vec3 } from "longshot";

export type Age = "child" | "adult";

/** What the world opens for a sage. world.ts turns each one into flags. */
export type Opening = "zorasFountain" | "wellDrained" | "gerudoCard";

export interface Sage {
  readonly id: string;
  readonly name: string;
  /** A name from world.destinations(). */
  readonly home: string;
  /** Where inside `home` the sage stands, in metres. Null: Link arrives at the destination's own arrival point. Needs reading in game. */
  readonly spot: Vec3 | null;
  /** The age the sage starts at. Link is set to it before he is sent home. */
  readonly age: Age;
  readonly opens: readonly Opening[];
  /** Where a load at the other age sends the sage, by a name from world.destinations(), with Link's age kept. Null: the save's place stays. */
  readonly reload: string | null;
}

export const SAGES: readonly Sage[] = [
  // The ranch is part of the Hyrule Field map and has no arrival of its own. Its tower is near (-157, 151, 266) in the map's
  // files, inside the crawl space, so a standing spot needs reading in game.
  { id: "rauru", name: "Rauru", home: "Hyrule Field", spot: null, age: "adult", opens: [], reload: null },
  // The original spawns on the warp pad at the top of the meadow. The meadow's own arrival is its south side. Spot needs reading in game.
  // No reload place yet: travel.rs gives the meadow's arrival as OutsideOfForestTemple (the temple side, the top), which is
  // the spot the original moved an adult Saria away from. A south position needs reading in game, then `spot` and a reload.
  { id: "saria", name: "Saria", home: "Sacred Forest Meadow", spot: null, age: "child", opens: [], reload: null },
  // The original spawns in his chamber. The destination arrives on the mountain trail side. Spot needs reading in game.
  { id: "darunia", name: "Darunia", home: "Goron City", spot: null, age: "child", opens: [], reload: null },
  // The original spawns at the fountain's end of the King Zora tunnel. No flag moves him yet, so she would be shut in there:
  // she starts on the open side of him instead.
  { id: "ruto", name: "Ruto", home: "Zora's Domain", spot: null, age: "child", opens: ["zorasFountain"], reload: null },
  // The original spawns in the graveyard proper. The destination arrives at its Kakariko side. Spot needs reading in game.
  { id: "impa", name: "Impa", home: "Graveyard", spot: null, age: "adult", opens: ["wellDrained"], reload: null },
  // Only the adult has a map here. The arrival is the west gate, from the Haunted Wasteland, which is where the original spawns her.
  { id: "nabooru", name: "Nabooru", home: "Gerudo Fortress", spot: null, age: "adult", opens: ["gerudoCard"], reload: null },
  // The original spawns in the castle garden, which is a different scene. The destination arrives at the castle entrance. Spot needs reading in game.
  // At the adult age "Hyrule Castle" is travel.rs's GanonCastle, the outside of Ganon's Castle, which soh's savefile.cpp uses
  // for Zelda's off-age reload (ENTR_CASTLE_GROUNDS_SOUTH_EXIT, adult rows). So it is the castle grounds in both ages.
  { id: "zelda", name: "Zelda", home: "Hyrule Castle", spot: null, age: "child", opens: [], reload: "Hyrule Castle" },
];
