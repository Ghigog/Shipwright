// Serenade of Water (#35): declining the warp heals a full bar over about three minutes. It carries on through area changes.
import player from "longshot/player";
import { drip } from "../core/timers.ts";
import { onDeclinedWarp } from "../core/warp.ts";

/** Seconds of play for a full bar to come back. */
const SECONDS = 180;

// Life is in quarter hearts. Only life is written, so temporary hearts are left alone, and a dead Link stays dead.
const heal = drip((amount) => {
  const p = player.state();
  if (!p || p.life === null || p.maxLife === null || p.life <= 0) return heal.stop();
  // (full for now: a hit within the three minutes is still healed)
  if (p.life >= p.maxLife) return;
  player.set({ life: Math.min(p.maxLife, p.life + amount) });
});

export function start(): void {
  onDeclinedWarp("serenadeOfWater", () => {
    const p = player.state();
    if (p && p.life !== null && p.maxLife !== null && p.life > 0) heal.start(p.maxLife, SECONDS);
  });
}
