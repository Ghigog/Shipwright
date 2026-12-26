// Prelude of Light (#38): declining the warp stops Link from dying for 20 seconds. A hit that would kill leaves him a quarter heart.
import type { Rule, Subscription } from "longshot";
import { update } from "longshot/game";
import player from "longshot/player";
import { damageTaken } from "longshot/rules";
import { buff } from "../core/timers.ts";
import { onDeclinedWarp } from "../core/warp.ts";

/** Seconds of play the protection lasts. Each save inside it is covered, as in the original. */
const SECONDS = 20;

let cap: Rule | null = null;
let capLife = -1;
let watch: Subscription | null = null;

/** Holds a hit one short of Link's life. Remade as his life changes. */
function refresh(): void {
  const life = player.state()?.life ?? 0;
  if (life === capLife) return;
  capLife = life;
  // The new cap goes in before the old one comes out, so no frame goes without one.
  const next = life > 0 ? damageTaken.add({ max: life - 1, last: true }) : null;
  cap?.remove();
  cap = next;
}

const shield = buff({
  onStart() {
    refresh();
    watch = update.on(refresh);
  },
  onEnd() {
    watch?.off();
    watch = null;
    cap?.remove();
    cap = null;
    capLife = -1;
  },
});

export function start(): void {
  onDeclinedWarp("preludeOfLight", () => shield.start(SECONDS));
}
