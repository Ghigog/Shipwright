// Requiem of Spirit (#36): declining the warp makes spells and magic arrows free for 20 seconds. Songs still cost.
import { update } from "longshot/game";
import type { Subscription } from "longshot";
import { meter, setMagic, totalPaid } from "../core/magic.ts";
import { buff } from "../core/timers.ts";
import { onDeclinedWarp } from "../core/warp.ts";

/** Seconds the free casting lasts. */
const SECONDS = 20;

/** The meter at the last frame, and what songs had cost by then. Any other drop is given back, so spells and arrows are free. */
let last = 0;
let paid = 0;
let watch: Subscription | null = null;

function keep(): void {
  const m = meter();
  if (!m) return;
  const owed = last - (totalPaid() - paid);
  paid = totalPaid();
  last = Math.max(m.current, owed);
  if (m.current < last) setMagic(last);
}

const free = buff({
  onStart() {
    last = meter()?.current ?? 0;
    paid = totalPaid();
    watch = update.on(keep);
  },
  onEnd() {
    watch?.off();
    watch = null;
  },
});

export function start(): void {
  onDeclinedWarp("requiemOfSpirit", () => free.start(SECONDS));
}
