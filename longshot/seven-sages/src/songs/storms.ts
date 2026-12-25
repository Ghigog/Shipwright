// Song of Storms: refills the magic meter slowly (#24).
import { drip } from "../core/timers.ts";
import { meter, setMagic } from "../core/magic.ts";
import { onFreeSong } from "../core/songs.ts";

/** Seconds a full refill takes. */
const SECONDS = 20;

const refill = drip((amount) => {
  const m = meter();
  if (!m || m.current >= m.max) return refill.stop();
  setMagic(m.current + amount);
});

export function start(): void {
  onFreeSong("songOfStorms", () => {
    const m = meter();
    if (m) refill.start(m.max, SECONDS);
  });
}
