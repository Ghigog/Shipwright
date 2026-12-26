// The select screen's words, ring and emblems (#8). sages.test.ts plays the screen itself.
import type { Tests } from "longshot/testing";
import { SAGES } from "../src/sages/sages.ts";
import { COLOURS, dimmed, EMBLEMS, panel, ringSpot } from "../src/sages/select.ts";

const kit = (id: string) => panel(SAGES.find((s) => s.id === id)!).kit;

export default {
  "Rauru is at the top, the rest go clockwise, and Zelda is in the centre": (_game, assert) => {
    const spots = SAGES.map((_, i) => ringSpot(i)).map(({ x, y }) => [Math.round(x * 1000), Math.round(y * 1000)].map((n) => n + 0));
    // the original's own places (SevenSagesSelectMenu.cpp)
    assert.deepEqual(spots, [[0, -1000], [866, -500], [866, 500], [0, 1000], [-866, 500], [-866, -500], [0, 0]]);
  },
  "every sage has a colour and an emblem inside its medallion": (_game, assert) => {
    for (const { id } of SAGES) {
      assert.match(COLOURS[id], /^#[0-9a-f]{6}$/);
      assert.ok(EMBLEMS[id].length > 0, id);
      for (const [x, y] of EMBLEMS[id].flat()) assert.ok(Math.abs(x) <= 1 && Math.abs(y) <= 1, `${id} ${x} ${y}`);
    }
    assert.equal(dimmed("#c832ff"), "#501466");
  },
  "the panel shows the home, the age and the kit the game gives, with amounts": (_game, assert) => {
    for (const sage of SAGES) {
      const p = panel(sage);
      assert.deepEqual([p.name, p.home, p.age], [sage.name, sage.home, sage.age === "adult" ? "Adult" : "Child"]);
    }
    assert.ok(kit("rauru").includes("Megaton Hammer") && kit("rauru").includes("Light Arrows x30"));
    assert.ok(!kit("rauru").some((l) => /Stone of Agony/.test(l)), "the Stone of Agony is not in Rauru's kit");
    assert.ok(kit("saria").includes("Deku Sticks x10"));
    assert.ok(kit("zelda").includes("Double magic") && kit("zelda").includes("Zelda's Lullaby"));
    assert.ok(kit("impa").includes("Lens of Truth"));
  },
} satisfies Tests;
