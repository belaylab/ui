#!/usr/bin/env node
// SPDX-License-Identifier: Unlicense
// Resolve Belay Lab UI's colour tokens per theme and check the documented
// contrast pairs. No dependencies.
//
//   node tools/contrast.mjs                  check pairs; exit 1 on a failure
//   node tools/contrast.mjs --dump           print every resolved token, both themes
//   node tools/contrast.mjs --ratios         print every pair's ratio
//   node tools/contrast.mjs --worst          worst ratio per foreground token, for the comments in the tokens file
//   node tools/contrast.mjs [--tokens file]  use another tokens file
//
// --dump normalises colours to #rrggbb / rgba() and rem to px, so a token
// refactor that changes no value diffs empty against an earlier dump.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const tokensPath = args.includes("--tokens")
  ? args[args.indexOf("--tokens") + 1]
  : join(dirname(fileURLToPath(import.meta.url)), "../css/bl.tokens.css");

// ---- parse a rule block into { name: rawValue } ----------------------------

function block(css, selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no ${selector} block`);
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) return css.slice(css.indexOf("{", start) + 1, i);
  }
  throw new Error(`unterminated ${selector} block`);
}

const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "");
const tokensCss = stripComments(readFileSync(tokensPath, "utf8"));
const parse = (selector) => Object.fromEntries(
  [...block(tokensCss, selector).matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)]
    .map((m) => [m[1], m[2].trim().replace(/\s+/g, " ")]));
const rootRaw = parse(":root");
// The traditional block only overrides; every token it does not set comes from :root.
const PALETTES = {
  cockpit: rootRaw,
  traditional: { ...rootRaw, ...parse('[data-bl-status="traditional"]') },
};
let raw = rootRaw;

// ---- resolution -------------------------------------------------------------

// Index of the ")" that closes the "(" at `open`.
function closeParen(s, open) {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")" && --depth === 0) return i;
  }
  throw new Error(`unbalanced parens in: ${s}`);
}

function splitTop(s) {
  const parts = [];
  let depth = 0, from = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")") depth--;
    else if (s[i] === "," && depth === 0) { parts.push(s.slice(from, i).trim()); from = i + 1; }
  }
  parts.push(s.slice(from).trim());
  return parts;
}

function resolve(value, theme, seen = []) {
  let out = value;
  for (let guard = 0; guard < 50; guard++) {
    const v = out.indexOf("var(");
    if (v < 0) break;
    const end = closeParen(out, v + 3);
    const [name, ...fallback] = splitTop(out.slice(v + 4, end));
    if (seen.includes(name)) throw new Error(`cycle: ${[...seen, name].join(" -> ")}`);
    const target = raw[name] !== undefined
      ? resolve(raw[name], theme, [...seen, name])
      : fallback.join(",");
    out = out.slice(0, v) + target + out.slice(end + 1);
  }
  for (let guard = 0; guard < 50; guard++) {
    const ld = out.indexOf("light-dark(");
    if (ld < 0) break;
    // Resolve the innermost one first.
    const inner = out.indexOf("light-dark(", ld + 1);
    const at = inner >= 0 && inner < closeParen(out, ld + 10) ? inner : ld;
    const end = closeParen(out, at + 10);
    const [light, dark] = splitTop(out.slice(at + 11, end));
    out = out.slice(0, at) + (theme === "light" ? light : dark) + out.slice(end + 1);
  }
  // Supported: `color-mix(in srgb, <colour> N%, transparent)` (the colour at
  // N% alpha) and `color-mix(in srgb|oklab, <colour> N%, <colour>)` (opaque).
  for (let guard = 0; guard < 50; guard++) {
    const cm = out.indexOf("color-mix(");
    if (cm < 0) break;
    const end = closeParen(out, cm + 9);
    const [space, source, tail] = splitTop(out.slice(cm + 10, end));
    const m = source.match(/^(.*\S)\s+([\d.]+)%$/);
    const c = m && parseColor(m[1]);
    let mixed = null;
    if (c && space === "in srgb" && tail === "transparent") {
      mixed = { ...c, a: c.a * (m[2] / 100) };
    } else if (c && space === "in srgb" && parseColor(tail)) {
      const t = parseColor(tail), k = m[2] / 100;
      mixed = { r: c.r * k + t.r * (1 - k), g: c.g * k + t.g * (1 - k), b: c.b * k + t.b * (1 - k), a: 1 };
    } else if (c && space === "in oklab" && parseColor(tail)) {
      mixed = mixOklab(c, parseColor(tail), m[2] / 100);
    }
    if (!mixed) throw new Error(`unsupported color-mix: ${out.slice(cm, end + 1)}`);
    out = out.slice(0, cm) + canonical(mixed) + out.slice(end + 1);
  }
  return out;
}

// ---- colour maths -----------------------------------------------------------

const toLin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const fromLin = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

function toOklab({ r, g, b }) {
  const [R, G, B] = [r, g, b].map(toLin);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  const [r, g, bl] = lin.map((v) => Math.min(255, Math.max(0, fromLin(v))));
  return { r, g, b: bl, a: 1 };
}

// `p` is the share of colour `x`; the rest is `y`.
function mixOklab(x, y, p) {
  const [ox, oy] = [toOklab(x), toOklab(y)];
  return fromOklab(ox.map((v, i) => v * p + oy[i] * (1 - p)));
}

const hex = (n) => Math.round(n).toString(16).padStart(2, "0");

function parseColor(s) {
  s = s.trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/);
  if (m) return { r: +m[1], g: +m[2], b: +m[3], a: m[4] === undefined ? 1 : +m[4] };
  return null;
}

function canonical(c) {
  return c.a === 1
    ? `#${hex(c.r)}${hex(c.g)}${hex(c.b)}`
    : `rgba(${c.r}, ${c.g}, ${c.b}, ${+c.a.toFixed(4)})`;
}

