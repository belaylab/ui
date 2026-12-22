// SPDX-License-Identifier: Unlicense
// Communication log demo: mock data, filters, search, uptime strip. Plain JS, no dependencies.
(() => {
const $ = (id) => document.getElementById(id);
const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const p2 = (n) => String(n).padStart(2, "0");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const ICON = (id, cls = "bl-icon") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="../icons/lucide.svg#${id}"/></svg>`;

// ---- formatting ------------------------------------------------------------
const hms = (d) => `${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`;
const fmtDay = (t) => { const d = new Date(t); return `${MON[d.getMonth()]} ${d.getDate()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const fmtTime = (t) => {
  const d = new Date(t), n = new Date();
  return d.toDateString() === n.toDateString() ? hms(d) : `${MON[d.getMonth()]} ${d.getDate()} ${hms(d)}`;
};
const toInput = (t) => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${hms(d)}`; };
const fromInput = (v) => (v ? new Date(v).getTime() : null);
function span(ms) {
  const m = Math.floor(ms / MIN);
  if (m < 1) return "under a minute";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h ${m % 60} min`;
  return `${Math.floor(h / 24)} d ${h % 24} h`;
}
function slotLabel(ms) {
  return ms % HOUR === 0 ? `${ms / HOUR} hour${ms === HOUR ? "" : "s"}` : `${ms / MIN} min`;
}

// ---- mock data ------------------------------------------------------------
let seed = 20261215;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const chance = (p) => rnd() < p;

const START = Date.now();
const ROUTERS = [
  { uid: "a", prefix: "A", name: "Router A", start: START - 30 * DAY, outages: [[26 * DAY, 41 * MIN], [9 * DAY, 3 * MIN], [31 * HOUR, 7 * MIN], [3.2 * HOUR, 2 * MIN]] },
  { uid: "b", prefix: "B", name: "Router B", start: START - 12 * DAY, outages: [[10 * DAY, 15 * MIN], [2 * DAY, HOUR], [5 * HOUR, 22 * MIN], [7 * MIN, null]] },
].map((r) => ({ ...r, outages: r.outages.map(([ago, d]) => [START - ago, d == null ? Infinity : START - ago + d]) }));
const router = (uid) => ROUTERS.find((r) => r.uid === uid);
const downAt = (r, t) => r.outages.some(([a, b]) => t >= a && t < b);

const SRC = ["CAM 1", "CAM 2", "CAM 3", "CAM 4", "CAM 5", "CAM 6", "PGM", "PVW", "CG 1", "CG 2", "VTR 1", "VTR 2", "REPLAY 1", "REPLAY 2", "SAT 1", "SAT 2", "BARS", "BLACK", "STUDIO A", "STUDIO B"];
const DST = ["MON 1", "MON 2", "MON 3", "MON 4", "MON 5", "MON 6", "MON 7", "MON 8", "REC 1", "REC 2", "REC 3", "REC 4", "MV 1", "MV 2", "MV 3", "MV 4", "AUX 1", "AUX 2", "AUX 3", "PGM OUT"];
const USERS = ["Dana", "Marcus", "Priya", "Tomas"];
const IPS = ["10.0.0.41", "10.0.0.57", "10.0.0.63", "10.0.2.12"];
const KEYS = ["ops-dashboard", "tally-bridge", "panel-gallery"];
const lvlName = (n) => (n === 1 ? "V" : `A${n - 1}`);

const KINDS = [
  { id: "connect", label: "Connects" }, { id: "interrogate", label: "Interrogates" }, { id: "keepalive", label: "Keepalives" },
  { id: "dump", label: "Dumps" }, { id: "names", label: "Name requests" }, { id: "other", label: "Other" },
  { id: "browser", label: "Browsers" }, { id: "command", label: "Commands" }, { id: "api", label: "API" },
  { id: "link", label: "Router link" }, { id: "settings", label: "Settings saves" },
];
const DEFAULT_KINDS = ["connect", "command", "link"];
const MSG = { connect: "Connect", salvo: "Salvo stage", salvoGo: "Salvo go", protect: "Protect set", interrogate: "Interrogate", keepalive: "Keepalive", dump: "Tally dump", pdump: "Protect dump", names: "Source names", dnames: "Destination names", other: "Other", browser: "Browser", command: "Command", api: "API", link: "Router link", server: "Server", settings: "Settings save" };
const GROUP = { salvo: "connect", salvoGo: "connect", protect: "connect", pdump: "dump", dnames: "names", server: "link" };
const EVENT = new Set(["browser", "command", "api", "link", "server", "settings"]);
const WHY = { take: "Take", undo: "Undo", retry: "Retry", check: "Check before take", resync: "Resync", keepalive: "Link check", names: "Re-read names (timer)", connect: "WebSocket connected", disconnect: "WebSocket dropped", rereadNames: "Re-read names", clearHistory: "Clear history", userSignIn: "Sign in", read: "Log read", authFailed: "Sign-in failed", keyCreate: "Key made", up: "Link up", down: "Link down", start: "Server started", stop: "Server stopped", save: "Settings saved", protect: "Protect", salvo: "Router salvo" };
const CMD = { connect: "82", interrogate: "81", keepalive: "7e", dump: "95", names: "6a", other: "00", salvo: "f8", salvoGo: "79", protect: "8c", pdump: "93", dnames: "6b" };

const rows = [];
let nextId = 1;
function add(t, kind, o = {}) {
  const e = { id: nextId++, t, kind, router: null, level: 0, src: -1, dst: -1, why: "", by: "", note: "", result: "ok", tries: 1, ms: null, hex: "", fields: null, ...o };
  e.group = GROUP[kind] || kind;
  rows.push(e);
  return e;
}
function hex(kind, e) {
  const b = ["10", "02", CMD[kind] || "00"];
  if (e.dst >= 0) b.push(p2(e.dst >> 8).replace(/^(\d)(\d)$/, "$1$2"), (e.dst & 255).toString(16).padStart(2, "0"), (e.src & 255).toString(16).padStart(2, "0"));
  b.push((Math.floor(rnd() * 256)).toString(16).padStart(2, "0"), "10", "03");
  return b.join(" ");
}
function routerMsg(t, kind, o = {}) {
  const r = o.r || (chance(0.7) ? ROUTERS[0] : ROUTERS[1]);
  if (t < r.start) return null;
  const e = { router: r.uid, ...o };
  delete e.r;
  if (downAt(r, t)) { e.result = "unsent"; e.tries = 0; e.ms = null; }
  else if (chance(0.012)) { e.result = "nak"; e.tries = 3; }
  else {
    e.result = "ack"; e.tries = chance(0.012) ? 2 : 1;
    e.ms = chance(0.012) ? 300 + Math.floor(rnd() * 500) : 8 + Math.floor(rnd() * 80);
  }
  e.hex = hex(kind, e);
  return add(t, kind, e);
}

(function build() {
  if (new URLSearchParams(location.search).has("empty")) return;
  const rt = () => (chance(0.62) ? START - rnd() * DAY : START - DAY - rnd() * 29 * DAY);
  for (let i = 0; i < 1300; i++) {
    const t = rt(), x = rnd();
    const dst = Math.floor(rnd() * DST.length), src = Math.floor(rnd() * SRC.length), level = 1 + Math.floor(rnd() * 16);
    if (x < 0.34) routerMsg(t, "connect", { dst: dst + 1, src: src + 1, level, why: pick(["take", "take", "take", "undo", "retry"]), by: pick(USERS) });
    else if (x < 0.44) routerMsg(t, "salvo", { dst: dst + 1, src: src + 1, level, why: "salvo", by: pick(USERS) });
    else if (x < 0.5) routerMsg(t, "salvoGo", { why: "salvo", by: pick(USERS) });
    else if (x < 0.53) routerMsg(t, "protect", { dst: dst + 1, src: -1, level, why: "protect", by: pick(USERS) });
    else if (x < 0.65) routerMsg(t, "interrogate", { dst: dst + 1, src: -1, level, why: pick(["check", "check", "resync"]) });
    else if (x < 0.69) routerMsg(t, "dump", { why: "resync" });
    else if (x < 0.72) routerMsg(t, "pdump", { why: "resync" });
    else if (x < 0.76) routerMsg(t, pick(["names", "dnames"]), { why: "names" });
    else if (x < 0.78) routerMsg(t, "other", { why: "resync" });
    else if (x < 0.86) add(t, "browser", { why: pick(["connect", "disconnect"]), by: pick(IPS) });
    else if (x < 0.95) {
      const why = pick(["take", "take", "undo", "rereadNames", "clearHistory", "userSignIn", "userSignIn"]);
      const refused = chance(why === "userSignIn" ? 0.2 : 0.05);
      const e = { why, by: pick(USERS), result: refused ? "refused" : "ok", note: why === "userSignIn" ? (refused ? "Wrong PIN" : "PIN accepted") : refused ? "Destination protected" : "" };
      if (why === "take" || why === "undo") { e.dst = dst + 1; e.src = src + 1; e.level = level; }
      add(t, "command", e);
    } else if (x < 0.99) {
      const why = pick(["read", "read", "read", "take", "authFailed", "keyCreate"]);
      add(t, "api", { why, by: why === "authFailed" ? "10.0.2.99" : pick(KEYS), result: why === "authFailed" ? "refused" : "ok", note: why === "authFailed" ? "3 attempts in a minute" : "" });
    } else {
      const fields = pick([
        [{ section: "Router", label: "Address", from: "10.0.0.20:8910", to: "10.0.0.21:8910" }],
        [{ section: "Levels", label: "Level count", from: "16", to: "8" }, { section: "Levels", label: "Numbering", from: "1...N", to: "V, A1..." }],
        [{ section: "Access", label: "Lock the log", from: "off", to: "changed" }],
      ]);
      add(t, "settings", { why: "save", by: pick(USERS), fields, note: `${fields.length} field${fields.length > 1 ? "s" : ""} changed` });
    }
  }
  // Keepalives every 10 minutes for the last day, per router.
  for (const r of ROUTERS) for (let t = START - DAY; t < START; t += 10 * MIN) routerMsg(t + rnd() * MIN, "keepalive", { r, why: "keepalive" });
  // Link rows follow the outages, so the table and the strip agree.
  for (const r of ROUTERS) {
    for (const [a, b] of r.outages) {
      add(a, "link", { router: r.uid, why: "down", result: "down", note: "Connection refused" });
      if (b !== Infinity) add(b, "link", { router: r.uid, why: "up", result: "up", note: `Down for ${span(b - a)}` });
    }
  }
  add(START - 30 * DAY + 5 * MIN, "server", { why: "start" });
  add(START - 9 * DAY - 2 * MIN, "server", { why: "stop" });
  add(START - 9 * DAY, "server", { why: "start" });
  rows.sort((a, b) => b.t - a.t);
})();

// ---- row words -------------------------------------------------------------
const isEvent = (e) => EVENT.has(e.kind);
const whyLabel = (e) => (e.why ? WHY[e.why] || e.why : "");
function resultOf(e) {
  if (isEvent(e)) {
    const tone = { ok: "ok", up: "ok", refused: "error", down: "error" }[e.result] || "idle";
    const word = { ok: "Ok", up: "Up", down: "Down", refused: "Refused" }[e.result] || e.result;
    return [tone, word];
  }
  if (e.result === "ack") return e.tries > 1 ? ["warn", `ACK after ${e.tries} tries`] : ["ok", "ACK"];
  if (e.result === "nak") return ["error", "NAK"];
  return ["error", "Not sent"];
}
const problem = (e) => resultOf(e)[0] === "warn" || resultOf(e)[0] === "error";
const nameOf = (list, n) => (n > 0 ? list[(n - 1) % list.length] : "");
const srcName = (e) => nameOf(SRC, e.src);
const dstName = (e) => nameOf(DST, e.dst);
const routerWord = (e) => (e.router ? router(e.router).name : "");
const levelWord = (e) => (e.level ? lvlName(e.level) : "");

// Search looks at every column a reader can see, as one lower-case string.
const hay = new WeakMap();
function haystack(e) {
  let h = hay.get(e);
  if (!h) {
    h = [fmtTime(e.t), MSG[e.kind], routerWord(e), levelWord(e), e.dst > 0 ? `${e.dst} ${dstName(e)}` : "", e.src > 0 ? `${e.src} ${srcName(e)}` : "", whyLabel(e), e.by, e.note, resultOf(e)[1], e.hex,
      (e.fields || []).map((f) => `${f.section} ${f.label} ${f.from} ${f.to}`).join(" ")].join(" ").toLowerCase();
    hay.set(e, h);
  }
  return h;
}

// Source and destination expressions: commas separate terms; a number or range matches the number, other text matches
// the name; a term starting with ! leaves matches out; only ! terms means everything else.
function parseExpr(text) {
  const terms = text.split(",").map((s) => s.trim()).filter(Boolean).map((s) => {
    const not = s.startsWith("!");
    const body = (not ? s.slice(1) : s).trim().toLowerCase();
    const m = /^(\d+)\s*(?:-\s*(\d+))?$/.exec(body);
    return { not, body, lo: m ? +m[1] : null, hi: m ? +(m[2] || m[1]) : null };
  }).filter((t) => t.body);
  if (!terms.length) return null;
  const hit = (t, n, name) => (t.lo != null ? n >= Math.min(t.lo, t.hi) && n <= Math.max(t.lo, t.hi) : name.toLowerCase().includes(t.body));
  return (n, name) => {
    const inc = terms.filter((t) => !t.not), exc = terms.filter((t) => t.not);
    if (exc.some((t) => hit(t, n, name))) return false;
    return !inc.length || inc.some((t) => hit(t, n, name));
  };
}

// ---- state -----------------------------------------------------------------
const PRESETS = [{ id: "1h", label: "1 hour", span: HOUR }, { id: "24h", label: "24 hours", span: DAY }, { id: "7d", label: "7 days", span: 7 * DAY }, { id: "30d", label: "30 days", span: 30 * DAY }];
const SLOTS = [MIN, 5 * MIN, 15 * MIN, 30 * MIN, HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY, 7 * DAY];
const MAX_BARS = 170;
const slotFor = (from, to) => { const s = Math.max(to - from, MIN); return SLOTS.find((x) => s / x <= MAX_BARS) || DAY * Math.ceil(s / MAX_BARS / DAY); };

const KEY = "blui-log-filter";
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const state = {
  kinds: new Set((saved.kinds || DEFAULT_KINDS).filter((k) => KINDS.some((g) => g.id === k))),
  problems: !!saved.problems,
  routers: new Set((saved.routers || []).filter((u) => router(u))),
  src: saved.src || "", dst: saved.dst || "", q: saved.q || "",
  sort: saved.sort && saved.sort.col ? saved.sort : { col: "time", dir: "desc" },
};
if (!state.kinds.size) DEFAULT_KINDS.forEach((k) => state.kinds.add(k));
let chipOn = "24h", slotMode = null, loading = true, selected = null, shown = 100, live = true, lastFocus = null;
const PAGE = 100;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ kinds: [...state.kinds], problems: state.problems, routers: [...state.routers], src: state.src, dst: state.dst, q: state.q, sort: state.sort })); } catch { /* storage off */ } };

