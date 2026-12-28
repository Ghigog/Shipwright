// Takes away invisible walls that keep a sage out of a useful place. They are placed one by one by the game, and many hold
// the player inside the map, so only the ones listed here go.
//
// The game also keeps these walls' collision in the map's own file, which a script can't change: longshot/tools/open_temple.py
// makes a copy without the two below, for the mod's romfs. This takes away the actors themselves, in case they are solid too.
import actors from "longshot/actors";
import type { ActorInfo, Vec3 } from "longshot";
import { frame, mapLoaded, state } from "longshot/game";
import log from "longshot/log";
import { supports } from "./log.ts";

const FILE = "FldObj_AirWall_Player_Unridable";
/** The child's Forest Temple entrance, in the Sacred Forest Meadow: a box in front of the door and a large one above it. The
 *  adult's meadow has neither. */
const WALLS: readonly Vec3[] = [
  { x: -6.945, y: 118.488, z: -117.598 },
  { x: -8.668, y: 122.867, z: -128.828 },
];
const NEAR = 0.1;

const waiting = new Map<string, ActorInfo>();

function take(a: ActorInfo): void {
  const at = a.position;
  if (a.file !== FILE || !at || !state().map?.startsWith("SacredForestMeadow")) return;
  if (WALLS.some((w) => Math.hypot(at.x - w.x, at.y - w.y, at.z - w.z) < NEAR)) waiting.set(a.key, a);
}

/** Despawn answers false until the game takes the request, and only in play. */
function settle(): void {
  if (waiting.size === 0 || state().mode !== "play") return;
  for (const [key, a] of waiting) {
    if (a.actor.alive()) {
      if (!a.actor.despawn()) continue;
      log.info(`open ways: took away the invisible wall at ${a.position?.x.toFixed(1)}, ${a.position?.y.toFixed(1)}`);
    }
    waiting.delete(key);
  }
}

export function start(): void {
  if (!supports("actors.despawn", "open ways")) return;
  mapLoaded.on(() => {
    waiting.clear();
    actors.list({ file: FILE }).forEach(take);
  });
  frame.on(settle);
  if (!supports("actors.spawned", "open ways")) return;
  actors.spawned.on((e) => {
    const a = e.file === FILE ? e.actor.info() : null;
    if (a) take(a);
  });
}
