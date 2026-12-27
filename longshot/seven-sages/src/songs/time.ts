// Song of Time: change age anywhere (#30).
import type { Vec3 } from "longshot";
import { mapLoaded, state, update } from "longshot/game";
import player from "longshot/player";
import { say } from "../core/log.ts";
import { meter, setMagic } from "../core/magic.ts";
import { onFreeSong } from "../core/songs.ts";
import { SONG_COST } from "../core/units.ts";

/** The game starts Link at a map's entrance. A move there can be lost while his arrival plays, so it is looked at again. */
const NEAR = 2;
const LOOK_AGAIN = 0.5;
const MOST_TRIES = 6;

/** The place a map shows, whichever age it is for: "HyruleField_Child" and "HyruleField_Adult" are the same field. */
const place = (map: string | null): string => (map ?? "").replace(/_(Child|Adult)$/, "");

/** Once the other age's map is there, puts Link back where he played. A different place has other ground, so there he stays put. */
function returnTo(at: Vec3, from: string): void {
  const loaded = mapLoaded.on(({ map }) => {
    loaded.off();
    if (place(map) !== from) return;
    let tries = 0;
    let wait = 0;
    const watch = update.on(({ dt }) => {
      if (place(state().map) !== from) return watch.off();
      if (state().mode !== "play") return;
      wait -= dt;
      if (wait > 0) return;
      const now = player.state()?.position;
      if (!now) return;
      const there = Math.hypot(now.x - at.x, now.z - at.z) < NEAR;
      // (there at the first look: it may still be the spot he left, so it is looked at once more)
      if ((there && tries > 0) || ++tries > MOST_TRIES) return watch.off();
      if (!there) player.setPosition(at, { exact: true });
      wait = LOOK_AGAIN;
    });
  });
}

export function start(): void {
  onFreeSong("songOfTime", () => {
    // The age can be unknown for a moment, such as on a load; the magic is paid already, so give it back.
    const age = state().age;
    if (!age) return refuse();
    const at = player.state()?.position ?? null;
    const from = place(state().map);
    player.setAge(age === "child" ? "adult" : "child").then(
      (r) => {
        if (!r.done) refuse();
        else if (at) returnTo(at, from);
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
