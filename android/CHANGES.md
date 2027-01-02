# Changes to the public API

## 2027-01-02, a seventh skin, `Skins.xlinx`

By rule 331 of `../docs/catalogue-round-2.md`. Blue on dark slate with thin borders, and dark only. `Skins.all` has it last.

## 2027-01-02, the system wins over the skin

By rule 330 of `../docs/catalogue-round-2.md`. `ArxStage` has `skins`, and uses the first that is as dark or as light as the system. `List<Skin>.fit()`, `Skin.isDark` and `Metrics.moreContrast` are new. **Who asked Android 14 or later for more contrast sees another picture in any skin**: stronger lines, no faint text, and a line around
cards and soft buttons. Nothing else changes for an app that gives one skin.

## 2027-01-01, a file of skins is looked at more closely

By rule 329 of `../docs/catalogue-round-2.md`, as on all platforms. `Skin.allFrom()` takes one skin by itself, too. It and `Skin.from()` also refuse a number that is below 0 or too large, and lists with too few colours, and `allFrom()` a file whose `skins` are empty. What `arxenal-skin` writes is read as before.

## 2026-12-31, the packages are in the group `net.xlinx`

They are `net.xlinx:arxenal`, `net.xlinx:arxenal-a2ui` and `net.xlinx:arxenal-math`, and were in `net.arxenal`. They go to Maven Central, and have the version of the repository. In the code nothing has another name: it is still `import net.arxenal.ArxSlider`.

## 2026-12-30, the eighteenth round of the catalogue

What the ports of the seventeenth round had asked the original, none and what nobody knows for three pickers, and a type for the fields that had none. No new component: there are 157. All 264 cases of the stage, 532 of `none.json`, 243 of `shown_as.json`, 70 pages, 111 sequences of A2UI with 479 steps, 94 calls and 80
patterns pass, and the two programs.

It is built from `../catalogue/next` until that is in place of `../catalogue`: `-Parxenal.catalogue=../catalogue/next`. Without that it doesn't compile, as its options, its two new words and the version come from there.

### What breaks

| Before | Now | What to do |
| --- | --- | --- |
| `date` of `ArxCalendarOptions` was a `LocalDate` | It is a `FieldDate`, as there may be none, or nobody knows it | `FieldDate(day)` |
| `onChange` and `onDone` of an `ArxCalendar` had a `LocalDate` where the state has the value: `ArxCalendar(state = s, onChange = { day = it })` | They have a `FieldDate` | `it.day?.let { day = it }`. **Where the app has the value nothing changes:** `ArxCalendar(day) { day = it }` with a `LocalDate` is as it was |
| `set()` of an `ArxCalendarState` gave nothing back | Whether it took it: a day before `first` or after `last` is refused | |
| `value` in the options of an `ArxColorWell` and an `ArxDatePicker` was a `String` | It is a `String?`: null is one that nobody knows. A `String` can be given as before | Only for who reads it out of the options |
| `rgba` of an `ArxColorWellState` was always a colour | It is 0 while there is none, or nobody knows it | Ask `known` and `isEmpty`, if you say `allowEmpty` or null |
| The years of an `ArxDatePicker` without `first` and `last` went from a hundred before its value to a hundred after it | From 1900 to 2099, whatever the value is. With one end beyond these, 200 years from that | Say `first` for a date before 1900. **A value outside is refused, or the nearest day if it is made with that** |
| The reason for the empty text was `not_a_color` for a colour, `channels` and an `ArxColorWell`, `not_a_percentage` for an `ArxAlphaSlider`, and `not_a_gradient` | `required` in all of them, and in `whyNot()` of `ColourParts` and `GradientParts` in `:arxenal-math` | Whoever goes by the id |
| `valid` of `onChange` of an `ArxCodeField` said whether all boxes are full | What `isValid` says: also true for none, where there may be none | `state.isFull` |
| Return in an `ArxMaskField` that was half typed called back with the mask from before, and so did a year of two digits in an `ArxDateField` | Nobody is told. It says "Not complete", and the part stays held | |
| A text that got shorter while the dial was on its last letters could put the dial on the eye of an `ArxSecretField` or on the place for none | It is on the last letter place that there is. Who is on the eye or on the place for none stays on that | |
| `setUnknown()` of an `ArxTagFieldState` hid its tags | It does nothing, as for a gradient | |
| AM or PM was called "AM, PM" by a screen reader as a part of an `ArxTimeField` | "AM or PM" | |
| Options by the order of their parameters: `allowEmpty` comes after `value` in `ArxColorWellOptions` and `ArxDatePickerOptions`, `allowEmpty`, `first`, `last` and `today` after `date` in `ArxCalendarOptions`, and `step` after `seconds` in `ArxDurationFieldOptions` | By name nothing changes | |
| In `:arxenal-math` a `DurationParts` had four parameters | `step` is a fifth | |
| **In `:arxenal-a2ui` a `DateTimeInput` with only `enableTime` was an `ArxTimePicker`** | It is an `ArxTimeField`: it can be none, `min` and `max` count, and its seconds are seen if it has some | A page of an agent with a time by itself looks another way |
| In `:arxenal-a2ui` an empty `date` of a `Calendar` was as nothing said | It is none, with `allowEmpty` | |

An app that uses none of the words that are new has the same controls in the same sizes, but for the years.

### What an app wants to change

- A button beside a date or a colour that takes it away can be `allowEmpty = true` of the picker itself.
- A colour or a day that a machine hasn't said yet is null, or `FieldDate.Unknown`, and not black or today.
- A length of time that only makes sense in whole five minutes is `step = 300`.
- What was only sent on a button beside an `ArxPrefixField`, an `ArxMaskField`, an `ArxHexField`, an `ArxDateRange`, an `ArxNoteField` or an `ArxScaleChooser` can go by `onDone`.

### New

- `allowEmpty` of `ArxColorWell`, `ArxDatePicker` and `ArxCalendar`, and on the state of each `known`, `isEmpty`, `setUnknown()`, `clear()`, `allowEmpty` and `value`: README.md, "Three pickers".
- `FieldDate`, with `day`, `isNone`, `isKnown`, `None` and `Unknown`. `PickedState` is what the states of the three share.
- `first`, `last` and `today` of an `ArxCalendar`.
- `step` of an `ArxDurationField`, and `Lengths.isStep()`, and `step`, `each()` and `with()` of `DurationParts`.
- `onDone` of an `ArxPrefixField`, an `ArxMaskField`, an `ArxHexField`, an `ArxDateRange`, an `ArxNoteField` and an `ArxScaleChooser`.
- `ShownAs.ofField()` and `entered()` know six more types (`prefix`, `mask`, `date_range`, `bytes`, `note` and `scale`), a text that is `private`, with its `mark`, and that a picker which begins with a value of its own isn't for a field that has none yet.
- `Parts.isHalf()` in `:arxenal-math`: what is typed is only shown, and no value yet.
- The word `arxenal_word_part_half` and the reason `arxenal_reason_between_steps`. **They are English, as all of the kit's words here: this port has no translation, so an app that has its own in `values-de` adds these two.**
- In the demo: a well, a date on wheels and a calendar that can have none, and a nap in steps of five minutes.

### What the two programs found

Both run on the three pickers with `allowEmpty` on, with none said by others, and with null and the empty text among the other values. 74 components, 47466 tries and 21760 callbacks for **an app that says no**; 4965 ways to every pixel, and 6324 in `:arxenal-a2ui`, for **what is set is what would be made**. The exception for the
years of an `ArxDatePicker` is out.

| | |
| --- | --- |
| `ArxCalendar`, whose data says no `date` any more | It kept its day where 1 January 2000 is before the `first`. It is on the first day that will do now, as one that is made so |
| An app that says no | Nothing in the kit. The program had answered with a day that a calendar with a last day can't show, as the original's had |

### Where this differs from the original or the catalogue

- **The day of a calendar that may have none is a `FieldDate`, and never a day by itself**, as a number that may be none is a `FieldNumber`. The original has one type that is a date for who wants one. An app that always has one writes a `LocalDate`, in a composable of its own without `allowEmpty`.
- **A calendar with a `date` beyond an end**, from an app that has the value, changes nothing, as in the original. From data that says all of it anew it is another calendar, and that is on the nearest day.
- **A screen reader that puts the minutes of a length in steps** comes to the nearest step, as a hand on a slider has no number. Others that say one between two steps are refused.
- **A wheel that nobody knows has no way up or down for a screen reader**, as one step more is nothing. The date as a whole can be written there.
- **In a calendar without a value a screen reader has the days, and hears "not set" or "not known" once**, after the name of the calendar. The arrows for the month aren't there where there is no day that way.

### For the catalogue

- **A 0 that is typed into the day or the month of a date is half a value, too:** it is seen, and the field has the day from before. Return gives that one to the app, here and by the code of the original, as `half_typed()` only looks at the year. No case has it.
- A case can name a field that the dial isn't on with `into`, and doesn't say before which letter the text goes in. The tests here go to its end first, as before.

**None of this has run on a device or an emulator.** The tests ran on a JVM, with fingers and keys that they made up. TalkBack wasn't tried.

## 2026-12-30, the seventeenth round of the catalogue

About values that have a type: a value, none, and what nobody knows are three things in every field, a time of a day is one value, and a text can be kept elsewhere without coming to the screen. Two new components, `ArxTimeField` and `ArxUnseenField`, which makes 157. `fits` needs no stage any more. All 251 cases of the stage, 532 of `none.json`, 13 of
`unseen_field.json`, 145 of `fits.json`, 207 of `shown_as.json`, 68 pages, 108 sequences of A2UI with 460 steps, 94 calls and 80 patterns pass, and the two programs.

It is built from `../catalogue/next` until that is in place of `../catalogue`: `-Parxenal.catalogue=../catalogue/next`. Without that it doesn't compile, as its words, its options and the signs after which a value is broken come from there.

### What breaks

