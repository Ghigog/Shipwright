// Skips the game's scenes, the way the game's own skip-all does: rules.toml sets its bit on each event by name, and this publishes
// the switch. (Longshot's rules.skips takes the names but the scenes still play, seen in the game.) A scene can also give an item
// or move the story on, so item gets, map changes and songs are left alone.
import { frame } from "longshot/game";
import { captures, publish, sites } from "longshot/hooks";
import log from "longshot/log";
import settings from "longshot/settings";

/** The game's own bit for "skip every event". */
const SKIP = 4;

const seen = new Set<string>();

export function start(): void {
  if (!sites().some((s) => s.name === "event.skipName" && s.built)) {
    log.warn("cutscenes: this build of the game lacks event.skipName, so they play");
    return;
  }
  const apply = (): void => publish({ skipBits: settings.get("skip_cutscenes") === false ? 0 : SKIP });
  apply();
  settings.changed.on(({ id }) => {
    if (id === "skip_cutscenes") apply();
  });
  // Each name once, so that a scene that goes wrong can be found.
  frame.on(() => {
    for (const { text, values } of captures("scene").records) {
      if (!text || seen.has(text)) continue;
      seen.add(text);
      log.info(`scene: ${text}${(Number(values[0]) & SKIP) !== 0 ? ", skipped" : ""}`);
    }
  });
}
