// Effects on everything around a point: the hammer, Din's Fire and the Lullaby share this.
import actors from "longshot/actors";
import type { Actor, ActorInfo, Vec3 } from "longshot";
import { after, mapLoading } from "longshot/game";
import gfx from "longshot/gfx";
import { save } from "longshot/storage";
import { isBoss, isEnemy } from "./names.ts";
import { buff } from "./timers.ts";

/** The game holds at most this many actors still for one mod. */
const MOST_HELD = 64;

/** Living, ordinary enemies within `radius` metres, nearest first. Never a boss, never a story character. */
export function enemiesNear(at: Vec3, radius: number): ActorInfo[] {
  return actors
    .list({ typePrefix: "Enemy_", near: { position: at, within: radius }, nearest: true })
    .filter((a) => isEnemy(a.type) && !isBoss(a.type) && !isBoss(a.file) && a.life !== null && a.life > 0);
}

/** Holds enemies still for a while. A hit wakes the one that was hit, and leaving the area or loading frees them all. */
export function holder(): { hold(targets: readonly ActorInfo[], seconds: number): number; release(): void } {
  const held = new Map<string, Actor>();
  const free = (key: string): void => {
    const actor = held.get(key);
    held.delete(key);
    if (actor?.alive()) actor.freeze(false);
  };
  const release = (): void => {
    for (const key of [...held.keys()]) free(key);
  };
  const time = buff({ onEnd: release });
  actors.damaged.on((hit) => {
    if (held.has(hit.key)) free(hit.key);
  });
  mapLoading.on(time.stop);
  save.loaded.on(release);
  return {
    hold(targets, seconds) {
      for (const t of targets) {
        if (held.size >= MOST_HELD) break;
        if (!held.has(t.key) && t.actor.freeze(true)) held.set(t.key, t.actor);
      }
      if (held.size > 0) time.start(seconds);
      return held.size;
    },
    release: time.stop,
  };
}

/** A ring on the ground that shows how far an effect reached. */
export function ring(at: Vec3, radius: number, color: `#${string}`): void {
  const shape = gfx.world.circle(at, radius, { color, width: 3 });
  const end = (): void => {
    for (const s of ends) s.off();
    shape.release();
  };
  const ends = [after(1, end), mapLoading.on(end)];
}
