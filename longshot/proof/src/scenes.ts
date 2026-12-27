// Every scene but item gets and map changes is skipped, by rules.toml. This publishes the switch, and logs each event's name.
import { frame } from "longshot/game";
import { captures, publish } from "longshot/hooks";
import log from "longshot/log";
import settings from "longshot/settings";

/** The game's own bit for "skip every event". 0: nothing is skipped. */
const SKIP = 4;

const seen = new Set<string>();

function apply(): void {
  const skipBits = settings.get("skip_scenes") === false ? 0 : SKIP;
  publish({ skipBits });
  log.info(`SCENE skipBits=${skipBits}`);
}
apply();
settings.changed.on(({ id }) => {
  if (id === "skip_scenes") apply();
});

frame.on(() => {
  for (const { text, values } of captures("scene").records) {
    if (!text || seen.has(text)) continue;
    seen.add(text);
    log.info(`SCENE ${text} (flags ${values[0]})`);
  }
});
