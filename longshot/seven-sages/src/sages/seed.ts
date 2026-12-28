// The seed's own sage, for the parts of the mod that act differently in a Seven Sages seed.
import { flags } from "longshot/game";
import { SAGES, type Sage } from "./sages.ts";

/** The sage a Seven Sages seed was made for: the seed adds this flag to the game, and only its being there counts (longshot/clawshot).
 *  Its items are placed for that sage, so no other can be picked. Null without such a seed. */
export const seedSage = (): Sage | null => SAGES.find((s) => flags.exists(`SevenSages.Seed.${s.id}`)) ?? null;