// Composite a (possibly translucent) colour over an opaque one.
const over = (fg, bg) => ({
  r: fg.r * fg.a + bg.r * (1 - fg.a),
  g: fg.g * fg.a + bg.g * (1 - fg.a),
  b: fg.b * fg.a + bg.b * (1 - fg.a),
  a: 1,
});

function luminance(c) {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
}

function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// ---- dump -------------------------------------------------------------------

function normalise(value) {
  return value
    .replace(/#[0-9a-fA-F]{3,8}\b/g, (h) => canonical(parseColor(h)))
    .replace(/rgba?\([^)]*\)/g, (c) => canonical(parseColor(c)))
    .replace(/(-?[\d.]+)rem\b/g, (_, n) => `${+(parseFloat(n) * 16).toFixed(4)}px`);
}

if (flag("--dump")) {
  for (const name of Object.keys(raw)) {
    const l = normalise(resolve(raw[name], "light"));
    const d = normalise(resolve(raw[name], "dark"));
    console.log(l === d ? `${name}: ${l}` : `${name}: light=${l} | dark=${d}`);
  }
  process.exit(0);
}

// ---- pairs ------------------------------------------------------------------

const SURFACES = ["sunken", "base", "raised", "overlay", "high", "control", "hover"]
  .map((s) => `--bl-surface-${s}`);
const ROLES = ["source", "dest", "tieline"].flatMap((r) => [`--bl-${r}`, `--bl-${r}-hover`]);
// Status and accent text sits on resting surfaces, buttons included; the
// hover step is only for text and icons that are already neutral.
const RESTING = SURFACES.filter((s) => s !== "--bl-surface-hover");
const STATUS_TEXT = ["ok", "warn", "error", "info", "override", "idle"].map((s) => `--bl-status-${s}`);
const ACCENT_TEXT = ["--bl-accent", "--bl-accent-hover", "--bl-commit", "--bl-commit-hover", "--bl-confirm"];
const ON_ACCENT = ["--bl-accent", "--bl-accent-hover",
  "--bl-status-error", "--bl-danger-hover", "--bl-confirm", "--bl-confirm-hover", "--bl-view"]
  .filter((t) => raw[t] !== undefined);