| Before | Now | What to do |
| --- | --- | --- |
| `value` on the state of an `ArxPortField`, an `ArxPrefixField`, an `ArxDurationField` and an `ArxNoteField` was an `Int` | It is a `FieldNumber`, as there may be none, or nobody knows it | `state.value.number`, which is null then |
| `onChange` and `onDone` of the same four had an `Int` where the state has the value: `ArxPortField("Port", state = s, onChange = { port = it })` | They have a `FieldNumber` | `it.number?.let { port = it }`. **Where the app has the value nothing changes:** `ArxPortField("Port", port) { port = it }` with an `Int` is as it was |
| `ArxPortFieldOptions(value = 80)`, and so for the other three | `FieldNumber(80)` | |
| `value` in the options of the other 15 fields was a `String` | It is a `String?`: null is one that nobody knows. A `String` can be given as before | Only for who reads it out of the options |
| `Operation.Set()` without anything emptied a field. So did `{"op": "set"}` as data | It says nothing, and is refused: `BadArguments` | `Operation.Set("")`, and `"option": ""` |
| `Operation.Set` had three values and `Operation.Invoke` one | Each has `none` after them, for an option that is there and empty | Nothing, unless somebody takes them apart by their order |
| The reason for the empty text was `not_a_port`, `not_ipv6`, `wrong_length` and so on in ten fields | `required` in all of them, and in `whyNot()` of their `Parts` in `:arxenal-math`. A gradient and a colour that is no field still say what they said | Whoever goes by the id |
| `allowEmpty = true` of an `ArxDateField`, an `ArxDateRange`, an `ArxIpv4Field` and an `ArxHostField` only let them be empty | They have a place more at the end of the box, a cross, for as long as there is something. So `stops` is one more, turning goes over it, and there are 48 dp less for the value, on a screen of 466 | Nothing. With `required` as well it isn't there |
| Such a field that was empty said nothing across from its label | "None" | |
| Options by the order of their parameters: `allowEmpty` comes after `value` in 14 more fields | By name nothing changes | |
| An `ArxTextField` and the like told a screen reader nothing of its `placeholder` | It is the hint of the element, while there is nothing in it | A test that looks for all that is said may find it |
| The line above the kit's own keyboard was called "Text" for every field without a label | It is called what its field is: "Host: nas" | |
| In `:arxenal-math` a `Typist.After` had three values | It has `said` as a fourth | |
| In `:arxenal-a2ui` null at the path of a field's value | As before: a field that nobody has filled in yet, and never "Not known" (309). New is that `""` is none there, also for a number | |
| In `:arxenal-a2ui` a value that a component can't show at all left what was there | It begins as without a value, as one that is made with it (305): a note of 100000, a day after the last one, `red` in an `ArxColorWell` | |

**For an app that draws its page itself and puts single controls of the kit in it**, each with a height that it gives: no component is higher or lower than it was, and what isn't in the table is as it was, as far as the tests say. Of the fields above only those change that say `allowEmpty = true`. Such an app can take its empty stage away: see the next part.

### What an app wants to change

- **An empty stage that is only there to ask `fits`** can go: `options.fits(Measurer(context, skin, metrics), width)`. `fits(stage, width)` is as it was, and still right inside of a stage.
- A value that a machine hasn't said yet is null, or `FieldNumber.Unknown`, and not `""` or a number that stands for it.
- A way of its own to take a value away, such as a button beside a date, can be `allowEmpty = true`.
- Two wheels for a time that is one value can be an `ArxTimeField`.
- Whoever draws the values of an engine makes `allowEmpty` of `limits.empty`, and an `ArxTimeField` of a `time`.

### New

- `ArxTimeField`, `ArxUnseenField`, their states and options: README.md, "A time of a day" and "What is kept elsewhere".
- `allowEmpty` of 14 more fields, and on the state of each: `known`, `isEmpty`, `setUnknown()`, `clear()`, `holdValue()` and `allowEmpty`. README.md, "A value, none, and what nobody knows".
- `FieldNumber`, with `number`, `isNone`, `isKnown`, `None` and `Unknown`.
- `Measurer`, and `fits()` with one: README.md, "Does it fit?".
- `ArxFromData(saysAllAnew = )`, for whoever says all options again each time: a value that can't be shown at all makes another component then. The renderer for A2UI says so.
- `TimeParts` and `TimePart` in `:arxenal-math`, `Clocks.text()`, and `begun`, `counts()` and `anywhere()` of `Parts`.
- The words `arxenal_word_entered` and `arxenal_word_time`, and the reasons `arxenal_reason_not_known`, `arxenal_reason_not_a_time` and `arxenal_reason_another_by_now`. **They are English, as all of the kit's words here: this port has no translation, so an app that has its own in `values-de` adds these five.**
- In the demo: `TimeField`, `UnseenField`, and a port that may be none.

### What the two programs found

Both run on the two new components, with `allowEmpty` on in every field that has it, with none said by others, and with null and the empty text among the other values. 74 components, 47286 tries and 21684 callbacks for **an app that says no**; 4941 ways to every pixel, and 6257 in `:arxenal-a2ui`, for **what is set is what would be made**.

| | |
| --- | --- |
| `ArxDatePicker`, said by an agent with an empty value | It kept the day before. It is as without one now |
| A note of 100000 and a length of time below nothing | The programs left these out until now, as they left what was there. Said by an agent they are as one that is made so, and are tried like all others |
| An app that says no | Nothing in the kit. The program itself had to learn to say `entered` |

A test of the text field of the system found that an `ArxUnseenField` with something in it told a screen reader its prompt. And hands that do anything found that an `ArxGradientField` that nobody knows had the dial beyond its places: it can't be unknown.

### Where this differs from the original or the catalogue

- **A number that may be none is a `FieldNumber`**, and a field that always has one takes an `Int` as well, in a composable of its own without `allowEmpty`. The original has one type that is a number for who wants one, and 0 without one: here that has to be asked.
- **`setUnknown()` and `clear()` do nothing for an `ArxGradientField`.** The original can make one unknown, though nothing of its options can.
- **One press lets go of a field that nobody knows**, also where a part of it would have four digits. The original goes through these though none is seen.
- **`entered` of an `ArxUnseenField` whose text the app has** is what the app says with each composition, as everything that a callback tells. Where the state has the text it is so once the app says another one, as in the original.
- **A screen reader hears what somebody types into an `ArxUnseenField`**, in the text field of the system and on the line above the kit's own keys, as they see it as well. That is their own. Everything else says "Entered".
- **A prompt that says the same as the name isn't a hint**: a search without a label is called Search, and its prompt is "Search".
- **An operation with a number and an empty text** says the number.
- What can't be shown at all changes nothing in `ArxFromData` unless it is told that all is said anew, as an app can do both there.
- That AM or PM is a part is nothing that others get, as in the original. TalkBack has it as one, or nobody could change it there but by the hours. It is called "AM, PM".

### For the catalogue

- **Which half of the day it is has no word as a part** of a `time_field`, so what a screen reader calls it is made of `am` and `pm` here.
- `on_change` of a `code_field` tells whether all boxes are full. The original says yes for none by the last place, though none is. No case says which it is; here it is as in the original.
- `field_methods` has `set_unknown` for all fields, and `null` isn't among the options of `tag_field` and `gradient_field`. What these show then is in no case.
- The empty text is `required` in a `color_field` and `not_a_color` in `colour.json`, by which `channels` and `color_well` go, so the two can't share that rule.
- No case has a value and an empty `option` in one operation.
- `none.json` has no `unseen_field`.
- `stage.json` types into another field than the one that the dial is on (`none_in_place_of_what_is_kept`), which no keyboard does. The test here brings the dial there first.

**None of this has run on a device or an emulator.** The tests ran on a JVM, with fingers and keys that they made up. TalkBack wasn't tried: what Android would hand it was read from the semantics tree, and for the hint from the element itself. Whether an input method learns what is typed into an `ArxUnseenField` is its own business: the kit switches its corrections off, and can't do more.

## 2026-12-30, the sixteenth round of the catalogue

A small round: what an app does that says no to a change, whether names fit before anything is drawn, rows that lose nothing, and what a finger beside a small part gets. No new component. All 236 cases of the stage, 129 of `fits.json`, 185 of `shown_as.json`, 65 pages, 104 sequences of A2UI with 426 steps, 94 calls and 80 patterns pass, and
two programs that try what no case has.

It is built from `../catalogue/next` until that is in place of `../catalogue`: `-Parxenal.catalogue=../catalogue/next`. Without that it says that it is of round 15, its table has no `most` for a choice, and the tests of this round have no cases.

### What breaks

| Before | Now |
| --- | --- |
| The pan, mute, solo and arm of an `ArxMixerStrip` stayed where a person put them, also if the app that has the values didn't take that over | They are what the app passes, as its level is and as a toggle always was. An app that only sends what it hears elsewhere, and shows what comes back, shows the old one until then |
| `open` of an `ArxTree`, and `selected`, `zoom`, `view`, `zoomNotes` and `viewNotes` of an `ArxPianoRoll`, were only where it started, also with `onOpen`, `onSelect` and `onView` | With the callback they are what is so, each time. **An app that hears of these and doesn't pass them back has a tree that doesn't open and a view that doesn't move.** Without the callback, or with a `state`, they are a person's as before |
| A number that no option has left `choose()` of a segmented control, radio buttons, tabs, a bottom bar, a select and a combo box where it was | None is chosen. A wheel and a chart go to the nearest end, or to the last point |
| `onDone` came at once | Where the app has the value and was just told of a change, it comes after its next composition, and not at all if that says something else. With a `state`, and where nothing changed, it is at once as before |
| `onDone` was called for a whole value that others gave, whatever the app had made of it in `onChange` | Only if it is still that one |
| The second callback of an `ArxTimePicker` with seconds read the hour anew | `onTime` has what the hand chose, also if the app said no in `onChange` |
| An `ArxRow` was as high as its name and what is said below it, its value had 6 tenths of it at most, and both were cut | A value that has no room beside the name is below it, in as many lines as it needs, and the name may have two lines. So a row can be higher than it was |
| Controls had parts of a dp in skins whose density isn't 100, such as 33.28 | Whole, rounded down. So are the parts of a segmented control and of a bottom bar, and some have one more than others |
| Beside a part of something larger that is smaller than a finger nothing happened, or it was a tap beside all controls | It is for that part, up to 48 dp around its middle, also outside of the component |
| `ArxCatalogue.most` had only lists in it | The five for a choice, too. `kind` in the table says which is which |
| `setSnap()` of an `ArxPianoRoll` with what is no step, or longer than all of it, did nothing | What is none is a sixteenth, as in the options, and a long one counts |

