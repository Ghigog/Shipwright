// Scenes the mod skips, by the game's own event names. Longshot tells the event's script it was skipped, as the player's own skip
// does, and an event with no answer to that can leave the game waiting. So each name here must first have been seen to skip
// cleanly in the game; the names are the game's files in Event/EventFlow.
import rules from "longshot/rules";
import settings from "longshot/settings";
import log from "longshot/log";
import { supports } from "./log.ts";

/** Not seen in the game yet, any of them. */
export const SCENES: readonly string[] = [
  // Kaepora Gaebora's talk on the way into Hyrule Field.
  "Dm_HrlField_0005",
  // The scene after a song that is played freely: Saria answers hers from the forest.
  "Dm_SY_Ocarina_SariaSong",
];

export function start(): void {
  let held: { remove(): void }[] = [];
  const apply = (): void => {
    for (const r of held) r.remove();
    held = [];
    if (settings.get("skip_cutscenes") === false) return;
    if (!supports("rules.skips.add", "skipping cutscenes")) return;
    for (const event of SCENES) {
      try {
        held.push(rules.skips.add({ event }));
      } catch (e) {
        log.warn(`cutscenes: ${event} can't be skipped: ${(e as Error).message}`);
      }
    }
  };
  apply();
  settings.changed.on(({ id }) => {
    if (id === "skip_cutscenes") apply();
  });
}
