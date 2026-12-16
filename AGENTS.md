# AGENTS.md

Rules for people and coding agents who change this repository. `README.md` tells application developers how to use Belay Lab UI. `llms.txt` tells agents in other repositories how to build with it. `GUIDE.md` gives them the user-experience rules.


## What this is

Belay Lab UI is a static CSS design system. The release is plain files: `css/`, `fonts/`, `icons/`, `js/`, `llms.txt`, `GUIDE.md`, `VERSION`, `LICENSE` and `NOTICE.md`. There is no build step and no package manager. `index.html` and `demo/` are the reference site, which GitHub Pages serves from `main`.

## Do a check of a change

- Serve the repository over HTTP (`python3 -m http.server`). Do not use `file://`: Chrome then blocks the icon sprite and the fonts.
- Look at the change in `index.html` and in the four pages in `demo/`. `index.html` has one `<section id>` for each component group, in the order of the numbered sections in `bl.css`. The URL parameters `?theme=dark|light`, `?scale=125`, `?only=id,id` and `?instant` help with screenshots.
- Look at the two themes, at `prefers-reduced-motion`, and at 125% scale.
- `node tools/contrast.mjs` must exit 0. `--dump` prints each resolved token: compare the output before and after a token change. `--worst` gives the ratios that the comments in `bl.tokens.css` quote.
- `node tools/classes.mjs` must print "All … defined and shown". Each `.bl-*` class in `bl.css` needs an example in `index.html`, and no page can use a class that `bl.css` does not define.
- CI runs the two checks on each pull request.

## Architecture

- `bl.tokens.css` holds every value as a `--bl-*` custom property. Hues are `--bl-hue-*` primitives. Semantic tokens (accent, commit, status) point at them, and components read only the semantic tokens.
- Sizes are `rem`, so applications scale with `html { font-size }`. Hairlines, rims, bars, the default scroll bar and `--bl-touch-text` stay `px` on purpose.
- Colour tokens use `light-dark(<light>, <dark>)`. `color-scheme` selects the theme. Do not write rules for one theme. The one exception is the check box and radio glyphs, which are images; their overrides are at the end of the tokens file.
- `bl.css` reads only tokens. Do not write a colour, size, radius or shadow in it: add a token. New components go in a new numbered `bl-` section; update the contents list at the top.
- Class names use the `bl-` prefix and BEM. Page CSS in `demo/` is layout only.
- `fonts/belay.css` loads fonts from its own folder. Keep `fonts/` self-contained, because applications copy it.

## Design rules

- Corners come only from radius tokens: 8px controls and inputs, 10px panels and overlays, pill chips, 4px marks. Controls have a 1px rim. Only overlays (menus, dialogs, toasts) have a drop shadow.
- One accent colour, `--bl-accent`, for selection and focus only.
- Six status states: ok, warn, error, info, override, idle. Always pair a colour with text or an icon.
- Dark cockpit: ok (good) is grey and idle (no data) is purple, on purpose. Green is `--bl-confirm` (bl-btn--ok, valid fields, the current source), not a status.
- `--bl-commit` and `--bl-status-warn` have the same colour but not the same meaning. Commit is changes that the operator has not applied. Warn is device or system state.
- `bl-btn--commit` (yellow) and `bl-btn--ok` (green) are different. Do not use the two on one action.
- WCAG 2.2 AA must stay true in the two themes: text 4.5:1, non-text 3:1. After a colour change, run the contrast check and update the figures in `README.md` and in the contrast table in `index.html`.
- Do not remove focus outlines.
- Use only icon ids that are in the sprite (`grep 'id="name"' icons/lucide.svg`), with `viewBox="0 0 24 24"`.

## Writing

- Write `README.md`, `CHANGELOG.md` and the prose on the reference site in ASD-STE100 Simplified Technical English: one instruction in each sentence, active voice, simple tenses, 20 words or fewer in an instruction and 25 or fewer in a description.
- Keep `llms.txt` short and exact. Update it when you add, rename or remove a class, token or attribute.
- Write `GUIDE.md` in STE. When the kit fills a gap that `GUIDE.md` names, update the gap.
- Code comments give the reason, a browser quirk or a unit. Do not say what the code does.
- Each source file starts with `SPDX-License-Identifier: GPL-3.0-or-later`. Third-party files keep their own licence; list them in `NOTICE.md`.

## Changes and releases

- Each change goes to `main` through a pull request. Keep one subject in each commit so that the history is easy to audit.
- Add a line under "Unreleased" in `CHANGELOG.md` for each change that an application can see.
- Classes, tokens, `data-*` attributes, the required markup, file paths and font family names are the public API.
- The kit is at version 0.x until the trial ends. In 0.x, a minor release can remove or rename part of the public API. Additions and visual fixes are patch releases. Each change still gets a line in `CHANGELOG.md`.
- From 1.0, removing or renaming part of the public API is a major release. Additions are minor releases. Visual fixes are patch releases.
- To release, set `VERSION`, move the "Unreleased" lines under the new version, and push a tag `v<VERSION>`. The release workflow then attaches the zip and `SHA256SUMS` to a GitHub release.
