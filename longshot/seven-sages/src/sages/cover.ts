// A dark cover over the whole picture while a sage is made and taken home, so the player never sees Link first. It takes no
// input and lies under the sage screen. It counts real time, as the game stands still in menus and loads, and always goes by itself.
import { frame, state } from "longshot/game";
import log from "longshot/log";
import * as ui from "longshot/ui";
import { save } from "longshot/storage";
import { wholeScreen } from "../core/screen.ts";
import { LOOKS } from "./select.ts";
import type { Sage } from "./sages.ts";

/** The longest it stays, in seconds: longer than a slow journey, and never for ever. */
const LONGEST = 60;
/** Virtual px of the 1920 x 1080 screen. */
const MEDALLION = 360;
/** Seconds the dark takes to come and to go. */
const FADE = 0.25;
/** Real seconds of a scene before it is shown: a sage can come home to one, such as Sheik's in the meadow. Shorter ones are arrivals. */
const SCENE = 2;

let mounted: ui.Mounted | null = null;
let left = 0;
let scene = 0;
let scenes = false;

/** The sage's medallion over their name, or nothing but the dark before there is a sage. */
const view = (sage: Sage | null): ui.UiElement =>
  ui.h(ui.Box, {
    style: {
      position: "absolute",
      inset: { left: 0, top: 0 },
      size: wholeScreen(),
      background: "#1a110a",
      enter: { opacity: 0, duration: FADE },
      exit: { opacity: 0, duration: FADE },
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
    },
  },
    sage && ui.h(ui.Canvas, {
      style: { size: { width: MEDALLION, height: MEDALLION } },
      onDraw: (d: ui.Draw) => {
        const { picture, colour } = LOOKS[sage.id];
        // (Zelda has no medallion: her picture is one colour, as on the sage screen)
        const tint = sage.id === "zelda" ? colour : undefined;
        d.image(`mapIcon:${picture}`, { x: MEDALLION / 2, y: MEDALLION / 2, size: MEDALLION * 0.9, tint });
      },
    }),
    sage && ui.h(ui.Text, { style: { color: LOOKS[sage.id].colour, fontSize: 64, font: "game" } }, sage.name));

/** Covers the picture, or changes whose it is and starts its time again. `showScenes`: a scene takes it off. Not on a new save, whose
 *  own opening would show Link before he is the sage. */
export function cover(sage: Sage | null = null, showScenes = false): void {
  left = LONGEST;
  scenes = showScenes;
  scene = 0;
  if (mounted?.isMounted) return mounted.update(view(sage));
  try {
    mounted = ui.mount(view(sage), { surface: "hud", stack: false, hideWithGame: false });
    log.info(`cover: on, in ${state().map} (${state().mode})`);
  } catch (e) {
    log.warn(`cover: could not be shown: ${(e as Error).message}`);
  }
}

export function uncover(): void {
  if (mounted) log.info(`cover: off, in ${state().map} (${state().mode})`);
  mounted?.unmount();
  mounted = null;
}

export const isCovered = (): boolean => mounted !== null;

/** `picking`: the sage screen is up over it, and the player may take as long as they like. */
let picking = false;
export function setPicking(on: boolean): void {
  picking = on;
}

export function start(): void {
  save.loaded.on(() => {
    picking = false;
    uncover();
  });
  frame.on(({ dt }) => {
    if (mounted && state().mode === "title") return uncover();
    if (!mounted || picking) return;
    scene = state().mode === "movie" ? scene + dt : 0;
    if (scenes && scene >= SCENE) return uncover();
    left -= dt;
    if (left > 0) return;
    log.warn("cover: taken off, as the journey took too long");
    uncover();
  });
}
