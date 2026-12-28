// What a play test needs, inside the mod itself so the mod list stays short: F3 gives every item, F12 changes age, F4 goes to the
// next place, and each of Link's animations is logged once. All of it is behind the "test_tools" setting. To be off, or gone, in the
// finished mod.
import actors from "longshot/actors";
import input from "longshot/input";
import log from "longshot/log";
import settings from "longshot/settings";
import { supports } from "../core/log.ts";
import { giveKit, nextPlace, switchAge } from "./kit.ts";

export const testing = (): boolean => settings.get("test_tools") !== false;

export function start(): void {
  const seen = new Set<string>();
  if (supports("actors.animated", "testing")) {
    actors.animated.on((e) => {
      if (e.type !== "Player" || seen.has(e.name) || !testing()) return;
      seen.add(e.name);
      log.info(`test animation: ${e.name} (slot ${e.slot})`);
    });
  }
  const bind = (key: "test_kit" | "test_place" | "test_age", run: () => Promise<void>): void => {
    input.action(key).pressed.on(() => {
      if (testing()) run().catch((e: Error) => log.warn(`${key} failed: ${e.message}`));
    });
  };
  bind("test_kit", giveKit);
  bind("test_place", nextPlace);
  bind("test_age", switchAge);
}
