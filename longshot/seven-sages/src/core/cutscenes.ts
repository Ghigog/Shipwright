// Writes the name of each scene the game starts to the log, once, to find the story scenes that still play. Nothing is skipped here:
// the game's own skip bit ends the whole event, and the songs, items and story flags it gives are lost (seen with the owl). The
// scenes are taken out in the seed's event flows instead, which keep the steps that give something.
import { frame } from "longshot/game";
import { captures, sites } from "longshot/hooks";
import log from "longshot/log";

const seen = new Set<string>();

export function start(): void {
  if (!sites().some((s) => s.name === "event.skipName" && s.built)) return;
  frame.on(() => {
    for (const { text } of captures("scene").records) {
      if (!text || seen.has(text)) continue;
      seen.add(text);
      log.info(`scene: ${text}`);
    }
  });
}
