# Changes

## A seventh skin, `.xlinx` (2027-01-02)

By rule 331 of `../docs/catalogue-round-2.md`. Blue on dark slate with thin borders, and dark only. `Skin.all` has it last.

## The system wins over the skin (2027-01-02)

By rule 330 of `../docs/catalogue-round-2.md`. `StageView(skins:)` uses the first that is as dark or as light as the system. `skins.fit(dark:)` and `skin.isDark` are new. A skin of your own whose page is neither dark nor light can count as light now, where it was dark to the system's own controls. With more contrast the line between the keys of a piano stays as it is:
it got weaker by it, and wasn't there at all in `ink`.

## A file of skins is looked at more closely (2027-01-01)

By rule 329 of `../docs/catalogue-round-2.md`, as on all platforms. `Skin.all(json:)`, `Skin(json:id:)` and `Skin(from:)` also refuse a number that is below 0 or too large, a word where true or false has to be, an id or a name that isn't a text, a colour that can be left out but is none, and a file whose `skins` are empty. What `arxenal-skin` writes is read as before.

## The manifest is at the root of the repository (2026-12-31)

`swift/Package.swift` is `Package.swift` now, beside `swift/`. An app that takes the package by a path names the repository and no longer its folder `swift`: `.package(path: "…/arxenal")`, and `package: "arxenal"` in its products. The products, the modules and the sources are the same.

## The eighteenth round of the catalogue (2026-12-30)

What the ports had asked of the original, none and what nobody knows for three pickers, and steps for a length of time. No component is new.

**It is made from `catalogue/next`.** Until that is in place of `catalogue/`, say `ARXENAL_CATALOGUE=<this repository>/catalogue/next` for `swift test` and `Scripts/generate.py`. Without it both go by the seventeenth round, and say that things differ. All 264 cases of the stage, 70 pages, the 28 cases of `none.json` for each of 19 fields, the 178 of `shown_as.json` for what a device is told
and the half of its 65 of what somebody enters that is the kit's pass, and so do all 111 sequences of A2UI with 479 steps. Nothing is in `missing.json` but what was: the method `obj`.

**What breaks when an app compiles:**

| | Before | Now |
| --- | --- | --- |
| `CalendarOptions`: `date` | `ArxDate` | `FieldDate?`: `.day(…)`, `.empty`, or `nil` |
| Its `onChange` and `onDone` | `(ArxDate) -> Void` | A `FieldDate` in place of it: `$0.day` |
| `value` of `ColorWellOptions` and `DatePickerOptions` | `String` | `String?`. To write one there is as before; who reads `options.value` unwraps it |

**The views compile as they were**: `ArxCalendar` with an `ArxDate` or a `Binding<ArxDate>`, `ArxColorWell` and `ArxDatePicker` with a `String` or a `Binding<String>`, and so do their callbacks. `CalendarModel.set(_:)` takes an `ArxDate` as before, and answers whether it took it.

What is different when it runs:

| | Before | Now |
| --- | --- | --- |
| **A shorter text while the dial is behind its last letter**, also right after `wasTaken(mark:)` | The dial was on the place for none, and the next press took away what was there | It is on the last part. Who went to the place for none, or to the eye of a password, stays on that, wherever it is by then. If it goes they are on the last part |
| **`value: nil` of an `ArxColorWell` and an `ArxDatePicker`, and `date: nil` of an `ArxCalendar`** | As if it were left out | **Nobody knows it.** To leave it to the component, leave it out |
| **The years of an `ArxDatePicker` without a `first` and a `last`** | A hundred before its value to a hundred after it | 1900 to 2099, whatever its value is. With only one end 200 years from that, if it lies outside of these. A date beyond them is refused, or the nearest one if it is made with it |
| Return in a prefix, a mask, bytes, two dates and a note while a part is held | A press: it let go, or went on to the second digit of a byte | A person is done with it: `onDone`, and it lets go. The dial's press is as it was |
| Return in the middle of a mask, or of a year, also in an `ArxDateField` | `onDone` with the value from before | It says "Not complete", and the part stays held |
| Bytes that somebody typed on a keyboard on the screen, and its key for done | `onChange` | `onDone` after it |
| `onChange` of an `ArxCodeField` that may be none, once a person took all of it away | `valid` was false | It is true, as `isValid` is |
| The reason for the empty text of a colour, a well, channels, an alpha and a gradient | `not_a_color`, `not_a_percentage`, `not_a_gradient` | `required` |
| Other programs: the 31st into an empty date whose `today` is in a shorter month | Some other day | The last day of that month, and the 31st again in a longer one |
| Other programs: `.invoke(option: "")` on a date on wheels and on a well | It led there, or opened the picker | None, which is refused where there may be none |
| `setUnknown()` of tags | It wasn't what the app had said any more | It does nothing at all |
| Another colour for `ArxSwatches` that isn't among them, by a view | The one from before stayed chosen | None is, as in one that is made so. `choose(_:)` still changes nothing and says so |
| VoiceOver on the part with AM or PM | "AM, PM" | "AM or PM" |
| An agent: `DateTimeInput` with only `enableTime` | An `ArxTimePicker`, which showed 00:00 where there was no time | An `ArxTimeField`, which can have none, goes by `min` and `max`, and shows seconds if there are some |
| `ShownAs.version`, `ArxCatalogue.version` | 17 | 18 |

New, all of it with a default that changes nothing:

- **`allowEmpty` of `ArxColorWell`, `ArxDatePicker` and `ArxCalendar`**, and `isKnown`, `isEmpty`, `setUnknown()`, `clear()` and `setAllowEmpty(_:)` of their models. They share one state with the fields (`IsThere`), and what they do with it with each other (`PickedModel`). **`FieldDate`** is to a calendar what `FieldNumber` is to a port.
- **`first`, `last` and `today` of `ArxCalendar`**, and `value` of its model. An arrow is only there while there is a day that way.
- **`step` of `ArxDurationField`**, and `LengthForm.isStep(_:)` in `ArxenalMath`.
- **`onDone`** of `ArxPrefixField`, `ArxMaskField`, `ArxHexField`, `ArxDateRange`, `ArxNoteField` and `ArxScaleChooser`.
- In `ShownAs.table` seven components more have a type. `gets(field:device:)` goes by `private`, `mark`, `version`, `bytes`, `max_length`, and the words `more`, `ends`, `only_if`, `without_first`, `without_last` and `begins_with_one` of the table.
- The word `part_half` and the reason `between_steps`, in English in `Translations`, which is the only language that this has. **An app that has translated them adds these two.**

**The two programs** run on the three pickers with `allowEmpty` on, and with none and unknown said by others: 74 components, 78570 tries with 51253 callbacks answered. The exception for the years of a date on wheels is out. The one that sets everything also says of whatever nobody may know that nobody knows it, and goes by `ARXENAL_SET_ONLY` as the other. What they found:

- Bytes that have no value, where somebody says once more that there is none: that counted as a change of theirs, though nothing had changed. So without `allowEmpty` they stayed none. All fields were built like that.
- The place for none of a date on wheels and of a calendar was still there, though hidden, once there may be none no more.
- Two of what an app answers in the program itself had to be others, as in the original: the day that the hand sets as well, and one that a calendar with a last day can't show.

With `ARXENAL_SET_ALL=1` the one that sets everything went through all 157 components, before the first of these was mended, and through all fields and pickers after that. Every picture, and the one that says no, were done so for a well, a date on wheels, a calendar, a length of time, two dates, bytes, a scale and swatches.

**A test that failed now and then is mended**, one of the clicks beside something small. It let the views draw between the button going down and coming up, and the other tests with them. SwiftUI's tap gesture hears no tap that lasts longer than about three quarters of a second, where a button does. It goes down and up in one turn now. Since the sixteenth round it was like that.
So here a slow click on what the kit hears by a tap gesture, such as what lies beside a switch, comes to nothing. That is the system's, was measured on a Mac only, and is as it was.

Where this differs from the original or the catalogue, and why:

- An arrow of a calendar that isn't drawn can't be tapped here. In the original a finger there still goes to the last day. A swipe does so here as well.
- The place for none in the last row of a calendar is as high as a day, which is 29 points on a phone. A finger beside it is on it, up to 44.
- The faint days of a calendar have the colour of the other quiet words of the skin, and not a fainter one.
- While somebody types into an `ArxUnseenField` nobody hears of it, as in the round before.

For the catalogue:

- `ArxSwatches` with a `value` that isn't there, said anew by the options of a view: rule 315 names only an agent. It is taken for a page that says it anew here.
- No case turns a wheel that shows none by a finger, or stops one halfway: what is tried here is what the original's code does.

**None of this has run on iOS, watchOS or visionOS.** The library, without the gallery app and its tests, was only checked by the compiler for all three. What VoiceOver is given was read from the accessibility tree on a Mac, where the value of what can be adjusted isn't in it; nobody listened.

## The seventeenth round of the catalogue (2026-12-30)

About values that have a type. Two components are new: `ArxTimeField`, a time of a day as one value, and `ArxUnseenField`, for a text that only your app has. In every field a value, none, and one that nobody knows are three things now.

**It is made from `catalogue/next`.** Until that is in place of `catalogue/`, say `ARXENAL_CATALOGUE=<this repository>/catalogue/next` for `swift test` and `Scripts/generate.py`. Without it both go by the sixteenth round, and say that things differ. All 251 cases of the stage, 68 pages, the 28 cases of `none.json` for each of 19 fields, those of `time_field.json` and `unseen_field.json`,
the 207 of `shown_as.json` and the 145 of `fits.json` pass, and so do all 108 sequences of A2UI with 460 steps. Nothing is in `missing.json` but what was: the method `obj`.

**What breaks when an app compiles:**