### What an app wants to change

- **A rule of thumb for whether names fit**, such as a number of letters, is `fits()` now: README.md, "Does it fit?". A device of xlinx that says which choices it draws goes by `ArxCatalogue.SEGMENTED_MOST` and `none` as well, or hands `options` and `selected` to `ShownAs.ofControl()`.
- An app whose `onOpen`, `onSelect` or `onView` only listens keeps what it hears and passes it back, or gives a `state`.
- An app with an `ArxTimePicker` that has seconds and says no does that in `onTime`, too.
- Rows in a box of a fixed height need more of it, if their values can be long.

**For an app that draws its page itself and puts single controls of the kit in it**, each with a height that it gives: a mixer strip shows its switches and its pan as the app last said them, until the other side has answered. A tap up to a few dp beside a switch or a day counts, within the box that its stage has. Controls are less than a dp lower than they were
in every skin but Graphite. What isn't in the table above is as it was, as far as the tests say.

### New

- `fits()` of `ArxSegmentedOptions`, `ArxBottomBarOptions`, `ArxTabsOptions`, `ArxRadioOptions` and `ArxWheelOptions`, with a `stage`, a `width`, and for radio buttons a `height`.
- `ArxCatalogue.none`, and `SEGMENTED_MOST`, `BOTTOM_BAR_MOST`, `RADIO_MOST`, `TABS_MOST` and `WHEEL_MOST`.
- `options` and `selected` of a choice in `ShownAs.ofControl()`.
- README.md, "An app that says no".

### What the two programs found

**An app that says no** (`SaysNoTest`): 72 components, 44580 tries, 20416 callbacks answered, by six kinds of apps. Mended:

| | |
| --- | --- |
| `ArxMixerStrip` | Its pan and its three switches didn't go back, as only they had changed, and not the strip that the app says it to |
| `ArxTree`, `ArxPianoRoll` | What is open, what is selected and what shows didn't go back |
| `ArxPianoRoll` | Notes that a person removed and the app put back weren't selected any more. An app that took a new note away again was told of another view, as the dial had to go elsewhere |
| `ArxDatePicker` | The wheel for the day showed another number than it said, after the month got more or fewer days while it stood beyond its end |
| The cases | A colour that came back had another name, `onTime` had the app's own hour, others that turned a time were told that nothing had happened, and `onDone` was called for what the app had said |

**What is set is what would be made, with other values and to every pixel** (`SetIsMadeScreenTest`, and in `:arxenal-a2ui` without pixels): 4812 and 6004 ways. The first two rows are what the original found, looked for here, and were so for the methods of a state. The others the program found:

| | |
| --- | --- |
| Segmented control, radio buttons, tabs, bottom bar, select, combo box | A number that no option has: it kept the one before |
| `ArxWheel`, `ArxLineChart`, `ArxBarChart`, and the step of an `ArxPianoRoll` | The same: it stayed where it was. For a chart that was so in its options as well |
| `ArxPianoRoll` | A view that had no room for a while didn't come back |
| `ArxCompass`, `ArxAttitude` | A needle that went around past north ended a hair beside where one is made. That of an `ArxWind` goes by the same |
| `ArxList` | Without items its title stood where the item had been. **A `count` below 0 ended the app** |
| `ArxMidiMonitor` | Another `most` counted only from the next line on. An `ArxLogView` goes by the same |
| Any component | **A size such as 100000 ended the app**, as Compose can't lay that out. An agent may say one. It is as large as anything can be now |

### Where this differs from the original or the catalogue

- **48 dp is the least that a finger gets on every screen that isn't tiny**, also on a round one of 240, where the catalogue has 25. Of a component that is small only above and below, both sides get as much, as Compose has one number for the two.
- **An `ArxDial` without ends** has its knob where a person turned it, also after a no. The program looks past that, and past the tool of a roll that selects several: no app is told of these.
- **`fits` is asked with a stage**, as nobody else knows the letters, and is a function beside the options and no method of a component. The original takes a theme.
- **`fits` says no to a name that is less than a dp too wide**, and it is drawn whole all the same, as widths are rounded twice.
- **What a field or a wheel can't show at all leaves what it had**, such as note 100000 or a length of -100000 seconds, as decided before (262). One that is made with such a value begins where one does that is made without any. The programs leave these three out.
- An app that has the value and says nothing has said no. In the original nothing goes back by itself.

### For the catalogue

- What an app says from inside of a callback is its own: that was open here after the fifteenth round, and is settled as it was done here.
- `a_choice_that_isnt_there` has no case for a value that a field can't show, neither for one that is set nor for one that is made: a note of 100000, a length below 0. The original leaves what was there, and one that is made begins with its own. By 285 both would be the same.
- What of a component isn't its value, but is told by a callback of its own (`on_open`, `on_select`, `on_view`), has no case for a no.
- Nothing says that a size an agent gives has an end. Two sizes of it ended this renderer, and no case has one.
- `fits.json` has no name that is less than a pixel too wide, so whoever rounds can't be told from who doesn't.

**None of this has run on a device or an emulator.** The tests ran on a JVM, with fingers and keys that they made up. TalkBack wasn't tried: what it would be told of each field was read from the semantics tree.

## 2026-12-30, the fifteenth round of the catalogue

A small round. An app hears when a person is done with a field, a time can have seconds, and the parts of a control have the app's names. Two faults that nobody would have found by hand are gone: one in what an agent's data becomes, and a dozen where an option that was taken away left something behind. No new component. All 227 cases of the stage, 65
pages, 178 cases of `shown_as.json`, 104 sequences of A2UI with 426 steps, 94 calls and 80 patterns pass, and how much each pattern takes is the same to the last one for all 102 texts.

It is built from `../catalogue/next` until that is in place of `../catalogue`: `-Parxenal.catalogue=../catalogue/next`. Without that it doesn't compile, as the new options come from there.

### What breaks

| Before | Now |
| --- | --- |
| Options by the order of their parameters: everything that has `disabledParts`, `ArxTimePickerOptions`, `ArxCalendarOptions`, and the options of the twelve that have `onDone` now | Have new ones in between, and so have their composables. By name nothing changes |
| A class of your own that is an `ArxPartsOptions` | Needs `partNames` |
| Return on a keyboard that is there went on to the next digit of an address, a date, a port and the like, or let go of the last one | It says that somebody is done with all of it, and lets go. While nothing is held it is a press, as before. The middle of a D-pad and Space are what they were |
| Return in a text, a search or a secret was a press until something was typed since the dial came | It is done with the text wherever the caret is, and `onDone` is told, if the text will do |
| Of two `GridCell`s for one pad, or two `SequencerStep`s for one step, the last counted | The first |
| In data, a `value` that wasn't said any more stayed what it had been, for a date, a range of dates, bytes and a gradient | It is what one is at first that is made without. An app that hands in an empty text says something that these can't show, and that still changes nothing |
| `ArxPrefixField` with -1 after another value kept that | It is 24 or 64, as -1 always was at first |
| A value that can't be shown any more, as `alpha` or `allowEmpty` was taken away, stayed as far as it could | It is what one is at first that is made so |
| `ArxTimePickerState.save()` had two numbers | Has three. What was kept with two is read |
| In `:arxenal-a2ui`: a letter that is no class cost nothing, and letters were counted where a pattern had been found already | All of it is counted as the catalogue says. A pattern near the limit can be beyond it now, or within it |
| In `:arxenal-a2ui`: one that couldn't be read or was too long had taken a part of what there was for all | It has taken nothing |

### What an app wants to add

- `onDone` in place of `onChange` wherever each step on the way does something, such as to connect to an address.
- `second` for a time that has seconds. A picker without it never shows them.

### New

- `onDone` of `ArxIpv4Field`, `ArxIpv6Field`, `ArxCidrField`, `ArxMacField`, `ArxHostField`, `ArxPortField`, `ArxColorField`, `ArxColorWell`, `ArxDateField`, `ArxDatePicker`, `ArxCalendar` and `ArxDurationField`, and `Stage.enter()` for a keyboard of your own: README.md, "When somebody is done".
- `second` and `onTime` of an `ArxTimePicker`, `second` and `setSecond()` of its state.
- `partNames` of the eleven with `disabledParts`, and of their states, with `PartName`: README.md, "What you call the parts".
- `ShownAs.ofField()` and `entered()` for values that have a type, `lengthText()` and `secondsOf()` for a length of time. Until now this kit had nothing of that part of the table.
- In the demo: a time with seconds, a router that is said once, and German names in "Remote".
- `-Parxenal.fuzz.seeds=300` for more messages that nobody would write.

### What was wrong, and isn't any more

- **What a person did was lost once an agent made something else of what a secret was in.** The data goes along without what is secret, and an object that is a list or a text by now has nothing to take out. This renderer took that for a fault: the button's action never went out, and the agent was told `EXECUTION_ERROR` in its place. Nothing of a secret was in that, and
  nothing stopped the app. Now the action goes out, and the data beside it as it is.
- **What a person moved in an envelope or a surface whose stages or faders the agent hadn't named was gone** the next time that something else made it anew. All that the component made up is kept with that change now.
- What a field asks of its checks, where no path goes to its text, was what the drawing had found, with what the drawing had left for patterns. It is worked out each time, as for others.
- **What is set is what would be made.** A program takes each option of every component away and puts it back, empties each list and does every operation, and compares that with one that is made anew. Besides those in the table above it found:

| | |
| --- | --- |
| `ArxPianoRoll` | Notes that came after `selected` weren't selected, also if they had only been away |
| `ArxXyField` | `x` or `y` that the app said no more stayed for what it had been |
| `ArxColorPicker` | So did `saturation` |
| `ArxXyzSurface` | Without its faders any more, the four that it has then stood where others with the same ids had been |
| `ArxGradientField` | A colour at 31.25% was 31.3% in the text and 31.2% to others |
| `ArxEmpty` | A button that it got later had the id `empty`, and not that of its words |
| `ArxDatePicker` | In data, another `today` without a `value` left the years where they were |

