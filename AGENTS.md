# AGENTS.md

This file provides guidance to coding agents (including Claude Code) when working with code in this repository.

## What this is

Belay Lab UI is a static CSS design system (no build step, no package manager, no tests or linter). It ships as plain files: `css/bl.tokens.css` + `css/bl.css`. `README.md` has the full usage and accessibility notes; `llms.txt` is the compact class reference for assistants building *with* the system, so keep it in sync when adding or renaming classes or tokens.

## Developing

- Verify changes in `index.html` (the reference page, one `<section id>` per component group, in the order of `bl.css`'s numbered sections) and the mock apps in `demo/`. Serve over http (`python3 -m http.server`) rather than `file://`, because Chrome blocks the external `<use href="icons/lucide.svg#…">` icon sprite and the `fonts/` files on `file://`. `?theme=dark|light`, `?scale=125`, `?only=id,id` and `?instant` on `index.html` help with screenshots.
- Check both themes and `prefers-reduced-motion`, and at 125% scale (the toolbar buttons) since sizes are rem.
- `node tools/contrast.mjs` must exit 0 (checks documented text and non-text pairs in both themes). `--dump` prints every resolved token; diff it before and after a token refactor, since it normalises rem to px and colours to hex. `--worst` gives the per-token ratios quoted in the tokens file.
- `node tools/classes.mjs [pages…]` must print "All … defined and shown": every `.bl-*` class in `bl.css` needs a live example in `index.html`, and no page may use an undefined one.
- Bump `VERSION` for a release; apps copy it when they vendor `css/`, `fonts/`, `icons/` and `js/`. `fonts/` must stay self-contained: `belay.css` loads faces from its own folder. The README's "Adopting 1.0" section is the copy list; keep it and `llms.txt`'s load line in step.

## Architecture

Two CSS files, loaded in this order: tokens → components (which starts with its own reset). No Bootstrap.

- **`bl.tokens.css` is the only place values live.** Colours, type, spacing, sizing, motion and z-index are all `--bl-*` custom properties. Hues are defined once as `--bl-hue-*` primitives that the semantic tokens (accent, commit, status…) point at; components read only the semantic ones. Sizes are rem (hairlines, rims, bars, the default scrollbar and `--bl-touch-text` stay px on purpose; `bl-scroll--lg` is rem so it scales), so apps scale with `html { font-size }`, never `zoom`. Colour tokens use `light-dark(<light>, <dark>)`, so theming is driven by `color-scheme` (OS default, forced by `data-theme`). Never write per-theme CSS rules; the exceptions are the checkbox/radio glyphs, which are images and have overrides at the bottom of the tokens file.
- **`bl.css` reads only tokens.** Never hard-code a colour, size, radius or shadow there. A new value means a new token. The file is organised into numbered sections (listed at the top), so add new components as a new `bl-` section and update that contents block.
- Naming is `bl-` prefix with BEM (`bl-btn--commit`, `bl-form__label`). Page-level CSS should be layout only.

## Design constraints to preserve

- Corners come only from the radius tokens: 8px controls and inputs, 10px panels and overlays, pill chips, 4px marks (code, checkboxes). Controls have a hard 1px rim; only overlays (menus, modals, toasts) get a drop shadow.
- One accent colour (`--bl-accent`), used only for selection and focus. Don't add a second.
- Exactly five status states: ok, warn, error, info, idle. Always pair colour with text or an icon.
- `--bl-commit` and `--bl-status-warn` share a colour but mean different things: commit is unsaved user edits, warn is device or system state.
- The documented WCAG 2.2 AA contrast guarantees (text ≥ 4.5:1, non-text ≥ 3:1, in both themes) must hold. Re-run contrast checks after changing any colour token, and update the figures in `README.md` if they move.
- Never remove focus outlines.
- `bl-btn--commit` (amber, unsaved edits) and `bl-btn--ok` (green, a positive finish) are different things; don't use both for one action.
- Icons come from the bundled Lucide sprite. Use only ids that exist (`grep 'id="name"' icons/lucide.svg`) and always include `viewBox="0 0 24 24"`.