| | Before | Now |
| --- | --- | --- |
| `PortFieldOptions`, `PrefixFieldOptions`, `DurationFieldOptions`, `NoteFieldOptions`: `value` | `Int` | `FieldNumber?`. A number that is written there is as before: `value: 8080`. One in a variable is `.number(port)` |
| Their `onChange` and `onDone` | `(Int) -> Void`, or with `Bool` | A `FieldNumber` in place of the `Int`: `$0.number` |
| `value` of `PortFieldModel`, `PrefixFieldModel`, `DurationFieldModel`, `NoteFieldModel` | `Int` | `FieldNumber?`: `value?.number`. `setValue(_:)` takes an `Int` as before, and a `FieldNumber?` |
| `value` in the options of the fields for a text: addresses, colours, dates, bytes, a code, text, a password, a search | `String` | `String?`. To write one there is as before; who reads `options.value` unwraps it |
| Your own type that is `DaysOptions` or `LetterOptions` | `value: String`, `allowEmpty: Bool` | `value: String?` of the first, and `begins: String?` of the second |

**The views `ArxPortField`, `ArxDurationField` and all others compile as they were**, with an `Int`, a `Binding<Int>`, a `String` or a `Binding<String>`, and so do their callbacks.

What is different when it runs:

| | Before | Now |
| --- | --- | --- |
| **`value: nil` of a field**, as from an optional that happens to be `nil` | As if it were left out: the value was the field's own | **Nobody knows it.** It shows `--`, isn't valid, and turning does nothing. To leave it to the field, leave `value` out |
| `allowEmpty` of a date, two dates, an IPv4 address and a host | They could be empty | The same, and a cross at the end of the box says that there is none. The dial has a place more there, and the box is that much narrower for its value |
| The text across from the label of such a field while it is empty | Nothing | "None" |
| **An `icon` of an option of `ArxRadio`** | Drawn | Not drawn, and it takes no room. Take `ArxSegmented`, `ArxTabs` or `ArxList` for a choice that needs icons |
| Other programs: `.write("")`, and `.invoke(option: "")` | An `invoke` with it went to the field | Both are none, and are refused where there may be none |
| Other programs, as data: a `set` without `option` and `value` on a field | None, where there may be none | `.badArguments`, as nothing was said |
| The reason of the empty text in the fields that have to have something | `not_a_port`, `not_ipv6` and so on | `required` |
| `valid` and `whyNot()` of a field that nobody knows | There was none | The reason `not_known` |
| `isEmpty`, `clear()` and `setUnknown()` | Of some | Of every field |
| What the dial is on when a value has fewer parts now | It let go | It is on the last part, and held as before |
| VoiceOver on a field with a prompt | The prompt was heard by nobody | It is a hint, after the name and the value, while there is nothing in the field |
| Others, above the kit's keyboard for a field without a label | "Text: …" | "Host: …", "Code: …": what the field is called |
| `ShownAs.gets(field:device:)` for a field without a value | Drawn by what can show none | Only by what can show that nobody knows it, `unknown` in the table. So by no field on a device before this round |
| An agent: a colour of a well or channels, a day on wheels and a chosen colour that can't be shown | They kept what they had | They show what one shows that is made with it |
| An agent: a place in its data where nothing is, for a field | The same | The same, and it never is "nobody knows" |
| `ShownAs.version`, `ArxCatalogue.version` | 16 | 17 |

New, all of it with a default that changes nothing:

- **`ArxTimeField`** and **`ArxUnseenField`**, each with a model. See the README.
- **`allowEmpty`** of 14 more fields, and `isKnown`, `isEmpty`, `setUnknown()`, `clear()`, `setAllowEmpty(_:)`, `allowsEmpty` and `holdValue(_:)` of all.
- **`FieldNumber`** for the four fields that have a number: `.number(8080)`, `.empty`, or `nil`. The views take plain numbers without `allowEmpty`, and a `FieldNumber` with it. So who allows none hears of it, or it doesn't compile.
- **`fits` without a stage** was there already, with `skin:` and `metrics:`. All but that of a wheel can be asked on any thread now, and `Metrics.textScaleOfTheSystem` is how large the person has set the letters.
- `TimeOfDay(hour:minute:second:)` and `seconds` in `ArxenalMath`.
- The words `entered` and `time`, and the reasons `not_known`, `not_a_time` and `another_by_now`, in English in `Translations`, which is the only language that this has. **An app that has translated them adds these five.**

**The two programs** of the last round run on the new components, on every field with `allowEmpty` on, and with an app that says that there is none, or that it doesn't know it any more, or did so before: 74 components, 74270 tries with 47637 callbacks answered. They found two things:

- An app that takes a value back to "nobody knows" while somebody has typed half of it, later or right in `onChange`: the hyphens of an empty one stood there in place of `--`. The original has the same.
- `ArxSwatches`, by an agent, with a colour that isn't there: the one from before stayed chosen.

With `ARXENAL_SET_ALL=1` this was done for the fields only, not for all components.

**The tests put nothing on the screen any more.** The windows that they need are all of one kind now, `UnseenWindow`: far beyond every screen, never ordered in, never the one with the keys, and the program of the tests can't become the active one. Those that focus something close theirs at the end. The two tests that click have their window ordered in for as long as a click takes, behind all others and beyond every screen, as the system hands no click to one that isn't there.
**What isn't tried any more because of that:** the name of the system's own field for a password while that has the focus, as the system opens its menu for passwords then. It is tried without the focus, and with the kit's keyboard.

Where this differs from the original or the catalogue, and why:

- **While somebody types into an `ArxUnseenField` nobody hears of it.** In the original others get one change with the first letter.
- **Who says only the day of a date that there isn't gets that day.** The original counts from the 1st and then begins with `today`, so that 7 becomes another number.
- `setUnknown()` does nothing for tags and a gradient, which always have something to show.
- Corners are round by exactly the height, and not rounded down to a whole point, as a screen has two or three pixels for each.
- A part of a time that says AM or PM is called "AM, PM" to VoiceOver, as there is no word for it.

For the catalogue:

- **The dial can come to the place for none without anybody going there.** If a text gets shorter while the dial is behind its last letter, that number is the place for none now, and the next press takes away what is there. `none_in_place_of_what_is_kept` has just that, after `was_taken`, so it is so here as well. It would be safer on the last part.
- A swatch that isn't there is as a colour that a well can't show (305), and isn't in the rule.
- The steps `type`, `backspace` and `paste` of a case don't say which field they are for. In `none_in_place_of_what_is_kept` it isn't the one with the dial.
- No case is about the half of the day in other words than `am` and `pm`, nor about two that begin with the same letter.

**None of this has run on iOS, watchOS or visionOS.** What VoiceOver is given was read from the accessibility tree on a Mac; nobody listened.

## The sixteenth round of the catalogue (2026-12-30)

A small round: no new component. An app can say no, and gets what it said; `fits` says whether the names of a choice have room, before there is one; rows give the name way before the value; and a finger that comes down beside something small is on it.

**It is made from `catalogue/next`.** Until that is in place of `catalogue/`, say `ARXENAL_CATALOGUE=<this repository>/catalogue/next` for `swift test` and `Scripts/generate.py`. Without it both go by the fifteenth round, and say that things differ. All 236 cases of the stage, 65 pages, the 185 of `shown_as.json` and the 129 of `fits.json` pass, and so do all 104 sequences of A2UI with 426 steps, 94 calls and 80 patterns.
Nothing is in `missing.json` but what was: the method `obj`.

What an app has to change: **nothing to compile it.** Who goes through `ArxCatalogue.most` for lists finds the five components for a choice in it as well by now: `ShownAs.table` has the `kind` of each. What is different when it runs:

| | Before | Now |
| --- | --- | --- |
| `choose(_:)` with a number that no option has: segmented, radio, tabs, bottom bar, select, combo box | Nothing happened | None is chosen, as with -1 and as with such a number in the options |
| The same of a wheel, and `show(_:)` of a chart | Nothing happened | The nearest end, or the last point |
| `onDone` of a field, a well, a date on wheels and a calendar after another program gave all of it, where your app put another value there in `onChange`, by the model | Told, with your own value | Not told |
| `onTime` of a time picker and `onRgba` of a colour picker, where your app set another value in `onChange` | Told of your own value | Told of what the hand chose |
| What another program is answered for a step that your app didn't want: a time, a field, a range, a gradient, a position | `.noEffect` | `.done`, as you were told of it |
| A colour of a gradient that somebody took away and your app puts back, also by a binding | It came back as `color-4` | It is `color-2` again, and so are the others what they were |
| A note of a roll that was selected, went and comes back | It wasn't selected any more | It is |
| A row whose value has no room beside the name | The value was cut at three fifths of the row, or drawn smaller | The value is below the name with as many lines as it needs, and the row is higher. The name has up to two lines. Nothing of a value is cut |
| A tap a little beside something that is smaller than a finger | Beside all controls: what was held let go | On that, or on what is nearer. 44 points both ways, on a watch and a round screen of 240 the smallest control, and nothing on a tiny one |
| A tap on a star, a plus, a track, a day or a wheel while another control was held | It only took hold, and the next tap did what it was for | It does it at once |
| Tabs that fill a width | Each as wide as the others, so a long name was cut while there was room beside a short one | Each as wide as its own words, and what is left goes to all alike |
| Segments and places of a bar at the bottom | Each as wide as the others to a fraction of a point | On whole points, as in the catalogue, so one can have a point more. Words of a segment go up to 6 pixels of its edge before they are cut, and those of a bar up to 2 |
| A wheel that is as wide as what is in it | By the number of letters | By how wide they are |
| Controls in the skins other than Graphite | Their height was rounded | Rounded down, as in the original: up to a point lower |
| `ArxCarousel` that begins on another page than the first | Showed the first one | Shows that |
| VoiceOver on a round or tiny screen, where text comes from the kit's keyboard | A text field was called by its prompt, by what was in it, or "_" while it was empty | It has its name, and what is in it is its value |
| VoiceOver on the text field of the system | It had its name. The prompt was a second text beside it with the same name. Another tag was called "Add" | It has its name, and there is no second text. Another tag is "Genres, add" |
| VoiceOver above the kit's keyboard, for a field without a label | "Text" for each | The word for its kind: "Password", "Host" |
| VoiceOver on tags and a gradient | What was in it was in their names | It is their value |
| A mark of an `ArxWaveform` that your app puts before the one that it comes after | It lay on that one from then on | It is where you said as soon as there is room |
| `setSnap(_:)` of a roll with a step that is none, or longer than all of it | Changed nothing | A quarter of a beat, or all of it is a step long |
| `ShownAs.version`, `ArxCatalogue.version` | 15 | 16 |

