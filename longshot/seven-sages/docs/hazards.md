# Hazards and what protects Link

One rule, for fire, while any fire protector is on: `rules.damageTaken` with `scale: 0`, `target: "Player"`, `damageType: "fire"`.

| Protector | Stops | Status |
| --- | --- | --- |
| Nayru's Love (`PlayerStatus.NayruLoveTime` float above 0) | Fire hits | Built, not seen in game |
| Goron Tunic (`PlayerStatus.EquipArmor` = `Armor_Adult_Goron`) | Fire hits | Built, not seen in game |
| Goron Mask (accessory `Armor_Child_Mask_Goron`, switch `PlayerStatus.IsActiveHeadArmor`) | Fire hits | Built, not seen in game |
| Zora Tunic, Zora Mask | Freezing | Not possible: no ice or freeze damage type |

| Hazard | Handled? | Why |
| --- | --- | --- |
| Fire walls (Fire Temple) | Damage only, if typed fire | The push-back is a collision, and no API turns an actor's collider off. Whether the game types their hit as `fire` is not confirmed. |
| Lava | No | Fire on the ground is a hit with no damage type (`DamageWhere.damageType`), which no rule can match. |
| Heat (Death Mountain) | No | No heat timer or flag in flag-names.tsv or the typings. |
| Drowning | No | No air timer or flag. `LifeDepleted_Drown` exists as a death reason only. |
| Sinking sand | Not protected | As the ticket says. |
| Freezing (ice traps, enemy ice) | No | No ice damage type, and freezing is not a typed hit. |

Notes
- The only hit Longshot has seen typed `fire` in a run is Din's Fire; an enemy's blow or shot came as `body`. So fire enemies and fire walls may still hurt. If the play test shows that, add rules by `where.source` type for the fire enemies.
- `damageType` matches only a hit that has one. A fire hit with no type (a fall, fire on the ground) is never stopped.
- Protection changes only when a rule is added or removed. A save load or the title screen removes it.
- Worn items come from `src/items/worn.ts`: `items.equipmentChanged`, read from the flags on load.

Tickets
- #42 (Nayru's Love releases the meter early): not built. No doc says the remake blocks magic during the shield, and no flag shows the magic state. Our writes to `PlayerStatus.MP` already land (`src/core/magic.ts`). Needs the game.
- #48 and the Gerudo Mask (#56): not built. The locked door is `Obj_DoorChainLock_A_01` (small key) and `_A_02` (boss key), from the clawshot data. No flag or call says whether one is open, and no call opens one.
- #53 (Keaton Mask): not built. A price rule sets an absolute price, and no call reads a shop's own price, so half cannot be set. Rupee and heal rules can't be limited to enemy, pot and grass drops.
- #52 and #56 Zora parts: not possible, see above.

Names: `Armor_Child_Mask_Goron`, `Armor_Child_Mask_Zora`, `Armor_Child_Mask_Gerudo`, `Armor_Child_Mask_Keaton` (longshot-src travel.rs, INVENTORY_ITEMS).
