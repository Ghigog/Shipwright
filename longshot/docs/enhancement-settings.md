# Seven Sages enhancement preset: what the remake needs (ticket 6)

Source: `soh/assets/custom/presets/Enhancements - Seven Sages.json` (124 entries, including `gRandoEnhancements`, which is null).

## Summary

1. Totals (124 entries): 0 in the remake, 3 Longshot has it, 2 Clawshot has it, 7 worth building, 29 not needed, 83 unknown.
2. Worth building, best first, all through `rules.skips.add({ event })`: SkipCutscene.Entrances, SkipCutscene.QuickBossDeaths, SkipCutscene.BossIntro, SkipCutscene.OnePoint, SkipCutscene.LearnSong, SkipCutscene.Story, SkipTowerEscape. Each needs its event names found first. Limit (longshot.d.ts, `rules.skips`, around line 8151): skip only events a run has shown to skip cleanly, because an event with no skip branch may leave the game waiting. No event names are known yet, one-point camera cuts may not be events at all, and none of the seven has a ticket yet.
3. Longshot already has the text ones: TextSpeed and SlowTextSpeed (built-in `text` mod), and WidescreenActorCulling (built-in `widescreen` mod, culling not checked).
4. The big gap is the 83 unknowns. They need a look in game; the remake's published changes do not cover them.
5. Ticket 59 applies in principle, because FastDrops and FastBottles are quick-pickup settings here and the original's pickup-animation skip exists. Whether the remake shows a pickup animation a script could shorten is unknown (details below).

## How to read the table

- **Setting**: the key path inside the preset's `blocks.enhancements`.
- **What it does**: the menu label and tooltip from the source (`soh/soh/SohGui/SohMenuEnhancements.cpp` and the other menu files), in plain words. "No tooltip" means the menu shows only the label.
- **Verdict**: one of "in the remake", "Longshot has it", "Clawshot has it", "worth building", "not needed", "unknown".
- **Why**: the reason for the verdict. Names are the exact Longshot or Clawshot names checked: `text` mod (text speed and size), `widescreen` mod, `rules.skips.add({ event })` (longshot.d.ts, `rules.skips`), `fast_start.toml` `[setting.intro]` and `[setting.kaepora]`, and `app/settings.toml` `[fast_start]`.
- "Not needed" covers N64 fixes, co-op, debugging and settings that the preset has off. Preset values of 0 were checked against each setting's widget: checkboxes are off at 0, and the one slider at 0 (ForgeTime) is not off.

## Remake evidence

