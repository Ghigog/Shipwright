// Megaton Hammer (#39, #40): a ground strike stuns the enemies near Link and breaks what a bomb breaks. A side swing does neither.
import { after } from "longshot/game";
import player from "longshot/player";
import { enemiesNear, ring } from "../core/area.ts";
import { hold } from "../core/freeze.ts";
import { metres } from "../core/units.ts";
import { visibleColour } from "../sages/colours.ts";
import { blastBreakables, onLinkAnimation } from "./blast.ts";

/** Link's voice on the downward swing, as the game logs it (seen in game 2026-12-25). The swing itself is CutS1, which the sword uses too. */
const GROUND_STRIKE = /^VoiceHammerAttackVertical$/;
/** The original's shockwave reach, 96 units (SevenSagesMegatonHammer.cpp, SHOCKWAVE_RADIUS). */
const RADIUS = metres(96);
/** Seconds into the swing before the stun, so the hit the swing lands is already done (a hit frees a held enemy). Timing unconfirmed. */
const LANDS_SECONDS = 0.5;
/** Seconds a stunned enemy stays still. The hammer's file gives none (it reuses the Deku Nut's stun); this is the Mirror Shield's 4 seconds, a guess. */
const STUN_SECONDS = 4;
const RING = "#ffd27a";

export function start(): void {
  onLinkAnimation(GROUND_STRIKE, () => {
    after(LANDS_SECONDS, () => {
      const at = player.state()?.position;
      if (!at) return;
      ring(at, RADIUS, visibleColour() ?? RING);
      hold(enemiesNear(at, RADIUS), STUN_SECONDS);
      blastBreakables(at, RADIUS);
    });
  });
}