// [label, foreground tokens, background tokens, minimum ratio]
const PAIRS = [
  ["text on surfaces", ["--bl-text", "--bl-text-strong", "--bl-text-muted"], SURFACES, 4.5],
  ["status/accent text on surfaces", [...STATUS_TEXT, ...ACCENT_TEXT], RESTING, 4.5],
  ["protect colour on surfaces", ["--bl-protect"], RESTING, 3],
  ["text on routing roles", ["--bl-text", "--bl-text-strong"], ROLES, 4.5],
  ["on-accent text on fills", ["--bl-text-on-accent"], ON_ACCENT, 4.5],
  ["on-latch text on latch fills", ["--bl-text-on-latch"], ["--bl-latch", "--bl-latch-hover"], 4.5],
  ["latch fill on surfaces", ["--bl-latch"], RESTING, 3],
  ["current mark on surfaces", ["--bl-current"], SURFACES, 3],
  ["text on routing state tints", ["--bl-text", "--bl-text-strong"], ["--bl-view-idle", "--bl-current-idle"], 4.5],
  ["control outline", ["--bl-edge"], RESTING, 3],
  ["focus ring", ["--bl-accent"], SURFACES, 3],
  ["on-commit text on commit fills", ["--bl-text-on-commit"], ["--bl-commit-fill", "--bl-commit-fill-hover", "--bl-status-warn-fill"], 4.5],
  ["commit button rim on surfaces", ["--bl-commit"], RESTING, 3],
  ["warn bar rim on the track", ["--bl-status-warn"], ["--bl-surface-sunken"], 3],
  ["text on warn wash", ["--bl-text", "--bl-text-strong", "--bl-text-muted", "--bl-status-warn"], ["--bl-status-warn-wash"], 4.5],
  ["text on error wash", ["--bl-text", "--bl-text-strong", "--bl-text-muted", "--bl-status-error"], ["--bl-status-error-wash"], 4.5],
  // Decorative, not a WCAG requirement: the offset block behind overlays must
  // read against the page, which is what black-on-near-black failed at.
  ["overlay rim", ["--bl-shadow-rim"], ["--bl-surface-sunken", "--bl-surface-base", "--bl-surface-raised"], 1.5],
  ["scrollbar thumb", ["--bl-scroll-thumb", "--bl-scroll-thumb-hover"], ["--bl-surface-base", "--bl-surface-raised", "--bl-surface-sunken", "--bl-surface-control"], 3],
];

const colour = (token, theme) => {
  if (raw[token] === undefined) throw new Error(`unknown token ${token}`);
  const c = parseColor(resolve(raw[token], theme));
  if (!c) throw new Error(`${token} is not a colour in ${theme}: ${resolve(raw[token], theme)}`);
  return c;
};

let failures = 0;
const lowest = {};
for (const [palette, tokens] of Object.entries(PALETTES)) {
raw = tokens;
for (const theme of ["light", "dark"]) {
  for (const [label, fgs, bgs, min] of PAIRS) {
    // The traditional block changes only status colours.
    if (palette !== "cockpit" && !fgs.some((t) => STATUS_TEXT.includes(t))) continue;
    for (const bgToken of bgs) {
      const bg = colour(bgToken, theme);
      for (const fgToken of fgs) {
        const r = ratio(over(colour(fgToken, theme), bg), bg);
        const ok = r >= min;
        const key = `${theme}|${palette === "cockpit" ? "" : palette + " "}${label}`;
        if (!lowest[key] || r < lowest[key].r) lowest[key] = { r, fgToken, bgToken, min };
        if (!ok) {
          failures++;
          console.error(`FAIL ${palette} ${theme} ${label}: ${fgToken} on ${bgToken} = ${r.toFixed(2)}:1 (< ${min})`);
        } else if (flag("--ratios")) {
          console.log(`${palette.padEnd(11)} ${theme.padEnd(5)} ${r.toFixed(2).padStart(6)}:1  ${fgToken} on ${bgToken}`);
        }
      }
    }
  }
}
}
raw = rootRaw;

if (flag("--worst")) {
  const worst = {};
  for (const [palette, tokens] of Object.entries(PALETTES)) {
    raw = tokens;
    const changed = palette === "cockpit" ? null : Object.keys(tokens).filter((t) => tokens[t] !== rootRaw[t]);
    for (const theme of ["light", "dark"]) {
      for (const [, fgs, bgs] of PAIRS) {
        for (const fg of fgs) for (const bgToken of bgs) {
          if (changed && !changed.includes(fg)) continue;
          const bg = colour(bgToken, theme);
          const r = ratio(over(colour(fg, theme), bg), bg);
          const w = (worst[changed ? `${fg} (${palette})` : fg] ??= {});
          if (!(w[theme] <= r)) w[theme] = r;
        }
      }
    }
  }
  raw = rootRaw;
  for (const [t, w] of Object.entries(worst)) {
    console.log(`${t}: ${w.dark.toFixed(2)}:1 dark \u00b7 ${w.light.toFixed(2)}:1 light`);
  }
  process.exit(failures ? 1 : 0);
}

console.log("Lowest ratio per group:");
for (const [key, { r, fgToken, bgToken, min }] of Object.entries(lowest)) {
  const [theme, label] = key.split("|");
  console.log(`  ${theme.padEnd(5)} ${r.toFixed(2).padStart(6)}:1 (min ${min})  ${label}: ${fgToken} on ${bgToken}`);
}
console.log(failures ? `${failures} failing pair(s)` : "All pairs pass");
process.exit(failures ? 1 : 0);
