// Making Link the sage's age and taking him home (#7, #11). The game can refuse either (an event is playing, another travel
// was just made), and says "done" when it has taken the request, not when Link has arrived. So each step is looked at again
// a little later until the game shows it happened.
import { after, mapLoaded, mapLoading, state } from "longshot/game";
import type { Subscription } from "longshot";
import log from "longshot/log";
import player from "longshot/player";
import { save } from "longshot/storage";
import world from "longshot/world";
import { becoming, comingAge } from "./coming.ts";
import type { Age, Sage } from "./sages.ts";

/** Seconds of play in a new place before the first step, so the game's own opening of the place is over. */
const FIRST = 3;
/** Seconds of play between looks. The game takes one travel in 8 seconds. */
const AGAIN = 10;
/** Seconds after a step the game refused. */
const REFUSED = 3;
const MOST_TRIES = 20;
/** Seconds between setting the number for an age and asking for that age, so the number is in before the map loads. */
const NUMBER = 0.5;

let timer: Subscription | null = null;
/** Whether a sage is on the way, so nothing else (the character swap) starts meanwhile. */
export const travelling = (): boolean => timer !== null;
const cancel = (): void => {
  timer?.off();
  timer = null;
};

/**
 * Gets the sage to their age and home, over as many maps and tries as it takes, then calls `done`. With `reloadAt`, Link
 * keeps his age and goes to that place instead (a load at the other age, #12). `first`: the seconds of play before each
 * first step in a place. `remake`: a sage of Link's own age goes to the other age and back first. The game keeps its pause menu
 * figure of Link until his age changes, so without that it would stay Link. `failed` is called instead of `done` when the game never
 * took him there.
 */
export function bringHome(
  sage: Sage,
  done: () => void,
  failed: () => void,
  { reloadAt = null, first = FIRST, remake = false }: { reloadAt?: string | null; first?: number; remake?: boolean } = {},
): void {
  cancel();
  const other: Age = sage.age === "child" ? "adult" : "child";
  let away = remake;
  let tries = 0;
  let arrived = "";
  const arrival = mapLoaded.on(({ map }) => (arrived = map));
  // A load of any save ends this one's journey.
  const loads = save.loaded.on(() => stop());
  // The clock starts again in each new map: the game is busy as a map begins.
  const leaves = mapLoading.on(() => {
    if (timer) wait(first);
  });
  let goal: string | null = null;

  const stop = (): void => {
    cancel();
    for (const s of [arrival, loads, leaves]) s.off();
  };
  const wait = (seconds: number): void => {
    cancel();
    timer = after(seconds, look);
  };
  const ask = async (what: string, request: Promise<{ done: boolean; map: string | null; why: string | null }>) => {
    const asked = tries;
    try {
      const answer = await request;
      if (!answer.done) {
        log.info(`${sage.name}: ${what} not taken yet (${answer.why ?? "no reason"})`);
        if (timer && asked === tries) wait(REFUSED);
      }
      return answer;
    } catch (e) {
      log.warn(`${sage.name}: ${what} failed: ${(e as Error).message}`);
      return null;
    }
  };
  const look = (): void => {
    if (goal !== null && arrived === goal) {
      // (the spot is the home's; a reload place has none of its own yet)
      if (sage.spot && reloadAt === null) player.setPosition(sage.spot);
      stop();
      return done();
    }
    if (state().age === other) away = false;
    const age = away ? other : sage.age;
    const change = reloadAt === null && state().age !== age;
    if (change && comingAge() !== age) {
      becoming(age);
      return wait(NUMBER);
    }
    if (++tries > MOST_TRIES) {
      log.warn(`${sage.name}: could not be taken home; the next load tries again`);
      stop();
      return failed();
    }
    wait(AGAIN);
    if (change) void ask(`becoming ${age}`, player.setAge(age));
    else {
      const place = reloadAt ?? sage.home;
      void ask(`travelling to ${place}`, world.travel(place)).then((answer) => {
        if (answer?.done) goal = answer.map;
      });
    }
  };
  wait(first);
}
