# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are developers, and the coding agents working for them, who build device-control apps for broadcast and AV signal routing. They vendor the release folder (`css/`, `fonts/`, `icons/`, `js/`, `templates/`, `llms.txt`, `GUIDE.md`, `VERSION`, the licence files, `README.md` and `CHANGELOG.md`) into an app and compose screens from `bl-` classes, using `index.html` and `llms.txt` as the reference.

The people who use those apps are broadcast engineers and shift operators in mission-critical broadcast engineering. They route sources to destinations, change device settings and watch device state, often under time pressure on live output. They work in dark control rooms with many screens read from a distance, and on rack touch panels, tablets and phones. They need the app to work every time. None of them care whether it is pretty.

Belay Lab UI is built for the user's own apps first, and it is public so outside teams can adopt it too.

## Product Purpose

Belay Lab UI is the user-experience product of Belay Lab, not only a CSS kit. `GUIDE.md` holds its UX rules. The CSS is a static design system for dense signal-routing and device-control UIs. It gives an app a complete component set (routing crosspoints, signal-level colours, status, forms, tables, modals, toasts and more) that works in both themes, scales with the root font size and meets WCAG 2.2 AA without a build step.

Success means human error is hard, the app feels ergonomic, controls never lie, and the keyboard works the same in every app. An app built only from Belay Lab UI classes and page layout CSS is legible across a control room, never relies on colour alone, and keeps unsaved edits, device state and selection visibly distinct. Coding agents build correct screens from it, and the apps look like one family.

The kit is at 0.x. Three apps will adopt it next, built by coding agents, as a trial. Their feedback decides what 1.0 contains.

## Positioning

Belay Lab UI encodes routing-domain meaning in its classes: source, destination and tieline crosspoints, locked and protected routes, 16 signal-level colours, role bars, and window-state frames, ranked by priority, for a lost link, device faults and warnings, a write-protected database, unsaved edits, busy and standby. It separates "unsaved user edits" (commit) from "device or system state" (warn) even though they share a colour. A general-purpose CSS kit has none of these.

## Operating Context

- Apps often run on closed networks, so fonts and icons ship with the page and nothing loads from a CDN.
- Control-room deployments usually pin `data-theme="dark"` so monitors don't follow an OS setting, and scale the UI with `html { font-size: 130% }` for reading at distance.
- Phone layouts opt in with `<html data-bl-layout="phone">`.
- Developers verify changes against `index.html`, the mock apps in `demo/`, `node tools/contrast.mjs` and `node tools/classes.mjs`.
- Apps copy `VERSION` when they vendor a release.

## Capabilities and Constraints

- Plain files only: `css/bl.tokens.css` and `css/bl.css`. No package manager or build step. A separate repository will hold the test suite (kit tests, app conformance, operator-error scenarios, screenshot analysis).
- Tokens hold every value. Components read only semantic tokens. Colours use `light-dark()`, so themes switch on `color-scheme`. Needs Chrome 123, Safari 17.5 or Firefox 121 today. The 1.0 target is current Chromium (Chrome, Edge, kiosks), Safari on macOS and iPadOS, and Firefox.
- Sizes are rem, except hairlines and the default scrollbar, which stay px.
- One accent colour, for focus and for items selected to act on. Location (current tab, page, menu item) and control values (pressed, checked, on) are neutral, per the dark cockpit. Exactly six status states: ok (grey), warn (yellow), error (red), info, override (blue), idle (no data, purple). An app picks one scheme for all its graphs and history bars: dark cockpit, or traditional (`data-bl-status="traditional"`: ok green, idle grey) when long stretches can have no data, because large grey areas of "good" can look like "no data". Corners come from radius tokens (8px controls, 10px panels and overlays, pill chips, 4px marks). Controls have a hard 1px rim; only overlays get a drop shadow. Focus outlines stay.
- Icons come only from the bundled Lucide v0.460.0 sprite. Type is self-hosted Atkinson Hyperlegible Next and Mono, with Inter for headings, all in `fonts/`.
- Keyboard behaviour for tabs, menus and dialogs (arrow keys, focus trapping) is the consuming app's job today. 1.0 moves it into the kit as framework-free behaviour scripts, so every app responds to keys the same way. Whether the kit also publishes a written key contract is open.
- 1.0 also adds the missing components and app templates, and gives them to agents by name, with markup, script and rules together, in the way shadcn/ui does.
- `llms.txt` must stay in sync with classes and tokens, because agents build from it.

## Brand Commitments

- The name is Belay Lab UI. Classes use the `bl-` prefix with BEM naming.
- The README describes the system as dense, in dark and light themes, with 1px rims, 8px corners and one accent. Buttons are lifted plates you press; inputs are sunken wells you type into.
- Documentation voice is terse and literal: what a class does, when to use it, and the rule that applies.

## Evidence on Hand

- `index.html`: the reference page, with every component live alongside its markup.
- `demo/settings.html`, `demo/log.html`, `demo/phone.html`: mock apps built only from Belay Lab UI classes. For 1.0 they become realistic apps with real broadcast data, plus stress pages with worst-case content.
- `GUIDE.md`: the UX rules for apps, with the gaps the kit has not filled.
- `tools/contrast.mjs` output and the contrast figures in `README.md` (lowest text pair 5.40:1 dark, 5.18:1 light).
- There are no named adopters, testimonials, usage numbers or case studies. Don't invent any.

## Product Principles

1. Meaning before colour. Every state an operator acts on has words or an icon, and each colour keeps one meaning.
2. Legible across the room. Dense layouts stay readable at scale, in both themes, at AA contrast.
3. One source of values. A change to the look is a token change, never a per-component or per-theme override.
4. Works offline and without tooling. Anything Belay Lab UI needs ships in the repo as plain files.
5. Agents are first-class readers. The reference page, `llms.txt` and `GUIDE.md` are complete enough to build a correct screen from.
6. Make human error hard. Dangerous actions are guarded; edits are collected and applied on purpose.
7. Controls tell the truth. Selected means the device confirmed it, pending is visible, stale data looks stale, disabled says why.
8. One meaning for each word. App copy and docs follow ASD-STE100 rules; each app repo may keep its own dictionary of terms.

## Accessibility & Inclusion

WCAG 2.2 AA in both themes: text at least 4.5:1, non-text at least 3:1. The 1.0 targets add AAA (7:1) for critical values and alarms, status that stays distinct for colour-blind operators, readability at a distance, and right-to-left layouts. The rules draw on industrial and aviation practice (ISA-101 displays, ISA-18.2 alarm management, aircraft alert levels). Visible focus on `:focus-visible` everywhere. `prefers-reduced-motion` stops looping decoration and slows spinners rather than stopping them. Windows forced-colours mode keeps focus, selection and control glyphs visible. Touch fields stay at least 16px. The README's Accessibility section lists what consuming apps still owe.
