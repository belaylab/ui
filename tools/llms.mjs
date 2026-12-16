#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Documentation drift check. Reads llms.txt and GUIDE.md, expands the
// shorthand they use, and fails when a bl- class, --bl- token or data-
// attribute that they name is not defined by the CSS or the scripts.
//
//   node tools/llms.mjs
//
// Shorthand that the parser expands (write new docs in these forms):
//   bl-w-xs|sm|md          alternates replace the last segment
//   bl-modal[--xs|sm]      modifier list on a class (--x or plain x)
//   bl-toolbar__a|__b      element alternates
//   bl-level--01…16        numeric range
//   bl-btn + --ghost       a bare --mod or __el uses the last bl- block on the page
//   bl-btn--*  --bl-hue-*  wildcard: at least one definition must match
//   Tokens section: "name[-a|-b]|alt · ..." without the --bl- prefix

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(join(root, f), "utf8");
const stripCss = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "");

// Names that the docs state are inert, so no CSS or script defines them.
const INERT = new Set(["data-agent-secret", "data-agent-hidden"]);

// ---- what the kit defines -------------------------------------------------

const css = stripCss(read("css/bl.css"));
const tokensCss = stripCss(read("css/bl.tokens.css"));
const jsText = readdirSync(join(root, "js")).filter((f) => f.endsWith(".js")).map((f) => read("js/" + f)).join("\n");

const classes = new Set([...css.matchAll(/\.(bl-[a-z0-9_-]+)/g)].map((m) => m[1]));
// A token counts when something declares it, or when a rule or script reads it
// as an application hook (--bl-field-min-w, --bl-guard-window).
const tokens = new Set(
  [...(css + tokensCss + jsText).matchAll(/(--bl-[a-z0-9-]+)/g)].map((m) => m[1].replace(/-+$/, "")),
);
const camel = (s) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
const attrs = new Set([
  ...[...(css + tokensCss + jsText).matchAll(/(data-[a-z][a-z0-9-]*)/g)].map((m) => m[1]),
  ...[...jsText.matchAll(/dataset\.([A-Za-z]+)/g)].map((m) => "data-" + camel(m[1])),
]);

// ---- shorthand expansion ----------------------------------------------------

const NAME = "bl-[a-z0-9]+(?:-[a-z0-9]+)*(?:__[a-z0-9]+(?:-[a-z0-9]+)*)?(?:--[a-z0-9]+(?:-[a-z0-9]+)*)?";
const blockOf = (n) => n.split(/__|--/)[0];
// bl-w-xs has no -- or __: its block is the whole prefix up to the value.
const elementBlockOf = (n) => n.split("--")[0];

// Replace the last segment of a name: after "--", else "__", else the last "-".
function swapLast(name, alt) {
  for (const sep of ["--", "__"]) {
    const i = name.lastIndexOf(sep);
    if (i >= 0) return name.slice(0, i + 2) + alt;
  }
  return name.slice(0, name.lastIndexOf("-") + 1) + alt;
}

function range(alt) {
  const m = alt.match(/^(\d+)[…–](\d+)$/);
  if (!m) return [alt];
  const w = m[1].length > 1 && m[1].startsWith("0") ? m[1].length : 0;
  const out = [];
  for (let i = +m[1]; i <= +m[2]; i++) out.push(String(i).padStart(w, "0"));
  return out;
}

function classRefs(text) {
  const refs = [];
  const wild = [];
  let last = null;
  const re = new RegExp(
    `(?<![\\w-])(bl-[a-z0-9_-]*-)\\*` + // wildcard: bl-btn--*  bl-w-*
      `|(?<![\\w-])(${NAME})` + // a class name
      `|(?<![\\w-])(\\+?--(?!bl-)[a-z0-9]+(?:-[a-z0-9]+)*|__[a-z0-9]+(?:-[a-z0-9]+)*)(?![\\w-])`, // a bare --mod or __el
    "g",
  );
  let m;
  while ((m = re.exec(text))) {
    if (m[1]) { wild.push(m[1]); continue; }
    if (m[3]) { // a bare modifier or element uses the last class as its base
      if (!last) continue;
      const bare = m[3].replace(/^\+/, "");
      const name = (bare.startsWith("__") ? blockOf(last) : elementBlockOf(last)) + bare;
      refs.push(name);
      if (bare.startsWith("__")) last = name;
      continue;
    }
    const name = m[2];
    refs.push(name);
    last = name;
    const after = text.slice(re.lastIndex);
    // Bracketed modifiers: bl-modal[--xs|sm|md]
    const b = after.match(/^\[((?:--)?[a-z0-9]+(?:\|(?:--)?[a-z0-9]+)*)\]/);
    if (b) {
      for (const alt of b[1].split("|")) refs.push(elementBlockOf(name) + (alt.startsWith("--") ? alt : "--" + alt));
      continue;
    }
    // Alternates: bl-w-xs|sm|md, bl-x__a|__b, bl-level--video|01…16
    const alts = after.match(/^((?:\|(?:--|__)?[a-z0-9]+(?:-[a-z0-9]+)*)+)(?:…(\d+))?/);
    if (!alts) continue;
    let cur = name;
    for (const alt of alts[1].slice(1).split("|")) {
      cur = alt.startsWith("__") || alt.startsWith("--") ? blockOf(name) + alt : swapLast(name, alt);
      refs.push(cur);
    }
    last = cur;
    if (alts[2]) { // range: ...|01…16 starts at the last alternate
      const lo = cur.match(/(\d+)$/);
      if (lo) for (const n of range(lo[1] + "…" + alts[2])) refs.push(cur.replace(/\d+$/, n));
    }
    re.lastIndex += alts[0].length;
  }
  return { refs, wild };
}