Two of the kit's own could end the app: **an app that gives fewer colours to `ArxSwatches`, or takes a number or the octave away from an `ArxTransport` or `ArxKeys`, while they are drawn.** A view that was drawn once more before it went asked for one beyond the end of a list. They are mended, with others that were built alike.

New, all of it with a default that changes nothing:

- **`fits`** of `ArxSegmented`, `ArxBottomBar`, `ArxTabs`, `ArxRadio` and `ArxWheel`: with the options, a width, for a radio group a height, and a skin with its `Metrics` or a `Stage`. It goes by the lines that lay out the component. **An app that decides by the number of letters today asks this instead.**
- **`ArxCatalogue.none`**, and `most` for the components for a choice. `ShownAs.gets(control:device:)` goes by `options` and `selected` of a choice.
- Two programs in the tests. `ARXENAL_SET_ALL=1` does all of what they can, which takes long; without it they do a part of the pictures.

**What the program found that says no** (`A2UISaysNo`): 72 components, and to each of them all that others, the dial, a keyboard and a finger can do, 29455 tries with 22028 callbacks answered. The app says no at once, later, or says something else, by the model and by what a binding does. With what the cases and the original's list had found already mended it found one more: a day that somebody chose by its id was
said to be done with, where the app had put the same day of another month there. The cases had found the two callbacks, the colour that came back as another, and `onDone`. In a window with real bindings it found that a gradient that another program had written as a whole gave its old colours new names.

**What the program found that sets everything** (`A2UISet`), with any value now, also after it was another for a while, and with every pixel:

| | |
| --- | --- |
| text, password and search fields, a length of time, an envelope, both kinds of keys, a roll, a waveform, a log, a step sequencer, dots, steps, what is playing, the pan of a strip | Ends that cut a value, and are wide again: the value stayed cut. Now what you or a person said counts again |
| segmented, radio, tabs, bottom bar, select, combo box, drawer | Without any choices for a while, by an agent: none was chosen from then on |
| bar chart, line chart | A point beyond the last one: it stayed where it was |
| prefix, scale | Another family, or a root and a mode that there isn't, by an agent: they kept what they had |
| a length of time, a port and other fields | A value that they can't show at all, by an agent: they kept what they had, and show now what one shows that is made with it. A binding still keeps what was there |
| roll | What was seen of it was another part after its length or its range had been others |
| calendar | Days that aren't marked any more kept their dots until something else was drawn. The same for other words of the app for a value, where nothing had asked for them before |
| carousel | One that is made at another page showed the first |
| swatches, transport, keys | They ended the program, as said above |

It leaves out, and says why where it does: what moves by the time (a spinner, a skeleton, a marquee, a countdown), the years of a date on wheels without a first and a last day, how far the knob of an endless dial was turned, and the ring of a chooser that was a list before, as the dial shows there.

**What is as large as a finger:** a test goes through every page at three sizes and asks what a tap beside each smaller part is for. A mouse clicks beside the switches of a channel, a track and stars in a window beyond the screens. No finger did.

Where this differs from the original or the catalogue, and why:

- **A binding answers once the views are drawn.** So when another program gives all of a field at once, `onDone` is called with what it gave before a binding can say no. By the model, in `onChange`, it is as the catalogue has it. To wait for the views would lose `onDone` while nothing is drawn, such as in an app in the background.
- **A finger gets 44 points** where the smallest control is less, as the systems of Apple ask for that. The catalogue leaves it to each platform.
- What is pressed beside something small doesn't look pressed meanwhile. It does what a tap does, and nothing that has to be held or dragged begins there.
- `fits` of a radio group counts an icon, as this kit draws one in its rows. The original has none there.
- Names in a bar at the bottom and in a wheel get smaller before they are cut, down to six tenths. `fits` says no as soon as they would.
- With the largest letters of the system names are whole at twice the usual size, and `fits` goes by that.
- Dates and other values of the parts of a field that touch each other are as large as they are drawn, as in the catalogue.

For the catalogue:

- `fits.json` has two cases, for the height of a radio group in Hairline and Bubble, that only come out if the height of a control is rounded down after the density of the skin. No file says how that is rounded.
- What icons a radio group draws isn't said, nor what they take of the room for the words.
- The line above the kit's keyboard is offered to others as "Text: …" for a field without a label, whatever kind that is (`entry.cpp`). By rule 284 it would be the word for its kind. Left as it is here, so that the documents are the same.
- What a prompt says is heard by nobody: it is neither the name nor the value. Whether it should be a hint isn't said.
- What an app does that takes choices away for a moment and gives them back, and says nothing of which is chosen, is told apart from one that gives others: by an agent the number counts, and for an app what was chosen is known by its id. The rules have both, and no case.

**None of this has run on iOS, watchOS or visionOS.** It compiles for all three, for iOS and watchOS with the gallery and for iOS with its UI tests, none of which was run. What VoiceOver is given was read from the accessibility tree on a Mac; nobody listened.

## The fifteenth round of the catalogue (2026-12-30)

A small round: no new component. A person can be done with a field, a time has seconds, your app names the parts, and what is set is what one is that is made with the same options.

**It is made from `catalogue/next`.** Until that is in place of `catalogue/`, say `ARXENAL_CATALOGUE=<this repository>/catalogue/next` for `swift test` and `Scripts/generate.py`. Without it both go by the fourteenth round, and say that things differ. All 227 cases of the stage, 65 pages and 178 cases of `shown_as.json` pass, the 63 of what a device is told of a value with a type for the
first time, and so do all 104 sequences of A2UI with 426 steps, 94 calls, and 80 patterns with the work that each takes. Nothing is in `missing.json` but what was: the method `obj`. Of the 45 cases of what somebody enters the half that is the kit's is tried. The other half is an engine's.

What an app has to change: **nothing to compile it**, unless it has options of its own that are `PartsOptions`: that asks for `partNames` now. What is different when it runs:

| | Before | Now |
| --- | --- | --- |
| Return in a field with parts while one is held: the fields of an address, a network, a port, a host, a colour, a date, a length of time. Also without an `onDone` | A press of the dial: it let go, or went on to the next digit of an IPv6 group | It says that a person is done and lets go. With a value that won't do it stays held. The dial's press is as it was |
| Return in a field of letters, held or not: text, password, search, host | A press: it held the letter, and only on the free place after the last one the text was done | The text is done, wherever the caret is |
| A press on the free place after the last letter of a host, and the key of the keyboard for "done" there | Nobody was told | `onDone`, if you give one |
| Ends that are others now, of a slider, a fader, a dial, a number, a stepper, a range, a pad | A value that they cut stayed cut when they were wide again | What you said counts again on the new ones, unless a person changed it since |
| What is chosen, picked, selected or on, said before the items, cards, notes, pages, steps, targets, rows or units that it names are there | Forgotten, for a list that was already there: a hand of cards, a piano roll, a transfer list, a pager, steps, a stepper, an `ArxXyField`, a grid, a sequencer | It counts once these come |
| `alpha` of a colour field, a well, channels and a gradient, switched off or on under a value with an alpha channel | Off: the colour without it. On: what was there | What one shows that is made so: black, as the value is none without `alpha`, and with it the value. A colour that a person set only loses its channel |
| An `ArxBreadcrumb` | Others saw the part that somebody went back to as chosen from then on | Nothing in it is ever chosen |
| `canChoose` of an `ArxXyField`, `list` and `radial` of a chooser that is open | Looked at only when it was made | Followed |
| `modes` of an `ArxXyzSurface` | Collected every mode that it ever had | Yours, and the one that it is in |
| Two records for one pad or step | The last one counted | The first |
| `required`, `allowEmpty`, `first` or `last` of a date or an address that nobody gave a value | It began by what these were when it was made | By what they are. `today` of an `ArxDatePicker` as well |
| A switch of a strip whose callback comes later | Its id was made of the label: `drums-solo` | Of that of the strip, as all others |
| The action of an `ArxEmpty` that had none before | Its id was `empty` | As one that was there from the beginning: `add-some` |
| A clock that a countdown or a stopwatch gets only later | All that it said until then had gone | It goes on from `elapsed` |
| Data without an option that was there before (`Factory`, an agent) | A date, bytes, a prefix, a unit, a gradient stayed what they were | As one that is made without it |
| Patterns of an agent | `\w` in a class was four, the letters at the place where it was found counted, `email` didn't | Counted as on all other platforms. A surface close to the limit can come out otherwise |
| `ShownAs.version`, `ArxCatalogue.version` | 14 | 15 |

New, all of it with a default that changes nothing:

- **`onDone`** of the fields for `ipv4`, `ipv6`, `cidr`, `mac`, `host`, `port`, `color`, `date` and `duration`, and of `ArxColorWell`, `ArxDatePicker` and `ArxCalendar`. `onChange` is called as before, and before it. What your app does in there counts before what was gone to: if it disables the button, that isn't pressed. **`stage.enter()`** is Return, for an app that reads a keyboard itself: `pressDown()` only if it says no.
- **`second`** of `ArxTimePicker` with `onTime(hour, minute, second)`, also as a third binding, and `setSecond(_:)` and `second` of its model. Three wheels are narrower where the screen is, down to one of 100 points that is round.
- **`partNames`** of the ten components that are several controls, and of an `ArxXyField`, with `PartName` and `setPartNames(_:)`.
- **`ShownAs.gets(field:device:)`**: what a device is told of a value with a type. `LengthForm.value(ofSeconds:)` and `seconds(ofValue:)` for the one way to write a length of time.
- The gallery has the names, a field that is sent once somebody is done, and a time with seconds on its page "What only the app knows".
- `A2UISet` in the tests: each component of the pages, with each set of options that it has there, with every option taken away, put back, and each number and switch as another one, every list empty, and everything done that others can do. After each of these it is held to one that is made anew: what it offers, what it reads out, and the places of the dial.

