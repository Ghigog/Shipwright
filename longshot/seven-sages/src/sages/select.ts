// The sage select screen (#8): the words, the ring and the emblems, with no game in them, so tests can read them. The
// screen itself is select-view.ts, and setup.ts opens it as a new game begins.
import { kitLines } from "./kits.ts";
import { SAGES, type Sage } from "./sages.ts";

export type Colour = `#${string}`;
/** Each sage's medallion colour, as the original's select screen tints them (SevenSagesSelectMenu.cpp, sSageRing). Zelda's is
 *  the gold of her crest. */
export const COLOURS: Record<string, Colour> = {
  rauru: "#c8c800",
  saria: "#00ff00",
  darunia: "#ff3c00",
  ruto: "#0064ff",
  impa: "#c832ff",
  nabooru: "#ff8200",
  zelda: "#f0c850",
};

/** Where a sage's medallion is, in ring radii from the centre (y down): the first six go round clockwise from the top, as SAGES
 *  lists them, and the seventh, Zelda, is in the middle. */
export function ringSpot(index: number): { x: number; y: number } {
  if (index === SAGES.length - 1) return { x: 0, y: 0 };
  const turn = (index / (SAGES.length - 1)) * 2 * Math.PI;
  return { x: Math.sin(turn), y: -Math.cos(turn) };
}

/** A colour at two fifths, as the original dims the medallions not chosen. */
export function dimmed(colour: Colour): Colour {
  const part = (at: number) => Math.floor((parseInt(colour.slice(at, at + 2), 16) * 2) / 5).toString(16).padStart(2, "0");
  return `#${part(1)}${part(3)}${part(5)}`;
}

/** The side panel's parts for a sage: name, home, age and the kit as the game gives it. */
export function panel(sage: Sage): { name: string; home: string; age: string; kit: string[] } {
  return { name: sage.name, home: sage.home, age: sage.age === "adult" ? "Adult" : "Child", kit: kitLines(sage) };
}

/** A closed shape, its points in a square from -1 to 1 (y down). */
export type Shape = readonly (readonly [number, number])[];

const around = (n: number, at: (turn: number, i: number) => readonly [number, number]): Shape =>
  Array.from({ length: n }, (_, i) => at((i / n) * 2 * Math.PI, i));
const disc = (x: number, y: number, r: number): Shape => around(28, (t) => [x + r * Math.sin(t), y - r * Math.cos(t)]);
/** A drop, its point up: a flame or a leaf too, by its size. */
const drop = (x: number, y: number, w: number, h: number): Shape =>
  around(36, (t) => [x + w * Math.sin(t) * Math.sin(t / 2) ** 1.5, y - h * Math.cos(t)]);
const turned = (shape: Shape, turn: number): Shape =>
  shape.map(([x, y]) => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)] as const);
const third = (2 * Math.PI) / 3;

/** Each medallion's emblem, drawn here: the mod carries no picture of the game's. */
export const EMBLEMS: Record<string, readonly Shape[]> = {
  // light: a sun
  rauru: [around(24, (t, i) => [Math.sin(t) * (i % 2 ? 0.42 : 0.8), -Math.cos(t) * (i % 2 ? 0.42 : 0.8)])],
  // forest: three leaves
  saria: [0, 1, 2].map((i) => turned(drop(0, -0.42, 0.34, 0.4), i * third)),
  // fire: a tall flame between two small ones
  darunia: [drop(0, -0.02, 0.36, 0.72), drop(-0.5, 0.3, 0.2, 0.38), drop(0.5, 0.3, 0.2, 0.38)],
  // water: three drops
  ruto: [drop(0, -0.36, 0.28, 0.4), drop(-0.4, 0.34, 0.28, 0.4), drop(0.4, 0.34, 0.28, 0.4)],
  // shadow: an eye with its tear
  impa: [
    around(36, (t) => [0.78 * Math.sin(t), -0.12 - 0.4 * Math.cos(t) * Math.abs(Math.cos(t)) ** 0.4]),
    [[-0.12, 0.34], [0.12, 0.34], [0, 0.8]],
  ],
  // spirit: two halves about a turn
  nabooru: [disc(0, -0.4, 0.32), disc(0, 0.4, 0.32), disc(-0.55, 0, 0.16), disc(0.55, 0, 0.16)],
  // the Triforce
  zelda: [
    [[0, -0.8], [0.44, -0.04], [-0.44, -0.04]],
    [[-0.46, 0], [-0.02, 0.76], [-0.9, 0.76]],
    [[0.46, 0], [0.9, 0.76], [0.02, 0.76]],
  ],
};

// Nothing starts here: main.ts calls start() on every feature. setup.ts opens the screen on a new save.
export function start(): void {}
