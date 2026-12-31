# The web kit, read by somebody who hadn't seen it

2026-12-29, of `web/src` as committed at the seventh round (c4605ca). A fresh reviewer, given nobody's opinion.
[R] reproduced by a test in jsdom; [B] in a real engine by Playwright (C, F, W = Chromium, Firefox, WebKit); [read] read only;
(8th) breaks a decision of the eighth round, which the library hadn't taken over yet.

## A. Loses, leaks, or does what nobody asked for

- **A1. A short tap confirms if the page was busy.** [B: C, F, W] (8th) `components/confirm.tsx:115-142`: the time held is
  `clock.now()` when the handler runs, not `event.timeStamp`. pointerdown, the thread blocked 1500 ms, let go after 80 ms, with
  `ms={1000}`: `onConfirm` is called. Tapping a tempo has the same fault: `transport.tsx:278` [read].
- **A2. `HoldToConfirm` goes on under a dialog, or while hidden.** [R] `confirm.tsx:135` (`#look` never asks `usable()`),
  `core/stage.ts:767-774` (`openScope` interrupts only what has the focus and what is in `#hands`; a finger's hold isn't).
  (a) one finger holds "Erase", a second taps "Help", which opens a dialog; (b) a finger holds, the dial turns one on, the app
  opens a dialog; (c) the hold is inside the app's own `<div hidden>`.
- **A3. An interrupted slide needs only the rest.** [R] (8th) `react/parts.tsx:61-117`, `confirm.tsx:302-330`: `useDrag` keeps
  `from`. Same cause: a `Slider` drag goes on; a `ReorderList` drag takes another item.
- **A4. Space or Enter on the app's own element presses the kit's button.** [R] `react/Stage.tsx:215-223`: only
  `a, button, input, summary` are left alone. `<audio controls>` and `<div role="button" tabindex="0">` aren't.
- **A5. An input method changes the text.** [B: C; R] `components/entry.tsx:852`: while composing, `keyed` returns without
  stopping the event, so the stage takes Space, Enter and arrows as the dial. `picking.tsx:789` (TagField) the same [read].
- **A6. Parts double what is composed.** [B: C] `components/field.tsx:141`: each update of a composition carries all of its
  text, and all of it is typed again. Android keyboards compose this way.
- **A7. A disabled field's keyboard still types.** [R] (8th) `entry.tsx:467-494`. `Select` closes when disabled, but not when
  something around it becomes hidden.
- **A8. What a let-go callback did doesn't count.** [R] (8th) `core/control.ts:537-545`: `tapped()` calls `focus()`, then
  `activate()` without asking `usable()` again.
- **A9. Two switches of a `Tree` have one id.** [R] (8th) `components/picking.tsx:165`, `.slice(0, 64)`.
- **A10. `SecretField`:** `now` is drawn in clear [R] `core/field.ts:199`; "show" outlasts another value and the dial going
  elsewhere [R] `entry.tsx:995-1015`; the letters can be counted [R] `entry.tsx:586`; a password that is filled in and too
  long is cut without a word [R] `entry.tsx:695`.
- **A11. A secret `Keypad` tells others where the dial is.** [R] `components/pickers.tsx:151`: reading the document after
  each press gave the very digits. `Keyboard secret` and `PinPad` do it right.
- **A12. A digit held down enters itself again.** [R] `pickers.tsx:191`: no check of `event.repeat`. 1111 on a pin pad counts
  as a wrong try.
- **A13. A toast:** its button is lost if its time ends under a finger [R] (8th) `overlay.tsx:426`; `onAction` that sets new
  text closes it at once [R] `overlay.tsx:403`.
- **A14. Large whole numbers change.** [R] `core/ranges.ts:82`, `core/semantics.ts:289`: `tidy()` keeps 7 digits. 12345678
  is told as 12345680.

## B. Keyboard, screen reader, contrast, large text

