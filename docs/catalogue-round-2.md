# The catalogue, second round

Three platforms were built from the first catalogue (web, Swift, Android; all 54 components each). Each had to read the
C++ for the same things, and each made its own choice where the catalogue was silent. This is what they reported, put
together, as the work list for the next round.

This has grown to the list of all decisions, round by round, each with a number that the other files name. "The owner" is who maintains
Arxenal: each round was decided by who built it, and the owner may still change that.

## Missing as data (all three said so)

1. **Icons.** The names and strokes are only in `lvgl/src/icons.cpp`. Web and Android each converted them with a script;
   Swift mapped the names to SF Symbols. Wanted: `icons.json`, written by the exporter.
2. **Sizes.** Control heights (48/64/84), icon sizes (26/34/46), gaps, padding, the column's share of a round screen
   (0.76), the rules for tiny screens, and the four text sizes. Wanted: in `skins.json` or a `metrics.json`.
3. **How colours are derived.** `readable()`, `mix()`, and how variant, tone and state become a colour are only in C++.
   Wanted: the computed colours per skin for each role and state, so that nobody has to port the rules.
4. **Ids.** The rule (`make_id`: 48 characters, what becomes a dash, the fallback `control`, `-2` and `-3` for
   repeats), the fixed ids (`rating`, `keypad`, `time`, `color`, `calendar`, `card`), and that components which offer
   nothing (`text`, `badge`, `section`, `page`) still take an id. Wanted: a case file `cases/ids.json`.
5. **Operations.** Which operations each component takes, and which result it gives for each. Wanted: per component in
   `components.json`.

## The format can't say it

6. **A component inside another** (what is in a card, accordion, carousel, sheet, popover). No page tests nesting, and
   A2UI needs it. Wanted: `children` in a page's entries.
7. **Callbacks that return something** (`list.item`, `wheel.item`, `calendar.marked`). All three accept data in their
   place (`items`, an array of days). Wanted: the format says so.
8. **How data names another component** (`about` of popover and hint) and what a `date`, a `color` and a `picture` look
   like in JSON. All three chose: an id; `"2026-12-22"`; `"#rrggbb"`; a URL (Swift refuses pictures).
9. **Things that are only methods** but that declarative platforms want as options: `loading`, `on_closed`, disabled,
   hidden. All three added them, under three spellings.

## Wrong or uneven

10. `now_playing`: its buttons come first in the document, its position comes first for the dial. Only half is written.
11. `breadcrumb` has a method `on_change` and an option `on_choose`.
12. `rating.value` is an int and its `on_change` gives a float.
13. `color_picker.on_change` gives only the colour, so hue and light can't be had from it.
14. `carousel` has no option for its first page, though tabs and wheel have `chosen`.
15. `dial.stops` counts inner components for `now_playing` and `dialog` and not for `card` and `sheet`. "per item" for
    breadcrumb means all but the last. Chooser's stop needs items.
16. Two-part controls (range slider, time picker, colour picker) remember their part after `back()`; the catalogue says
    the next press holds the first.
17. `NOTES.md`, the dialog's `is_note`, `skins.json`'s `generated_by` and the catalogue's README still describe the
    old repository and the two bugs that `lvgl/` has since fixed (a loading button, `back` on a dialog that stays).
18. Record fields are in C++'s order (id first).

## Pages cover too little

The three pages use 17 of the 54 components. None has a card with something in it, a dialog or anything else open, a
disabled control, an entered select, a list, wheel, keypad, calendar, colour picker or `now_playing`. Those are where
the platforms are most likely to differ. Wanted: more pages, generated from the C++ as the first three were.

## Where the platforms chose differently, and one answer is wanted

