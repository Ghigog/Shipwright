import type { FakeGame, Tests } from "longshot/testing";

/** What the bench has and the game's own types do not declare. */
type Bench = { setSelected(item: string | null): void; isFrozen(key: string): boolean; settings: Record<string, number> };
const bench = (game: FakeGame): Bench => game as unknown as Bench;
const lifeOf = (game: FakeGame, key: string): number | null => game.actors({ key })[0]?.life ?? null;
const landing = { x: 6, y: 0, z: 0 };

async function field(game: FakeGame, magic = 240): Promise<void> {
  game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
  game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", magic);
  game.setActor("near", { type: "Enemy_Tektite", file: "En_Tite_A_01", life: 40, maxLife: 40, position: { x: 7, y: 0, z: 0 } });
  await game.frames(2);
}

/** An arrow flies from Link to x = 6 in a fifth of a second and stays there. */
async function shoot(game: FakeGame, item: string | null): Promise<void> {
  bench(game).setSelected(item);
  game.setActor("arrow", { type: "Arrow", file: "Arrow", position: { x: 0, y: 0, z: 0 } });
  await game.frames(2);
  for (let i = 1; i <= 12; i++) {
    game.setActor("arrow", { position: { x: i / 2, y: 0, z: 0 } });
    await game.frames(1);
  }
  await game.frames(15);
}

export default {
  "an ice arrow freezes the enemies where it lands, for about 2 seconds": async (game, assert) => {
    await field(game);
    await shoot(game, "Item_Arrow_Ice");
    assert.equal(bench(game).isFrozen("near"), true, "frozen");
    await game.frames(30 * 3, { dt: 1 / 30 });
    assert.equal(bench(game).isFrozen("near"), false, "free again");
  },
  "a fire arrow burns the enemies in its patch once a second for 3 seconds": async (game, assert) => {
    await field(game);
    await shoot(game, "Item_Arrow_Fire");
    await game.frames(30 * 6, { dt: 1 / 30 });
    assert.equal(lifeOf(game, "near"), 37);
  },
  "a fire arrow leaves a fire enemy alone, and an ice arrow an ice one": async (game, assert) => {
    await field(game);
    game.setActor("fire", { type: "Enemy_KeeseFire", file: "Enemy_KeeseFire", life: 4, maxLife: 4, position: landing });
    game.setActor("ice", { type: "Enemy_KeeseIce", file: "Enemy_KeeseIce", life: 4, maxLife: 4, position: landing });
    await shoot(game, "Item_Arrow_Fire");
    assert.equal(lifeOf(game, "fire"), 4);
    assert.equal(lifeOf(game, "ice"), 3);
    game.removeActor("arrow");
    await shoot(game, "Item_Arrow_Ice");
    assert.equal(bench(game).isFrozen("ice"), false);
  },
  "a full single meter gives two light arrows, and each hits six times as hard": async (game, assert) => {
    await field(game);
    bench(game).setSelected("Item_Arrow_Light");
    const before = game.flag("PlayerStatus.MP");
    game.setActor("arrow", { type: "Arrow", file: "Arrow", position: { x: 0, y: 0, z: 0 } });
    await game.frames(30);
    assert.equal(game.flag("PlayerStatus.MP"), before, "nothing yet: it is still on the string");
    game.setActor("arrow", { position: { x: 0.5, y: 0, z: 0 } });
    await game.frames(2);
    assert.equal(game.flag("PlayerStatus.MP"), 160, "80 on top of the game's own 40");
    game.damage({ target: "near", hit: 2, sourceKind: "player", damageType: "arrow" });
    assert.equal(lifeOf(game, "near"), 28);
    game.removeActor("arrow");
    await game.frames(3);
    game.damage({ target: "near", hit: 2, sourceKind: "player", damageType: "arrow" });
    assert.equal(lifeOf(game, "near"), 26, "a later plain arrow is plain");
  },
  "with too little magic the light arrow is only as strong as the game makes it": async (game, assert) => {
    await field(game, 50);
    bench(game).setSelected("Item_Arrow_Light");
    const before = game.flag("PlayerStatus.MP");
    game.setActor("arrow", { type: "Arrow", file: "Arrow", position: { x: 0, y: 0, z: 0 } });
    await game.frames(30);
    assert.equal(game.flag("PlayerStatus.MP"), before, "nothing yet: it is still on the string");
    game.setActor("arrow", { position: { x: 0.5, y: 0, z: 0 } });
    await game.frames(2);
    assert.equal(game.flag("PlayerStatus.MP"), 50, "nothing taken");
    game.damage({ target: "near", hit: 2, sourceKind: "player", damageType: "arrow" });
    assert.equal(lifeOf(game, "near"), 38);
  },
  "a plain arrow leaves nothing behind": async (game, assert) => {
    await field(game);
    await shoot(game, null);
    assert.equal(bench(game).isFrozen("near"), false);
    assert.equal(lifeOf(game, "near"), 40);
  },
  "an ice arrow does not cut the Lullaby's sleep short": async (game, assert) => {
    await field(game);
    game.playSong("zeldasLullaby");
    await game.frames(80);
    await shoot(game, "Item_Arrow_Ice");
    await game.frames(30 * 5, { dt: 1 / 30 });
    assert.equal(bench(game).isFrozen("near"), true, "still asleep");
  },
  "an ice arrow with an empty meter is a plain one": async (game, assert) => {
    await field(game, 0);
    await shoot(game, "Item_Arrow_Ice");
    assert.equal(bench(game).isFrozen("near"), false, "no magic, no ice");
  },
} satisfies Tests;
