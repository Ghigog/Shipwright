# Seven Sages preset: verdict on every setting

Source: `soh/assets/custom/presets/Rando Seed Settings - Seven Sages.json` (Shipwright HEAD), 65 settings.
Clawshot is the upstream at the commit in `UPSTREAM`. Values are the original's stored values; the label is SoH's own option list.

Verdicts: **matched** (a Clawshot option does the same, passed by the wrapper), **partial** (Clawshot does part of it),
**missing** (no Clawshot option; listed, not passed), **not needed** (the value is off or already Clawshot's default).

## Changes made so that it generates

No original setting was dropped or changed. Two things differ from a plain translation:

- **Added `--shuffle Gift`** (NPC gifts, songs, cutscene and boss rewards). Without it the songs cannot be shuffled and
  the excluded checks keep their vanilla items, which Clawshot refuses. It also meets the original's songs anywhere.
- **Patched Clawshot** (`patches/`, see README): the excluded Darunia's gift may move and so holds junk, and the
  exclusion check matches what the seed really shuffles.

Count: matched 14, partial 3, missing 42, not needed 6.

| Setting | Value | Verdict | Clawshot | Note |
| --- | --- | --- | --- | --- |
| `100GSHint` | 1 | missing | - | Gold Skulltula hint per count; Clawshot has one hint setting (`--hints`), not per-count hints |
| `10GSHint` | 1 | missing | - | as 100GSHint |
| `20GSHint` | 1 | missing | - | as 100GSHint |
| `30GSHint` | 1 | missing | - | as 100GSHint |
| `40GSHint` | 1 | missing | - | as 100GSHint |
| `50GSHint` | 1 | missing | - | as 100GSHint |
| `BigPoeTargetCount` | 1 | matched | `--big-poe-count 1` | experimental; count 1 passed on Longshot 3.2.0 with the native bottle reward |
| `BiggoronHint` | 1 | missing | - | NPC hint toggle; Clawshot has none |
| `BlueFireArrows` | 1 | missing | - | not in Clawshot (ticket 18) |
| `BombchuBag` | 1 | missing | - | not in Clawshot; Bombchu Bag is not a start either |
| `BossKeysanity` | 2 | matched | `--dungeon-items own_dungeon` (default) | Own Dungeon is Clawshot's default; not passed beyond the explicit flag |
| `ClosedForest` | 2 | matched | `--forest open` | Off in the original = exit and Mido both open; Clawshot's `open` is the same |
| `CompleteMaskQuest` | 0 | not needed | default `complete_mask_quest = false` | Vanilla mask quest is Clawshot's default |
| `CuccosToReturn` | 1 | missing | - | no Clawshot option |
| `DampeHint` | 1 | missing | - | NPC hint toggle; Clawshot has none |
| `DoorOfTime` | 2 | matched | `--door-of-time open` | needs songs to be able to move (`Gift`), so the return kit can get Saria's Song |
| `EnableBombchuDrops` | 1 | missing | - | no Clawshot option |
| `FortressCarpenters` | 1 | matched | `--gerudo-fortress fast` | experimental; one rescue, passed on Longshot 3.2.0 |
| `FrogsHint` | 1 | missing | - | NPC hint toggle; Clawshot has none |
| `FullWallets` | 1 | partial | `--starting-full-wallet` | Clawshot fills the selected wallet on New Game only; the original fills every wallet |
| `GanonTrial` | 0 | not needed | default `--trials-count 6` | not decoded against SoH's label; Clawshot's default keeps the six trials |
| `GregHint` | 1 | missing | - | NPC hint toggle; Clawshot has none |
| `HBAHint` | 1 | missing | - | NPC hint toggle; Clawshot has none |
| `IncludeTycoonWallet` | 1 | missing | - | not in Clawshot (ticket 18) |
| `Keysanity` | 2 | matched | `--dungeon-items own_dungeon` (default) | Own Dungeon is the default; `anywhere` is a different setting. While `[start_keys]` is on, six dungeons' keys are held from the start instead |
| `LinksPocket` | 3 | missing | - | no Clawshot option |
| `GbkRewardCount` | 7 | missing | - | Ganon's boss key reward count; Clawshot has no such setting (ticket 18) |
| `MalonHint` | 1 | missing | - | NPC hint toggle; Clawshot has none |
| `NpcHints` | 1 | missing | - | NPC hints: Clawshot's `--hints` is for Gossip Stones only |
| `MerchantText` | 1 | missing | - | no Clawshot option |
| `RainbowBridge` | 8 | missing | - | value 8 is `Greg`; Clawshot's `--bridge` has vanilla, stones, medallions, rewards and tokens only |
| `SariaHint` | 1 | missing | - | NPC hint toggle; Clawshot has none |
| `ScrubsFixedPrice` | 2 | matched | `--scrub-price 10` | index 2 of 0..995 step 5 is 10 rupees; with ScrubsPrices Fixed |
| `ScrubsPrices` | 3 | matched | `--scrub-prices fixed` | Clawshot applies it to one-time sales and the summoned scrub only |
| `SheikLAHint` | 0 | not needed | - | 0 = off; Clawshot has no Light Arrows hint to turn off |
| `ShopsanityCount` | 4 | matched | `--shop-slots 4` | first 4 shelves per ordinary shop |
| `ShopsanityPrices` | 2 | missing | - | Balanced has no match: Clawshot offers `vanilla` or `affordable` (10) only |
| `Shopsanity` | 1 | matched | `--shuffle Shop` | Specific Count, with `--shop-slots 4` |
| `ShuffleDungeonReward` | 0 | not needed | default `--dungeon-rewards` off | Vanilla |
| `ShuffleDungeonsEntrances` | 1 | partial | not passed | Clawshot's `--dungeon-entrances paired` covers Forest and Fire only; passing it would undercount |
| `ShuffleCrates` | 3 | missing | - | not in Clawshot (ticket 18) |
| `ShuffleGanonBossKey` | 8 | missing | - | value 8 is Trigger-Rewards; Clawshot has no Ganon boss key setting (ticket 18) |
| `ShuffleGerudoToken` | 1 | missing | - | Gerudo Membership Card shuffle; not in Clawshot |
| `ShuffleGrass` | 3 | missing | - | not in Clawshot (ticket 18) |
| `ShuffleKeyRings` | 2 | missing | - | key rings: not in Clawshot (ticket 18) |
| `ShuffleKeyRingsRandomCount` | 8 | missing | - | key rings: not in Clawshot (ticket 18) |
| `ShuffleKokiriSword` | 1 | missing | - | not a Clawshot shuffle type |
| `ShuffleMasterSword` | 1 | matched | `--shuffle-master-sword` | experimental; needs `--logic free_time_travel=true`, which the wrapper passes |
| `ShuffleMerchants` | 1 | missing | - | Bean Merchant only; Clawshot's `--expensive-merchants shuffle` covers Medigoron, Granny and the carpet seller, a different set |
| `ShuffleOcarinas` | 1 | missing | - | no Clawshot ocarina shuffle option |
| `ShufflePots` | 3 | missing | - | not in Clawshot (ticket 18) |
| `ShuffleScrubs` | 2 | partial | `--shuffle Scrub` | Clawshot shuffles the four one-time scrub families only; repeat sales stay put |
| `ShuffleSongs` | 3 | matched | `--shuffle Gift --songs anywhere` | forced for Seven Sages; `--songs` alone moves nothing, songs move with the `Gift` shuffle |
| `ShuffleTokens` | 3 | matched | `--shuffle Token` | all 100 Gold Skulltulas; needs Chest, which is on |
| `ShuffleWeirdEgg` | 2 | missing | - | Clawshot's trade shuffle is child Cucco/Letter only |
| `StartingAge` | 1 | matched | `sages.toml`, `patches/0004` | each sage's own age, as the original does (ticket 20) |
| `TieredChestPlacement` | 1 | missing | - | no Clawshot option |
| `SkipEponaRace` | 1 | missing | - | no Clawshot option |
| `SkipScarecrowsSong` | 1 | missing | - | no Clawshot option |
| `StartingMapsCompasses` | 5 | missing | - | starting maps and compasses: not in Clawshot (ticket 18) |
| `StartingOcarina` | 0 | not needed | - | 0 = off; each sage's kit gives its own ocarina |
| `StartingZeldasLetter` | 1 | matched | `[forced] mod_items` | trade items are refused as Clawshot starts, so the mod gives it |
| `StartingZeldasLullaby` | 0 | not needed | - | 0 = off; Zelda's kit gives the lullaby |
| `SunlightArrows` | 1 | missing | - | not in Clawshot (ticket 18) |
| `ZorasFountain` | 1 | missing | - | value 1 is `Closed as child`; Clawshot's `zora_fountain` logic setting cannot be overridden (not in its override list) |

Only Clawshot's own options appear in the wrapper. A `matched` line still depends on the experimental flags noted above.
