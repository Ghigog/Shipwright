// Each sage's identity colour and the shades derived from it (#14). Ported from
// soh/soh/Enhancements/SevenSages/SevenSagesSageCosmetics.cpp (kSagePalette and the helpers above it). Pure: no game calls.
//
// The original's values are floats, so every float step here goes through Math.fround. Without that, a value that lands
// on .5 (Rauru's Zora tunic is 139.5 before rounding) could round the other way.

export type Rgb = { readonly r: number; readonly g: number; readonly b: number };

export type SageId = "rauru" | "saria" | "darunia" | "ruto" | "impa" | "nabooru" | "zelda";

export interface SagePalette {
  /** The identity colour. Hearts, the Kokiri tunic and the buttons all come from it. */
  readonly base: Rgb;
  readonly magic: Rgb;
  /** Zelda's magic cycles through the rainbow in the original; `magic` only seeds the drain colour there. */
  readonly magicRainbow: boolean;
  /** Rauru's near-black hearts need a light border, and his buttons need hand-set tiers. */
  readonly darkHearts: boolean;
  /** The Master Sword blade, or null for the vanilla blade (Impa, Rauru). */
  readonly blade: Rgb | null;
  /** The sword trail, or null for the vanilla trail. */
  readonly trail: Rgb | null;
}

export type Tunic = "kokiri" | "goron" | "zora";
export type SpellKey = "dinsPrimary" | "dinsSecondary" | "faroresPrimary" | "faroresSecondary" | "nayrusPrimary" | "nayrusSecondary";

// Shade amounts, as "how far toward the extreme": 0.45 is 45% of the way to black or white.
const GORON_SHADE = Math.fround(0.45);
const ZORA_SHADE = Math.fround(0.45);
const DOUBLE_DEFENCE_SHADE = Math.fround(0.45);
const MAGIC_DRAIN_SHADE = Math.fround(0.35);
const BUTTON_B_SHADE = Math.fround(0.45);
const BUTTON_A_SHADE = Math.fround(0.3);
const BUTTON_C_SHADE = Math.fround(0.15);
// Least perceptible difference from the base, applied where a shade must not look like its base.
const MIN_SHADE_SEPARATION = 28;
// A magic colour this light has no headroom left, so its drain shades downward instead.
const MAGIC_DRAIN_FLIP_ABOVE = 200;

const SPELL_PRIMARY_SAGE_WEIGHT = Math.fround(0.7);
const SPELL_SECONDARY_SAGE_WEIGHT = Math.fround(0.45);
const VANILLA_SPELL: Readonly<Record<SpellKey, Rgb>> = {
  dinsPrimary: { r: 255, g: 200, b: 0 },
  dinsSecondary: { r: 255, g: 0, b: 0 },
  faroresPrimary: { r: 255, g: 255, b: 0 },
  faroresSecondary: { r: 100, g: 200, b: 0 },
  nayrusPrimary: { r: 170, g: 255, b: 255 },
  nayrusSecondary: { r: 0, g: 100, b: 255 },
};

// Rauru's buttons are hand-set: his base is charcoal, so the derived tiers would be indistinguishable.
const RAURU_BUTTON_B: Rgb = { r: 35, g: 35, b: 35 };
const RAURU_BUTTON_A: Rgb = { r: 55, g: 55, b: 55 };
const RAURU_BUTTON_C: Rgb = { r: 80, g: 80, b: 80 };

const WHITE: Rgb = { r: 255, g: 255, b: 255 };

export const SAGE_PALETTES: Readonly<Record<SageId, SagePalette>> = {
  rauru: {
    base: { r: 45, g: 45, b: 45 },
    magic: { r: 245, g: 245, b: 245 },
    magicRainbow: false,
    darkHearts: true,
    blade: null,
    trail: null,
  },
  saria: {
    base: { r: 110, g: 225, b: 70 },
    magic: { r: 165, g: 105, b: 70 },
    magicRainbow: false,
    darkHearts: false,
    blade: { r: 105, g: 120, b: 60 },
    trail: null,
  },
  darunia: {
    base: { r: 215, g: 75, b: 20 },
    magic: { r: 150, g: 15, b: 15 },
    magicRainbow: false,
    darkHearts: false,
    blade: { r: 230, g: 120, b: 25 },
    trail: { r: 250, g: 215, b: 70 },
  },
  ruto: {
    base: { r: 40, g: 130, b: 220 },
    magic: { r: 40, g: 130, b: 220 },
    magicRainbow: false,
    darkHearts: false,
    blade: { r: 95, g: 110, b: 125 },
    trail: { r: 90, g: 150, b: 225 },
  },
  impa: {
    base: { r: 130, g: 60, b: 170 },
    magic: { r: 35, g: 20, b: 50 },
    magicRainbow: false,
    darkHearts: false,
    blade: null,
    trail: null,
  },
  nabooru: {
    base: { r: 235, g: 190, b: 20 },
    magic: { r: 40, g: 95, b: 35 },
    magicRainbow: false,
    darkHearts: false,
    blade: { r: 200, g: 165, b: 45 },
    trail: { r: 245, g: 225, b: 110 },
  },
  zelda: {
    base: { r: 225, g: 225, b: 225 },
    magic: { r: 225, g: 225, b: 225 },
    magicRainbow: true,
    darkHearts: false,
    blade: { r: 255, g: 250, b: 205 },
    trail: { r: 170, g: 90, b: 225 },
  },
};

export const SAGE_IDS: readonly SageId[] = Object.keys(SAGE_PALETTES) as SageId[];

export function isSageId(id: unknown): id is SageId {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(SAGE_PALETTES, id);
}

