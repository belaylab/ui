// SPDX-License-Identifier: GPL-3.0-or-later
// Behaviour for the demo site only. The system's own scripts are in js/;
// everything here is the "app JS" the README says you supply (tabs, toasts),
// plus the documentation chrome (snippets, TOC). Preferences live in js/prefs.js.

const root = document.documentElement;
const $ = (sel, scope = document) => scope.querySelector(sel);
const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// ---- ?instant and ?only: for linking and screenshots (js/prefs.js reads
// ?theme, ?density and ?scale) ----

{
  const q = new URLSearchParams(location.search);
  if (q.has("instant")) root.style.scrollBehavior = "auto";
  // ?only=id,id shows just those sections (for screenshots and focused links).
  if (q.get("only")) {
    const keep = q.get("only").split(",");
    document.querySelectorAll(".demo-sec").forEach((sec) => { sec.hidden = !keep.includes(sec.id); });
  }
}

// ---- snippets: each example shows its own markup --------------------------

function dedent(text) {
  const lines = text.replace(/^\n+|\s+$/g, "").split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(indent)).join("\n");
}

$$(".demo-ex").forEach((ex) => {
  const view = $(".demo-ex__view", ex);
  // The snippet box, not a pre that the example itself shows.
  if (!view) return;
  let code = $$("pre code", ex).find((c) => !view.contains(c));
  // index.html carries no snippet blocks; build one so the markup under each
  // example is always the markup that renders it.
  if (!code) {
    const box = document.createElement("details");
    box.className = "demo-ex__code";
    box.innerHTML = "<summary>Markup</summary><pre><code></code></pre>";
    ex.append(box);
    code = $("code", box);
  }
  const clone = view.cloneNode(true);
  $$("[data-demo-only]", clone).forEach((n) => n.remove());
  $$("[data-demo-attr]", clone).forEach((n) => n.removeAttribute("data-demo-attr"));
  // demo-* classes are reference-page layout; agents copy snippets, so they go.
  $$("[class*='demo-']", clone).forEach((n) => {
    n.classList.remove(...[...n.classList].filter((c) => c.startsWith("demo-")));
    if (!n.classList.length) n.removeAttribute("class");
  });
  code.textContent = dedent(clone.innerHTML);
  const summary = $("summary", ex);
  if (summary && !$("[data-copy]", summary)) {
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "bl-btn bl-btn--ghost bl-btn--sm";
    copy.dataset.copy = "";
    copy.textContent = "Copy";
    copy.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      try { await navigator.clipboard.writeText(code.textContent); copy.textContent = "Copied"; }
      catch { copy.textContent = "Select and copy"; }
      setTimeout(() => { copy.textContent = "Copy"; }, 1500);
    });
    summary.append(copy);
  }
});

// ---- table of contents: scroll-spy and the narrow-screen select -----------

const tocLinks = $$(".demo-toc a");
const tocSelect = $(".demo-toc-select select");
const sections = $$(".demo-sec");

function setCurrent(id) {
  tocLinks.forEach((a) => {
    if (a.getAttribute("href") === `#${id}`) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
  if (tocSelect) tocSelect.value = `#${id}`;
}

if (sections.length && "IntersectionObserver" in window) {
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => seen.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : null));
    const top = [...seen].filter(([, y]) => y !== null).sort((a, b) => a[1] - b[1])[0];
    if (top) setCurrent(top[0]);
  }, { rootMargin: "-10% 0px -70% 0px" });
  sections.forEach((s) => io.observe(s));
}

if (tocSelect) tocSelect.addEventListener("change", () => { location.hash = tocSelect.value; });

// ---- tabs (role=tablist; arrow keys move and activate) --------------------

$$("[role=tablist]").forEach((list) => {
  const tabs = $$("[role=tab]:not([disabled])", list);
  const select = (tab) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.classList.toggle("active", on);
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const target = tabs[(next + tabs.length) % tabs.length];
      target.focus();
      select(target);
    });
  });
});

// ---- toggles: data-toggle="#id" data-class="class" ------------------------

$$("[data-toggle]").forEach((b) => b.addEventListener("click", () => {
  const target = $(b.dataset.toggle);
  if (!target) return;
  const on = target.classList.toggle(b.dataset.class);
  b.setAttribute("aria-expanded", String(on));
}));

// ---- toasts: data-toast="ok|warn|error|info" ------------------------------

