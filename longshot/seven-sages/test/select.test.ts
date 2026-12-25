// The select screen's words and layout (#8). The window itself is drawn by the game, which the bench does not have, so
// these tests read the pure part: what the ring holds, what the panel says, and what the setting means.
import { RING, panelLines, settingChoice } from "../src/sages/select.ts";
import type { Tests } from "longshot/testing";
import { SAGES } from "../src/sages/sages.ts";

const sageAt = (id: string) => SAGES.find((s) => s.id === id)!;

export default {
  "the ring holds all seven sages once, with Zelda in the centre": (_game, assert) => {
    const placed = RING.filter((i): i is number => i !== null).sort();
    assert.deepStrictEqual(placed, [0, 1, 2, 3, 4, 5, 6], "each sage once");
    assert.strictEqual(RING[4], SAGES.indexOf(sageAt("zelda")), "Zelda is the middle cell");
  },
  "the panel shows each sage's home and age": (_game, assert) => {
    for (const sage of SAGES) {
      const lines = panelLines(sage);
      assert.strictEqual(lines[0], sage.name);
      assert.ok(lines.includes(`Home: ${sage.home}`), `${sage.name}'s home`);
      assert.ok(lines.includes(sage.age === "adult" ? "Age: Adult" : "Age: Child"), `${sage.name}'s age`);
    }
  },
  "the panel shows the kit the game gives, with amounts": (_game, assert) => {
    const rauru = panelLines(sageAt("rauru"));
    assert.ok(rauru.includes("Megaton Hammer") && rauru.includes("Bow") && rauru.includes("Light Arrows x30"));
    assert.ok(!rauru.some((l) => /Stone of Agony/.test(l)), "the Stone of Agony is not in Rauru's kit");
    assert.ok(panelLines(sageAt("saria")).includes("Deku Sticks x10"));
    const zelda = panelLines(sageAt("zelda"));
    assert.ok(zelda.includes("Double magic") && zelda.includes("Zelda's Lullaby"));
    assert.ok(panelLines(sageAt("impa")).includes("Lens of Truth"));
  },
  "the setting names a sage, or asks when it names none": (_game, assert) => {
    assert.strictEqual(settingChoice(0), 0);
    assert.strictEqual(settingChoice(6), 6);
    assert.strictEqual(settingChoice(SAGES.length), "ask", "the Ask me option");
    assert.strictEqual(settingChoice(null), "ask", "no setting yet");
    assert.strictEqual(settingChoice(-1), "ask");
    assert.strictEqual(settingChoice(1.5), "ask");
    assert.strictEqual(settingChoice("2"), "ask");
  },
} satisfies Tests;
