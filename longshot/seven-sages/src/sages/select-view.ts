// The sage select window (#8): drawing only. The ring and the panel's words are in select.ts. The game is held still
// while the window is up, and the window comes back if it is closed before a sage is confirmed.
// Namespace imports, so a build without a piece (the window, the pause) still loads; each use checks for it first.
import * as game from "longshot/game";
import * as ui from "longshot/ui";
import { save } from "longshot/storage";
import log from "longshot/log";
import { supports } from "../core/log.ts";
import { panelLines, RING } from "./select.ts";
import type { Sage } from "./sages.ts";

/** The sage confirmed; "cancelled" when a load came first; "unavailable" when this build can't show the window. */
export type Answer = Sage | "cancelled" | "unavailable";

const WIDTH = 1100;
const HEIGHT = 680;
const MEDALLION = { width: 220, height: 130, marginAll: 10 } as const;

/** Opens the window over the game and resolves with the player's answer. Starts with Rauru (the first sage) in focus. */
export function askSage(sages: readonly Sage[]): Promise<Answer> {
  if (typeof ui.Window !== "function" || typeof ui.mount !== "function") return Promise.resolve("unavailable");
  return new Promise<Answer>((resolve) => {
    let selected = 0;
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
      return ui.h(ui.Pressable, {
        focusKey: `sage-${sage.id}`,
        label: sage.name,
        help: sage.home,
        selected: selected === index,
        autoFocus: index === selected,
        style: { size: { width: MEDALLION.width, height: MEDALLION.height }, margin: MEDALLION.marginAll },
        onFocus: () => show(index),
        onPress: () => show(index),
      }, ui.h(ui.Text, {}, sage.name));
    };

    const view = (): ui.UiElement => {
      const picked = sages[selected];
      // The ring as three rows of three; Box with a flex direction stands in for the kit's Row, Column and Grid.
      const rows: ui.UiNode[] = [0, 1, 2].map((r) =>
        ui.h(ui.Box, { style: { flexDirection: "row" } },
          ...RING.slice(r * 3, r * 3 + 3).map((index) => (index === null ? ui.h(ui.Box, {}) : medallion(index)))));
      const panel = panelLines(picked).map((line) => ui.h(ui.Text, {}, line));
      return ui.h(ui.Window, { title: "Choose your sage", width: WIDTH, height: HEIGHT, onClose: closed },
        ui.h(ui.Box, { style: { flexDirection: "row", padding: 24 } },
          ui.h(ui.Box, { style: { flexDirection: "column" } }, ...rows),
          ui.h(ui.Box, { style: { flexDirection: "column", padding: 24 } },
            ...panel,
            ui.h(ui.Pressable, {
              focusKey: "confirm",
              label: `Confirm ${picked.name}`,
              onPress: () => finish(picked),
            }, ui.h(ui.Text, {}, `Confirm ${picked.name}`)),
          ),
        ),
      );
    };

    const open = (): void => {
      mounted = ui.mount(view(), { focus: true });
    };
    const show = (index: number): void => {
      selected = index;
      mounted?.update(view());
    };
    // Closing it without a choice brings it back: a save has to have its sage before anything else.
    function closed(): void {
      if (finished) return;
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
      log.warn(`sage select: the window could not be shown: ${(e as Error).message}`);
      finish("unavailable");
    }
  });
}