- **B1. A focused button has no focus ring.** [B: C, F, W] `styles.css:85` against `:145`: the reset weighs more than the
  mark. In 67 of 112 examples that Tab reaches, some stop had no ring. Also in forced colours.
- **B2. The page's focus falls to the body, and then the dial's keys are dead.** [B: C, F, W] `core/stage.ts:517-520,
  797-805, 624-643`: a button that disables itself; a dialog's "Yes" that disables its opener; closing an `Alert`; a toast's
  action; a row that removes itself; a focused button that the app removes.
- **B3. In Safari's engine, holding with a mouse works only once.** [B: W] `core/control.ts:169`, `stage.ts:580-586`: WebKit
  doesn't focus a button on mousedown, the focus goes to the stage, `keysLeft()` interrupts the hold.
- **B4. `keys={false}` is a trap.** [R] `choose.tsx:1284`, `moves.tsx:703`, `Stage.tsx:201`: an open `Select`'s list takes no
  keys and its only close button has `tabIndex={-1}`.
- **B5. `aria-label` alone doesn't name some controls.** [R] Empty: `Checkbox`, `Chip`, `Row`, `Accordion`, `PrefixField`,
  `MaskField`; `Radio` only on the group; `Select` and `ComboBox` say only their value.
- **B6. `aria-label` beside `label` is drawn in place of it.** [R] e.g. `controls.tsx:104`; 35 components.
- **B7. A dialog doesn't hold the focus.** [B: C] `react/Overlay.tsx:115`: `aria-modal="true"`, but Tab goes on outside the
  stage.
- **B8. In a shadow root the page's focus stays behind.** [B: C, F, W] `stage.ts:518, 768, 789, 948`. In an iframe by a portal
  no button works (`instanceof Element` of the other window: `define.tsx:131`, `Stage.tsx:201`).
- **B9. A screen reader's click can't confirm a hold.** [read] `confirm.tsx:155-157`. Whoever has only a click can't do it at
  all. Decide whether a second way is wanted.
- **B10. Text doesn't follow the browser's text size.** [B: C] All sizes are pixels. Zoom works.
- **B11. A log probably reads old lines again.** [read] `showing.tsx`: `role="log"` holds only the lines in view.

## C. Merely wrong

- **C1. NaN takes the page down.** [R] `Pager page={NaN}` and `ColorPicker alpha={NaN}`: "Maximum update depth exceeded";
  `Keys octave={NaN}`, `ScaleChooser root={NaN}` throw.
- **C2. NaN is taken for a number, or written.** [R] (8th) Slider, Fader, Dial, Number; "NaN" on screen or in ARIA for Gauge,
  LevelMeter, RangeBar, Countdown, Stopwatch, MixerStrip, Waveform, Sparkline, Transport.
- **C3. A `Select` or `Menu` that becomes disabled loses its reason.** [R] `choose.tsx:1332`.
- **C4. One component brings nearly all of them.** `Button` alone: 630 KB minified, 158 KB gzip. The top-level calls of
  `define(...)` aren't marked pure; with `/* @__PURE__ */` before all 149, `Button` is 56 KB, 15 KB gzip. `styles.css` is
  450 KB, always with all six skins.
- **C5. A hint that goes takes a later description with it.** [R] `overlay.tsx:501`.
- **C6. The right mouse button taps the tempo.** [R] `transport.tsx:278`.

## Found sound

3036 of the library's tests pass (the 33 that fail are the catalogue's newer cases). A hidden password is in no attribute,
text, document or accessibility tree. All 146 examples give the same document in StrictMode; 145 hydrate cleanly; no listener,
observer or timer is left behind after 1200 mounts. axe-core on all 146: no contrast fault in any of the six skins. The
arithmetic agrees with independent implementations (30,000 IPv6 texts, 20,000 networks, 6,576 days, 30,000 colours, 20,000 MIDI
values, 136 QR codes read by ZXing). What ships has no tests, demo, maps or absolute paths, and needs only React.

## Not checked

Any real screen reader, phone, switch, Safari itself, Windows contrast themes, password manager or input method.
