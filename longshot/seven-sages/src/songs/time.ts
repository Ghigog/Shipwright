// Song of Time: change age anywhere (#30).
import { state } from "longshot/game";
import player from "longshot/player";
import { say } from "../core/log.ts";
import { meter, setMagic } from "../core/magic.ts";
import { onFreeSong } from "../core/songs.ts";
import { SONG_COST } from "../core/units.ts";

export function start(): void {
  onFreeSong("songOfTime", () => {
    // The age can be unknown for a moment, such as on a load; the magic is paid already, so give it back.
    const age = state().age;
    if (!age) return refuse();
    player.setAge(age === "child" ? "adult" : "child").then(
      (r) => {
        if (!r.done) refuse();
      },
      () => refuse(),
    );
  });
}

/** The song did nothing, so the magic it cost goes back. */
function refuse(): void {
  const m = meter();
  if (m) setMagic(m.current + SONG_COST);
  say("song-of-time", "The Song of Time didn't work here. Your magic is back.", 4);
}
