import type { FakeGame, Tests } from "longshot/testing";

type Song = Parameters<FakeGame["playSong"]>[0];

/** Link in a map, with `life` of `maxLife`, and a full magic meter of 240 holding `mp`. */
async function setUp(game: FakeGame, life = 12, maxLife = 12, mp = 200): Promise<void> {
  game.enterMap("test-field").setPlayer({ life, maxLife });
  game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", mp);
  await game.frames(2);
}

/** The warp song played, then Link walks on without a map load: the warp was declined. */
async function declineWarp(game: FakeGame, song: Song): Promise<void> {
  game.playSong(song);
  await game.frames(2);
  game.setPlayer({ velocity: { x: 2, y: 0, z: 0 } });
  await game.frames(40);
}

/** The counts given of one item. */
const given = (game: FakeGame, item: string): number[] => game.grants.filter((g) => g.item === item).map((g) => g.count);

export default {
  "Minuet of Forest fills each ammunition to its bag, and no further": async (game, assert) => {
    await setUp(game);
    game.setHeld("Item_StickBag_Large", 1).setHeld("Item_DekuStick", 12)
      .setHeld("Item_NutBag_Small", 1).setHeld("Item_DekuNut", 5)
      .setHeld("Item_BulletBag_Small", 1).setHeld("Weapon_Range_SlingShot", 1).setHeld("Item_DekuSeed", 0)
      .setHeld("Item_Quiver_Small", 1).setHeld("Weapon_Range_Bow", 1).setHeld("Item_Arrow_Normal", 30);
    await declineWarp(game, "minuetOfForest");
    assert.deepEqual(given(game, "Item_DekuStick"), [18], "sticks to the large bag's 30");
    assert.deepEqual(given(game, "Item_DekuNut"), [15], "nuts to the small bag's 20");
    assert.deepEqual(given(game, "Item_DekuSeed"), [30], "seeds to the small bag's 30");
    assert.deepEqual(given(game, "Item_Arrow_Normal"), [], "arrows already full: none given");
    assert.equal(game.flag("PlayerStatus.MP"), 80, "paid 120");
  },
  "Minuet gives no ammunition for a bag or weapon Link does not own": async (game, assert) => {
    await setUp(game);
    game.setHeld("Weapon_Range_SlingShot", 1).setHeld("Weapon_Range_Bow", 1).setHeld("Item_Quiver_Small", 0);
    game.setHeld("Item_NutBag_Small", 0).setHeld("Item_DekuNut", 0);
    await declineWarp(game, "minuetOfForest");
    assert.deepEqual(game.grants, [], "no sticks, nuts, seeds or arrows without their bags");
  },
  "Bolero refills bombs to the bag, and Bombchus once Link has got them": async (game, assert) => {
    await setUp(game);
    game.setHeld("Item_BombBag_Medium", 1).setHeld("Item_Bomb", 4).setHeld("Item_Bombchu", 0);
    game.setFlag("IsGet.Item_Bombchu", 1);
    await declineWarp(game, "boleroOfFire");
    assert.deepEqual(given(game, "Item_Bomb"), [26], "bombs to the medium bag's 30");
    assert.deepEqual(given(game, "Item_Bombchu"), [30], "Bombchus to the same bag's 30");
    assert.equal(game.flag("PlayerStatus.MP"), 80, "paid 120");
  },
  "Bolero gives no Bombchus Link never got, and no bombs without a bag": async (game, assert) => {
    await setUp(game);
    game.setHeld("Item_BombBag_Large", 1).setHeld("Item_Bomb", 0).setHeld("Item_Bombchu", 0);
    await declineWarp(game, "boleroOfFire");
    assert.deepEqual(given(game, "Item_Bombchu"), [], "never got Bombchus: none given");
    assert.deepEqual(given(game, "Item_Bomb"), [40], "the bombs still fill");
  },
  "Bolero gives nothing without a bomb bag": async (game, assert) => {
    await setUp(game);
    game.setHeld("Item_BombBag_Large", 0).setHeld("Item_Bomb", 0).setFlag("IsGet.Item_Bombchu", 1);
    await declineWarp(game, "boleroOfFire");
    assert.deepEqual(game.grants, [], "no bomb bag: no bombs or Bombchus");
  },
  "Serenade heals a full bar in about three minutes, through a map change": async (game, assert) => {
    await setUp(game, 4, 20);
    await declineWarp(game, "serenadeOfWater");
    await game.frames(30 * 120, { dt: 1 / 30 });
    assert.ok(game.player()?.life ?? -1 < 20, "not full at two minutes");
    game.enterMap("test-field-2");
    await game.frames(30 * 70, { dt: 1 / 30 });
    assert.equal(game.player()?.life ?? -1, 20, "full at about three minutes, carried over the map change");
  },
  "Serenade never heals past a full bar": async (game, assert) => {
    await setUp(game, 18, 20);
    await declineWarp(game, "serenadeOfWater");
    await game.frames(30 * 200, { dt: 1 / 30 });
    assert.equal(game.player()?.life ?? -1, 20, "exactly full");
  },
  "Serenade does not revive a Link at life 0": async (game, assert) => {
    await setUp(game, 0, 20);
    await declineWarp(game, "serenadeOfWater");
    await game.frames(30 * 200, { dt: 1 / 30 });
    assert.equal(game.player()?.life ?? -1, 0, "still dead");
  },
  "Requiem gives back a spell's magic while it lasts": async (game, assert) => {
    await setUp(game, 12, 12, 240);
    await declineWarp(game, "requiemOfSpirit");
    assert.equal(game.flag("PlayerStatus.MP"), 120, "the warp paid 120");
    game.setFlag("PlayerStatus.MP", 70);
    await game.frames(3);
    assert.equal(game.flag("PlayerStatus.MP"), 120, "a spell's 50 given back");
  },
  "Requiem still charges for a song": async (game, assert) => {
    await setUp(game, 12, 12, 240);
    await declineWarp(game, "requiemOfSpirit");
    game.playSong("songOfStorms");
    await game.frames(66);
    assert.equal(game.flag("PlayerStatus.MP"), 0, "Song of Storms paid its 120");
  },
  "Requiem's free magic ends after 20 seconds": async (game, assert) => {
    await setUp(game, 12, 12, 240);
    await declineWarp(game, "requiemOfSpirit");
    await game.frames(30 * 21, { dt: 1 / 30 });
    game.setFlag("PlayerStatus.MP", 50);
    await game.frames(3);
    assert.equal(game.flag("PlayerStatus.MP"), 50, "a spell after 20 seconds costs as usual");
  },
  "Prelude stops a hit from killing Link, and the cap follows his life down": async (game, assert) => {
    await setUp(game, 12, 12);
    await declineWarp(game, "preludeOfLight");
    assert.equal(game.damage({ hit: 999 }).life, 1, "a fatal hit leaves a quarter heart");
    await game.frames(2);
    assert.equal(game.damage({ hit: 999 }).life, 1, "at a quarter heart a hit does nothing");
  },
  "Prelude leaves smaller hits to hurt as normal": async (game, assert) => {
    await setUp(game, 12, 12);
    await declineWarp(game, "preludeOfLight");
    assert.equal(game.damage({ hit: 4 }).life, 8, "a hit of 4 quarter hearts still hurts");
  },
  "Prelude ends after 20 seconds, and a hit can kill again": async (game, assert) => {
    await setUp(game, 12, 12);
    await declineWarp(game, "preludeOfLight");
    await game.frames(30 * 21, { dt: 1 / 30 });
    assert.equal(game.damage({ hit: 999 }).life, 0, "no protection after 20 seconds");
  },
  "Requiem pays for itself, and a song played under it still costs": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 480).setFlag("PlayerStatus.MP", 480);
    await game.frames(2);
    game.playSong("requiemOfSpirit");
    await game.frames(5);
    game.setPlayer({ velocity: { x: 2, y: 0, z: 0 } });
    await game.frames(60);
    assert.equal(game.flag("PlayerStatus.MP"), 360, "Requiem's own price");
    game.setPlayer({ velocity: { x: 0, y: 0, z: 0 } });
    game.playSong("eponasSong");
    await game.frames(80);
    assert.equal(game.flag("PlayerStatus.MP"), 240, "Epona's Song's price");
  },
  "a song that starts a scene is a puzzle's, so it costs nothing": async (game, assert) => {
    game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12 });
    game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
    await game.frames(2);
    game.playSong("zeldasLullaby");
    await game.frames(20);
    game.setState({ mode: "movie" });
    await game.frames(300);
    game.setState({ mode: "play" });
    await game.frames(120);
    assert.equal(game.flag("PlayerStatus.MP"), 240);
  },
} satisfies Tests;
