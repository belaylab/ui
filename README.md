# Belay Lab UI

A CSS design system for dense signal-routing and device-control UIs, in dark
and light themes. 1px rims, 8px corners, one accent. Version 1.0.0.

Serve this folder over http (`python3 -m http.server`) and open `index.html`.
It is a sectioned reference of every component, with live examples and their
markup. `demo/` has four mock apps (router matrix, settings, communication
log, phone) built only from Belay Lab UI classes.

## Files

| File | What it is |
| --- | --- |
| `css/bl.tokens.css` | Design tokens (colour, type, space, sizing, motion). The only file to edit to re-skin. |
| `css/bl.css` | Component layer. Reads only from tokens; never hard-code a colour here. |
| `js/prefs.js` | Optional. Saves the viewer's theme, density and scale, and mounts the controls for them. |
| `js/guard.js` | Optional. Arm-then-fire behaviour for `data-guard` buttons. |
| `fonts/` | `belay.css` and the variable fonts it loads: Atkinson Hyperlegible Next (body), Atkinson Hyperlegible Mono (numbers, code) and Inter (headings), as TTF. SIL OFL 1.1 in `fonts/OFL.txt`. |
| `icons/lucide.svg` | Lucide icon sprite (1,539 icons, ISC licence in `icons/LICENSE`). |
| `VERSION` | The version to copy when you vendor Belay Lab UI. |
| `llms.txt` | Compact usage rules and class reference for AI coding assistants. |
| `index.html` | The reference page: every component, live, with its markup. |
| `demo/` | `demo.css` / `demo.js` for the reference page; `router`, `settings`, `log` and `phone` mock apps. |
| `tools/contrast.mjs` | Resolves tokens per theme, checks the documented contrast pairs, dumps values. |
| `tools/classes.mjs` | Reports classes a page uses that the CSS lacks, and classes the CSS defines that the page never shows. |

## Adopting 1.0

Belay Lab UI is vendored: you copy the files into your app. There is no
package to install and no build step.

Copy these folders and files, keeping the folder names, into one folder of
your app (`vendor/belay-ui/` below):

| Copy | Needed |
| --- | --- |
| `css/` | Yes |
| `fonts/` | Yes. `belay.css` loads the fonts from its own folder. |
| `icons/` | If you use icons |
| `js/prefs.js` | If viewers choose their own theme, density and scale (see below) |
| `js/guard.js` | If you use `data-guard` buttons |
| `VERSION` | Yes, so you know which release you have |
| `llms.txt` | If coding agents build screens in your app |

A minimal page:

```html
<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark"> <!-- paints the dark canvas before the CSS loads -->
  <title>My app</title>
  <link href="vendor/belay-ui/fonts/belay.css" rel="stylesheet">
  <link href="vendor/belay-ui/css/bl.tokens.css" rel="stylesheet">
  <link href="vendor/belay-ui/css/bl.css" rel="stylesheet">
  <link href="app.css" rel="stylesheet"> <!-- your layout only -->
</head>
<body class="bl-page">
  <header class="bl-toolbar">
    <span class="bl-toolbar__title" role="heading" aria-level="1">My app</span>
  </header>
  <main class="bl-panel">
    <div class="bl-body">
      <button class="bl-btn bl-btn--commit">Apply</button>
      <button class="bl-btn bl-btn--danger" data-guard="Deletes the preset">Delete</button>
      <button class="bl-btn bl-btn--icon" aria-label="Play">
        <svg class="bl-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="vendor/belay-ui/icons/lucide.svg#play"/></svg>
      </button>
    </div>
  </main>
  <script src="vendor/belay-ui/js/guard.js"></script> <!-- optional -->
</body>
</html>
```

Choices to make for your app:

- **Theme.** Without `data-theme`, the page follows the OS. In a control room,
  pin `data-theme="dark"` so monitors don't change with an OS setting.
- **Scale.** `html { font-size: 125% }` in your CSS scales the whole UI for
  reading at a distance. Never use `zoom`.
