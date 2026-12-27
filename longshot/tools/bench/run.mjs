// Runs a mod's tests on the small fake game: node longshot/tools/bench/run.mjs [mod folder] [part of a test file's name]
import assert from "node:assert";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { registerHooks } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FakeGame } from "./fake.mjs";

const mod = resolve(process.argv[2] ?? fileURLToPath(new URL("../../seven-sages", import.meta.url)));
const only = process.argv[3] ?? "";
/** Each keybind setting's controller button, by its id. */
const pads = Object.fromEntries(readFileSync(resolve(mod, "mod.toml"), "utf8").split("[[settings]]").slice(1)
  .map((t) => [/^id = "(.*)"/m.exec(t)?.[1], /^pad = "(\w+)"/m.exec(t)?.[1]]).filter(([, pad]) => pad));
const keys = Object.fromEntries(readFileSync(resolve(mod, "mod.toml"), "utf8").split("[[settings]]").slice(1)
  .map((t) => [/^id = "(.*)"/m.exec(t)?.[1], /^type = "keybind"/m.test(t) && /^default = "(.*)"/m.exec(t)?.[1]]).filter(([, key]) => key));
const siteFile = resolve(mod, "sites.toml");
const siteNames = existsSync(siteFile) ? [...readFileSync(siteFile, "utf8").matchAll(/^name = "(.*)"/gm)].map((m) => m[1]) : [];
const permissions = (/^permissions = \[(.*)\]/m.exec(readFileSync(resolve(mod, "mod.toml"), "utf8"))?.[1].match(/[\w.]+/g)) ?? [];
// Longshot has static imports only: import() throws in the game, so it fails here too (types may still use it).
for (const f of readdirSync(resolve(mod, "src"), { recursive: true }).filter((f) => f.endsWith(".ts"))) {
  assert.ok(!/\bawait import\(|\bimport\([^)]*\)\.then/.test(readFileSync(resolve(mod, "src", f), "utf8")), `${f} uses import(), which Longshot does not have`);
}
// Longshot takes at most 4 comparisons in one rule's "when".
const ruleFile = resolve(mod, "rules.toml");
if (existsSync(ruleFile)) {
  for (const [, list] of readFileSync(ruleFile, "utf8").matchAll(/^when = \[\n([\s\S]*?)^\]/gm)) {
    assert.ok((list.match(/^\s*\{/gm) ?? []).length <= 4, `rules.toml: at most 4 comparisons in a when:\n${list}`);
  }
}
const toml = readFileSync(resolve(mod, "mod.toml"), "utf8");
for (const [, id] of toml.slice(toml.indexOf("[[settings]]")).matchAll(/^id = "(.*)"/gm)) {
  assert.match(id, /^[a-z][A-Za-z0-9_]{0,63}$/, `mod.toml: "${id}" is not a setting's id for Longshot`);
}
const NAMES = Object.keys(new FakeGame().modules);

// Each test gets its own game and its own copy of the mod: the run's number rides on every address.
registerHooks({
  resolve(name, context, next) {
    const run = /[?&]run=(\d+)/.exec(context.parentURL ?? "")?.[1];
    if (NAMES.includes(name)) return { url: `fake:${name}?run=${run}`, shortCircuit: true };
    const found = next(name, context);
    return run && name.startsWith(".") ? { ...found, url: `${found.url}?run=${run}` } : found;
  },
  load(url, context, next) {
    if (!url.startsWith("fake:")) return next(url, context);
    const [name, run] = url.slice(5).split("?run=");
    const from = `globalThis.__games[${run}].modules[${JSON.stringify(name)}]`;
    const keys = Object.keys(games[run].modules[name]).filter((k) => k !== "default");
    const source = `const m = ${from};\nexport default m.default;\n${keys.map((k) => `export const ${k} = m[${JSON.stringify(k)}];`).join("\n")}`;
    return { format: "module", source, shortCircuit: true };
  },
});
const games = (globalThis.__games = []);

let failed = 0;
let skipped = 0;
let passed = 0;
const files = readdirSync(resolve(mod, "test")).filter((f) => f.endsWith(".test.ts") && f.includes(only));
for (const file of files.sort()) {
  const tests = (await import(pathToFileURL(resolve(mod, "test", file)).href)).default;
  for (const [name, spec] of Object.entries(tests)) {
    const { run, skip } = typeof spec === "function" ? { run: spec } : spec;
    if (skip) {
      skipped++;
      continue;
    }
    const game = new FakeGame();
    game.pads = pads;
    game.keys = keys;
    game.siteNames = siteNames;
    game.permissions = permissions;
    games.push(game);
    try {
      const entry = resolve(mod, "src/main.ts");
      assert.ok(existsSync(entry), `${entry} is missing`);
      await import(`${pathToFileURL(entry).href}?run=${games.length - 1}`);
      await run(game, assert);
      if (game.faults.length) throw game.faults[0];
      passed++;
    } catch (e) {
      failed++;
      console.log(`FAIL ${file}: ${name}\n  ${e.stack}\n  log: ${game.logs.slice(-6).map((l) => l.text).join("\n       ")}`);
    }
  }
}
console.log(`${passed} passed, ${failed} failed, ${skipped} skipped`);
process.exitCode = failed ? 1 : 0;
