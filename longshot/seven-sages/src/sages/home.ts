// Where a sage starts and where a load returns them (#11). A refused request is asked once more after a while of play.
import { after, state } from "longshot/game";
import log from "longshot/log";
import player from "longshot/player";
import world from "longshot/world";
import type { Sage } from "./sages.ts";

/** Seconds of play before a refused request is asked again. */
const RETRY_SECONDS = 9;

interface Answer {
  readonly done: boolean;
  readonly why: string | null;
}

/**
 * Asks once. When it is refused, asks again after RETRY_SECONDS of play, unless Link has changed area meanwhile (then the
 * old place no longer matters). A second refusal is said in the log. Resolves true when it went through.
 */
export async function attempt(what: string, ask: () => Promise<Answer>): Promise<boolean> {
  const first = await ask();
  if (first.done) return true;
  const map = state().map;
  return new Promise<boolean>((resolve) => {
    after(RETRY_SECONDS, async () => {
      if (state().map !== map) return resolve(false);
      const second = await ask();
      if (!second.done) log.warn(`Seven Sages: ${what} was refused twice (${second.why ?? "no reason given"})`);
      resolve(second.done);
    });
  });
}

/** Makes Link the sage's age, then takes him to the sage's home. */
export async function setUp(sage: Sage): Promise<void> {
  const aged = await attempt(`${sage.name} becoming ${sage.age}`, () => player.setAge(sage.age));
  if (!aged) return;
  const home = sage.home;
  if (home === null) {
    log.warn(`Seven Sages: ${sage.name} has no confirmed home, so Link stays where the save put him`);
    return;
  }
  await attempt(`${sage.name} travelling to ${home}`, () => world.travel(home));
}

/** Takes a sage back to their home, once, on a load. */
export async function goHome(sage: Sage): Promise<void> {
  const home = sage.home;
  if (home === null) return;
  await attempt(`${sage.name} going home to ${home}`, () => world.travel(home));
}