| Question | Web | Swift | Android |
|---|---|---|---|
| A value passed in again | "starting values that can change"; an app can't veto | a value or a binding; a refused change goes back | half-controlled: keeps what a person did until the app passes another |
| A tap beside all controls presses the focused one | off unless asked for | on, as the original | not said |
| `back` on a dialog that can't be left | offered, answers Done | offered, answers Done | not offered |
| Round by default | by the stage's size | the watch is a rectangle unless asked | by the frame |
| Component names | `Slider` | `KitSlider` | `Slider` (clashes with Compose's `Row`, `Text`, `Card`, `List`) |
| The tiny layout | not built | not built | built |
| A fling on lists and wheels | none | not said | the platform's own, which uses speed |

## Then

- The ten network components (`catalogue/new`) join `components.json` with `since: 2`, and their case files get a place
  in the schema. The colour and text components follow when they are done.
- Each platform builds what is new, held by the case files.
- The A2UI catalog is generated from the result.

## Decided, 2026-12-28, after the first review of the web kit

A review of `web/` (`docs/review/web-review-1.md`) found twelve things, most of them rules that the original has too. Its failing
tests are in `docs/review/web-findings.test.tsx`. These answers hold for all four platforms, and the catalogue's second
round writes them down as cases (`cases/stage.json`) so that each is held to them:

1. **A press with nothing in focus only shows where the dial is.** It never holds and never turns. (The original calls
   `turn(1)`, which with one control changes its value.)
2. **A control that is busy stays a stop.** A press on it does nothing; it never falls through to something else.
3. **What is held lets go when it becomes disabled or hidden.** Neither a turn nor a press reaches it.
4. **`back` on something that can't be left isn't offered, and `operate` refuses it.** As `lvgl/` does since its fix.
5. **Ids are unique, and `back` is reserved.** A button labelled "Back" gets `back-2`. Two rows with the same label get
   `intro` and `intro-2`; choosing by id reaches the right one.
6. **A page has a key, and `operate` can be told which one was meant.** Another page inside the same stage gives another
   key, and an operation that names an old one is refused. This is xlinx's rule: the sender names what it saw.
7. **`operate` checks what it is given**, as data from outside comes in there: a number that isn't one, a text where a
   switch wants true or false, and so on are refused and change nothing.
8. **What the app says a value is, is so.** Each platform spells it its own way (web: `value` wins also when it is the
   same as before, `defaultValue` for a start; Swift: a binding; Android: a value that is passed in), but in all of them
   an app that refuses or limits a change is what the screen then shows. `on_change` is still only for what a person did.
9. **Data given as a function is data.** A list whose `item` answers other rows shows them and tells the registry.
10. **A tap beside all controls doesn't press the one in focus, unless the stage is told that its dial can't be pressed.**
    Off by default everywhere. Letting go of a held value by a tap beside it stays.
11. **A toast with something to press stays while it has the focus.**
12. **Keys and a screen reader:** a range that is reached by Tab (or the platform's own focus) is held at once, so its
    arrows change it as a slider's do everywhere, and Tab leaves. The dial's own rule is unchanged.
13. **Names:** web exports the catalogue's names; Swift and Android prefix them with `Kit`, as both platforms have a
    `Slider`, `Text`, `Row` and `List` of their own. (The prefix is `Arx` by 173.)
14. **A finger's fling on a list or wheel is the platform's own.** The dial never goes further for being turned fast. (The first half is taken back by 105.)
15. **The tiny layout** (under 128 pixels) is part of the kit: a platform that lacks it lists it as missing.

## What forms need (from xlinx's design for app files, e7c3652d)

xlinx is getting files that say what an app offers, with forms, and uses this catalogue's names for fields
(`ipv4_field: Address`). Its author asked for these, so that neither repository invents them a second time:

1. **`form` as a component:** its fields, the word for sending, the word for cancelling, and `confirm_after_send` with
   a label and a limit.
2. **On every field:** `required`; `why_not` (why it isn't valid, in words for a person); `changed` (not sent yet);
   `now` (what it is elsewhere, if that is another by now).
3. **A field's parts as data** (the one it needs most): how many, each part's label, minimum, maximum and step, and how
   the parts make the value and the other way round. Four for `ipv4_field`, one for `prefix_field`, five digits for a
   port, 33 choices for a mask. With cases.
4. **Disabled with a reason,** for all controls.
5. **The same `why_not` everywhere:** a case file with the invalid value and the reason's id, and the words beside it
   in a file of their own, so that they can be translated. (The LVGL fields have their reasons in English in the code.)

## Added after the web kit's fixes (same day)

16. **A flip says which way.** `operate` with `flip` takes `on`; a switch that is already so answers done and changes
    nothing; without `on` it is refused. As xlinx does since e7c2a5e8, so that a switch is never turned over blindly.
17. **A new toast doesn't take the place of one that has the focus.** It waits until that one was used or dismissed.
18. **`color_picker`'s `on_change` gives hue, saturation, lightness and alpha as well as the colour.**
19. **A page key without being told:** a stage whose app never says which page it shows gives a new key only when
    nothing of the old page is left. Apps should say it (`page`).
20. **`back` from another program closes what is open.** When `operate("back")` comes while something is held inside a
    sheet or dialog, it closes that, as the person who asked can't see that a value was held. The dial's own `back()`
    lets go first, as before. All four platforms the same.
21. **A dial that can't be pressed** (a watch's crown) is told to the stage, and then a tap beside all controls presses
    the one in focus. On the watch that is the default.

## Decided after the second review of the web kit

Its six failing tests are in `docs/review/web-second.test.tsx` (S1 to S6). The first two do something that nobody meant.

22. **Play is a toggle to others, never an action that flips.** The transport's and now playing's play button is "Play",
    on while it plays, and takes `on` as every flip does (16). An `invoke` on it is refused. (It said "Pause", the song
    ended, the late press arrived, and it played.)
23. **A list stays with its row, not with its row's number.** When rows come or go above it, the focus and what is held
    follow the row by its id. If the row is gone, the focus stays at the number, and the registry says anew what has the
    focus, so nothing that was made before counts for the new row. A carousel's pages are named by their label, not by
    `page-2`.
24. **A control with two values tells back the one nobody touched as the app gave it.** A time picker with minute 57 and
    steps of 5 shows 55, and turning the hour tells 57. From 57, one step down is 55, the nearest step below.
25. **What was closed by a person comes back when the app says something else.** An alert with another title or text
    shows again. The same for a toast.
26. **A value passed in stays within its range:** a position beyond the end is told as the end.
27. **A page knows when what is in it grows,** not only when somebody scrolls: its fades and what the dial can reach.

Noted from reading, to check on each platform: no `forced-colors` rules on the web (a switch's state and a track's fill
may vanish in high contrast); a calendar given an empty date must not take the whole tree down; a keypad should hear
the digits of a real keyboard; with the position said by the app, now playing's line should still glide.

## For the catalogue's third round (from web building all 75)

Wrong:
- `stage.json` `a_page_without_being_told`, step 3: `done` for a press on "Two" without a `told`; the C++ case gives those
  buttons no handler but records `on_press: true`.
- A keypad's `select` without an option answers `done` and types "1". Decided earlier: `unknown_option`.
- `color_picker` with only hue and light answers `done` to a nudge at its end; it is `no_effect` everywhere else.
- Colours are capitals as type `color` and small letters as text, and nothing says so near `on_change`.

Not enough:
- `operations` leaves out what is never `done`; say what was tried, and that "beyond the end" means one step at the maximum.
- `derived` lacks: scrim, fainter lines, toast, list window, alert, avatar, a switch that is off.
- `metrics.json` lacks: text size on tiny screens, sizes for the new components (keys, tracks, swatches, field rows).
- `code_field` needs `on_change`, or an app can't hold a half-entered code.
- Method results need their values (`host_field.kind`), and `show_only(fits)` what it is given.
- The words beside a label ("Group 6 of 8", "254 hosts", "2 found", "Alpha 80%") are in no file and can't be translated.
- No case covers typing or pasting: when a part is full, what a dot does then, what Backspace does.
- `network_row` has no case file.
- `changed` and `now` for toggles and choices (see FORM.md).
- (Android) Keyboards `email` and `url` have `@ . -` twice on the numbers page, so ids repeat.
- (Android) A chooser's list is `<id>-list` in the catalogue; the C++ uses the list's own id.
- (Android) `derived` also lacks: art tints, list dimming, the switch track, dividing lines, skeleton and sparkline mixes.
- (Android) The tiny-screen rule for sizes is only two examples; an icon's `wide` is 3 on the grid and size/6 in the C++.
- (Android) Places that depend on how many items or letters there are don't say how many.
- (Android) `code_field` and `host_field` word a wrong starting value differently from the C++.
- (Android) Fixed English still: "Back", "Done", "not set". All words a kit shows belong in one file.

## Decided in the third round, 2026-12-28

Done in `lvgl/` and `catalogue/`. `catalogue/CHANGES.md` has what a platform does about it, and `cases/` holds it to that. The owner can still say otherwise.

28. **Choices are data, too.** Rule 23 for a segmented control, radio group, tabs, select, wheel, radial menu and swatches. What is chosen and where the dial is stay, by the id. If what was chosen is gone none is, but for a wheel, which stays at
    its number. If the dial was on it, it stays at the number and the context gets another key. What was said to be chosen before there were choices counts once there are.
29. **A field holds what the app says, valid or not, and marks it,** at the start and later. What a field of parts can't show is left out. `set_value()` and others are still refused.
30. **Half a code is told and can be given back,** so that `code_field` is controlled like the others: `12`, or `1-3` with a hyphen for an empty box.
31. **`changed` and `now` are for everything that a person sets to a value,** not for what says where somebody is (tabs, a carousel, an accordion, what is playing).
32. **`select` without an option takes what the list says is focused,** and is `unknown_option` if it says nothing is.
33. **A nudge that changes nothing is `no_effect`** everywhere, also all the way around.
34. **A chooser's list is `<id>-list`,** by the id of the chooser, and in a circle `<id>-ring`.
35. **One id for a key on a page.** What is in the last row of a keyboard isn't in the rows above it. Where a platform has two all the same, the second gets a number.
36. **Typing into parts** as web decided it. The rules are in `catalogue/README.md`. For pasting see 39.
37. **All words of the kit are in one file with ids,** and no id of a component is made from one that can be translated.
38. **An icon's `wide` is 4 on its grid,** as the original draws it. The catalogue said 3.

39. **What is pasted is taken whole or not at all.** A paste that isn't a value of the field (after taking away the spaces
    around it) changes nothing, and the field says why with the reason's id, as for a value that isn't valid. It is never
    typed letter by letter: `1.2.3.4/24` into an address is refused and doesn't become 1.2.3.42, 70000 as a port doesn't
    become 7000, "red" changes nothing in a colour. Where a field has a sister that would take it (an address with a prefix
    into a cidr_field), that is the app's to offer, not the field's to guess.

## For a fourth round (from web's third)

- A rating without a label has no word for itself, so nothing for a screen reader.
- `parts` of `color_field` has `with: { color: "red" }` in English; it should name the word.
- `asides` in `port_field.json` need the option `names: true`, which the file doesn't say.
- `tiny.text` is 8 for a font whose capitals are 7 high; the height of the capitals should be a number of its own.
- No case for `move` and `select` on a list, wheel or radial menu without items; the C++ answers differently for a wheel
  (`done`) and a list (`no_effect`). Decide: `no_effect` for both.
- No case says that `focus` and `move` to the last part of a breadcrumb are `no_effect`.
- seeds/examples has no made skin file, so no platform can test loading Harbour.

All of these are mended in the fourth round.

## Decided in the fourth round, 2026-12-28

Done in `lvgl/` and `catalogue/`. `catalogue/CHANGES.md` has what a platform does about it. Each was decided where the plan (`design.md`) was silent; the owner can still say otherwise.

40. **Where there is nothing to choose from, `move` and `select` are `no_effect`,** alike in a list, a wheel and a radial menu. `focus` with an index is `bad_args`, as no index makes sense there.
41. **Going to the end of a breadcrumb is `no_effect`.** It is in the list, and no place for the dial.
42. **`changed` and `now` are said by the whole,** not by its parts: not by the ranges of a field, the list of a select, the toggles of a tree or the units of a stepper. Of two ranges that are the value together (range slider, time picker), both say it.
43. **What can't be undone is never done by one press or one `invoke`.** A person holds it or slides it. Another program sends the new operation `confirm`, which has to have the `key` of what was seen. Doing half of it does nothing and says so. How long
    a hold takes is `ms`, 1.5 seconds: here time is the subject. A dial has to say when it goes down and when it comes up; one that can't be pressed takes the slider.
44. **What has to be read is read when its end was in view,** and again if it becomes another text. To others `read_first` has all of it, and who confirms says that a person had it before them. So another text gives another key.
45. **A chart is a list to others,** as the kit has no kind for a reading: its items are the points with their values. It is on the last point until somebody goes elsewhere, and then stays on that by its id (23).
46. **A log follows its end until somebody scrolls up,** and then what is in view stays. Its lines are numbered as they come, and keep that when the oldest go.
47. **A branch of a tree is a toggle to others,** and has to be told which way (16). The list has only what can be picked.
48. **Moving between two lists is selecting in the one where the item is.** So a late request finds it gone and is refused, and doesn't move it back. The dial goes with the item that a person moved.
49. **Tags are added and removed by operations that say so,** `<id>-add` and `<id>-remove`. Two that differ only in capitals are one. As a text they have commas, so none can have one in it.
50. **A combo box is a select** with a field over its list. Others see only the select. What isn't among the choices can't be entered. Opening something that is open already does nothing.
51. **A stepper's value is always in its first unit.** Another unit is another way to show it, and changes nothing.
52. **A PIN pad says nothing about what is entered,** not even how much. It counts wrong tries, and only the app unlocks it.
53. **The colours of a gradient have names that they keep,** `color-1` and so on, and one stays between its neighbours.
54. **What is read out has words for what stands between its parts, too:** `joined` and `sentences`. A platform folds them from the first part on. What only shows something says it in words: `reads()`, and `reads` in the page files.
55. **Dates:** a value is written as ISO 8601 has it, whatever order it is shown in. The day that was wanted comes back after a shorter month. No component knows what day or time it is: the app says so (`today`, `clock`). Neither end of a range moves the other.
56. **A QR code is dark on light in every skin,** and never says what is in it.

Counterparts from the plan that are here under another name or as part of another component: `duration_picker` is `duration_field`; `level` is `level_meter`; `stepper` and `unit_field` are one, `stepper`; `tag_list` is `badge_row` to look at and `tag_field` to change. An empty
state was there, and has a button now. A stat with a change was there, and has an arrow now. A larger sparkline with a marked point is `sparkline` with `height` and `marked`.

## For a fifth round

- Not built from the plan: `date_picker` as wheels, `weekdays`, `clock`; `battery`, `pad`, `compass`, `donut`, `usage_bar`; `status_dot`, `marquee`, `banner`; `multi_select`, `reorder_list`, `pager`, `bottom_bar`, `drawer`; `signal` and other readings as a kind of their own. (Built in the fifth, but for what 68 says.)
- A chart has one series, and no point can be missing in the data (C++ leaves out what isn't a number, JSON has no way to say it).
- `confirm`, `read_first` and what `more` has aren't in xlinx's schema. An xlinx operation has no `confirm` either: who bridges the two has to map it, and mustn't map an `invoke` to it.
- The new components' sizes weren't measured on a chip.

## From web's fourth round, for the catalogue

- `confirm` on `back` without a key: `operations` says `unsupported`, the README says bad arguments whatever it is sent to. One answer.
- `tags_come_and_go`: after the app sets fewer tags the dial stays past the last one, against rule 23; and taking away the last
  tag of a required field gives no new key while every other removal does.
- `what_has_no_name`: a nameless alert that gets a title keeps the id `close`; one that had a title changes its id with it. Say the rule.
- `as_data` for a clock is one value, not a list; only the summary says so.
- A chart's point and a key with its value are both `label, value, id`, told apart only by the type of `value`. Name the records.
- A wheel has colours for the next and the farthest row only, nothing for those between.
- (Android) A dial that only turns can't finish a slide: while something is held, the tap beside lets go and never confirms. So
  on a watch with only a crown `slide_to_confirm` needs a finger, though the note on `hold_to_confirm` recommends it there. Decide.
- (Android) `code_block`: `dial.stops` is 1, its plain entry has 0 as `counted` says.
- (Android) Floats have seven digits in the cases; the README should say to compare with a tolerance.
- (Android) `type` in `typing_a_tag` is done while the dial is on nothing; the README says it is for the field the dial is on.
- (Android) How data names a component when its words change isn't said. For `read_first` it matters: made anew, an old key
  would confirm the new text.
- (Android) No case for a date the app holds: 31 January over February back to March, with the app repeating the date each time.

All of these are in the fifth round, each with a case or, where it is data, in the data.

## Decided in the fifth round, 2026-12-28

Done in `lvgl/` and `catalogue/next/`, which is the whole catalogue as the fifth round has it. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

57. **What a sensor hasn't said is not known, and never 0.** It is null in the data, two hyphens on the screen and "not known" in words. What isn't a number isn't known either. Out of range, not on a finger, and no fix are states of their own, as the sensor said those. How old a value is,
    the app says (`age`), and nothing else follows from it. How something changes follows from samples that the app hands in with their times.
58. **Values come in the first unit of their quantity** (51), from a fixed list in `measures.json`, whose labels are never translated. What is written and what a value counts as are rounded alike, so that a UV index of 2.5 is written as 3 and is moderate.
59. **What is good, dry or strong is data** (`zones`: from, to, a word, a tone), and an app can hand in its own. A default is named for whom it follows, in the summary of its option and in the README, and is only a default: the Met Office and Met Éireann draw the lines of a "rising" barometer
    at different places. Where nobody can say it for everybody there is none: temperature, tanks, a pulse. None is a country's air quality index.
60. **What a sensor can be told is a button of its component,** `<id>-zero`, `-tare`, `-calibrate`, `-reset`, there if the app gives the callback. Zero and tare are a press, as they can be done again. Calibrating and resetting a counter are held and confirmed (43). The component keeps nothing of
    it: the app hands in other values, and says the tare. The pressure at sea level is a value, and a `stepper` inside the altimeter.
61. **A component is the same one while its id in the data is the same.** Without an id it goes by its kind and its place among its siblings, and never by its words. So its id stays when its label or title changes, also where it was made of the first one. One thing goes by its words all the same:
    another text in a `read_first` is another thing to read, so its context gets another key, also when it was made anew with the old id.
62. **The end of a slide is the yes.** A `slide_to_confirm` confirms when its handle reaches the end, for a finger and for every dial alike. No press is needed there, and none on the handle. Letting go before the end does nothing. So a dial that only turns can do it: a tap beside all controls
    takes the handle, and turning to the end confirms. This was a press at the end before. Where it is all there is for the dial, one turning confirms once.
63. **Days of the week are toggles,** one for each, and `on_change` has all that are on. They are known as `monday` to `sunday` in every language.
64. **A wheel can have ids for its items** (`ids`), for words that are translated: the months of a `date_picker` are 1 to 12 to others. A date on wheels is always one that there is, so it needs no `why_not`. `date_field` stays for who may leave it empty.
65. **An order is changed by saying which item goes where to:** `<id>-up` and `<id>-down` take the id of an item. Selecting one in the list does nothing, as nobody could say what it should do.
66. **A pad is two ranges.** One dial sets x and then y. Where there are two dials, the app sends each to its own with `nudge`, and the focus stays.
67. **A drawer closes before it says where somebody goes,** so that this can open something else. Where one is already is told, too, as with tabs.
68. **What became no component:** `tilt` is a `level` with another `range`. A sound level is `level_meter`, as it was. What a radio says is `signal`, which has `known`, `shows_dbm` and the ends of its scale now. `banner` is an `alert` with `can_close` at the top of a page. `multi_select` is rows or
    checkboxes, each a toggle that has to be told which way (16). `marquee` isn't built: it would move all the time by itself, which nothing here does but what is loading; a text that is too long is cut or goes on in another line. A thermometer and a barometer aren't gauges with other options, as
    they have units, a state for not known, and words, which a gauge doesn't; `gauge` stays for what an app measures itself.

Also in the fifth round, without a decision: selecting where there is nothing to choose from is `no_effect` for all choices and for swatches, too (40); `confirm` on `back` without a key is `bad_args`; an app that says a date again that it was told doesn't make the field forget the day that was wanted (8, 55).

## For a sixth round

- `marquee`, see 68. A chart has one series still, and no point can be missing in the data.
- `reading` as a kind of its own: 23 more components say what they show in `reads()`, which no document has.
- Nothing of the fifth round was tried with a real sensor, and no size was measured on a chip.
- `number_text` writes a step of 0.001 without digits after the point, and `units.json` holds everyone to it. So kilograms are written to 10 g unless an app says another step, such as 0.005.
- A drawer on a wide screen covers what is beside it. One that stays open beside a page would be a layout, which the kit leaves to the app.
- No default says what an air quality index of a country is. If one is wanted it is another `kind`, with its country in its name.

## From web's fifth round, for the catalogue

- `unit_after()` in `lvgl/src/text.cpp` looks only at a unit's first byte, which ° and µ share: `38µT` has no space while
  `15 µg/m³` has one. A bug that got into `measures.json`.
- `pages/house.json` has 52 % for 42 of 80, which is 52.5 and so 53 by decision 58. It comes from 32-bit arithmetic.
- `date_picker` takes `changed` and `now` and tells nobody: `pages/week.json` gives `now` and `more` hasn't got it.
- `sensor_methods`: the argument of `set_age` and what `age` gives aren't marked `nullable`.
- `what_a_sensor_can_be_told` presses a button that has to be held and has no `refused`.
- The shares of `donut` and `usage_bar` have no `record`.
- `reorder_list.on_change` tells ids only; the summary should ask for ids.
- A toast with another action gets another id, as the original makes it anew; rule 61 taken strictly says otherwise. Decide.
- No case: a wheel's `ids` when the words change; a keyboard on `reorder_list`; a finger that slides to the end and back;
  `nudge` of a pad with both dials.

## From Android's fifth round, for the catalogue and the original

- **A fault in the original: the horizon of `attitude` is drawn the wrong way.** In `lvgl/src/orient.cpp` the edge between sky
  and ground slopes against the pitch lines and the roll marker (see `lvgl/pictures/attitude.png`: "rolled right 14°", the
  lines' right ends go up, the ground's right end goes down). Sky, ground, edge and lines turn together by minus the roll.
  Android follows the lines. Mend the C++, the picture, and add a case that holds the drawing (which end of the edge is higher).
  Check what web drew.
- A barometer in inHg says "0 inHg in 3 hours" for any small change: a step of 0.001 is written without digits. A case is missing.
- `dial.holds` is false for `date_picker` and `altimeter` though their parts are held.
- README "Which component is which" contradicts `a_page_without_being_told` if read literally: say the order (by id, then by
  what didn't change at all, then by kind and place).
- The zones of a thermometer are rounded "in the first unit", but not to which step when another unit is shown.
- Two notes that don't fit beside each other in a reading: the C++ cuts one off; below each other is better.

## From Swift's fifth round, for the catalogue and the original

- Two results come from float error and contradict rule 58: `measures.json` has 0 °C as 273.1 K, 21.4 °C as 294.5 K and
  100 °C as 373.1 K while -40 °C is rounded up to 233.2 K; `pages/house.json` has 42 of 80 as 52 %.
- `derived` has no colours for the instruments: the fill of a level, sky and ground, the near area of a distance, the paler
  parts of a donut. Each platform mixes its own.
- A stepper told the app seven digits: 29.92 inHg came back as 29.92001. Swift uses nine.

All of these are in the sixth round, each with a test, a case or, where it is data, in the data.

## Decided in the sixth round, 2026-12-29

Done in `lvgl/` and `catalogue/`. `catalogue/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

69. **Rounding is from the middle away from 0, of the decimal numbers that were meant** (58), and not of the floats that stand for them: 273.15 to a tenth is 273.2, 52.5 is 53, and -2.5 is -3. A number has as many digits as its step needs to be exact, up to six, and three if none are enough. Before a unit is a space, but
    not before one that begins with %, °, ′ or ″. Everything that the kit writes goes by this.
70. **What a value counts as goes by what is written, in the unit that is shown.** So a thermometer in °F that shows 67.9 is below a zone from 20 °C on. This changes "rounded in the first unit" for the thermometer only: the scales of the others are whole numbers in their first unit, or made for it.
71. **A mark is a value that matters, and always on a step.** A dial stops on it. One more step in the same direction goes on, and none is needed to go back. That follows from where the dial came from and never from time, and so many steps lead to the same value however they come. What others send goes as far as it says, over marks as well. The
    answer says where that led, so who has a dial somewhere else can stop by itself.
72. **A range with a scale has whole steps.** `at` of `steps` says where it is, and the value follows from that: `even`, `log` or `points`. It has no `step` then. A value that is set goes to the nearest step, on the way, and in the middle to the lower one. The words and numbers are those of xlinx's protocol, and `cases/scales.json` is for both. If
    nobody says how many steps there are it is 200. A mark or a default that isn't on a step goes to the nearest one, too: who wants 1000 Hz exactly takes steps or points that have it.
73. **What is lit begins where the app says**: at 0, at the lowest value, at another one, or nowhere. A fader begins at the lowest, so that silence isn't lit. Slider and dial begin at 0 as before.
74. **A value can have words** in place of its number: "Saw", "1/8". Others get them as `says`.
75. **An endless dial's ring is the value, and its knob is the hand.** What changes the value from outside turns only the ring. A finger turns from the value that is there. `dial` had a place on its arc that jumped, so it got `endless`.
76. **A lit pad is switched by a press, and keeps its amount.** While it is held down turning changes the amount, and then letting go doesn't switch it. What a press was for follows from what was done meanwhile, not from how long it took. That it is held is a state that others see, also if the app says it for one hand (`held`).
77. **A pad of a grid is known by its row and its column**, never by its number. Each is a toggle and a range to others, so that nobody has to go there first to change one.
78. **A fader is a component, and not a slider with an option.** All that they share is the way (options `range`, dial, operations), which platforms have once. How it is measured, drawn and dragged is another matter in every line, and would be a second half of each platform's slider.
79. **A component of an app's own is one of the kit's to the stage.** Each platform says what it has to do for that and exports what it needs: `catalogue/README.md`.
80. **The three wheels of a date are the parts of one value.** The whole is an action, `<id>`, as with a field: it alone says `changed` and `now` (42), and takes a date at once.
81. **A toast is the same one while its `id` in the data is the same** (61), or its place if it has none. It keeps its id with another action. In C++ `set()` does that, or `toast()` with the `id` of the one that is there; `toast()` without an id is a new one, as every function that makes something.
82. **What a picture has to show is a case, too**, where it can be wrong without anybody noticing: `cases/drawn.json`. The original drew its horizon the wrong way for a round.
83. **The heat index is that of the U.S. weather service, all of it:** its simple formula where it isn't that hot, and what it takes off in dry air. It named no range, so the one from 80 °F and 40 percent on was wrong.

## Decided in the seventh round, 2026-12-29

Sound and MIDI. Done in `lvgl/` and `catalogue/`. `catalogue/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

84. **A note that is played is an event, and goes straight to the app.** The registry is for what is so, and a note through it would be late. It begins and ends by the same callback, exactly once each, and it ends as the note that it began as, whatever changed meanwhile.
85. **No component keeps time.** A playhead, a position, a peak that is held for a while: the app says each. Who taps a tempo says when each tap was, by `tap(at)` or a `clock` that the app gives. Others aren't offered that button, as their taps would come when the network lets them.
86. **What belongs together says so:** `group` is the id of the component that several affordances are parts of. It is in `more` and not in the document, as xlinx's groups are parts of a page, and a device looks at one of them.
87. **An envelope is a list of stages**, so that it can be ADSR, AHDSR, AD or an app's own. A stage has a time, or a level, or both, and a curve. Times are on a logarithmic scale with steps (72), one for all stages. The picture gives every stage some room, so that one of 1 ms can be taken hold of beside one of 10 s.
88. **Marks on a waveform never go past each other.** One that is moved ends at the next, and pushes none.
89. **A step that is switched on and has no amount gets all of it.** One at 0 would be on and not be heard. One that has an amount keeps it, as a pad does (76).
90. **A note in a roll that is shortened to nothing is gone once it is let go of**, and can be made longer until then. Others have an action that removes it, with its id.
91. **What only asks shows only what the app says.** A press on a clip asks for it, and from there to the next bar it is `queued` if the app says so. So it is with putting out the mark for too loud.
92. **A channel strip is made of parts that are components**, each with an id of its own, and none by its place in the mixer. What a meter shows is the app's, the peaks and the marks for too loud as well.
93. **`transport` has grown and got no second one beside it.** All that is new is there only if it is given, and without it nothing changed. A position is in ticks, a whole number, and is shown as bars, beats and ticks, and as time if there is a tempo.
94. **A spring follows the hand and not the clock.** It goes back when a hand lets go. What others set stays, as nobody hears that they let go.
95. **A control that can't be moved for the value picks it up.** Nothing changes until it reaches the value or goes past it. The app says where the hand is, and the component shows it.
96. **Waiting to be assigned is a state**, which the app begins and ends. What comes in is heard by the app, and the component never decides that it was meant.
97. **A dial that only turns takes a lit pad with one tap and lets go with the next.** That is a press with its two ends apart, so 76 holds as it is, and no time is needed. It costs a second tap to switch a pad there.
98. **Notes are numbers, and names are words.** Whether 60 is C3 or C4 is the app's to say; C3 if it doesn't. Typed, a note is a letter, a sharp or a flat, and an octave, or its number. What is shown can be translated, such as Do and Re.
99. **MIDI's values of another resolution go by the MIDI Association's own way** (M2-115-U, Min-Center-Max): the lowest, the middle and the highest stay what they are.
100. **Three things didn't become components.** A chooser of programs is a `tree` with banks as branches, or a `combo_box`. The shape of an LFO is a `waveform` with `shape`, `turns` and `playhead`. Gain reduction is a `stereo_meter` with `hangs`.

## Decided in the eighth round, 2026-12-29

After the second review of the original (`docs/review/lvgl-review-2.md`). Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

101. **A callback may do anything, and what it did counts from then on.** Bringing the dial to a control can make another one let go first, which tells the app. If that has covered, disabled, hidden or removed the control by then, what the dial or the finger came for isn't done. What is gone tells nobody anything any more.
102. **What a finger holds ends as with the dial**: when it is covered, hidden or disabled. It isn't taken up again when that is over, also if the finger was there all the time. A value stays what it was then. What is decided only at the end, such as a slide or the row of a wheel, goes back to how it was.
103. **How long something was held lies between the moments at which it went down and came up**, as who saw that says. A program that was busy hears of both late, and that changes nothing: a short tap never confirms. Where nobody can say the moments, a while in which nothing was looked at hardly counts.
104. **What can't be used has nothing open.** The list, the keys or the picker that a control opened for its own use are closed when it is disabled, hidden or gone. What an app opened is the app's.
105. **How fast a finger was never decides a value.** This takes back 14 for lists and wheels, in all their forms: the row that is nearest where the finger lets go is meant. A fling still moves what is only scrolled, a page, and goes to the next page of a carousel, as that says where somebody is and sets nothing (31).
106. **An id that is made of several ends with a hash of all of it if it has more than 64 letters**, after its first 55. What makes two different is often at their end, and there it was cut off.
107. **What isn't a number is never taken for one.** An app that says it for something that is set changes nothing, and what only shows something says that it isn't known (57). It became the highest value before.
108. **A value is exactly on its step**: the number that somebody would write for it, and 0 is 0, whatever a compiler makes of the arithmetic. Count in whole steps, and make the value of the step in one go.
109. **What closes gives its ids up at once**, so the same dialog has the same ids wherever it is opened from.
110. **A toast stays for a finger as it does for the dial (11)**, until that lifts. One that says something else because it was pressed (81) stays, too, and its time begins again.
111. **Nobody can count the letters of a secret.** The document changes when there is one and there was none, and when the reason why it won't do is another one. What it is elsewhere is as secret, so `now` only says that it is another one. Showing it ends when the app says something else, when the keys close, and when the
    dial goes elsewhere. It is overwritten in memory.
112. **A value with a scale is taken as it is, also between two steps.** `at` is the nearest step, and a turn goes on from there. This changes "a value that is set goes to the nearest step" in 72, for a default as well: what somebody typed, or had before, comes back. A step with a mark has the very value of the mark. What is written has
    as many digits as it takes to tell it from the next step, and no zeros at its end: 20.7 Hz, 8148 Hz, 1000 Hz. All of it as in xlinx, so that a device writes the same alone and behind an engine.
113. **Everything runs from left to right**, on every platform and in every language: rows, sliders, dials, addresses, times and charts. Only words follow their script. A stage that a page mirrors breaks what is measured from the left, and a frequency or an address has no other direction in Arabic. An app that wants its icon at the other end
    puts it there.
114. **What has no label is called by what it is to others**: Button, Switch, Value, Choices. A progress says "Progress: 40%". No id is made from these words. An app does better to give a label, which needn't be drawn.
115. **The two old things that go by time stay with those that had them**, and nothing that is made of these has them: not the fader, nor the wheels of a date or of a scale of notes, nor the knob of a channel strip.
116. **A skin or a seed has at most 32 things within each other.** More is refused, with words. A chip that reads it needs little stack whatever is in the file.

Also in the eighth round, without a decision: the examples are whole on a round screen; a test has the callbacks of every example do anything, by a seed.

## Decided in the ninth round, 2026-12-29

Seven new components, and what was open. Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

117. **A click has no length, so it never confirms.** Who has only that, such as a screen reader, a voice or a switch, is asked: a button below says "Confirm: Erase" and has the focus, and a click or a press on it is the yes. The same for what is held and for what is slid, and for a tap beside all controls with a dial that only turns. No time takes
     the question away. Going elsewhere, beginning to hold or to slide, `back`, and whatever covers, hides or disables it do. Others hear nothing of it: they have `confirm`.
118. **A note that sounds, or a pad that is held, ends also when it is deleted.** This settles 84 against 101. What is gone tells nobody anything, but for this: its end is told as soon as nothing is being deleted any more, with what it takes to say it kept aside. In C++ that is LVGL's next round.
119. **A finger that slides off takes the press back.** What was pressed is what it came down on, if it lifts there. This is what the web and phones do.
120. **What a switch or a choice is put back to is `reset_to`,** and others get it as `default`, as with a range. Left out, nobody knows, which isn't off. `reset()` is done as a person does it. The range's own option stays `default_value`. **`passing`** says that a value is of the moment, such as how far a song is or a spring, so who keeps how a
     page is leaves it out.
121. **A choice is several things of which one is what is set**, and says all of them, which one, and the default. A list is what is gone through or picked from. Segmented control, radio group, tabs, bottom bar, drawer, wheel, the unit of a stepper and the wheels of a date and a scale of notes are choices. A breadcrumb, a carousel and a calendar aren't. More
     than 256, or none, is a list. `choose` is the operation, and `select` does the same, so what was sent before still works.
122. **A new value and where the hand is, said at once, mean: the value stands, and the control begins there.** It didn't go past the value on its way. One after the other they mean what they did before. A finger on a hollow cap drags that, and `on_control` says where it was left.
123. **A spring goes back to exactly what was said**, also if no step is there: 0, and not the nearest step to it. A turn from between two steps goes to the next one on that side.
124. **A pad can be `momentary`:** no switch, an action to others that says whether it is held. `use_hold()` says that the hold was for something else, and then letting go neither switches nor presses. A pad's amount can have marks, a default and an ending of its own for its id. The ring of one that is held is seen on its light.
125. **On a keybed each finger is a note, and stays the note that it began as.** It bends from where it came down, and that was beside the middle of a key by up to half a one: all of that is taken off up to a semitone away, none from three on, and in between bit by bit. So a slide to another key is exactly that note. **A pressure that nobody
     knows is not 0.** The dial plays one, too, and bends it by a tenth of a semitone for each step.
126. **`xy_field` is a sister of `pad`, and not that grown.** A pad is two numbers of one kind with one step and one unit. Here each axis is for something with a range, a scale and marks of its own, and what it is for can change. **The value is the truth:** then the puck goes to it, and nothing else changes. Choosing for one axis what the other has swaps them.
127. **What is touched on a surface is an event** (84), with how hard only if somebody knows. What others get is what is so: its mode, which pads are lit, and where the faders are. They can't press a pad. A free surface has no place for the dial. Its pads can have a note, so it is the grid of pads for notes.
128. **An edit in a roll is what a hand did until it let go**, to however many notes, with what was before by the notes' ids. All notes that are named are changed, or none. An editor for hundreds of notes doesn't offer three ranges for each: others name notes and say what is to be.
129. **What lies face down is never told**, not to others and not in words, and neither does an id that the kit makes say which card it is. No card moves by itself: a press asks (91). Picking one that is picked changes nothing, and to put it back is an action of its own. A suit is told by its shape. A table is a layout, and its rules are the app's, so there
     is no component for it.

This round also changes 86: the word is **`together`**, as below, and it has no label.

## Decided in the tenth round, 2026-12-29

How a control in the hand takes hold, the sections of a page, and what was open. No new components. Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise, but for 130 to 132, which were decided for xlinx and are taken over from there.

130. **A control in the hand takes hold in one of three ways, and the app says which:** `pickup`, once it reaches the value or goes past it, which is what 95 said and stays the default; `jump`, at once, and the value goes to where it is; `scaled`, at once, and the value goes by a share of the way that is left. It is `takes_hold` of `fader`, `dial` and
     `mixer_strip`: all that know where the hand is. Only `pickup` shows the way there, so only then is there a hollow cap, and a finger can take that. With the others a finger drags the value itself.
131. **"At once" is a distance and not a moment:** a hand has moved it 0.02 of its way from where it was when it last held nothing. While the way is `pickup` that place goes along with the control. Without that one that lies still sets a value by trembling, as soon as the way is another. What is disabled or hidden isn't changed by a control in the hand,
     which was so for everything but this, and it has to be moved again after that.
132. **`scaled` has one bend, at that place, and it is of the way.** The same place gives the same value again, whichever way the hand came. At an end other than the bend both are at that end, and go together from there. On a scale it goes by shares of that, and then to the nearest step.
133. **A value that can be set can be one that nobody knows** (57): null for a fader, a dial and the level of a strip. It isn't 0. It is set as any other, and turned by nobody, as nothing says what one step more would be. There is nothing to reach, so a control takes hold at once whatever 130 says, and what it sets is told also if it is the lowest value.
134. **Sections are the app's, and only the document has them:** `groups`, with `group` and the bare name on each control, as xlinx has it. The app gives them to who writes the document. In the registry, on the page and to who can't see it a control keeps its whole name. This ends "the kit never writes `group`" (86): `together` is one component, and `group` a section.
135. **An id that goes along with a card tells where it went** (129). Those that the kit gives to cards that lie face down, or did, stay only as long as these lie in their order. After that all of them get new ones. Which of them moved isn't said either, so it is all or none.
136. **`back` answers as every other action does.** What an operation can't do without comes first (`bad_args`), and then whether this kind does that at all (`unsupported`).
137. **The grid says how far a hand goes, and nothing about what is there.** A note that is shorter than `snap` stays so, and one that begins between two as well, until somebody changes that very thing. It got longer before, at the next time that anybody let go of any note.
138. **A choice says all that it can be set to, up to 256** (121). A part around the one that is set, as a list sends it, made a list of a wheel with more than 101.
139. **What is wrong with a file of skins names the skin**, by its id. A platform that reads `derived` looks for all of it when it loads the file, and not when it draws.

Also in the tenth round, without a decision: a word for the button "select several" in a roll, and the words of all its tools across from the label while the dial is on them, which helps most on a tiny screen; `row_gap` of a step sequencer; `default` of a range and `on_change` of a roll in the cases; the picture of the keybed.

### What the other platforms take over for round ten

`catalogue/next/CHANGES.md` has the order and the cases. In short:

- **All three:** `takes_hold` with `hands` in `ranges.json`, null as a value of `fader`, `dial` and `mixer_strip`, new ids after a shuffle, `back`, short notes in a roll, all options of a choice up to 256, `row_gap`, the word `roll_several`, and errors of a skin's file by its id. In their tests `default` on ranges and `on_change` of a roll.
- **Web** has the sections already. What is missing is an empty bare name, which leaves the whole one, and a section without a label, which is called by its id. `groups` of the two pages go into its test of all pages.
- **Swift and Kotlin** need the sections as well, where they write the document. Kotlin can delete what its test has for the calls that weren't written down.

Then `catalogue/next/` goes in place of `catalogue/`.

## Decided in the eleventh round, 2026-12-29

Holes and several lines in a chart, readings, words that go by, and what the tenth round left. Two new components: `reading` and `marquee`. Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

140. **A value in a chart can be null, and that is a hole:** nobody knew it then. No line goes through one, as that would be a value that somebody made up; it is in no scale; and a value alone between two is a dot, so that it isn't lost. Without anything known nothing is drawn.
141. **A hole is a point as any other to the dial and to others**, and says that it isn't known. In words a chart says how many weren't known, and if the last one is a hole then the last value isn't known either: the one before it isn't how it is now. Only holes is "not known", and no points "Nothing yet".
142. **Several lines in a chart have a name each, and differ in their colour, in how they are drawn and in their dots**, as many people can't go by colour. The points say what the values stand for, and what a line has no value for is a hole. They share a scale unless the app says otherwise, and then no numbers stand beside them, as those would be true for one only. To others it is one list of points with
     all values.
143. **A `reading` is a kind:** a name, a number or a text or null, and a unit. Nobody can do anything with it, and the dial passes it by. This is as xlinx has it. Its past is drawn and read out, and isn't in the document, as an engine keeps it itself and it changes nothing that is so now. Where not all of it fits the newest is drawn, and never a thinner one.
144. **Words move only while they are too long for their place, and nobody wants less motion.** Else they stand still, cut, and a screen reader has all of them in any case. Where they are follows from a clock that is given, and nothing follows from where they are.
145. **What a finger drags is settled when it comes down**, the value or the hollow cap, and stays so until it lifts. In the original a finger on a fader that nobody knew the value of changed over to the cap after its first move, and turning back left the value behind.
146. **A control that comes to the step on which a value counts has the value, and sets nothing**, also if that lies between two steps (112). Nobody has moved the value by that, so nobody is called.
147. **A first value that isn't a number is one that nobody knows** (57, 107), and not the lowest one, which would be a value that somebody had said.
148. **What is in something that is disabled is disabled with it**, for the same reason if it has none of its own, as what is in something hidden is hidden. Nothing in there holds anything, and a control in the hand has to take hold again by its way after that. A reading stays one, as there is nothing about it that could be disabled.
149. **Whoever makes a note longer doesn't move its beginning.** It gets as long as there is room, and without any more room nothing changes.
150. **What is covered follows no control in the hand**, as no finger gets there either (102). Where the control is by then is remembered, and it takes hold again by its way once nothing is over it. Behind an engine a dialog does the same.
151. **A slider, a number, a stepper and a toggle can be unknown as well** (133). What says where to sets them: others, a finger on its way, `reset()`, a flip that says which way. What only says one step more, or the other way, does nothing: a turn, a plus, a press on a toggle. A document leaves `on` out then, as xlinx has it.
152. **An app can ask that every control reaches the value first**, its own and those of others: `must_reach`, which is `takes_hold: "pickup"` in the document. A jump of a heater does harm whoever makes it. It can ask only for more care, so it is yes or no and not one of three ways.
153. **What hardly changes looks so:** if the app says the smallest step of the values, a line never spans less than ten of these, around the middle of what is known. Without it a room from 21.0 to 21.1 looks as wild as one from 15 to 25. It is an option of its own, `least_step`, and never guessed from the values: they don't say how exact they are.

Also in the eleventh round, without a decision: `null` for a list of numbers in A2UI's catalog, and what nobody knows bound to data there, on which its check had failed since the tenth round.

### What the other platforms take over for round eleven

`catalogue/next/CHANGES.md` has the order and the cases. In short:

- **All three:** `reading` and `marquee`; holes, several lines and `least_step` in charts; null for a slider, a number, a stepper and a toggle; `must_reach`; a control and what is covered.
- **Swift** has it already that a finger drags the value until it lifts, that a control which comes to a value between two steps leaves it, that a first value which isn't a number is unknown, and that what is in a disabled card is disabled. Hold it to the cases all the same.
- **Kotlin** leaves a value between two steps already. A first value that isn't a number is the lowest one there. How it does with a disabled card wasn't looked at.
- **Web**: what it does in these cases wasn't looked at.
- **The end of a roll** (149) is wrong on all of them.

Then `catalogue/next/` goes in place of `catalogue/`.

## For a thirteenth round

The twelfth was only the prefix (173). What is left of this is under "For a fourteenth round" at the end.

- **For a person to say**, and not decided here:
  - whether a carousel's page may go by how fast a finger was (105);
  - whether each kind should have a word of its own when it has no label (114), which is for who uses a screen reader. A reading without one is "Value" until then, as a range is;
  - `Radio` that looks like a stack of buttons;
  - small buttons on small screens that are under a finger's size.
- **Nothing was played by a hand.** Taking hold, the keybed and the surface were tried with places and fingers that a program made up, on no hardware, and MPE with no instrument. The dial's tenth of a semitone, and from where to where a bend is evened out, are guesses.
- **Nothing was run on a chip**, of this round or of the ninth and the tenth. A marquee draws its words anew thirty times in a second, which was measured nowhere.
- **The list of a select covers the page** (150), though the page is still offered to others while it is open. So a fader on its own stops there, and behind an engine it goes on. Say if the two are to be the same.
- **What can't be unknown yet:** a checkbox, a chip, a row with a switch, a lit pad and its amount, a range slider, a pad, an envelope, channels, a rating, a tempo.
- **A reading doesn't say how long its past is**, on the screen or in words. xlinx knows it (`every`, `to`).
- More than four lines in a chart differ only in colour from the fifth on.
- A tiny screen names the tool of a roll that the dial is on. A finger there still has only the pictures.
- To the original, a surface can't say how large a finger is, and doesn't smooth what a sensor says.

## For an eleventh round

Done in the eleventh round, or in the list above.

- **Found while the platforms took the tenth round, and in no case yet.** A finger on a fader whose value nobody knows, with `pickup` and a control elsewhere: Swift lets the finger drag the value until it lets go; the original goes over to the hollow cap after the first move, so turning back can leave the value behind (it reads like a fault in the original). A value between two steps when the control reaches that step: Swift and Kotlin leave the value, the original moves it to the step and calls back. A first value that isn't a number: unknown in the original and in Swift, the lowest value in Kotlin. A card that is disabled or hidden: in Swift the controls in it lose the hand at once, in the original only the component itself. Lengthening a short note near the end of a roll can move its start (snap 1 in a roll of 4: a note at 3.75 goes to 3), the same everywhere and odd.
- `marquee`, `reading` as a kind, more than one series in a chart: as before.
- **For a person to say:** whether a carousel's page may go by how fast a finger was (105); whether each kind should have a word of its own when it has no label (114), which is for who uses a screen reader; `Radio` that looks like a stack of buttons, and small buttons on small screens that are under a finger's size.
- **A fader that a dialog covers still follows the control in the hand**, though 102 takes it from a finger. The app says where the control is, so it may mean it. Behind an engine it doesn't, as what is covered isn't offered there. Decide.
- **Which other values can be unknown.** 133 is for what a control in the hand can hold. A slider, a number and a switch can't say it, and xlinx's documents can for every range.
- **What an app asks of the controls of others**, `takes_hold: "pickup"` in the state of a range, as xlinx has it for a heater: the kit has no option for that.
- **Nothing was played by a hand.** The three ways were held against xlinx's own code by places that a program made up, and no real fader. The keybed and the surface as before, and MPE with no instrument. The dial's tenth of a semitone, and from where to where a bend is evened out, are guesses.
- A tiny screen names the tool of a roll that the dial is on. A finger there still has only the pictures.
- To the original, a surface can't say how large a finger is, and doesn't smooth what a sensor says.
- Nothing of this round, or of the ninth, was run on a chip.

## For a tenth round

Done in the tenth round, or in the list above.


- **How a fader takes hold.** xlinx now has three ways, decided there on 12-29: `pickup` (as the kit has it), `jump` and `scaled`, said to the device as `takes_hold`; while nobody knows the value it is always `jump`. The rule to take over, word for word from xlinx's device libraries (`_Slide` in `sdks/python/src/xlinx_sdk/_dials.py`): "at once" begins when a hand has moved the control 0.02 of its way from where it was when it last held nothing, and while the way is pickup that place follows the control; `scaled` has one bend at that place; the way to the value is shown only for pickup.
- **Sections in the document.** The web kit's stage takes `groups` since the synth panel needed them: the published document then has `groups`, and each control its `group` and its bare label, as xlinx has it. Swift, Kotlin and LVGL don't, the catalogue has no case for it, and `catalogue/README.md` ("Several things that are one") still says the kit never writes the word `group`.
- `marquee`, `reading` as a kind, more than one series in a chart: as before.
- A carousel's page still goes by how fast a finger was (105), and whether each kind should have a word of its own when it has no label (114) is for who uses a screen reader to say.
- `Radio` that looks like a stack of buttons, and small buttons on small screens that are under a finger's size: not looked at.
- **Nothing was played by a hand.** The keybed and the surface were tried with fingers that a test makes up, on no hardware that has several or that knows a pressure, and MPE with no instrument. The dial's tenth of a semitone, and from where to where a bend is evened out, are guesses.
- A tiny screen has little room for the tools of a piano roll: the icons can hardly be told apart there.
- To the original, a surface can't say how large a finger is, and doesn't smooth what a sensor says.
- Nothing of this round was run on a chip.

## For a ninth round

Done in the ninth round, or in the list above.

- `marquee`, `reading` as a kind, more than one series in a chart: as before.
- Several fingers on keys and pads: LVGL has one. A platform with more plays a note for each.
- **A finger that slides off a button and lifts elsewhere still presses it** in C++, as LVGL has it. On the web and on phones that takes it back. The review didn't name it, and it wasn't changed. Decide.
- **A note that sounds when its keys are deleted** isn't ended in C++, though 84 asks for it. It wasn't before this round either. 101 says that what is gone calls nobody. Decide which of the two gives way here.
- A carousel's page still goes by how fast a finger was: 105 says why. Decide whether that is right.
- The words of 114 are for what an app forgot to name. Whether each kind should have one of its own, such as Slider, is for who uses a screen reader to say.
- Nothing of this round was run on a chip. Its printf, its stack and what its touch driver says as the time of an input were not looked at there.

## For an eighth round

What was open after the seventh. The scales, the examples, right to left and the names are done (112 to 114).

- Stack was measured on a Mac, and on a chip only by an app. Nothing of the seventh round was run on a chip, played by a hand, or tried with a MIDI device.

## For a seventh round

Of these, the crown and the groups are done (97, 86). The others are in the list above.


- `marquee`, `reading` as a kind, more than one series in a chart: as before.
- A crown that only turns can switch a lit pad and can't change its amount, as it can't hold it down. The amount is a range to others, and an app can give it a dial of its own with `nudge`.
- Two pads that two fingers hold at once: LVGL has one finger. A platform with more says `on_hold` for each.
- A grid of 5 by 8 is 80 things to others. xlinx's documents have groups, and the kit has none.
- Nothing of the sixth round was measured on a chip, or tried by a hand.

## From xlinx taking the scales (2026-12-29), for a later round

Done in the eighth round: 112.

- xlinx writes a scaled value "as exactly as it takes to tell it from its neighbour" (20.7 Hz, but 8148 Hz). The kit rounds
  by its own rule. Take xlinx's rule for scaled ranges, so a kit device alone and one behind an engine write the same.
- xlinx lets a value lie between two steps (440 on a scale that has 432.5): it is shown as it is, `at` is the nearest step,
  and a turn goes from that step. Check that the kit does the same and has a case.
- A default between two steps: decide with xlinx (shown as it is and set as it is, or moved to a step and said so).

## From the web kit in WebKit and Firefox (2026-12-29), for the catalogue

Done in the eighth round: 113 and 114. The examples in `lvgl/test/specimens.hpp` are whole on a round screen by now; web has its own.

- **From right to left** was never decided. Web found that a stage mirrored by the page breaks sliders, addresses, times and
  charts, and now always runs from left to right, with only words following their script. Decide for all platforms: is that
  the rule, or does a stage mirror its rows and lists (and never a dial, a slider's direction, a number, an address)?
- Ten specimens lose words at the corners of a round screen in every engine: `air_quality`, `axes`, `battery`, `distance`,
  `hygrometer`, `ipv4_field`, `light_level`, `position`, `power_meter`, `thermometer`. Too much on a `centered` page.
- Controls that the specimens give no label have no name for a screen reader: `slider`, `number`, `stepper`, `progress`,
  `progress_ring`, `step_progress`, `calendar`, `transport`, `weekdays`. Either the catalogue's specimens name them, or each
  kind has a word of its own to fall back on (as `rating` got).

## From web's seventh round, for the catalogue

Done in the ninth round, but for `Radio` and the small buttons.

- `note_field.json`: `holds` was made with the options in `with` (c4, flats, 48 to 72), but stands at the top level.
- `steps_on_a_scale` step 19 and `notes_in_a_roll` step 18: the options have a callback the recorder didn't listen to.
- `note_field`: its parts say the octave ends at 7; that is true only from G# to B.
- The option name `default_value` clashes with React's `defaultValue` (web calls it `resetTo`). A name for all: `reset_to`?
- `Radio` can't look like a stack of buttons; small buttons at a small scale are under a finger's size.

## For a ninth round: `together`, not `group` (2026-12-29)

Done in the ninth round: 117 to 121.

Decision 86 called the word that says "these affordances belong to one component" `group`. In xlinx a `group` is a section of
a page that a device looks at, and an affordance whose group isn't the one a device looks at is off that device. Measured by
xlinx on the synthesizer's real page and panel: 92 of 108 printed controls found as today; 52, and none of the 40 pads, with
`group` meaning a component, declared or not. So the kit's word is **`together`**: an opaque id, the same on every affordance
of one component (a cell's switch and its amount, an envelope's stages, a strip's parts), without a label, never across two
sections. `group` is left to mean a section. xlinx's engine ignores `together` today and will take the same word if it builds
cells. Change it in the original, the catalogue (`more`, the pages) and on every platform.

Also for that round, from the web kit's work on the eighth: a word for "Confirm" (the second step for whoever has only a
click: decide the two-step for all platforms); `fader_cap` for each ground in `derived` (in `paper` the neutral cap's edge
has 1.0 to 1.4 to 1); `a_key_has_to_be_said` expects `focused` on a secret keypad, which tells others the digits: the case is
wrong; pages still say `list` where xlinx has `choice`; whether a note ends when its keys are removed (84 against 101); a
`default` on a toggle and a choice, and `passing`, as xlinx has them now.

## From the synthesizer's panel on the eighth round's web kit, for a ninth round

Done in the ninth round: 122, 124 and 127.

- No callback says where a finger left a fader's hollow cap when it let go before reaching the value (pickup).
- A cell that is only held (`momentary`) can't be told that its hold was used for something else, isn't told as held to
  others or to a screen reader, and the ring of a held pad has the colour of its light.
- `cell` has one size (not a width and a height); `chip` has no width; `step_sequencer` has no gap.
- A cell's amount has no marks and no default for others, and its id's ending is fixed (`-amount`).
- There is no grid of pads for notes.

## A2UI rendering (2026-12-29)

What a renderer of A2UI does with the kit's components: `catalogue/a2ui/README.md` is the contract, with cases, and the web is the first. No catalogue file from before is another, and `v` stays 11. The specification was read first, in the published schemas of A2UI 1.0 and its document of 15 December 2026; where each thing stands is in the contract. The owner can still say otherwise.

154. **A surface is there once it is made, and is what the agent said last.** Messages are taken in their order, the data of a message before its components, and nothing waits for anything. All that is shown is worked out anew from the components and the data each time, so there is no other state to get wrong.
155. **Each surface has a stage of its own.** So it can cover nothing but itself, its ids are never mixed up with the app's or with another surface's, and its document is its own. An app puts that stage where it wants.
156. **Both catalogs, ours first.** An agent that knows only A2UI's basic one gets the kit's components for them, by one table and a few rules. What we have nothing for is said in words, and never left out in silence. A button that does nothing isn't drawn: so a sound is words, too, and not `now_playing`.
157. **A surface that was deleted and made again is another one**, also with the same id: another stage, another key, so that what was meant for the one before is `stale_context`.
158. **What is named and isn't there leaves no gap and is no fault**, as it may still come. A component that would be in itself isn't taken, in the order in which they come. One that is in two places is shown in the first. A `Page` is only ever the root.
159. **A page is put around what doesn't fill the screen.** What lies over the rest is open while the agent has it there, comes after the page wherever it was put, and once a person closed it stays closed until the agent says it anew.
160. **What a person changes is in the data at once, where the agent bound it, and else with the component** until the agent says that one anew. So every control can be used, also if the agent forgot to bind it. Which callback changes what is a table, as every platform would else write its own.
161. **What isn't in the data isn't known**, where a component can say that (57, 133, 151), and else has its default. A value of the wrong type is the same, and the agent hears of it. Null in a list of numbers is a hole (140).
162. **What comes out of the data is data:** nothing in it is a path or a call. What is wrong in a list leaves that one out and keeps the others.
163. **A thing of a list is known by its own id, or else by a number that stays with it**, by the rule for all data that is said anew (61), and never by its place. A press that comes late takes no other.
164. **An action is what a person did**, told after the change that caused it, with what the component says and what the agent asked for. The end of a countdown is nobody's, and an agent has its own clock. Who presses what the agent has changed since does nothing.
165. **The data goes along with an action and with nothing else.** The specification says with every message. An agent could then send something wrong at any moment and get what was typed so far with the error.
166. **A component with anything wrong in it isn't taken at all**, and all others are. A switch without its `disabled` because that was misspelt would be worse than none. The agent hears of each fault with its path, in the specification's form. What can't be worked out is told once, for as long as it is so.
167. **A check that fails is said where the kit says it:** `validate` of a text, `why_disabled` of a button, and else in words below. What an agent calls something for who doesn't see it is its name.
168. **A secret goes out only by an action that names its very place,** and is nowhere else: not in the data that goes along, not in an object around it, not in what is made of it, not on another component. A place that was secret stays so. Where a value goes by what a person typed, the agent doesn't hear that it was wrong: by asking cleverly it could read that.
169. **Text is only text.** No HTML, no link, and only what the agent wrote itself is a template. An address is opened by the app, for a person, and only http and https. A picture from elsewhere is loaded only if the app allows its address: that request alone would tell somebody what was typed.
170. **The functions of the basic catalog, and no others.** Nobody else calls them, and none of an agent is called. A pattern goes through a text once and never back, on every platform by the same small program: then none can take long, and all mean the same.
171. **Everything has an end:** surfaces, components, how deep, how long, how much data, how many faults are told. What is beyond isn't shown or taken, what was there stays, and the agent is told. A small device may have lower ones.
172. **What an agent opens takes the focus from nobody outside of its surface, and the first press after it only shows where the dial is,** as that press was meant for what was there before. It goes by who caused the change and never by how long ago that was. For that a stage can be told that nobody asked for what opens now.

### What the other platforms take over

For Swift, Kotlin and LVGL. `catalogue/a2ui/README.md` is all that it takes, and nobody has to read the web's code. In this order, as each step leaves something that works:

**What breaks:** nothing. Until a platform has it, it says so in its `missing.json`.

1. **One table of properties** from `components.json` and `a2ui/renderer.json`, held to `arxenal.catalog.json`.
2. **The data**, then **the pattern, the functions and the expressions.** `patterns.json` needs nothing else. Don't take the platform's own patterns.
3. **Messages, components and faults**: `wrong.json`, and `shows` of `surfaces.json`.
4. **Values, lists, and what a person changes**: `values.json`, `lists.json`, `families.json`.
5. **Drawing**: Swift has what makes a component of an entry in `Core/Factory.swift`, and Kotlin in `FromData.kt`. LVGL has only the other way round, in its tests. Then `offers`.
6. **The stage that is told that nobody asked** (172), then actions, `basic.json`, `limits.json` and `safety.json`.
7. **Every page of `pages/` as a surface**, and what only a screen shows.

- **LVGL** has the most to do: options are fields of a struct there, so a component has to be made from names for the first time. It has no language but English and no dates of a system, and little room: say lower limits, and count the depth before going in.
- **Swift and Kotlin**: numbers as texts have to be the shortest that read the same (`21.5`, not `21.50`), and a whole one has no `.0`. Both keep text in other units than letters: count code points.
- **All three**: a stage for each surface. On a device that is all of the screen, and then one of them is there at a time: the app says which.

## Decided in the twelfth round, 2026-12-29

Only the prefix. No component, option, id or word is another. The whole list is in `docs/name.md`.

173. **The prefix of what is the kit's own is `arx`**, `Arx` or `ARX` as each language writes it, on all platforms and in the catalogue's files: `arx::Slider`, `ArxSlider`, `.arx-slider`, `about: "arx::colour"`. It was `kit`. Whoever makes something new gives it that, and what a project needs to get the kit still says `arxenal`. The old prefix isn't understood any more, not even as a second way.

## Shown as (2026-12-29)

For xlinx, whose apps can ask for a control to look like one of our components. The table is made from the catalogue, `v` stays 12, and nothing that was there is another. Done in `lvgl/test/shown.hpp` and `catalogue/`. The owner can still say otherwise.

174. **A component stands for one control, or for none, and its own document says which kind.** What it offers to others decides: a `slider` offers a range, `tabs` a choice. Two more things have to be so. It can be drawn from what a control of that kind says, and it takes every control of that kind but for what its `note` says. So a `line_chart` isn't a list, though it offers
     one, as no item says a number; and a `port_field` isn't a range, as it goes to 65535 whatever the control says. A component that offers nothing can stand for a `reading`, if a name and a value are all that it takes: `stat`, `sparkline`, `qr_code` and `code_block`. No component is for an `event` yet.
175. **Looks are what changes nothing but how it looks**, for who presses, for who reads and for others. When in doubt it isn't looks. So these are none: how large something is, as an app doesn't know the screen; what a hand does there (`endless`, `sprung`, `takes_hold`, `picks`, `loops`); the control's own value, ends, step, name, unit, icon and items; and whether the name or the value is
     drawn at all (`shows_label`), as without it nobody knows what it is. Of an item its icon, its tone, its colour and which card it is are looks, as its label is there besides.
176. **What stands for no control says why, in a word**, so that nothing is left undecided: `container`, `over`, `several`, `input_only`, `confirms`, `typed`, `measured`, `needs_more`, `message`, `nameless` or `decoration`. Three of them are decisions. **Several is several**, also where one of them serves the other: a `select` is an action and a list, so a choice can't look like one until a `select` is a choice to
     others. A `card_hand` is a list all the same, as its second action comes only with `picks`, which nobody can ask for. **What confirms isn't a look**: an app would rely on it, and the next device does the same at one press. **`keys` are for notes, and notes are events** (84). The range that they offer is which octave shows, and no control means that.
177. **What a component doesn't draw, the device writes beside it**: the label of `tabs`, `rating`, `pager`, `bottom_bar`, `breadcrumb`, `icon_button` and `playing_card`, and the label and the value of a `sparkline`.
178. **A list that is shown as something needs all of its items, but for `list`**, which asks for those around the focus. The dial comes to no card that isn't there, and nothing would say that some are missing. So with one item more than the device takes it shows the plain list. How many it takes the device says, and `most` is what is any good in the component: 20 cards, 8 things in a circle or on the
     way to a page, 24 colours, 101 lines.
179. **Every option says since when it is there, and the check fails without it.** A device names the components that it draws and the version of its catalogue once, and gets no option that came later. The versions are those of git's history. That begins with the fourth, so 4 also stands for what was there before. No option has changed its type or its words since. One that gets a new word later needs a way to say so first.
180. **A card that lies face down is told without its name**, whether it is an item of a hand or a control by itself, and also if the app said both. Whoever passes it on takes the name away.

## Shown as, for several controls that are one thing (2026-12-29)

The other half of the table, for the 38 components that were `several`: ten can be asked for with `together` and `part`, and 28 say more exactly why not. Done in `wholes()` in `lvgl/test/shown.hpp` and in `catalogue/`. `v` stays 12. The owner can still say otherwise.

181. **A component of several controls has parts, and each part is one of the controls that it is to others.** Its name is the component's own word: what its id ends with, or the option (`on` of a `cell`). Its kind is what the component offers there. The check makes each component twice, with all of its parts and with only those that have to be there, and what it offers has to be exactly those. So nobody can write a part that isn't one, or
     call one optional without which something else is left.
182. **A part is there once.** A part that repeats is in no table yet: rows and columns need more than a name, and a page has no room for so many controls. No component of the ten has one that is only optional. What comes closest are the stages of an envelope, of which an app can make its own. The five that the kit has words for are parts, and others aren't.
183. **`several` isn't a reason any more.** In its place: `either`, one control of one of two kinds, which is `row`; `repeats`, as many controls as an app has rows, steps, notes or colours, which are eight; and `one_after_another`, where one control is a list, which are seven. A device has a list by itself, once somebody opened it, so a component with one beside something else would have a hole there. The other twelve had a reason that was
     there already. **Where the whole is a control that takes a text, and its parts are others besides, it is `typed`**: a date, an address, a note and a scale are each one value, and how many days there are goes by the month. A `stepper` and a `waveform` are `needs_more`, as no control says what a unit is worth or what a sound looks like, and so is `now_playing`, as none says what is playing. An `xyz_surface` is `input_only`.
184. **All or plain.** A component is never drawn with a hole. A part that is missing, of another kind, unknown or there twice, or a control that says no part, and the device has the plain controls. So it is for one control alone, which isn't several, and for controls in two sections, as a device looks at one at a time.
185. **A part that nobody can change now is dim, and no reason for the plain controls.** Otherwise the picture would jump each time a permission changes.
186. **An app writes `pad` for two ranges, and `xy_field` isn't in the table.** `pad` has one step and one unit for both ways and stays that (126). Where the two have their own, an `xy_field` with `can_choose` off draws them. Two words for one thing would only make apps choose what is the device's to choose. So `tone` of an `xy_field` can't be asked for.
187. **A number that a component writes is the app's to say.** A device has places and words, and no values, so each part that writes one needs the app's words for it. The README lists which those are. That is for the next round, as is one part that is dim.
188. **The table has a map of its own for them, `together`**, and not a second form of entry in `components`: whoever reads that finds a `kind` in each. No part says since when it is there, as all came before anybody could ask for them. One that comes later has to say it, and a device with an older catalogue then has the plain controls.

## Decided in the thirteenth round, 2026-12-29

An app's own words for each part, parts that can't be changed one by one, a stage without a dial, a finger that is ahead of the app, and what was left open in the contract for A2UI. The web had the first half of it before the catalogue: `docs/round-13-proposal.md`. No new component. Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

189. **Every number that a component writes can be the app's own words**, and each part has its own: `says` where it has a record, `<part>_says` where it hasn't. The unit is in them. Others get them, and so does who hears it.
190. **A text is for one value, and what has none is written as nothing.** Then others get `""`, and who hears it "not known". Equal is within a millionth of the value that is held, before anything is rounded. A device may show the last words with a sign that they are behind: that is a text that it hands in for the value that it draws, and the kit needs nothing for it.
191. **No words, words but none for this value, and an empty list are three things**, in code, in data, through A2UI and in the document. Only for the first the kit writes its number.
192. **A stage of an envelope can be a place in place of a time**, from 0 to 1 with steps of its own, and its level can have steps of its own, too. Nobody hears of milliseconds then. Beyond the proposal: without `level_steps` a dial would pass by the app's steps, or do nothing on every other turn.
193. **A pan has the ends, the step and the middle that the app says.** The middle needn't be half way. The number is as exact as the step.
194. **The level of a strip can be a place**, and then nothing on it is about dB: no mark, no unit, nothing that it is put back to.
195. **A tempo with the app's words has no unit and says nothing about time.** Else a duration would be worked out from a place.
196. **`only_says` is the same rule for a control alone**: `slider`, `fader`, `dial` and `number`. It is off, as a dial that names three of its values wants the numbers of the others.
197. **A lit pad's amount can have words, and a time, channels and a colour can't.** Theirs are values that mean the same everywhere, and the component draws from them. A control that can't give them the value itself isn't drawn as one (207).
198. **One part can be disabled, with its own reason**: `disabled_parts`, for the ten that are several controls together, and for an `xy_field`, which draws a pad. It is dim, the dial passes by, others get `no_effect`, and the app can still change it. The reason isn't drawn, as nowhere in the kit.
199. **What is one gesture for two values does the one that can be changed.** A press begins with the first that can. A whole colour that would change a dim part is refused as a whole, since half of a colour is another colour.
200. **The nearest reason that says something counts:** a part's own, then its component's, then that of what it is in. One that is disabled without a reason said nothing before, though the card around it had one.
201. **A stage can say that there is no dial.** Then a touch leaves no mark, and nothing that a component draws because it is held. The focus is there all the same, for keys and for a screen reader, and the first key shows it. It is `dial: "none"`, as the kinds of dials have names already, and null is what it was.
202. **Without a dial nothing waits for one.** A first tap that would only show where the dial is opens, `back` closes in one go, and a sideways move on what was touched before may be somebody who scrolls.
203. **A part that a finger has goes by the finger, until that is up.** What the app says of it waits, the last of it counts then, and other parts don't wait. For everything that can be dragged. A dial isn't ahead, as it says one step more.
204. **What the app said before it was told something newer is out of date.** So who answers each step of a drag, late, is never shown again at the end. An app that says no after the last one is. By what was said and told, and never by how long ago.
205. **A card that lies face down is a card without its code, too**, as 180 has it taken away. An empty pile is no card, and a code that nothing has isn't either.
206. **Several notes that are made longer at once get longer each by itself**, up to the end of the roll. The one with the least room doesn't hold the others back, as the end that a hand has is that of one note.
207. **Which ranges a part takes is in `shown_as.json`:** the ends that it has itself, its step, its unit, "the same as" another part, whether it takes words, and since when. Nothing of it may be in a device's code. With words of the app's any ends will do.
208. **What an agent bound is found by the place in what it wrote, and what a person added has no such place.** By the place among those that are shown it went to another one's data as soon as one before it was left out. Both the web and the original had that.
209. **How much is done for patterns has an end**, for one and for all of a message: a step laid or come to is one, and for a class as many as it has parts. What a person typed is counted apart. Cases stay far from the limit, so that platforms may count a little differently (until 263: since then all count alike).
210. **A stage can be a part of a page.** Then it has the sizes of the screen that the page is on, and only its width and height are its own. By its own height it would be a tiny screen.
211. **A drag with a mouse leaves no mark of the dial**, though what was dragged is held. A click leaves one.
212. **The mark of the focus is never cut off.** Where there is no room for it around a component it goes in, on all sides alike.
213. **What can be taken hold of lies inside of its component**, with its frame while it is held. The hue's handle was beyond it.
214. **A component is as wide as what is in it, unless it fills its column by its nature**, and the page places it. A time picker is as wide as its wheels.
215. **A number is written as it is told.** A reading that is rounded to its step for others is, too, on the screen and in what is said of its past.
216. **The contract for A2UI has all that it takes to write a renderer.** What each message has is data now; so are the icons without a picture. What was unclear is said and has a case each: letters after a backslash, letters of a date, paths, numbers in lists (one that isn't a number and the list is refused whole), what an argument in a template may be, faults beyond the limit, which are never told, and what ends the time in which a press only shows where the dial is.

### What the other platforms take over for round thirteen

`catalogue/next/CHANGES.md` has the order and the cases, and "What the web has to change". In short:

- **All three:** words for each part and none for a value; places; `disabled_parts`; `dial: "none"` and `part_of_page`; the rule for a finger; a card without a code; several notes; the reason from around; the frame at an edge; the new cases for A2UI and the three limits on patterns.
- **Web** has the first two, no dial, and the card. It has other names or words in a few places.
- **Swift and Kotlin** have no words for parts at all, so a phone can't draw an envelope or a strip for a device yet. The slider of the system reads out its own percentage. Swift: a stage below 128 is tiny, which `part_of_page` is for, and look whether anything in the kit has a `LongPressGesture` on what stands in a page that scrolls. Kotlin: look whether a finger ends when its control is taken away.
- What each does today when an app answers late wasn't looked at, on any of them.

Then `catalogue/next/` goes in place of `catalogue/`.

## Values that have a type, 2026-12-30

The third part of the table for xlinx, for the 24 components that were only `typed`. xlinx has a design for such values and hasn't built it. Done in `typed()` in `lvgl/test/shown.hpp` and in `catalogue/`. `v` stays 13, no component, option or default is another, and `components` and `together` of `shown_as.json` are the same to the letter. What the two sides disagree about is in `docs/typed-values-for-xlinx.md`. The owner can still say otherwise.

217. **A value that has a type is shown because of that type, and not because an app asked for a look.** So these have a map of their own, `typed`, and stay in `without_kind` besides: no action, range or list can look like them. Asking for a component is still possible, and then only chooses among those of the type.
218. **The types are xlinx's, by its names, and what it has none for says which it would need.** Fifteen have one of eleven types, nine have none. Nothing goes in under a type that is nearly right: a prefix is no text, and a code isn't either, as a device would then take what won't do.
219. **Of all 24 one option is looks: `digits` of a `clock`.** The rule is that of 175. The layout of a well's picker goes with other parts. The order of a date and a first weekday are the person's. The week beside a date, the name of a port and AM and PM are read out. A separator changes what is given back.
220. **A component that doesn't know a word of the field isn't drawn for it.** It would let somebody enter what the app then refuses. A `calendar` has no first and no last day, so it is only for a date without them.
221. **One that always has a value isn't drawn for none**, and neither for one that nobody knows. A well would show black, and that isn't so.
222. **One that only shows never goes in place of one that can change it.** A `clock` that was asked for is drawn where nobody can enter a time.
223. **There is one way to write a value on the wire, and it is the one that the kit gives back.** `form` is a sieve for who has no kit: what doesn't fit is none, and what fits may be none. Whether it is one the component says, and the app looks in any case. Nobody mends a value on the way, as `from` has to be the same text again.
224. **A secret is never read back.** Others hear that there is one, and not how long it is. It is never sent to a device that didn't type it, and not back to the one that did either. There is no type for it, so today nothing takes one over the wire. And as nobody can know what a type without a name in the table holds, its value isn't passed on, but only the app's words.
225. **What a person types stays when the value changes elsewhere**, and beside it stands what is so: `now`. Which of the two counts is decided by what was seen: it is sent with the value that it was begun from, and if that isn't so any more the app refuses it. How long somebody typed doesn't matter.
226. **After that refusal the same press counts, for the value that the device then said was there.** Not before: a value that comes in just as somebody presses hasn't been seen, so the device never takes a new `from` by itself. If both wanted the same it is so already, and that is a success.
227. **A turn that counts at each step names its view and not the value before**, as its own first step changes that.
228. **What is half typed is the device's own.** Nobody hears of it, and who leaves it like that has changed nothing. A field of numbers has no half: each digit makes another whole value, such as .1 on the way to .16. So who draws it sends when the person says so, and not at each `on_change`.
229. **Without a keyboard there is a plain row.** Where the value is made of numbers a press opens them as rows. Where it isn't it can be read, and the row says where to enter it. The kit can turn letters on a wheel, and a device that wants that says that it takes the type.
230. **In a form a field changes the form, and nothing else.** It goes by what the form shows, not by what is so, and is refused only if somebody changed this field of the form. It doesn't name the form as a whole, or a switch beside it would throw away an address that somebody is typing. Only what sends the form does.

What xlinx settled about these, and what the kit had otherwise, is 264 to 270 in the fifteenth round. Where those say something else they count: the form of a length of time, its limits, 200 letters, and what may be empty.

## Decided in the fourteenth round, 2026-12-30

A small round that closes: what the web, Swift and Kotlin found open in the thirteenth, and what an app needs that draws a component in a scene of its own on a device. No new component. Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it, and which choice of each stays. The owner can still say otherwise.

231. **A part has the name that its id ends with, with hyphens:** `loop-from`. All three ports had that, and the original looked for `loop_from`, which only its own words are called.
232. **"Tap" beside a tempo that can't be changed is passed by.** It is another way to set the same, so it has no name and no reason of its own. A place where a press does nothing is none (198).
233. **The amount of a pad goes by the hand from the first step that turns it.** Who only holds it has turned nothing, and a hold can be for something else, such as a fader. The web and Kotlin had it so, as 203 says that who has moved nothing has nothing.
234. **`on` of a pad is what a press is for.** One that is momentary has nothing else, so with that dim it can't be pressed or held, and others are refused. Kotlin's choice: a hold that nothing comes of would be told to the app all the same.
235. **What is taken away under a finger loses the finger, and tells nobody anything** but the end of a note, a touch or a hold (118). No value goes back, no spring, and the finger is for nobody until it comes down anew. All three ports had a fault here, so it is a case, in steps that each of them can do. What waited is done to nobody; where the app has the state in its own hands that has what it said last, as in Kotlin, and nobody can tell the two apart.
236. **A finger that the system takes is as one whose control was covered** (102): the value stays what it was then, what waited counts, a spring goes back, and what is decided at the end isn't done.
237. **A part that goes dim under a finger isn't the finger's any more.** What the app has said of it is so at once, as the web had it. The finger doesn't go on to what is beside it: nobody chose that. One that is for two values goes on with the other one, and holds it.
238. **A mouse has a case now** (211). A platform without one leaves it out.
239. **What letters go into is every field but a gradient,** which only takes what is pasted. On a stage without a dial it shows that it has the focus (201). The original had said that and done nothing about it.
240. **An app that says a value all the time says what it was told, right away.** No component can tell whether a value that comes again was said anew or is still the one from before, so there is nothing here that it could do. The web found that.
241. **A text for a value beyond an end is that of the end,** as the value itself is. An app says both as one pair, and would lose one half of it else. The original, the web and Kotlin have it so.
242. **Without the app's words a tempo is 1 at least.** At 0 nothing ever comes, and the time beside a position would have no end. With them the number is a place and may begin anywhere. Kotlin's choice.
243. **With two colours a mark on an edge lies inside of it on a dark line, and a thin line that is dim has gaps along it.** White on white is nothing, and rows over a line of two pixels hide all of it or none, by where it lies. The first is Kotlin's, the second what the web and Kotlin do.
244. **What is dim may be seen through as it is,** so a bar can show faintly behind a handle. That is how all four do it; Swift had taken the original for another one. Only what is made of many pieces over each other is drawn whole first, as its seams would show.
245. **On a square with one way dim a finger has the other way.** The original went to the hue, which the finger was nowhere near. Kotlin's choice.
246. **The middle of a ring of hues begins 40 further in than the arcs, and those are 12 wide at any size.** The file had said 52 that all get smaller. The original wins, as a line that gets as thin as the ring is small can't be taken hold of.
247. **A list whose rows a finger moves waits as a whole** (203), also for a row that is new. All four do. It has a case.
248. **Each size is rounded by itself, before anything is worked out from it.** A column on 390 is 354. Lines and handles lie on whole pixels then, and two platforms that round in the end don't differ by one.
249. **The screen that a page is on is the window, where there are windows.** All three ports took that, and a page can't know more.
250. **What is seen of a roll is a part of its own under a finger.** The view waits, and what the app says of the notes doesn't. An app that lets the view follow what plays would pull it from under the finger else.
251. **What a person does has all that may be done for patterns, and the drawing after it has all of it again.** Swift's choice. With one sum, as the web and Kotlin have, a page can show something else after a press than after a message, though nothing on it is another. The original gave a press what the drawing before had left, so what it found went by what had been drawn long ago. What a field asks has as much each time, as in the web and Kotlin, or it would go by how much other fields had asked.
252. **A class counts as many as it has parts.** The web and Kotlin have it so, and it is what 209 says. A quarter of that was the original's own measure, and Swift had taken it over.
253. **An option that a person changed is there in any case,** so it hides nothing by itself, whatever the option before it went by. Swift asked. No component has one that has to be there and that a person can change, so there is no case.
254. **`lets_through`: a finger beside what is drawn is for what is behind.** For a `dial`, a `radial` and a `card_hand`, which have room in them that isn't theirs. All others fill their box. It is yes or no, so data can say it, and each says itself where it is: a function, as an app had to write, could not be sent. The ring of a dial ends at its edge. The original took a finger up to 1.12 of its half there, as it does without `lets_through`: that is good where nothing else could be meant, and here something else is. The three ports end at the edge.
255. **Which round a kit is of, and how many items a list may have, an app reads from the kit.** Copied by hand they are wrong after the next round. In C++ `v` of all files is written from the constant, so the two can't differ.
256. **`marked_part`: who has the dial says which part has its mark, and whether it is held.** It is only drawn. The stage's focus isn't touched, so nothing is told, held or changed, and a stage without a dial draws it, too. It goes by the part's name, as one place of the dial can be for two parts. It is an option of the component, and no function of the stage, so that data can say it and that it goes when the component goes. An agent can't say it: a person goes by that mark when they press.
257. **What has no room as a whole in the middle of a ring of colours isn't written there:** first smaller letters, then two lines, then nothing. Three dots after five letters say nothing, and who hears it has the whole name in any case. While the dial holds a part its number goes before its name. And `empty_middle` leaves the middle to the colour alone. That is looks (175), as an app or a device that writes the name beside it loses nothing by it.
258. **The table says of each part whether the component writes its value itself:** `writes`, for all ten, yes or no. Yes only where it is so in every layout and skin and at every size but on a tiny screen, at the latest when the part has the mark. So the pan of a strip has no, as its knob writes it only while there is room, and a ring of colours has no. A test gives each part other words and looks whether something else is on the screen.
259. **An app's unit is written as it is given.** Two parts had a unit of the kit's own whatever the control said: the tempo, bpm, and the level of a strip, dB. They have `tempo_unit` and `level_unit` now, an empty one is none, and only without one the kit writes its own word. It is only what is written: a tempo is quarters in a minute all the same. The table has `takes_unit` for the parts where a unit can be given. Where it isn't there, and no `unit` either, as for a time of an envelope and a pan, the unit is in the app's words.

**Mended after the ports had it:** three of the new cases pressed a button that nobody listened to, so `told` hadn't its `on_press`, and each port had to make room for that. The button was made with a callback that does nothing, by a line that all cases share, and until then none had pressed it. Such a callback stops the program now when it is called, and `tools/stage.py --check` looks for the same in the file. 251 has a second case, in which no two patterns are the same.

### What the other platforms take over for round fourteen

`catalogue/next/CHANGES.md` has the order and the cases, and a table of what each has to change. In short:

- **All three:** three steps for a finger and the 16 cases; the view of a roll; `lets_through`, `marked_part`, the version and `most`; `empty_middle` and names in a ring; `tempo_unit` and `level_unit`.
- **Web:** the lowest tempo, a sum of its own for what a person does, sizes that are rounded first, and an option that a person changed. Look at what a pointer does whose component is gone.
- **Swift:** the amount of a pad from the first step on, words beyond an end, the lowest tempo, all parts of a class, and as much for each question of a field.
- **Kotlin:** a sum of its own for what a person does, and the middle of the ring of hues.

Then `catalogue/next/` goes in place of `catalogue/`.

## Decided in the fifteenth round, 2026-12-30

A small round: two faults that messages which nobody would write found, what xlinx settled about values that have a type, and three things that its devices asked for. No new component. Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

260. **Of two records for the same thing the first counts,** for what is shown and for what is changed, as it is for a component that is named in two places (158). A grid and a sequencer showed the last, while a renderer looks from the front for the one that a person changed. So a press went into a record that nobody saw. The second record is nothing. The agent isn't told: two in a list out of the data are no fault in a message.
261. **A change to something that the component made up is kept with all that it made up.** Without any faders a surface has four, and without any stages an envelope has an attack, a decay, a sustain and a release. A renderer that looks for the record of the one that moved finds none, and the change is gone the next time that the surface is made. With that one record alone the three others would be gone. `without` in `writes` of `renderer.json` has those records, and a test holds them to what the components have. An empty list is as one that is left out.
262. **What is set is what would be made.** After any change of its options, and after whatever a person did, a component is what one is that is made from the same options. A program goes through all components, takes away each option, puts it back, empties each list and does every operation. It found nine faults in the original, most of them where a list comes after what goes by it: a grid that gets its rows later had lost its cells, and an envelope whose stages were taken away had none, where one that is made without has four. The messages found one more: a component that shows a person's change by itself wasn't told of anything else in the same records, such as a name that goes by the value. A field that is told a value that it can't show at all keeps what it had, as before.
263. **How much a pattern takes is counted alike everywhere, to the last one.** Before, a platform could count about a tenth more or less, and the web counted 250,000 where the original had 400,000. So a surface near the limit had an error on one device and none on the next, and an agent can't mend what it is told by one of two. Being exact costs nothing: who remembers whether a letter is in a class adds what looking would have taken. What counts is in "Patterns" of `a2ui/README.md`, `patterns.json` has the number for each text, and `a_pattern_that_takes_all_there_is` is found with a million and not with one more. A class counts the parts that are written in it, and no longer what a program makes of them.
264. **A value that has a type is a text, always**, also a port and a length of time: on the wire, in the state, in `set`, in `from` and in `fill`. There is one form for each type. That of a length of time is `1:30:00`, and no longer the number of its seconds: hours without zeros before them and as many as it takes, then minutes and seconds with two digits. The kit's own options and callbacks stay numbers for these two. Who sends them writes them.
265. **A limit has the form of the value.** So the least and the most of a length of time are `0:01:00` and `8:00:00`. `limits.step` is a number of the smallest unit of the type: with 60 a length of time is one of whole minutes, and only then may its seconds be left out. A component that has no such step isn't drawn for the field, and neither is one whose value or end doesn't fit the step, as the seconds would be gone without a word.
266. **`limits.empty: true` says that a value may be empty.** Without it nobody offers that: a field of the kit is `required` then, and an engine refuses an empty text. A component that always has a value isn't drawn for a field that may be empty, as nobody could empty it there. One that only shows a value goes by no limits.
267. **A text has 200 code points at most**, not bytes and not UTF-16 units. The kit's fields could hold 255, and whoever draws one for xlinx gives it 200. The table has 200, and the engine counts by it.
268. **An address is `any`, of a `host`, or `private`.** Nothing said is `any`. The two sides had named different ones.
269. **A field names its own `from`, and only what sends a whole form names the form.** What 226 and 230 say stays: it is what a person saw when they began. If the value is by then what they wanted it is done. And of a type that isn't known the app's words go on, never the value (224).
270. **The seconds of a time are never dropped without a word.** A device opens rows, or draws a picker, for a time with seconds only if there is a part for them. An engine whose table has no part `second`, and a device whose catalogue is older than 15, show the time as it is and have no way to change it there. A time without seconds stays one without: the picker gives none back, as `06:45` and `06:45:00` are two texts.
271. **An app can say what each part is called:** `part_names`, for the ten that are several controls and for an `xy_field`, by the words that `disabled_parts` and `marked_part` have. It is what is written and what others hear. Ids don't go by it. It goes before the `label` of a stage or of a target, as who draws an app's controls on a device has the names of the parts, and not the stages. As data, also for an agent.
272. **A name that is left out isn't written, and is heard.** So a device that writes the name beside the component leaves it out there, and nobody reads it twice. Who hears it gets the kit's word, as something has to be there. **A letter isn't a name:** it says which switch or which track that is, so it stays when the name is left out. It is the first letter of the app's name, or one that the app says where two would be the same: "Stumm" and "Solo".
273. **The table says who writes a name:** `names` of each part, beside `writes` (258), and by the same measure. Only an envelope does. `named` of the component is since when names can be given.
274. **A person is done** when they press Enter, use the kit's own key for it, or go elsewhere: the focus is neither on the field nor on anything in it any more. Then `on_done` is told, for the twelve that edit a value of a type and had only `on_change`. For a colour well it is its picker that closes, however that is. Never by time. When a part lets go nothing is said, as the next part may follow, and an address on its way is that of another device. A tap on a day says nothing either.
275. **`on_done` has what `on_change` has, without `valid`**, as it is never told of a value that won't do. By going elsewhere it is told only if the value is another than when the focus came, or than what the app has said since. Enter tells it in any case, as somebody means it: after a refusal the same value counts (226). Who gives all of it at once has said it, too. **`on_change` is as it was**, and comes first.
276. **What is taken away under somebody isn't done with.** Disabled, hidden, covered or gone: nobody is told (235). With a value that won't do neither, and Enter leaves the field as it is. Enter means that only while something is held there. Else it is a press, as before.
277. **A field for any text isn't done with by going elsewhere.** `text_field`, `secret_field` and `search_field` had `on_done` before, and it begins a search or signs somebody in. A host has both.
278. **`second` of a `time_picker` is a number, or nothing.** With one there is a third wheel, a third range and `on_time` with all three. Without there is none of these. It is one option and not two, so nobody can give a time with seconds to a picker that hides them. `on_change` still has two arguments, so that no app has to change, and is told only of hours and minutes.

### What the other platforms take over for round fifteen

`catalogue/next/CHANGES.md` has the order and the cases. In short:

- **All three:** the first of two records; `without`; how much a pattern takes, to the last one; `on_done` of twelve fields; `second` and `on_time`; `part_names`. Then the program that sets and makes each component.
- **Web:** a letter that is remembered counts as one that is looked up, and a pattern that is asked again takes as much again. A class has as many parts as are written, which was one more. The length of the pattern and of the text doesn't count, and what is laid counts by its steps.
- **Swift:** `\w` and the like count as one and not as the ranges in them, and `email` counts as well. One that goes beyond takes what there was for it, and not all that there is for the others.
- **Kotlin:** a letter that is no class counts as one, too, as looking at it is one.
- **Swift and Kotlin:** at the place where the pattern is found no letter counts, and all that is come to there does.
- **Who writes an engine or a device for xlinx** reads `typed` again: the form of a length of time, 200 letters, `step` and `empty`.

Then `catalogue/next/` goes in place of `catalogue/`.

## Decided in the sixteenth round, 2026-12-30

A small round: what an app that draws the kit on five kinds of device found in a day of use, and what an engine had written down for itself that belongs to the kit. No new component. Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

279. **An app may set a component from inside of the component's own callback.** It tells nobody a second time, and what is drawn after that, and what others are offered, is what was set. That is so for every component and every callback that reports a change. A program tries it: 72 components, by all that a hand, a dial, a keyboard and others can do.
280. **What the app was told of is `done` to who asked for it,** also if the app says no. Two components answered `no_effect` then, as they looked at the value afterwards. What came of it is in the value.
281. **To say no is to say what is so:** the old value, or another one, at once or later. A component doesn't go back by itself where it keeps its value, and without a word from the app the hand's value stays. The order, with 203 and 240: while the finger is down its value shows, and what the app says waits. Once it is up what the app said last counts, a no like anything else, unless the app was told of something newer since. So an app says no to each callback that it doesn't want. A dial, a press, a key and others have no such time: there it is so at once.
282. **What the app answers is its own, and it hears of none of it.** Nobody is done with it by going elsewhere, and a whole value that others gave has no `on_done` if the app has put another one there. Enter is told, as whoever presses it means what is there. Where one act has two callbacks, as a time with seconds has, the second one has what the hand chose as well.
283. **What comes back is the one that it was.** A colour of a gradient that somebody took away, and that the app puts back, has its old id. A note that comes back is selected if it was. So what others meant for it still counts.
284. **The name of a field is its label, and without one the kit's word for its kind** (114). What it holds comes after that. What it shows while there is nothing in it is never its name and never its value, and neither is the value a name. A platform that puts a text field of the system into its own gives that the same name: one with a prompt had a value and no name in an app.
285. **What is set is what would be made (262), with any other value too, and to every pixel.** The program sets each number, switch and choice to another one, also those that nobody had said. It found faults in 29 components, or in what the renderer of A2UI did with them. What had to be decided: a choice that isn't there chooses none, and in a wheel, a carousel and a chart it is the nearest end, or the last. None of four marks begins before the one that it comes after, and it doesn't matter which was said first. A label that is given later is drawn.
286. **The name gives way first, and a value is never cut** where all of it can't be reached. In a row a value that has no room beside the name goes below it, in as many lines as it needs, broken after one of its signs. The name may have two lines then. A host of 253 letters is the one that is cut in its field: the dial goes through all of it, and others hear it.
287. **What takes a finger is as large as the smallest control,** which is `control.small` in `metrics.json`: 48 on a screen of 466, 40 on a phone and 25 on one of 240. What is drawn smaller gets what is beside it as well, and of two the nearer one. Nothing is drawn otherwise. **Parts that touch each other are as large as they are drawn**, so a key of a piano, a step of a pattern and a part of an address stay smaller. To make those larger is a matter of design. A platform with a larger size of its own takes that where there is room.
288. **The table says how many options a component for a choice takes, and whether it can show that none is chosen:** `most`, as for a list, and `none` with `since`. 7 for a `segmented` control and a `bottom_bar`: a column of 182 pixels on a round screen of 240, the smallest that the pages are for with a finger, has room for 7 that are 25 wide. 256 for `radio`, `tabs` and `wheel`, as many as a document has. A `wheel` always has something in its middle, so it has no `none`, and a choice without one is shown plainly.
289. **Whether the names fit says the component, without being made:** `fits`, of the five for a choice, by the skin, the font and the sizes of the stage. It goes by the same lines of code as the drawing, so the two can't differ, and a test compares them. A device had a rule by the number of letters, found by looking at pictures. The engine knows `most` and `none`, and only the device knows the font, so it asks `fits`. Where they don't fit it shows the plain row, as it does for a component that it doesn't draw.

### What the other platforms take over for round sixteen

`catalogue/next/CHANGES.md` has the order and the cases. In short:

- **All three:** the nine cases of the stage; `fits` with `fits.json`; the name of a field, also of the system's own in it; rows whose value goes below the name; a finger beside a small part; `most` and `none`. Then the two programs.
- **Web:** the kit's drawings get sizes that an app's bare `svg` rule can't beat. That was found in an app, and is no matter of the catalogue.
- **Swift:** the system's field has an empty label (`FieldFaces.swift`): give it the name that the field has.
- **Kotlin:** 48 is the least on Android, so the switches of a channel and the days of the week have room to get.
- **Who writes an engine or a device for xlinx:** the numbers of options and which component always shows one as chosen come out of the table, and the rule by letters is `fits`.

Then `catalogue/next/` goes in place of `catalogue/`.

## Decided in the seventeenth round, 2026-12-30

What an engine that draws typed values with this kit asked for, and what the ports of the sixteenth round had left open. Two new components, `time_field` and `unseen_field`. Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

290. **`allow_empty` is the one word for whether there may be none**, on every field that takes a typed value, and what `limits.empty` becomes. `required` stays as the mark of a form that others hear, and counts first if somebody says both. A field for letters or for a code could always be empty, so there it can also be left unsaid: then it is as before.
291. **A place of its own says that there is none, at once,** after the last part and the same in all fields, by a dial and by a finger. Not a position before the first value: an address has four first values, and who turns past the end of one part doesn't mean to lose the rest. It is there while there is something, and its room stays, so that nothing moves.
292. **That press is all of a value in one go.** So it holds nothing, `on_change` and `on_done` are told, and the dial is on the first part. A platform's screen reader has it as a button, "Port, None".
293. **For a program none is the empty text, also where the value is a number otherwise:** in `value`, in `set`, in what a callback is told and in an agent's data. An operation that says no text at all has said nothing and is refused. The original took that for none, so a message with a part missing would have taken a value away.
294. **What nobody knows is null, and no none.** It shows as `--`, "Not known" across from the label, and isn't valid, for the reason `not_known`. So it is never given over, by Enter or by leaving, and nobody is told of a none that nobody meant. A turn and a nudge do nothing (133). What says all of a value, or begins one on a keyboard, sets it.
295. **The seconds of a `time_field` go by the value.** One that has some has a part for them and keeps it, one that has none has none, and neither a hand nor a paste changes that (270). `step` says it while there is no value. With `step` 1 a time without seconds isn't a time: `:00` would be made up.
296. **`first` and `last` are of one day, and there is no night.** With the first after the last no time will do, each is too early or too late. An engine doesn't draw the field for that. AM and PM is a part of its own after all others, and only what a person sees: the value is `18:45`.
297. **What the screen doesn't have is a component of its own, `unseen_field`.** Nearly all of `text_field` says or takes its value, so with an option for this each of these would mean something else, and one that was forgotten would tell the value. It looks like a `secret_field` whose dots are the word "Entered" and whose eye is a lock, and what is typed can be read. Others hear that there is one. The mark is said to nobody.
298. **What is typed takes the place of what is there as a whole, and stays until the app has it** (225). The app may refuse it, so on_done doesn't empty it. With nothing typed there is nothing to give, and none is the place for none.
299. **`from` is the mark of the one that was there when somebody began.** If it is another one by now that is said below the box, for as long as something is typed. After it was told once, the next press goes with the mark that the app said after that (226), and not with one that came later still. While nothing is typed another mark says nothing, as "Entered" is as true as before.
300. **The table tells the two apart as well:** `empty` with `takes.empty` for none, and `unknown` since when a component can show that nobody knows it. A device of an older round isn't told of a component for a field without a value, as it would show none. For the two for text `empty` is there since they are, by the older word: `before`.
301. **`fits` needs a skin, metrics and what measures letters, in the person's own size, and no stage that is drawn,** on every platform. An app has these before it shows anything. In the original it is so already.
302. **Three things that only the code said:** a value may be broken after `:./-,;`, a control's height is rounded down after the skin's density, and `hold_value()` is a method of every field.
303. **An app may take a change and take it back later.** The old value is a value like any other then, at any time. A component that keeps what it was told, to know old news, would be wrong.
304. **What is chosen when choices change goes by how it was said.** By an id where an app calls a method: gone is gone, and what comes back isn't chosen again. By a number where all options are said anew, as an agent does.
305. **A value that a field can't show at all changes nothing, and one that is made with it begins as without.** So the two differ (285), and have to: a component that is told something it can't show can only keep what it has, or show what isn't so. Who makes components from options takes a new one then. The original did that for fields, and does it now for a well, channels and a day on wheels.
306. **The line above the kit's own keyboard is called what its field is called** (284). The original said "Text" for every field without a label.
307. **A prompt is heard as a hint,** after the name and the value, while there is nothing in the field, by what each platform has for that. A document of others doesn't have it.
308. **A `radio` has no icons.** One that is said isn't drawn and takes no room, and `fits` says so. A choice that needs them is `segmented`, `tabs` or a `list`.
309. **That something needn't be said is never that it can be taken away.** For an agent `required` in a schema is what a component can't do without, a component that is sent again is all of it, and what isn't there any more has its default. Whether a value may be none is `allowEmpty` alone. The misreading was in our own table, not in A2UI's: whether a text may be empty was made from "not required". And a place in the data where nothing is, is a field that nobody has filled in yet, not a value that nobody knows: `null_for_agents`.

### What the other platforms take over for round seventeen

`catalogue/next/CHANGES.md` has the order and the cases. In short:

- **All three:** one state for a value, none and what nobody knows in all fields, held by `none.json`; the place for none; `time_field`; `unseen_field`; an operation without a text is refused; a prompt as a hint; a control's height rounded down; `null_for_agents` for an agent. Then the two programs.
- **Kotlin:** `fits` without a stage on the screen. Web and Swift look whether theirs needs one.
- **Web and Swift:** a text field of the system tells what is in it by itself. For `unseen_field` that is only what is typed, and never the mark or "Entered" as if it were typed.
- **Who writes an engine or a device for xlinx:** `limits.empty` is `allow_empty`, null and `""` are two things, `unknown` in the table, `step` of a time, `not_a_time`, and `from` of an `unseen_field`.

Then `catalogue/next/` goes in place of `catalogue/`.

## Decided in the eighteenth round, 2026-12-30

What the ports of the seventeenth round asked of the original, none and what nobody knows for three pickers, and a type for the fields that had none. No new component. Done in `lvgl/` and `catalogue/next/`. `catalogue/next/CHANGES.md` has what a platform does about it. The owner can still say otherwise.

310. **The dial stays on the part that it is on, and is on the place for none only if somebody went there.** The place for none and the eye of a secret come after the letters. So with a shorter text, as after `was_taken`, the number of a letter was the number of that place, and the next press deleted what had just been saved. Now who is on a letter is on the last one that there is, and who is on one of these places stays on it, wherever it is then. If the place goes they are on the last part. This changes 291 for `none_in_place_of_what_is_kept`, which asked for the other.
311. **AM or PM has a word:** `part_half`, "AM or PM", for who hears that part of a `time_field` with `twelve`. "Wake, AM or PM", and its value is the word `am` or `pm`. Others in a document don't get the part, as before: they have the hours of all of the day.
312. **Tags and a gradient are always known.** `set_unknown()` does nothing there. No option says of them that nobody knows them, and what no option says no method does, or one that is set isn't one that is made (262). `clear()` takes all tags away, as no tags are none, and leaves a gradient alone. The original hid the tags and then couldn't show any again. The other choice would be a null for the two as well.
313. **A letter that is typed in a case names its field:** `into` in the step, beside `do`, for `type`, `backspace` and `paste`. The words had said that it is the one that the dial is on. In `done_with_letters` and `none_in_place_of_what_is_kept` it isn't: a letter goes where the system's focus is, and that brings the dial.
314. **Who says a part says what it is to be, also where there is no date yet.** The 7th into an empty date is the 7th, and the rest is that of `today`. The original counted from the 1st and went as many days on from today. A nudge is one more than today's. The 31st in a month that hasn't one is its last day, and comes back in a longer one, as when it is typed.
315. **A colour that no swatch has chooses none, where a page says it anew.** That is 305 for `swatches`: `choose()` changes nothing and says so, and who makes components from options takes a new one, which begins with none chosen.
316. **`valid` is what `is_valid()` says, in every callback.** So it is true for none where there may be none. A `code_field` said that when others took the code away, and the opposite when a person did, as its words were "whether all boxes are full". The other choice would be a word of its own for a full code: `is_full()` has that.
317. **The empty text has one reason everywhere: `required`.** Rule 293 had it for fields. Now the arithmetic for a colour, `channels`, `color_well`, `alpha_slider` and `gradient_field` say it, too. So one function does for all.
318. **A time by itself is a `time_field` for an agent, too.** `DateTimeInput` of A2UI's basic catalog with only `enableTime` was a `time_picker`, which shows 00:00 where there is no time. Now it can be none, its `min` and `max` count, and its seconds are seen if it has some (270). With a night between the two neither counts, as nothing of one day would do (296). With a day beside it the time stays a picker: a day without a time is no value of both, so there is always one. The other choice would be a `time_field` there as well.
319. **A colour well, a date on wheels and a calendar can have none, and be unknown,** by the words of 290 to 294: `allow_empty`, the empty text, null, `known()`, `is_empty()`, `set_unknown()`, `clear()`. Each has a place for none after all its others: at the end of the row, below the wheels, and in the last row of the calendar, where no day ever is. It has its room also while there is none, so nothing moves. None and what nobody knows look different: a well has an empty swatch, and hyphens in it for the second. The wheels show hyphens for both, and what stands across from the label, or below, says which. A calendar has the month without a chosen day, and "Not known" in place of the weekdays. This changes 220 and 221. **None of them is ever empty on the way:** without `allow_empty` the empty text is as nothing said, and there is no `required`. Who needs that draws the field.
320. **A hand goes about it as in a field.** From none it begins with what the picker has without a value: black, `today`. A step from what nobody knows does nothing, and neither do the arrows of a calendar. Who says which one sets it: a tap on a day, an item of a wheel by its id, a colour set in the picker of a well. Opening that picker and closing it sets nothing, although it shows black: a `color_picker` itself has no none. To others a calendar is a list, and none is no item of it, so they `set` it with the empty text, as a field.
321. **The years of a `date_picker` never go by its value.** Without a first day they begin in 1900, and without a last one they end in 2099, or 200 years from the other end if that lies outside. So one that is made anew has the same ones, which was the one place where 262 didn't hold. A date beyond them is as one beyond `first` and `last`: refused, or the nearest one if it is made with it. The other choice would be all years from 1 to 9999, as a calendar has: with more than 256 the years are no choice any more to others, but a list of which they get a part.
322. **A calendar has a first and a last day.** A hand and others stay between them, by the day and by the month. Those beyond are seen and are faint, or left out where there is only one bit, and others don't get them. What the app says beyond an end is refused, as in a `date_picker`. An arrow is only there while there is a day that way.
323. **A length of time goes in steps:** `step` of a `duration_field`, in seconds. So many have to go into a minute, or so many minutes into an hour: 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 and 30 of either. With any other, such as a minute and a half, one part would go by the next. Any other is 1. With whole minutes there is no part for seconds. The minutes go around by the step. A length between two steps is shown and won't do, for the reason `between_steps`, as somebody may be typing, and from there a turn goes to the next step. Whole hours aren't there: a field with one part for it would be another one.
324. **Six fields have a type by the name that they needed:** `prefix`, `mask`, `date_range`, `bytes`, `note` and `scale`. This changes 218, which had only xlinx's own. xlinx knows its types by a list of its own, so until one is added there such a field is only read, by its `says`, and without `says` it has no row at all. No app has to use them. (Corrected 2026-12-31: the rule first said that xlinx reads the types from the table and passes their values on. It doesn't.) Each has one form: a prefix without a slash, bytes in small digits with nothing between, a note as its number, a scale with a sharp. What a person sees is the device's own. `version` of a prefix and `bytes` say how large it is, and `max_length` of a text is a word now.
325. **A text that never comes to the device is a `text` that is `private`,** as xlinx built it meanwhile, and no type of its own. `unseen_field` is for these, and no other component is. The `mark` stands for the value in `from`. If an app sends the value all the same it isn't passed on. That there is none may be known.
326. **Three have no type.** `secret` waits for the owner, as before. `code` waits with it: a code is mostly as good as a secret, and with a type it would stand in a document that is kept. `alpha` is a part of a colour, and gets none for good. The other choice would be a type for a code, now that its app could say `private` where it matters.
327. **The table says where a component would show something else than the field has:** `begins_with_one` of the three pickers, which isn't for a field that has nothing yet, and not for a value beyond its limits; `without_first` and `without_last` of a `date_picker`; `more` beside the steps that were always there, with its own `since`; `only_if`; and `ends`, as `first` and `last` of a range of dates are dates.
328. **Every component whose value has a type says when a person is done** (274, 275): a prefix, a mask, bytes, a range of dates, a note and a scale have `on_done` now. The kit's own key for it says it for bytes. **What is only half typed is given to nobody.** A mask and a year are seen while they are typed, and until they are whole the field has the value from before. Enter told of that one. Now it says `incomplete`, and the part stays held.

## Decided after the eighteenth round, 2027-01-01

On all four platforms at once, without a round: no component and no file of before is another.

329. **The same file of skins gives the same on each platform, or is refused by each,** with the id of the skin and the place that is wrong. `cases/skin_files.json` has what is read and what is refused, and each platform's tests read it. Before, the web took any value that was there, Swift read a word for yes as no and let a colour pass that can be left out,
     Android and Swift took any whole number, all but LVGL took a file without a skin in it, and web and Android didn't take one skin by itself. Who derives the colours itself doesn't look at `derived`, and so doesn't refuse for it. LVGL no longer reads a short colour such as `#fff` in such a file; in a seed it does.

330. **The system wins over the skin, but for the accent.** Decided by the owner of the kit on 2027-01-02. Of several skins that an app gives a stage, the first that is as dark or as light as the system is used, or else the first. The size of text is the system's. Who asked for more contrast gets the stronger
     of the derived lines, text in place of muted text, and a line around a card and a soft button that were only filled. The accent stays the skin's, and a seed has no word for anything else. `cases/system.json` has it, and each platform's tests read it. LVGL has no system to ask: there the app says it, with `for_dark()` and `stronger()`.
     A skin is dark if white reads better than black on its page; Swift took one between the two for dark before. And Swift no longer changes the line between the keys of a piano for more contrast: it lies on white keys, and got weaker by it, in `ink` as far as not being there.

331. **`xlinx` is the seventh skin.** The colours of xlinx's own pages and its Mac app: blue on dark slate, with thin borders. It is dark only, as those are. Its boxes, tracks and motion are those of Paper, so there is no new shape, and no other skin changes. A box of the shape `paper` on a dark page throws a black shade
     now: the brown one of Paper was lighter than such a page. The pictures of the kit stay those of the first six.
332. **Of tokens called `brand` and `primary`, `primary` is the accent,** as the brand is the logo's there. `body` is a page, and `bg-elevated` what is raised. Found with the names of a real stylesheet.

### What the other platforms take over for round eighteen

`catalogue/next/CHANGES.md` has the order and the cases. In short:

- **All three:** where the dial stays; `into` in the cases; a part said into an empty date; one reason for the empty text; none and what nobody knows for three pickers; a first and a last day of a calendar; the years of a `date_picker`; `step` of a length of time; `on_done` of six more; `DateTimeInput` with only a time. Then the two programs.
- **Swift:** the rule that it would have changed is changed (310).
- **Web and Swift:** a day set alone in an empty date was right (314). Look at the other parts, and at the 31st.
- **The translations** have two more words: `part_half` and the reason `between_steps`.
- **Who writes an engine or a device for xlinx:** six more types, `private`, `max_length`, and the words of 327.

Then `catalogue/next/` goes in place of `catalogue/`.

## For a nineteenth round

- **From the ports of round eighteen:**
  - A `0` typed into the day or the month of a date is seen while the field still has the day from before, and Enter gives that
    old day to the app, against 328: what says that a value is half typed looks only at the year. No case has it. Read in the
    original and in the Kotlin port, not run.
  - `dial.counted` says 4 places for a `date_picker` and 2 for a `calendar` without a value. A dial finds 3 and 1, as the note
    beside it says: what counts them for the catalogue also counts the place for none while it is hidden.
  - No case pulls a wheel that shows none with a finger, or stops one halfway. The Swift port went by the original's code.
  - An arrow of a calendar that isn't drawn: in the original a finger there still goes to the last day that way. In Swift it
    can't be tapped, and a swipe does it.
  - Bytes without a value that are told once more that there is none: in Swift that counted as a person's change, so without
    `allow_empty` they stayed none. It is mended there, in what all fields share. No case has it, so nobody knows of the others.
  - Rule 315 names only an agent. The Swift port also takes a view that is given a colour that no swatch has as a page that
    says it anew, and chooses none.
  - The web port has no engine, so `cases/shown_as.json` isn't run there.
  - A test of the Swift port, `besideWhatSaysWhereItWas` (a mouse beside stars, from round sixteen), failed once in a full run
    on a busy machine and passed since. Nobody looked for the cause.
  - **For a person to say: in the Swift port a slow click beside a switch does nothing.** What lies within a finger of a small
    control is heard by SwiftUI's tap gesture, which is none any more once the button was down for about three quarters of a
    second. A click on the control itself has no such end. So how long a press took decides whether it counts, against the
    rule that nothing goes by time. It is older than this round, was measured on a Mac only, and goes for everything that the
    port hears by a tap gesture. It made `besideASmallSwitch` fail in most full runs, as other tests drew between the button
    going down and up; the test now does both in one go. Mending the port itself touches many components and how pages scroll.
- **The flaky browser test in the web port is mended** (`keys.spec.ts`, a mouse on a slider): in Safari, dragging a slider
  marked the words below it, and the test measured while the page still moved.
- **Translations:** the three ports have English only; the new words of rounds sixteen to eighteen are listed in each
  `CHANGES.md`.
- **From round eighteen:**
  - A `color_picker` has no none and no unknown, so the one that a well opens shows black where there is no colour. It goes with "what can't be unknown yet" below.
  - A length of time in steps of whole hours (323), and a `step` of a time of a day other than 1 and 60. Nobody asked for either.
  - The parts of an empty date say 1, 1 and 2000 to others, while a hand begins with `today`. A nudge of a day that is said to be 1 gives tomorrow. The parts could say today's instead: that changes the document of the page `dates`.
  - `scale_chooser` has no rows for a device with only a dial: it is two wheels, and none of its parts is a number (324).
  - A `date_picker` that is held to be empty on the way, with `required`, as a field can be (319). Who has that draws the field.
  - The table is tried on the kit's components. **No engine has run its new types.** What xlinx says of them is open: `docs/typed-values-for-xlinx.md`, "After the eighteenth round".
- **For a person to say: whether a secret and a code get a type** (326).
- **For a design:** parts that repeat, and with them `disabled_parts`, `marked_part` and `part_names` for what isn't several controls of a fixed number: the marks of a waveform, the faders of a surface, a row of a grid.
- **For a design:** a reading that says more than one number, and with it how long its past is, on the screen and in words.
- **For a person: the small parts that touch each other** and are smaller than a finger (287): the keys of a piano, the steps of a pattern, the notes of a roll, the keys of the keyboard on the screen, the cards of a hand, the switches of a channel, which are 25 wide on a phone, and the parts of a long address. Larger ones need another layout, or fewer of them at once.
- **For a person: a drawer can't be told no:** it closes once somebody went somewhere. Whether it should wait for the app isn't decided.
- **What the web and others show for the place for none** is a cross, as in a search. Whether a person takes that for "none" in a date is for somebody to try who hasn't read this.
- **For a person to say**, and still not decided: whether a carousel's page may go by how fast a finger was (105); a word for each kind without a label (114); `Radio` that looks like a stack of buttons; whether the list of a select covers the page for others, too (150).
- **Nothing was played by a hand, and nothing was run on a chip**, of this round either, and neither of the last four. A finger, a mouse, a keyboard and a system that takes a finger were a program each time.
- **What can't be unknown yet:** a checkbox, a chip, a row with a switch, a lit pad and its amount, a range slider, a pad, an envelope, channels, a rating, a tempo. How it goes is decided (133, 151), and it is a change to ten components on four platforms, so it isn't for a round that closes.
- **Words for a part that nobody can see**: `amount_says` isn't drawn, though the name and amount above a grid of pads would have room. What would stand there while no pad has the dial isn't decided.
- More than four lines in a chart differ only in colour from the fifth on. Four more ways to draw a line that can be told apart on a tiny screen would have to be found first.
- A tiny screen names the tool of a roll that the dial is on. A finger there still has only the pictures.
- To the original, a surface can't say how large a finger is, and doesn't smooth what a sensor says.
