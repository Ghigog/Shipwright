// Conversions from the Ship of Harkinian mod's numbers to the remake's.

/** One full magic meter in the remake. The original's was 48, so original costs scale by 5. */
export const METER = 240;
/** What every song effect costs: half of a single meter (24 of 48 in the original). */
export const SONG_COST = 120;

/** Life is counted in quarter hearts. */
export const HEART = 4;

/** Original distances are in N64 units, about 33 to a metre (adult Link: 60 units, 1.8 m). */
export const metres = (n64Units: number): number => n64Units / 33;