What that program found, all of it mended: the table above from "Ends that are others" to "Data without an option" but for the two records, which the cases find. It found something in 26 components: slider, stepper, card hand, piano roll, transfer list, pager, step progress, xy field, grid, sequencer, waveform, colour field, colour well, gradient, breadcrumb, chooser, surface, date, date range, date picker, IPv4 address, bytes, prefix, strip, empty and countdown. A fader, a dial, a number and stars have it with the slider; a range, a pad and
channels had the same, and no page that shows it. It leaves these out, and says why where it does:

- The years of an `ArxDatePicker` without a first or a last day, which the catalogue has as open.
- What only the component knows, as nobody asked to be told: the octave of keys, the mode of a surface. And what is finer than a colour as text: the hue of black in a picker and in channels that aren't red, green and blue.
- The numbers in the ids of a gradient's colours. A colour keeps its own when another comes before it. One that is made anew counts from the first.
- A mark of an `ArxWaveform` that you put before the one that it comes after. It lies on that one, and stays there when a person moves that away.
- How long a countdown runs already where its clock is another number: time has gone by then.

**A secret whose place is no more** (`a_secret_whose_place_is_no_more`) was fine here before anything was changed: nothing fell over, nothing got out. The random messages turn that place into something else now, in 400 ways, while a person types it again.

Where this differs from the original or the catalogue, and why:

- **Tab holds a value at once** (rule 12), so in `done_by_enter` the field is held after it. The original's Tab only goes there. The test allows just that.
- **A callback that says it is done is called before the new place is held**, and not after. So what the app does in it is so before what was gone to hears anything, as the catalogue asks, and what the tap or the turn came for is dropped if the dial can't stay there.
- **What the app says no more** is mended in each component. The original makes the component anew, which would take the dial off it.
- The first letter of a name is one as a person sees it, so an accent or an emoji of several signs stays whole. The original takes the first sign.

For the catalogue:

- `type` in the steps of the stage doesn't say into which field. In `done_with_letters`, step 13, the dial is on a button by then, and the letter goes into the field before that. Here it goes to the one that had the dial last.
- `done_by_enter` has `held` after `tab` as the original does it, which rule 12 has otherwise for a platform with a focus of its own.
- That `validate` of a field is asked with all the room for patterns, whether its `value` is bound to data or not, is only found by `a_pattern_that_takes_all_there_is`.
- An option that is another one now, and not only gone and back, finds more: the length of a waveform, `two_sided` of a grid, `today` of a date picker, `can_choose`, `modes`, `alpha`, `required`. The original may have some of these. It wasn't run for this.
- A surface whose mode isn't in its `modes`: whether that stays in the list once somebody chose another. The original keeps it, and one that is made anew hasn't got it.
- What `on_done` is in an app that has other things beside the stage, such as a button of its own: the stage doesn't hear of these, so nobody goes elsewhere.

**None of this has run on iOS, watchOS or visionOS.** It compiles for all three, with the gallery and its UI tests, none of which was run. Return was typed into a window on a Mac that nobody sees.

## The fourteenth round of the catalogue (2026-12-30)

A small round that closes: no new component. What the ports chose differently in the last one is settled, and there is what an app needs that draws a component in a scene of its own.

**It is made from `catalogue/next`.** Until that is in place of `catalogue/`, say `ARXENAL_CATALOGUE=<this repository>/catalogue/next` for `swift test` and `Scripts/generate.py`. Without it both go by the thirteenth round, and say that things differ. All 215 cases of the stage, 64 pages and the 68 cases of `shown_as.json` about controls pass, and so do all 95 sequences
of A2UI with 379 steps, 94 calls and 80 patterns. Of its cases about values that have a type the 37 of what somebody enters are tried here for the first time, as far as they are about the kit. The 50 of what a device is told aren't: `ShownAs` has no function for those, and no hand-over asked for one.

What an app has to change: **nothing to compile it**, unless it has options of its own that are `PartsOptions`: that asks for `markedPart` and `markedPartHeld` now. What is different when it runs:

| | Before | Now |
| --- | --- | --- |
| A tempo without `tempoSays` | From `slowest` on, also 0 | 1 at least. With words it may begin anywhere, and if these are taken away a tempo of 0 is 1, and nobody is told |
| A pad that is held | What the app said of its amount waited from the press on | It waits from the first step that turns it |
| What the app says of `view`, `zoom` and the like of a piano roll | Was so at once, and pulled the view from under a finger | Waits while a finger moves the view |
| A part that becomes dim under a finger that has two values: a pad, a field, a stage of an envelope, the square of colours | Let go of both | The finger goes on with the other one, and holds that. One that has nothing left is lost until it comes down anew |
| A momentary cell whose `on` is dim | Said nothing of it to others, and stayed held | Is dim to others with its reason, and lets go without `onPress` |
| "Tap" beside a tempo that is dim | A place of the dial where a press did nothing | The dial passes it by |
| The amount of a cell that is dim | Turning while the cell was held down did nothing | It ends the press, and goes on |
| A name in the middle of a colour ring | Smaller, and then cut | There as a whole in one line or two, or not at all |
| Texts for values in data, beyond an end | Were for nothing | Are those of the end |
| Sizes on the screen | Fractions of a point | Whole points, each by itself: a pad of 18.4 is 18, a line of 0.7 is 1. Letters are as they were. Things can lie up to a point elsewhere |
| An app that goes to the background while a finger holds a spring | It stayed where it was | It goes back, and says so |
| `ShownAs.version` | 13 | 14. If your app says such a number to an engine, take it from here |

`StageView(dial: .noDial)`, `StageView(partOfPage: true)`, `says` of an `Affordance` as a `String?`, and the words of each part are as they were.

New, all of it with a default that changes nothing:

- **`markedPart` and `markedPartHeld`** of the ten components that are several controls, and of an `ArxXyField`, with `setMarkedPart(_:held:)`: an app that has the dial itself says which part has the mark. An agent can't.
- **`letsThrough`** of `ArxDial`, `ArxRadial` and `ArxCardHand`: a finger beside what they draw goes to what is behind, on the same stage or behind a stage that is a part of a page.
- `emptyMiddle` of `ArxColorPicker`, `tempoUnit` of `ArxTransport`, `levelUnit` of `ArxMixerStrip`.
- **`ArxCatalogue`** with `version`, `Most` and `most`, written by `Scripts/generate.py`.
- The gallery has a page "In a scene of an app": `-component own_scene`.
- For patterns of an agent each question that a field asks has all that may be done, and a class counts all its parts.
- With two colours a mark on the edge of a stage lies inside of what has it, on a dark line, and a thin line that is dim has gaps along it.

What was wrong, and isn't any more:

- On a stage without a dial the handle of a colour picker looked held after the finger was up.
- The README said that a stage which is a part of a page draws no background. It fills its own place.

Where this differs from the original or the catalogue, and why:

- **A stage that is a part of a page draws no background if all that is on it lets through.** Only then can anybody see what is behind it. The catalogue only says who gets the finger.
- **On the square of colours a finger goes on with the other way at once** when one becomes dim, as rule 237 says. The original lets go, and takes hold again with the next move.
- **A dial without `letsThrough` doesn't take a finger in the corners of its box**, as since the first round. To the original they are the dial's.
- What is dim and has the mark that somebody else gives draws that as strong as elsewhere, also for a part of a strip.
- While a part of a strip is marked none of its parts shows a mark of its own. In the original each part is a component that knows nothing of that.
- On a tiny screen the number in the middle of a colour ring is that of the part that is marked. The original shows the one that its dial is on.
- Sizes are whole points, as that is what is counted in here, and not whole pixels of a screen that has two or three in one. Letters aren't rounded: they follow the size that a person set.

For the catalogue:

- Settled there since: `told` has the `on_press` of `next` in the three cases that lacked it, and the tests here make no room for that any more.
- Whether a part of a strip can still show its own mark while another one is marked isn't said.
- What an app that covers everything, or goes to the background, does to a finger isn't in the table of how a finger ends. Here it is as if the system took it.
- No case has a finger that is for two values of which the one that is held goes dim on a square of colours, a field with targets or an envelope.

**None of this has run on iOS, watchOS or visionOS.** It compiles for all three, with the gallery and its UI tests, one of which is new and none of which was run. Which view a finger would come to was asked of the system on a Mac, in a window that nobody sees; no finger was there. An app that was written for the thirteenth round was compiled against this one without a change.

## The thirteenth round of the catalogue (2026-12-30)

No new component. An app's own words for each part of a control, parts that can't be changed one by one, a stage without a dial and one that is a part of a page, one rule for a finger that is ahead of the app, and an end to the work that an agent's patterns can make.

**It is made from `catalogue/next`.** Until that is in place of `catalogue/`, say `ARXENAL_CATALOGUE=<this repository>/catalogue/next` for `swift test` and `Scripts/generate.py`. All 199 cases of the stage, 63 pages and 66 cases of `shown_as.json` pass, and so do all 93 sequences of A2UI with 375 steps, 94 calls and 80 patterns.

What an app has to change:

- **`says` of an `Affordance` is a `String?`.** `nil`: the app has no words, so write the number. `""`: it has, and none for this value, so write nothing or that it isn't known, and never the number. A document has `"says": ""` for the second.
- **`DialKind` has a new case, `.noDial`.** A `switch` over it needs that.
- **What your app says of something that a finger drags waits until the finger is up**, for everything that is dragged. Only the last of it counts, and nothing that it said before it was told of something newer. Whoever read back a value right after setting it in the middle of a drag reads that of the finger. The notes of a roll were the other way round before: an app that set others ended the drag.
- **`whyDisabled` gives the nearest reason**: its own, or else that of what it is in. Before, one that was disabled by itself and said no reason had none.
- **`EnvelopeStage` has more**: `place`, `steps`, `defaultPlace`, `levelSteps`, `timeSays`, `levelSays`. `onChange` of an envelope says `"place"` for the part of a stage that has one.
- Words of your app count for a value within a millionth of its own size. It was a ten-thousandth.
- The ring of a colour picker is a little smaller, so that its handle lies inside with its mark.
- In `ArxenalA2UI`: a button of the basic catalog that is only an icon has no `tone`, `and` and `or` need a list, and a whole number in a list keeps its fraction in `data`, as the component takes the nearest.

What an app wants to add:

