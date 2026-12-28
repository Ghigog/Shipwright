// The sage select screen (#8): the words, the ring and the names of the game's own pictures, with no game in them, so tests can read them. The
// screen itself is select-view.ts, and setup.ts opens it as a new game begins.
import { kitLines } from "./kits.ts";
import { SAGES, type Sage } from "./sages.ts";

export type Colour = `#${string}`;
/** How a sage looks on the screen: the name of the game's own picture of their medallion (one of its shared menu textures, drawn
 *  from the player's own game), and the colour of their name and light. */
export interface Look {
  readonly picture: string;
  readonly colour: Colour;
}
/** Zelda has no medallion: hers is the game's Triforce mark, a white mask that takes her colour. */
export const LOOKS: Readonly<Record<string, Look>> = {
  rauru: { picture: "DataFileImportantIcon_03", colour: "#f2d466" },
  saria: { picture: "DataFileImportantIcon_04", colour: "#86d072" },
  darunia: { picture: "DataFileImportantIcon_05", colour: "#f07a50" },
  ruto: { picture: "DataFileImportantIcon_06", colour: "#74b8f0" },
  impa: { picture: "DataFileImportantIcon_08", colour: "#b890e8" },
  nabooru: { picture: "DataFileImportantIcon_07", colour: "#f0a450" },
  zelda: { picture: "ClearMark_00", colour: "#f4d47a" },
};

/** Where a sage's medallion is, in ring radii from the centre (y down): the first six go round clockwise from the top, as SAGES
 *  lists them, and the seventh, Zelda, is in the middle. */
export function ringSpot(index: number): { x: number; y: number } {
  if (index === SAGES.length - 1) return { x: 0, y: 0 };
  const turn = (index / (SAGES.length - 1)) * 2 * Math.PI;
  return { x: Math.sin(turn), y: -Math.cos(turn) };
}

/** How far the stick is tilted (0 to 1) before it points at anything. */
const TILTED = 0.6;
/** The medallion on the ring that a stick points at (up is positive), or null while it rests. The one in the middle has no direction:
 *  she is reached with the buttons or the mouse. */
export function pointedAt(stick: { readonly x: number; readonly y: number }): number | null {
  if (Math.hypot(stick.x, stick.y) < TILTED) return null;
  const ring = SAGES.length - 1;
  const turn = Math.round((Math.atan2(stick.x, stick.y) / (2 * Math.PI)) * ring);
  return (turn + ring) % ring;
}

/** The side panel's parts for a sage: name, home, age and the kit as the game gives it. */
export function panel(sage: Sage): { name: string; home: string; age: string; kit: string[] } {
  return { name: sage.name, home: sage.home, age: sage.age === "adult" ? "Adult" : "Child", kit: kitLines(sage) };
}

// Nothing starts here: main.ts calls start() on every feature. setup.ts opens the screen on a new save.
export function start(): void {}
