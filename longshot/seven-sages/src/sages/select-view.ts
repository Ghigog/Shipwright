// The sage select screen (#8): drawing only. The ring, the words and the pictures' names are in select.ts. Every
// picture is the game's own, shown by its name, so the mod carries none. It fills the screen as a
// new game begins, and once it has drawn the game is held still behind it. Choosing a medallion asks once more, as the choice is for the whole
// save; Back returns to the ring, and the ring can't be left without a sage.
// Namespace imports, so a build without a piece (the window, the pause) still loads; each use checks for it first.
import * as game from "longshot/game";
import input from "longshot/input";
import * as ui from "longshot/ui";
import { save } from "longshot/storage";
import log from "longshot/log";
import { supports } from "../core/log.ts";
import { wholeScreen } from "../core/screen.ts";
import { LOOKS, panel, pointedAt, ringSpot } from "./select.ts";
import type { Sage } from "./sages.ts";

/** The sage confirmed; "cancelled" when a load came first; "unavailable" when this build can't show the screen. */
export type Answer = Sage | "cancelled" | "unavailable";

/** Virtual px of the 1920 x 1080 screen. */
const RING = 850;
const RADIUS = 292;
const FACE = 260;
const PLATE = 208;
const PANEL = 700;
const PANEL_TALL = 850;
const BRAID = 43;
const DARK = "#1a110a";

const INK = "#f4e8cc";
const FAINT = "#b9a57f";
const GOLD = "#c9a45c";
const BRONZE = "#7d6237";
const PANEL_DARK = "#150d07";

const text = (words: string, style: ui.StyleProps): ui.UiNode => ui.h(ui.Text, { style }, words);

/** One of the game's one-colour ornaments, in this colour. */
const ornament = (name: string, width: number, height: number, tint: ui.Color): ui.UiNode =>
  ui.h(ui.Canvas, {
    style: { size: { width, height } },
    onDraw: (d: ui.Draw) => d.image(`uiTexture:${name}`, { x: 0, y: 0, w: width, h: height, fit: "contain", tint }),
  });

/** The braid down the side of the game's own quest window, repeated to the panel's height. */
const braid = (height: number): ui.UiNode =>
  ui.h(ui.Canvas, {
    style: { position: "absolute", inset: { left: 14, top: 0 }, size: { width: BRAID, height } },
    onDraw: (d: ui.Draw) => {
      const pieces = Math.round(height / 240);
      const h = height / pieces;
      for (let i = 0; i < pieces; i++) {
        d.image("uiTexture:NextActionWinDeco_00", { x: 0, y: i * h, w: BRAID, h, fit: "fill", tint: BRONZE });
      }
    },
  });

/** The sage's own mark, large and faint, in the foot of the panel while there is no question there. */
const watermark = (sage: Sage): ui.UiNode =>
  ui.h(ui.Canvas, {
    style: {
      position: "absolute",
      inset: { left: PANEL - 420, top: PANEL_TALL - 420 },
      size: { width: 400, height: 400 },
      opacity: 0.16,
    },
    onDraw: (d: ui.Draw) => {
      const { picture, colour } = LOOKS[sage.id];
      const zelda = sage.id === "zelda";
      d.image(`mapIcon:${picture}`, { x: 200, y: 200, size: zelda ? 340 : 400, tint: zelda ? colour : undefined });
    },
  });

