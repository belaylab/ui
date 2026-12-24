DISCLOSURE: This was written by an LLM.

# Control panel spec (draft)

This draft gives one set of rules for control panels. It covers Stream Decks and web touch panels. It gives direction, not rules, for panels with fixed buttons. It uses the rules in `GUIDE.md` and the results of one real Stream Deck installation.

`tiles.html` shows each state. Serve the repository over HTTP to open it.

A rule marked **Decided** is approved. A rule marked **Proposed** is a default: use it, and report a problem with it in `KIT-FEEDBACK.md`.

## Tiles

A panel has five types of tile. **Proposed**

| Type | Example | Normal look | Press |
| --- | --- | --- | --- |
| Command | VOLUME UP | `--bl-surface-control` fill, `--bl-latch` rim | Does the action in its label. A command that restores normal arms first. |
| Scene | NIGHT | The same as a command | Recalls the scene |
| Page | PATIO AUDIO | The same as a command. The key that leaves a page has a dim exit icon behind the name. | Opens or leaves the page |
| Value | PATIO, with a level bar | White text on black, no rim | Does nothing |
| Status | STATUS OK | White text on black, no rim | Does nothing |

- A tile with a fill or a rim accepts a press. A black tile with no rim and no badge does not.
- The badge is a strip along the bottom. Keep its space on each tile that can show one, so that the name does not move.
- Put a level bar at the top, where a hand does not cover it. Draw the full track behind the level, so that the operator sees how far it can go. **Decided**
- A page key shows the name of its page, for example PATIO AUDIO. The key that leaves the page is in the same position and has the same name, with the exit icon (`log-out`) behind it at 20% opacity. Do not use the name of the other page, for example HOME: it looks like a label, not an action. Hide the icon while the key shows a badge. **Decided**
- Use one style at each size. Corners, text and badges are a fixed part of the tile height. Rims are 1 px. **Decided**
- Make sure that each tile is clear at 72 px on a screen with no high resolution. **Decided**
- Use one text size for names and one for badges. If a word does not fit, select a shorter word.

## States

| State | Look | Badge | Press | |
| --- | --- | --- | --- | --- |
| Active scene | White frame. White means active and nothing else. | ACTIVE | Recalls it again | Decided |
| Sending | Grey badge | SENDING | Nothing | Proposed |
| Armed | Yellow fill. The text is the action, for example TURN ON? | AGAIN | Does the action | Decided |
| Override | Blue fill | The value: OFF, -3 dB, PAUSED | Arms the action that restores normal | Decided |
| No reply, on a scene | Red fill | RETRY? | Sends it again | Decided |
| No reply, on a value | Red fill | NO REPLY | Acknowledges it and reads the device | Proposed |
| No data | Black, with a magenta badge and no level bar | NO DATA | Reads the device | Look decided, press proposed |
| Stale scene | Magenta fill, white text | STALE | Recalls the scene | Decided |
| Unavailable command | Dim text and rim | None. A press shows OFFLINE for 2 seconds. | Sends nothing | Decided |
| Lamp test | Each look in turn | TEST | Ends the test | Look decided, press proposed |

On a coloured fill, the badge is black with text in the colour of the fill. On magenta, the badge text is white, because magenta on black is hard to read. **Proposed**

Panels use magenta (`#b02f90`) for STALE and NO DATA, not the purple of the web kit. An operator who cannot see red sees that purple and the override blue as the same colour. **Decided**

Tiles have no icons, except the exit icon on a page key. The words and the badge carry the meaning. **Decided**

If more than one state applies, show the first one in this list: lamp test, armed, sending, no reply, no data, stale, override, active. **Proposed**

## Behaviour

**Guards. Decided.** The second press must come after 0.4 seconds and within 3 seconds, the same as `js/guard.js`. A press on a different key disarms the first key. A change of page also disarms it (**Proposed**). The web kit keeps its white outline for an armed control. Panels use the yellow fill.

The guard belongs to the action, not to the key. If PATIO is off, a press on the blue PATIO key and a press on TURN PATIO ON do the same thing, so each one arms first. RESUME PLAN also arms first. A scene and a level step, for example VOLUME UP, do not. **Decided**

**No confirmation. Decided.** SENDING changes to NO REPLY after 2 seconds. A project can set a longer limit for a slow device. NO REPLY clears when a reading shows the requested value, or when the operator acknowledges it. A reading with a different value does not clear it.

**Offline unit. Decided.** STATUS shows the cause at full strength. Each value from that unit changes to the quiet NO DATA look. Each command to that unit becomes unavailable.

**Stale scene. Decided.** After a lost link, the device sometimes cannot say which scene is active. The scene that was active then shows STALE. Other scenes stay normal. A confirmed recall changes the scene to ACTIVE and removes STALE.

**Lamp test. Decided.** The word TEST replaces each state word, so that nobody reads the test as a failure. The test ends after 10 seconds. It ends at once if a real alarm arrives.

## The STATUS tile