const allKinds = () => state.kinds.size === KINDS.length;
function passes(e, m) {
  const from = fromInput($("from").value), to = fromInput($("to").value);
  if (from != null && e.t < from) return false;
  if (to != null && e.t > to + 999) return false;
  if (!allKinds() && !state.kinds.has(e.group)) return false;
  if (state.routers.size && e.router && !state.routers.has(e.router)) return false;
  if (state.problems && !problem(e)) return false;
  if (m.src && (e.src < 1 || !m.src(e.src, srcName(e)))) return false;
  if (m.dst && (e.dst < 1 || !m.dst(e.dst, dstName(e)))) return false;
  if (m.words.length) { const h = haystack(e); if (!m.words.every((w) => h.includes(w))) return false; }
  return true;
}
const SORT = {
  time: (e) => e.t, message: (e) => MSG[e.kind], level: (e) => e.level || null, dst: (e) => (e.dst > 0 ? e.dst : null), src: (e) => (e.src > 0 ? e.src : null),
  why: (e) => whyLabel(e) || null, result: (e) => { const t = resultOf(e)[0]; return (t === "error" ? 2 : t === "warn" ? 1 : 0) * 1e6 + e.tries; }, ms: (e) => e.ms,
};
function sorted(list) {
  const key = SORT[state.sort.col], dir = state.sort.dir === "asc" ? 1 : -1;
  return list.slice().sort((a, b) => {
    const x = key(a), y = key(b);
    if (x == null || y == null) return x == null ? (y == null ? b.t - a.t : 1) : -1;
    const c = typeof x === "string" ? x.localeCompare(y, undefined, { numeric: true, sensitivity: "base" }) : x - y;
    return c * dir || b.t - a.t;
  });
}
function filtered() {
  const m = { src: parseExpr(state.src), dst: parseExpr(state.dst), words: state.q.toLowerCase().split(/\s+/).filter(Boolean) };
  return sorted(rows.filter((e) => passes(e, m)));
}

