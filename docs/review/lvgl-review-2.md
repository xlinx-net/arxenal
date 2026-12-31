# The original, read by somebody who hadn't seen it

2026-12-29, at commit 68d507d (146 components). A fresh reviewer, given nobody's opinion. Findings were reproduced by running
a program with the kit's own sanitizer flags unless they say "read only". Paths are under `lvgl/`.

## A. Crashes, memory, secrets

1. **`Stage::focus` writes to freed memory when a let-go callback opens something.** `src/core.cpp:962-974`:
   `Scope &scope = _scopes.back()` is kept across `scope.focus->let_go()`. A sprung fader held, whose `on_change` opens a dialog
   when it returns to 0; then a tap on another button. Heap use after free, a write.
2. **The stage is used after a let-go callback deleted it.** `Stage::hold` calls `wait()` (`core.cpp:932/938`), reached from
   `let_go()`, `settle()` and `changed()`, none of which holds a `Busy` on the stage. The README promises that a callback may
   delete the whole screen. Read only: the 8 second timer calls `let_go()` without `Busy` too.
3. **Components go on after `stage()->focus()` or `tapped()` has deleted them.** A sprung fader's callback runs
   `lv_obj_clean(screen)`; then a tap or a drag on a slider: SEGV at `values.cpp:365` and `:302`. Same shape, read only, in
   Fader, Dial, Number, RangeSlider, Pad, Wheel, TimePicker, ColorPicker, ColorTracks, PianoRoll, Chart, GradientField,
   Envelope, Waveform, NowPlaying. LetterField, CodeField and HexField guard with a `Ref`.
4. **A callback that replaces itself is destroyed while it runs.** `Component::call()` (`core.hpp:221`) takes the member
   `std::function` by reference. A toast whose action shows a toast of the same id; `slider->on_change(other)` from inside
   its own `on_change`. Without captures the new toast vanishes at once.
5. **`Overlay::_panel` is a raw pointer** (`overlay.cpp:33-53`): a sheet whose inner page object is deleted while it slides in.
5a. **Loading a skin can overflow a 16 KB stack.** `json_reader.cpp:82` allows 64 levels; 64 nested objects used 22.7 KB.
5b. **`%lld` may not print on the chip** (read only, not tested): `src/places.cpp:13`, `src/dates.cpp:283`.
5c. **Secrets.** The password was never in the document. But: its length can be counted (`entry.cpp:552`: each letter raises
   `seq` by 2 and fires `on_change`; `pin_pad` does it right); `now` of a secret field is painted in clear beside the dots
   (`field.cpp:50-51`); "show" outlasts the value (`set_value` after `show(true)` is in clear); nothing is wiped from freed
   memory.

## B. Does what nobody asked for

6. **Under a finger, `hold_to_confirm` confirms while covered or hidden** (`confirm.cpp:103-111`): a dialog opens over it, or
   it is hidden, the finger stays, and it confirms. With the dial it ends as it should.
7. **A short tap confirms if the loop was busy** (`confirm.cpp:82, 92, 106`): the time held is measured when the release is
   processed, not when it happened. A 60 ms tap while the loop is blocked for 2 s confirms.
8. **A drag under a dialog goes on, and then the dial belongs to the covered control** (`core.cpp:842`).
9. **A slide that was interrupted needs only the rest of the way** (`core.cpp:458-460`: no `Cancel` reaches a disabled one).
10. **Disabling a control doesn't close what it opened:** a select's open list still picks; a text field's keyboard still types.
11. **A tree's toggles can have the same id** (`picking.cpp:237, 254`, `.substr(0, 64)`): "Holiday 2023" and "Holiday 2024"
    under a long label; a flip for one opened the other.
12. **`set_value(NaN)` goes to the maximum** (`values.cpp:90`, `LV_CLAMP`): a heating dial from 5 to 30 became 30.

## C. Wrong or inconsistent

13. **More goes by time than the README admits.** 8 seconds: also fader, date_picker, scale_chooser. Faster when turned fast:
    also fader. A fling that decides a value (`choose.cpp:32-58`: list, wheel, time picker): the same drag gave 07:03 when
    lifted at once and 07:01 when held still first.
14. **A sprung fader doesn't come back to 0:** -2 to 2 by 0.1 lands on 2.98e-08, and whether it does depends on the
    compiler joining a multiply and an add. `Parted::put` corrects this; `Ranged` doesn't.
15. **The same dialog has other ids when it is opened from another dialog's button** (`cancel-2`, `ok-2`).
16. **A sparkline with NaN hands NaN to `lroundf`** (`values.cpp:1438`).
17. **A toast's button is lost if its time ends while a finger is on it.**
18. **README says no `std::unordered_map`;** `semantics.cpp` uses it.

## Found sound

The kit's tests (128,980 checks). Fuzzing: 163 specimens, 20 seeds of 100 steps of turns, presses, touches and `operate()`
with nonsense: only finding 5. Dates against Python for 24 years and 200,000 sums; 60,010 IPv6 texts and 20,000 networks
against `ipaddress`; all 16.7 million colours there and back; 220 QR codes bit for bit against `qrcode`; scales, units, music.
Pictures against what their specimens say, first skin, by eye: all agree, the horizon included.

## Not checked

A real chip and its printf; the other five skins by eye; weather, sensed, power, near, showing, display, mixing, seed, skin_json,
paint, theme, colour, network, words read only in part; two stages at once; allocations while drawing.
