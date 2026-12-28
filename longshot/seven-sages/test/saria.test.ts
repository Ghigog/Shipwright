import type { FakeGame, Tests } from "longshot/testing";

const CLIMB = 2 ** 40;
const NAMES = ["climb.wall", "climb.probe"];
const answers = (game: FakeGame, flags = 0): boolean[] =>
  NAMES.map((n) => game.sites.reach(n, { flags: BigInt(flags), type: 6 }).answer as boolean);
const seconds = (game: FakeGame, n: number): Promise<unknown> => game.frames(n * 30, { dt: 1 / 30 });
const begin = async (game: FakeGame): Promise<void> => {
  game.enterMap("test-field").setPlayer({ life: 12, maxLife: 12, position: { x: 0, y: 0, z: 0 } });
  game.setFlag("PlayerStatus.MPMax", 240).setFlag("PlayerStatus.MP", 240);
  await game.frames(2);
};

export default {
  "Saria's Song: plain walls can be climbed for 20 seconds, for half a meter": async (game, assert) => {
    await begin(game);
    assert.deepEqual(answers(game), [false, false], "off at the start");
    game.playSong("sariasSong");
    await seconds(game, 2);
    assert.deepEqual(answers(game), [true, true]);
    assert.deepEqual([...answers(game, 4), ...answers(game, CLIMB)], [false, false, false, false], "a marked wall is the game's");
    assert.equal(game.flag("PlayerStatus.MP"), 120, "paid half");
    await seconds(game, 20);
    assert.deepEqual(answers(game), [false, false], "over");
  },
  "Saria's answer is waited out, however long it is read": async (game, assert) => {
    await begin(game);
    game.playSong("sariasSong");
    await game.frames(5);
    game.setState({ mode: "movie" });
    await seconds(game, 40);
    assert.deepEqual(answers(game), [false, false], "not while Saria talks");
    game.setState({ mode: "play" });
    await seconds(game, 2);
    assert.deepEqual(answers(game), [true, true]);
  },
  "played for Darunia, the song is his": async (game, assert) => {
    await begin(game);
    game.setActor("darunia", { file: "Npc_Goron_Darunia_Child", position: { x: 1, y: 0, z: 0 } });
    game.playSong("sariasSong");
    await seconds(game, 2);
    assert.deepEqual(answers(game), [false, false]);
    assert.equal(game.flag("PlayerStatus.MP"), 240, "nothing paid");
  },
  "a load ends it": async (game, assert) => {
    await begin(game);
    game.playSong("sariasSong");
    await seconds(game, 2);
    (game as unknown as { loadSlot(n: number): void }).loadSlot(1);
    await game.frames(2);
    assert.deepEqual(answers(game), [false, false]);
  },
} satisfies Tests;