// ---- render: table ---------------------------------------------------------
function renderRows() {
  $("grid").setAttribute("aria-busy", String(loading));
  const none = $("empty");
  if (loading) {
    $("rows").innerHTML = Array.from({ length: 10 }, () => `<tr><td colspan="8"><span class="bl-skeleton bl-skeleton--row"></span></td></tr>`).join("");
    none.hidden = true; $("tbl").hidden = false; $("count").textContent = "Loading…"; $("older").hidden = true;
    return;
  }
  const list = filtered();
  const part = list.slice(0, shown);
  $("tbl").hidden = !part.length;
  none.hidden = !!part.length;
  const bare = !rows.length;
  $("empty-title").textContent = bare ? "The log is empty" : "Nothing matches";
  $("empty-msg").textContent = bare ? "Nothing has been sent to a router yet. New messages appear here as they go out." : "No entry in the log matches these filters. A search or a time range can hide entries that the Show chips would let through.";
  $("clear").hidden = bare;
  const dash = `<span class="bl-text-muted" aria-hidden="true">&ndash;</span><span class="bl-sr-only">none</span>`;
  $("rows").innerHTML = part.map((e) => {
    const [tone, word] = resultOf(e);
    const dst = e.dst > 0 ? `<span class="bl-num">${e.dst}</span> ${esc(dstName(e))}` : dash;
    const src = e.src > 0 ? `<span class="bl-num">${e.src}</span> ${esc(srcName(e))}` : dash;
    const why = e.why ? `${esc(whyLabel(e))}${e.by ? ` <span class="bl-text-muted">${esc(e.by)}</span>` : ""}` : dash;
    const msg = `${esc(MSG[e.kind])}${e.router ? ` <span class="bl-text-muted">${esc(router(e.router).name)}</span>` : ""}${isEvent(e) && e.note ? ` <span class="bl-text-muted">${esc(e.note)}</span>` : ""}`;
    return `<tr tabindex="0" data-id="${e.id}"${e.id === selected ? ' aria-selected="true"' : ""}${tone === "error" ? ' class="bl-rolebar--error"' : ""}>
      <td class="bl-num">${fmtTime(e.t)}</td><td class="log-msg">${msg}</td><td>${e.level ? lvlName(e.level) : dash}</td><td>${dst}</td><td>${src}</td><td>${why}</td>
      <td><span class="bl-status"><span class="bl-dot bl-dot--${tone}" aria-hidden="true"></span>${esc(word)}</span></td>
      <td class="bl-num">${e.ms != null ? `${e.ms} ms` : dash}</td></tr>`;
  }).join("");
  const filt = list.length !== rows.length;
  $("count").textContent = `${part.length < list.length ? `Showing ${part.length} of ` : ""}${list.length.toLocaleString()} ${filt ? "matching " : ""}entr${list.length === 1 ? "y" : "ies"}${filt ? ` (${rows.length.toLocaleString()} in the log)` : ""}`;
  $("older").hidden = part.length >= list.length;
}