### Where this differs from the original or the catalogue

- **Tab holds a part at once**, as decided long ago (12). In `done_by_enter` it only goes there, so the test lets go after it.
- **A keyboard types into what has the focus.** In `done_with_letters` a letter goes into a field that the dial has left, so the test brings the dial back first.
- **A finger that is on the wheel for the seconds when the app takes that away** is lost at once (235).
- **What an app says from inside of `onChange`** counts as what the app says, and not as what the person did. So if it puts another value there, there is nothing to be done with. In the original that is a part of what the person did.
- Going out of the stage with Tab, beyond the last control, is elsewhere, too.
- **An `email` in a text that is too long** is looked for in an empty one and counts, as README.md of the catalogue's `a2ui` says of every pattern. The original doesn't look at all. And one that there isn't enough left for is `bad_pattern` here, as for the others, and in the original an address that won't do.
- A play button that the app has a name for is that to a screen reader, on or off. Without one it says what it would do now, "Pause" or "Play", as before.
- Not compared by that program: the hue of a grey in `ArxChannels`, numbers of lines, notes, cards and colours without an id, which are never given again, and the years of a date without a first and a last day, which the catalogue has open.

### For the catalogue

- `done_with_letters`, step 13: `type` goes into `find`, and the focus is on `next` since step 12. No keyboard does that. A press on the field before it would mend it.
- `done_by_enter`, steps 1 and 16: `held` is false after `tab`, and rule 12 has a range held at once then.
- `a2ui/README.md`, "Patterns", 5: what is too long to be looked for is "looked for as an empty one", and `email` "like any other". The original does neither for `email`. No case has it.
- Nothing says what a value is that data doesn't say any more, where an empty text can't be shown: 262 has it as one that is made without, and `holds` in the cases of a `date_field` keeps what there was for an empty text that is said. Both are done here, so whoever reads data has to know the one from the other.
- What an app says from inside of `on_change`: as the app's, or as a part of what the person did (275)?

**None of this has run on a device or an emulator.** The tests ran on a JVM, with fingers and keys that they made up. TalkBack wasn't tried.

## 2026-12-30, the fourteenth round of the catalogue

A small round that closes: what was open after the thirteenth, and what an app needs that draws a component in a scene of its own. No new component. All 215 cases of the stage, 64 pages, 68 cases of `shown_as.json`, 95 sequences of A2UI with 379 steps, 94 calls and 80 patterns pass.

It is built from `../catalogue/next` until that is in place of `../catalogue`: `-Parxenal.catalogue=../catalogue/next`. Without that it doesn't compile, as the new options come from there.

### What breaks

| Before | Now |
| --- | --- |
| Options by the order of their parameters: `ArxDialOptions`, `ArxRadialOptions`, `ArxCardHandOptions`, `ArxColorPickerOptions`, `ArxTransportOptions`, `ArxMixerStripOptions`, and everything that has `disabledParts` | Have new ones in between, and so have their composables. By name nothing changes |
| A class of your own that is an `ArxPartsOptions` | Needs `markedPart` and `markedPartHeld` |
| Sizes were fractions of a dp, such as a column of 353.2 on 390 | Each is whole by itself: 354. Letters as well, and nothing that is there is thinner than 1 dp. So a page can be a dp or two higher or lower than it was. On a screen that is 466 wide nothing changes |
| A long name in a ring of colours ended with three dots | It isn't written. First it gets smaller, then two lines. Who hears it has all of it |
| The colour in the middle of a small ring was a little larger | It begins 40 further in than the arcs, which are 12 wide at any size |
| `setView()` of an `ArxPianoRoll` moved it under a finger | While a finger moves the view it waits until that lifts, and only the last one counts. The notes don't wait |
| A tempo between 0 and 1 without words of the app's | Is 1 |
| A finger went on with what was left of a component when its part went dim, or came back to it | It goes on only with the other one of two values that it had. With none left it is lost until it comes down anew |
| `Registry.onChange` was called, and `seq` rose, each time that the focus moved | Only where others can see that, which is in a list that says which item has it |
| In `:arxenal-a2ui`: what a person did and what was drawn after it had one sum for patterns | Each has all of `patternsWork` |

### New

- `letsThrough` of an `ArxDial`, an `ArxRadial` and an `ArxCardHand`: a finger beside what is drawn is for what lies behind it.
- `markedPart` and `markedPartHeld` of everything with `disabledParts`, and `setMarkedPart()` of their states.
- `emptyMiddle` of an `ArxColorPicker`.
- `tempoUnit` of an `ArxTransport` and `levelUnit` of an `ArxMixerStrip`.
- `ArxCatalogue`: `VERSION`, `most`, and a constant for each kind of list, such as `CARD_HAND_MOST`. `ShownAs.version` is the same number.

### What was wrong, and isn't any more

- A momentary `ArxCell` that couldn't be pressed told an app with `onHold` that a finger held it. And one that was held when it was made so stayed held until the finger lifted.
- After the words of a tempo were taken away from the state, `tempo` still said 0 where the screen said 1.

### Where this differs from the original or the catalogue

- **To its edge** a ring that lets others through is there. The original has it a little beyond that, in the corners of its box. The catalogue says the edge.
- **What a mixer strip is made of has no mark of its own either** while a part of it is marked. In the original each of them still draws that of the stage's dial.
- **The end of a stage of an envelope** whose time goes dim under a finger: that goes on with the level, as the catalogue has it for a finger that is for two values. In the original it does nothing more, as the level has another place of the dial.
- What waits for a finger is said to the state of a control that is taken away, as before: the state is the app's.
- A size is whole in dp and not in pixels, so on a screen with 2.6 pixels for one a line can still lie between two.

### For the catalogue

- Settled there since: `told` has the `on_press` of `next` in the three cases that lacked it, and the test here leaves nothing out any more. README.md says that a component is scrolled into view before a finger comes down. And the ring of a dial with `lets_through` ends at its edge in the original, too, as here.
- `marked_part` of a ring on a tiny screen: saturation, light and alpha all have the mark around the one number in its middle, whichever that is of.

**None of this has run on a device or an emulator.** The tests ran on a JVM, with fingers and a mouse that they made up. TalkBack wasn't tried.

## 2026-12-30, the thirteenth round of the catalogue

No new component. An app's own words for each part of a control, parts that can't be changed one by one, a stage without a dial and one that is a part of a page, one rule for a finger that is ahead of the app, and an end to the work that an agent's patterns can make.

It is built from `../catalogue/next` until that is in place of `../catalogue`: `-Parxenal.catalogue=../catalogue/next`. Without that it doesn't compile, as the words `only_from` and `only_to` are new. All 199 cases of the stage, 63 pages, 66 cases of `shown_as.json`, 93 sequences of A2UI with 375 steps, 94 calls and 80 patterns pass.

### What breaks

| Before | Now |
| --- | --- |
| `Affordance.says` is a `String`, empty for none | A `String?`. Null: write the number. `""`: the app has words and none for this value, so write nothing, or that it isn't known. A document has `"says": ""` for the second |
| While a finger drags something, what the app says of it is so at once | It waits until the finger is up. Only the last of it counts, and nothing that was said before the app was told of something newer. A value that is read back right after it was set in the middle of a drag is that of the finger |
| An app that set other notes ended the drag in an `ArxPianoRoll` | They wait as well |
| `whyDisabled` of one that was disabled by itself without a reason was empty | It is that of what it is in, if that is disabled for one |
| Words out of data count for a value within a ten-thousandth | Within a millionth, or 0.000001 below 1. An empty list says that there are words and none yet, and isn't none |
| A class of your own that is an `ArxRangeOptions` | Needs `onlySays` |
| Options by the order of their parameters: `ArxSliderOptions`, `ArxFaderOptions`, `ArxDialOptions`, `ArxNumberOptions`, `ArxMixerStripOptions`, `ArxTransportOptions`, `ArxCellOptions` | Have new ones in between. By name nothing changes |
| A row of a wheel or a time picker counted when the system took the finger away | It goes back to what it was, as decided long ago (102) |
| TalkBack heard no reason of what can't be used | It says that after the value |
| In `:arxenal-math`: `EnvelopeStage` with a time or none | `place` goes before `time`, and what asks whether a stage lasts has to ask `lasts` |
| In `:arxenal-a2ui`: a button of the basic catalog that is only an icon has `tone` | It has none. `and` and `or` need a list. `a{5000}` is one step too many, as the one for its end counts |

### What an app wants to add

- On a phone or a tablet that nothing is connected to: `ArxStage(dial = DialKind.None)`. Without it a mark shows after a touch, as before.
- For one control in a page that the app draws itself: `ArxStage(partOfPage = true)`. Without it a stage that is lower than 128 dp has the layout for tiny screens, as before.

### New

- `onlySays` of an `ArxSlider`, an `ArxFader`, an `ArxDial` and an `ArxNumber`, on the options and the states. `lowSays` and `highSays` of an `ArxRangeSlider`, and `words` of its state; `amountSays` of an `ArxCell`; `levelSays` and `panSays` of an `ArxMixerStrip`; `tempoSays` of an `ArxTransport`; `says` of an `XyTarget`, and `setSays()`;
  `timeSays` and `levelSays` of an `EnvelopeStage`, and `setTimeSays()` and `setLevelSays()`. `WordsFor` and `sameValue()` in `:arxenal-math`.
- `place`, `steps`, `defaultPlace` and `levelSteps` of an `EnvelopeStage`. `onChange` of an `ArxEnvelope` says `place` for that part. `Envelopes.wayOf()`, `levelWay()` and `placeText()`.
- `levelSteps`, `panMin`, `panMax`, `panStep` and `panMiddle` of an `ArxMixerStrip`.
- `disabledParts` of eleven components and their states, with `DisabledPart`, `ArxPartsOptions` and `ArxPartsState`.
- `dial` and `partOfPage` of an `ArxStage` and an `ArxA2uiSurface`, `DialKind`, `Stage.dial`, `Stage.marksFocus`, and `page` of `Metrics`.
- `ShownAs`: which component a device may draw for a control, or for several that are one.
- `patternSteps`, `patternWork` and `patternsWork` of `A2uiLimits`.
- In the demo "Remote" and "PartOfPage".

