// The sages are not in the world (#16): Saria, Darunia and Sheik are taken away as the game shows them.
// The original stops them being made at all (ShouldActorInit). Here they are despawned, not hidden: a hidden
// sage still blocks the way and can still be talked to, which is what the ticket removes.
import actors from "longshot/actors";
import type { Actor } from "longshot";
import { frame, mapLoaded, state } from "longshot/game";
import settings from "longshot/settings";
import { supports } from "../core/log.ts";

/**
 * The sages' actor files (`ActorInfo.file`). The names are the game's own, read from flag-names.tsv (for example
 * `HaveTalked.Npc_Kokiri_Saria_Child`); they are not yet confirmed as file names, so a run's log must check them.
 * `Npc_Goron_DaruniaJr_*` is his son, the rolling Goron, who stays. Sheik's hint Sheiks may use other names (unconfirmed).
 */
const SAGE_FILES: readonly RegExp[] = [/^Npc_Kokiri_Saria_/, /^Npc_Goron_Darunia_/, /^Npc_Hylia_Sheik_/];

/** Sages found but not yet taken away: a scene is playing, or the game has not let go of the actor yet. */
const waiting = new Map<string, Actor>();

/** Takes away every waiting sage. Only in play: a scene (`movie`) or a load is never touched. */
function settle(): void {
  if (waiting.size === 0 || state().mode !== "play") return;
  for (const [key, actor] of waiting) {
    // (a sage already gone needs nothing more; despawn returns false until the game takes the request)
    if (!actor.alive() || actor.despawn()) waiting.delete(key);
  }
}

function take(file: string, key: string, actor: Actor): void {
  // Off unless the player says so: without a seed that gives their songs and gifts elsewhere, those would be lost.
  if (settings.get("sages_away") !== true) return;
  if (!SAGE_FILES.some((f) => f.test(file))) return;
  waiting.set(key, actor);
  settle();
}

export function start(): void {
  if (!supports("actors.despawn", "the sages") || !supports("actors.spawned", "the sages")) return;
  // Each actor the game makes from now on.
  actors.spawned.on((e) => take(e.file, e.key, e.actor));
  // The sages already standing in a map when the mod starts are not told again (`spawned`), so look once per load.
  mapLoaded.on(() => {
    for (const a of actors.list()) take(a.file, a.key, a.actor);
  });
  // Sages found during a scene wait here, and go as soon as play comes back.
  frame.on(settle);
}