Only one web source was used: [allthings.how, Ocarina of Time remake gameplay changes](https://allthings.how/ocarina-of-time-remake-every-new-gameplay-change-on-switch-2/), retrieved 2026-12-23. It confirms jump, dive, swim and dash changes, one-press item switching without the pause menu, continuous time, and fully voiced cutscenes. It says nothing about skipping cutscenes, text speed, climbing or block-push speed, pickup animations, Bunny Hood, or quick pickups. So no row gets "in the remake" on evidence, and the item-switch change is only a lead for `DpadEquips` (marked unknown).

## Ticket 59: quick pickups

`FastDrops` and `FastBottles` are the quick-pickup settings here. They skip the pickup message only: "Skip Consumable Item Pickup Messages" and "Skip Bottle Pickup Messages" (`soh/soh/SohGui/SohMenuEnhancements.cpp`, lines 476 and 479). They do not shorten the animation.

The original's pickup-animation skip is `TimeSavers.SkipGetItemAnimation`. It is a randomizer setting (`soh/soh/SohGui/SohMenuRandomizer.cpp`, line 803; modes in `soh/soh/Enhancements/enhancementTypes.h`), it applies only when the randomizer is running (`IS_RANDO` in `soh/soh/Enhancements/randomizer/hook_handlers.cpp`, around line 442), and its default is `SGIA_JUNK`, so only junk items skip the animation. So ticket 59 applies in principle.

What is unknown is whether the remake shows a pickup animation a script could shorten. Nothing in the remake's published changes says so. `items.grant` can ask the game's pickup window to show the item (`GrantOptions`, longshot.d.ts around line 3356). That request is best effort, and the window's timing is not confirmed to match the game's own pickup, so do not assume it is the same. If a quick-pickup option turns up in game, keep the full animation for Heart Containers and Double Defense, and reopen the ticket with an in-game check that settles whether the option exists and how long its animation runs.

## Table

| Setting | What it does | Verdict | Why |
|---|---|---|---|
| gCheats.EasyFrameAdvance | Menu label "Easy Frame Advancing with Pause": steps a paused game one frame at a time. | not needed | Debugging aid. |
| gEnhancements.AdultMasks | "Masks Equippable as Adult": masks can be equipped normally from the pause menu as adult. | not needed | The preset has it off (0, checkbox). |
| gEnhancements.AssignableTunicsAndBoots | "Assignable Shields, Tunics and Boots": equip shields, tunics and boots to C-buttons or the D-pad. | unknown | Needs a look in game to see whether the remake has button assignment for them. |
| gEnhancements.Autosave | "Autosave": saves every 3 minutes and when soft-resetting. The timed save waits while the game is paused or in a cutscene. The soft-reset save does not run in cutscene maps such as the Chamber of Sages. | unknown | Check in game whether the remake autosaves. Longshot's `save-slots` mod covers slots, not autosave. |
| gEnhancements.BetterAmmoRendering | "Better Ammo Rendering in Pause Menu": pause menu ammo counts stay correct wherever the items sit in the inventory. | unknown | Display fix for the original. Whether the remake has this problem is not checked. |
| gEnhancements.BetterBombchuShopping | Menu label "Better Bombchu Shopping", no tooltip. The code replaces the bombchu shop's description and prompt text. | unknown | Check the shop in game. The menu disables it in randomizer saves. |
| gEnhancements.BetterFarore | "Better Farore's Wind": Farore's Wind persists between ages, gives child and adult separate points, and works in more places. | unknown | Check in game against the remake's Farore's Wind. |
| gEnhancements.BetterOwl | "Better Owl": the default answer to Kaepora Gaebora is always that you understood what he said. | unknown | Check in game whether the remake's owl already does this. Clawshot's `fast_start.kaepora` only skips owl introductions, which is a different setting. |
| gEnhancements.BombchuRemoteDetonate | "Bombchu Remote Detonation": Z-target a deployed bombchu and press B to detonate it from any range, with or without a sword equipped. | unknown | Check in game. |
| gEnhancements.BombchusOOB | "Bombchus Out of Bounds": bombchus can explode out of bounds, similar to GameCube and Wii VC. | not needed | Glitch use, not a feature for the remake. |
| gEnhancements.ChestSizeAndTextureMatchContents | "Containers Match Contents", no tooltip: chest size and texture show what is inside. A sub-option, "Containers of Agony", ties this to the Stone of Agony. | unknown | Needs a look in game. Longshot's `item` and `place` content calls could change a chest's look, not tested. |
| gEnhancements.ClimbSpeed | "Vine/Ladder Climb Speed +%d": adds to climbing speed (preset value 3). | unknown | `player.setSpeedRate` covers walk, run, sprint and swim only (longshot.d.ts), so climbing needs a look. |
| gEnhancements.CrawlSpeed | "Crawl Speed %dx" (preset value 2). | unknown | Same as ClimbSpeed: `setSpeedRate` does not list crawling. |
| gEnhancements.CreditsFix | "Fix Credits Timing (PAL)": extends some credits scenes so the music lines up with the visuals. PAL only. | not needed | Credits fix for the original. |
| gEnhancements.CuccosToReturn | "Cuccos Needed By Anju: %d" (preset value 1): how many cuccos Anju needs before she gives a bottle. | unknown | Check in game. |
| gEnhancements.CustomizeFishing | "Customize Behavior" for fishing: turns changes to fishing behaviour on or off. | unknown | Check fishing in game. |
| gEnhancements.CustomizeFrogsOcarinaGame | "Customize Behavior" for the frogs' ocarina game: turns changes to its behaviour on or off. | unknown | Check in game. |
| gEnhancements.CustomizeOcarinaGame | "Customize Behavior" for the Lost Woods ocarina game: turns changes to its behaviour on or off. | unknown | Check in game. |
| gEnhancements.DampeAllNight | "Dampe Appears All Night": Dampe appears any time during the night, not just his usual hours. | unknown | Check in game. |
| gEnhancements.DampeWin | "Always Win Dampe Digging Game": always win the Heart Piece or Purple Rupee on the first dig. In a randomizer file it defaults on if never changed. | unknown | Check in game. |
| gEnhancements.DayGravePull | "Pull Grave During the Day": lets graves be pulled as child during the day. | unknown | Check in game. |
| gEnhancements.DekuNutUpgradeFix | "Fix Deku Nut Upgrade": stops the Forest Stage Deku Nut upgrade from becoming unobtainable after the Poacher's Saw. | not needed | Fix for an original bug. |
| gEnhancements.DisableCritWiggle | "Disable Crit Wiggle": turns off the camera wiggle at low health. | unknown | Cosmetic. Check in game. |
| gEnhancements.DisableFirstPersonChus | "Prevent Bombchus Forcing First-Person": bombchus do not force the camera into first person when released. | unknown | Check in game. |
| gEnhancements.DisableLOD | "Disable LOD": turns off level-of-detail, so models always use their higher-poly variants at any distance. | unknown | Rendering option. Longshot's graphics settings may cover it; not checked. |
| gEnhancements.DpadEquips | "Equip Items on Dpad": equip items and equipment from the D-pad. With "D-pad on Pause Screen", hold C-Up to equip instead of navigating. | unknown | The remake lets you switch items with one press, without the pause menu (allthings.how, https://allthings.how/ocarina-of-time-remake-every-new-gameplay-change-on-switch-2/). Check in game whether that is the same thing. |
| gEnhancements.DpadNoDropOcarinaInput | "Prevent Dropped Ocarina Inputs": stops inputs being dropped when the Ocarina is played too quickly. | unknown | Check with the D-pad in game. Clawshot's `always.dpad` only makes the D-pad present from the start. |
| gEnhancements.DynamicWalletIcon | "Dynamic Wallet Icon": the wallet icon changes to match the wallet size you have. | unknown | Cosmetic. Check in game. |
| gEnhancements.EarlyEyeballFrog | "Early Eyeball Frog": restores an NTSC 1.0/1.1 bug that lets you get the eyeball frog from King Zora instead of the Zora Tunic by holding Shield. | unknown | Check in game. |
| gEnhancements.EnemySpawnsOverWaterboxes | "Fix Enemies not Spawning Near Water": respawning enemies such as Stalchildren appear on land near water. Fixes a calculation that treated water under ground as above it. | unknown | Check in game. |
| gEnhancements.EquipmentCanBeRemoved | "Equipment Toggle": equipment can be removed by toggling it on or off on the equipment subscreen. | unknown | Check in game. |
| gEnhancements.ExtendedCullingExcludeGlitchActors | "Cull Glitch Useful Actors", no tooltip. It sits with the culling options. | unknown | Only the label is known. What it changes is not confirmed. |
| gEnhancements.FastBoomerang | "Instant Boomerang Recall": press the boomerang's item button while it is in the air to recall it at once. | unknown | Check in game. |
| gEnhancements.FastBottles | "Skip Bottle Pickup Messages": skips the pickup message for bottle swipes. It does not shorten an animation. It also removes the "you got Blue Fire!" hold-up when scooping a flame (`SevenSagesBlueFire.cpp` comment). | unknown | Quick-pickup setting here, but message only. See Ticket 59. |
| gEnhancements.FastChests | "Fast Chests": Link always kicks the chest open instead of doing the longer chest animation for major items. | unknown | Check in game. The randomizer code also forces this on when Skip Get Item Animations is on (`hook_handlers.cpp`, around line 1074). Relevant to ticket 59. |
| gEnhancements.FastDrops | "Skip Consumable Item Pickup Messages": skips the pickup message for new consumable items. | unknown | Quick-pickup setting here, but message only. See Ticket 59. |
| gEnhancements.FastFarores | "Faster Magic Spells": greatly shortens the cast time of Din's Fire, Farore's Wind and Nayru's Love. | unknown | Check in game. |
| gEnhancements.FastOcarinaPlayback | "Fast Ocarina Playback": skips the playback step when you play a song. | unknown | Check in game. |
| gEnhancements.FasterBlockPush | "Block Pushing Speed +%d" (preset value 5): adds to block-pushing speed. | unknown | `setSpeedRate` does not list block pushing. Check in game. |
| gEnhancements.FasterHeavyBlockLift | "Faster Heavy Block Lift": speeds up lifting Silver Rocks and Obelisks. | unknown | Check in game. |
| gEnhancements.FasterRupeeAccumulator | "Faster Rupee Accumulator": the wallet fills and empties faster when you gain or lose money. | unknown | Longshot's `rules.rupees` changes rupee amounts, not counting speed. Check in game. |
| gEnhancements.FileSelectMoreInfo | "More Info in File Select": shows the items you have collected on the file select screen, as in the N64 randomizer. | unknown | Check in game. |
| gEnhancements.FishNeverEscape | "Fish never Escape": once a hook is set, the fish never lets go while being reeled in. | unknown | Check fishing in game. |
| gEnhancements.FixBrokenGiantsKnife | "Fix Broken Giant's Knife Bug", no tooltip. | not needed | Fix for an original bug. |
| gEnhancements.FixDampeGoingBackwards | "Fix Dampé Going Backwards": stops Dampé walking backwards in certain situations. | not needed | Fix for an original bug. |
| gEnhancements.FixDaruniaDanceSpeed | "Fix Darunia Dancing too Fast": makes Darunia dance to the beat of Saria's Song. | not needed | Fix for an original bug. |
| gEnhancements.FixDungeonMinimapIcon | "Fix Dungeon Entrances": removes the dungeon entrance icon at the top-left when no dungeon is on the current map. | not needed | Fix for an original bug. |
| gEnhancements.FixFloorSwitches | "Fix Raised Floor Switches": lowers the two raised floor switches (Forest Temple basement, top of Fire Temple) so they are easier to hit. | not needed | Fix for an original bug. |
| gEnhancements.FixHammerHand | "Fix Hand Holding Hammer": fixes adult Link's backwards left hand when holding the Megaton Hammer. | not needed | Fix for an original bug. |
| gEnhancements.FixKokiriForestQuestStage | "Fix Kokiri Forest Quest State": makes the Kokiri animations match their text after Zelda's Letter is received before the Kokiri Emerald. | not needed | Fix for an original bug. The preset key is misspelled: the code reads `FixKokiriForestQuestState`, so this entry does nothing as written. |
| gEnhancements.FixMenuLR | "Fix L&R Pause Menu": makes the L and R buttons in the pause menu the same colour. | not needed | Fix for an original bug. |
| gEnhancements.FixSawSoftlock | "Fix Poacher's Saw Softlock", no tooltip. Disabled when Skip Text is on. | not needed | Fix for an original softlock. |
| gEnhancements.FixTexturesOOB | "Fix Out of Bounds Textures": applies authentic graphics patches so textures seen out of bounds are fixed. | not needed | Fix for an original glitch. |
| gEnhancements.FixVineFall | "Fix Falling from Vine Edges": stops Link falling off climbable surfaces at once when climbing on the edges. | not needed | Fix for an original bug. |
| gEnhancements.FixZoraHintDialogue | "Fix Zora Hint Dialogue": a Zora's hint about Ruto's Letter happens before King Zora is moved, as it should. | not needed | Fix for an original bug. |
| gEnhancements.ForgeTime | "Biggoron Forge Time: %d days" (slider 0 to 3, default 3): days Biggoron takes to forge the Biggoron's Sword. | unknown | The preset sets 0 days, so the forge wait is off and the sword is ready at once. Check whether the remake has a forge wait to shorten. |
| gEnhancements.FrogsModifyFailTime | "Modify Note Timer: %dx" for the frogs' song game (preset value 2), no tooltip. | unknown | Check in game. |
| gEnhancements.GerudoWarriorClothingFix | "Fix Gerudo Warrior's Clothing Colors": her clothes no longer change colour when you change Link's tunic or use bombs in front of her. | not needed | Fix for an original bug. |
| gEnhancements.GoronPot | "Always Win Goron Pot": always get the Heart Piece or Purple Rupee from the spinning Goron pot. | unknown | Check in game. |
| gEnhancements.GravediggingTourFix | "Fix the Gravedigging Tour Glitch", no tooltip. | not needed | Fix for an original glitch. |
| gEnhancements.GuaranteeFishingBite | "Guarantee Bite": when the line is stable, the bite is guaranteed. Otherwise the default logic applies. | unknown | Check fishing in game. |
| gEnhancements.HoverFishing | "Fish while Hovering": restores an NTSC 1.0 bug that allows casting the fishing rod while using the Hover Boots. | unknown | Check fishing in game. |
| gEnhancements.IncludeHeldInputsBufferWindow | "Include Held Inputs at the Start of Pause Buffer Input Window": counts inputs held before the buffer window, which can re-trigger some inputs, such as Z-targeting. | unknown | Input timing. Check in game. |
| gEnhancements.InjectItemCounts.GoldSkulltula | "Gold Skulltula Tokens" (checkbox, no tooltip): adds your running count to the pickup text. | unknown | Changes the text only, not the pickup. Check in game. |
| gEnhancements.InjectItemCounts.HeartContainer | "Heart Containers" (checkbox, no tooltip): adds your count to the pickup text. | unknown | Changes the text only, not the pickup, so it is not a quick-pickup setting. See ticket 59 above. |
| gEnhancements.InjectItemCounts.HeartPiece | "Pieces of Heart" (checkbox, no tooltip): adds your count to the pickup text. | unknown | As for HeartContainer: text only, not a quick-pickup setting. See ticket 59 above. |
| gEnhancements.InstantPutaway | "Instant Putaway": lets Link put items away without waiting around. | unknown | Check in game. |
| gEnhancements.InstantScarecrow | "Skip Playing Scarecrow's Song", no tooltip. | unknown | Check in game. |
| gEnhancements.MMBunnyHood | "Bunny Hood Effect" (preset value 1, speed boost only): the Bunny Hood gives Majora's Mask style speed, with an option for jump too. NPCs stop reacting to it. Randomizer logic does not account for it. | unknown | Not in the remake's listed changes (allthings.how). Check in game. |
| gEnhancements.MarketSneak | "Exit Market at Night": lets you leave Hyrule Castle Market for Hyrule Field at night by speaking to the guard by the gate. | unknown | Check in game. |
| gEnhancements.MaskSelect | "Mask Select in Inventory", no tooltip. The menu disables it in randomizer saves unless the mask quest is vanilla. | unknown | Check in game. |
| gEnhancements.MinimumFishWeightAdult | "Adult Minimum Weight: %d lbs." (preset value 6): the minimum weight for the unique fishing reward as an adult. | unknown | Check fishing in game. |
| gEnhancements.MinimumFishWeightChild | "Child Minimum Weight: %d lbs." (preset value 3): the minimum weight for the unique fishing reward as a child. | unknown | Check fishing in game. |
| gEnhancements.MweepSpeed | "King Zora Speed: %.2fx" (preset value 5.0). It sets King Zora's speed, not Mweep's. | unknown | Check in game. |
| gEnhancements.N64WeirdFrames | "N64 Weird Frames": restores N64 weird frames so weirdshots and weirdslides behave as on N64. | not needed | N64 fix. |
| gEnhancements.NaviTextFix | "Fix Navi Text HUD Position": centers the Navi text prompt on the C-Up button. | not needed | Fix for an original bug. |
| gEnhancements.NewDrops | "Enable 3D Dropped Items/Projectiles": replaces most 2D overworld items and projectiles with 3D models. | unknown | Check in game. |
| gEnhancements.NoInputForCredits | "Don't Require Input for Credits Sequence": removes the input requirement on text boxes after Ganon, so the credits keep going. | not needed | Credits fix. |
| gEnhancements.NutsExplodeBombs | "Deku Nuts Explode Bombs": nuts explode bombs as bombchus do. Bomb Flowers are not affected. | unknown | Check in game. |
| gEnhancements.OcarinaGame.StartingNotes | "Number of Starting Notes: %d notes" (preset value 5): how many notes the Skull Kids play to start the first round. | unknown | Check in game. |
| gEnhancements.PauseMenuAnimatedLink | "Animated Link in Pause Menu": the still image of Link on the equipment subscreen becomes a model cycling through idle animations. | unknown | Cosmetic. Check in game. |
| gEnhancements.PauseWarp | "Pause Warp": choosing a warp song in the pause menu starts the warp. Song playback is disabled. | unknown | Check in game. |
| gEnhancements.PersistentMasks | "Persistent Masks": masks stay equipped on a scene change, when not on a C-button or the D-pad, on save and quit, on death, and on time travel (if adult masks are equippable). | unknown | Check in game. |
| gEnhancements.PulsateBossIcon | "Pulsate Boss Icon": pulses the boss room icon while in the boss room. Restores an unfinished feature. | unknown | Cosmetic. Check in game. |
| gEnhancements.QuickBongoKill | "Quick Bongo Kill": restores an NTSC 1.0 bug that lets you skip Bongo Bongo's intro cutscene and kill him quickly. | unknown | Check in game. |
| gEnhancements.QuickPutaway | "Quick Putaway": restores an NTSC 1.0 bug that puts an item away without animation, and allows putting away Ocarina items. | unknown | Check in game. |
| gEnhancements.QuitFishingAtDoor | "Quit Fishing at Door": the fisherman asks whether you want to quit at the door if you try to leave the pond while holding the rod. | unknown | Check fishing in game. |
| gEnhancements.RebottleBlueFire | "Rebottle Blue Fire": blue fire dropped from a bottle can be bottled again. | unknown | Check in game. |
| gEnhancements.RedGanonBlood | "Red Ganon Blood": restores the red blood from NTSC 1.0/1.1. Disable it for green blood. | not needed | Cosmetic. |
| gEnhancements.RememberMapToggleState | "Remember Minimap State Between Areas": keeps the minimap's visibility when going between areas, instead of turning it on at each loading zone. | unknown | Check in game. |
| gEnhancements.SceneSpecificDirtPathFix | "Fix Vanishing Paths": Disabled, Consistent or No Vanish, for paths that vanish more at higher resolutions. | not needed | Fix for an original bug. |
| gEnhancements.SeparateArrows | "Equip Multiple Arrows at Once": the bow and magic arrows can be equipped on different slots at the same time. This disables the Equip Dupe glitch. | unknown | Check in game. |
| gEnhancements.ShowDoorLocksOnBothSides | "Show Chains on Both Sides of Locked Doors", no tooltip. | unknown | Check in game. |
| gEnhancements.SilverRupeeJingleExtend | "Fix Missing Jingle after 5 Silver Rupees": adds 5 higher pitches for rooms with more than 5 silver rupees. Only matters for Master Quest dungeons. | unknown | Audio. Check in game. |
| gEnhancements.SkipArrowAnimation | "Skip Magic Arrow Equip Animation", no tooltip. | unknown | Check in game. |
| gEnhancements.SkipSaveConfirmation | "Skip Save Confirmation": skips the "Game Saved" confirmation screen. | unknown | Check in game. |
| gEnhancements.SkipSwimDeepEndAnim | "Skip Water Take Breath Animation": skips Link's breath animation after coming up from water. It does not affect getting items underwater. | unknown | Check in game. |
| gEnhancements.SkipText | "Skip Text": holding B skips text. | not needed | The preset has it off (0, checkbox). |
| gEnhancements.SlowTextSpeed | "Slow Text Speed: %dx" (preset value 5): changes the speed of text sections that are normally paced slower than the text around them. | Longshot has it | The built-in `text` mod sets text speed and size. Match the value in game. |
| gEnhancements.SwordToggle | "Sword Toggle Options", no tooltip. It sits with the equipment toggle options. | unknown | Check in game. |
| gEnhancements.TextSpeed | "Text Speed" slider (preset value 5, 1x to 6x; 6 shows the whole box at once). | Longshot has it | The built-in `text` mod sets text speed and size (platform tour, mod table). |
| gEnhancements.TimeFlowFileSelect | "Enable Passage of Time on File Select": the file select skybox goes through the day and night cycle over time. | unknown | Check in game. |
| gEnhancements.TimeSavers.DisableTitleCard | "Disable Title Card" (checkbox, on by default in randomizer): skips the title card. | unknown | Longshot's `skip-title` mod is a different thing (save start and title skip). Check in game. |
| gEnhancements.TimeSavers.SkipChildStealth | "Skip Child Stealth": the crawlspace into Hyrule Castle goes straight to Zelda, skipping the guards. | not needed | The preset has it off (0, checkbox). |
| gEnhancements.TimeSavers.SkipCutscene.BossIntro | "Skip Boss Introductions" (checkbox, on by default in randomizer). | worth building | `rules.skips.add({ event })` (longshot.d.ts, `rules.skips`). Find the boss intro event names first. |
| gEnhancements.TimeSavers.SkipCutscene.Entrances | "Skip Entrance Cutscenes" (checkbox). | worth building | `rules.skips.add({ event })`. Find the event names first. |
| gEnhancements.TimeSavers.SkipCutscene.Intro | "Skip Intro" (checkbox, with All and None buttons): skips the opening cutscene. | Clawshot has it | `fast_start.toml` `[setting.intro]`, and `app/settings.toml` `[fast_start]` intro option: "Skip the opening movie". |
| gEnhancements.TimeSavers.SkipCutscene.LearnSong | "Skip Song Cutscenes" (checkbox). | worth building | `rules.skips.add({ event })`. Find the event names first. |
| gEnhancements.TimeSavers.SkipCutscene.OnePoint | "Skip One Point Cutscenes (Chests, Door Unlocks, etc.)" (checkbox). | worth building | `rules.skips.add({ event })`. Find the event names first. One-point camera cuts may not be events at all. |
| gEnhancements.TimeSavers.SkipCutscene.QuickBossDeaths | "Quick Boss Deaths" (checkbox, on by default in randomizer). | worth building | `rules.skips.add({ event })`. Find the event names first. |
| gEnhancements.TimeSavers.SkipCutscene.Story | "Skip Story Cutscenes" (checkbox). | worth building | `rules.skips.add({ event })`. Clawshot's `skip_deku_tree_story` covers only one story scene. Find the event names first. |
| gEnhancements.TimeSavers.SkipForcedDialog | "Skip Forced Dialog" (preset value 2 = NPCs): prevents forced conversations with Navi, NPCs, or all of them. | unknown | Check in game. |
| gEnhancements.TimeSavers.SkipJabuJabuFish | "Skip Feeding Jabu-Jabu", no tooltip. | not needed | The preset has it off (0, checkbox). |
| gEnhancements.TimeSavers.SkipMiscInteractions | "Skip Misc Interactions" (checkbox, no tooltip, on by default in randomizer). | not needed | The preset has it off (0, checkbox). |
| gEnhancements.TimeSavers.SkipOwlInteractions | "Skip Owl Interactions" (checkbox, no tooltip). | Clawshot has it | `fast_start.toml` `[setting.kaepora]`: "Skip Kaepora's introductions". Our wrapper turns this on with `--skip intro kaepora`. |
| gEnhancements.TimeSavers.SkipTowerEscape | "Skip Tower Escape": skips the tower escape sequence between Ganondorf and Ganon. | worth building | `rules.skips.add({ event })`. Find the event name first. |
| gEnhancements.TimeSavers.SleepingWaterfall | "Play Zelda's Lullaby to Open Sleeping Waterfall" (preset value 1 = Once): Always, Once or Never. | unknown | Check in game. |
| gEnhancements.ToTMedallionsColors | "Color Temple of Time's Medallions": when medallions are collected, the imprints around the Master Sword pedestal are coloured in. | unknown | Cosmetic. Check in game. |
| gEnhancements.ToggleStrength | "Allow Strength Equipment to be Toggled", no tooltip. | unknown | Check in game. |
| gEnhancements.TreesDropSticks | "Trees Drop Sticks": bonking into trees has a chance to drop up to 3 sticks. You must have had sticks before. | unknown | Check in game. |
| gEnhancements.TwoHandedIdle | "Fix Two-Handed Idle Animations": re-enables the two-handed idle animation, which the original disabled by accident. | unknown | Cosmetic. Check in game. |
| gEnhancements.VisualAgony | "Visual Stone of Agony": shows an icon and plays a sound when the Stone of Agony should be used, for players without rumble. | unknown | Cosmetic. Check in game. |
| gEnhancements.WidescreenActorCulling | "Widescreen Actor Culling": adjusts the horizontal culling plane for widescreen resolutions. | Longshot has it | The built-in `widescreen` mod (platform tour). Culling options not checked. |
| gRandoEnhancements | Randomizer block. Null in this preset. | not needed | No randomizer block in this preset. |