- On a phone or a tablet that nothing is connected to: `StageView(dial: .noDial)`. Without it a mark shows after a finger, as before.
- One control in a page that the app draws itself: `StageView(partOfPage: true)`. Without it a stage of 80 points has the layout for tiny screens, as before.

New:

- `onlySays` of a slider, a fader, a dial and a number; `lowSays`, `highSays`, `amountSays`, `levelSays`, `panSays`, `tempoSays`, `timeSays`, and `says` of an `XyTarget`, each with a `set…` in the model. VoiceOver says "Not known" where they give none, and no number and no percentage of the system's.
- `levelSteps`, `panMin`, `panMax`, `panStep` and `panMiddle` of an `ArxMixerStrip`.
- `disabledParts` of eleven components, with `DisabledPart`, `PartsOptions` and `setDisabledParts(_:)`.
- `Metrics(size:partOf:)` and `page`, `stage.marksFocus`.
- `ShownAs`: which component a device may draw for a control, or for several that are one, with the table of the catalogue.
- `patternSteps`, `patternWork` and `patternsWork` of `A2UILimits`.
- The gallery has a page "What only the app knows", with switches for the parts, the words and the dial, and the example app one that isn't the kit's and has one control of it: `-component own_words`, `-component part`.

What was wrong, and isn't any more:

- **A control that goes while a finger is on it.** On iOS the system says that the finger is lost while it makes the new layout, and all that comes of it was done in there: the value went back, the app's bindings were set, and other views asked for another layout. That can end an app. It is told right after the layout now, or before the next thing
  that a finger does, whichever is first, and never by a time (`FingerNews` in `Views/Fingers.swift`). On a Mac, a watch and a Vision Pro nobody said at all that the finger was lost if the view went, so the stage could take it for being there.
- A card without a code that lies face down was a place for a card. It has a back, and is "a card, face down". So whoever knows the code needn't send it.
- What a person changed in a list of an agent was kept by the place where it showed, and went to the wrong one if one before it came later. It is kept by the place in what the agent wrote. What a person added is kept by itself.
- An agent that filled the memory for lists with ever new ones could get a number again that something else had had.
- A component above a password field showed what was in that place the first time.
- What was told as a fault, and then went by what somebody typed, was told again after the agent changed it. That said whether what was typed was right.
- Several words in quotes in a date: `'' ''''` is two quotes with a space between them.
- A mark was cut at the edge of a stage where there was no room for it. It lies on the edge of the control then.
- After a drag with a mouse a mark stayed around what was dragged.

Where this differs from the original or the catalogue, and why:

- **`dial: "none"` is `.noDial`.** `StageView(dial: .none)` would be a missing `DialKind?` in Swift, and mean the opposite without a word.
- Where the catalogue says that a target of letters shows its focus without a dial, the original has a function for it that nothing overrides. Here every field does, but for a gradient, which only takes a paste.
- Words for a value that lies beyond an end: the original takes them for the end, here they are for nothing. The catalogue doesn't say.
- The names of the parts of a transport are the endings of their ids where `parts` has none: `loop-from`. The original has some words of its own.
- What an app says of an `ArxReorderList` that is dragged waits as a whole, as its order is one thing.
- The sizes of a part of a page are those of the window that it is in, and on a watch of the screen. For the moment until the window is known it goes by one of 390 by 700.
- What is dim is seen through by itself, so a bar shows faintly behind the handle of a range that is dim. The original draws the handle whole and the ground over it.
- What a person does begins with the full room for an agent's patterns, and so does what is drawn after it. The original gives an action what the message before it had left, so a press can fail for what was drawn long ago.

For the catalogue:

- How patterns are counted where a person's action and the drawing after it both have some: one sum or two.
- No case has a drag with a mouse, a control that is taken away under a finger, or a field in a stage without a dial that was touched.
- Which words a transport takes for a part, if not those of `shown_as.json`.
- What words are for beyond an end.
- An option that has to be there and that a person changed: whether that counts as gone by what was typed. Here it doesn't, as it is there in any case.

**None of this has run on iOS, watchOS or visionOS.** It compiles for them, with the gallery and its UI tests, and these weren't run. The order of what a lost finger says was tested on a Mac, with a finger that the test makes up. VoiceOver wasn't tried: what it is given was read.

## Surfaces of agents: A2UI 1.0 (2026-12-29)

New, and nothing that an app wrote before is another: **`ArxenalA2UI`**, a library beside `Arxenal` in the same package. An app that doesn't add it neither builds nor ships it. It is written from `../catalogue/a2ui`, and all 77 cases with their 316 steps pass, as do all of `functions.json` and
`patterns.json`, with nothing in `missing.json`. The 59 pages of the catalogue that have one root are said as surfaces too, and offer the same.

- `A2UIRenderer` takes messages and keeps surfaces and data, `A2UIStages` has a stage for each, and `A2UISurfaceView` shows one. "An agent's surfaces" in the README has how.
- `Scripts/generate.py` writes `Sources/ArxenalA2UI/Resources/a2ui.json` from `renderer.json` and `components.json`.
- The gallery has a page to paste messages in, and `Gallery(more:)` takes rows for what else an app has to show.

In `Arxenal`, for whoever needs it:

- `stage.isAsked`: no while something opens that nobody asked for. The first press after that only shows where the dial is (172).
- `stage.takesKeys`: whether a `StageView` takes the keys of a keyboard and the crown as soon as it is there. Yes, as it always did. If not, VoiceOver isn't kept in what is open on it either, as there are other things beside it.

Where this differs from the web, and why:

- **An object keeps the order of its names only if the message comes as text.** A dictionary of Swift has none, so there is a reader of its own. It passes over what is too deep without going in.
- **Texts are cut and counted by code points**, as Swift's own letters are more than that: a slash with an accent behind it is one letter to Swift, and a secret behind it would have got out. Two names that differ only in how an accent is written are one name here, and two on the web.
- **What looks ahead in a pattern is worked out once, and counts for the 5000 steps**, and what has nothing in it isn't repeated. See below.
- An option that the kit refuses, such as a date that there isn't, is left out by itself. A calendar here has a date and not a text.
- Whole numbers in a list from the data are rounded as others are.
- A picture is an `Image`, so the app loads it and hands it in. One in a message is refused beyond 8192 pixels a side, and is made no larger than 1024.
- The form of a plural goes by rules that are written here, for some fifty languages, as the system only says it for texts that are in an app. Any other goes by those of English.
- What a component is called to others is read out by VoiceOver only where no label is drawn. Other programs get it in any case.

For the contract:

- **Two patterns stop the web for as long as they like**, so an agent can: `(((){5000}){5000}){5000}` lays nothing 125 billion times and never comes to 5000 steps, and `^(?:(?=[^x]{900})a){900}b` goes back through a text of 4096 letters 900 times. The first ran for over 20 seconds, and so did the second,
  until they were stopped. Say that what looks ahead is found once and counts, and that nothing isn't repeated. No case has either.
- **What the two schemas of A2UI say isn't there**, and was taken from the web: which properties each of the six messages has, `event` with `name`, `userMessage` and `context`, `condition` and `message` of a check, `offset` of `@index`, and the values of `live`. And so is what the dialect of patterns is, but for the cases: escapes, what a class can have, that
  a look ahead can't be in another. And the letters of `formatDate`.
- **The icons of the basic catalog that the kit hasn't** are in no table: `mail` is one, `rocket` is a fault. The 23 names are in the web's code and now here.
- `tone` of an `icon_button`: the basic catalog's button is to have it, and `components.json` has none. It stands in the cases and is dropped before the component is made.
- `renderer.json` has `no_sound` twice.
- `wheel` has `items` as `list<record>` in `as_data`, and they are texts. `tools/a2ui.py` knows that and nothing says so.
- A root that becomes another component keeps the key (`a_root_that_is_no_page`): a surface is one page. The text doesn't say it, and a stage by itself would take it for another.
- "In the order of the keys" is that in the message, and nothing says that a platform whose objects have none needs a reader for it.
- A fader of an `xyz_surface` without an id and a label is `fader-1`. The web's renderer looks for `item-1`, so what a person does to it is lost there. That was read and not tried.
- What a `date` out of the data is that isn't one, and whole numbers in lists that aren't whole, isn't said.
- Where the parts of a component of the basic catalog are in a row or a column of their own, and where they stand beside what is around them: a check, a date with a time and several boxes to tick do, and tabs don't.
- `.` as a path is the thing itself, and a `~` that isn't followed by 0 or 1 is no path. Both are only in the web's code.

**None of this has run on iOS, watchOS or visionOS.** It compiles for them, with the gallery. What it looks like was seen in pictures of a Mac window. VoiceOver wasn't tried.

## The prefix is `Arx`: the twelfth round of the catalogue (2026-12-29)

Everything that began with `Kit` begins with `Arx`: `ArxSlider`, `ArxValue`, `ArxWords`. The modifiers and values that began with `kit` begin with `arx`: `.arxDisabled()`, `.arxTheme`. `stage.keyboard = .kit` is `.arx`. The string catalogs are `ArxWords.xcstrings` and `ArxReasons.xcstrings`. The old names are gone, and nothing else is new. `Arxenal`, `ArxenalMath` and what had no prefix are as they were. `../docs/name.md` has all of it.

## The eleventh round of the catalogue (2026-12-29)

All 155 components, two of them new: `KitReading` and `KitMarquee`. Holes and several lines in a chart, more that nobody may know, and what the tenth round left open about controls in the hand.

**It is made from `catalogue/next`.** Until that is in place of `catalogue/`, say `ARXENAL_CATALOGUE=<this repository>/catalogue/next` for `swift test` and `Scripts/generate.py`. Without it both go by the tenth round, and say that things differ.

What an app has to change:

- **`value` of `SliderOptions`, `NumberOptions` and `StepperOptions` is a `Double?`, and `on` of `ToggleOptions` a `Bool?`.** Numbers, `true`, `false` and bindings to them work as before, and those to a `Double?` or a `Bool?` do, too. `nil` is unknown, and leaving it out is 0 or off.
- **`onChange` of a stepper gets a `Double?`**, as its unit can be another one while nobody knows the value. A view with a binding to a `Double` doesn't write that.
- **`value` of `ChartPoint` is a `Double?`, and `values` of `SparklineOptions` a `[Double?]`**, where `nil` is a hole. An array of `Double` can be given as before. `SparklineModel.set(_:)` and `push(_:)` take the same. What isn't a number is a hole as well, as it was.
- **`AffordanceKind` has a new case, `.reading`**, and `isKnown` counts for a toggle, too. Look at it before you go by `on`.
- A first value that isn't a number isn't known. For a slider, a number and a stepper it was the lowest one. Later one like that changes nothing; for a fader and a dial it made the value unknown.
- `reads` of a chart and a sparkline says how many weren't known, and that the last one isn't, if so.
- **A fader that a dialog, a sheet or the list of a select covers doesn't follow the control in the hand**, and that has to be moved again afterwards.
- In `ArxenalMath`: `Pickup.moved(…)` is false where a control only comes to the value, `lies(at:on:value:)` takes the way and the value, and `Series.summary(_:)` and `scale(_:fromZero:most:)` take a `[Double?]`. `Series.Summary` has `holes` and `endsInAHole`.
- `RangedOptions` and `ChartOptions` have more, with defaults: `mustReach`; `series`, `leastStep`, `ownScales`. `startsOn` of `TogglingOptions` is a `Bool?`.

New:

- `series`, `ownScales` and `leastStep` of a `KitLineChart`, with `ChartSeries` and `setSeries(_:points:)`; `leastStep` of a `KitSparkline`.
- `mustReach` of a slider, a fader, a dial, a number, a stepper and a strip, with `setMustReach(_:)`, and in the document as `takes_hold`.
- `isKnown` and `setUnknown()` of the models of a slider, a number, a stepper and a toggle, and `reads` while nobody knows them.
- `KitWords.pointsUnknown(n:)`, `lineN(n:)` and `lately(low:high:)`.
- In `ArxenalMath`: `Series.span`, `pieces` and `newest`, `LineStroke`, and `GoingBy`.

What was wrong, and isn't any more:

- Whoever made a short note at the end of a roll longer moved its beginning. By a finger, the dial, an operation and several at once it stays now, and gets as long as there is room.
- A single value drew nothing in a sparkline.
- A finger that had the hollow cap went over to the value if `takesHold` became another meanwhile, and back again after that. What it took is settled when it comes down.

The rest of what the round decided was so here already, and has cases now: a finger that drags a value which nobody knows, a control that comes to a value between two steps, and what is in a card that is disabled.

Where this differs from the original:

- **A reading writes the number that others get**: 3.26 in steps of 0.5 is 3.5 in both. The original tells others 3.5 and writes 3.3, as it only goes by how many digits the step has. The catalogue says "written, and told to others", so this is one number. No case has it, as 21.46 is 21.5 either way.
- A reading that is given a number and a text has the text, also when the number changes later: that is what the app says. `set(_:)` of the model takes the text away, as in the original.
- On a tiny screen the last value of a sparkline and of a reading has no mark of its own, as before. There the original draws one pixel more.
- Where words are that go by is worked out for each picture that the system draws, up to 60 in a second, and not 30 times.

For the catalogue:

- `least_step` of several lines on one scale: that the largest counts is in the text and in no case, and neither is a chart whose `min` and `max` are given together with `own_scales` (they are the ends of each then).
- A finger that has the cap while `takes_hold` becomes another, or while the value becomes unknown, is in no case.
- What a reading writes for a step such as 0.5, as above.

**None of this has run on iOS, watchOS or visionOS**, as with the rounds before it. It compiles for them, with the UI tests, and these weren't run. Words were seen to go by in pictures of a Mac window, with a clock that the test holds.

## The kit is called Arxenal (2026-12-29)

`import Kit` is `import Arxenal`, and `KitMath` is `ArxenalMath`: the package, its products and its folders. Types keep their prefix, such as `KitSlider`. The gallery is
`Example/ArxenalGallery.xcodeproj`, with the bundle identifiers `net.arxenal.gallery` and `net.arxenal.gallery.watch`. The variables of the tests and of `generate.py` begin with `ARXENAL_`. All of it is in [docs/name.md](../docs/name.md).

## The tenth round of the catalogue (2026-12-29)

No new components. How a control in the hand takes hold, a value that nobody knows, and the sections of a page.

What an app has to change:

- **`value` of `FaderOptions` and `DialOptions`, and `level` of `MixerStripOptions`, is a `Double?`**, as nobody may know it. A number and a `Binding<Double>` work as before, and a `Binding<Double?>` does, too. `nil` is unknown, and leaving it out is 0. What isn't a number isn't known either; it was the lowest one.
- `Affordance` has `isKnown`. While it is false `value` is the lowest one, and in the document `value` and `at` are null. Look at it before you go by `value`.
- **A fader that is disabled or hidden isn't changed by a control in the hand any more**, and that has to be moved again afterwards.
- `Pickup.moved(to:on:value:)` takes a value that may be missing and `takesHold`, and is true only if there is something to do: the value is to be `target(on:)`.
- `starts` of `RangedOptions` is a `Double?`, and `value` is gone from `PlainRangedOptions`. That is only for who has options of their own of this kind.
- A wheel is a `.choice` with up to 256 values. It was a `.list` from 102 on.
- What is wrong with a skin in a file is `FactoryError.skin`, with the id of the skin and the error that it was. A `switch` over `FactoryError` needs it. A skin that lacks any colour that something is drawn with is refused when it is loaded; some were white before.
- What is sent to `back` is answered as for every other action: `choose` without an option is `.badArguments`.

New:

- `takesHold` of `KitFader`, `KitDial` and `KitMixerStrip`: `.pickup`, `.jump` and `.scaled`, with `setTakesHold(_:)`, `isKnown` and `setUnknown()` of their models.
- `Registry.Source(groups:)` and `PageSection`, for `groups`, `group` and the bare names in the document.
- `rowGap` of a `KitStepSequencer`.
- `KitWords.rollSeveral`. What the buttons of a piano roll are for stands across from its label while the dial is on them.

What was wrong, and isn't any more:

- A note that was shorter than `snap` got longer when somebody let go of any note.
- The ids of cards that lie face down went along when these were shuffled, and so said where each of them was.
- A wheel with more than 101 values was a list with a part of them, though it says what is set.

**None of this has run on iOS, watchOS or visionOS**, as with the rounds before it. The UI tests weren't run.

## The ninth round of the catalogue (2026-12-29)

All 153 components, seven of them new: `KitNoteLanes`, `KitMpeKeys`, `KitXyField` and `KitXyzSurface`; `KitPlayingCard`, `KitCardHand` and `KitCardPile`. `KitPianoRoll` is an editor now.

What an app has to change:

- **`AffordanceKind` has a new case, `.choice`**, and `KitOperation` has `.choose(_:)`. A `switch` over either needs them. Segmented controls, radio groups, tabs, bottom bars, drawers, wheels, the unit of a stepper, and the wheels of a date and a scale are `.choice`, where they were `.list`. In the document they have `options` and `selected` in place of `items` and
  `focused_index`, and nothing in `more["chosen"]`. A wheel with more than 101 values stays a list. `.select` and `.move` work as before.
- **Marks are in the state of a range in the document**, with their value, and not in `more` any more. `Affordance.marks` is the same.
- **`faderCap(_:)` is of a `Ground`**, and gone from `Anywhere`. A skin that was made with an earlier `kit-skin` is refused, as it lacks `cards`, `ring` and `fader_cap`: make it again.
- **What is asked with a click is a place for the dial**: a `HoldToConfirmModel` or `SlideToConfirmModel` has two `stops` while `isAsking`. A click doesn't say "Hold until it is full" any more. That is only for a press that was too short.
- **With a crown a tap beside all controls asks** where the dial is on something to hold. It did nothing.
- **A spring rests at exactly its default**, and not at the nearest step. A turn, or a `nudge`, from between two steps of a range without a scale goes to the nearest one on that side.
- Where a sprung range and the position of a song were like any other, their affordance says `passing`.
- **A tap beside all notes of a piano roll adds one**, also while another is held: that is let go of first.
- The amounts of pads go by their steps from 0. The end of a hold is told also if a grid's row or column with that pad goes meanwhile.
- `CellGridModel` and `CellModel`: `nudge` stops on marks, as a dial does.
- `KitWords.confirmIt(label:)` is the catalogue's own word now. It has the same id.

New for everything:

- `Stage.click(_:stop:)`, for who has only a click. `isAsking` says whether the question is there.
- `resetTo` and `reset()` on switches, checkboxes, chips, segmented controls, radio groups and wheels. `passing` on switches and ranges.
- `setValue(_:control:)` and `Factory.change(_:_:)` with several options at once. `KitFader(onControl:)`.
- `momentary`, `amountMarks`, `amountResetTo`, `amountEnding`, `width` and `height` of a `KitCell`, `useHold()` and `resetAmount()`; `width` of a `KitChip`; `gap` of a `KitStepSequencer`.
- `KitPianoRoll`: `onEdit`, `selected`, `onSelect`, `velocities`, `tools`, `zoom`, `view`, `zoomNotes`, `viewNotes`, `onView`, `loopFrom`, `loopTo`, `split(_:at:)`, `removeNotes(_:)`.
- `KitIcon.split` and `.several`. `CardColors`, and `ring` of `CellColors`.
- In `KitMath`: `Keybed`, `MPE`, `PlayingCard`, `CardSuit`, `Decks` and `SeededDice`.

What was wrong, and isn't any more:

- A field with a part that has an id of its own could get an id that something else on the page had, with the ending of that part.
- A test that looks for words that can't be translated ended at `hold_to_confirm`, and never looked at what comes after it in the catalogue.

**None of this has run on iOS, watchOS or visionOS**, in a simulator or on a device. It compiles for them. What was tried is the models, with fingers that a test makes up, and the views as a Mac draws them. `SurfaceTests` in `Example/PhoneTests` is written for several fingers and has never been run: see the end of README.md.

## The sixth, seventh and eighth round of the catalogue (2026-12-29)

