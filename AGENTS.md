# AGENTS.md

Rules for people and coding agents who change this repository. `README.md` tells application developers how to use Belay Lab UI. `llms.txt` tells agents in other repositories how to build with it. `GUIDE.md` gives them the user-experience rules.

## Goals

- Belay Lab UI is the user-experience product of Belay Lab. It is for mission-critical broadcast-engineering applications. The CSS is one part. The rules in `GUIDE.md` are the other part.
- The kit must make human error hard, feel ergonomic, have controls that tell the truth, and give the same keyboard behaviour in each application.
- Operators need the application to work each time. Appearance is not a goal.
- Agents in three application repositories will put the kit into those applications. This is a trial. Their feedback decides the next versions. A change that helps an agent build a correct screen comes before polish on the reference site.
- A separate repository will hold the test suite. It will test the kit, the conformance of applications and operator errors, and it will analyse screenshots.
- These decisions are open: whether the kit also gives a written keyboard contract next to its scripts, the dictionary template for application repositories, the words for the six status states, and an agent skill for the kit.

### Road to 1.0

- 1.0 contains more than CSS: framework-free behaviour scripts (menus, tabs, dialogs, grids, tooltips), the missing components (`GUIDE.md` lists the gaps) and starter templates for applications.
- Agents get components the way shadcn/ui gives them: by name, with the markup, the script and the rules together. The form of this (files, a command-line tool or an MCP server) is open.
- Standards: WCAG 2.2 AA everywhere, and AAA (7:1) for critical values and alarms. Each status stays clear to colour-blind operators and from across a control room. Use the lessons of industrial and aviation interfaces, for example ISA-101 (operator displays), ISA-18.2 (alarm management) and aircraft alert levels.
- Browsers: current Chromium (Chrome, Edge, kiosks), Safari on macOS and iPadOS, and Firefox.
- Reference site: keep the component catalogue. Make the demos real applications with real broadcast data. Add stress pages with the worst content (long names, many items, empty states, alarms, old data) for tests and screenshots.
- Seriousness tiers: an application that shows the state of a coffee machine and one that checks the bit rate of a signal on air need different rules. The kit will define tiers of compliance. Each tier says which rules apply (alarm handling, guards, AAA contrast, stale-data marks). The tiers are not defined yet.
- Languages: 1.0 supports translation and right-to-left scripts. The CSS does not do this yet. In new CSS, use logical properties (`inline-start`, not `left`). Layouts must survive longer words.
- Licence: the Unlicense (public domain). Third-party fonts and icons keep their own licences; `NOTICE.md` lists them.
- `PRODUCT.md` gives the product context in the form that the impeccable skill reads. Keep it true.

## What this is

Belay Lab UI is a static CSS design system. The release is plain files: `css/`, `fonts/`, `icons/`, `js/`, `panels/`, `templates/`, `llms.txt`, `GUIDE.md`, `VERSION`, `LICENSE`, `NOTICE.md`, `README.md` and `CHANGELOG.md`. `tools/release.sh` is the list. There is no build step and no package manager. `index.html` and `demo/` are the reference site, which GitHub Pages serves from `main`.

## Do a check of a change

- Serve the repository over HTTP (`python3 -m http.server`). Do not use `file://`: Chrome then blocks the icon sprite and the fonts.
- Look at the change in `index.html` and in the three pages in `demo/`. `index.html` has one `<section id>` for each component group, in the order of the numbered sections in `bl.css`. The URL parameters `?theme=dark|light`, `?scale=130`, `?only=id,id` and `?instant` help with screenshots.
- Look at the two themes, at `prefers-reduced-motion`, and at 130% scale.
- `node tools/contrast.mjs` must exit 0. `--dump` prints each resolved token: compare the output before and after a token change. `--worst` gives the ratios that the comments in `bl.tokens.css` quote.
- `node tools/classes.mjs` must print "All … defined and shown". Each `.bl-*` class in `bl.css` needs an example in `index.html`, and no page can use a class that `bl.css` does not define.
- `node tools/llms.mjs` must exit 0. It reads `llms.txt` and `GUIDE.md` and fails when they name a class, token or `data-` attribute that the CSS or the scripts do not define. Fix the doc, not the check. The script lists its few allowed names.
- CI runs the three checks on each pull request.
- `review/` holds dated review reports. Each report is a record of one review. Do not update an old report: write a new one. Screenshots stay out of git.

## Architecture

- `bl.tokens.css` holds every value as a `--bl-*` custom property. Hues are `--bl-hue-*` primitives. Semantic tokens (accent, commit, status) point at them, and components read only the semantic tokens.
- Sizes are `rem`, so applications scale with `html { font-size }`. Hairlines, rims, bars, the default scroll bar and `--bl-touch-text` stay `px` on purpose.
- Colour tokens use `light-dark(<light>, <dark>)`. `color-scheme` selects the theme. Do not write rules for one theme. The one exception is the check box and radio glyphs, which are images; their overrides are at the end of the tokens file.
- `bl.css` reads only tokens. Do not write a colour, size, radius or shadow in it: add a token. New components go in a new numbered `bl-` section; update the contents list at the top.
- `panels/` holds the draft rules for control panels. `tiles.html` draws each state in `SPEC.md`: change the two together. Its classes are not public API. It holds the one colour that is not a token yet.
- Class names use the `bl-` prefix and BEM. Page CSS in `demo/` is layout only.
- `fonts/belay.css` loads fonts from its own folder. Keep `fonts/` self-contained, because applications copy it.

## Design rules

- Corners come only from radius tokens: 8px controls and inputs, 10px panels and overlays, pill chips, 4px marks. Controls have a 1px rim. Only overlays (menus, dialogs, tooltips, toasts) have a drop shadow.
- One accent colour, `--bl-accent`, for focus and for items that the operator selects to act on (table rows, chips).
- Dark cockpit also applies to location and values. The current tab, page and menu item use `--bl-current`. A pressed, checked or on control uses `--bl-latch`. They have no hue.
- Six status states: ok, warn, error, info, override, idle. Always pair a colour with text or an icon.
- Dark cockpit: ok (good) is grey and idle (no data) is purple, on purpose. Green is `--bl-confirm` (bl-btn--ok, valid fields, the current source), not a status.
- Traditional status colours: `data-bl-status="traditional"` makes ok green and idle grey in its scope. It is for graphs and history bars, where large grey areas of "good" can look like "no data". An application selects one scheme for all its graphs. Dark cockpit is the default. It changes only status and lamp tokens. The seriousness tiers can use it later.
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
- Each source file starts with `SPDX-License-Identifier: Unlicense`. Third-party files keep their own licence; list them in `NOTICE.md`.

## Changes and releases

- Each change goes to `main` through a pull request. Keep one subject in each commit so that the history is easy to audit.
- Add a line under "Unreleased" in `CHANGELOG.md` for each change that an application can see.
- Classes, tokens, `data-*` attributes, the required markup, file paths and font family names are the public API.
- The kit is at version 0.x until the trial ends. In 0.x, a minor release can remove or rename part of the public API. Additions and visual fixes are patch releases. Each change still gets a line in `CHANGELOG.md`.
- From 1.0, removing or renaming part of the public API is a major release. Additions are minor releases. Visual fixes are patch releases.
- To release, set `VERSION`, move the "Unreleased" lines under the new version, and push a tag `v<VERSION>`. The release workflow then attaches the zip and `SHA256SUMS` to a GitHub release.
