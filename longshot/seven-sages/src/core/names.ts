// The remake's own names for things, in one place. Where a name comes from is noted, because the game has no list.

/** Actor files, matched on `ActorInfo.file` (which has suffixes like `_A_01`). Names: Clawshot's location data. */
export const TORCH = /^Obj_CandleStick/;
export const TIME_BLOCK = /^Obj_SongOfTimeBlock/;
export const GOSSIP_STONE = /^Obj_GossipStone/;
/** Who waits for Saria's Song. Mido's and Darunia's files are read from flag-names.tsv only, the Skull Kid's is a guess. */
export const KNOWS_SARIA = /Kokiri_Mido|Goron_Darunia|Skull_?Kid/i;

export const MAGIC_FLAG = "PlayerStatus.MP";
export const MAGIC_MAX_FLAG = "PlayerStatus.MPMax";

/** Enemies are `Enemy_*` by type. Bosses and arena fights must never be frozen or shoved. */
export const isEnemy = (type: string): boolean => type.startsWith("Enemy_");
export const isBoss = (type: string): boolean => /(^Boss_|DungeonBoss|MiddleBoss|DarkLink|Ganon)/.test(type);

/** OoT Character Select's own flags (its mods/build.py and mods/field_swap.py); the game has them only with that mod on. The
 *  number of the chosen character, kept in the save, and the switch that swaps Link in the field as the - menu closes. */
export const CHARACTER_FLAG = "CharacterMenu_SelectedCharacter";
export const CHARACTER_SWAP_FLAG = "CharacterMenu_FieldSwapPending";