All 146 components, 16 of them new: `KitFader`, `KitCell` and `KitCellGrid`; `KitEnvelope`, `KitWaveform`, `KitScope` and `KitSpectrum`; `KitKeys`, `KitStepSequencer`, `KitPianoRoll`, `KitClipGrid` and
`KitScaleChooser`; `KitMixerStrip` and `KitStereoMeter`; `KitNoteField` and `KitMidiMonitor`. `KitTransport` can record, repeat, and have a tempo and a position.

What an app has to change:

- **Nothing here is decided by how fast a finger was.** A wheel, a list and the wheels of a time or a date rest on the row that is nearest when the finger lets go. A page still goes on by itself.
- **How long something is held is what lies between the two moments of the press**, as who saw them says. `Stage.pressDown(at:)` and `pressUp(at:)` take them, on the clock of the stage, which is that of the
  events of the system (`ProcessInfo.systemUptime`): `.seconds(event.timestamp)`. `Stage.start` is gone. A test hands in `sleep` and `clock`, as before.
- **From the left to the right on every platform and in every language.** Only words follow their script. It was mirrored, but for numbers and scales.
- **A value with a scale stays what it is**, also between two steps, and a step without one is exactly the number that somebody would write: 0, and not 2.98e-08. Halves are rounded away from 0.
- `more` says `together`, with the id of the component, on what belongs to one: the ends of a range, the parts of a colour, the keys of a player. The pages of the catalogue call that `group`.
- `KitOperation` has a new case, `.go(to:)`, for a step of a scale. A `switch` over it needs that.
- `set` with a number that isn't one is refused everywhere, and an option that isn't one is what it would be without it, or not known. `GaugeModel.value` may be NaN: ask `isKnown`.
- `peak` of `KitLevelMeter` is optional, and `set(_:peak:)` has none if you say none. It was 0.
- A date picker is an action to others besides its wheels: it takes a whole date.
- `Stage.toast(_:)` gives the toast that is there already if that has the same id, and says the other words there.
- `Stage.focus(_:stop:hold:)` says whether it worked: what lets go because of it may have opened something.
- **With a crown a tap beside all controls goes on to the second value**, of a range, a time, a pad or an envelope, as a press does. After the last one it lets go. It let go at once, so only the lower end could be set.
- A keypad for a secret doesn't say any more which key the dial is on. A secret field never says what it is elsewhere, only that it is another one, and shows its text no longer than until something else happens.
- Return, the arrows and letters in something of your own on a page aren't the dial's any more, such as in a view with `focusable()`. Return there pressed what the dial was on.
- `ControlOptions` needs `learning`. The model of a dial, a slider and the like is made from `RangedOptions`, which has marks, a scale and a default.
- A skin made with an earlier `kit-skin` lacks `keys`, `learning`, `cell` and more: make it again.

New for everything:

- `learning`, `setLearning(_:)`, `assign(to:)` and `assigned`, for a control that waits to be given a knob somewhere else.
- `marks`, `scale`, `steps`, `defaultValue`, `says`, `reset()` and `go(toStep:)` on ranges, `endless`, `sprung` and `pickup` with `controlAt(_:)` on dials and faders.
- `OwnComponent` and `OwnLook`: a component of the app's own that is one of the kit's to the stage.
- `Gallery(stage:)`, and the page `synth`.
- In `KitMath`: `RangeScale`, `FittedScale`, `Way`, `Pickup`; `Notes`, `ScaleMode`, `NoteLength`, `Meter`, `MusicPlace`, `MusicTime`, `TempoTaps`, `MIDIValue`; `EnvelopeShape`, `WaveShape`, `Samples`, `SpectrumShape`.

None of this ran in a simulator yet, only with `swift test` on a Mac. It compiles for iOS, watchOS and visionOS, and so do the tests of the gallery.

What was wrong, and isn't any more. Most of it was found in the other kits first, by reviewers:

- A finger that dragged something went on with it once the dialog over it was closed again, and a slide went on under it. One that was interrupted needed only the rest of the way.
- A short tap confirmed if the app was busy meanwhile.
- A tap that made something else let go was carried out even if that had opened a dialog over it.
- The button of a toast was lost if its time ended under the finger.
- A text field's keyboard went on typing after the field was disabled.
- What has no label was called nothing by other programs. It is called what it is: Button, Switch, Value or Choices.
- A key that is held down entered its digit again and again.
- What an input method makes was typed twice into fields with parts.
- Whole numbers of more than seven digits were told rounded.
- The ends of a range, a pad and a stepper could be NaN, or the wrong way around.
- The place of the dial in an address wasn't known where zeros are left out, so the page didn't scroll there.
- **"Increase Contrast" does something**: lines are the strongest of the skin, faint text is as strong as the rest, and what was only filled has a line around it.
- Text grows as far as the system lets it, 3.1 times. A label and its value are below each other then if both don't fit, and a line without room gets smaller, down to twice its size, before anything is cut. Titles and addresses stay at twice
  their size.

## In the simulators of an iPhone and an Apple Watch (2026-12-29)

It ran there for the first time, with iOS and watchOS 27.3. `Example/KitGallery.xcodeproj` is the gallery as an app for both, with the tests that drive it. Nothing has another name.

New: `Gallery(skin:)` and `Gallery.pages`.

What was wrong on both:

- **All that a dialog has was called as the dialog itself**, for VoiceOver: "Keep" and "Delete" were both "Delete this recipe? It is gone from all your devices."
- **The pin pad said how many digits there are** to whoever reads the screen for somebody, such as a test.
- A page didn't scroll if the finger came down on a slider, a track, a chart or whatever else is dragged sideways.
- Right to left: 192.168.1.10 was "10.1.168.192", units came before their numbers, the handles of all sliders and marks of all scales were mirrored but not the scales, keypads began with 3, and arrows pointed the
  wrong way.
- What VoiceOver finds in a field, a time picker, a range, a stepper, a pad or a colour picker was beside where it is, partly beyond the screen.
- The label of a small dial ran into its arc. It has no icon there now. A list ended above the edge of the screen.
- With the largest text: the label of a field gave way to what is said about it ("B..."), numbers of a calendar and of a scale touched, and a gauge lost its unit.
- A progress bar and a stepper without a label had a value and no name.

On an iPhone:

- The keyboard covered the field that it types into. All of its box shows now, and nothing gets smaller because there is less room.
- A long press on a text field that somebody had emptied gave no menu, and the next tap put the keyboard away.
- Bytes didn't show while they were typed, and the mark stayed on the first box of a code. A code was autocorrected. A tap between the boxes did nothing; it opens the keyboard now.
- An arrow of a real keyboard was a letter for the field with the mark, and did nothing.

On an Apple Watch:

- **The crown wasn't the dial on any page that can scroll**: the system gave it to the page. Nothing there scrolls by itself now.
- **Nobody could enter text**: the page heard the tap on a field first, and a code or bytes never opened anything.
- The system drew a plate behind each field, and one behind the boxes of a code.

## The fifth round of the catalogue (2026-12-28)

All 130 components, 30 of them new: `KitLevel`, `KitAttitude`, `KitCompass`, `KitAxes`; `KitThermometer`, `KitHygrometer`, `KitBarometer`, `KitAltimeter`, `KitAirQuality`, `KitLightLevel`, `KitWind`; `KitBattery`, `KitPowerMeter`,
`KitPosition`; `KitDistance`, `KitPresence`, `KitTank`, `KitScale`; `KitPulse`; `KitClock`, `KitWeekdays`, `KitDatePicker`; `KitDonut`, `KitUsageBar`, `KitStatusDot`; `KitPad`, `KitReorderList`, `KitPager`, `KitBottomBar` and `kitDrawer`.

What an app has to change:

- **A slide confirms at its end**, for a finger and for every dial, and no longer at a press or a tap on the handle. A finger that goes to the end and back again has confirmed.
- `select` is `.noEffect` for a segmented control, a radio group, tabs and swatches that have nothing to choose from. It was `.unknownOption`.
- `.confirm` on `back` without a key is `.badArguments`. It was `.unsupported`.
- If the app gives a tag field fewer tags, the dial goes to the place for another one. The last tag of a required field gives another key when it is taken away.
- A skin made with an earlier `kit-skin` lacks `wheel.fading`: make it again. `WheelColors` has `fading`.
- `KitClock` is a component now. `KitClock.running` is still there, and still the same.
- What `onChange` of a `KitStepper` gives has up to nine digits, where it had seven.

New:

- `KitSignal(label:known:showsDbm:noneAt:bestAt:)`, `setKnown(_:)` and `reads`.
- `KitWheel(ids:)` and `setItems(_:ids:)`, for words that are translated.
- `KitIcon.bolt`, `Stage.drawer(_:)`, `KitReorderList(items:)` with a binding.
- In `KitMath`: `Quantity`, `MeasureUnit`, `Measures`, `Vector`, `Orientation`, `Air`, `PlaceForm`, `PlaceText`, `TimeOfDay`, and `DateSetting.keep(from:to:turning:)`.

Otherwise than in the pictures of the LVGL kit: the horizon of `KitAttitude` is parallel to the lines above and below it. There it leans the other way. And the change that a barometer in inHg tells is
written to 0.01, where it says 0 there.

## The fourth round of the catalogue (2026-12-28)

All 100 components, 25 of them new: `KitHoldToConfirm`, `KitSlideToConfirm`, `KitReadFirst`; `KitDateField`, `KitDateRange`, `KitDurationField`, `KitCountdown`, `KitStopwatch`; `KitLineChart`, `KitBarChart`,
`KitLevelMeter`, `KitRangeBar`; `KitQrCode`, `KitLogView`, `KitKeyValues`, `KitCodeBlock`, `KitBadgeRow`, `KitStepProgress`; `KitTree`, `KitTransferList`, `KitTagField`, `KitComboBox`, `KitStepper`, `KitPinPad`; and
`KitGradientField`.

What an app has to change:

