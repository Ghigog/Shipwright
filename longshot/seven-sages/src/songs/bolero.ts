// Bolero of Fire (#34): declining the warp refills bombs and Bombchus.
import { onDeclinedWarp } from "../core/warp.ts";
import { BOMBCHUS, BOMBS, refillAmmo } from "./refill.ts";

export function start(): void {
  onDeclinedWarp("boleroOfFire", () => refillAmmo([BOMBS, BOMBCHUS]));
}