- **Density.** `data-density="1"` (tight, for grids and logs), `2` (default)
  or `3` (roomy), on `<html>` or any region.
- **Phone.** `<html data-bl-layout="phone">` drops the page minimum width and
  reflows splits, forms and modals.

`js/prefs.js` owns theme, density and scale. On load it writes the viewer's
saved choice (default: follow the OS, density 2, 100%) onto `<html>`, which
removes a pinned `data-theme` and replaces `data-density`. Either pin these
values in your page and leave `prefs.js` out, as above, or load `prefs.js` as
a classic script in `<head>`, before the stylesheets, and put
`<span data-bl-prefs></span>` in a toolbar so viewers choose.

To check the copy works, serve your app over http and open the browser's
network panel: nothing under `vendor/belay-ui/` should 404, and the text
should be in Atkinson Hyperlegible, not a system font.

To upgrade, replace the vendored folder with the new release and compare
`VERSION`. Don't edit vendored files; override tokens in your own CSS instead.

## Usage

Load in this order: `js/prefs.js` (if used), `fonts/belay.css`,
`css/bl.tokens.css`, `css/bl.css`, then your page CSS.

The fonts are served with the page, so a device UI on a closed network still
gets them. To fetch the body face before the CSS asks for it, preload it. A
font preload needs `crossorigin` even on the same origin, or the browser
fetches it twice:

```html
<link rel="preload" href="fonts/AtkinsonHyperlegibleNext.ttf" as="font" type="font/ttf" crossorigin>
```

### Light and dark

Belay Lab UI follows the OS setting by default. To force a theme on a page:

```html
<html data-theme="dark">   <!-- or "light" -->
```

Colour tokens are written as `light-dark(<light>, <dark>)` and switch on
`color-scheme`. The checkbox and radio glyphs are images rather than colours,
so they have their own overrides at the bottom of `bl.tokens.css`.
`light-dark()` needs Chrome 123+, Safari 17.5+ or Firefox 120+. Dimming a
label when its control is disabled uses `:has()`, which needs Firefox 121+.

To crossfade a theme switch, wrap the `data-theme` change in
`document.startViewTransition()`. Where that is missing, add
`bl-theme-transition` to `<html>`, change `data-theme`, then remove the class
after `--bl-motion-theme` (400ms). `demo/demo.js` shows both. The switch is
instant under `prefers-reduced-motion`.

### Scaling

Sizes are `rem`, so the whole interface follows the root font size:

```css
html { font-size: 125%; }
```

Hairlines (borders, rims, bars, scrollbars) stay `px` so they stay crisp. The
large scrollbar, `bl-scroll--lg`, is `rem` so it grows with the UI. Do not use
`zoom`, and never combine it with a root font size: that scales twice. Write
your own sizes in `rem` or tokens too, or they won't scale. `@media`
breakpoints in `rem` follow the browser's initial font size, not `html`'s.

Numbers an operator compares use `--bl-font-num` (Atkinson Hyperlegible Mono
by default). To get body-font digits, set only
`--bl-font-num: var(--bl-font)`.

Put `bl-w-*` widths on the wrapper (`bl-select-wrap`, `bl-number-wrap`,
`bl-input-group`), not the inner control.

### Scrollbars

Chrome and Safari skip every `::-webkit-scrollbar` rule on an element whose
`scrollbar-color` or `scrollbar-width` is not `auto`, including a value
inherited from an ancestor. Don't set either on `html` or `body` if you use
`bl-scroll`. Firefox has no least thumb length and still uses overlay bars on
macOS.

### Naming

All classes use the `bl-` prefix with BEM-style naming:
`.bl-btn`, `.bl-btn--commit`, `.bl-form__label`, and so on.

## Components