// ---- render: filters -------------------------------------------------------
function renderChips() {
  const all = allKinds();
  $("kinds").innerHTML = [`<button type="button" class="bl-chip${all ? " bl-chip--selected" : ""}" data-kind="all" aria-pressed="${all}">All</button>`]
    .concat(KINDS.map((k) => { const on = !all && state.kinds.has(k.id); return `<button type="button" class="bl-chip${on ? " bl-chip--selected" : ""}" data-kind="${k.id}" aria-pressed="${on}">${k.label}</button>`; })).join("");
  const rAll = !state.routers.size;
  $("routers").innerHTML = [`<button type="button" class="bl-chip${rAll ? " bl-chip--selected" : ""}" data-router="all" aria-pressed="${rAll}">All</button>`]
    .concat(ROUTERS.map((r) => { const on = state.routers.has(r.uid); return `<button type="button" class="bl-chip${on ? " bl-chip--selected" : ""}" data-router="${r.uid}" aria-pressed="${on}">${r.name}</button>`; })).join("");
  $("problems").classList.toggle("bl-chip--selected", state.problems);
  $("problems").setAttribute("aria-pressed", String(state.problems));
}
function renderSort() {
  document.querySelectorAll("th[data-sort]").forEach((th) => {
    th.setAttribute("aria-sort", th.dataset.sort === state.sort.col ? (state.sort.dir === "asc" ? "ascending" : "descending") : "none");
  });
}
function renderRanges() {
  $("ranges").innerHTML = PRESETS.map((p) => `<input type="radio" name="range" class="bl-btn-check" id="r-${p.id}" value="${p.id}"${chipOn === p.id ? " checked" : ""}><label class="bl-btn bl-btn--sm" for="r-${p.id}">${p.label} (${slotLabel(slotFor(0, p.span))})</label>`).join("");
  $("clear-times").hidden = !($("from").value || $("to").value);
}

