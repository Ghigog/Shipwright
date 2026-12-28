// Draws the sage select screen in a web page, to look at it without the game:
//   node longshot/tools/preview-select.mjs <folder of the game's UI pictures, as <name>.png> <output folder>
// writes ring.html and ask.html (1920 x 1080). The pictures come from the player's own game and stay out of the repo.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";

const [pictures, out] = process.argv.slice(2);
if (!out) throw new Error("usage: preview-select.mjs <pictures folder> <output folder>");
const src = new URL("../seven-sages/src/sages/", import.meta.url);

let shown = null;
globalThis.__show = (e) => (shown = e);
const ui = `export const h = (type, props, ...c) => ({ type, props: { ...props, children: c.flat() } });
export const Box = "box", Text = "text", Pressable = "press", Canvas = "canvas"; export function Window() {} export const notify = () => {};
export const mount = (e) => (__show(e), { update: __show, unmount() {} });`;
const fakes = {
  "longshot/ui": ui,
  "longshot/game": "export const pause = () => ({ release() {} });",
  "longshot/storage": "export const save = { loaded: { on: () => ({ off() {} }) } };",
  "longshot/log": "export default { info() {}, warn: console.warn };",
};
registerHooks({
  resolve: (name, context, next) =>
    name === "longshot" || name.startsWith("longshot/") ? { url: `fake:${name}`, shortCircuit: true } : next(name, context),
  load: (url, context, next) =>
    url.startsWith("fake:")
      ? { format: "module", shortCircuit: true, source: fakes[url.slice(5)] ?? "export const has = () => true; export default { has };" }
      : next(url, context),
});
const { askSage } = await import(new URL("select-view.ts", src).href);
const { SAGES } = await import(new URL("sages.ts", src).href);

const px = (v) => (typeof v === "number" ? `${v}px` : v);
function css(style = {}) {
  let o = "box-sizing:border-box;display:flex;flex-shrink:0;border:0 solid;";
  for (const [k, v] of Object.entries(style)) {
    if (k === "size") o += `width:${px(v.width)};height:${px(v.height)};`;
    else if (k === "inset") o += `left:${v.left}px;top:${v.top}px;`;
    else if (k === "margin" && typeof v === "object") for (const side in v) o += `margin-${side}:${v[side]}px;`;
    else if (k === "gap") o += `gap:${v.width}px;`;
    else if (k === "border") o += `border-width:${v}px;`;
    else if (k === "font") o += "font-family:Georgia,serif;";
    else if (k === "radialGradient") {
      o += `background-image:radial-gradient(circle ${v.radius}px at ${v.x * 100}% ${v.y * 100}%,${v.color},transparent);`;
    } else if (k === "background") o += `background-color:${v};`;
    else if (k === "opacity" || k === "flexGrow") o += `${k === "opacity" ? k : "flex-grow"}:${v};`;
    else o += `${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${px(v)};`;
  }
  return o;
}
const missing = new Set();
function image(name, { x, y, w, h, size, fit = "contain", tint = "#ffffff" }) {
  const file = join(pictures, `${name.replace(/^\w+:/, "")}.png`);
  if (!existsSync(file)) return missing.add(name), "";
  const url = `url(data:image/png;base64,${readFileSync(file).toString("base64")})`;
  const box = size ? [x - size / 2, y - size / 2, size, size] : [x, y, w, h];
  const [left, top, width, height] = box;
  const how = `center/${fit === "fill" ? "100% 100%" : fit} no-repeat`;
  return `<div style="position:absolute;left:${left}px;top:${top}px;width:${width}px;height:${height}px;` +
    `background:${url} ${how} ${tint};background-blend-mode:multiply;-webkit-mask:${url} ${how};mask:${url} ${how}"></div>`;
}
function html(node) {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node !== "object") return String(node);
  const { type, props } = node;
  if (type === "canvas") {
    let drawn = "";
    props.onDraw({ image: (name, o) => void (drawn += image(name, o)) });
    return `<div style="${css(props.style)}position:relative;">${drawn}</div>`;
  }
  const inner = props.children.map(html).join("");
  return typeof type === "function" ? inner : `<div style="${css(props.style)}">${inner}</div>`;
}
const page = (name) =>
  writeFileSync(join(out, name), `<!doctype html><meta charset="utf-8"><body style="margin:0;width:1920px;height:1080px;overflow:hidden">${html(shown)}`);
const find = (node, key) =>
  node?.props?.focusKey === key ? node : (node?.props?.children ?? []).reduce((found, c) => found ?? find(c, key), undefined);

void askSage(SAGES);
find(shown, "sage-saria").props.onFocus();
page("ring.html");
find(shown, "sage-zelda").props.onPress();
page("ask.html");
if (missing.size > 0) console.warn(`no picture for: ${[...missing].join(", ")}`);