const clampChannel = (v: number): number => Math.min(255, Math.max(0, Math.floor(v + 0.5)));
const maxChannel = (c: Rgb): number => Math.max(c.r, c.g, c.b);
const minChannel = (c: Rgb): number => Math.min(c.r, c.g, c.b);

/** Shade toward black by `t`. With `minDelta`, `t` is raised just enough that some channel moves by at least that much. */
export function shadeTowardBlack(c: Rgb, t: number, minDelta = 0): Rgb {
  const room = maxChannel(c);
  let amount = t;
  if (minDelta > 0 && room > 0 && Math.fround(room * amount) < minDelta) {
    amount = Math.min(1, Math.fround(minDelta / room));
  }
  const down = (v: number): number => clampChannel(Math.fround(v - Math.fround(v * amount)));
  return { r: down(c.r), g: down(c.g), b: down(c.b) };
}

/** Shade toward white by `t`. With `minDelta`, `t` is raised just enough that some channel moves by at least that much. */
export function shadeTowardWhite(c: Rgb, t: number, minDelta = 0): Rgb {
  const room = 255 - minChannel(c);
  let amount = t;
  if (minDelta > 0 && room > 0 && Math.fround(room * amount) < minDelta) {
    amount = Math.min(1, Math.fround(minDelta / room));
  }
  const up = (v: number): number => clampChannel(Math.fround(v + Math.fround((255 - v) * amount)));
  return { r: up(c.r), g: up(c.g), b: up(c.b) };
}

/** A sage colour with some of a vanilla effect colour in it, so Din's Fire still reads as fire. `sageWeight` is the sage's share. */
export function tinted(sage: Rgb, vanilla: Rgb, sageWeight: number): Rgb {
  const mix = (a: number, b: number): number =>
    clampChannel(Math.fround(Math.fround(a * sageWeight) + Math.fround(b * Math.fround(1 - sageWeight))));
  return { r: mix(sage.r, vanilla.r), g: mix(sage.g, vanilla.g), b: mix(sage.b, vanilla.b) };
}

/** The draining half of the magic bar. Lightens a dark magic colour; shades a bright one down so it still shows. */
export function magicDrain(magic: Rgb): Rgb {
  if (minChannel(magic) > MAGIC_DRAIN_FLIP_ABOVE) {
    return shadeTowardBlack(magic, MAGIC_DRAIN_SHADE, MIN_SHADE_SEPARATION);
  }
  return shadeTowardWhite(magic, MAGIC_DRAIN_SHADE, MIN_SHADE_SEPARATION);
}

/** The Kokiri tunic is the base; the Goron and Zora tunics are its shades. */
export function tunic(p: SagePalette, which: Tunic): Rgb {
  if (which === "goron") return shadeTowardBlack(p.base, GORON_SHADE, MIN_SHADE_SEPARATION);
  if (which === "zora") return shadeTowardWhite(p.base, ZORA_SHADE, MIN_SHADE_SEPARATION);
  return p.base;
}

export function doubleDefenceHearts(p: SagePalette): Rgb {
  return shadeTowardBlack(p.base, DOUBLE_DEFENCE_SHADE, MIN_SHADE_SEPARATION);
}

/** The three button tiers. A and Start share `a`, the C buttons share `c`, and the D-pad is always white. */
export function hudButtons(p: SagePalette): { b: Rgb; a: Rgb; c: Rgb; dpad: Rgb } {
  if (p.darkHearts) return { b: RAURU_BUTTON_B, a: RAURU_BUTTON_A, c: RAURU_BUTTON_C, dpad: WHITE };
  return {
    b: shadeTowardBlack(p.base, BUTTON_B_SHADE),
    a: shadeTowardBlack(p.base, BUTTON_A_SHADE),
    c: shadeTowardBlack(p.base, BUTTON_C_SHADE),
    dpad: WHITE,
  };
}

export function spell(p: SagePalette, key: SpellKey): Rgb {
  const primary = key.endsWith("Primary");
  return tinted(p.base, VANILLA_SPELL[key], primary ? SPELL_PRIMARY_SAGE_WEIGHT : SPELL_SECONDARY_SAGE_WEIGHT);
}

/** Every colour a sage's own drawings use. A role with no colour for that sage (a vanilla blade) reads null. */
export type ColourRole = "identity" | "tunic" | "goronTunic" | "zoraTunic" | "hearts" | "doubleDefenceHearts" | "magic"
  | "magicDrain" | "buttonA" | "buttonB" | "buttonC" | "blade" | "trail" | SpellKey;

export function roleColour(p: SagePalette, role: ColourRole): Rgb | null {
  switch (role) {
    case "identity":
    case "hearts":
      return p.base;
    case "tunic":
      return tunic(p, "kokiri");
    case "goronTunic":
      return tunic(p, "goron");
    case "zoraTunic":
      return tunic(p, "zora");
    case "doubleDefenceHearts":
      return doubleDefenceHearts(p);
    // Zelda's magic is rainbow in the original, so there is no one colour to give.
    case "magic":
      return p.magicRainbow ? null : p.magic;
    case "magicDrain":
      return magicDrain(p.magic);
    case "buttonA":
      return hudButtons(p).a;
    case "buttonB":
      return hudButtons(p).b;
    case "buttonC":
      return hudButtons(p).c;
    case "blade":
      return p.blade;
    case "trail":
      return p.trail;
    default:
      return spell(p, role);
  }
}

export function hex(c: Rgb): `#${string}` {
  const part = (v: number): string => v.toString(16).padStart(2, "0");
  return `#${part(c.r)}${part(c.g)}${part(c.b)}`;
}
