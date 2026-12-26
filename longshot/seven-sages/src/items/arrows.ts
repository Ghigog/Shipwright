// Elemental arrows (#45). A fire arrow leaves a burning patch for 3 s, an ice arrow a freezing field for 2 s, and a light
// arrow hits six times as hard. An arrow is followed from its spawn until it stops, and it stops where it landed.
import actors from "longshot/actors";
import type { ActorInfo, Rule, Subscription, Vec3 } from "longshot";
import { frame, mapLoading, state } from "longshot/game";
import items from "longshot/items";
import player from "longshot/player";
import rules from "longshot/rules";
import { save } from "longshot/storage";
import { enemiesNear, ring } from "../core/area.ts";
import { flights } from "../core/flight.ts";
import { hold, strike } from "../core/freeze.ts";
import { supports } from "../core/log.ts";
import { meter, spend } from "../core/magic.ts";
import { METER, metres } from "../core/units.ts";

/** The arrow in flight, by actor type or file. Unconfirmed: no reference names it. Items (`Item_Arrow_*`) and floor pickups (`Obj_Arrow_*`) must not match. */
const ARROW = /^(Weapon_)?Arrow/;
/** The arrow Link has selected, as the game names its item. Read when the arrow is made. */
const KINDS = [
  ["fire", "Item_Arrow_Fire"],
  ["ice", "Item_Arrow_Ice"],
  ["light", "Item_Arrow_Light"],
] as const;
type Kind = (typeof KINDS)[number][0];

/** Fire patch: 3 seconds and 150 units across, as the original (SevenSagesElementalArrows.cpp, FIRE_LIFETIME_FRAMES, FIRE_RADIUS). */
const FIRE_SECONDS = 3;
const FIRE_RADIUS = metres(150);
/** Damage a fire patch does to each enemy in it, in quarter hearts, once a second. The original's rate is a touch per frame, limited by the enemy's own hit timer, so this is a guess. */
const FIRE_DAMAGE = 1;
const FIRE_TICK_SECONDS = 1;
/** Ice field: 2 seconds, same reach. It only freezes: the original's ice arrow does 0 damage. */
const ICE_SECONDS = 2;
const ICE_RADIUS = metres(150);
const ICE_TICK_SECONDS = 0.5;
/**
 * Enemies a field leaves alone, because the game's own check can't be asked: `actors.damage` names no damage type.
 * By words in the type or file. Unconfirmed names, so check them against a run's log.
 */
const FIREPROOF = /Fire|TorchSlug|Dodongo|Flare/;
const ICEPROOF = /Ice|Freez|Frost/;
/** Light arrow: six times the damage (the original's LIGHT_DAMAGE_MULTIPLIER). */
const LIGHT_MULTIPLIER = 6;
/** A light arrow's whole price: 24 of the original's 48, so half a meter and two shots to a single bar. */
const LIGHT_MAGIC = METER / 2;
/** The game takes its own price itself, so only the rest is taken here. The original's is 8 of 48; the remake's is not known, so check it in game. */
const VANILLA_LIGHT_MAGIC = METER / 6;

/** The ring that shows a field while it lasts. */
const FIRE_COLOUR = "#ff7a2a";
const ICE_COLOUR = "#8fe3ff";
/** Metres from Link an arrow of his is made at. One made farther off is somebody else's. */
const HIS_REACH = 3;

interface Field {
  readonly kind: "fire" | "ice";
  readonly at: Vec3;
  seconds: number;
  tick: number;
}

const fields: Field[] = [];
let watch: Subscription | null = null;

/** The arrow kind Link has selected, or null for a plain arrow. */
function kindSelected(): Kind | null {
  for (const [kind, item] of KINDS) if (items.nativeItemSelected(item) === true) return kind;
  return null;
}

const without = (proof: RegExp) => (e: ActorInfo): boolean => !proof.test(e.type) && !proof.test(e.file);

/** Hurts the enemies in a fire patch. */
function burn(at: Vec3): void {
  for (const e of enemiesNear(at, FIRE_RADIUS).filter(without(FIREPROOF))) strike(e, FIRE_DAMAGE);
}

function clear(): void {
  fields.length = 0;
  watch?.off();
  watch = null;
}

function step({ dt }: { dt: number }): void {
  const { mode } = state();
  if (mode === "paused") return;
  if (mode !== "play") return clear();
  for (const f of [...fields]) {
    f.seconds -= dt;
    if (f.seconds <= 0) {
      fields.splice(fields.indexOf(f), 1);
      continue;
    }
    f.tick -= dt;
    if (f.tick > 0) continue;
    if (f.kind === "fire") {
      f.tick += FIRE_TICK_SECONDS;
      burn(f.at);
    } else {
      f.tick += ICE_TICK_SECONDS;
      hold(enemiesNear(f.at, ICE_RADIUS).filter(without(ICEPROOF)), f.seconds);
    }
  }
  if (fields.length === 0) clear();
}

function landed(kind: Kind, at: Vec3): void {
  if (kind === "light") return;
  const fire = kind === "fire";
  const seconds = fire ? FIRE_SECONDS : ICE_SECONDS;
  fields.push({ kind, at, seconds, tick: 0 });
  ring(at, fire ? FIRE_RADIUS : ICE_RADIUS, fire ? FIRE_COLOUR : ICE_COLOUR, seconds);
  watch ??= frame.on(step);
}

export function start(): void {
  let lightRule: Rule | null = null;
  // The light arrow's six times, on every arrow hit while one is flying: a rule can't name one arrow, so this is as close as it gets.
  const syncLight = (): void => {
    const wanted = shots.flying().includes("light");
    if (wanted && !lightRule && supports("rules.damageDealt", "the light arrow")) {
      lightRule = rules.damageDealt.add({ scale: LIGHT_MULTIPLIER, where: { damageType: "arrow", sourceKind: "player" } });
    } else if (!wanted && lightRule) {
      rules.remove(lightRule);
      lightRule = null;
    }
  };
  const shots = flights<Kind>({
    landed,
    changed: syncLight,
    // Paid as it leaves the string, so an arrow put away costs nothing. Without the magic it still flies, but only as strong as
    // the game makes it.
    launched: (kind) => kind !== "light" || spend(LIGHT_MAGIC - VANILLA_LIGHT_MAGIC, true),
  });
  actors.spawned.on((e) => {
    if (!ARROW.test(e.type) && !ARROW.test(e.file)) return;
    const kind = kindSelected();
    // (an element can be selected with an empty meter; the arrow is then a plain one)
    if (!kind || !(meter()?.current)) return;
    const at = actors.info(e.actor)?.position;
    const link = player.state()?.position;
    if (!at || !link || Math.hypot(at.x - link.x, at.y - link.y, at.z - link.z) > HIS_REACH) return;
    shots.follow(e.key, e.actor, kind, at, false);
  });
  save.loaded.on(clear);
  mapLoading.on(clear);
}
