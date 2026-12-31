# Review of `web/`, first round (2026-12-28)

By a reader who hadn't written it, read-only, on a copy. Read: stage, control, semantics, shared,
define, Stage, Overlay, parts, controls, overlay, the first half of values and of choose, and catalogue.test.tsx. Not
read: pickers, media, display, layout, the rest of choose and values, the CSS, the other tests. Items marked T have a
failing test in `web-findings.test.tsx` beside this file (16 tests). B was seen in real Chromium. "LVGL too" is from
reading core.cpp and semantics.cpp, not from running them.

## Must fix

1. (T) **The dial's press can change a value.** `press()` with nothing focused calls `turn(1)` "to show where the dial
   is", but with one control that holds, `turn(1)` also holds it and turns it: 50 becomes 51. LVGL too.
2. (T) **Worse with a busy button, and only on the web.** Save turns to loading, `stops()` becomes 0, so a second press
   on Save goes to `turn(1)` and moves a slider elsewhere on the page. LVGL's press doesn't look at `stops()`, so it does
   nothing there. Keep the button a stop while it is busy, and let the press do nothing.
3. (T) **What is held and becomes disabled is still turned**, by `turn()` and by `press()`. LVGL too, as `set_enabled`
   doesn't let go. The same for hidden, probably; not tried.
4. (T) **A List whose `item` gives other rows with the same count keeps the old ones on screen**, and the registry isn't
   told. `same()` takes any two functions for equal, which is right for callbacks and wrong for `item`, which is data.
5. (T) **A dialog with `canLeave={false}` offers "back"** in its document, and `operate("back")` answers "done" while
   nothing closes. LVGL has `can_go_back()`; the web lost it.
6. (B) **An arrow key means two things.** On a slider with the focus, not held, as the last control: Right makes 50
   into 51, since `turn()` returns false at the end, the key isn't prevented, and the browser's own range takes it. Up on
   the same slider moves the focus away. So the same key changes a value or not depending on where the slider stands on
   the page. To a screen reader it says "slider", and a slider's arrows change it. Proposal: a range reached by Tab is
   held at once, so arrows change it and Tab leaves. The dial itself keeps its rule.

## Ids and the document

7. (T) A dialog button labelled "Back" gets the id `back`, so there are two, and operating it closes the dialog
   instead. Reserve the id. LVGL's operate also takes "back" first.
8. (T) Two rows with the same label get the same id, and the first always wins. Two songs called "Intro": picking the
   second plays the first. `itemOf` makes the id from the label without looking at the others. LVGL not checked.
9. (T) The lowest context is `main#0` for ever. An app that changes its page inside one Stage keeps the key, so a
   "delete" meant for page A is accepted on page B. `operate()` also takes no key or view, so it can't refuse. Stage
   needs a `page` prop or similar that gives a new key, and operate an optional expected key.
10. (T) Stage overwrites `registry.options` at every render, so a `boot` that an app put there is lost, and Stage has no
    prop for it. `document({boot})` does work.
11. (T) `operate` trusts its types, though this is where data from outside comes in. Nudge by NaN gives "done" and a
    value of NaN; a toggle set to the text "false" switches on. `set` on a range is checked properly; do the same for
    the others.
12. (T, small) `contexts[].focused` can name an action that isn't there any more.

## Props as starting values: change it

(T) A Reset button that draws `value={5}` again does nothing after the person chose 8, since the prop didn't change.
(T) An app that refuses or limits a value (`setV(min(v, 5))`) keeps 5 while the screen shows 8, and nobody hears of it.
For a form that is the worst case: the screen says something the app doesn't have, and Send sends the other one. React
has the names for both: `defaultValue`, `defaultOn` and so on for a starting value, `value` for "this is so". With
`value`, what the app draws next wins, also when it is the same as before.

## Time

True as far as read: only toast and hint have timers; `performance.now()` in shared.ts is only for drawing. One gap: a
toast with an action ("Undo") goes away after its time. The press that comes just then finds no focus and becomes item
1, so losing that race changes a value. Fixing 1 fixes that. A toast with an action should still stay while it has the
focus.

## Accessibility

Real roles throughout, focus goes into a dialog and back, and what it covers is inert. Missing: the text of a dialog
isn't tied to it (`aria-describedby`), so an alertdialog is announced by its title alone. No screen reader tried.

## Written to the test?

No. One weak spot in catalogue.test: for a component with several kinds it is enough that one of them turns up
(`wanted.some`), so half of one could be missing unseen.

## Swift and Android

1, 3, 7 and 9 come from the original, so look for them there first.
