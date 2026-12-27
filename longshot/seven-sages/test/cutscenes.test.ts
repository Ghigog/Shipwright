import type { Tests } from "longshot/testing";
import { SCENES } from "../src/core/cutscenes.ts";

export default {
  "each listed scene is skipped by its exact name": async (game, assert) => {
    await game.frames(2);
    const { rules } = game as unknown as { rules: { side: string; rule: { event?: string } }[] };
    assert.deepEqual(rules.filter((r) => r.side === "skips").map((r) => r.rule.event), [...SCENES]);
    for (const name of SCENES) assert.match(name, /^\w{1,79}$/);
  },
} satisfies Tests;
