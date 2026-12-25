// Minuet of Forest (#33): declining the warp refills sticks, nuts, seeds and arrows.
import { onDeclinedWarp } from "../core/warp.ts";
import { ARROWS, NUTS, SEEDS, STICKS, refillAmmo } from "./refill.ts";

export function start(): void {
  onDeclinedWarp("minuetOfForest", () => refillAmmo([STICKS, NUTS, SEEDS, ARROWS]));
}
