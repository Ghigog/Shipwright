// The bomb blast that the Megaton Hammer (#40) and Din's Fire (#41) share, and the watch on Link's swings and casts that both use.
// actors.damage carries no damage type, so a fake hit would not break a bomb wall. A real bomb, lit, does.
import actors from "longshot/actors";
import type { ActorInfo, Rule, Vec3 } from "longshot";
import log from "longshot/log";
import rules from "longshot/rules";
import { supports } from "../core/log.ts";
import { buff } from "../core/timers.ts";

/** The bomb Link carries and throws, as the API names it (`Weapon_Bomb`). Unconfirmed as a spawn type: a spawn of it may settle null. */
const BOMB = "Weapon_Bomb";
/** What a bomb breaks, by actor file. Only the brown boulder is known (Clawshot: Obj_BrokenRock_A_01; A_02 is the hammer's own). Bombable walls: add their files once the game names them. */
const BREAKABLE = /^Obj_BrokenRock_A_01/;
/** Most bombs one blast lights, so a big room can't spawn a crowd. */
const MOST_BOMBS = 4;
/** Seconds Link is protected from bomb damage after a blast. The fuse is not read, so this is a guess that covers it. */
const GUARD_SECONDS = 8;
/** Seconds before the same swing or cast can count again: the game may ask one animation more than once. */
const REPEAT_SECONDS = 1.5;

// Link takes no bomb damage while the blast is near him. Rules are removed when the window ends, or when a save loads.
let shield: Rule | null = null;
const guard = buff({
  onEnd: () => {
    shield?.remove();
    shield = null;
  },
});

function shieldLink(): void {
  if (!guard.active && supports("rules.damageTaken", "the bomb blast")) {
    shield = rules.damageTaken.add({ scale: 0, where: { target: "Player", damageType: "bomb" } });
  }
  guard.start(GUARD_SECONDS);
}

function lightAt(key: string): void {
  const bomb: ActorInfo | undefined = actors.list({ key })[0];
  if (bomb) actors.light(bomb.actor);
}

function bombAt(at: Vec3): void {
  try {
    actors.spawn({ type: BOMB, position: at }).then(
      (key) => {
        if (key) lightAt(key);
      },
      (e: Error) => log.warn(`bomb blast: no bomb (${e.message})`),
    );
  } catch (e) {
    log.warn(`bomb blast: no bomb (${(e as Error).message})`);
  }
}

/** Lights a real bomb on each breakable within `radius` metres of `at`, so the game's own blast breaks it. Does nothing when none is near. */
export function blastBreakables(at: Vec3, radius: number): void {
  const targets = actors
    .list({ near: { position: at, within: radius }, nearest: true })
    .filter((a) => BREAKABLE.test(a.file))
    .slice(0, MOST_BOMBS);
  if (targets.length === 0) return;
  shieldLink();
  for (const t of targets) if (t.position) bombAt(t.position);
}

const named = new Set<string>();

/**
 * Calls `then` once each time Link starts an animation whose name matches `pattern`. Chosen over the other signals:
 * the swing is asked as it starts, whether or not it hits anything (damage is after the fact, and a strike on scenery
 * has none), and no item-use event exists. `items.nativeItemSelected` says what is assigned, not what is used.
 */
export function onLinkAnimation(pattern: RegExp, then: () => void): void {
  if (!supports("actors.animated", "the Megaton Hammer's strike or Din's Fire")) return;
  const again = buff();
  actors.animated.on(
    (a) => {
      // The names are not confirmed until the game shows them: each new one is logged once, so the patterns can be checked.
      if (!named.has(a.name)) {
        named.add(a.name);
        log.debug(`Link animation: ${a.name}`);
      }
      if (!pattern.test(a.name) || again.active) return;
      again.start(REPEAT_SECONDS);
      then();
    },
    { type: "Player" },
  );
}
