// A new Seven Sages save (#7, #8, #9, #10, #11, #12, #13). The sage is chosen once, the first time Link is in play on a save
// with none stored, on the select screen, and never changes. A Seven Sages seed names its own sage. Each later load of that
// save brings the sage home once. The mod has its own save folder (mod.toml: saves = "separate").
import { flags, frame, mapLoaded, state, update } from "longshot/game";
import * as items from "longshot/items";
import log from "longshot/log";
import player from "longshot/player";
import { save } from "longshot/storage";
import { meter, setMagic } from "../core/magic.ts";
import { supports } from "../core/log.ts";
import { CHARACTER_FLAG } from "../core/names.ts";
import { whenRight } from "./character.ts";
import { cover, isCovered, setPicking, uncover } from "./cover.ts";
import { bringHome } from "./home.ts";
import { isMagic, kitOf, type Wear } from "./kits.ts";
import { askSage } from "./select-view.ts";
import { SAGES, type Sage } from "./sages.ts";
import { applyWorld, worldFor, type Change } from "./world.ts";

/** Kept in the save: the sage's id, whether they have been set at home once, and whether the world's changes were taken. */
const SAGE_KEY = "sage";
const HOME_DONE_KEY = "homeDone";
const WORLD_DONE_KEY = "worldDone";
/** The kit: a token made when the kit is granted (its grants' keys are made from it, so a later save's kit is not "known"), and
 *  whether the kit is finished (the items are in, the pieces are on, the magic is full). */
const KIT_KEY = "kitToken";
const KIT_DONE_KEY = "kitDone";

/** Play frames the kit waits for its items and for Link's age before it gives up (about 15 s at 60 fps). */
const KIT_TRIES = 900;

/** Seconds of play before each step of the journey home, which the cover hides. */
const QUICK = 1;
/** The longest wait for Link to be made as the sage, before the journey and again after it, in seconds. */
const MAKE = 12;

/** The kit still to finish this session. `grants` holds how each grant ended, as this session's promises said. */
interface KitWait {
  readonly sage: Sage;
  readonly grants: Map<string, string>;
  readonly worn: Set<string>;
  tries: number;
  magicFilled: boolean;
}

/** True from a load until Link is first in play after it. */
let justLoaded = true;
/** True from a save's load, so the start of the game itself is not covered. */
let opening = false;
/** Counts loads: a step begun before one does nothing after it. */
let generation = 0;
let todo: Change[] | null = null;
let kit: KitWait | null = null;

const inPlay = (): boolean => state().mode === "play" && player.state() !== null;

/** The save's sage, once chosen. */
const storedSage = (): Sage | null => SAGES.find((s) => s.id === save.get(SAGE_KEY)) ?? null;

/** The sage a Seven Sages seed was made for: the seed adds this flag to the game, and only its being there counts (longshot/clawshot).
 *  Its items are placed for that sage, so no other can be picked. */
const seedSage = (): Sage | null => SAGES.find((s) => flags.exists(`SevenSages.Seed.${s.id}`)) ?? null;

/** The sage the player picks for a new save, or the seed's once they have seen it. Null: the screen was closed by a load. */
async function pickSage(): Promise<Sage | null> {
  const seed = seedSage();
  const answer = await askSage(SAGES, seed);
  if (answer === "cancelled") return null;
  if (answer === "unavailable") {
    const sage = seed ?? SAGES[0];
    log.warn(`${sage.name} is used: this build cannot show the sage screen`);
    return sage;
  }
  return answer;
}

/** Grants the kit once per save, in the kit's order. A token already in the save means the grants were made before. */
function startKit(sage: Sage): void {
  if (save.get(KIT_DONE_KEY) === true) return;
  const wait: KitWait = { sage, grants: new Map(), worn: new Set(), tries: 0, magicFilled: false };
  kit = wait;
  let token = save.get(KIT_KEY);
  if (typeof token !== "string") {
    token = Math.random().toString(36).slice(2);
    save.set(KIT_KEY, token);
    for (const e of kitOf(sage).items) {
      // (a seed starts its sage with most of the kit already)
      if ((items.held(e.item) ?? 0) >= e.count) continue;
      items.grant(e.item, { count: e.count, key: `kit/${token}/${e.item}` }).then(
        (r) => void wait.grants.set(e.item, r),
        (e2) => log.warn(`${sage.name}: ${e.item} was not granted: ${(e2 as Error).message}`),
      );
    }
  }
}