// ---- render: uptime --------------------------------------------------------
function uptimeRange() {
  const now = Date.now(), to = fromInput($("to").value) ?? now;
  const from = fromInput($("from").value) ?? Math.min(to, now) - DAY;
  return { from, to: Math.max(to, from + MIN), now };
}
const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
function slots(r, rng) {
  const slot = slotFor(rng.from, rng.to), n = Math.ceil((rng.to - rng.from) / slot);
  const bad = new Array(n).fill(0);
  for (const e of rows) {
    if (e.router !== r.uid || e.t < rng.from || e.t >= rng.to) continue;
    if ((resultOf(e)[0] !== "ok" && !isEvent(e)) || (e.ms || 0) > 300) bad[Math.min(n - 1, Math.floor((e.t - rng.from) / slot))]++;
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = rng.from + i * slot, b = Math.min(a + slot, rng.to), end = Math.min(b, rng.now);
    const known = overlap(a, end, r.start, Infinity);
    const down = r.outages.reduce((s, [x, y]) => s + overlap(Math.max(a, r.start), end, x, y), 0);
    const up = known - down;
    const color = !known ? "idle" : !up ? "error" : down || bad[i] ? "warn" : "ok";
    out.push({ a, b, known, up, bad: bad[i], color });
  }
  return { slot, list: out };
}
const STATE_WORD = { ok: "Up", warn: "Partial", error: "Down", idle: "No record" };
function barText(s) {
  const bits = [`${fmtDay(s.a)} to ${fmtDay(s.b)}`, STATE_WORD[s.color]];
  if (s.known) bits.push(`up ${span(s.up)} of ${span(s.known)}`);
  if (s.bad) bits.push(`${s.bad} message${s.bad === 1 ? "" : "s"} failed, retried or slow`);
  return bits.join(", ");
}
function renderUptime() {
  const rng = uptimeRange();
  const label = chipOn ? PRESETS.find((p) => p.id === chipOn).label : "this range";
  const html = ROUTERS.map((r) => {
    const { slot, list } = slots(r, rng);
    const known = list.reduce((s, x) => s + x.known, 0), up = list.reduce((s, x) => s + x.up, 0);
    const outs = r.outages.filter(([a, b]) => b > rng.from && a < rng.to && a >= r.start).length;
    const down = downAt(r, rng.now);
    const last = down ? r.outages.find(([a, b]) => rng.now >= a && rng.now < b)[0] : Math.max(r.start, ...r.outages.filter(([, b]) => b <= rng.now).map(([, b]) => b));
    const pct = known ? `${(Math.floor((up / known) * 1000) / 10).toFixed(1)}% up over ${label}` : "No record in this range";
    const head = `<span class="bl-text-strong">${r.name}</span>
      <span class="bl-status"><span class="bl-dot bl-dot--${down ? "error" : "ok"}" aria-hidden="true"></span>${down ? "Down" : "Up"} for ${span(rng.now - last)}</span>
      <span class="bl-hint">${pct}${known ? `, ${outs} outage${outs === 1 ? "" : "s"}` : ""}</span>`;
    const bars = list.map((s, i) => `<button type="button" class="bl-dot bl-dot--${s.color}" data-i="${i}" data-r="${r.uid}" tabindex="${i === 0 ? 0 : -1}" aria-pressed="${!!slotMode && slotMode.router === r.uid && slotMode.from === s.a}" aria-label="${esc(`${r.name}, ${barText(s)}`)}"></button>`).join("");
    r.list = list;
    return `<div class="log-up"><div class="log-up__head">${head}</div><div class="log-bars" role="group" aria-label="${r.name} uptime, ${slotLabel(slot)} per bar">${bars}</div></div>`;
  }).join("");
  $("uptime").innerHTML = `<div class="log-ups">${html}</div>`;
}