const toastCopy = {
  ok: ["Route taken", "MON 2 now follows CAM 2 on all levels."],
  warn: ["Partial take", "Level 3 did not answer; 15 of 16 levels changed."],
  error: ["Take failed", "The router refused the route: destination is protected."],
  info: ["Names refreshed", "Router names are re-polled every 60 seconds."],
};

function toast(kind, copy) {
  const stack = $("#toast-stack");
  if (!stack) return;
  const [title, msg] = copy ? [copy.title, copy.msg] : toastCopy[kind];
  const icon = { ok: "circle-check", warn: "triangle-alert", error: "circle-x", info: "info" }[kind];
  const el = document.createElement("div");
  el.className = `bl-toast bl-toast--${kind}`;
  el.setAttribute("role", kind === "error" ? "alert" : "status");
  el.innerHTML = `
    <svg class="bl-icon bl-toast__icon" viewBox="0 0 24 24" aria-hidden="true"><use href="${iconBase}icons/lucide.svg#${icon}"/></svg>
    <div class="bl-toast__body"><div class="bl-toast__title"></div><div class="bl-toast__msg"></div></div>
    <button class="bl-btn bl-btn--ghost bl-btn--icon bl-btn--sm bl-toast__close" aria-label="Dismiss"><svg class="bl-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="${iconBase}icons/lucide.svg#x"/></svg></button>`;
  $(".bl-toast__title", el).textContent = title;
  $(".bl-toast__msg", el).textContent = msg;
  $(".bl-toast__close", el).addEventListener("click", () => dismissToast(el));
  stack.append(el);
  if (kind !== "error") setTimeout(() => dismissToast(el), 6000);
}

function dismissToast(el) {
  if (el.classList.contains("bl-toast--leaving")) return;
  el.classList.add("bl-toast--leaving");
  const ms = parseFloat(getComputedStyle(root).getPropertyValue("--bl-motion-exit")) || 0;
  setTimeout(() => el.remove(), ms);
}

const iconBase = document.body.dataset.iconBase || "";
$$("[data-toast]").forEach((b) => b.addEventListener("click", () => toast(b.dataset.toast)));
// Mock apps fire this with { kind, title, msg }.
window.addEventListener("demo-toast", (e) => toast(e.detail.kind, e.detail));

// ---- loading buttons: data-loading ----------------------------------------

$$("[data-loading]").forEach((b) => b.addEventListener("click", () => {
  b.classList.add("bl-btn--loading");
  b.setAttribute("aria-busy", "true");
  setTimeout(() => {
    b.classList.remove("bl-btn--loading");
    b.removeAttribute("aria-busy");
  }, 1600);
}));

// ---- window states: data-state="bl-state-offline" on a control ------------

$$("[data-state-toggle]").forEach((b) => b.addEventListener("click", () => {
  const target = $(b.dataset.target);
  if (!target) return;
  const on = target.classList.toggle(b.dataset.stateToggle);
  b.setAttribute("aria-pressed", String(on));
}));

// Reduced-motion note for the docs page.
const note = $("#reduced-note");
if (note) note.hidden = !reduced.matches;

// ---- keyboard reach for examples that scroll -------------------------------
// On a narrow screen some examples scroll. A scroll area with nothing
// focusable inside can't be scrolled from the keyboard, so make it a stop.

const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";
let reachCount = 0;

function reachScrollers() {
  $$(".demo-ex__view, .demo-ex__view *").forEach((el) => {
    const s = getComputedStyle(el);
    const scrolls = (/(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth)
      || (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight);
    const marked = "demoReach" in el.dataset;
    if (scrolls && !marked && !el.querySelector(FOCUSABLE) && !el.hasAttribute("tabindex")) {
      const title = el.closest(".demo-sec")?.querySelector("h2")?.textContent ?? "Example";
      el.tabIndex = 0;
      el.setAttribute("role", "region");
      el.setAttribute("aria-label", `${title} example ${++reachCount}`);
      el.dataset.demoReach = "";
    } else if (!scrolls && marked) {
      el.removeAttribute("tabindex");
      el.removeAttribute("role");
      el.removeAttribute("aria-label");
      el.removeAttribute("data-demo-reach");
    }
  });
}
reachScrollers();
document.fonts.ready.then(reachScrollers);
addEventListener("resize", reachScrollers);

// The page text holds a fallback; VERSION is the one source of the number.
fetch("VERSION").then((r) => (r.ok ? r.text() : null)).then((v) => {
  if (v) document.querySelectorAll("[data-version]").forEach((el) => { el.textContent = v.trim(); });
}).catch(() => {});
