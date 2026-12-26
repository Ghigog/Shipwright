// Spooky Mask: small living enemies keep away from Link while it is worn (#55).
// Skull Mask (#54) is not built: nothing in the API stops an undead enemy noticing Link (see docs/open-questions.md).
import { flags, frame } from "longshot/game";
import player from "longshot/player";
import { enemiesNear } from "../core/area.ts";
import { supports } from "../core/log.ts";
import { metres } from "../core/units.ts";

/** The mask's game name (`PlayerStatus.EquipHeadArmor` holds it), from longshot-src's debug cheats: `inv_mask_spooky`. */
const SPOOKY_MASK = "Armor_Child_Mask_Spooky";
/** The original's flee reach, 400 units (SevenSagesSpookyMask.cpp, FLEE_RADIUS). Measured in 3D here, not in the XZ plane. */
const RADIUS = metres(400);
/** The original's flee speed, 5 units a frame at 20 frames a second: about 3 metres a second. */
const SPEED = 3;
/** Frames between pushes. A velocity write lasts only until the enemy's own update, so it is renewed every few frames. */
const EVERY = 3;
/**
 * Small living enemies that run (ticket #55). Prefixes of `Enemy_*` type names, from flag-names.tsv. Not confirmed as
 * `ActorInfo.type`: a run's log must check each one. Undead (Skull Mask) and bosses are left out.
 */
const SMALL: readonly string[] = [
  "Enemy_Keese", "Enemy_Guay", "Enemy_Tektite", "Enemy_Leever", "Enemy_Spike", "Enemy_Stinger", "Enemy_Bubble_",
  "Enemy_Biri", "Enemy_Bari", "Enemy_Tailpasaran", "Enemy_ShellBlade", "Enemy_BabyDodongo", "Enemy_Dodongo",
  "Enemy_TorchSlug", "Enemy_LikeLike", "Enemy_Octorok", "Enemy_Amos", "Enemy_Floormaster", "Enemy_Shabom",
  "Enemy_Gohma_Larva", "Enemy_Scrub_Mad",
];

/** Read first and cheaply: the enemies are only looked for while the mask is on. */
const wearingSpooky = (): boolean =>
  flags.get("PlayerStatus.IsActiveHeadArmor") === 1 && flags.text("PlayerStatus.EquipHeadArmor") === SPOOKY_MASK;

export function start(): void {
  if (!supports("actors.setVelocity", "the Spooky Mask")) return;
  let count = 0;
  frame.on(() => {
    if (!wearingSpooky()) return;
    count = (count + 1) % EVERY;
    if (count !== 0) return;
    const at = player.state()?.position;
    if (!at) return;
    for (const e of enemiesNear(at, RADIUS)) {
      if (!SMALL.some((p) => e.type.startsWith(p)) || !e.position) continue;
      // Straight away from Link, on the ground plane. Standing on him gives no direction, so it is left alone.
      const dx = e.position.x - at.x;
      const dz = e.position.z - at.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.01) continue;
      // Walls are not checked: a velocity write goes through the enemy's own collision, so it stops at a wall.
      // (Unconfirmed in a game run; if one grinds at a wall, add a world.ray check here.)
      e.actor.setVelocity({ x: (dx / d) * SPEED, y: e.velocity?.y ?? 0, z: (dz / d) * SPEED });
    }
  });
}
