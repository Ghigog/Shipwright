// The other sages are not in the world (#16): Saria, Darunia, Sheik and the rest are taken away as the game shows them.
// The original stops them being made at all (ShouldActorInit). Here they are despawned, not hidden: a hidden
// sage still blocks the way and can still be talked to, which is what the ticket removes.
import actors from "longshot/actors";
import type { Actor } from "longshot";
import { frame, mapLoaded, state } from "longshot/game";
import settings from "longshot/settings";
import { supports } from "../core/log.ts";
import { seedSage } from "./seed.ts";

/**
 * The sages' actor files (`ActorInfo.file`), as the game's own Pack/Actor files are named. Not yet seen taken away in a run.
 * `Npc_Goron_DaruniaJr_*` is his son, the rolling Goron, who stays.
 */
const SAGE_FILES: readonly RegExp[] = [
  /^Npc_Kokiri_Saria_/,
  /^Npc_Fairy_Saria$/,
  /^Npc_Goron_Darunia_/,
  /^Npc_Zora_Ruto_Adult_/,
  /^Npc_Gerudo_Nabooru_/,
  /^Npc_Hylia_Sheik_/,
  /^Npc_Hylia_Impa_/,
  /^Npc_Hylia_Rauru/,
  /^Npc_Hylia_Zelda_Child$/,
];

/**
 * Child Ruto, adult Zelda, and the light of Zelda's magic at the edge of the last field. Only a seed can be finished without
 * them (`longshot/clawshot/patches/0005`): in the game's own, Ruto holds down switches in Jabu-Jabu and Zelda opens the way
 * out of the falling castle.
 */
const SEED_FILES: readonly RegExp[] = [/^Npc_Zora_Ruto_Child_/, /^Npc_Hylia_Zelda_Adult$/, /^EftLoc_FinalBattleField_ZeldaMagic_/];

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
  const inSeedOnly = SEED_FILES.some((f) => f.test(file));
  if (!inSeedOnly && !SAGE_FILES.some((f) => f.test(file))) return;
  // Always in a Seven Sages seed, which gives their songs and gifts elsewhere. Without one those would be lost, so the player asks.
  if (seedSage() === null && (inSeedOnly || settings.get("sages_away") !== true)) return;
  waiting.set(key, actor);
  settle();
}

export function start(): void {
  if (!supports("actors.despawn", "the sages") || !supports("actors.spawned", "the sages")) return;
  // Each actor the game makes from now on.
  actors.spawned.on((e) => take(e.file, e.key, e.actor));
  // The sages already standing in a map when the mod starts are not told again (`spawned`), so look once per load.
  mapLoaded.on(() => {
    // (a full list takes milliseconds, so not when no sage would go)
    if (seedSage() === null && settings.get("sages_away") !== true) return;
    for (const a of actors.list()) take(a.file, a.key, a.actor);
  });
  // Sages found during a scene wait here, and go as soon as play comes back.
  frame.on(settle);
}
