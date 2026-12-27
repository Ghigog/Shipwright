// Link's one speed rate. A mod holds a single rate, so every feature that changes his speed names its factor here, and they multiply.
import { frame, mapLoaded, mapLoading, state } from "longshot/game";
import player from "longshot/player";
import { save } from "longshot/storage";
import { supports } from "./log.ts";

/**
 * Iron Boots: meant to bring their run back to normal. 1 changes nothing, on purpose: how much the remake's boots slow Link is not
 * known, and a guess that is too high would throw him about. Set it to his normal run over his Iron Boots run, once measured in game.
 */
export const IRON_BOOTS = 1;
/** Hover Boots: 1.35 times his run, as the original has it (SevenSagesBoots.cpp, HOVER_BOOTS_RUN_FACTOR). */
export const HOVER_BOOTS = 1.35;

/** The game's own range for `setSpeedRate`. */
const LOWEST = 0.25;
const HIGHEST = 4;

export type SpeedFactor = "epona" | "hoverBoots" | "ironBoots";

/**
 * Seconds of play in a new map before the rate is held again. The game walks Link in by itself there, and a rate held through that
 * sent him racing on for as long as the player kept running (Epona's Song into Hyrule Field).
 */
const ARRIVING = 2;
/** The seconds still to wait; endless while a map loads. */
let arriving = 0;

const factors = new Map<SpeedFactor, number>();

/** The game takes a rate only in play. One it refused is asked again there. */
let refused = false;

/** Holds the product of every factor, clamped to the game's range; with none left, the rate is cleared. */
function apply(): void {
  if (!supports("player.setSpeedRate", "the speed factors")) return;
  if (factors.size === 0 || arriving > 0) {
    refused = !player.clearSpeedRate();
    return;
  }
  let rate = 1;
  for (const f of factors.values()) rate *= f;
  refused = !player.setSpeedRate(Math.min(HIGHEST, Math.max(LOWEST, rate)));
}

/** Sets one feature's factor, or with null takes it away, and holds the product of what is left. */
export function setSpeedFactor(name: SpeedFactor, factor: number | null): void {
  if (factor === null) factors.delete(name);
  else factors.set(name, factor);
  apply();
}

/** Takes every factor away. A save loading or the title screen ends them all: the rate otherwise holds across maps and loads. */
export function clearSpeedFactors(): void {
  if (factors.size === 0) return;
  factors.clear();
  apply();
}

save.loaded.on(clearSpeedFactors);
// (every frame, but the check is one read: the title screen has no Link to hold a rate for)
mapLoading.on(() => {
  if (factors.size === 0) return;
  arriving = Infinity;
  apply();
});
mapLoaded.on(() => {
  if (arriving > 0) arriving = ARRIVING;
});
frame.on(({ dt }) => {
  const { mode } = state();
  if (arriving > 0 && mode === "play" && (arriving -= dt) <= 0) apply();
  if (mode === "title") clearSpeedFactors();
  else if (refused && mode === "play") apply();
});
