import type { Tests } from "longshot/testing";
import { SAGES } from "../src/sages/sages.ts";
import { hex, isSageId, magicDrain, roleColour, SAGE_PALETTES, spell, tunic, type Rgb } from "../src/sages/palette.ts";

// Expected values were worked out by compiling the original's helpers (SevenSagesSageCosmetics.cpp) with g++ and
// reading the results, so a retune here has to be a retune there too.
const rgb = (r: number, g: number, b: number): Rgb => ({ r, g, b });

export default {
  "every sage's identity colour is the original's": async (_game, assert) => {
    assert.deepEqual(SAGE_PALETTES.rauru.base, rgb(45, 45, 45));
    assert.deepEqual(SAGE_PALETTES.saria.base, rgb(110, 225, 70));
    assert.deepEqual(SAGE_PALETTES.darunia.base, rgb(215, 75, 20));
    assert.deepEqual(SAGE_PALETTES.ruto.base, rgb(40, 130, 220));
    assert.deepEqual(SAGE_PALETTES.impa.base, rgb(130, 60, 170));
    assert.deepEqual(SAGE_PALETTES.nabooru.base, rgb(235, 190, 20));
    assert.deepEqual(SAGE_PALETTES.zelda.base, rgb(225, 225, 225));
  },
  "every sage in sages.ts has a palette, and no other ids do": async (_game, assert) => {
    for (const sage of SAGES) assert.ok(isSageId(sage.id), `${sage.id} has a palette`);
    assert.equal(Object.keys(SAGE_PALETTES).length, SAGES.length);
    assert.equal(isSageId("link"), false, "not a sage");
    assert.equal(isSageId(null), false, "no sage chosen");
  },
  "Rauru's Goron and Zora tunics are pushed off his charcoal base": async (_game, assert) => {
    // 45 * 0.45 is under the 28-step floor, so the Goron shade is scaled up to reach it.
    assert.deepEqual(tunic(SAGE_PALETTES.rauru, "goron"), rgb(17, 17, 17));
    assert.deepEqual(tunic(SAGE_PALETTES.rauru, "zora"), rgb(140, 140, 140));
    assert.deepEqual(tunic(SAGE_PALETTES.rauru, "kokiri"), rgb(45, 45, 45));
  },
  "Zelda's Zora tunic is not a near-copy of her near-white Kokiri": async (_game, assert) => {
    assert.deepEqual(tunic(SAGE_PALETTES.zelda, "kokiri"), rgb(225, 225, 225));
    assert.deepEqual(tunic(SAGE_PALETTES.zelda, "zora"), rgb(253, 253, 253));
    assert.deepEqual(tunic(SAGE_PALETTES.zelda, "goron"), rgb(124, 124, 124));
  },
  "the mid-tone sages' tunics are plain 45% shades": async (_game, assert) => {
    assert.deepEqual(tunic(SAGE_PALETTES.saria, "goron"), rgb(61, 124, 39));
    assert.deepEqual(tunic(SAGE_PALETTES.saria, "zora"), rgb(175, 239, 153));
    assert.deepEqual(tunic(SAGE_PALETTES.darunia, "goron"), rgb(118, 41, 11));
    assert.deepEqual(tunic(SAGE_PALETTES.darunia, "zora"), rgb(233, 156, 126));
  },
  "Double Defence hearts are the Goron shade of the sage's hearts": async (_game, assert) => {
    assert.deepEqual(roleColour(SAGE_PALETTES.ruto, "doubleDefenceHearts"), rgb(22, 72, 121));
    assert.deepEqual(roleColour(SAGE_PALETTES.rauru, "doubleDefenceHearts"), rgb(17, 17, 17));
    assert.deepEqual(roleColour(SAGE_PALETTES.ruto, "hearts"), rgb(40, 130, 220));
  },
  "the magic drain shades down for a bright magic colour and up for a dark one": async (_game, assert) => {
    assert.deepEqual(magicDrain(rgb(245, 245, 245)), rgb(159, 159, 159), "Rauru's white is shaded down");
    assert.deepEqual(magicDrain(rgb(35, 20, 50)), rgb(112, 102, 122), "Impa's violet is lightened");
    assert.deepEqual(magicDrain(rgb(165, 105, 70)), rgb(197, 158, 135), "Saria's brown is lightened");
  },
  "the three button tiers are darker than the base and separate from each other": async (_game, assert) => {
    assert.deepEqual(roleColour(SAGE_PALETTES.ruto, "buttonB"), rgb(22, 72, 121));
    assert.deepEqual(roleColour(SAGE_PALETTES.ruto, "buttonA"), rgb(28, 91, 154));
    assert.deepEqual(roleColour(SAGE_PALETTES.ruto, "buttonC"), rgb(34, 111, 187));
    assert.deepEqual(roleColour(SAGE_PALETTES.rauru, "buttonB"), rgb(35, 35, 35), "Rauru's are hand-set");
    assert.deepEqual(roleColour(SAGE_PALETTES.rauru, "buttonC"), rgb(80, 80, 80));
  },
  "spells keep the sage in front, with enough of the element left to read": async (_game, assert) => {
    assert.deepEqual(spell(SAGE_PALETTES.darunia, "dinsPrimary"), rgb(227, 113, 14));
    assert.deepEqual(spell(SAGE_PALETTES.darunia, "dinsSecondary"), rgb(237, 34, 9));
    assert.deepEqual(spell(SAGE_PALETTES.ruto, "nayrusSecondary"), rgb(18, 114, 239));
  },
  "a vanilla blade or trail is null, never a guessed colour": async (_game, assert) => {
    assert.equal(roleColour(SAGE_PALETTES.impa, "blade"), null, "Impa keeps the vanilla blade");
    assert.equal(roleColour(SAGE_PALETTES.rauru, "trail"), null, "Rauru keeps the vanilla trail");
    assert.deepEqual(roleColour(SAGE_PALETTES.zelda, "blade"), rgb(255, 250, 205));
    assert.deepEqual(roleColour(SAGE_PALETTES.nabooru, "trail"), rgb(245, 225, 110));
  },
  "Zelda's magic has no fixed colour, since it is rainbow in the original": async (_game, assert) => {
    assert.equal(roleColour(SAGE_PALETTES.zelda, "magic"), null);
    assert.deepEqual(roleColour(SAGE_PALETTES.saria, "magic"), rgb(165, 105, 70));
  },
  "hex is six lowercase digits with leading zeros": async (_game, assert) => {
    assert.equal(hex(rgb(0, 5, 255)), "#0005ff");
    assert.equal(hex(rgb(255, 171, 9)), "#ffab09");
  },
} satisfies Tests;
