// The select screen's words, ring and pictures (#8). sages.test.ts plays the screen itself.
import type { Tests } from "longshot/testing";
import { SAGES } from "../src/sages/sages.ts";
import { LOOKS, panel, pointedAt, ringSpot } from "../src/sages/select.ts";

const kit = (id: string) => panel(SAGES.find((s) => s.id === id)!).kit;

export default {
  "Rauru is at the top, the rest go clockwise, and Zelda is in the centre": (_game, assert) => {
    const spots = SAGES.map((_, i) => ringSpot(i)).map(({ x, y }) => [Math.round(x * 1000), Math.round(y * 1000)].map((n) => n + 0));
    // the original's own places (SevenSagesSelectMenu.cpp)
    assert.deepEqual(spots, [[0, -1000], [866, -500], [866, 500], [0, 1000], [-866, 500], [-866, -500], [0, 0]]);
  },
  "the stick points at the medallion that is in its direction, and at none while it rests": (_game, assert) => {
    for (let i = 0; i < SAGES.length - 1; i++) {
      const { x, y } = ringSpot(i);
      assert.equal(pointedAt({ x, y: -y }), i);
    }
    assert.equal(pointedAt({ x: 0.2, y: 0.3 }), null);
  },
  "every sage has their own picture and colour": (_game, assert) => {
    const pictures = SAGES.map((s) => LOOKS[s.id].picture);
    assert.equal(new Set(pictures).size, SAGES.length);
    for (const s of SAGES) assert.match(LOOKS[s.id].colour, /^#[0-9a-f]{6}$/);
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