function renderBanner() {
  $("slot-banner").hidden = !slotMode;
  if (slotMode) $("slot-text").textContent = `One bar of ${router(slotMode.router).name}: ${fmtDay(slotMode.from)} to ${fmtDay(slotMode.to)}. The table shows only this slot, newest first.`;
}
function renderAll() { renderChips(); renderSort(); renderRanges(); renderBanner(); renderUptime(); renderRows(); }
const refilter = () => { shown = PAGE; save(); renderChips(); renderRanges(); renderRows(); };

// ---- events ----------------------------------------------------------------
$("kinds").addEventListener("click", (e) => {
  const b = e.target.closest("[data-kind]"); if (!b) return;
  const id = b.dataset.kind;
  if (id === "all") KINDS.forEach((k) => state.kinds.add(k.id));
  else if (allKinds()) { state.kinds.clear(); state.kinds.add(id); }
  else { state.kinds.has(id) ? state.kinds.delete(id) : state.kinds.add(id); if (!state.kinds.size) KINDS.forEach((k) => state.kinds.add(k.id)); }
  refilter();
  $("kinds").querySelector(`[data-kind="${id}"]`).focus();
});
$("routers").addEventListener("click", (e) => {
  const b = e.target.closest("[data-router]"); if (!b) return;
  const id = b.dataset.router, uids = ROUTERS.map((r) => r.uid);
  if (id === "all") state.routers.clear();
  else {
    const now = [...state.routers];
    const next = !now.length ? [id] : uids.filter((u) => (u === id ? !now.includes(u) : now.includes(u)));
    state.routers = new Set(next.length === uids.length ? [] : next);
  }
  refilter();
  $("routers").querySelector(`[data-router="${id}"]`).focus();
});
$("problems").addEventListener("click", () => { state.problems = !state.problems; refilter(); });
for (const [id, k] of [["src", "src"], ["dst", "dst"], ["q", "q"]]) $(id).addEventListener("input", (e) => { state[k] = e.target.value; refilter(); });
$("ranges").addEventListener("change", (e) => {
  const p = PRESETS.find((x) => x.id === e.target.value); if (!p) return;
  chipOn = p.id; slotMode = null;
  $("from").value = toInput(Date.now() - p.span); $("to").value = "";
  shown = PAGE; renderAll();
});
function manualTimes() { chipOn = null; slotMode = null; shown = PAGE; renderAll(); }
$("from").addEventListener("change", manualTimes);
$("to").addEventListener("change", manualTimes);
$("clear-times").addEventListener("click", () => { chipOn = null; slotMode = null; $("from").value = ""; $("to").value = ""; shown = PAGE; renderAll(); });
function resetFilters() {
  KINDS.forEach((k) => state.kinds.add(k.id)); state.problems = false; state.routers.clear(); state.src = state.dst = state.q = "";
  $("src").value = $("dst").value = $("q").value = ""; $("from").value = $("to").value = ""; chipOn = null; slotMode = null;
  shown = PAGE; save(); renderAll();
}
$("reset").addEventListener("click", resetFilters);
$("clear").addEventListener("click", resetFilters);
$("older").addEventListener("click", () => { shown += PAGE; renderRows(); });