### What was wrong, and isn't any more

- **A control that goes while a finger is on it**, as where an app puts a dial in place of a fader. Compose ends such a finger as if it had lifted, before anybody knows that the control goes. So a time picker told its app another time then, and a fader that is sprung told it that it went back. Now the finger is lost, once all of
  that is done: what is gone tells nobody, but for the end of a note or a touch (118). Nothing crashed before either, as far as the tests here see. The same goes for a finger that the system takes away.
- A drag whose first move was exactly as long as Android's least for one went to the page, and not to what it began on.
- A card without a code that lies face down was a place for a card. It has a back, and is "a card, face down".
- What a person changed in a list of an agent was kept by the place where it showed, and went to the wrong one if one before it came later. It is kept by the place in what the agent wrote, and what a person added by itself.
- What was told to an agent as a fault, and then went by what somebody typed, was told again once the agent changed that. And of a component that is only there because of what was typed the agent heard what was wrong in it. Both said something of what was typed.
- Two quotes in the format of a date, and then others.
- The mark of the dial was cut at the edge of a stage. Where there is no room for it beside a control it lies on the edge of that.
- The ring of a colour picker is a little smaller, so that its handle lies inside with its mark.
- What an `ArxReading` says of its past is rounded to its step, as its value was already.

### Where this differs from the original or the catalogue

- **What waits for a finger is said to the state of a control that is taken away.** The catalogue has it done to nobody. Here the state is the app's, and may be shown again: it reads there what it said last. Nobody is told.
- **The amount of a pad goes by the hand from the first step on**, as the catalogue says that who moved nothing has nothing. The original has it from the moment that the pad is held.
- The dial passes by "Tap" of an `ArxTransport` whose tempo can't be changed. In the original it stops there, and a press does nothing.
- The parts of a loop are `loop-from` and `loop-to`, as their ids end. The original looks for `loop_from`.
- With one way of a square of colours dim, what is taken hold of is the other way. The original takes the hue.
- The disc in the middle of a ring of hues lies all of the 52 further in that the catalogue has, as much less as the ring is small. The original keeps 12 of these as they are.
- **On Ink** the mark on the edge of a control lies inside of its outline, on a dark line of its own, as white on white is nothing. And what is dim there has short lines across it where it is a thin line itself.
- What is dim is one layer that is seen through, so no seams show in it, and a bar shows faintly behind the handle of a range that is dim.
- A tempo with the app's words can begin at 0 or below. Without them it begins at 1 at least.
- The sizes of a part of a page are those of the window that it is in. It has no insets.
- **How patterns are counted:** what a person does and what is drawn after it have one sum together. What a field asks while somebody types has one of its own each time. A class counts as many as it has parts, and in the original a quarter of that.
- Nobody is warned of a stage that says `DialKind.None` on a device with a crown.

### For the catalogue

- That a mark on the edge of a control isn't seen on a skin of one bit, and that a line of one or two pixels that is dim there looks as before, or is gone.
- How a control that is taken away under a finger ends, and one whose finger the system takes away: no case has either, nor a drag with a mouse.
- Which words a transport takes for the ends of its loop.
- Whether what a person does and what is drawn after it have one sum for patterns or two.
- What a cell that is `momentary` does with `on` as a part that is dim. Here it can't be pressed then.
- From where on a tempo may begin. The case has 0, and the option doesn't say what is too low.

**None of this has run on a device or an emulator.** The tests ran on a JVM, with fingers and a mouse that they made up. TalkBack wasn't tried: what it is given was read.

## 2026-12-29, an agent's surfaces

`:arxenal-a2ui` is new. It takes messages of A2UI 1.0 and draws their surfaces with the kit's components, by `../catalogue/a2ui`: README.md, "An agent's surfaces". Nothing else that is there breaks, and an app that doesn't take the module has nothing of it.

### New

- In `:arxenal-a2ui`: `A2uiRenderer`, `A2uiSurface`, `A2uiLimits`, `ArxA2uiSurface`, `ArxA2uiContent` and `rememberA2uiStage`.
- `stage.show(one, askedFor = false)` and `askedFor` of `ArxFromData`: it opens and nobody asked for that, so the first press of the dial after it only shows where the dial is. Turning ends that.
- For data: `called`, what a component is called to others and to a screen reader, `ref`, what `about` and `list` name it by if that isn't its id, and `validate: true` with `Blueprint.of(validate = )`, which judges a text. `pages` of `ArxFromData`.
- In data `20.0` and `2e1` are whole numbers as well, and one that is too large is the largest. Until now `Blueprint.of()` refused them.
- In the demo the example "Agent": paste messages, and see the surface and what goes back.

### Where this differs from the web

All 77 cases come out the same. The web's code was read, as the contract left the questions below.

- **It comes in two parts**, as a stage is an argument here: the renderer keeps surfaces as objects, and `ArxA2uiSurface` takes one of them and not its id.
- **What a component tells is a `Float`.** In the data and to the agent it is written as short as that is, `447.74423`, and never as `447.7442321777344`, which is what a `Double` makes of it.
- **Whether a person asked for what opens** is said for each thing that opens, and not for the whole stage until somebody does something. So nothing has to be reset by every touch.
- **A pattern has 5000 steps with all that looks ahead in it.** The web counts each look ahead by itself, so there 23 of 4000 steps fit into 256 letters. A count in a count of nothing, `(?:(?:(?:){5000}){5000}){5000}`, ends here at once.
- **Something wrong that the agent was told of stays told** while it goes by what a person typed. The web forgets it then, and tells it again.
- **A secret is none from the first moment.** If a field makes a place in the data secret, all is put together once more, so that what stands before the field on the page doesn't have it either.
- **A number of a thing in a list isn't given again** either after a surface had more than 1000 lists. The web begins at 1 again there.
- **What isn't English** is written as Java and ICU have it, which can differ from a browser in a space or a sign.
- The order of names in an object that becomes a text is the one that it came in. JavaScript puts names that are numbers first.

### What the contract leaves open

For `../catalogue/a2ui`. What was done here is in brackets.

