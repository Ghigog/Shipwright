// Making Link the sage's age and taking him home (#7, #11). The game can refuse either (an event is playing, another travel
// was just made), and says "done" when it has taken the request, not when Link has arrived. So each step is looked at again
// a little later until the game shows it happened.
import { after, mapLoaded, mapLoading, state } from "longshot/game";
import type { Subscription } from "longshot";
import log from "longshot/log";
import player from "longshot/player";
import { save } from "longshot/storage";
import world from "longshot/world";
import type { Sage } from "./sages.ts";

/** Seconds of play in a new place before the first step, so the game's own opening of the place is over. */
const FIRST = 3;
/** Seconds of play between looks. The game takes one travel in 8 seconds. */
const AGAIN = 10;
const MOST_TRIES = 12;

let timer: Subscription | null = null;
const cancel = (): void => {
  timer?.off();
  timer = null;
};

/**
 * Gets the sage to their age and home, over as many maps and tries as it takes, then calls `done`. With `reloadAt`, Link
 * keeps his age and goes to that place instead (a load at the other age, #12).
 */
export function bringHome(sage: Sage, done: () => void, reloadAt: string | null = null): void {
  cancel();
  let tries = 0;
  let arrived = "";
  const arrival = mapLoaded.on(({ map }) => (arrived = map));
  // A load of any save ends this one's journey.
  const loads = save.loaded.on(() => stop());
  // The clock starts again in each new map: the game is busy as a map begins.
  const leaves = mapLoading.on(() => {
    if (timer) wait(FIRST);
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
    try {
      const answer = await request;
      if (!answer.done) log.info(`${sage.name}: ${what} not taken yet (${answer.why ?? "no reason"})`);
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
    if (++tries > MOST_TRIES) {
      log.warn(`${sage.name}: could not be taken home; the next load tries again`);
      return stop();
    }
    wait(AGAIN);
    if (reloadAt === null && state().age !== sage.age) void ask(`becoming ${sage.age}`, player.setAge(sage.age));
    else {
      const place = reloadAt ?? sage.home;
      void ask(`travelling to ${place}`, world.travel(place)).then((answer) => {
        if (answer?.done) goal = answer.map;
      });
    }
  };
  wait(FIRST);
}