/** A medallion on the round plate of the ocarina's song list. The chosen one is lit in its colour; the others wait, a little dimmer. */
function draw(d: ui.Draw, sage: Sage, chosen: boolean): void {
  const { picture, colour } = LOOKS[sage.id];
  const mid = FACE / 2;
  const at = (name: string, size: number, tint?: ui.Color) => d.image(`mapIcon:${name}`, { x: mid, y: mid, size, tint });
  if (chosen) at("OcarinaMelodyGlow_00", 244, colour);
  at("OcarinaMelodyBase_00", PLATE, chosen ? "#3a2714" : "#20150b");
  at("OcarinaMelodyDeco_00", PLATE, chosen ? colour : BRONZE);
  at("OcarinaMelodyBgOutline_00", PLATE, chosen ? colour : BRONZE);
  if (sage.id === "zelda") at(picture, chosen ? 156 : 140, chosen ? colour : "#bd9f5c");
  else at(picture, chosen ? 212 : 190, chosen ? undefined : "#d2c9ba");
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
    let watch: { off(): void } | null = null;
    let backing: ui.Mounted | null = null;
    let drawn = false;

    const finish = (answer: Answer): void => {
      if (finished) return;
      finished = true;
      mounted?.unmount();
      mounted = null;
      backing?.unmount();
      pause?.release();
      loads?.off();
      watch?.off();
      resolve(answer);
    };

    const medallion = (index: number): ui.UiNode => {
      const sage = sages[index];
      const spot = ringSpot(index);
      const chosen = index === selected;
      const style: ui.StyleProps = {
        position: "absolute",
        inset: { left: (RING - FACE) / 2 + spot.x * RADIUS, top: (RING - FACE) / 2 + spot.y * RADIUS },
        size: { width: FACE, height: FACE },
        borderRadius: FACE / 2,
      };
      const face = ui.h(ui.Canvas, {
        style: { size: { width: FACE, height: FACE } },
        onDraw: (d: ui.Draw) => {
          draw(d, sage, chosen);
          drawn = true;
        },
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
        style: {
          padding: 12,
          margin: { top: 12 },
          border: 2,
          borderColor: first ? GOLD : BRONZE,
          borderRadius: 4,
          background: first ? "#4a3218" : "#24180d",
          alignItems: "center",
          justifyContent: "center",
        },
        onPress,
      }, text(words, { color: INK, fontSize: 34, font: "game" }));

    const side = (): ui.UiNode => {
      const p = panel(sages[selected]);
      const lines = [
        text(p.name, { color: LOOKS[sages[selected].id].colour, fontSize: 84, font: "game" }),
        text(p.home, { color: INK, fontSize: 38, font: "game" }),
        text(p.age, { color: FAINT, fontSize: 30, font: "game" }),
        ui.h(ui.Box, { style: { margin: { top: 8, bottom: 14 } } }, ornament("LocationDecoLine_01", 312, 72, GOLD)),
        ...p.kit.map((line) => text(line, { color: INK, fontSize: 32, font: "game" })),
      ];
      const ask = asking
        ? [
          text(only ? `This seed was made for ${p.name}.` : `You will be ${p.name} for this whole save.`, { color: FAINT, fontSize: 28, font: "game", margin: { top: 22 } }),
          answer("begin", `Begin as ${p.name}`, true, () => finish(sages[selected])),
          only ? null : answer("back", "Choose again", false, () => show(selected, false)),
        ]
        : [];
      return ui.h(ui.Box, {
        style: {
          position: "relative",
          size: { width: PANEL, height: PANEL_TALL },
          background: PANEL_DARK,
          border: 2,
          borderColor: BRONZE,
          borderRadius: 4,
        },
      },
        braid(PANEL_TALL - 4),
        asking ? null : watermark(sages[selected]),
        ui.h(ui.Box, {
          style: {
            position: "absolute",
            inset: { left: 92, top: 52 },
            size: { width: PANEL - 132, height: PANEL_TALL - 56 },
            flexDirection: "column",
          },
        }, ...lines, ...ask));
    };

    const view = (): ui.UiElement =>
      ui.h(ui.Window, { fullscreen: true, titleBar: false, onClose: closed },
        ui.h(ui.Box, {
          style: {
            size: { width: "100%", height: "100%" },
            background: DARK,
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          },
        },
          text("Choose your sage", { color: INK, fontSize: 56, font: "game" }),
          ornament("OptionSeparateMark_00", 228, 80, GOLD),
          ui.h(ui.Box, { style: { flexDirection: "row", alignItems: "center", gap: { width: 70 } } },
            ui.h(ui.Box, { style: { position: "relative", size: { width: RING, height: RING } } },
              // the thin ring the medallions sit on
              ui.h(ui.Box, {
                style: {
                  position: "absolute",
                  inset: { left: RING / 2 - RADIUS, top: RING / 2 - RADIUS },
                  size: { width: RADIUS * 2, height: RADIUS * 2 },
                  border: 3,
                  borderColor: "#5c4626",
                  borderRadius: RADIUS,
                },
              }),
              ...sages.map((_, index) => medallion(index))),
            side(),
          ),
        ),
      );

    const open = (): void => {
      // the same dark, under the window and shown with it
      backing ??= ui.mount(ui.h(ui.Box, {
        style: { position: "absolute", inset: { left: 0, top: 0 }, size: wholeScreen(), background: DARK },
      }), { surface: "hud", stack: false, hideWithGame: false });
      // (a window is mounted closed unless it says otherwise)
      mounted = ui.mount(view(), { open: true, focus: true });
    };
    const show = (index: number, ask: boolean): void => {
      if (finished || (index === selected && ask === asking)) return;
      selected = index;
      asking = ask;
      mounted?.update(view());
    };
    // Back leaves the question. On the ring it does nothing: a save has to have its sage before anything else. Longshot closes a
    // window on Back whatever the mod says, so it is opened again, and the backing behind it keeps that from showing.
    function closed(): void {
      if (finished) return;
      if (asking && !only) show(selected, false);
      mounted?.open();
    }

    const hold = (): void => {
      try {
        pause = supports("game.pause", "sage select") && typeof game.pause === "function" ? game.pause() : null;
      } catch (e) {
        log.warn(`sage select: the game could not be held still: ${(e as Error).message}`);
      }
    };
    // Longshot builds the screen after mount() has returned, and takes it away without a word to us when it can't. So the
    // game is held only once the screen has drawn, and let go if the screen is lost: never a black screen with no way on.
    // The left stick points at a medallion. The keys' focus follows, as a control that newly asks for it is given it.
    const point = (): void => {
      if (!supports("input.pad.state", "sage select")) return;
      const to = pointedAt(input.pad.state().left);
      if (to !== null) show(to, false);
    };
    const look = (): void => {
      if (mounted && !mounted.isMounted) {
        log.warn("sage select: the screen was lost");
        finish("unavailable");
      } else if (drawn && mounted?.isOpen) {
        drawn = false;
        if (!pause) hold();
      }
      if (!finished && !asking) point();
    };
    loads = save.loaded.on(() => finish("cancelled"));
    try {
      open();
      watch = game.frame.on(look);
    } catch (e) {
      log.warn(`sage select: the screen could not be shown: ${(e as Error).message}`);
      finish("unavailable");
    }
  });
}
