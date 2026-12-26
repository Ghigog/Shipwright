// The sage select screen (#8): drawing only. The ring, the emblems and the words are in select.ts. It fills the screen as a
// new game begins and the game is held still behind it. Choosing a medallion asks once more, as the choice is for the whole
// save; Back returns to the ring, and the ring can't be left without a sage.
// Namespace imports, so a build without a piece (the window, the pause) still loads; each use checks for it first.
import * as game from "longshot/game";
import * as ui from "longshot/ui";
import { save } from "longshot/storage";
import log from "longshot/log";
import { supports } from "../core/log.ts";
import { COLOURS, dimmed, EMBLEMS, panel, ringSpot } from "./select.ts";
import type { Sage } from "./sages.ts";

/** The sage confirmed; "cancelled" when a load came first; "unavailable" when this build can't show the screen. */
export type Answer = Sage | "cancelled" | "unavailable";

/** Virtual px of the 1920 x 1080 screen. */
const RING = 860;
const RADIUS = 300;
const MEDALLION = 200;
const PANEL = 620;

const text = (words: string, style: ui.StyleProps): ui.UiNode => ui.h(ui.Text, { style }, words);

/** A medallion: its rim, its face and its emblem. */
function draw(d: ui.Draw, sage: Sage, chosen: boolean): void {
  const colour = chosen ? COLOURS[sage.id] : dimmed(COLOURS[sage.id]);
  const mid = MEDALLION / 2;
  const r = chosen ? mid - 6 : mid - 18;
  if (sage.id !== "zelda") {
    d.circle({ x: mid, y: mid, r, fill: colour });
    d.circle({ x: mid, y: mid, r: r * 0.88, fill: "#14141e", stroke: null });
    d.circle({ x: mid, y: mid, r: r * 0.8, fill: dimmed(colour) });
  }
  const size = r * (sage.id === "zelda" ? 0.95 : 0.66);
  for (const shape of EMBLEMS[sage.id]) {
    d.path({ points: shape.map(([x, y]) => [mid + x * size, mid + y * size] as const), closed: true, fill: colour });
  }
}

/** Opens the screen over the game and resolves with the player's answer. Starts with Rauru (the first sage) in focus.
 *  With `only`, that sage is shown and is the one that can be begun with. */
export function askSage(sages: readonly Sage[], only: Sage | null = null): Promise<Answer> {
  if (typeof ui.Window !== "function" || typeof ui.mount !== "function") return Promise.resolve("unavailable");
  return new Promise<Answer>((resolve) => {
    let selected = only ? sages.indexOf(only) : 0;
    let asking = only !== null;
    let finished = false;
    let mounted: ui.Mounted | null = null;
    let pause: { release(): void } | null = null;
    let loads: { off(): void } | null = null;

    const finish = (answer: Answer): void => {
      if (finished) return;
      finished = true;
      mounted?.unmount();
      mounted = null;
      pause?.release();
      loads?.off();
      resolve(answer);
    };

    const medallion = (index: number): ui.UiNode => {
      const sage = sages[index];
      const spot = ringSpot(index);
      const chosen = index === selected;
      const style: ui.StyleProps = {
        position: "absolute",
        inset: { left: (RING - MEDALLION) / 2 + spot.x * RADIUS, top: (RING - MEDALLION) / 2 + spot.y * RADIUS },
        size: { width: MEDALLION, height: MEDALLION },
        borderRadius: MEDALLION / 2,
      };
      const face = ui.h(ui.Canvas, {
        style: { size: { width: MEDALLION, height: MEDALLION } },
        onDraw: (d: ui.Draw) => draw(d, sage, chosen),
      });
      // While it asks, the ring is only a picture: the focus is on the two answers.
      if (asking) return ui.h(ui.Box, { key: `picture-${sage.id}`, style }, face);
      return ui.h(ui.Pressable, {
        key: sage.id,
        focusKey: `sage-${sage.id}`,
        label: sage.name,
        help: sage.home,
        selected: chosen,
        autoFocus: chosen,
        style,
        onFocus: () => show(index, false),
        onPress: () => show(index, true),
      }, face);
    };

    const answer = (focusKey: string, words: string, first: boolean, onPress: () => void): ui.UiNode =>
      ui.h(ui.Pressable, {
        key: focusKey,
        focusKey,
        label: words,
        autoFocus: first,
        style: { padding: 18, margin: { top: 14 }, border: 2, borderColor: COLOURS[sages[selected].id], borderRadius: 12 },
        onPress,
      }, text(words, { color: "#ffffff", fontSize: 32, font: "game" }));

    const side = (): ui.UiNode => {
      const p = panel(sages[selected]);
      const lines = [
        text(p.name, { color: COLOURS[sages[selected].id], fontSize: 84, font: "game" }),
        text(p.home, { color: "#ffffff", fontSize: 36 }),
        text(p.age, { color: "#b4b4c8", fontSize: 30 }),
        ui.h(ui.Box, { style: { size: { width: PANEL, height: 2 }, background: "#ffffff30", margin: { top: 24, bottom: 24 } } }),
        ...p.kit.map((line) => text(line, { color: "#ffffff", fontSize: 30 })),
      ];
      const ask = asking
        ? [
          text(only ? `This seed was made for ${p.name}.` : `You will be ${p.name} for this whole save.`, { color: "#b4b4c8", fontSize: 28, margin: { top: 36 } }),
          answer("begin", `Begin as ${p.name}`, true, () => finish(sages[selected])),
          only ? null : answer("back", "Choose again", false, () => show(selected, false)),
        ]
        : [];
      return ui.h(ui.Box, { style: { flexDirection: "column", size: { width: PANEL } } }, ...lines, ...ask);
    };

    const view = (): ui.UiElement =>
      ui.h(ui.Window, { fullscreen: true, titleBar: false, onClose: closed },
        ui.h(ui.Box, {
          style: {
            size: { width: "100%", height: "100%" },
            background: "#0a0a14",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          },
        },
          text("Choose your sage", { color: "#ffffff", fontSize: 52, font: "game" }),
          ui.h(ui.Box, { style: { flexDirection: "row", alignItems: "center", gap: { width: 80 } } },
            ui.h(ui.Box, { style: { position: "relative", size: { width: RING, height: RING } } },
              ...sages.map((_, index) => medallion(index))),
            side(),
          ),
        ),
      );

    const open = (): void => {
      mounted = ui.mount(view(), { focus: true });
    };
    const show = (index: number, ask: boolean): void => {
      if (finished || (index === selected && ask === asking)) return;
      selected = index;
      asking = ask;
      mounted?.update(view());
    };
    // Back leaves the question. On the ring it brings the screen back: a save has to have its sage before anything else.
    function closed(): void {
      if (finished) return;
      asking = only !== null;
      mounted?.unmount();
      open();
    }

    try {
      pause = supports("game.pause", "sage select") && typeof game.pause === "function" ? game.pause() : null;
    } catch (e) {
      log.warn(`sage select: the game could not be held still: ${(e as Error).message}`);
    }
    loads = save.loaded.on(() => finish("cancelled"));
    try {
      open();
    } catch (e) {
      log.warn(`sage select: the screen could not be shown: ${(e as Error).message}`);
      finish("unavailable");
    }
  });
}