/** Whether an item is in Link's hands: its grant has been given (this session), or the pouch says he holds one. */
function given(wait: KitWait, item: string): boolean {
  const r = wait.grants.get(item);
  if (r === "given" || r === "known") return true;
  return (items.held(item) ?? 0) > 0;
}

/** Puts one piece on when the game says Link can, and says so. True once it is settled: on, or it can't be. */
function wearOne(wait: KitWait, w: Wear): boolean {
  if (wait.grants.get(w.item) === "dropped") return true;
  if (!given(wait, w.item)) return false;
  // Not every build can say what Link may wear; then nothing is put on rather than guessed at.
  if (typeof items.equipmentEligible !== "function" || !supports("items.equipmentEligible", wait.sage.name)) return true;
  const eligible = items.equipmentEligible(w.slot, w.item);
  if (eligible === null) return false;
  if (!eligible) {
    log.info(`${wait.sage.name}: ${w.item} is not for this age, so it stays in the pouch`);
    return true;
  }
  const on = items.setEquipment(w.slot, w.item);
  if (on) log.info(`${wait.sage.name}: wears ${w.item} as the ${w.slot}`);
  return on;
}

/** One look at the kit, each play frame until it is finished. Equipment waits for Link's age: what fits depends on it. */
function stepKit(): void {
  const wait = kit;
  if (!wait || !inPlay()) return;
  // Waiting for Link's age is not counted: the age change can take a while on its own.
  if (state().age !== wait.sage.age) return;
  if (++wait.tries > KIT_TRIES) {
    log.warn(`${wait.sage.name}: the kit was not finished in time; the next load tries again`);
    kit = null;
    return;
  }
  let waiting = false;
  for (const w of kitOf(wait.sage).wear) {
    if (wait.worn.has(w.item)) continue;
    if (wearOne(wait, w)) wait.worn.add(w.item);
    else waiting = true;
  }
  // The meter is full once, when every magic item is in: double magic doubles the meter, so it is filled after both.
  const magic = kitOf(wait.sage).items.filter((i) => isMagic(i.item));
  if (magic.length > 0 && !wait.magicFilled) {
    const m = magic.every((i) => given(wait, i.item)) ? meter() : null;
    if (m && setMagic(m.max)) wait.magicFilled = true;
    else waiting = true;
  }
  if (waiting) return;
  kit = null;
  save.set(KIT_DONE_KEY, true);
  log.info(`${wait.sage.name}: the kit is in`);
}

async function begin(): Promise<void> {
  const gen = generation;
  const stored = storedSage();
  cover();
  setPicking(stored === null);
  const sage = stored ?? (await pickSage());
  // A load while the window was up, or while a step was waiting, means this save's choice is not taken.
  if (!sage || gen !== generation) return;
  setPicking(false);
  if (stored === null) save.set(SAGE_KEY, sage.id);
  // Every load takes the sage home, so that nobody is stuck in a seed. Once settled, one at the other age keeps it (#12).
  const settled = save.get(HOME_DONE_KEY) === true;
  const otherAge = settled && state().age !== sage.age;
  const arrived = (): void => {
    if (!otherAge) save.set(HOME_DONE_KEY, true);
    whenRight(MAKE, uncover);
  };
  cover(sage, settled);
  const go = (): void =>
    bringHome(sage, arrived, uncover, {
      reloadAt: otherAge ? sage.reload : null,
      first: QUICK,
      remake: !settled && flags.has(CHARACTER_FLAG),
    });
  // Link is made as the sage first, so the sage is who arrives. On a new save the change of age on the way does that.
  if (settled) whenRight(MAKE, go);
  else go();
  todo = save.get(WORLD_DONE_KEY) === true ? null : worldFor(sage);
  startKit(sage);
  openWorld();
}

function openWorld(): void {
  if (!todo) return;
  todo = applyWorld(todo);
  if (todo.length > 0) return;
  todo = null;
  save.set(WORLD_DONE_KEY, true);
}

export function start(): void {
  save.loaded.on(() => {
    justLoaded = opening = true;
    generation++;
    todo = null;
    kit = null;
  });
  // From the first frame of the map, before Link can be seen in it.
  frame.on(() => {
    const { mode } = state();
    if (!opening || !justLoaded) return;
    if (!isCovered() && mode === "loading") cover();
    else if (isCovered() && mode === "movie") uncover();
  });
  update.on(() => {
    if (justLoaded && inPlay()) {
      justLoaded = false;
      void begin();
    }
    stepKit();
  });
  mapLoaded.on(openWorld);
}
