// Holding enemies still. A mod has one freeze for each actor, so every effect that uses it (the Lullaby, the hammer, ice arrows, the
// Mirror Shield) goes through here: each enemy stays still until the last of them ends.
import actors from "longshot/actors";
import type { Actor, ActorInfo } from "longshot";
import { mapLoading, update } from "longshot/game";
import player from "longshot/player";
import { save } from "longshot/storage";

/** The game holds at most this many actors still for one mod. */
const MOST_HELD = 64;

/** Who is held, and until when on `clock`. */
const held = new Map<string, { readonly actor: Actor; until: number }>();
/** Seconds of play, counted only while the game runs, so a pause doesn't use up an effect. */
let clock = 0;

/** Lets one go now. */
export function wake(key: string): void {
  const h = held.get(key);
  held.delete(key);
  if (h?.actor.alive()) h.actor.freeze(false);
}

function wakeAll(): void {
  for (const key of [...held.keys()]) wake(key);
}

/** Holds enemies still for `seconds`. One that is already held for longer stays so. */
export function hold(targets: readonly ActorInfo[], seconds: number): void {
  for (const t of targets) {
    const h = held.get(t.key);
    if (h) h.until = Math.max(h.until, clock + seconds);
    else if (held.size < MOST_HELD && t.actor.freeze(true)) held.set(t.key, { actor: t.actor, until: clock + seconds });
  }
}

/** Hurts an enemy as Link's own hit. A held one is let go first, because the game skips a held actor's update and its damage with it. */
export function strike(enemy: ActorInfo, quarterHearts: number): void {
  const link = player.actor()?.actor;
  if (!link) return;
  wake(enemy.key);
  actors.damage(enemy.actor, quarterHearts, link);
}

update.on(({ dt }) => {
  if (held.size === 0) return;
  clock += dt;
  for (const [key, h] of [...held]) if (clock >= h.until) wake(key);
});
// A hit wakes the one that was hit.
actors.damaged.on((hit) => {
  if (held.has(hit.key)) wake(hit.key);
});
mapLoading.on(wakeAll);
save.loaded.on(wakeAll);
