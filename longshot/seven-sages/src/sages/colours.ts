// Each sage's own colours (#14). The mod's own drawings ask sageColour(role) when they draw, so a load of another sage's save
// is picked up with nothing to reset. Tunics, the game's hearts and the HUD need edited textures (docs/identity.md).
import { save } from "longshot/storage";
import { type ColourRole, hex, isSageId, roleColour, SAGE_PALETTES } from "./palette.ts";

// The same key setup.ts keeps the sage under.
const SAGE_KEY = "sage";

/** The colour for this save's sage, as `#rrggbb`. Null when no sage is chosen yet, or the sage has no colour for the role. */
export function sageColour(role: ColourRole): `#${string}` | null {
  const id = save.get(SAGE_KEY);
  if (!isSageId(id)) return null;
  const colour = roleColour(SAGE_PALETTES[id], role);
  return colour ? hex(colour) : null;
}

/** The sage's colour for what must be seen (rings, temporary hearts): their own, or their magic colour when that is too dark (Rauru). */
export function visibleColour(): `#${string}` | null {
  const id = save.get(SAGE_KEY);
  return sageColour(isSageId(id) && SAGE_PALETTES[id].darkHearts ? "magic" : "identity");
}

// Nothing is drawn here yet: callers ask sageColour() when they draw.
export function start(): void {}