Layout (`bl-page`, `bl-split`, `bl-pane`, `bl-panel`, `bl-header`), toolbar,
buttons and button groups (including `--ok` and `--loading`), chips, inputs,
selects, steppers and range, checkbox, radio and switch, form rows, stacked
fields and sections, field states, save bar, tabs, dropdown menus, modals,
drawers, tooltips, toasts, banners and the connection chip, progress and
spinners, skeletons, empty states, tables, key/value lists, breadcrumbs and
pagination, status dots, badges and alerts, routing crosspoints and 16
signal-level colours, role bars, summary bar, window-state borders (commit,
protect, offline), guarded actions, utilities and icons. See the numbered
contents block at the top of `bl.css`.

## Principles

- **One accent.** The `--bl-accent` blue carries selection and focus. Don't
  add a second.
- **Five status states:** ok, warn, error, info, idle. Never colour alone;
  always pair with text or an icon.
- **Amber means unsaved.** `bl-btn--commit` and `bl-state-commit` mark pending
  work: edits exist and this applies them. Green `bl-btn--ok` is a positive
  finish (Done, Unlock). Don't use both for one action.
- **Corners come from radius tokens:** 8px controls and inputs, 10px panels
  and overlays, pill chips, 4px marks (code, checkboxes). Controls have a hard
  1px rim. Only overlays (menus, modals, toasts) get a drop shadow.
- **Icons are [Lucide](https://lucide.dev)** v0.460.0, from the bundled sprite
  `icons/lucide.svg` (ISC, see `icons/LICENSE`):
  `<svg class="bl-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="icons/lucide.svg#play"/></svg>`.
  `.bl-icon` sets a 1.6 stroke in `currentColor`. Chrome blocks external
  `<use>` on `file://`, so serve over http.
- **Lifted = press, sunken = type.** Buttons are grey blocks, inputs are wells
  (black in dark, white in light).

## Accessibility

Both themes are audited against WCAG 2.2 AA:

- **Text contrast ≥ 4.5:1.** Every text token on every surface, status and
  accent text, text on routing crosspoints, and on-accent text on accent,
  commit, danger and ok fills. Lowest is 5.40:1 in dark and 5.18:1 in light,
  both for on-accent text on the view fill.
- **Non-text contrast ≥ 3:1.** `--bl-edge` (control outlines), the focus
  ring, checkbox and radio glyphs, scrollbar thumbs (resting and hovered), and
  state borders on every resting surface. Disabled controls are exempt.
- **Focus.** A 2px accent ring on `:focus-visible` everywhere. Inputs thicken
  their border to 2px accent on focus.
- **Target size.** Every button is at least 24px wide (`--bl-target-min`).
- **Motion.** `prefers-reduced-motion` zeroes transitions and stops looping
  decoration (alarm pulse, offline frame, skeleton sweep, toast arrival).
  Spinners and the indeterminate bar slow to about a third of their speed
  rather than stop, because they are the only sign of work.
- **Forced colours.** In Windows High Contrast, focused fields keep an
  outline, selected tabs, rows, buttons and chips use the system highlight,
  checkboxes and radios fall back to the native control, and the switch thumb
  stays visible.
- **Validation.** `bl-input` shows the native invalid state through
  `:user-invalid`, so a required field turns red only after the user edits and
  leaves it. `bl-input--invalid` is for errors your app decides.

When you build with Belay Lab UI, you still need to:

- Associate every `bl-form__label` with its control (`for` / `id`).
- Give status dots, level swatches and icon-only buttons a text alternative.
- Use the right ARIA for tabs, menus and dialogs. `index.html` shows the
  pattern, but keyboard behaviour (arrow keys, focus trapping) is up to your
  JS.
- Give a tooltip trigger its own accessible name, or `aria-describedby`: the
  `data-bl-tip` text is decoration. Give a toast stack `aria-live="polite"`
  and an error toast `role="alert"`.
- Raise `--bl-guard-window` (3 seconds) if your users need longer to confirm
  a guarded action.
- Re-run `node tools/contrast.mjs` if you change any colour token. It exits
  non-zero if a documented pair drops below its minimum.

## Licence

Belay Lab UI itself has no licence yet; see the repository README. The fonts
are SIL OFL 1.1 (`fonts/OFL.txt`) and the icons are ISC (`icons/LICENSE`).