function sortBy(th) {
  const col = th.dataset.sort;
  state.sort = state.sort.col === col ? { col, dir: state.sort.dir === "asc" ? "desc" : "asc" } : { col, dir: col === "time" ? "desc" : "asc" };
  shown = PAGE; save(); renderSort(); renderRows();
  document.querySelector(`th[data-sort="${col}"]`).focus();
}
document.querySelector("#tbl thead").addEventListener("click", (e) => { const th = e.target.closest("th[data-sort]"); if (th) sortBy(th); });
document.querySelector("#tbl thead").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { const th = e.target.closest("th[data-sort]"); if (th) { e.preventDefault(); sortBy(th); } } });

// Uptime bars: one tab stop per router, arrows move, a press shows that slot.
const readout = (t) => { $("readout").textContent = t; };
const DEFAULT_READOUT = $("readout").textContent;
function barOf(el) { const b = el.closest(".bl-dot[data-r]"); return b && { r: router(b.dataset.r), s: router(b.dataset.r).list[+b.dataset.i], b }; }
// Shows the two palettes on one graph; GUIDE.md section 4 tells an application to use traditional.
function applyPalette() {
  if ($("pal-traditional").checked) $("up").dataset.blStatus = "traditional";
  else delete $("up").dataset.blStatus;
}
$("palette").addEventListener("change", applyPalette);
applyPalette();  // a reload can restore the radio
$("uptime").addEventListener("mouseover", (e) => { const x = barOf(e.target); if (x) readout(`${x.r.name}: ${barText(x.s)}`); });
$("uptime").addEventListener("mouseout", () => readout(DEFAULT_READOUT));
$("uptime").addEventListener("focusin", (e) => { const x = barOf(e.target); if (x) readout(`${x.r.name}: ${barText(x.s)}`); });
$("uptime").addEventListener("click", (e) => {
  const x = barOf(e.target); if (!x) return;
  const was = slotMode && slotMode.router === x.r.uid && slotMode.from === x.s.a;
  if (was) { backFromSlot(); return; }
  const prev = slotMode ? slotMode.prev : { from: $("from").value, to: $("to").value, chip: chipOn, sort: { ...state.sort } };
  const view = slotMode ? slotMode.view : uptimeRange();
  slotMode = { router: x.r.uid, from: x.s.a, to: x.s.b, prev, view };
  $("from").value = toInput(x.s.a); $("to").value = toInput(x.s.b - 1000); chipOn = null; state.sort = { col: "time", dir: "desc" };
  shown = PAGE; renderSort(); renderRanges(); renderBanner(); renderRows();
  document.querySelectorAll("#uptime .bl-dot").forEach((d) => d.setAttribute("aria-pressed", String(d === x.b)));
});
$("uptime").addEventListener("keydown", (e) => {
  const x = barOf(e.target); if (!x) return;
  const all = [...x.b.parentNode.children], i = all.indexOf(x.b);
  const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
  if (to == null) return;
  e.preventDefault();
  const next = all[Math.max(0, Math.min(all.length - 1, to))];
  all.forEach((d) => d.setAttribute("tabindex", d === next ? "0" : "-1"));
  next.focus();
});
function backFromSlot() {
  if (!slotMode) return;
  const { prev } = slotMode;
  slotMode = null; $("from").value = prev.from; $("to").value = prev.to; chipOn = prev.chip; state.sort = prev.sort;
  shown = PAGE; renderAll();
}
$("slot-back").addEventListener("click", backFromSlot);

