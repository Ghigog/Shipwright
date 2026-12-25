// Megaton Hammer (#39, #40): a ground strike stuns the enemies near Link and breaks what a bomb breaks. A side swing does neither.
import { after } from "longshot/game";
import player from "longshot/player";
import { enemiesNear, holder, ring } from "../core/area.ts";
import { metres } from "../core/units.ts";
import { blastBreakables, onLinkAnimation } from "./blast.ts";

/** Link's ground strike: a hammer attack that isn't the side swing, and never walking or standing with it. Names unconfirmed: the debug log shows the real ones. */
const GROUND_STRIKE = /^(?!.*Side).*Hammer.*(Attack|Swing|Strike|Smash|Slash|Cut)/i;
/** The original's shockwave reach, 96 units (SevenSagesMegatonHammer.cpp, SHOCKWAVE_RADIUS). */
const RADIUS = metres(96);
/** Seconds into the swing before the stun, so the hit the swing lands is already done (a hit frees a held enemy). Timing unconfirmed. */
const LANDS_SECONDS = 0.5;
/** Seconds a stunned enemy stays still. The hammer's file gives none (it reuses the Deku Nut's stun); this is the Mirror Shield's 4 seconds, a guess. */
const STUN_SECONDS = 4;

export function start(): void {
  const stunned = holder();
  onLinkAnimation(GROUND_STRIKE, () => {
    after(LANDS_SECONDS, () => {
      const at = player.state()?.position;
      if (!at) return;
      ring(at, RADIUS, "#ffd27a");
      stunned.hold(enemiesNear(at, RADIUS), STUN_SECONDS);
      blastBreakables(at, RADIUS);
    });
  });
}