- `KitOperation` has a new case, `.confirm`, and `DialKind` has `.crownOrBezel`, which is what an Apple Watch says now. A `switch` over them needs both.
- `select` on a wheel without items, and `move` and `select` on a radial menu without any, are `.noEffect`. So is going to the last part of a breadcrumb: it was `.done` and did nothing.
- `.invoke` on a select or menu that is open already is `.done`, and nothing happens. It was `.noEffect`.
- A rating without a label is called "Rating" to others, and the cross of an alert without a title "Close".
- `KitWords.translate` gets 100 as the count of 2^64, and no longer the text.
- A made skin needs `wheel` and `area` for each ground, and `focus_glow`, `thumb_shade` and `tab_shine` in `anywhere`. Make yours again with `kit-skin`. `Anywhere` and `Ground` have them, too.
- `KitDate` is in `KitMath`. In `Kit` it has the same name as before.
- A test that hands `sleep` to a `Stage` and holds something hands in `clock` as well.
- `StatOptions` has `trend` before `icon`, `SparklineOptions` begins with `label`, and `EmptyOptions` has `action` and `onAction`. An empty state with an action is a place for the dial, and has the id of that.

New:

- `Stage.pressDown()` and `Stage.pressUp()`: both ends of a press. Return sends them.
- `reads` of a component: what it shows, in words. `Affordance.confirm` and `.readFirst`, also in `Registry.more`.
- `KitSparkline(label:values:marked:step:unit:)`, `KitStat(trend:)`, `KitEmpty(action:)`.
- `KitClock.running`, for a countdown or a stopwatch.
- In `KitMath`: `DateOrder`, `DateSetting`, `LengthForm`, `Series`, `Conversion`, `ColorGradient`, `QRCode` and `QRLevel`; in `KitDate` the day of the year, the week and the days until another.

Without a change to the names:

- What stands between parts that are read out comes from the words. VoiceOver reads a stat, a row, a moment, an alert, a card and a dialog that way, and says of an accordion whether it is open or closed.
- The colours of the rows of a wheel, the glow of the focus, the shade under a thumb and the shine over a tab are those of the catalogue.
- What is typed into the text field of the system before that was drawn again is added to what the field has by now. It could be taken twice.

## The third round of the catalogue (2026-12-28)

What an app has to change:

- The list of a chooser is `<id>-list` and its ring `<id>-ring`, by the id of the **chooser**. It was that of the list.
- `KitCodeField` has a binding, and `onChange(text, valid)` before `onDone`. `value` and the option take half a code; `CodeFieldModel.value` is still empty until it is whole, and `entered` has the rest.
- A field holds a value of your app that isn't valid. `KitHostField(value: "nas.")` shows that and says why, and was empty before. A port of 70000 leaves what was there.
- `.select()` without an option on a keypad or a keyboard is `.unknownOption` while no key has the focus. It typed the first one.
- A nudge that changes nothing is `.noEffect` for everything, also all the way around. So is a move in something without choices.
- A code in a longer text isn't found in it any more: `Your code is 456` is refused.
- `Stage.dialTurnsOnly` goes by the new `Stage.dial`. On an Apple Watch that is the crown, as before.
- The id of a `KitCard` and a `KitMenu` without a title or label is `card` and `more` in every language.
- `Skin` has `anywhere`, and `Ground` and `BoxColors` more colours. A skin written out by hand needs them; better load one with `Skin(json:)`.
- A range slider says `19 - 23`, with a hyphen. Letters on a tiny screen are 8 points.

New:

- `changed` and `now` on everything with a value, with `setChanged(_:)` and `setNow(_:)`.
- `KitWords` and `Translations/`: every word can be translated.
- A real keyboard types into the parts of a field, and `enter(_:)`, `erase()` and `paste(_:)` do the same. What is pasted is taken whole or not at all: `refused`.
- `Skin(json:id:)` and `Skin.all(json:)` load a skin while the app runs.
- `setChoices(_:)`, `setItems(_:)`, `setCount(_:)` of a wheel, and `setColors(_:)`.
- `DialKind`, `StageView(dial:)`. The arrows of a calendar are actions for VoiceOver.

Without a change to the names:

- What was said to be chosen before there were choices counts once there are.
- If what the dial was on is gone it stays at the number, or at the last one if there are fewer. It could be left beyond the end.
- A wheel whose value is gone gives its context another key.
- The ring of an open menu follows its items. It closed before.
- `@ . -` and `. - /` aren't on a page of a keyboard twice.
- No colour is mixed here any more, but for what is under a finger, glows or moves: rows of lists, alerts, avatars, switches, toasts, faint lines and the like come from the catalogue.
- What the text field of the system can't keep is refused whole and says so. It was cut off, and could stay on the screen.

## The second round of the catalogue (2026-12-28)

All 75 components, 21 of them new: `KitIpv4Field`, `KitIpv6Field`, `KitPrefixField`, `KitMaskField`, `KitCidrField`, `KitPortField`, `KitMacField`, `KitHostField`, `KitSignal`,
`KitNetworkRow`, `KitColorField`, `KitAlphaSlider`, `KitChannels`, `KitSwatches`, `KitColorWell`, `KitKeyboard`, `KitTextField`, `KitSecretField`, `KitSearchField`, `KitCodeField` and
`KitHexField`. `KitColorPicker` has `saturation`, `alpha`, `layout` and `onRgba`. The library `KitMath` has the arithmetic without SwiftUI.

What an app has to change:

- `.flip` is `.flip(on:)`, and is refused without it. Play is a toggle called "Play"; an `.invoke` on it is `.unsupported`.
- An option for something that has none, also for `back`, is `.badArguments`. It was `.unknownOption`.
- `operate(_:_:in:)` only takes the key of what is offered now, also for `back`.
- A nudge that changes nothing is `.noEffect`, also for a range slider and now playing.
- `Stage.back()` is true again for a dialog that can't be left: it is used up, and the dialog stays. `back` from others is still refused.
- `Stage.dialPresses` and `StageView(dialPresses:)` are `dialTurnsOnly`, the other way around. On a watch it is true from the start.
- `KitCarousel(page:)` is `KitCarousel(chosen:)`. The ids of its pages come from their labels.
- `KitBreadcrumb(onChoose:)` is `onChange`. The `onChange` of a rating gives an `Int`, and that of a colour picker the colour, hue, saturation, lightness and alpha.
- An alert without a title has the id `close`.
- `Factory.page` takes what is in a page as its `children`. The rows of a list are its `items`.
- Colours: a skin has `grounds`, with every colour that a control can have on each. `KitRGB.readable(on:atLeast:)` is gone, and changing `skin.colors` alone doesn't change buttons.
- Text is a little larger, as in the catalogue: 26, 34 and 64 where it was 25, 33 and 62.

New:

- `disabled`, `whyDisabled` and `hidden` are options, `loading` is one of a button, `onClosed` of what opens, `centered` of a sheet, and `onFocus` of a list. `kitDisabled(_:why:)`.
- `ListModel.setItem(_:)`, `.showOnly(_:)`; `AlertModel.set(title:text:)`; `Stage.newPage()`, `.keyboard`; `Registry.key`, `.more`, `.operate(_:)` with data; `Factory.change(_:_:to:)`; `Skin(from:)`.

Without a change to the names:

- A list, a carousel, choices, swatches and a wheel stay with what they are on when others come or go before it. If it is gone, the context has another key.
- A time picker tells a minute that nobody touched as the app gave it.
- An alert that a person closed shows again when it says something else.
- A new toast waits while another one has the focus.
- Each press that takes hold of something with several values begins with its first. `back` lets go of a list if there is something else for the dial.
- What had the dial and is disabled or hidden is where the next turn goes on from.
- A position stays within a song that got shorter, dots and steps within fewer, and a calendar takes any numbers for a day.
- The keys of a keyboard reach a keypad. While the system's keyboard types into a field, its keys aren't the dial's.

## After the first review (2026-12-28)

What an app has to change:

- **A value that is given is so.** `KitSlider(value: 40)` stays at 40 until the app gives another value. It was only a
  start before. Leave the value out, or give `KitSlider(SliderOptions(value: 40))`, for one that is the component's own; use
  a binding for the rest. The parameters for values are optional now. This holds for everything with a binding, for
  `hue` and `light` of `KitColorPicker`, and for `playing` in the `transport` of `KitNowPlaying` if that has an `onPlay`.
- `Stage.back()` is false for something open that can't be left. It was true. `back` isn't offered there, and
  `operate("back", …)` answers `.unknown`. `operate("back", …)` closes what is open, also while something in it is held.
- `Stage.press()` with nothing in focus only shows where the dial is. It never holds or turns.
- A tap beside all controls no longer presses what has the focus. `Stage.dialPresses = false`, or
  `StageView(dialPresses: false)`, brings that back.
- `AffordanceContext.key` is a `String`, the same as in the document (`"main#0"`). It was an `Int`.
- `Registry.Source` has no `boot`. It is `Registry.boot`, set once.
- `Outcome` has a new case, `.stale` (`op.stale_context`).
- A toggle can only be set to 0 or 1. Anything else is `.badArguments`; it counted as on before. An `.invoke` with an option
  on something without options is `.unknownOption`; the option was ignored before.
- `.focus` on a disabled select or menu is `.noEffect`; it could be entered before.
- `Stage.focus` and `Stage.turn(to:)` do nothing for what is disabled, hidden or covered.

New:

- `Registry.operate(_:_:in:)` takes the key of the context that was seen.
- `Stage.page`, and `page:` of `StageView`.
- `Component.canBeUsed`: it and all it is in are enabled. What is in something disabled is offered as disabled.
- `Metrics.tiny`, and the layout for a stage of less than 128 points on its short side.

Without a change to the names:

- What is held lets go when it can't be used any more, and the list of a select closes with it.
- A busy button stays a place for the dial.
- Ids are unique also in lists and choices, and among those that are made from others (`scene-options`, `heat-low`). `back` is
  reserved. Two sheets over each other have two context ids. A choice without letters for an id is `item-1`.
- Views always use the functions they were given last. They kept old ones if nothing else had changed.
- Rows, wheels and marked days follow the app's data, and the registry is told. So does what is in an open sheet, popover or
  dialog. If a binding stays true, what was closed is open again.
- A stage has another context key once nothing of its last page is left.
- Values are kept in their range from the start. `Registry.entered` is empty when what it names can't be used.
- An alert's `onClose` is called after it was hidden, so an app can keep it.
- A key that is held down presses once.
- A `.nudge`, `.move` or `turn` of any size is safe.