- `renderer.json` has the word `no_sound` twice, with the same words. (Nothing: the last one counts.)
- `renderer.json` has only those of A2UI's icons that the kit has one for. That `mail`, `send` and 21 others are names as well, and `rocket` isn't, stands nowhere. (The web's list.)
- What a message can have besides its id, and what `@accessibility` and `@metadata` can have in them of which type, is only in A2UI's own schemas. (As the web.)
- In the case `buttons` an `icon_button` has `tone: neutral`. The kit's `icon_button` has no `tone`. (It is given, and left out when it is drawn.)
- That a surface is one page for its stage, whatever becomes of the root, stands nowhere, and `a_root_that_is_no_page` needs it: by "Which component is which" a card that becomes a list would be another page with another key. (`page = surface.id`.)
- "with `chosen` for every list", but where none is chosen the cases leave it out, as they do with `selected`. (Both count as the same.)
- The `message` of a check is a plain text and no path, and which word each type gets when it is wrong has to be guessed for a list of whole numbers, points of a scale and rows. (As the web.)
- "What is wrong in a list leaves that one out" is so for records. A list of numbers with a text in it isn't taken at all. (As the web.)
- Whether a list of more than `errors` things that can't be shown is told by and by. (Never, as on the web.)
- `updateDataModel` without a path can make all of the data a number, and then that goes along, which A2UI's schema doesn't allow. (As the web.)
- Which letters `formatDate` knows. (Those of the web, and all others stay as they are.)
- `about` can name a component that has no id of its own for others, such as a text. (By its key in A2UI: `ref`.)
- Whether turning the dial ends what `a_dialog_nobody_asked_for` says of a press. (Yes, as on the web.)

## 2026-12-29, the twelfth round of the catalogue: the prefix is `Arx`

Everything that began with `Kit` begins with `Arx`. Nothing else is new, and the old names are gone. `../docs/name.md` has all of it.

| Before | Now |
| --- | --- |
| `KitSlider`, `KitSliderOptions`, `KitSliderState` and all others | `ArxSlider`, `ArxSliderOptions`, `ArxSliderState` |
| `rememberKitSliderState()` | `rememberArxSliderState()` |

`net.arxenal`, `:arxenal`, `:arxenal-math` and the resources `arxenal_…` are as they were. In an app a search for `\bKit(?=[A-Z])` and `rememberKit` finds what has to change.

## 2026-12-29, the eleventh round of the catalogue

It is built from `../catalogue/next` until that is in place of `../catalogue`: `-Parxenal.catalogue=../catalogue/next`.

### What breaks

| Before | Now |
| --- | --- |
| The interface `KitReading`, for all that has `reads` | `KitReads`. `KitReading` is a component now. The class `ReadingState` of what sensors say is `MeasuredState` |
| `when (kind)` over `Kind` | Needs `Kind.Reading` |
| `value` of `KitSliderOptions`, `KitNumberOptions` and `KitStepperOptions` is a `Float`, and `on` of `KitToggleOptions` a `Boolean` | `Float?` and `Boolean?`: null is one that nobody knows. Left out they are as before. On the states they aren't null, and `known` says which it is |
| `onChange` of a `KitStepper` is given a `Float` | A `Float?`: null if somebody took another unit while nobody knows the value |
| `Affordance.on` is always how a toggle is | Not while `unknown` is true. A document has no `on` then |
| `value` of a `ChartPoint` is a `Float`, and the values of a sparkline a `List<Float>` | `Float?` and `List<Float?>`. A `List<Float>` can still be handed in |
| `reads` of a chart leaves out what isn't a number | It says how many weren't known, and that the last one isn't if that is one of them |
| A first value that isn't a number is the lowest one | Nobody knows it |
| Only a `KitCard` itself is disabled by `enabled = false` | So is all that is in it. `enabled` and `whyDisabled` of a component say what comes of both |
| A control in the hand sets a fader that a dialog, or the list of a select, covers | It doesn't, and has to take hold again after that |
| A control that comes to the step of a value between two steps can set it to that step | It has the value and sets nothing |
| A finger on a fader that nobody knew the value of changes over to the hollow cap after its first move | It drags the value until it lifts |
| A note made longer near the end of a `KitPianoRoll` can begin earlier | It stays where it begins and gets as long as there is room |
| A class of your own that is a `KitRangeOptions` | Needs `mustReach` |
| `KitSparkline` by the order of its parameters | Has `leastStep` before `state` |
| In `:arxenal-math`: `Series.Summary` has four values, `Pickup.lies(before, at)` | `holes` and `endsInAHole` as well, and `Pickup.lies(before, way, at, value)` |

### New

- `KitReading`, a value that others get and can do nothing with, and `KitMarquee`, words that go by.
- `series` and `ownScales` of `KitLineChart`, `setSeries()` of its state, and `ChartSeries`. `leastStep` of `KitLineChart`, `KitSparkline` and `KitReading`.
- `known`, `setUnknown()` and `reads` of the states of `KitSlider`, `KitNumber`, `KitStepper` and `KitToggle`.
- `mustReach` of everything with `KitRangeOptions`, of `KitStepper` and of `KitMixerStrip`, on the options and the states. `Affordance.mustReach` and `Affordance.text`.
- In `:arxenal-math`: `Series.spanOf`, `piecesOf`, `newest` and `strokes`, `Marquees.goneBy`, and `Pickup.sets`.

### Where this differs from the original

The original was read for this, and not run.

- **The text of a reading is rounded to its `step`, as the number that others get is.** The original writes 21.3 with a step of 0.5 as 21.3, and tells others 21.5.
- **What is disabled by itself without a reason has that of the card that it is in**, as decision 148 has it. In the original it has none then.
- **The beginning of a note stays also where it is no whole millionth**, such as a third of a beat. The original rounds it when several are changed at once, and then takes the longer note for one that was moved.
- A marquee looks at the clock for each picture of the screen, and not thirty times in a second.
- What is said together with a card that can be used again counts as said before that, as with a single component.

## 2026-12-29, the kit is called Arxenal

| Before | Now |
| --- | --- |
| `project(":kit")`, `project(":kit-math")` | `project(":arxenal")`, `project(":arxenal-math")` |
| `import dev.kit...`, `import dev.kit.math...` | `import net.arxenal...`, `import net.arxenal.math...` |
| The resources `kit_word_...`, `kit_reason_...` | `arxenal_word_...`, `arxenal_reason_...`: rename those that your app translates or replaces |
| `-Pkit.catalogue`, `-Pkit.fuzz.seed`, `-Pkit.fuzz.steps` | `-Parxenal.catalogue`, `-Parxenal.fuzz.seed`, `-Parxenal.fuzz.steps` |
| The demo is `dev.kit.demo` | `net.arxenal.demo`, which is another app to a phone |

Composables and types keep their prefix, such as `KitSlider`. All of it is in `../docs/name.md`.

## 2026-12-29, the tenth round of the catalogue

### What breaks

| Before | Now |
| --- | --- |
| `value` of `KitFaderOptions` and `KitDialOptions` and `level` of `KitMixerStripOptions` are a `Float` | `Float?`: null is a value that nobody knows. Left out it is 0, as before. On the states they stay a `Float`, the lowest one while nobody knows it, and `known` says which it is |
| `Affordance.value` is always the value of a range | Not while `unknown` is true. In a document `value`, and `at`, are null then |
| `Pickup(at, has)`, `way(way, value)` and `Pickup.moved(before, way, to, value)` in `:kit-math` | `Pickup` is only made by `moved()` and `lies()`, which take how it takes hold. `means` is the value that it sets |
| A control in the hand sets the value of a fader that is disabled or hidden | It doesn't, and has to be moved again after that |
| A wheel with 102 to 256 is `Kind.List` | `Kind.Choice`, with all of them |
| `Operation.Choose("")` on `back` is `Unsupported` | `BadArguments`, as on every other action |
| A note of a `KitPianoRoll` that is shorter than `snap` gets as long as that | It stays as it is, and so does one that begins between two |
| A card that was face down and is turned up in another order keeps its id | It gets a new one, as all do that lie face down or did. Face-up cards that move leave the ids of the others alone |
| A skin that lacks `held_fill` or `near_area` is read | It isn't. An error says which skin lacks what |

### New

- `takesHold` of `KitFader`, `KitDial` and `KitMixerStrip`, on the options and the states: `TakesHold.Pickup`, `Jump` and `Scaled`.
- `known` and `setUnknown()` of their states, and `Affordance.unknown`.
- `DocumentGroup` and `About.groups`: the sections of a page.
- `rowGap` of a `KitStepSequencer`.
- The tools of a piano roll are named across from its label while the dial is on them. `kit_word_roll_several` is the word for the first, also to a screen reader.

## 2026-12-29, the ninth round of the catalogue

### What breaks

| Before | Now |
| --- | --- |
| `Affordance.togetherLabel` | Is gone. `together` has the id of what several are of, and that has the label |
| Segmented buttons, radio buttons, tabs, a bottom bar, a drawer, a wheel, the unit of a stepper, the wheels of a date and those of a scale are `Kind.List` | They are `Kind.Choice`, with `options`, `selected` and maybe `default` in the document in place of `items` and `focused_index`. `when (kind)` needs one more branch |
| `when (operation)` over `Operation` | Needs `Operation.Choose` |
| `marks` of a range beside its state in the document | In its state, each with its value, its step and its word, 16 at the most |
| `Anywhere.faderCaps` | `Ground.faderCaps`, as each ground has its own. `Ground` has `cards`, and `CellLook` has `ring`: name what you give |
| A skin that an older `kit-skin` made | Lacks these, and reading it says so: make it again |
| A class of your own that is a `KitRangeOptions` | Needs `passing` |
| `KitPianoRoll` and its options by the order of their parameters | Have many more of them, in the order of the catalogue |
| What a `KitPianoRoll` keeps over a restart | Has another form. What an older version saved is dropped |
| The question of a click on a `KitHoldToConfirm` or a `KitSlideToConfirm` is only a button for screen readers | It is a second place of the dial, drawn below, and the dial is on it. It goes when the dial leaves it. `asks` of a `KitReadFirstState` is gone, as that never asked |
| A tap beside all controls does nothing on a `KitHoldToConfirm` where the dial only turns | It asks, and the next one confirms |
| A finger that slides off a button and lifts elsewhere has pressed it, or presses what it lifts on | It presses nothing. One that only wobbles presses what it came down on |
| A fader or dial that is `sprung` goes back to the step nearest to its default | To exactly the default |
| `value` and where the control is, handed in together, can make the control go past the value | The value stands, and the control begins there |
| What is deleted tells nothing more | A note that sounds and a pad that is held are told to end, right after that. The callback is the last one that you gave |
| `KitKeypad(secret = true)` takes `Select` without an option as a press of the key that the dial is on | It is `UnknownOption`, as that would tell which key it is |

### New

- 7 components. Playing: `KitNoteLanes`, `KitMpeKeys`. Surfaces: `KitXyField`, `KitXyzSurface`. Cards: `KitPlayingCard`, `KitCardHand`, `KitCardPile`.
- `KitPianoRoll` is an editor: several notes at once, drawing, splitting and removing, velocities, a loop, and a closer view both ways. `onEdit` has all that a hand did as one `RollEdit`.
- `resetTo` and `reset()` of switches and choices, `passing` of ranges and switches. Others get them as `default` and `passing`.
- `KitCell(momentary = , width = , height = )`, `useHold()` and `resetAmount()` of its state, marks on the way of its amount, a `width` of a `KitChip` and a `gap` of a `KitStepSequencer`.
- `Stage.click()`, for what has only a click. `setValueAndControl()` and `onControl` of what has a control in the hand.
- `Finger`, for what comes from a surface that isn't this screen. Its `pressure` is null while nobody knows it.
- In `:kit-math`: `Board`, `Mpe`, `Decks`, `CardFace`, `Suit` and `Travel.rest()`.

### Changed

- From between two steps, a turn goes to the next one on that side. It went one further.

## 2026-12-29, the sixth, seventh and eighth round of the catalogue

### What breaks

| Before | Now |
| --- | --- |
| `Affordance(…)`, `Operation.Set(value, option)`, `Ground(…)`, `Anywhere(…)` by the order of their parameters | Have more of them. `Operation.Set` ends with `at`. Name what you give |
| `KitSlider`, `KitDial`, `KitNumber` and `KitTransport` by the order of what comes after the modifier | Have the order of the catalogue. `KitTransport` takes its callbacks by name, but for `onPlay` at the end |
| What a `KitTransport` and a `KitNowPlaying` keep over a restart | Has another form. What an older version saved is dropped |
| A list, a wheel and a time picker go on after a fling | They stay at the row nearest to where the finger let go |
| `stage.pressDown()`, a while, `stage.pressUp()` confirms what is held | Only what is known to have been held counts. Hand in when that was, `pressDown(at)` and `pressUp(at)`, or keep the ring drawn meanwhile |
| A click of TalkBack on what has to be held refuses | It asks, and "Confirm: …" beside it does it |
| `KitLevelMeterOptions.peak` and `KitLevelMeterState.set(peak = )` are a `Float` | `Float?`: null is none |
| What nobody named has an empty label for others | It is called Button, Switch, Value or Choices |
| `step` in the document of a range | Is only there without a scale. With one there are `steps` and `at` in its place |
| `KitDatePicker` is three lists for others | An action with the whole date, too, which alone says `changed` and `now` |
| `KitToast(text, …)` with an id made from its action | Has an `id`, which is best given if its action changes |
| Two things open at once, the second with ids such as `ok-2` | What closes gives its ids up at once, so `ok` again |
| Ids with more than 64 letters, cut | Cut after 55, and then eight digits for all of it |
| `Stage.focus()` returns nothing | Whether the dial is there and can use it. What let go before may have changed that |
| A skin that an older `kit-skin` made | Lacks the colours of faders, pads, keys and knobs, and reading it says so: make it again |
| A skin of any depth | At most 32 things within each other |
| A number has the digits that a `Float` happens to have at its step, up to seven | It has as many as its step, or as many as it takes on a scale. Large whole numbers keep all of theirs. Whether there is a space before a unit goes by the unit |

- What is disabled, hidden or covered ends holds, drags and slides also under a finger, and closes what it opened.
- What isn't a number is refused everywhere, and is the lowest value if it comes first. A scale whose end isn't one is the usual scale.
- A key that something of the app's own had no use for isn't the dial's any more while that has the focus. Tab stays in what is open.
- A digit that is held down goes into a keypad, a PIN pad and a code only once.
- A stage is laid out from left to right wherever it is.
- Nobody can count the letters of a secret: `KitSecretField` changes nothing for others while somebody types, a screen reader is always told as many dots, `now` isn't written out, and what
  the eye shows hides by itself. `KitKeypad(secret = true)` doesn't say where the dial is.

### New

- 16 components. Values: `KitFader`, `KitCell`, `KitCellGrid`. Shaping: `KitEnvelope`, `KitWaveform`, `KitScope`, `KitSpectrum`. Playing: `KitKeys`, `KitStepSequencer`, `KitPianoRoll`,
  `KitClipGrid`, `KitScaleChooser`. Mixing: `KitMixerStrip`, `KitStereoMeter`. Notes and messages: `KitNoteField`, `KitMidiMonitor`.
- `KitTransport` has what a sequencer has: stop, record, loop, metronome, tempo, position and the ends of the loop.
- Ranges have a `scale`, `steps`, `marks`, `says`, `defaultValue` and `fill`: `KitRangeOptions`. `setAt()`, `reset()`, `marks` and `says` on their states. `KitDial(endless = )`, and `sprung`,
  `pickup` and `controlAt()` of a fader and a dial.
- `learning` on every control, and `assign()` and `assigned` on every state.
- `KitOwn`, `KitOwnState` and `KitDrawing`, for a component of an app's own.
- `Affordance` has `says`, `steps`, `at`, `scale`, `marks`, `default`, `sprung`, `held`, `control`, `together`, `togetherLabel`, `learning` and `assigned`. `Registry.answer()` says where a nudge
  led.
- `KitLevels`, with the scale and the colours of levels of sound.
- `reads` of `KitProgress`, `KitProgressRing` and `KitGauge`.
- In `:kit-math`: `RangeScale`, `Mark`, `Travel`, `Pickup`, `Music`, `Mode`, `Taps`, `NoteParts`, `EnvelopeStage`, `Envelopes`, `WaveShape`, `Waves`, `Colour.mix()` and `Colour.readable()`.
- `fittedId()`.

### Mended

- `KitWheel`, `KitTimePicker`, `KitCalendar`, `KitRow`, `KitRangeSlider` and eight others that are made from data with `keepsChanges = true` take another value that the data says later.
- Going from one text field to the next with the keyboard open keeps the keyboard.
- What an input method composes in a `KitHexField` or a `KitCodeField` was written twice.
- The switches of a `KitTree` with long ids had the same one.
- The dial stays within a text that the app makes shorter.

## 2026-12-29, the first time on Android itself

The demo ran in an emulator for the first time. Nothing of the kit did before: it stopped before its first picture.

### New

- `KitStage(insetLeft = , insetRight = )` and `Metrics.insetLeft` and `insetRight`, for a cutout in landscape. What covers the stage covers that, too.

### Changed

- It starts. Android doesn't take an expression that a JVM takes, and the words needed one.
- No letter is lost when somebody types fast. The text field of the system was set back to what the app had had a moment before.
- The search of a `KitComboBox` can be typed into with the keyboard of the system.
- What is in a `KitSecretField` was told to every accessibility service in plain letters while somebody typed it. Now it gets as many dots, unless the
  eye shows the text.
- What somebody types into is scrolled to above the keyboard, if `insetBottom` has it.
- A tap just beside a control smaller than 48 dp is for it, as Compose means it to be. It was thrown away.
- With large letters, values are drawn smaller and not cut: the heading of a `KitCompass`, a `KitBarometer`, the month of a `KitCalendar`, since when a
  `KitPresence` is. The words below a `KitWind`, `KitLevel` and `KitAttitude` take up to four lines.
- `KitNowPlaying` in landscape has its time below the buttons, and not under them.
- On a device that writes from right to left, -3 isn't 3- any more, nor `1:24 / 3:50` the other way around.

## 2026-12-28, the fifth round of the catalogue

### New

- 30 components. Motion and orientation: `KitLevel`, `KitAttitude`, `KitCompass`, `KitAxes`. Air and weather: `KitThermometer`, `KitHygrometer`,
  `KitBarometer`, `KitAltimeter`, `KitAirQuality`, `KitLightLevel`, `KitWind`. Power and place: `KitBattery`, `KitPowerMeter`, `KitPosition`. Near and
  far: `KitDistance`, `KitPresence`, `KitTank`, `KitScale`. Body: `KitPulse`. Dates and times: `KitClock`, `KitWeekdays`, `KitDatePicker`. Charts and
  more to show: `KitDonut`, `KitUsageBar`, `KitStatusDot`. Choosing and moving: `KitPad`, `KitReorderList`, `KitPager`, `KitBottomBar`, `KitDrawer`.
- What sensors say has `KitSensorOptions` and `KitSensorState` in common: `age` and `reads`. `Zone`, and `Zones` with the defaults.
- `KitSignal(label = , known = , showsDbm = , noneAt = , bestAt = )` and `reads`. `KitWheel(ids = )`, for words that are translated.
- `WheelLook.fading`, the colours of the rows beside the window of a wheel. `Icons.bolt`.
- In `:kit-math`: `Measures`, `Quantity`, `MeasuredUnit` and the units by name, `Air`, `Orientation`, `Places`, `Clocks`. `Net.signalShare()` takes the
  ends of its scale, and `DateOrder.parts` is public.

### Changed

| Before | Now |
| --- | --- |
| `KitSlideToConfirm` is confirmed by a press at its end, or by letting go there | It is confirmed by reaching its end, by a finger, a dial or a screen reader. A finger that goes back after that has confirmed it |
| `WheelLook(window, next, farthest)` | Has `fading`, too. A skin that was made with an older `kit-skin` lacks it, and reading it says so: make it again |
| `Select` on segmented controls, radio groups, tabs and swatches without choices is `UnknownOption` | `NoEffect` |
| `Confirm` on `back` without a key is `Unsupported` | `BadArguments` |
| `KitWheelOptions` | Ends with `ids` |

- A `KitTagField` that gets fewer tags from the app has the dial on the place for another one, and taking away the last tag of a required one gives the
  page another key, as every other tag does.
- A `KitReadFirst` that is made anew gives its page another key, also with the same id: an old yes isn't one for another text.
- What `KitFromData` makes is known by its `id`, or by its kind and its place among those of its kind, and never by its words. A button whose label
  changes is still the same one, and keeps its id for others.
- What has a label without any letter that an id can have gets the id that it would have without a label, such as `time`, and not `control`.

## 2026-12-28, the fourth round of the catalogue

### New

- 25 components. For what can't be undone: `KitHoldToConfirm`, `KitSlideToConfirm`, `KitReadFirst`. Dates and lengths of time:
  `KitDateField`, `KitDateRange`, `KitDurationField`, `KitCountdown`, `KitStopwatch`. Charts: `KitLineChart`, `KitBarChart`,
  `KitLevelMeter`, `KitRangeBar`. More to show: `KitQrCode`, `KitLogView`, `KitKeyValues`, `KitCodeBlock`, `KitBadgeRow`,
  `KitStepProgress`. More to choose with: `KitTree`, `KitTransferList`, `KitTagField`, `KitComboBox`, `KitStepper`, `KitPinPad`.
  Colour: `KitGradientField`.
- `Operation.Confirm`, `Affordance.confirm` and `Affordance.readFirst`.
- `Stage.pressDown()`, `Stage.pressUp()` and `Stage.clock`.
- `KitStat(trend = )`, `KitSparkline(label = , marked = , step = , unit = )` with `mark()`, and `KitEmpty(action = , onAction = )`.
- `reads` on the state of what only shows something: `KitReading`.
- `Fonts.mono`, for `KitCodeBlock`.
- In `:kit-math`: `Dates`, `Lengths`, `Series`, `Units`, `Gradient`, `Qr`, and the parts of the new fields. `Parts.same()`.

### Changed

| Before | Now |
| --- | --- |
| `when` over `Operation` | Also `Confirm` |
| `Ground` and `Anywhere` | Have more: `Ground.wheel` and `areas`, `Anywhere.focusGlow`, `thumbShade` and `tabShine`. A skin that was made with an older `kit-skin` lacks them, and reading it says so: make it again. |
| `Select` on a wheel or a radial menu without items is `Done` or `UnknownOption` | `NoEffect` |
| A rating without a label is called nothing | "Rating", as a word of the kit |
| The cross of an alert without a title is "Close " | "Close" |
| An accordion is a switch to a screen reader | A button that is "open" or "closed" |

- **What is typed into a field for text isn't held any more.** The dial goes along with each letter. A press then holds, as everywhere,
  and the next one is done with it. On a real keyboard Return is done with it at once, and Space is a letter while somebody writes.
- Typing doesn't show the mark of the dial by itself in a field that holds nothing.
- A stat reads out "4.5 h" with a space, as it does for other numbers.
- `KitFromData(keepsChanges = true)` takes a value from the data if that says another than before.
- An alert or a `read_first` that is made from data stays the same one when its words change. It was made anew.
- Capitals on a tiny screen are 7 high, as the catalogue says now. They were less than 6.
- A plural of what isn't a number, such as 2^64, goes by 100.

## 2026-12-28, the third round of the catalogue

### New

- `changed` and `now` for everything with a value: `KitSegmented`, `KitToggle`, `KitCheckbox`, `KitRadio`, `KitChip`,
  `KitSlider`, `KitRangeSlider`, `KitDial`, `KitNumber`, `KitRating`, `KitRow`, `KitWheel`, `KitSelect`, `KitTimePicker`,
  `KitColorPicker`, `KitCalendar`, `KitAlphaSlider`, `KitChannels`, `KitSwatches`, `KitColorWell`. Their options are
  `KitValueOptions` and their states `KitValueState`, which fields are too.
- All words of the kit are string resources, `kit_word_...`, so that an app can translate or replace them.
- `KitCodeField` has `onChange(text, valid)`, and its state `entered`. It has the hoisted form like the other fields.
- Typing into the parts of a field with a real keyboard, and pasting: `Stage.type()`, `erase()` and `paste()`, and `refused` on
  the state of a field. A keypad and a keyboard hear a real one, too. `Typist` in `:kit-math` has the rules.
- `Skin.allFrom()` and `Skin.from()` read skins while the app runs, such as those that `kit-skin` makes.

### Changed

| Before | Now |
| --- | --- |
| `KitCodeField(value = )` only says where it starts | It is so, as in all fields. Leave it out, or give a `state`, for a field with a value of its own. |
| `KitSelectOptions.hint` is "Choose", `KitSearchFieldOptions.placeholder` is "Search" | Null: the word of the kit in the language of the app |
| `KitChooser(list = KitListOptions(id = "x"))` has a list `x-list` | It is `<id of the chooser>-list`, and in a circle `-ring`. Without an id a chooser is `chooser`. |
| `Skin`, `Ground` and `Look` | Have more colours: `Skin.anywhere`, the lines, lists, alerts and avatars of a `Ground`, and the `edge` of a `Look`. A skin of your own needs them: see `Skin.allFrom()`. |

- **What the dial was on is gone:** it stays at the number, and now the page gets another key, so what was meant for the one before
  is `Outcome.Stale`. The same for a wheel whose value is gone.
- `chosen` that is said before there are any choices counts once there are. Until then the state says -1. A wheel keeps the number.
- The list of an open select or menu closes if nothing is left in it.
- **A paste is taken whole or not at all.** Before, letters that didn't fit were left out, and what was too long was cut off. This is
  also so in the text field of the system.
- What an app says is in a field is so, also a host that isn't one or half a code. An address that can't be empty is 0.0.0.0 for an
  empty text, and what isn't text at all empties a field for text.
- `Select` without an option on a keypad or a keyboard is `UnknownOption` unless a key has the focus. It typed the first one.
- A `Nudge` that changes nothing is `NoEffect` everywhere, also all the way around, and so is a `Move` where there is nothing.
- A watch with a crown or bezel only turns whatever shape it is. It had to be round.
- On the pages for numbers of the keyboards `Email` and `Url`, what is in the last row isn't in the rows above it.
- `KitMaskField` says the length of its prefix across from its label. A network with one IPv6 address says "1 address".
- For a screen reader, play is a button that says "Play" or "Pause", no longer a switch. A busy button says so, and the arrows of a
  calendar say "Previous month" and "Next month". To others play is a toggle as before.
- `Component.label` of an alert is its title, and of a menu or card without one it is empty. What they are called to others is as it was.
- Letters on a tiny screen are 8 high, as the catalogue says. They were 10.

## 2026-12-28, the second round of the catalogue

### New

- 21 components. Addresses and networks: `KitIpv4Field`, `KitIpv6Field`, `KitPrefixField`, `KitMaskField`, `KitCidrField`,
  `KitPortField`, `KitMacField`, `KitHostField`, `KitSignal`, `KitNetworkRow`. Colour: `KitColorField`, `KitAlphaSlider`,
  `KitChannels`, `KitSwatches`, `KitColorWell`. Text and codes: `KitKeyboard`, `KitTextField`, `KitSecretField`,
  `KitSearchField`, `KitCodeField`, `KitHexField`.
- `KitColorPicker` can have saturation and alpha, and three layouts: `ColorLayout.Ring`, `Square`, `Sliders`. Its
  `onRgba` gives the whole colour, and the state has `rgba` and `setRgba`.
- The module `:kit-math`, with the packages `dev.kit.math`. `Ipv4Kind`, `Family` and `KeyLayout` are in it.
- `whyDisabled` for everything that has `enabled`. For fields `required`, `changed` and `now`, and on their state `whyNot`
  and `isValid`. Others get all of these with an affordance.
- `KitStage(systemKeyboard = )`, `Stage.newPage()`, `Stage.tappedBeside()`, and `Registry.operate(id, json)`.

### Changed

| Before | Now |
| --- | --- |
| `KitStage(dialCanPress = false)` | `KitStage(dialTurnsOnly = true)`. Left out, it is so on a round watch with a crown or a bezel. |
| `Operation.Switch(on)`, and `Invoke` for a toggle | `Operation.Flip(on)`. A flip always says which way, and the play button takes it, too. |
| `Registry.view`, `operate(view = )` | `Registry.key`, `operate(key = )` |
| `when` over `Operation` | Also `Move`, `Select`, `Focus` and `Blur` |

- **Another page is noticed only when nothing of the one before is left.** Before, another `KitPage` at the root was
  enough. Say `KitStage(page = )` or `Stage.newPage()` if something stays.
- **What a component is on is known by its id.** Lists, choices, wheels, selects, carousels, radial menus, swatches, the
  buttons of a player and of a dialog stay on what they were on when others come or go. The ids of the pages of a carousel come
  from their labels, not `page-2`.
- **A toast waits** while the one before has the focus. Only the last one waits.
- **An alert or a toast comes back** when it says something else than when it was closed.
- **`KitTimePicker` leaves the minute as it was given** until a person turns it. It was rounded to the step before.
- What is disabled or hidden while it has the focus stays `Stage.focused`. It isn't `held`, and can't be used.
- What is passed in is kept in its range: a position after the end of a song is its end.
- Typing ends when the dial or a finger goes to something else.
- A skin with colours of its own needs its own `grounds`. The functions that worked colours out are gone, as the catalogue
  has the results.
- A larger screen than the largest of the catalogue doesn't make things larger any more.

## 2026-12-28, after the review of the web kit

Nothing was published before this, so nothing old is kept.

### Names

Every composable starts with `Kit`. So does what is named after a component:

| Before | Now |
| --- | --- |
| `Slider`, `Row`, `Text`, `Card`, `List`, ... (all 54) | `KitSlider`, `KitRow`, `KitText`, `KitCard`, `KitList`, ... |
| `SliderOptions`, `SliderState`, ... | `KitSliderOptions`, `KitSliderState`, ... |
| `ListItem`, `MenuItem`, `DialogButton`, `CarouselPages`, `SkeletonShape` | `KitListItem`, `KitMenuItem`, `KitDialogButton`, `KitCarouselPages`, `KitSkeletonShape` |
| `Stage(...) { }`, `FromData`, `InAColumn`, `InARow` | `KitStage(...) { }`, `KitFromData`, `KitInAColumn`, `KitInARow` |

What several components share is called what it was: the class `Stage`, `Registry`, `Operation`, `Skin`, `Icon`, `Tone`,
`Size`, `Width`, `Choice` and so on.

### Order of parameters

`modifier` is the first one that can be left out, as Compose wants it. What a component is about comes before it and has
to be given; the rest is after it, by name. What changes for callers:

- `Page("Lamp")` is `KitPage(title = "Lamp")`. The same for the title of a card, and the label of a divider, a carousel
  and a keypad.
- `Menu("More", items)` is `KitMenu(items, label = "More")`; `TimePicker("Wake", 6, 45)` is
  `KitTimePicker(6, 45, label = "Wake")`; the colour picker is the same with its hue and lightness.
- `Accordion("A", "Text")` is `KitAccordion("A", text = "Text")`; `Spinner(Size.Large)` is `KitSpinner(size = Size.Large)`.
- A slider without a label is `KitSlider("", 40f)`, an avatar without a name `KitAvatar("", icon = ...)`, a badge that is
  a dot `KitBadge("")`.
- `KitWheel` has `onChange` last, no longer `item`.

### Values

- **A value that is passed is so**, at each composition. Before, what a person did stayed until another value was passed,
  and an app that refused a change had to call `setValue`. Now the change is undone if the app doesn't pass it on.
- **For a component that has its own value**, leave the value out: `KitSlider("Volume", state = rememberKitSliderState(40f))`.
  New for this: a second form of each component with a value, `rememberKit...State` for each, and a starting value for
  the constructor of each state class.
- These are kept when the activity is made again. So are how far a page is scrolled, the item a list is on, the page of a
  carousel, what was entered in a keypad that isn't secret, and that an alert was closed.
- `KitFromData` treats the values in the data the same way. `keepsChanges = true` is as it was.
- `KitColorPicker.onChange` gives the hue and the lightness, as a colour alone can't be passed back in.
  `KitColorPickerState.colorOf(hue, light)` makes the colour. `KitRating.onChange` gives an `Int`, as `value` is one.
- Opening an accordion that is `alone` calls `onChange(false)` of the ones that it closes.
- `flip()`, `nudge()` and `open()` do nothing on what is disabled, as they stand for a person.

### The dial

- `Stage.dialCanPress` and `KitStage(dialCanPress = )` are new. A tap beside all controls no longer presses what has the
  focus, unless this is false.
- A press with nothing in focus only shows where the dial is. It turned before, which could change a value.
- What is disabled or hidden isn't `Stage.focused` any more, and isn't `held`.
- `Stage.focus` doesn't hold what is covered, disabled or hidden.
- A button that is `loading` keeps its place for the dial.
- Tab goes from control to control. Up is more while a number is held.

### Registry

- `Registry.operate` takes a `view`, the key of the page that was meant. `Registry.view` is the one there is.
  `Outcome.Stale` (`op.stale_context`) is new, so a `when` over outcomes needs it.
- `Stage.page` and `KitStage(page = )` are new, and `rememberStage()`, which is what `KitStage` uses if it isn't given a
  stage.
- `boot` has moved from `About` to `Registry.boot`, as `operate` needs it too.
- `Operation.Set(Boolean)` is `Operation.Switch(Boolean)`. `Set` is refused for a toggle and `Switch` for a range, with
  `BadArguments`.
- `Invoke` with an option is `UnknownOption` for what has nothing to choose from. `Nudge` is `NoEffect` at the end for every
  range, not only for some.
- `operate("back")` closes what is open. It no longer only lets go of a value that is held in it.
- Ids of parts (`comfort-low`, `scene-options`) and of items are unique too, and `back` is reserved.
