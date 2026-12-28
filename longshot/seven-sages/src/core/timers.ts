// Timed effects, counted in game time: a pause, a menu or a load holds them, and they carry on across maps.
import { after } from "longshot/game";
import type { Subscription } from "longshot";
import { save } from "longshot/storage";

export interface Buff {
  readonly active: boolean;
  /** Whole seconds left, 0 when it isn't running. */
  readonly left: number;
  /** Starts it, or starts its time over. It never stacks. */
  start(seconds: number): void;
  stop(): void;
}

export interface BuffHooks {
  onStart?(): void;
  /** Once for each second of game time while it runs. */
  onTick?(left: number): void;
  onEnd?(): void;
}

/** A timed effect. Loading a save ends it, so nothing leaks from one playthrough into another. */
export function buff(hooks: BuffHooks = {}): Buff {
  let left = 0;
  let timer: Subscription | null = null;

  const stop = (): void => {
    timer?.off();
    timer = null;
    if (left <= 0) return;
    left = 0;
    hooks.onEnd?.();
  };
  const tick = (): void => {
    timer = null;
    if (left <= 1) return stop();
    left--;
    hooks.onTick?.(left);
    // (a hook may have stopped or restarted it)
    if (left > 0 && !timer) timer = after(1, tick);
  };

  save.loaded.on(stop);
  return {
    get active() {
      return left > 0;
    },
    get left() {
      return left;
    },
    start(seconds) {
      const fresh = left <= 0;
      left = seconds;
      timer?.off();
      timer = after(1, tick);
      if (fresh) hooks.onStart?.();
    },
    stop,
  };
}

/** Gives `total` out evenly over `seconds`, in whole amounts, through `give` once a second. */
export function drip(give: (amount: number) => void): { start(total: number, seconds: number): void; stop(): void } {
  let rate = 0;
  let owed = 0;
  const step = (): void => {
    // (the small nudge keeps 60 thirds from adding up to 19.999)
    owed += rate;
    const whole = Math.floor(owed + 1e-6);
    if (whole > 0) {
      owed -= whole;
      give(whole);
    }
  };
  const running = buff({ onTick: step, onEnd: () => (rate = 0) });
  return {
    start(total, seconds) {
      rate = total / seconds;
      owed = 0;
      // (one extra second, because the last second ends the buff without a tick)
      running.start(seconds + 1);
    },
    stop: running.stop,
  };
}