- With no problem, it shows STATUS OK.
- With a problem, the name is the unit and the badge is the problem. **Decided**
- OFFLINE, FAULT and NO REPLY are red. STANDBY and MUTED are yellow. Red comes before yellow. **Decided** (NO REPLY on STATUS is **Proposed**)
- Show only the problems of the highest severity. If there are two or more, rotate them, two seconds each. Show the number of other problems as +1 or +2. **Decided**
- Until the operator acknowledges it, a red problem pulses: the key and the badge exchange red and black. The words stay on, and part of the key is always red. **Decided**
- A press makes the full key quiet. It then shows red text on black until the problem is gone. **Decided**
- The press covers each problem that has been on the key. A problem that has not been shown stays loud. **Proposed**
- A press that acknowledges NO REPLY removes it. **Proposed**
- A new problem makes the key loud again. A problem that clears and comes back is new. **Proposed**
- A page key uses the same looks, with its own name and the problem in the badge. It never goes back to its normal look while there is a problem. **Decided**

## Words

| Word | Meaning |
| --- | --- |
| ACTIVE | The device confirmed this scene. |
| STALE | This scene was active before the link dropped. The device cannot confirm it now. |
| NO DATA | The panel has no reading for this value. |
| NO REPLY | One command had no confirmation in the time limit. |
| OFFLINE | A unit does not answer. |
| FAULT | A unit answers and reports a failure. |
| PAUSE, RESUME | Commands for the plan. |
| PAUSED | The state of the plan after PAUSE. |
| RETRY? | A scene recall had no confirmation. A press sends it again. |
| SENDING | The panel sent a command and waits for the confirmation. |
| AGAIN | The key is armed. A second press does the action. |
| STANDBY, MUTED | A unit operates, but it gives no output. |
| TEST | The lamp test is on. No state on the panel is real. |
| PLAN | The scheduled actions that change scenes. Do not use EVENT for it: an event is something that happened, for example a log entry. **Decided** |

Do not use ON as a badge. "OFF" above "ON" has no clear meaning.

## Profile: Stream Deck

- The name is 22% of the key height. A word of about 7 letters fits.
- The badge is 19% of the key height, so that NO REPLY fits. **Proposed**
- There is no hover, focus or tooltip. Everything that the operator needs must be on the key.
- Give sizes as a part of the key height, not in pixels, because key sizes are different on each model.
- Larger decks get more keys, not more text on each key.
- On a deck with dials, a turn changes a level at once. A press on the dial follows the same rules as a key. **Proposed**
- Use the dark token values. Companion cannot read `light-dark()`, so copy the flat values below. The kit will give them in a file later.

| Use | Token | Value |
| --- | --- | --- |
| Key background | `--bl-edge-hard` | `#000000` |
| Text on black, white frame and badge, level | `--bl-text` | `#ffffff` |
| Text on a coloured fill (not magenta) | `--bl-text-on-latch` | `#17191c` |
| Command and scene fill | `--bl-surface-control` | `#24272c` |
| Command and scene rim, SENDING badge | `--bl-latch` | `#a9b0ba` |
| Level track, unavailable text | `--bl-edge` | `#6b727c` |
| Unavailable rim | `--bl-edge-light` | `#454b54` |
| Armed | `--bl-commit-fill` | `#facc15` |
| Warn | `--bl-status-warn` | `#facc15` |
| Red | `--bl-status-error` | `#ff7b7f` |
| Override | `--bl-status-override` | `#7ea2ff` |
| STALE and NO DATA | None yet | `#b02f90` |

The pulse changes each 0.8 seconds. If the controller has a slower clock, use 1 second. **Proposed**

## Profile: web touch panel

- Use the same tiles, looks and words. Make each tile at least 44 px high.
- You can add one line of detail below a short name, for example "Lost 14:02". A Stream Deck key has no room for it.
- Each tile is a real button with a name and a state for screen readers. A value that does nothing is not a button.
- Support the dark and the light theme. The sheet shows only dark.

## Direction: panels with fixed buttons

These panels have printed labels and lamps, and no text that changes.

- Keep the meaning of each colour. Do not use colour alone: use on, off and flash as the second cue.
- A lamp that is off must not be the only sign of a failure.
- Put the words for each state on a screen near the panel.

## Open items

1. Keys that the operator presses many times, for example VOLUME UP. SENDING on each press can flicker.
2. In one half of the pulse, the key is black with a red badge. An acknowledged key is black with a black badge. Test on a real deck that the operator can tell them apart from a chair.
3. An armed key and a STANDBY or MUTED unit are both yellow. Only the words separate them.
4. To an operator who cannot see red, OFFLINE looks duller than the yellow keys. The pulse changes brightness, not only colour. Test if that is sufficient. The tile sheet simulates seven types of colour blindness.
5. With no colour vision, the red and blue fills look the same. Only the words separate them.
6. The web kit still uses purple for "no data". Decide if it changes to magenta too, and add a token for magenta.
7. A name of three lines, for example TURN PATIO OFF, leaves no room for a badge. Such a key cannot show SENDING at full text size. Use two lines, or find a different look.
