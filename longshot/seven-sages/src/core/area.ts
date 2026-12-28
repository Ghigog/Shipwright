// Effects on everything around a point: the hammer, Din's Fire and the Lullaby share this.
import actors from "longshot/actors";
import type { ActorInfo, Vec3 } from "longshot";
import { after, mapLoading } from "longshot/game";
import gfx from "longshot/gfx";
import { isBoss, isEnemy } from "./names.ts";

/** Living, ordinary enemies within `radius` metres, nearest first. Never a boss, never a story character. */
export function enemiesNear(at: Vec3, radius: number): ActorInfo[] {
  return actors
    .list({ typePrefix: "Enemy_", near: { position: at, within: radius }, nearest: true })
    .filter((a) => isEnemy(a.type) && !isBoss(a.type) && !isBoss(a.file) && a.life !== null && a.life > 0);
}

/** A ring on the ground that shows how far an effect reaches, for a second or as long as the effect lasts. */
export function ring(at: Vec3, radius: number, color: `#${string}`, seconds = 1): void {
  const shape = gfx.world.circle(at, radius, { color, width: 3 });
  const end = (): void => {
    for (const s of ends) s.off();
    shape.release();
  };
  const ends = [after(seconds, end), mapLoading.on(end)];
}
