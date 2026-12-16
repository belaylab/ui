// SPDX-License-Identifier: GPL-3.0-or-later
// Arm-then-fire for [data-guard] (and its alias [data-agent-confirm]).
// The first press arms the control and says what it does; a second press
// within --bl-guard-window fires it. Escape, blur or a press elsewhere
// disarms. Without this script a guarded control fires on the first press
// and only shows its cut-corner mark.
(() => {
  const SELECTOR = "[data-guard], [data-agent-confirm]";
  let armed = null;  // { el, msg, bar, timer, describedby }

  // One live region for the page. A region that is inserted already
  // holding its text is often not read, so this one exists first and
  // only its text changes.
  let live = null;
  function say(text) {
    if (!live) {
      live = document.createElement("div");
      live.className = "bl-sr-only";
      live.setAttribute("role", "status");
      document.body.append(live);
    }
    live.textContent = text;
  }

  const sentence = (el) => el.dataset.guard || el.dataset.agentConfirm || "";

  function windowMs(el) {
    const raw = getComputedStyle(el).getPropertyValue("--bl-guard-window").trim();
    const n = parseFloat(raw);
    if (!Number.isFinite(n)) return 3000;
    return raw.endsWith("ms") ? n : n * 1000;
  }

  function place(msg, el) {
    const r = el.getBoundingClientRect();
    const gap = 8;
    msg.style.left = `${Math.max(gap, Math.min(r.left, innerWidth - msg.offsetWidth - gap))}px`;
    const below = r.bottom + gap;
    msg.style.top = `${below + msg.offsetHeight > innerHeight ? r.top - msg.offsetHeight - gap : below}px`;
  }

  function disarm() {
    if (!armed) return;
    const { el, msg, bar, timer, describedby } = armed;
    armed = null;
    clearTimeout(timer);
    el.removeAttribute("data-guard-armed");
    if (describedby === null) el.removeAttribute("aria-describedby");
    else el.setAttribute("aria-describedby", describedby);
    say("");
    msg.remove();
    bar.remove();
  }

  function arm(el) {
    disarm();
    const msg = document.createElement("div");
    msg.className = "bl-tip";
    msg.id = `guard-msg-${Date.now()}`;
    msg.textContent = `Press again to confirm. ${sentence(el)}`;
    const bar = document.createElement("span");
    bar.dataset.guardBar = "";
    bar.setAttribute("aria-hidden", "true");
    document.body.append(msg);
    el.append(bar);
    const describedby = el.getAttribute("aria-describedby");
    el.setAttribute("data-guard-armed", "");
    el.setAttribute("aria-describedby", describedby ? `${describedby} ${msg.id}` : msg.id);
    place(msg, el);
    say(msg.textContent);
    armed = { el, msg, bar, timer: setTimeout(disarm, windowMs(el)), describedby };
  }

  // Capture phase, so the app's own click handler never sees the arming press.
  document.addEventListener("click", (e) => {
    const el = e.target.closest(SELECTOR);
    if (!el || el.disabled) { if (armed && !armed.el.contains(e.target)) disarm(); return; }
    if (armed && armed.el === el) {
      // A double-click is one gesture, not a deliberate second press.
      if (e.detail > 1) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      disarm();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    arm(el);
  }, true);

  document.addEventListener("keydown", (e) => { if (e.key === "Escape") disarm(); });
  document.addEventListener("focusout", (e) => { if (armed && e.target === armed.el) disarm(); });
  addEventListener("scroll", () => armed && place(armed.msg, armed.el), true);
  addEventListener("resize", () => armed && place(armed.msg, armed.el));
})();
