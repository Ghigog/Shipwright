// Sun's Song: temporary hearts (#27).
import actors from "longshot/actors";
import type { Rule } from "longshot";
import { state, update } from "longshot/game";
import player from "longshot/player";
import { damageTaken } from "longshot/rules";
import { save } from "longshot/storage";
import { Box, Icon, h, mount, type Mounted } from "longshot/ui";
import { onFreeSong } from "../core/songs.ts";
import { HEART } from "../core/units.ts";
import { visibleColour } from "../sages/colours.ts";

/**
 * Quarter hearts added to the pool for each heart piece ever found, on top of one full heart. Longshot only knows that
 * number while its own "Heart containers" mod is on; without it the pool is the one full heart.
 */
const PER_PIECE = 1;
const GOLD = "#f5c542";
/** Quarter hearts a hit is taken to be when only its least size is known. One heart is what most enemies deal. */
const USUAL_HIT = HEART;

/** Temporary hearts left, in quarter hearts. Never saved: loading a save empties it. */
let pool = 0;
/** Keeps Link alive through a hit that the pool can cover. */
let cap: Rule | null = null;
let capFor = "";
/** Healed back so far this frame: the game writes it after the frame, so a second hit in the same frame must add to it. */
let healed = { frame: -1, quarters: 0 };
let shown: Mounted | null = null;

/**
 * Hits land on Link's own life and are then healed back from the pool, because a rule that took the pool off a hit would
 * hide how big the hit was. Only a hit that would empty his life but not the pool as well is held to one quarter short.
 */
function guard(): void {
  const life = player.state()?.life ?? 0;
  const want = pool > 0 && life > 0 ? `${life}/${pool}` : "";
  if (want === capFor) return;
  capFor = want;
  const next = want
    ? damageTaken.add({ max: life - 1, last: true, where: { damage: { min: life, max: life + pool - 1 } } })
    : null;
  // (the new one first, so no frame goes without)
  cap?.remove();
  cap = next;
}

function setPool(quarters: number): void {
  pool = Math.max(0, quarters);
  guard();
  show();
}

/** A row of gold hearts while the pool has any. A quarter that is left still shows as a whole heart. */
function show(): void {
  if (pool <= 0) {
    shown?.unmount();
    shown = null;
    return;
  }
  const hearts = Array.from({ length: Math.ceil(pool / HEART) }, (_, i) =>
    h(Icon, { name: "heart", tint: visibleColour() ?? GOLD, key: i }),
  );
  // (the sage is read each time it is drawn; a load empties the pool, so no row outlives its save)
  const row = h(Box, { style: { display: "flex", flexDirection: "row", gap: 2 } }, ...hearts);
  if (shown) shown.update(row);
  else shown = mount(row, { surface: "hud", id: "sun-hearts" });
}

export function start(): void {
  onFreeSong("sunsSong", () => {
    const link = player.state();
    if (!link) return;
    // Recasting sets the pool back to full. It never stacks.
    setPool(HEART + (link.heartPieces ?? 0) * PER_PIECE);
  });
  update.on(() => {
    if (pool > 0) guard();
  });
  actors.damaged.on(
    (hit) => {
      if (pool <= 0) return;
      if (hit.life <= 0) return setPool(0);
      const before = hit.life + hit.amount;
      // A quarter left means the cap may have cut the hit, so its real size is only known to be `before` or more. At one
      // quarter already, every hit is cut to nothing and tells us nothing at all.
      const size = hit.life > 1 ? hit.amount : hit.amount > 0 ? before : USUAL_HIT;
      const absorbed = Math.min(size, pool);
      const now = state().frame;
      // (the cap already spared the part of the hit that isn't in `amount`)
      const back = Math.max(0, before - (size - absorbed) - hit.life);
      healed = { frame: now, quarters: (healed.frame === now ? healed.quarters : 0) + back };
      if (healed.quarters > 0) player.set({ life: hit.life + healed.quarters });
      setPool(pool - absorbed);
    },
    { type: "Player" },
  );
  save.loaded.on(() => setPool(0));
}
