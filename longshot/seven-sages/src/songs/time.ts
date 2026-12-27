// Song of Time: change age anywhere (#30).
import type { Vec3 } from "longshot";
import { frame, mapLoaded, state, update } from "longshot/game";
import player from "longshot/player";
import { save } from "longshot/storage";
import { say } from "../core/log.ts";
import { meter, setMagic } from "../core/magic.ts";
import { onFreeSong } from "../core/songs.ts";
import { SONG_COST } from "../core/units.ts";
import { whenRight } from "../sages/character.ts";
import { becoming } from "../sages/coming.ts";
import { cover, uncover } from "../sages/cover.ts";
import { SAGES } from "../sages/sages.ts";

/** The game starts Link at a map's entrance. A move there can be lost while his arrival plays, so it is looked at again. */
const NEAR = 2;
const LOOK_AGAIN = 0.5;
const MOST_TRIES = 6;
/** Real seconds the dark takes to come (cover.ts), before the game starts to change the age. */
const DARK = 0.35;
/** The longest real seconds the player waits in the dark for the character of the new age. */
const MADE = 12;
/** A scene of the game's own can start in the new age, such as Sheik at the Forest Temple. After these real seconds of it, it is shown. */
const SCENE = 2;

/** The place a map shows, whichever age it is for: "HyruleField_Child" and "HyruleField_Adult" are the same field. */
const place = (map: string | null): string => (map ?? "").replace(/_(Child|Adult)$/, "");

/** Shows the picture again once Link looks as he should at this age. */
const arrived = (): void => whenRight(MADE, uncover);

/** Once the other age's map is there, puts Link back where he played. A different place has other ground, so there he stays put. */
function returnTo(at: Vec3 | null, from: string): void {
  const loaded = mapLoaded.on(({ map }) => {
    loaded.off();
    const back = place(map) === from ? at : null;
    let tries = 0;
    let wait = 0;
    let scene = 0;
    // (real time: a scene can hold the game's own back)
    const scenes = frame.on(({ dt }) => {
      scene = state().mode === "movie" ? scene + dt : 0;
      if (scene < SCENE) return;
      scenes.off();
      watch.off();
      uncover();
    });
    const watch = update.on(({ dt }) => {
      const end = (): void => {
        scenes.off();
        watch.off();
        arrived();
      };
      if (place(state().map) !== place(map)) return end();
      if (state().mode !== "play") return;
      wait -= dt;
      if (wait > 0) return;
      const now = player.state()?.position;
      if (!now) return;
      if (!back) return end();
      const there = Math.hypot(now.x - back.x, now.z - back.z) < NEAR;
      // (there at the first look: it may still be the spot he left, so it is looked at once more)
      if ((there && tries > 0) || ++tries > MOST_TRIES) return end();
      if (!there) player.setPosition(back, { exact: true });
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
    // The dark comes first, so neither Link walking off nor his arrival is seen.
    cover(SAGES.find((s) => s.id === save.get("sage")) ?? null);
    // (the number for the new age is in by then too)
    const other = age === "child" ? "adult" : "child";
    becoming(other);
    let dark = 0;
    const wait = frame.on(({ dt }) => {
      if ((dark += dt) < DARK) return;
      wait.off();
      player.setAge(other).then(
        (r) => {
          if (r.done) returnTo(at, from);
          else refuse();
        },
        () => refuse(),
      );
    });
  });
}

/** The song did nothing, so the magic it cost goes back. */
function refuse(): void {
  const { age } = state();
  if (age) becoming(age);
  uncover();
  const m = meter();
  if (m) setMagic(m.current + SONG_COST);
  say("song-of-time", "The Song of Time didn't work here. Your magic is back.", 4);
}
