// The whole screen's size for a HUD root of the mod. "100%" there is the size of the root's own contents, not the screen's, so a
// cover of "100%" was a small box in the corner.
import * as ui from "longshot/ui";

/** Virtual px, a little over the edge so that no rounding leaves a line of the game showing. */
export function wholeScreen(): { width: number; height: number } {
  const s = typeof ui.screen === "function" ? ui.screen() : null;
  // (before the first picture: a normal 16:9 one)
  if (!s || !(s.scale > 0)) return { width: 1922, height: 1082 };
  return { width: Math.ceil(s.width / s.scale) + 2, height: Math.ceil(s.height / s.scale) + 2 };
}
