DISCLOSURE: This was written by an LLM.

# Belay Lab UI guide

This guide gives the user-experience rules for applications that use Belay Lab UI. `llms.txt` gives the classes and the markup. This guide tells you why they exist and when to use them. Read the two before you build a screen.

## Who uses these applications

Belay Lab UI is for mission-critical broadcast-engineering applications. These applications route signals, control devices and monitor systems. Operators include:

- broadcast engineers who set up and repair systems
- shift operators who work under time pressure on live output.

They work in dark control rooms with many screens. They use mice, keyboards, rack touch panels, tablets and phones.

The operator needs the application to work each time. A good appearance does not matter to them. When a rule in this guide conflicts with appearance, obey the rule.

## How to read each rule

Each rule tells you what the kit gives you today. Some rules have no kit support yet. For those rules, the guide says so. If you add your own solution for a gap, record it in the feedback for the kit (see "Report problems"). Do not make a new `bl-` class in your application.

## 1. Make human error hard

- Put a guard on each action that is dangerous or that you cannot undo. Use `data-guard="<what it does>"` and load `js/guard.js`. The operator then presses the button two times.
- Use `bl-btn--danger` only for an action that you cannot undo.
- Do not apply a change to a device when the operator edits a field. Collect the edits, show them with `bl-state-commit` and a `bl-savebar`, and apply them with a `bl-btn--commit` button. Use a switch only when the effect is immediate.
- Give each action one button. Do not put two buttons that do the same thing on one screen.

## 2. Controls tell the truth

A control must never show a state that the device has not confirmed.

- **The label is the action.** Write the verb and the object, for example "Apply levels" or "Take source". Do not use "OK", "Submit" or "Yes".
- **Selected shows device state.** Show a latched or selected control (`aria-pressed`, `bl-btn--selected`, the current source) only after the device confirms it. Do not show a guess.
- **Pending is visible.** Between the press and the confirmation, show `bl-btn--loading` with `aria-busy="true"` on the button, or `bl-state-busy` on the window. If no confirmation arrives in time, show an error (`bl-alert--error` or a `bl-toast--error`) and show the old state again.
- **Disabled tells why.** An unavailable control tells the operator the reason and how to fix it.

Gaps in the kit:

- The kit has no state for "requested but not confirmed" on a latched button or a crosspoint.
- The kit has no pattern that shows the reason for a disabled control.
- The kit does not separate a locked value that the operator must read from a disabled control. Disabled text has low contrast, so it is not good for a value that the operator must read.

## 3. Show what you know and what you do not know

Do not hide data that is missing, old or uncertain.

- Show "no data" as idle: `bl-dot--idle` and `bl-badge--idle` (purple). Do not show it as ok.
- When the link to a device or server stops, put `bl-state-offline` on the outermost element and say so in words.
- Show old data as old. Write the age of the data next to the value, for example "Last update 14:02:10".

Gap in the kit: the kit has no style for one stale value or one stale panel. `bl-state-offline` applies to the full window only.

## 4. Dark cockpit: show only what needs the operator

- A normal state has no colour. Ok is grey on purpose.
- Only states that need the operator have a colour: warn is yellow, error is red, override is blue, idle is purple.
- Green is `--bl-confirm`. Use it for a positive finish (`bl-btn--ok`), a valid field and the current source. Green is not a status.
- Always put text or an icon next to a colour.
- Show a critical state immediately, at the top of the screen. Use `bl-banner--error` or `bl-alert--error` with `role="alert"`. Use `bl-dot--pulse` for an alarm that the operator has not acknowledged.
- When more than one window state is on, the kit shows the state with the highest priority. `llms.txt` gives the order.

Gap in the kit: the kit has no alarm list that sorts many alarms by priority.

## 5. One meaning for each word

Write the words in the application in ASD-STE100 Simplified Technical English. This includes labels, buttons, messages, help text and operator procedures. The STE100 dictionary is for aircraft maintenance, so broadcast terms are not in it. Thus the rule for broadcast applications is:

- Each word has one meaning.
- Each meaning has one word.
- Use the same word for the same thing on all screens and in each application that uses the kit.

For example, do not label a state "Good" in one place and "OK" in another place. Do not use "Alarm" for one state and "Error" for the same state.

Each application repository can keep its own dictionary of approved terms. A dictionary template for this is planned. It is not in the kit yet.

## 6. Tooltips are quick and helpful

- Use a tooltip to give the full name of a shortened label, or to explain a control in one sentence.
- Do not put information that the operator needs only in a tooltip. Touch screens do not show tooltips.
- Give each focusable control its own name. The tooltip text is not the name. Use `aria-describedby` to connect a tooltip to its control.

Gap in the kit: the operator cannot close a `data-bl-tip` tooltip with Escape. The operator also cannot move the pointer onto the tooltip.

## 7. Help works offline

Put the full help for the application inside the application. It must work with no network. The kit loads its fonts and icons from its own folder, so it does not need a network.

Gap in the kit: the kit has no help panel or help page pattern.

## 8. The keyboard works the same in each application

- Each action works from the keyboard.
- The same key does the same thing in each application.
- Never remove a focus outline.

This is an open decision. The kit does not yet say how menus, tabs, dialogs and grids respond to keys. The kit may give a written contract, small scripts, or the two. Until then, use the WAI-ARIA Authoring Practices for each pattern, and record what you did in your feedback.

## 9. Fit the control room

- Support the dark and the light theme. Do not write rules for one theme.
- Let the operator set density and scale. `js/prefs.js` keeps these settings.
- Make each touch target at least 24 by 24 px. On a touch panel, make it larger.

Gap in the kit: some kit controls are smaller than 24 px, for example the remove button on a chip and the split handle. The kit does not yet make controls larger on touch screens.

## Report problems

The three applications that use the kit now are a trial. The feedback from the trial decides the next versions of the kit. Report each of these as an issue on the `belaylab/ui` repository:

- a rule in this guide or in `llms.txt` that is wrong or not clear
- a gap that you had to fill with your own code
- a component that broke with real data, for example a long name or a long list
- a place where an agent did the wrong thing because of the kit.
