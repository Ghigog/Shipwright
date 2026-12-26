// Thrown objects hit by size (#47). What Link throws does damage where it lands, once, by its size. A dropped thing does nothing.
import actors from "longshot/actors";
import type { ActorLiftEvent, Vec3 } from "longshot";
import { enemiesNear } from "../core/area.ts";
import { flights } from "../core/flight.ts";
import { strike } from "../core/freeze.ts";
import { metres } from "../core/units.ts";

type Size = "small" | "medium" | "large";

/** The original's three impacts (SevenSagesThrownImpact.cpp, sImpacts): reach in units, and damage in quarter hearts. The damage is a guess at the rows they name: a stick 1, a hammer swing 2, a bomb 4. */
const IMPACT: Record<Size, { radius: number; damage: number }> = {
  small: { radius: metres(40), damage: 1 },
  medium: { radius: metres(70), damage: 2 },
  large: { radius: metres(100), damage: 4 },
};

// Actor files by size, from SevenSagesThrownImpact.cpp's SizeOf. The brown boulder (Obj_BrokenRock_A_01) is the remake's own
// name; the rest are the originals' names as a guess, and the silver rock (MEDIUM) is unconfirmed.
const LARGE = /^(Obj_BrokenRock_A_01|Obj_BombIwa|Obj_Hamishi|Bg_HeavyBlock)/;
const MEDIUM = /^Obj_BrokenRock_A_02/;
/** Bombs and bombchus set themselves off, so they never take an impact of their own. */
const EXPLOSIVE = /Bomb/;

/** Below this horizontal speed, in metres a second, the thing was dropped, not thrown. The original's 2 units a frame, converted (a guess). */
const MIN_THROW = metres(40);

function sizeOf(file: string): Size {
  if (LARGE.test(file)) return "large";
  if (MEDIUM.test(file)) return "medium";
  // Small is the original's default, and what a pot, a bush, a crate or a cucco is. Enemies would need their mass to tell
  // heavy from light, which this API doesn't give, so a thrown enemy takes the small impact.
  return "small";
}

/** Hurts the enemies a thrown thing lands on or near, once. Link is the source, so the hit is his. */
function impact(size: Size, at: Vec3): void {
  const { radius, damage } = IMPACT[size];
  for (const e of enemiesNear(at, radius)) strike(e, damage);
}

export function start(): void {
  const air = flights({ landed: impact });
  actors.thrown.on((e: ActorLiftEvent) => {
    if (EXPLOSIVE.test(e.file) || EXPLOSIVE.test(e.type)) return;
    const v = e.velocity;
    if (!v || Math.hypot(v.x, v.z) < MIN_THROW) return;
    air.follow(e.key, e.actor, sizeOf(e.file), e.position, true);
  });
}