// ---- tokens section ---------------------------------------------------------

function expandToken(entry) {
  entry = entry.replace(/\([^)]*\)/g, "").replace(/=.*$/, "").trim();
  if (!entry) return [];
  const pieces = entry.split(/\|(?![^\[]*\])/).map((p) => p.trim()).filter(Boolean);
  const out = [];
  let stem = "";
  pieces.forEach((p, i) => {
    let base = p, opts = [];
    const b = p.match(/^([^[]*)\[([^\]]*)\]$/);
    if (b) { base = b[1]; opts = b[2].split("|").map((o) => (o.startsWith("-") ? o : "-" + o)); }
    let names;
    if (i === 0) {
      stem = base.includes("-") ? base.slice(0, base.lastIndexOf("-") + 1) : "";
      names = [base];
    } else if (/^\d+[…–]\d+$/.test(base)) {
      names = range(base).map((n) => stem + n);
    } else names = [stem + base];
    if (i === 0 && /…/.test(base)) { // space-1…10
      const m = base.match(/^(.*?)(\d+)…(\d+)$/);
      names = range(m[2] + "…" + m[3]).map((n) => m[1] + n);
    }
    for (const n of names) { out.push(n); for (const o of opts) out.push(n + o); }
  });
  return out;
}

// ---- gather references -------------------------------------------------------

const bad = new Map(); // file -> Set of messages
const fail = (file, msg) => { if (!bad.has(file)) bad.set(file, new Set()); bad.get(file).add(msg); };

for (const file of ["llms.txt", "GUIDE.md"]) {
  const lines = read(file).split("\n");
  let inTokens = false;
  for (const line of lines) {
    if (/^## Tokens/.test(line)) { inTokens = true; continue; }
    if (/^## /.test(line)) inTokens = false;
    if (inTokens) {
      for (const entry of line.split("·")) {
        for (const name of expandToken(entry)) {
          if (name.endsWith("*")) {
            if (![...tokens].some((t) => t.startsWith("--bl-" + name.slice(0, -1)))) fail(file, `token --bl-${name}`);
          } else if (!tokens.has("--bl-" + name)) fail(file, `token --bl-${name}`);
        }
      }
      continue;
    }
    // Wildcard tokens first, then exact ones.
    for (const m of line.matchAll(/--bl-([a-z0-9]+(?:-[a-z0-9]+)*)(-?\*)?/g)) {
      if (m[2]) { if (![...tokens].some((t) => t.startsWith("--bl-" + m[1] + "-"))) fail(file, `token wildcard --bl-${m[1]}-*`); }
      else if (!tokens.has("--bl-" + m[1])) fail(file, `token --bl-${m[1]}`);
    }
    const { refs, wild } = classRefs(line);
    for (const c of refs) if (!classes.has(c)) fail(file, `class ${c}`);
    for (const w of wild) if (![...classes].some((c) => c.startsWith(w))) fail(file, `class wildcard ${w}*`);
    for (const m of line.matchAll(/(?<![\w-])(data-[a-z][a-z0-9-]*)/g)) {
      const a = m[1].replace(/-$/, "");
      if (INERT.has(a)) continue;
      if (!attrs.has(a)) fail(file, `attribute ${a}`);
    }
  }
}

if (bad.size) {
  for (const [file, set] of bad) console.error(`${file} names things that the kit does not define:\n  ${[...set].sort().join("\n  ")}`);
  console.error("Fix the docs, or add the definition to the kit.");
  process.exit(1);
}
console.log("llms.txt and GUIDE.md name only classes, tokens and attributes that the kit defines");