// Detail drawer.
function open(id) {
  const e = rows.find((x) => x.id === id); if (!e) return;
  selected = id;
  const [tone, word] = resultOf(e);
  $("d-title").textContent = `${MSG[e.kind]}${e.why ? `: ${whyLabel(e)}` : ""}`;
  const kv = [["Time", new Date(e.t).toLocaleString()], ["Message", MSG[e.kind]], ["Router", routerWord(e) || "None"], ["Reason", whyLabel(e) || "None"], ["By", e.by || "None"],
    ["Level", e.level ? `${e.level} (${lvlName(e.level)})` : "None"], ["Destination", e.dst > 0 ? `${e.dst} ${dstName(e)}` : "None"], ["Source", e.src > 0 ? `${e.src} ${srcName(e)}` : "None"],
    ["Result", `${word}`], ["Tries", isEvent(e) ? "None" : e.tries], ["ACK time", e.ms != null ? `${e.ms} ms` : "None"], ["Note", e.note || "None"]];
  $("d-kv").innerHTML = kv.map(([k, v]) => `<div class="bl-kv__item"><dt class="bl-kv__key">${k}</dt><dd class="bl-kv__val">${esc(v)}</dd></div>`).join("")
    + (e.hex ? `<div class="bl-kv__item"><dt class="bl-kv__key">Bytes</dt><dd class="bl-kv__val bl-text-mono log-hex">${esc(e.hex)}</dd></div>` : "");
  $("d-fields").innerHTML = e.fields ? `<h3 class="bl-label">Changed fields</h3><ul class="log-fields">${e.fields.map((f) => `<li>${esc(f.section)}: ${esc(f.label)}: <span class="bl-text-muted">${esc(f.from)}</span> &rarr; ${esc(f.to)}</li>`).join("")}</ul>` : "";
  $("detail").classList.add("bl-drawer--open");
  lastFocus = document.activeElement;
  renderRows();
  setTimeout(() => $("d-close").focus(), 0);
}
function closeDetail() {
  if (!$("detail").classList.contains("bl-drawer--open")) return;
  $("detail").classList.remove("bl-drawer--open");
  const id = selected; selected = null; renderRows();
  const row = document.querySelector(`tr[data-id="${id}"]`);
  (row || lastFocus || document.body).focus();
}
$("rows").addEventListener("click", (e) => { const r = e.target.closest("tr[data-id]"); if (r) open(+r.dataset.id); });
$("rows").addEventListener("keydown", (e) => {
  const r = e.target.closest("tr[data-id]"); if (!r) return;
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(+r.dataset.id); }
  else if (e.key === "ArrowDown" && r.nextElementSibling) { e.preventDefault(); r.nextElementSibling.focus(); }
  else if (e.key === "ArrowUp" && r.previousElementSibling) { e.preventDefault(); r.previousElementSibling.focus(); }
});
$("d-close").addEventListener("click", closeDetail);
document.addEventListener("keydown", (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); $("q").focus(); $("q").select(); }
  else if (e.key === "Escape") {
    if (document.activeElement === $("q") && $("q").value) { $("q").value = ""; state.q = ""; refilter(); }
    else closeDetail();
  }
});

// Downloads: the whole log through the same filters, never only the rows on screen.
const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function csv(list, name) {
  const head = ["Time", "Message", "Router", "Level", "Destination", "Source", "Reason", "By", "Result", "Tries", "ACK ms", "Note", "Bytes"];
  const lines = [head].concat(list.map((e) => [toInput(e.t), MSG[e.kind], routerWord(e), levelWord(e), e.dst > 0 ? `${e.dst} ${dstName(e)}` : "", e.src > 0 ? `${e.src} ${srcName(e)}` : "", whyLabel(e), e.by, resultOf(e)[1], isEvent(e) ? "" : e.tries, e.ms ?? "", e.note, e.hex]));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.map((l) => l.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
$("dl-rows").addEventListener("click", () => csv(filtered(), "log-filtered.csv"));
$("dl-full").addEventListener("click", () => csv(rows.slice().sort((a, b) => a.t - b.t), "log-full.csv"));

// Live and reload.
$("live").addEventListener("change", (e) => { live = e.target.checked; });
setInterval(() => {
  if (!live || loading || document.hidden) return;
  const r = pick(ROUTERS), dst = Math.floor(rnd() * DST.length), src = Math.floor(rnd() * SRC.length);
  const e = routerMsg(Date.now(), "connect", { r, dst: dst + 1, src: src + 1, level: 1 + Math.floor(rnd() * 16), why: "take", by: pick(USERS) });
  if (!e) return;
  // A re-render would drop focus from the row being read, so it waits until focus leaves the table.
  if (!slotMode && !$("rows").contains(document.activeElement)) renderRows();
}, 4000);
setInterval(() => { if (!loading && !$("uptime").contains(document.activeElement)) renderUptime(); }, 30000);

function load() {
  loading = true; renderRows();
  setTimeout(() => { loading = false; renderRows(); }, 900);
}
$("reload").addEventListener("click", load);

if (!rows.length) { live = false; $("live").checked = false; }
$("src").value = state.src; $("dst").value = state.dst; $("q").value = state.q;
$("from").value = toInput(Date.now() - DAY);
if (ROUTERS.length < 2) $("routers-line").hidden = true;
renderAll();
load();
})();
