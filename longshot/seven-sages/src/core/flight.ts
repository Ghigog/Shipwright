// Follows something in the air until it lands: arrows (#45) and thrown things (#47) share this. Its speed is measured from where it is
// each frame, because `ActorInfo.speed` is null for actors whose body the game does not give.
import actors from "longshot/actors";
import type { Actor, Subscription, Vec3 } from "longshot";
import { frame, mapLoading, state } from "longshot/game";
import { save } from "longshot/storage";

/** Faster than this, in metres a second, it is flying; slower than STOPPED, it has come to rest. Guesses, to check in game. */
const MOVING = 1;
const STOPPED = 0.3;
/** Seconds at rest before it counts as landed: the screen can draw more often than the game moves things. */
const REST_SECONDS = 0.1;
/** Seconds it is followed once it flies. One still flying after this lands nowhere. */
const MAX_FLIGHT = 5;
/** Seconds it may wait before it flies: an arrow can be held on the string. */
const MAX_WAIT = 60;

interface Flight<T> {
  readonly actor: Actor;
  readonly what: T;
  last: Vec3 | null;
  moved: boolean;
  still: number;
  seconds: number;
}

export interface Flights<T> {
  /** Follows an actor. `flying`: it is in the air already, so it counts as landed even if it is never seen to move. */
  follow(key: string, actor: Actor, what: T, from: Vec3 | null, flying: boolean): void;
  /** What is in the air now. */
  flying(): T[];
}

export interface FlightHooks<T> {
  /** Once for each, where it came to rest or was last seen. */
  landed(what: T, at: Vec3): void;
  /** Once for each as it first moves (an arrow leaves the string). False: stop following it. */
  launched?(what: T): boolean;
  /** One began to fly, or ended. */
  changed?(): void;
}

export function flights<T>({ landed, launched, changed = () => {} }: FlightHooks<T>): Flights<T> {
  const live = new Map<string, Flight<T>>();
  let watch: Subscription | null = null;

  const end = (key: string, f: Flight<T>, land: boolean): void => {
    live.delete(key);
    if (land && f.moved && f.last) landed(f.what, f.last);
    changed();
  };
  const clear = (): void => {
    const had = live.size > 0;
    live.clear();
    watch?.off();
    watch = null;
    if (had) changed();
  };
  const step = ({ dt }: { dt: number }): void => {
    const { mode } = state();
    if (mode === "paused") return;
    if (mode !== "play") return clear();
    for (const [key, f] of [...live]) {
      const at = actors.info(f.actor)?.position ?? null;
      // Gone: a pot breaks and an arrow is taken away as they hit, so it landed where it was last seen.
      if (!at) {
        end(key, f, true);
        continue;
      }
      const speed = f.last && dt > 0 ? Math.hypot(at.x - f.last.x, at.y - f.last.y, at.z - f.last.z) / dt : 0;
      f.last = at;
      if (speed > MOVING && !f.moved) {
        if (launched && !launched(f.what)) {
          end(key, f, false);
          continue;
        }
        f.moved = true;
        f.seconds = 0;
        changed();
      }
      f.still = speed < STOPPED ? f.still + dt : 0;
      f.seconds += dt;
      if (f.moved && f.still >= REST_SECONDS) end(key, f, true);
      else if (f.seconds > (f.moved ? MAX_FLIGHT : MAX_WAIT)) end(key, f, false);
    }
    if (live.size === 0) {
      watch?.off();
      watch = null;
    }
  };

  save.loaded.on(clear);
  mapLoading.on(clear);
  return {
    follow(key, actor, what, from, flying) {
      live.set(key, { actor, what, last: from, moved: flying, still: 0, seconds: 0 });
      watch ??= frame.on(step);
    },
    flying: () => [...live.values()].filter((f) => f.moved).map((f) => f.what),
  };
}
