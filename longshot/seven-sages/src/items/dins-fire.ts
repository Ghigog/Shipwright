// Din's Fire (#41): when Link casts it, the breakables in its reach are blasted as a bomb would blast them.
import player from "longshot/player";
import { metres } from "../core/units.ts";
import { blastBreakables, onLinkAnimation } from "./blast.ts";

/** The moment of the cast that lets the fire out. The game plays StartDinFire, ShootDinFire and EndDinFire (seen in game 2026-12-25). */
const CAST = /^ShootDinFire$/;
/** Din's Fire's own core sphere: 325 * 0.4 = 130 units (z_magic_fire.c:133, as cited in SevenSagesMegatonHammer.h). */
const REACH = metres(130);

export function start(): void {
  onLinkAnimation(CAST, () => {
    const at = player.state()?.position;
    if (at) blastBreakables(at, REACH);
  });
}
