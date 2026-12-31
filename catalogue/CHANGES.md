# From the seventeenth round to the eighteenth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 310 to 328 are new. The ports of the seventeenth round had asked the original nine things, three pickers can have none now, and most of the fields without a type have one. No component is new.

**What breaks** if you only read the new files with your old code:

- `v` is 18 in `components.json`, `skins.json`, `icons.json`, `metrics.json` and `shown_as.json`. Skins, icons and sizes are the same.
- **A renderer of A2UI draws something else: `DateTimeInput` of the basic catalog with only `enableTime` is a `time_field`** and no `time_picker` any more (318). Every page of an agent with a time by itself looks another way, and offers an action and its parts where there were two ranges. `a_slider_and_times` has it, the only one of the 108 cases from before that is another.
- **A step of a case with `type`, `backspace` or `paste` has `into` beside `do`:** the field that it goes into (313). A reader that refuses what it doesn't know has to know it.
- **`value` of `color_well` and `date_picker` and `date` of `calendar` can be null and the empty text,** and so can what their callbacks are told, where there may be none.
- **The years of a `date_picker` without `first` and `last` are 1900 to 2099** (321). They were a hundred before the value to a hundred after it.
- The empty text has the reason `required` in four files where it had another: `channels.json`, `color_well.json`, `colour.json` and `gradient_field.json` (317).
- `valid` is true for none in a `code_field` that may have none, also when a person took it away (316).
- In `none.json` five fields tell `on_done` besides, as they have it now: `hex_field`, `date_range`, `prefix_field`, `mask_field` and `note_field`.
- **In `shown_as.json` seven components went from `without_type` to `typed`,** and each in `typed` can have `only_if`, `ends`, `without_first`, `without_last` and `begins_with_one`. The `type` of a word in `takes` can be `number`, and beside it can be `more`. **An engine that reads `empty: true` of a `color_well`, a `date_picker` or a `calendar` and doesn't look at `begins_with_one` draws black or today for a field that has nothing yet.**
- In C++ only: a callback of a `calendar` has a `FieldDate`, which is a `Date` for who wants one. `Calendar::set()` says whether it took it. `value` of a `ColorWellOptions` and a `DatePickerOptions` is optional. A field of your own whose last places are none of its value says so with `beside_value()`.

**Cases of the stage from before: 17 of 251 are another.** One by its rule, `none_in_place_of_what_is_kept` (310). Three only in the list of years: `nothing_new_goes_by_time`, `done_said_by_others` and `done_with_what_opens`. And 14 have `into`, the first one among them, with nothing else changed in the other 13. Of the 68 pages one is another, `week`, by its years. In `cases/shown_as.json` seven that said that there is no type are gone, and seven have other words in `says`. Every other component, option, id, default, word, skin, icon and size is as it was. New are 13 cases of the stage, 43 of `shown_as.json`, three of A2UI, two pages, 13 options, a word and a reason.

## 1. Read the files again

- `components.json`: 13 options, and `known`, `is_empty`, `set_unknown`, `clear` and `set_allow_empty` of the three pickers. Their values have `null_for_agents`, as those of a field.
- `words.json`: `part_half`. `reasons.json`: `between_steps`.
- `into` in the runner of your cases. If your letters went to the field that the dial is on, `done_with_letters` was right by luck.

## 2. Where the dial stays (310)

In what your fields share. Remember on which of three the dial is: a part of the value, a place beside it such as the eye, or the place for none, and not only its number. Look at that after each change of how many parts there are, also when the app says it, and also under something that is open.

| Case | |
| --- | --- |
| `none_in_place_of_what_is_kept` | After `was_taken` the dial is on the first place and not on the one for none |
| `nobody_is_taken_to_none` | A shorter text, a longer one, with an eye and without |
| `none_goes_and_comes_back` | The place goes while the dial is on it: the last part. When it is there again nobody is on it |

## 3. What you asked (311 to 317)

| | |
| --- | --- |
| The half of the day | `part_half` as the name of that part for a screen reader, and `am` or `pm` as its value |
| Tags and a gradient | `set_unknown()` does nothing. `tags_and_a_gradient_are_known` |
| A part of an empty date | The number that was said, and the rest of `today`. `a_part_said_into_an_empty_date`: also the 31st into February, and a part of a range |
| `valid` | What `is_valid()` says, everywhere. `a_code_that_can_be_none` |
| The empty text | One function, one reason |
| Swatches | A page that says a colour that isn't there has none chosen: `a_color_that_isnt_among_these`, for an agent |

## 4. `on_done` of six more, and half a value (328)

`done_with_all_that_have_a_type`, `half_a_value_isnt_done_with`. What is easy to get wrong: Enter in a mask that is half typed tells of the one from before, as that is still the value. The same goes for a year of two digits in a `date_field`, which had `on_done` before. The kit's own key on the keyboard for bytes says it, too.

## 5. Three pickers (319 to 322)

"Three pickers" in [README.md](README.md). Give them the state that your fields have, and not one of their own.

| | |
| --- | --- |
| A place for none | It keeps its room while there is none. In a calendar it needs none: the last five places of the sixth week never have a day |
| `--` on wheels | A turn from none begins with today, and tells also if it comes to the same number. A turn from what nobody knows does nothing, and a finger can't pull it |
| The well | It opens on black and tells nothing, until something is set. That can be black, too |
| `first` and `last` of a calendar | Turned far beyond an end it is on that. By the month as well |
| The years | From the options alone |

`a_well_without_a_color`, `a_day_on_wheels_that_can_be_none`, `a_month_without_a_day`, `pickers_that_nobody_knows`, `a_calendar_with_a_first_and_a_last_day`, and `pickers_without_a_value` for an agent.

## 6. A length of time in steps (323)

`a_length_of_time_in_steps`. A part has a step now, for the wheel, for `nudge` and in the document. A number between two is typed, shown and refused.

## 7. An agent (318)

`a_slider_and_times`, `a_time_by_itself`. The callback has the text and `valid`, and no longer an hour and a minute. Seconds go into the field, and what is after them stays in the data.

## 8. What an engine reads (324 to 327)

"Values that have a type" in the README. The new cases of `shown_as.json`: six types, a private text, the three pickers on a device of round 17 and of 18, a date beyond the wheels, and steps. `tools/shown_as.py` has the whole of it in `can_be()`.

## 9. The two programs

An app that says no, and what is set is what would be made. Both have to run on the three pickers with `allow_empty` on, and with none said by others. **Take the exception for the years of a `date_picker` out**, if you have one. In the original they found nothing in what was there, and that two things in the program itself were chosen badly: an answer of the app that the hand had set as well, and one that a calendar with a last day can't show.

# What each platform chose in round seventeen, and has to change now

What isn't here for a platform wasn't looked at there. From what the ports said, not run here.

| | Web | Swift | Kotlin |
| --- | --- | --- | --- |
| The dial on the place for none (310) | Look | **Would have changed the rule: it is changed** | Look |
| A part of an empty date (314) | Gives the day that was said. Look at the 31st | The same | Look |
| `part_half` (311) | New | New | New |
| The empty text of a colour (317) | Look | Look | Look |
| None in three pickers (319) | New | New | New |
| `DateTimeInput` with only a time (318) | **Another component** | **Another component** | **Another component** |
| The flaky test with a mouse in WebKit | **`keys.spec.ts:102`**, from before | | |
| Translations | Two more words | Two more | Two more |

The original had to change as well: 310, 312, 314, 316, 317 and 321.

# From the sixteenth round to the seventeenth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 290 to 309 are new. It is about values that have a type: an engine that draws them with this kit said what it missed, and the ports of the sixteenth round had questions. Two components are new, `time_field` and `unseen_field`.

**What breaks** if you only read the new files with your old code:

- `v` is 17 in `components.json`, `skins.json`, `icons.json`, `metrics.json` and `shown_as.json`. Skins, icons and sizes are the same.
- **The `value` of 19 fields can be null**, and that of four that have a number, `port_field`, `prefix_field`, `duration_field` and `note_field`, also the empty text: `can_be_none`. The same goes for the argument of their `on_change` and `on_done`, where there may be none, and for what `value()` gives.
- **`set` without a value and without `option` is `bad_args` for a field as well.** The original took it for none. An `option` that is there and empty is none, and is refused where there may be none.
- **The reason for the empty text is `required`** in every field that has to have something. It was `not_a_port`, `not_ipv6` and so on in ten of them.
- In `shown_as.json` all fields with a type have `empty: true` and `unknown`. **`unknown` has to be looked at for a field without a value**: it says since when a component can show that nobody knows it. `takes.empty` of the two for text is `allow_empty`, and `before` it was `required`.
- Where there may be none a field has a place more for the dial, and is a little narrower. So it is with `date_field`, `date_range`, `ipv4_field` and `host_field`, which had `allow_empty` before.
- `rules` in `metrics.json` has `signs`, `control` and `none`. A case of `fits.json` can have `letters`.
- In C++ only: `value()` of those four gives a `FieldNumber`, which is a number for who wants one. A field of your own has `parts()` in place of `stops()`, and `why_it_wont()` in place of `why_not()`.

Every other component, option, id, default, word, skin, icon and size is as it was. All 236 cases of the stage from before are the same to the letter, and so are all 65 pages and all 104 cases of A2UI. New are 15 cases of the stage, 22 of `shown_as.json`, 16 of `fits.json`, four of A2UI, three pages, and `none.json`, `time_field.json` and `unseen_field.json`.

## 1. Read the files again

- `components.json`: `can_be_none` and `null_for_agents` of an option, two components, `allow_empty` of 14 more fields, and six methods that all fields have: `hold_value`, `known`, `set_unknown`, `is_empty`, `clear` and `set_allow_empty`.
- `reasons.json`: `not_a_time`, `not_known`, `another_by_now`. `words.json`: `entered` and `time`. `none` is used by every field now.

## 2. A value, none, and what nobody knows (290 to 294)

"A value, none, and what nobody knows" in [README.md](README.md). Give all fields one state for it, in what they share, and not one each.

| | |
| --- | --- |
| Three states, not two | An empty text for both none and what nobody knows is what most of us have. Then a machine that hasn't answered looks as if somebody had taken its address away, and leaving the field says so to the app |
| `cases/none.json` | 28 cases for each of 19 fields: how many places, what is in it, what is told, what others hear |
| The place for none | One more after the last part, only while there is something, also something that nobody knows. A press and a tap do the same. The tap mustn't open the keyboard |
| Where the dial is after it | On the first part, not held. If the app says no the place is there again |
| What begins from none | What the field has without a value: `today` of a date, `first` of a time, 80 of a port. Not what was there before it was taken away, or one that is set isn't one that is made (262) |
| Nobody knows, and somebody types | It begins as an empty one. A turn does nothing |
| Nothing moves | The room of the cross stays while there is none |

`none_by_the_dial`, `none_by_a_finger`, `none_said_by_others`, `a_field_that_nobody_knows`, `an_app_that_wont_have_none`.

## 3. `time_field` (295, 296)

"A time of a day" in the README. It is `date_field` with other parts. `cases/time_field.json`, the pages `times`, and `a_time_in_parts`, `a_time_keeps_its_seconds`, `a_time_with_am_and_pm`. Easy to get wrong: a paste without seconds into a time that has some, 12 AM, which is 0, and turning the hours with `twelve`, which goes on into the other half.

## 4. `unseen_field` (297 to 299)

"What is kept elsewhere" in the README. Take what your `text_field` is made of, and the end of the box of `secret_field`. Then look for the mark and for what is typed: in the tree of a screen reader, in what a page can be asked for, in what your toolkit prints for a test. Only a person's own text field has what they type. `cases/unseen_field.json` goes without a screen.

## 5. `fits` without a stage (301, 308)

What it takes is a skin, metrics and what measures letters, with the person's own size of these. **Where yours needs a stage on the screen, take that out**: an app has kept an empty one there only to ask. The cases with `letters`, and one for a `radio` with an icon.

## 6. What an engine reads (300)

`empty`, `unknown` and `takes` in "Values that have a type". The new cases of `shown_as.json`: a field without a value and with an empty one, on a device of round 16 and of 17, and times with and without seconds.

## 7. An agent (309)

Null in the data is no value that nobody knows for a field, but one that isn't filled in yet: `null_for_agents`. The empty text is none, also for a number. `none_and_nothing_there`, `a_time_of_a_day`, `a_text_that_never_comes`, `choices_taken_away_and_given_back`.

## 8. What the ports asked (302 to 307)

| | |
| --- | --- |
| `hold_value()` | It is in `field_methods` |
| An app that takes a change and says the old value later | `taken_and_taken_back`. A component that thinks an old value is late news fails it |
| After which signs a value may be broken | `signs` in the `rules` of `metrics.json`: `:./-,;` |
| A control's height | Rounded down after the density: `control` in the `rules` |
| Choices taken away and given back | `choices_that_come_back` for an app, `choices_taken_away_and_given_back` for an agent |
| What can't be shown at all | `a_value_that_cant_be_shown`. In the original a well, channels and a day on wheels are made anew for an agent now, as a field was |
| The line above the keyboard | Called what its field is called: `the_line_above_the_keys` |
| A prompt | Heard as a hint, by what the platform has for that |
| Icons of a `radio` | There are none |

## 9. The two programs

An app that says no, and what is set is what would be made: both have to run on the two new components, on every field with `allow_empty` on, and with none said by others. In the original they found nothing new in what was there.

# What each platform chose in round sixteen, and has to change now

What isn't here for a platform wasn't looked at there. From what the ports and an app said, not run here.

| | Web | Swift | Kotlin |
| --- | --- | --- | --- |
| None and what nobody knows, in one state for all fields (290, 294) | New | New | New |
| A place for none (291) | New | New | New |
| `time_field`, `unseen_field` | New | New | New |
| The empty text of an operation (293) | Look | Look | Look |
| `fits` without a stage (301) | Look | Look | **Needs a stage on the screen: take that out** |
| A control's height rounded down (302) | Look | Look | Look |
| The line above the keyboard (306) | Look | Look | Look |
| A prompt as a hint (307) | Look | Look | Look |

The original had to change as well: 290 to 294, 305 and 306.

# From the fifteenth round to the sixteenth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 279 to 289 are new. It is a small round, and no component is new. An app that draws the kit on five kinds of device used it for a day and said what it missed, and an engine had numbers about the kit that belong here.

**What breaks** if you only read the new files with your old code:

- `v` is 16 in `components.json`, `skins.json`, `icons.json`, `metrics.json` and `shown_as.json`. Skins, icons and sizes are the same.
- **In `shown_as.json` the five components for a choice have `most`, and four of them `none`.** Who took `most` for the sign of a list has to look at `kind`. In `cases/shown_as.json` a control can have `options` and `selected`.
- In `components.json` the five have a method `fits`, and `choices` in `shows`. `cases/fits.json` is a new file, about `arx::fits`.
- `rules` in `metrics.json` has `finger` and `row`.
- **A number that no option has chooses none** (285), where it changed nothing before in the original: `choose` and `chosen`.
- In C++ only: `Row` can be higher than it was. A component of your own that keeps its label in a place of its own gets `relabeled()`, and one that has to know whether the app is being told has `telling()`. `wrap_text()` can break an address after its signs.

No component, option, id, default, word, skin, icon or size is gone or another. All 227 cases of the stage from before are the same to the letter, and so are all 65 pages and all cases of A2UI. New are nine cases of the stage, seven of `shown_as.json`, the 129 of `fits.json` and five methods.

## 1. Read the files again

- `shown_as.json`: `most` and `none`. `components.json`: `fits`.
- `metrics.json`: `finger` and `row` in `rules`, for a person to read.

## 2. An app that says no (279 to 283)

"An app that says no" in [README.md](README.md). A platform whose components show what the app passes has most of it for nothing. Do the cases first, then the program.

| Case | |
| --- | --- |
| `an_app_that_says_no` | The app sets the old value inside of the callback, and the component then puts the hand's in, as it was in the middle of that. Or the old value is the one that was passed before, so nobody notices that it was said again. Or whoever asked from outside is told `no_effect` |
| `an_app_that_says_no_later` | The same after the callback. With `-1` nothing is chosen |
| `no_while_a_finger_is_down` | The thumb jumps back under the finger. Or the no is forgotten once the finger is up. If the app was told of something newer since, what it said before that is out of date, and it has to say no again |
| `no_isnt_done_with` | `on_done` is told of the value that the app has just put there: when the focus goes, as it is another than at the beginning, or after a whole value from outside |
| `two_callbacks_and_a_no` | `on_time` reads the hour anew, and tells the app its own |
| `a_color_that_was_taken_away` | It comes back as `color-4` |

**The program:** every component of the pages that a hand can change, each callback answered with what was there, with that but later, and with something that neither had said. By others' operations, the dial, a finger on each place, drags in five ways, a keyboard, and what opens. Afterwards what is offered is what a new one offers that is made from what the app said, and it looks the same. And the app is told of nothing that it said. `lvgl/test/says_no.hpp` is one. It found a write beyond the end of a list, where an app answers with fewer colours.

## 3. What is set is what would be made, with other values (285)

`a_choice_that_isnt_there`, `marks_said_in_any_order`. Then let your program set each number to others, also far beyond its ends, each switch the other way, each choice to each other one, also options that nobody had said, and the first record of each list. Compare what is drawn as well. What it found in the original:

| | |
| --- | --- |
| `segmented`, `radio`, `tabs`, `bottom_bar`, `select`, `combo_box` | Told of an option that isn't there: kept the one before. None is chosen |
| `wheel`, `carousel`, `line_chart`, `bar_chart` | The same. It is the nearest end, or the last |
| `tabs` | Without any for a moment, and then some: none was seen |
| `button`, `menu`, `slider`, `range_slider` | Made without a label and given one later: it wasn't drawn |
| `waveform` | Marks that were said from the first to the last stopped at the one after them, as that hadn't moved yet |
| `calendar` | A week that begins with day 8 read beyond the end of a list |
| `color_picker` | On a square black forgot how much colour there was, so the next light one was grey |
| `piano_roll` | A step that is none, or longer than all of it, changed nothing. A note that went and came back wasn't selected any more |
| `step_sequencer` | A length of 0, which is all of it, was 1 |
| `xyz_surface` | A mode that isn't offered stayed among those that are, after it was left |
| `list` | Without items its title stood where the item had been |
| `compass`, `wind` | An arrow that went around past north ended a hair beside where it is made |
| `scale_chooser`, `signal`, `network_row`, `pulse`, `dots`, `steps` | An agent's message: a value that the method refuses, the strength and the share said together, and `now`, which is a number of these two and a text of all others. The dots never moved |

## 4. The name of a field (284)

`a_field_with_a_prompt_has_a_name`. If a field has one of the system's in it, that one needs the same name, set by you: neither the prompt nor the value is one, and an empty label is none. Look with the system's own inspector, with a prompt, with a value and with neither.

## 5. Rows (286)

`row` in `rules` of `metrics.json`. Look at "Name server" with an IPv6 address of full length, on a round screen of 466 and one of 240, in every skin, and at each field with the longest value that it can hold. `full_length` in `lvgl/pictures` has the rows.

## 6. A finger beside a small part (287)

`finger` in `rules`. The mark, the pictures and the boxes stay as they are: only what a tap is for is another. Watch out for two that are close to each other, as the larger area of one mustn't take what belongs to the other. A test can go through all parts that are smaller and try the places beside them, as `large_enough_for_a_finger()` in `lvgl/test/test_sixteenth.hpp` does.

## 7. Does it fit? (288, 289)

`fits` takes the options and the width, and what says the skin, the font and the sizes, and makes nothing. **Let it go by the same function as your layout**, and test that: make the component, look whether anything is cut, and compare. Then `cases/fits.json`, which has how wide each name is, so it doesn't matter what font you have. It needs a way to hand that in: what measures a name is an argument, or a thing that a test can replace.

| | |
| --- | --- |
| `segmented` | A part is all the width without the edge on both sides, by the number of options. Its words have that, less 12 and less the icon with its gap |
| `bottom_bar` | A part less 4. The icon is above |
| `tabs` | All of them beside each other, each with its words, its icon and 16 on both sides |
| `radio` | The width less the circle, the gap and 14 on both sides. With a height the rows have to have room in it, each as high as a control |
| `wheel` | The width. Any number of items |

# What each platform chose in round fifteen, and has to change now

What isn't here for a platform wasn't looked at there. From what its app and its port said, not run here.

| | Web | Swift | Kotlin |
| --- | --- | --- | --- |
| An app that says no (281) | Goes back to what the app passes. **Look at the no inside of the callback and under a finger** | The same | The same |
| `on_done` and what the app answered (282) | Look | Look | Look |
| A field with a prompt (284) | Look | **The system's field has an empty label** | Look |
| The program with other values (285) | Look | Has one. **Compare pictures, too** | Look |
| Parts under a finger's size (287) | Look | Look | **The switches of a channel and the days of a week, below 48** |
| `fits`, `most` and `none` (288, 289) | New | New | New |
| Sizes of the kit's own `svg` | **An app's bare `svg` rule makes them small** | No matter | No matter |

The original had to change as well: 280, 282, 283, 285, 286 and 287, and it is where 279 and 281 weren't written down.

# From the fourteenth round to the fifteenth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 260 to 278 are new. It is a small round, and no component is new. Two faults were found by messages that nobody would write, xlinx settled what a value with a type is, and its devices asked for three things.

**What breaks** if you only read the new files with your old code:

- `v` is 15 in `components.json`, `skins.json`, `icons.json`, `metrics.json` and `shown_as.json`. Skins, icons and sizes are the same.
- **`patterns.json` has `work` beside each pattern**, and `writes` in `renderer.json` can have `without`. A reader that refuses what it doesn't know has to know these.
- **How much a pattern takes is counted to the last one.** With another count `a_pattern_that_takes_all_there_is` comes out otherwise.
- `common_options` has `part_names` in `parts`, so the eleven that name that group have one more option.
- In `shown_as.json` each part of `together` has `names`, each component there `named`, and `time_picker` a third part, `second`. In `typed` a length of time has another form, a text 200 letters, and `takes` has `empty` and `step`, of which `type` can be a list of numbers.
- `return` in the cases of the stage is Enter, which is something else than a press in a field that has `on_done`. In the cases from before it is the same.
- In C++ only: `Component::set_label()` tells the parts as well. `XyField::set_targets()` can say what each axis is for. `LetterField::take()` doesn't call `finished()` any more; `say_done()` does. An app that has a real keyboard calls `Stage::enter()` for Enter, and `press_down()` only if that says no.

No component, option, id, default, word, skin, icon or size is gone or another. All 215 cases of the stage from before are the same to the letter, and so are all 64 pages and all 95 cases of A2UI. New are 12 cases of the stage, nine of A2UI, 23 of `shown_as.json`, the page `part_names`, and 15 options: `on_done` of twelve components, `second` and `on_time` of a `time_picker`, and `part_names`. In `cases/shown_as.json` those about a length of time, an empty text and one that is too long are written anew.

## 1. Read the files again

- `components.json`: the 15 options, `set_part_names`, `second` and `set_second`, and `enter` of the stage.
- `ids.json`: `-second` of a `time_picker`.

## 2. The first of two (260)

`one_that_is_said_twice`, `one_pad_said_twice`. A grid and a sequencer that fill a map from their records have the last. Look also where a surface with drums looks for its pads.

## 3. What nobody named (261)

`faders_that_nobody_named`, `stages_that_nobody_named`. A change to a record that isn't there, where the list is empty and `writes` has `without`: put all of those into the list, with the change. Keep that list as a whole from then on, and look in it for the next one. If there was an exception in your tests for a list that an agent left out, take it out.

## 4. What is set is what would be made (262)

`set_as_it_is_made`, `a_name_that_goes_by_its_value`. Then write the program, as it finds more than any case: for each component of the pages, every option taken away and put back, each list emptied, every operation done, and each time what is offered compared with a new one that is made from the same options. What it found in the original:

| | |
| --- | --- |
| `cell_grid`, `transfer_list`, `xy_field` | Rows, items or targets that come later than the cells, the chosen or the axes. Say what goes by them once more |
| `envelope` | `stages` taken away: none, and not the four |
| `date_picker` | Another label, and its wheels had the old one |
| `duration_field`, `note_field` | A number beyond the ends: refused, and one that is made with it shows it and says why |
| `reading` | A number after a text, and neither was there |
| `menu`, `prefix_field`, `stepper`, `step_sequencer` | An option that is said no more: it stayed what it was |
| `breadcrumb` | The part that somebody went back to was chosen for others from then on |

A framework that draws everything anew from the options has most of these for nothing. Look at what a component keeps in a state of its own.

The same messages, with more of them, ended the program once: `a_secret_whose_place_is_no_more`. A secret was bound inside of an object, the agent made a list of that, and what goes along was looked through for the name. Run yours with a few hundred seeds, and not only with those that every build has.

## 5. How much a pattern takes (263)

"Patterns" in [a2ui/README.md](a2ui/README.md) has the five points, and `patterns.json` the numbers. Do those first: each says in one line where a count is off. Then `a_pattern_that_takes_all_there_is`. What is easy to get wrong:

- A class that is remembered costs nothing, or one that two steps lead to is counted once.
- The letters at the place where the pattern is found are counted, as they were looked at before the end was come to. Come to all steps of a place first, and then look at the letters.
- What is over the limit is taken from the others, too.
- `\w` in a class counts as four ranges, or a class as one more than it has.

## 6. When a person is done (274 to 277)

"When a person is done" in [README.md](README.md). First remember the value as the focus comes; then Enter; then what opens. The cases begin with `done_`.

| Case | |
| --- | --- |
| `done_with_an_address` | It is told when a part lets go. Or when the focus goes, though nothing is another. Or after what was gone to has been pressed |
| `done_and_what_the_app_says` | The app says back what it was told, and that is taken for its own value. Then nothing is told in the end |
| `done_by_enter` | Enter is a press of the dial, and goes on to the next digit. Or it tells of a value that won't do |
| `done_while_it_goes_away` | A platform tells that the focus is lost when it takes a control away, or disables it |
| `done_with_what_opens` | From one wheel to the next is taken for elsewhere. Or the picker that closes is told of twice, with the focus that comes back |
| `done_with_letters` | A search begins because somebody went to the next field |

## 7. A time with seconds (270, 278)

`a_time_with_seconds`, `a_time_and_its_seconds`. One option, a number or nothing. `on_change` has two arguments as before, and `on_time` three. Three wheels have to have room on the smallest round screen: they have less beside their digits there.

## 8. Names of parts (271 to 273)

"What an app calls the parts" in [README.md](README.md), `parts_by_the_apps_names`, `parts_by_the_agents_names`, and the page `part_names`. What is written no case sees: mark a part of an envelope and look, with a name, with an empty one, and without. Then the letters.

## 9. For an engine and for a device of xlinx (264 to 270)

`typed` and `entered` in `cases/shown_as.json`, and `tools/shown_as.py`, which does both halves in a few lines. New: the form of a length of time, limits in that form, `step`, `empty`, 200 letters, and rows for a time with seconds.

# What each platform chose in round fourteen, and has to change now

What isn't here for a platform wasn't looked at there. Read in their code, not run.

| | Web | Swift | Kotlin |
| --- | --- | --- | --- |
| A letter in a class that comes again (263) | **Counts each time** | Stays | **Counts, also where two steps lead to the same one** |
| How many parts a class has | **As many as are written, not one more** | **`\w` in it is one, not four** | Stays |
| A letter that is no class | Stays | Stays | **Is one part** |
| The letters where the pattern is found | **Don't count** | **Don't count** | **Don't count** |
| The length of the pattern and of the text | **Doesn't count** | Stays | Stays |
| What is laid | **By steps, not by all that is in the tree** | Stays | Stays |
| The same pattern and text again | **Counts as much again** | Stays | Look |
| One that takes too much | Look | **Takes what there was for it, and leaves the rest to the others** | Look |
| `email` | Look | **Counts as well** | Look |
| Two records for one pad (260) | Look | Look | Look |
| `without` (261), and what is set (262) | New, and look | New, and look | New, and look |
| `on_done`, `second`, `part_names` | New | New | New |

The original had to change as well: 260 to 263, and all of the rest.

# From the thirteenth round to the fourteenth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 231 to 259 are new. It is a small round, and no component is new. It decides what the web, Swift and Kotlin found open in the last one, and has a few things for a device that draws a component in a scene of its own.

**What breaks** if you only read the new files with your old code:

- `v` is 14 in `components.json`, `skins.json`, `icons.json`, `metrics.json` and `shown_as.json`. Skins, icons and sizes are the same.
- The cases of the stage have three more steps, `point`, `lift` and `lost`, and `marks` in what comes of one. `marked` is there in one case with a dial, too: that with a mouse.
- **Each part in `together` of `shown_as.json` has `writes`**, and some have `takes_unit`. Who refuses what it doesn't know has to know these.
- An option in `components.json` can say `"agents": false`. Then A2UI's catalog hasn't got it. A program that makes the one from the other has to leave it out.
- In C++ only: each source and header includes what it uses of the C and C++ libraries, which a build for a page with a bare library found missing. `test/includes.py` looks for it. `SKINS_VERSION` is `CATALOGUE_VERSION`, in `arxenal/version.hpp`. `"loop_from"` and `"loop_to"` in `disabled_parts` of a transport are `"loop-from"` and `"loop-to"`.

No component, id, word, skin, icon or size is gone or another. All 199 cases of the stage from before are the same to the letter, and so are all 63 pages and all cases of A2UI. New are 16 cases of the stage, two of A2UI, two of `shown_as.json` and the page `units`, and eight options: `lets_through` of a `dial`, a `radial` and a `card_hand`, `marked_part` with `marked_part_held` for the eleven that have `disabled_parts`, `empty_middle` of a `color_picker`, `tempo_unit` of a `transport` and `level_unit` of a `mixer_strip`.

## 1. Read the files again

- `components.json`: the eight options and `set_marked_part`. `slowest` of a transport and `part` of `disabled_parts` say more than they did.
- `metrics.json`: `column`, `part_of_page` and `color_ring` in `rules` say it more exactly.

## 2. How a finger ends (102, 235 to 237)

First the steps, once for all: `point` with what `finger` and `pull` go to, `lost` as the platform's own cancel. What is easy to get wrong:

| Case | |
| --- | --- |
| `a_control_that_goes_under_a_finger` | The platform says that the finger lifted before it says that the view is gone, so the app is told a value, or a spring goes back. Or it says it in the middle of a layout, and what comes of it asks for another one. And a finger that is still down goes on to what has moved to where the control was |
| `a_finger_that_is_taken_away` | A cancel is taken for a lift: a row of a wheel counts, a slide confirms. A sprung dial does go back, and says so |
| `a_part_that_goes_dim_under_a_finger` | What the app said of the part waits for a finger that hasn't it any more. The next move takes the other end of the range. For a pad the finger goes on, and `held` stays true without a move in between |

## 3. What a hand has (233, 245, 247, 250)

- `an_amount_before_it_is_turned`: the amount goes by the hand from the first step that turns it. A hold alone changes nothing about what the app says.
- `one_way_of_a_square`: a finger on the square with the saturation dim has the other way, and the next turn goes on with that. The hue is only what a press of the dial begins with.
- `an_order_in_a_hand`: also an item that is new waits, and one that is gone.
- `a_view_in_a_hand`: the view of a roll waits by itself. What the app says of the notes at that time doesn't. Look that the view goes on from where it was when the finger came down, and not from what the app has said since.

## 4. Parts of a transport and of a pad (231, 232, 234)

`parts_of_a_transport`, `one_that_cant_be_pressed`. The second has a finger on something dim: nothing begins, so nothing ends. And one that is held when it goes dim: `on_hold` with false, and no `on_press`, also not when the finger lifts.

## 5. Words and the lowest tempo (241, 242)

`words_beyond_an_end`, `a_tempo_from_nothing`. Bring the value of a text between the ends before you compare it. If the words of a tempo are taken away again, a tempo of 0 is 1, and nobody is told.

## 6. A mouse, and a field without a dial (238, 239)

`dragged_with_a_mouse`, `a_field_where_nothing_turns`. Both were decided in the last round, and had no case.

## 7. What is seen (243, 244, 246, 248, 249)

No case sees these. Look at pixels, or at a picture, on the skin with two colours most of all:

- A control as wide as its stage has the focus: its edge, a dark line, and then the mark.
- A pad with one way dim, at several places: the thin line has gaps along it at each.
- A page of 390 has a column of 354.

## 8. In somebody else's scene (254 to 256)

"In somebody else's scene" in [README.md](README.md). `only_where_it_is_drawn`, `a_part_that_somebody_else_marks`, `marked_and_turned`. What is easy to get wrong:

- The ring ends at its edge. A dial that lets nothing through may take a finger a little beyond that, and one that does may not.
- A finger beside the ring is refused by the dial but doesn't come to what is behind, as the platform had found the dial for it already. Put something behind it and look.
- The mark is made with the focus. Then `noticed` is true, a value that was held lets go, or the next turn begins somewhere else.
- `x` and `y` of a pad, or `on` and `amount` of a cell, have the same mark.
- On a stage without a dial the mark isn't drawn.
- With two colours the mark around the bar of a lit pad is white on white.
- The version is written in the code by hand. Make it from `v` where you make the words, and `most` from `shown_as.json`.

## 9. A ring's name, units, and who writes a value (257 to 259)

- **A name in the middle of a ring** is there as a whole, in one line or in two, or isn't there. Try "Living room" and a word of thirty letters at 420, 280 and 150. With `empty_middle` nothing is there but the colour, also while a part is held.
- The page `units`: BPM, none, and the kit's own bpm; dBFS and dB. In `reads`, too, and what a strip's meter says. With `tempo_says` there is no unit, also if one was given.
- `writes` and `takes_unit` in `shown_as.json` are for who writes a device: with `writes` it leaves its own line for the value out, and without `takes_unit` and `unit` the unit has to be in the words. Look whether your components do what `writes` says of them.

## 10. An agent's surfaces (251 to 253)

`a_press_has_as_much_of_its_own` and `a_press_and_other_patterns_than_the_drawing` in `a2ui/cases/limits.json`: a full sum for what a person does, and a new one for the drawing after it. The second is for who keeps what a pattern found: there no two are the same. A class counts as many as it has parts, and no quarter of that. An option that a person changed doesn't go by what the option before it went by: reset that for each.

## Mended after the web, Swift and Kotlin had this round

All three found the same fault. Whoever read these files before that reads them again:

- `told` has `on_press` of `next` in `a_control_that_goes_under_a_finger` (step 12), `dragged_with_a_mouse` (4) and `a_part_that_somebody_else_marks` (9). A test that made room for that can take it out. No other callback of the 215 cases was left out.
- `only_where_it_is_drawn` has two more steps, 6 and 7: a finger just beyond the edge of the ring. The original took it for the dial up to 1.12 of its half. The three others didn't, and were right.
- `a_press_and_other_patterns_than_the_drawing` is new.
- [README.md](README.md) says that a component is scrolled into view before a finger comes down, that 101 for a `list` and a `log_view` is no limit of rows, and where the ring of a dial ends.

# What each platform chose in round thirteen, and has to change now

What isn't here for a platform wasn't looked at there, or it does it already. The cases say more than this does.

| | Web | Swift | Kotlin |
| --- | --- | --- | --- |
| `loop-from` as the name (231) | Stays | Stays | Stays |
| "Tap" beside a dim tempo (232) | Stays | The dial passes it by: look at `can` there, as only its looks go by the tempo | Stays |
| The amount of a held pad (233) | Stays | **From the first step**, and not from `handHas` when it is taken | Stays |
| A momentary pad with `on` dim (234) | Look | Look | Stays |
| A finger whose control goes (235) | Look at a pointer that is still down | Stays, with `FingerNews` | Stays, also that the app's state has what it said last |
| A part that goes dim under a finger (237) | Stays in that what waited is so at once. The finger may not go on to the other end | Look | Look |
| What letters go into without a dial (239) | Look | Stays | Stays |
| Words beyond an end (241) | Stays | **They are those of the end** | Stays |
| The lowest tempo (242) | **1 without words** | **1 without words** | Stays |
| Two colours: the mark on an edge, gaps in a thin line (243) | Its gaps stay. Look at the mark | Look at both | Stays |
| A bar behind a dim handle (244) | Stays | Stays: the original does the same, and doesn't draw the handle whole first | Stays |
| One way of a square is dim (245) | Look | Look | Stays |
| The middle of a ring of hues (246) | Look | Look | **40 further in than the arcs, of which 12 don't get smaller** |
| A column of 354 (248) | **Round the sizes first** | Look | Look |
| The view of a roll (250) | **Waits by itself** | **Waits by itself** | **Waits by itself** |
| Two sums for a press (251) | **It has one for both** | Stays | **It has one for both** |
| What a field asks while somebody types (251) | Stays | **As much each time**, and not what the one before left | Stays |
| A class counts all its parts (252) | Stays | **All, and no quarter** | Stays |
| An option that a person changed (253) | **`#touched` is still that of the option before** | Stays | Stays |
| `lets_through`, `marked_part`, the version and `most` (254 to 256) | New | New | New |
| A name in the middle of a ring (257) | Look | Look | Look |
| `empty_middle`, `tempo_unit`, `level_unit` (257, 259) | New | New | New |

The original had to change as well: 231 to 234, 237, 239, 242, 243, 245, 250 to 253, 257 and 259.

# Values that have a type, after the thirteenth round

Only added, on 2026-12-30: `v` stays 13. For who passes xlinx's controls on to devices, or draws them. A platform that does neither has nothing to do. The rules are 217 to 230 in `docs/catalogue-round-2.md`, and the README has "Values that have a type".

- `shown_as.json` has two more maps. `typed`: 15 components for a value of one of xlinx's types, with how it is written, what the component can hold and which of a field's words it goes by. `without_type`: nine that would need a type that there isn't. `components`, `together` and `without_kind` are the same to the letter, so who reads those gets what it got.
- `components.json` has the same in `shows.typed` of these 24, beside `none: typed`. `digits` of a `clock` has `looks`.
- `cases/shown_as.json` has two more lists: `typed`, what a device is told of a field, and `entered`, what the kit, the engine and the app make of what somebody enters. `asked` and `together` are the same.
- **xlinx hasn't built such fields yet.** So the names in the cases can still change: `docs/typed-values-for-xlinx.md` has what is open.

What is easy to get wrong:

- **An unknown type is passed on with its value.** `a_secret` finds that.
- **The component has another value than the one it was given**, as it can't hold that one: a wheel beyond its last day, a colour that is seen through in a field that has no such thing. Look what it has, once it is made.
- **The value that came in last is taken for `from`.** Then nobody is ever refused, and the last one always wins. `somebody_else_was_first`.
- **Each `on_change` is sent.** Then an address goes by several others on its way.

# From the twelfth round to the thirteenth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 189 to 216 are new. No component is new. What is: an app's own words for each part, parts that can't be changed one by one, a stage without a dial and one that is a part of a page, one rule for a finger that is ahead of the app, and a contract for A2UI that doesn't need anybody's code beside it.

**What breaks** if you only read the new files with your old code:

- `v` is 13 in `components.json`, `skins.json`, `icons.json` and `metrics.json`. Skins, icons and sizes are the same; `metrics.json` has `parts_of_pages` besides, and two more rules.
- **`says` in `offers` and in a document can be `""`** (191). It says that the app has words, and none for this value. A program that takes an empty text for none writes a number there that means nothing.
- **A stage in a case can have `dial: "none"`**, and its steps then `marked`. A test that doesn't know the option finds marks that aren't to be there.
- `common_options` has a sixth group, `parts`, with `disabled_parts`, for the eleven that name it in `also`.
- `shown_as.json`: `parts` have more than `kind` and `optional`, and each component of `together` has `dim`. Who reads only what was there gets what it got.
- In A2UI `limits` has three more numbers, and `renderer.json` has `messages`, `pieces` and `icons_without_a_picture`. An `icon_button` that stands for a basic `Button` has no `tone` any more: it never took one. So `buttons` in `basic.json` is another in that.
- `items` of a `wheel` is `list<string>` as data. It was said to be records, which no renderer could give it.
- **In C++ only**: `Affordance::says` is a `std::optional<std::string>`. `a2ui::Limits::pattern_steps` is `patterns_work`.

No component, option, id, default, word, skin, icon or size is gone or another. All 178 cases of the stage from before are the same to the letter, and so are all 59 pages. Two pages are new, `places` and `parts`, and 21 cases of the stage.

## 1. Read the files again

- `words.json`: `only_from` and `only_to`. `reasons.json` is as it was.
- `components.json`: `range_slider` (`low_says`, `high_says`), `cell` (`amount_says`), `mixer_strip` (`level_steps`, `pan_min`, `pan_max`, `pan_step`, `pan_middle`, `level_says`, `pan_says`), `transport` (`tempo_says`); `place`, `steps`, `default_place`, `level_steps`, `time_says` and `level_says` of a stage of an envelope; `says` of a target; `only_says` of all that take `range`; `disabled_parts`; `dial` and `part_of_page` of the stage. A `set_…` for each.

## 2. Words, and none (189 to 191, 196)

`one_control_that_is_a_place` first: it is the whole rule on one slider. What is easy to get wrong:

- **An empty list is taken for no list**, and null for an empty one. Try both, also from data and through A2UI (`words_and_parts`).
- **The value is rounded for the document before it is compared.** Steps that are a thousandth of a large range fall together then. Compare what is held.
- On a platform that counts in 32 bits 0.445 as text and as value aren't the same number. That is what the millionth is for.
- A function that gives an empty text says that it has none: that is `""`, too.
- **The system's own slider reads out a percentage** if its value has no text. Give it `not_known`.
- The words are said before the value, or after it. Neither may flash the number of the one before.

## 3. Each part, and places (192 to 195, 197)

| Case | What is easy to get wrong |
| --- | --- |
| `stages_that_are_places` | A time that is made up from the place is written somewhere: in the words across from the label, in `reads()`, in a hint under a finger. Or the place has 200 steps for others and another number for the dial |
| `a_level_with_its_own_steps` | The dial goes by hundredths, and on 7 steps every other turn does nothing. A drag has to land on a step as well |
| `a_field_with_words_for_one_axis` | The other axis loses its number, or its unit |
| `two_ends_with_words` | One end without words takes those of both away. It is "to 3.6 kHz" then, a sentence of its own in `words.json`: don't cut "from" out of one |
| `a_strip_without_db` | The mark at 0 dB is still there, and so is what it is put back to |
| `ends_of_a_pan` | 64 to the left and 63 to the right: the middle isn't half way. -0.25 is written as 0.25L, as exactly as `pan_step` |
| `a_tempo_in_the_apps_words` | The time beside the position is worked out from a tempo that is none |
| `an_amount_in_the_apps_words` | Nothing is seen of it. Look at what is read out |

Give the strip's own dial and fader `only_says`, or they write their number for the moment that it takes to draw the strip again. Then the page `places`, on a screen of 240 and on a tiny one.

## 4. One part is dim (198 to 200, and 148)

`one_part_is_dim`, `a_part_that_is_dim_all_at_once`, `parts_of_all_the_others`, `a_reason_from_around_it`, and the page `parts`. What is easy to get wrong:

- **A finger still moves it.** The dial and others are refused at one place, and a finger comes in at another. Try each part with a finger: `disabled_parts` of a pad with `x` leaves up and down.
- An end of an envelope with a dim time and a level that isn't: both are one place. It stays there, and the finger moves the level.
- With all parts dim there is no place for the dial at all.
- The part that is held becomes dim. It lets go; the dial stays on the component, and isn't sent to the next one.
- The part is dim twice, as all of the component is, too.
- **A colour that is typed** changes the green that is dim. It is refused as a whole.
- Seams show in what is drawn of many pieces and seen through. Draw it whole, and what is behind it over that.

## 5. No dial, a part of a page, and the frame (201, 202, 210 to 212)

`nothing_to_turn_here`, `keys_and_back`, `a_colour_that_opens_at_once`. `focus` in the cases is what the stage knows, and `marked` what is seen. What is easy to get wrong:

- Only the frame is gone, and what a component draws itself while it is held is still there: a ring around a handle, its name in the middle, a bar under the letters.
- A finger that moves sideways over what it touched before is taken for a drag, as it is held. Nobody sees that it is, so it may be somebody who scrolls.
- The first key goes to the first control, and not on from the last touch.
- **`part_of_page` takes the sizes from the stage's own box.** They are the screen's. `parts_of_pages` in `metrics.json` has some.
- The frame of a component that is as wide as its stage has two sides. Look at the pixels on all four, also in a page that scrolls and cuts.
- A mouse is taken for a finger: after a drag there is a frame, and nobody turned anything.

## 6. A finger that is ahead of the app (203, 204)

`an_app_that_answers_late`, `the_other_end_goes_on`, `a_dial_isnt_ahead`. Read "A hand that is ahead of the app" in [README.md](README.md) first, and then do it once for all that can be dragged, and not in each component: a slider, a fader, both dials, a range slider, a pad, an `xy_field`, an envelope, a waveform, the faders of a surface, an alpha slider, channels, a colour picker, the wheels of a time and of a `wheel`, the position of `now_playing`, a chart, a gradient, a list in an order and a roll. What is easy to get wrong:

- **It is done with a time:** what comes less than so long after a change isn't taken. An app that is slower wins then, and one that says no is heard late.
- What the app said between two moves counts once the finger is up, though the app has heard of another value since.
- The whole component waits, and the other end stands still. Or only the part waits, where it is a list that moves.
- The finger leaves and the component is gone, or hidden: what waits is done to nobody.
- A test drags in one go and then lets the app speak. Let it speak between two moves, and once more before the finger is up.
- The wheels tell their app only at the end. Until then what it says waits all the same.

## 7. What was wrong (205, 206, 213 to 215)

- `a_card_nobody_was_told`: a card without a code that lies face down has a back, on all six skins, and is "a card, face down". **An empty pile isn't one**: it is a place. No case from before is another.
- `several_get_longer`: as long as there is room for that one, by itself. What is chosen besides is in nobody's way.
- A `reading` is written as it is told: with a step of 0.5 21.3 is 21.5 in both. So are the values of its past in words. No case sees that.
- The handle of the hue lies inside of the colour picker, with its frame while it is held: `color_ring` in `metrics.json`. The ring is a little smaller for it.
- A `time_picker` is as wide as its wheels, and the page says where it is.

## 8. An agent's surfaces (208, 209, 216)

`a2ui/README.md` has all that was only in the web's code. 16 sequences, 13 calls and 29 patterns are new. In the order in which they are easy: `functions.json` and `patterns.json`, `values.json`, `surfaces.json`, `limits.json`, `families.json`, `safety.json`, `basic.json`. What is easy to get wrong is in the table at the end of that file.

## 9. Shown as (207)

`fits_part()` in `tools/shown_as.py`, and 17 more cases in `cases/shown_as.json`. A device that has the ends of parts in its own code can throw them away.

# What the web has to change

It had much of this first. These are the places where the catalogue says something else than it does, or has something that it hasn't. What of it the web's code does was read there only where it says so.

1. **The case `a_strip_that_knows_no_dB` is `a_strip_without_db`**, as names of cases are in small letters. The six others of the proposal are as they were, and pass.
2. **`only_from` and `only_to` are words of their own.** The web cuts "from" and "to" out of the sentence with both. And where only one end has the app's words, the kit's number for the other has its unit: "40 Hz - 3.6 kHz".
3. **`level_steps` of a stage of an envelope** is new, and goes before the hundredths.
4. **`only_says` is an option of all four**, `slider`, `fader`, `dial` and `number`, in the catalogue. In the web it is a type of its own for the kit's inside.
5. **`amount_says`** of a `cell`.
6. **`disabled_parts`** with its reasons, for eleven components (198 to 200).
7. **`dial` and `part_of_page` of the stage.** The web's own option for no dial becomes `dial: "none"`, one of the names that `metrics.json` has for dials, and not a second option beside `dial_turns_only`. Hold it to the three cases, and give the tests `marked`.
8. **The rule for a finger, for all that is dragged**, by state (203, 204).
9. **What the app said before it was told something newer is dropped**, where a component keeps its value itself.
10. No frame after a drag with a mouse (211), and none that is cut (212).
11. **A `time_picker` is as wide as its wheels** (214): it is a block as wide as the page now.
12. **An `icon_button` for a basic `Button` has no `tone`** (`renderer.ts` gives it that of the button).
13. A2UI: `a_pad_that_a_person_adds`, `one_before_it_comes`, `faders_without_ids`, `${and(values: 1)}`, a list of numbers with a text in it, the limits of patterns with two sums of work, `faults_that_nobody_hears_of`, `turning_is_being_there`. Read them from `renderer.json`, `messages` too, and drop the table in the code.
14. A disabled control that says no reason has that from around it (200); a reading is written as it is told (215); several notes get longer each by itself (206).
15. **An empty pile stays a place** (205). The rule for cards is only for one that is there.
16. `wheel.items` as data are texts.

# Shown as, for several controls that are one thing, within the twelfth round

For xlinx, and for who brings a platform up to it. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 181 to 188 are new. **`v` stays 12.** No component, option, id, default, word, skin, icon, size, page or case that was there is another.

**What it is for:** an app says that four ranges are an envelope, and a device that draws one gets them as that. Ten components can be asked for so: `envelope`, `pad`, `range_slider`, `mixer_strip`, `transport`, `cell`, `time_picker`, `weekdays`, `channels` and `color_picker`.

**Nothing breaks** if you leave it. Who reads the files strictly has to know what is new in them:

- `components.json`: `shows` has `parts` for those ten, in place of `none`.
- `shown_as.json`: `together`, a map beside `components`. That has the same 28 as before, each with a `kind`.
- **The reason `several` is gone**, from `shows.none` and from `without_kind`. The ten have parts. The other 28 say more exactly why not: `either`, `repeats` and `one_after_another` are new words, and some are `typed`, `needs_more` or `input_only` now.
- `cases/shown_as.json`: `together`, with 21 cases, beside `asked`.

**What a platform does**, once it draws for xlinx: `together` of the cases as far as it goes, which needs no screen, and then "Several controls that are one component" in [README.md](README.md).

What is easy to get wrong: a number that a component makes of a place (187), and a `pad` for two ranges with different units, which an `xy_field` draws (186).

# Shown as, within the twelfth round

For who brings a platform up to it, and for xlinx. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 174 to 180 are new. **`v` stays 12.** No component, option, id, default, word, skin, icon, size, page or case that was there is another.

**Nothing breaks** if you leave it. Who reads the files strictly has to know what is new in them:

- `components.json`: `shows` of every component, `since` of every option and of every field of a record, also in `common_options`, and `looks: true` of a few.
- `shown_as.json` and `cases/shown_as.json` are new files. The second has `about: "shown_as"`, and none of what cases of a component have.

**What it is for:** an app of xlinx can ask for a control to look like a component, and an engine passes that on to a device that draws it. "Shown as" in [README.md](README.md) has all of it.

**What a platform does**, once it draws for xlinx:

1. **`cases/shown_as.json`**, as far as it goes: 28 cases, which need no screen. An engine does all of them. A device does the same with what it is told, as an older engine may tell it more than it knows.
2. The control gives the component its label, value, ends, unit, icon and items, and `shown_as` only the looks (175).
3. The label and the value stand beside a component that doesn't draw them (177).

What is easy to get wrong: a `playing_card` that lies face down and still says which one it is (180), as its card is an option there and not a field of an item; and a hand with some of its cards left out, which looks like a whole one (178).

# From the eleventh round to the twelfth: the prefix

For who brings a platform up to it. The number in brackets is that of the rule in `docs/catalogue-round-2.md`; 173 is new. What was called `kit` inside of the code is called `arx`. No component, option, id of a component, word, skin, icon or size is another, and none is new.

**What breaks** if you only read the new files with your old code:

- `v` is 12 in `components.json`, `skins.json`, `icons.json` and `metrics.json`.
- **`about` in the case files begins with `arx::`**: `arx::colour`, `arx::music`. Whoever looks for `kit::` finds nothing.
- **The key `kit` in `a2ui/basic.json` is `arx`**: which component stands for one of A2UI's. The catalog for A2UI itself is the same.
- **The address in the example of a QR code is `https://arx.invalid/pair?code=1234`**, in `cases/qr.json` and `pages/about.json`. So its code is another one, of the same size.

All else in the files is the same to the letter, all of the stage's cases and of the other pages, too.

**What a platform does** (173), in one go, as nothing of it works by halves:

1. Its own prefix: the namespace `kit` in C++ is `arx`, `Kit…` in Swift and Kotlin is `Arx…`, `.kitDisabled()` is `.arxDisabled()`, `rememberKit…` is `rememberArx…`, and in CSS `.kit-…`, `--kit-…` and `data-kit-…` are `.arx-…`, `--arx-…` and `data-arx-…`.
2. The keyboard that the kit draws itself: `keyboard="arx"` of a stage on the web, `.arx` in Swift. It was `kit`.
3. What it generates, made anew from these files.
4. No second way for the old names.

What is easy to get wrong: words that only contain the three letters (`kitchen`, `-webkit-`, `UIKit`), a drum kit, which is called "Kit" in the cases and stays so, and names that are put together from pieces, such as `"Kit" + name` in a generator or a pattern in a test. "The kit" in a sentence stays, and so does everything that says `arxenal`.

# An agent's surfaces, within the eleventh round

For who brings a platform up to it. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 154 to 172 are new. **`v` stays 11**, and no file from before is another: no component, option, id, word or case. New are `a2ui/README.md`, `renderer.json`, `a2ui.schema.json`, `check.py` and `cases/`.

**Nothing breaks** if you leave it: a platform that doesn't render A2UI yet writes that into its `missing.json`. The order in which to build it, and what is easy to get wrong, are at the end of [a2ui/README.md](a2ui/README.md). The first five of its eight steps need no screen.

**One thing is about the stage itself** (172), and so about more than A2UI: something can open without a person having asked for it. Then it takes the focus from nobody outside of its stage, and the first press only shows where the dial is. What an app opens is as before.

# From the tenth round to the eleventh

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 140 to 153 are new. Two components are new: `reading` and `marquee`. What is, besides: holes and several lines in a chart, and what the tenth round left open about controls in the hand and values that nobody knows.

**What breaks** if you only read the new files with your old code:

- `v` is 11 in `components.json`, `skins.json`, `icons.json` and `metrics.json`. Skins, icons and sizes are the same.
- **A new kind, `reading`**, in documents, in `offers` and as `is` in `components.json`. Its state is `value`, a number, a text or null, and `unit`.
- **Numbers in a list can be null**: `values` of `sparkline` and of a line, and `past`. `components.json` says `holes` there. `value` of a point can be null, too.
- **`value` of `slider`, `number` and `stepper` can be null, and so can `on` of `toggle`** (151). A document has no `on` then; `offers` has it as null. `on_change` of a stepper can get null.
- **A control that comes to a value between two steps calls nobody** (146). Where yours moved the value to the step, it did what the original did until now.
- **What is in something disabled is disabled** (148), with the reason of that. Where yours disabled only the card itself, documents of such pages are others now.
- **`reads()` of a chart says how many weren't known**, if any weren't: `points_unknown`.
- `way` in `stage.json` can have `over`, places that the finger goes to first.
- `summaries` in `series.json` has `holes` and `ends_in_a_hole`, and the file has `spans`, `pieces`, `newest` and `strokes`. `motion.json` has `gone_by`.
- In A2UI's catalog a list with holes takes null. The check of `a2ui.py` failed on the two pages with sections in the tenth round, as it said null where A2UI has none: it binds that to data now.
- **In C++ only**: `value` of `SliderOptions`, `NumberOptions` and `StepperOptions` is a `Maybe`, and `on` of `SwitchOptions` a `std::optional<bool>`. `Pickup::moved()` is false where the control only came to the value, and `lies()` takes the way and the value. A chart takes `NAN` for a hole, as it did. The base class `Reading` of what sensors say is `Measured` now. A list of options without names has them elsewhere.

No component, no option and no id is gone or has another name. All 167 cases of the stage from before are the same to the letter, and so are all 59 pages.

## 1. Read the files again

- `words.json`: `points_unknown`, `line_n` and `lately`. `reasons.json` is as it was.
- `components.json`: the two new ones; `series`, `own_scales` and `least_step` of `line_chart`; `least_step` of `sparkline`; `must_reach` for all that take `range`, and for `stepper` and `mixer_strip`; and the methods `known`, `set_unknown`, `set_must_reach` and `set_series`.
- `ids.json`: `reading` and `marquee`.

## 2. The faults that are left (145 to 150)

First the four new sequences at the end of `hands` in `ranges.json`, which need no screen, and then the cases:

| Case | What is easy to get wrong |
| --- | --- |
| `a_finger_that_turns_back` | After the first move somebody knows the value, and then the finger changes over to the hollow cap. The value stays behind when it turns back. Letting go tells `on_control` nothing, as the finger never had the cap |
| `a_control_that_comes_to_a_value_between_two_steps` | The value is right and `on_change` is called all the same. Or the control doesn't have the value then, and the next step does nothing |
| `a_first_value_that_is_no_number` | It becomes the lowest value. In a language with types: look at the number before it is held between its ends |
| `a_card_that_is_disabled` | Only the card is disabled. Or what was disabled by itself comes back with the card. Or its reason is lost |
| `a_control_and_what_is_covered` | The control sets the value once the dialog is gone, without having been moved: where it is by then is where it begins. The list of a select covers, too |
| `longer_at_the_end_of_a_roll` | Only the operation is mended, and not the finger on the end of a note, the dial, and the change of several at once |

The original had all of these but the third. Look for them by hand as well: a fader with `pickup` whose value nobody knows, and a finger that goes up and down again without lifting.

## 3. What else nobody knows (151)

`what_else_nobody_knows`, and the page `nobody_knows`. What is easy to get wrong:

- **A press on a toggle that nobody knows switches it on.** It does nothing: nothing says what the other way is. A flip with `on` is done, and calls back also if `on` is false.
- The plus and the minus look as if they did something. They are drawn as at an end.
- A slider without a label has nothing beside it to write `--`, so it stands on the track.
- To a screen reader a toggle isn't off then. If your platform has a word for a state between the two, don't take that: it means something else. Say `not_known`.

## 4. What an app asks of all controls (152)

`must_reach` and `what_has_to_be_reached`. It goes before `takes_hold` of the same component, and is written into the document as `takes_hold: "pickup"`. It counts from when it is said, and what a control has it keeps.

## 5. Holes, and how far a line spans (140, 141, 153)

`pieces`, `spans` and `summaries` in `series.json` first. Then `a_chart_with_holes`, and the page `readings`. What is easy to get wrong:

- A value alone between two holes is nothing, as a line needs two. It is a dot. So is the only value that there is; a sparkline drew nothing for that before.
- A hole counts as 0 in the scale, or the area below the line goes on through it.
- **The last value is a hole, and the last one that somebody knew is said as if it were now.**
- `least_step` makes the scale longer at one end only. It is around the middle. For a chart with numbers beside it the two ends go in with the values, and then its round ends are made.
- Somebody works out the step from the values where it isn't given. Don't: then it is as before.

Look at the pixels between two holes, and don't only test `pieces`.

## 6. Several lines (142)

`several_lines_in_a_chart`, with `strokes`. Draw all four in one colour and look whether you can tell them apart. A line that is dashed goes on with its dashes from one point to the next, and begins anew after a hole. The dots of the point that the chart is on have the shape of their line, and so has the piece of it in the legend. A platform's screen reader hears one list, with all values of a point.

## 7. `reading` (143)

`a_reading`, and `newest` in `series.json`. It is offered, and it is no place for the dial, nor for Tab: to a screen reader it is a text, with what `reads()` says. Every operation on it is `unsupported`, but for `choose` without an option and what isn't a number, which are `bad_args` as everywhere. Its past isn't in the document, and a change of it changes nothing for others. In something disabled it is a reading as before: it has no `enabled`.

## 8. `marquee` (144)

`gone_by` in `motion.json`, with a clock that the test hands in. A test never waits. What is easy to get wrong:

- It moves although the words fit, or goes on moving after the system asked for less motion while it was there.
- It moves by adding a little with each frame, so that a busy program is slower. Work out where it is from the clock.
- Its words are cut with dots while it rests, and whole once it moves.
- The second copy of the words, which comes in from the right, is read out as well. A screen reader has the words once, and they never change as they move.
- On the web, what moves for more than five seconds beside other things needs a way to stop it: that is `moves`, and the app's button.

## 9. A2UI

`a2ui/arxenal.catalog.json` is made anew, with the two components and the new options.

# The name, within the tenth round

The kit is called Arxenal since 2026-12-29: `docs/name.md`. **`v` stays 10.** It is the version of the format, and no field, component, option, id, value or case is another. What is:

- `a2ui/kit.catalog.json` is `a2ui/arxenal.catalog.json`, and its `$id` and `catalogId` are `https://arxenal.net/a2ui/arxenal.catalog.json`. Before it was a placeholder.
- `kit-skin` is `arxenal-skin`, so `generated_by` in `seeds/examples/harbour.skin.json` says that.
- In design tokens the extension `invalid.kit.seed` is `net.arxenal.seed`. The old one isn't read any more.

# From the ninth round to the tenth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 130 to 139 are new. No component is new. What is: how a control in the hand takes hold, a value that nobody knows, and the sections of a page.

**What breaks** if you only read the new files with your old code:

- `v` is 10 in `components.json`, `skins.json`, `icons.json` and `metrics.json`. Skins, icons and sizes are the same.
- **`default` is in `offers` of `stage.json` on every range that has one.** It was only on what is on or off, and on choices. Your registry has it already, as the pages had it: compare it. 13 of the old cases have nothing else that is new.
- **`on_change` is in `told`** in `several_notes_at_once` and `notes_by_their_ids`. It was called and not written down. Take away what your test did about that.
- **A choice has all it can be set to, up to 256** (138): the years of the date wheels in `pages/week.json`, and in `nothing_new_goes_by_time`, are a `choice` and no `list` now, so `date_picker` is never a `list`.
- `value` and `at` of a range can be null, in documents and in `offers`.
- The documents of `pages/sections.json` and `sections_covered.json` need `groups`, which these files give.
- **In C++ only**: `value` of `FaderOptions` and `DialOptions`, and `level` of `MixerStripOptions`, is a `Maybe`. `Pickup::moved()` takes a value that may be missing and the way, and says true only if there is something to do: what is in `target()`. A list of options without names has them elsewhere.

No component, no option and no id is gone or has another name. Of the 156 cases of the stage from before, 140 are the same to the letter.

## 1. Read the files again

- `words.json`: `roll_several`, "select several". Where a platform had a name of its own for that button, take this. The original writes it, and the words of the other tools, across from the label while the dial is on the button: on a tiny screen the pictures can hardly be told apart.
- `components.json`: `v`; `takes_hold` of `fader`, `dial` and `mixer_strip`; `value` and `level`, which can be null and have a default that isn't; `row_gap` of `step_sequencer`; and the methods `known`, `set_unknown`, `takes_hold` and `set_takes_hold`.
- `ranges.json`: `touch` and `hands`.

## 2. How a control in the hand takes hold (130 to 132)

README.md, "How a control in the hand takes hold". First `hands` in `ranges.json`, which needs no screen, and then the cases:

| Case | What is easy to get wrong |
| --- | --- |
| `a_fader_that_takes_hold_at_once` | The first place counts as a hand. It must not |
| `at_once_from_now_on` | The place that it is counted from stays behind while the way is `pickup`, and then the first trembling sets the value |
| `a_dial_that_goes_by_a_share` | The bend is at the place that a hand came to, and not where it came from. Or it is of the value and not of the way |
| `a_finger_without_a_hollow_cap` | A finger still drags a cap that nobody sees |
| `a_control_that_moves_while_disabled` | The original did set the value of a fader that was disabled, until now |
| `a_strip_that_takes_hold` | The strip hands it on to its fader |

Nothing of it goes by time. Look at the picture as well: with `jump` and `scaled` it is the same as without `pickup`.

## 3. A value that nobody knows (133)

`a_value_that_nobody_knows`, and `amp-level` in `pages/sections.json`. In a language with types this is a number that may be missing. A default that isn't null and a value that is are two things: "left out" is 0, and null is unknown.

## 4. The sections of a page (134)

README.md, "The sections of a page". Give what writes your documents `groups`, and hold it to `pages/sections.json` and `sections_covered.json`. The web kit had it before the others: its bare name that is empty, and a section without a label, are what differs.

## 5. What was left open

- **Ids of cards that lie face down don't go along with a shuffle** (135): `a_hand_that_is_shuffled`.
- **`back` answers as every other action** (136): `what_back_answers`. `choose` without an `option` is `bad_args` there, too.
- **The grid of a roll says nothing about its notes** (137): `notes_shorter_than_the_grid`. A note that is shorter than `snap`, or begins between two, stays so, whether `set_snap()` came later or not. The ends of its ranges have to have room for it.
- `a_choice_among_many` (138).
- `step_sequencer` has `row_gap`, from one row to the next. Without it that is `gap`, as before.
- **A file of skins that won't do says which skin it is about** (139). README.md, "Skins of one's own".

## 6. A2UI

`a2ui/kit.catalog.json` is made anew, with the new options.

# From the eighth round to the ninth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 117 to 129 are new. Seven components are new: `note_lanes`, `mpe_keys`, `xy_field`, `xyz_surface`, `playing_card`, `card_hand` and `card_pile`. `piano_roll` is an editor now.

**What breaks** if you only read the new files with your old code:

- `v` is 9 in `components.json`, `skins.json`, `icons.json` and `metrics.json`.
- **`group` in `more` is `together`** (86), on every page that had it. It has no label.
- **A new kind, `choice`** (121): segmented control, radio group, tabs, bottom bar, drawer, wheel, the unit of a stepper, the wheels of a date and a scale of notes, and the modes of a surface. Its state is `options`, `selected` and maybe `default`, and not `items` and `focused_index`. In `more` it has no `chosen`. `select` and `move` still work on one, and `choose` is new. In `stage.json` its `kind` is `choice`, with
  `selected`.
- **Marks are in the state of a range**, as `{value, at?, word?}`, and not in `more` any more.
- **`fader_cap` in `derived` is in each ground**, and not in `anywhere`. A neutral cap had 1.0 to 1.4 to 1 against some.
- **The two pads that are on or off in `derived` have a `ring`**, for the edge of one that is held.
- **A click on `hold_to_confirm` or `slide_to_confirm` asks** (117). If yours confirmed at once, or did nothing, it has a second place for the dial now while it asks.
- **A finger that slides off a button and lifts elsewhere presses nothing** (119).
- **A tap beside all controls with a dial that only turns asks** where the dial is on `hold_to_confirm`. It did nothing.
- **A note that sounds ends when its keys are deleted** (118), and a pad that is held.
- **A spring rests exactly at its default** (123), and not at the nearest step.
- **`value` and `control_at` in one go**: the control didn't go past the value (122).
- The position in `now_playing` and all ranges that spring say `passing`.
- `a_key_has_to_be_said` has a third keypad. The one with a secret never says `focused`: the case was wrong, as it told others the digits.
- `steps_on_a_scale`, step 19, and `notes_in_a_roll`, step 18, have a callback that was called and wasn't written down. `holds` in `note_field.json` is without options now, and those with options are under `with`.
- `components.json`: `is` can be `choice`. A skin of an app that was made with the last `kit-skin` lacks `cards`, `ring` and `fader_cap` in its place: make it again.
- **In C++ only**: `Affordance::group` is `together`, and `group_label` and `Component::is_group()` are gone (`Component::together()`). `Kind::List` stays the kind there, and `is_choice()` says whether it is one. `Cell` and `Fader` have more options, so a list of them without names has them elsewhere. `PianoRoll` is in `src/roll.cpp`.

No component, no option and no id is gone or has another name. Of the 130 cases of the stage from before, 127 are as they were but for what is above about choices, `passing` and defaults.

## 1. Read the files again

- `words.json`: `confirm_it`, and those of the new components, with the ranks and suits of cards and the parts of a drum kit. `reasons.json` is as it was: `too_many` is also said by a hand of cards.
- `skins.json`: in each ground `cards` and `fader_cap`, and `ring` in the pads. Don't mix them yourself.
- `icons.json`: `split` and `several`. `metrics.json`: `parts` has the new components, and a roll's lane and tools.
- `components.json`: `v`, the new options of old components, and `click` of the stage.

## 2. What others get

`together`, `choice` with `choose`, marks in the state, `reset_to` with `default`, and `passing` (120, 121). README.md, "What is set, and what it is put back to". `what_it_is_put_back_to` and `choosing_from_a_choice`, and then all pages. An old `select` on a choice does what it did.

## 3. For who has only a click (117)

Every click that has no length has to come to the same function: a screen reader's, a voice's, a switch's. On the web that is a `click` that neither a pointer nor a key of the page came before; in VoiceOver and TalkBack it is the action to activate.

| Case | What is easy to get wrong |
| --- | --- |
| `a_click_asks` | The question goes by itself after a while. It must not. A press that is too short doesn't bring it |
| `a_question_that_goes_away` | It is still there after a dialog was open over it |
| `a_click_on_a_slide` | The same for a slide |
| `held_by_a_crown` | A tap beside all controls was nothing, so a watch could never hold it |

## 4. Fingers (119), ends that are owed (118)

`slid_off_a_button`: most platforms do this already. `keys_that_are_taken_away`: on the web an effect that is cleaned up is the moment, and the callback has to be the last one that the app gave. Look at pads that are held as well.

## 5. Faders and pads

- `a_value_and_where_the_hand_is`, `a_finger_with_a_hollow_cap` (122): take `value` and `control_at` from the same drawing in one go, and don't call one function after the other.
- `a_spring_between_two_steps` (123).
- `an_amount_before_it_is_turned`, `marks_of_an_amount` (124). `cell` has `width` and `height`, `chip` a `width`, and `step_sequencer` a `gap`.

## 6. Arithmetic for the new ones

`boards` and `mpe` in `music.json`, `lanes` in `drawn.json`, and all of `cards.json`. None of it needs a screen. If your keys work out for themselves where they lie, hold them to `boards` first.

## 7. The new components

In this order, as each needs the one before:

1. `note_lanes`: it only draws. `pages/piece.json` has it above `keys`.
2. `piano_roll`. Without `tools` and `velocities` it is as it was. `several_notes_at_once`, `notes_by_their_ids`, `how_close_a_roll_is`, `pages/editor.json`.
3. `mpe_keys`: `fingers_on_a_keybed`, `a_keybed_by_dial`. README.md, "Fingers, and how hard they press".
4. `xy_field`: `what_an_axis_is_for`, `a_puck_that_springs_back`.
5. `xyz_surface`: `pads_that_know_how_hard`, `a_surface_and_its_modes`.
6. `playing_card`, `card_pile`, `card_hand`: `a_hand_to_play_from`, `cards_that_are_picked`, `a_hand_without_ids`, `a_pile_and_a_card`, `pages/card_table.json`.

`pages/surfaces.json` has the rest, and the new options of old components.

## 8. A2UI

`a2ui/kit.catalog.json` is made anew, with the seven and the new options.

# From the seventh round to the eighth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 101 to 116 are new. No component is new. A fresh reviewer read the original, and this is what was wrong with it. Much of it a platform may have right already: the cases say.

**What breaks** if you only read the new files with your old code:

- `v` is 8 in `components.json`, `skins.json`, `icons.json` and `metrics.json`. The skins, icons and sizes themselves are the same.
- **A value with a scale is no longer moved to a step** (112), whether an app or another program says it. It was the value of the nearest step. So the numbers of scaled ranges in `pages/panel.json`, `shaping.json` and `synth.json` are other ones (400 ms and not 398), and in `steps_on_a_scale` and `an_envelope_by_its_handles` as well.
- **A step with a mark has the value of the mark**, in `ranges.json` too: 440 and not 399.05.
- **How a scaled value is written** (112): `written` in `scales.json`. `written_to` is gone from there.
- **Lists and wheels have no fling any more** (105). This takes back what 14 left to each platform.
- **The label of an affordance is never empty** (114): `pages/buttons.json`, `house.json`, `values.json` and `network_row.json`. `reads` in `values.json` has what a progress, its ring and a gauge say.
- **An id with more than 64 letters** is another one (106): `fitted` in `ids.json`. In C++ the toggles of a tree were cut off there before.
- `components.json`: `lets_go_by_itself` is false for `fader`, `date_picker`, `scale_chooser` and `mixer_strip`, and `goes_further_when_fast` for `fader` and `mixer_strip`. The stage has `press_down` and `press_up`, and `focus` says whether it worked.
- `stage.json`: a step can have `inside` and `noticed`, and `do` has `stall`, `pull` and `rows`. `press_down` and `press_up` can be `{"at": ms}` in place of true.
- `words.json`: `button`, `switch`, `value`, `choices`, `progress`. `reasons.json`: `changed_elsewhere_unsaid`.
- **In C++ only**: `Stage::focus()` and `keep_down()` give a bool. `Component::stage()` is never nullptr, also not when the component is gone: ask `alive()`. `Component::changed()` calls nobody back; what is held lets go with `set_enabled()` and `set_hidden()`, with the next thing that is done, or in LVGL's next round. `dialog()`, `sheet()` and the like give an empty `Ref` if what they cover let go and
  that took the screen away. `Fling` is `Dragged`. A tap beside all controls counts in LVGL's next round.

No component, no option and no short id is gone or has another name. Of the 111 cases of the stage from before, 109 are as they were.

## 1. Read the files again

Nothing to do for skins, icons and sizes. Take the new words and the reason.

## 2. Callbacks that do something (101, 104, 109)

Do this first, and don't mend it case by case: wherever your code calls the app, or moves the dial, which may make another control let go and call the app, look afterwards whether what you were doing still makes sense.

| Case | What is easy to get wrong |
| --- | --- |
| `a_spring_that_opens_something` | The finger came down on "Next", and that isn't pressed: something is over it by the time its turn comes |
| `a_callback_takes_all_away` | Nothing is touched any more after the callback |
| `a_dialog_from_a_dialog` | The dialog that closes still has its ids while the next one is made |
| `what_is_disabled_has_nothing_open` | Hiding counts as well, and so does taking it away |
| `a_toast_that_says_something_else` | It goes because it was pressed, with its new words |

Then let every example run with callbacks that do anything, by a seed: `lvgl/test/fuzz.cpp` says what they do.

## 3. Fingers (102, 103, 105, 110)

| Case | What is easy to get wrong |
| --- | --- |
| `a_finger_and_what_is_covered`, `_hidden`, `_disabled` | The finger never left the button. It is over all the same, and doesn't begin again by itself when the dialog closes |
| `held_by_the_times_it_was` | Take the times of the input events: `timeStamp` on the web, `timestamp` of a `UITouch`, `eventTime` on Android. A timer may draw the ring, and mustn't be what confirms after a pause |
| `a_drag_that_is_covered` | The dial was given to the slider under the dialog |
| `a_slide_that_was_interrupted` | It went on from where it was, and needed only the rest of the way |
| `drags_dont_go_by_how_fast`, `a_list_doesnt_go_by_how_fast` | A platform's own scrolling has a fling, and has to be told to stop at the nearest row. The wheels of `time_picker`, `date_picker` and `scale_chooser` as well |
| `a_toast_under_a_finger` | Its time is over while the finger is on it, and the press is lost |

## 4. Values (107, 108, 112)

`what_isnt_a_number`, `a_value_between_two_steps`, and then `scales.json` and `ranges.json`. README.md has the few lines that it takes. Keep the value of a scaled range, and work out its step. What only shows something and gets what isn't a number says that it isn't known.

## 5. Secrets (111)

`a_secret_nobody_can_count`. Look at every way there is to notice a letter: a number that rises, a callback for changes, an announcement of a screen reader, the shift key of the keyboard on the screen that goes up again after a letter. `now` is never written. Showing it ends with whatever happens from outside. Overwrite it where the platform lets you.

## 6. Names, ids, and which way (106, 113, 114)

`what_nobody_named`, `fitted` in `ids.json`. Set the stage to run from left to right.

## 7. What goes by time (115)

`nothing_new_goes_by_time`. A platform that never had the 8 seconds has nothing to do.

## 8. A2UI

`a2ui/kit.catalog.json` is made anew. Only summaries have changed there.

# From the sixth round to the seventh

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 84 to 100 are new. 13 components are new, all of sound and MIDI, and fader, dial and transport have more.

**What breaks** if you only read the new files with your old code:

- `v` is 7 in `components.json`, `skins.json`, `icons.json` and `metrics.json`.
- `components.json`: a new type, `list<int>`. All controls have the option `learning`, and `common_methods` has what goes with it. `log_view` can be the base of another component.
- **`transport` can be a `range`, too**: `is` is `["action", "toggle", "range"]`. Its ids and its places are those from before if none of the new options is given.
- **`more` in a page's document has `group`** on the pads of `cell` and `cell_grid` and on the parts of `transport` (86). `pages/morning.json`, `music.json` and `panel.json` differ in nothing else. It can also have `learning`, `assigned`, `sprung` and `control`.
- **A dial that only turns: a tap beside all controls takes a lit pad, and the next one lets go of it** (97). It switched it before. So it takes two taps to switch a pad there, and turning in between changes its amount. Only for a crown, and only on a pad: `a_lit_pad_by_a_crown`.
- An endless dial without a label writes its value between the ends of its ring if that has no room on the knob, and nothing if there is no room there either. It wrote three dots.
- `derived` has `keys` and `learning`. A skin of an app that was made with the last `kit-skin` lacks them: make it again.
- `cases/drawn.json` has three lists besides the horizon, and `about` of a file of cases can be `kit::music` or `kit::waves`.
- **In C++ only**: `all_words()`, `all_reasons()`, `seed_colors()` and `seed_numbers()` give a view on constants and no `std::vector`. Going through them is as before. The fields of `Word` are `const char *`. `kit::musical` is a new namespace.

No id and no option that was there has changed, and none is gone. All 97 cases of the stage are as they were.

## 1. Read the files again

- `words.json`: 122 more, `reasons.json`: three more (`not_a_note`, `too_low`, `too_high`), `icons.json`: `record` and `metronome`.
- `skins.json`, for each ground: `keys` (what a piano is drawn with) and `learning`. Don't mix them yourself.
- `metrics.json`: `parts` has the sizes of the new components.

## 2. Arithmetic

`cases/music.json` and `cases/shapes.json`: README.md says what is in them. Do these first, as they need no screen and most of the components are drawn by them.

## 3. For every component

- `group` in `more` (86).
- `learning` (96): short lines around it, `learning` in `more`, and `assign(which)`, which ends it. It works as before meanwhile, and no time ends it. `waiting_to_be_assigned`.
- The crown and the lit pad (97).

## 4. Fader and dial

- `sprung` (94): back to `default_value`, or else 0, when a hand lets go: a finger, a press, `back`, or that it can't be used any more. What others set stays. `a_spring_that_lets_go`.
- `pickup` and `control_at` (95): `a_fader_that_has_to_catch_up`. `control` in `more` while the hand is elsewhere.
- `shows_label`.

## 5. Transport

Everything new is there only if it is given. The position is in ticks, and `resolution` says how many a quarter has. `tapping_the_tempo` has the moments of the taps in it.

## 6. New components

| Component | What to begin with | What is easy to get wrong |
| --- | --- | --- |
| `envelope` | `shapes.json`, `an_envelope_by_its_handles`, `envelope` in `drawn.json` | A stage without a level goes to that of the next that has one. The times are on a scale of 200 steps, so 400 ms is 398 (87) |
| `waveform` | `shapes.json`, `marks_of_a_waveform` | Marks don't go past each other (88). A peak of one sample shows at every zoom |
| `scope`, `spectrum` | `shapes.json` | They keep nothing of what was there before |
| `keys` | `keys_and_their_octave`, `keys` in `drawn.json` | Which note ends: the one that began (84). A black key is over the white ones, and is looked for first |
| `step_sequencer` | `steps_with_amounts`: a `cell_grid` in many ways | A step that is switched on without an amount has all of it (89) |
| `piano_roll` | `notes_in_a_roll` | A note that is shortened to nothing goes when it is let go of, and not before (90) |
| `clip_grid` | `clips_that_ask` | A press changes nothing on the screen (91). A state isn't only a colour |
| `scale_chooser` | `a_scale_by_its_wheels` | |
| `mixer_strip` | `a_strip_and_its_parts` | Each part has an id of its own, and the strip's own id is the fader's |
| `stereo_meter` | `a_mark_that_somebody_puts_out`, `meter` in `drawn.json` | With `hangs` it is lit from the top, or from the right |
| `note_field` | `cases/note_field.json` | A field: a text is taken whole or not at all |
| `midi_monitor` | `log_view` | |

A chooser of programs, the shape of an LFO and a meter for gain reduction are no components (100).

## 7. Pages

New: `shaping`, `playing`, `mixing`, `midi` and `synth`, which has a whole synthesizer of this kit and nothing else. Each of the 146 components is on one.

## 8. A2UI

`a2ui/kit.catalog.json` has all 146.

# From the fifth round to the sixth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 69 to 83 are new. Sections 1 to 4 are mends and small. Section 5 is what a slider, a dial and a number got, and comes before section 6, three new
components.

**What breaks** if you only read the new files with your old code:

- `v` is 6 in `components.json`, `skins.json`, `icons.json` and `metrics.json`.
- **Some numbers are written otherwise** (69): section 2. 0 °C is 273.2 K, 38 µT has a space, 42 of 80 is 53 %, and a step of 0.001 has three digits.
- **`date_picker` offers an action besides its three lists**, `<id>`, before them, and only that says `changed` and `now` (80). So `is` is `["action", "list"]`, and `pages/week.json` and `a_date_on_wheels` have more.
- **The heat index** gives a value where it gave none: from 10 °C on, and in dry air (83).
- **`level_meter`: `peak` is null and not 0** if nobody says it. In C++ `set(value, peak)` takes a `Maybe`.
- `components.json`: a new type, `scale`. `also` can name `range`, a new group in `common_options`, with `range_methods`. A `color` can be `nullable`. `dial.holds` and `lets_go_by_itself` say what the parts of a component do as well: both are true for `date_picker`, and `holds` for `altimeter`.
- The state of a range in a page's document can have `says`, `default`, and with a scale `steps` and `at` in place of `step`.
- `stage.json` has new things to do: `tab`, `return`, `drag`, `finger`. Steps can have `led_to` and `places`. A `set` can have `at`. Numbers in `told` have up to nine digits.
- `what_a_sensor_can_be_told` has `refused` for a part of a component: `hold_longer` for a plain press on `course-calibrate`.
- A `set` on a range or a toggle that has neither a value nor anything else is `bad_args`. It was taken for 0.
- `ids.json`: `endings` of `cell_grid` are those of one with a row "One" and a column "Two", as they depend on its names.
- `derived` and `anywhere` have more. A skin of an app that was made with the last `kit-skin` lacks them: make it again.
- **In C++ only**: `Registry::operate()` gives an `Answer`, which is a `Result` too. `Operation::value` is a `Given`, so say `static_cast<float>(operation.value)` in a macro or beside a `?`. `toast()` has an `id` among its options.

No id that was there has changed, and no option but `peak`.

## 1. Read the files again

- `skins.json`, for each ground: `level_fill`, `horizon`, `near_area`, `presence_icon` and `shares` are what each platform mixed by itself for what sensors say. **Delete your own mixes.** `knob` and `cell` are for section 6. In `anywhere`: `fader_cap`.
- `metrics.json`: `fader` and `cell` in `parts`. `words.json`: seven more.
- `record` on the shares of `donut` and `usage_bar`. `set_age` and `age` are `nullable`.

## 2. What answers or writes something else

| What | Was | Is |
| --- | --- | --- |
| 273.15, 294.55 and 52.5, each to its step | by what the float is: 273.1, 294.5, 52 | from the middle away from 0, as decimal numbers: 273.2, 294.6, 53 (69) |
| `µT` after a number | `38µT` | `38 µT`: a space before every unit but one that begins with %, °, ′ or ″ |
| A step of 0.001, or 0.0005 | written without digits | with three, or four. Up to six |
| A small change of pressure in inHg | "0 inHg in 3 hours" | "0.003 inHg in 3 hours" |
| The zones of a thermometer in another unit | by the value in °C, not rounded | by what is written (70) |
| Two notes that don't fit beside each other | one was cut off | below each other |
| A toast that gets another action | made anew, with another id | the same one, with its id (81) |
| `set` without a value on a range or a toggle | set it to 0, or off | `bad_args` |

`units.json` has `written` and `told`, `pages/air.json` a small change in inHg and zones in °F.

What else came of digits that a step really needs: a weight in kilograms with a step of 0.001 has its grams, and a change in kPa is written to 0.01.

## 3. The horizon

`cases/drawn.json`: for a pitch and a roll which end of the edge is higher, where it crosses the middle, and what is seen at nine places (82). The original had it wrong, and yours probably right. Hold it to that all the same, by pixels or by the shapes that you draw.

## 4. Rules that had no case

- **Which component is which** (61): README.md has the order now: by id, by what didn't change at all, by kind and place.
- `words_of_a_wheel_change`, `a_keyboard_on_an_order` (Tab never takes hold of an item; Return does), `slid_there_and_back`, `a_pad_with_two_dials`, `a_toast_with_another_action`, `the_whole_of_a_date`.
- What a stepper tells has to come back as it was set: `told` in `units.json`. Nine digits do.

## 5. New on slider, dial and number

Begin with `cases/scales.json`: README.md has the few lines that it takes. Then `ranges.json`, and then the four cases from `a_dial_stops_on_a_mark` on.

- `marks`, `scale`, `steps`, `default_value` and `says`, all in the group `range`, so that you write them once. Methods: `at`, `set_at`, `reset`, `set_marks`, `set_says`.
- **With a scale the state is a whole number.** Keep that and not the value, animate it, and draw by `at / steps`. The value that an app gives goes to the nearest step, and is told back as that.
- `set` takes `at`. Both at once, or `at` without a scale, is `bad_args`. The answer says `at` and `mark`: `led_to`.
- `fill` and `fill_from` on slider and dial.
- `endless` on `dial`: `an_endless_dial`, with `places`. A finger that is put on it changes nothing, and turns it from there.

## 6. New components

| Component | What to begin with |
| --- | --- |
| `fader` | Your slider's way with everything of section 5, and a drawing of its own. A drag beside its cap is for the page |
| `cell` | `a_lit_pad`, `a_lit_pad_under_a_finger`. It needs both ends of a press, which `hold_to_confirm` has already, and that the stage gives turns to what is held down |
| `cell_grid` | `a_grid_of_pads`. Many cells of that kind, by the ids of their rows and columns |

What is easy to get wrong:

- **No time in it.** A pad that was held for ten seconds and not turned is switched when it is let go of. One that was turned for a moment isn't.
- **A pad that is off can have an amount.** It has no light, a grey bar, and says "off, 40% kept".
- **A pad that can't be used any more while it is held** lets go and isn't switched.
- **`held` from the app** isn't told with `on_hold`, and doesn't give it the dial.
- **A mark holds a dial, and no nudge.**

## 7. Components of an app's own

README.md has what a platform has to export for that (79). An app of ours made its steps and keys as plain buttons that nobody else could see, as it had no way to do better. Have one such component in your tests.

## 8. Pages

New: `panel`. `week` has the action of `date_picker`, `house` 53 %, and `air` two more. Each of the 133 components is on one.

## 9. A2UI

`a2ui/kit.catalog.json` has all 133. A `scale` is "even", "log" or a list of points there.

# From the fourth round to the fifth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 57 to 68 are new. Sections 1 to 4 are mends and small. Section 5 is 30 new components, in groups of which any can come before
another but for what it says.

**What breaks** if you only read the new files with your old code:

- `v` is 5 in `components.json`, `skins.json`, `icons.json` and `metrics.json`.
- **`slide_to_confirm` is confirmed by its end** (62), and no longer by a press there: section 2. This is the only behaviour of a component that was changed on purpose.
- `components.json`: `also` can name `sensor`, a new group in `common_options`, with `sensor_methods`. Options, what methods take and what they give can be `nullable`. An option can have a `record`, `as_data` a `type`, and `dial` an `entry`. The stage's `operate` lists `confirm`.
- Six cases of `stage.json` that were there come out otherwise: `slid_all_the_way`, `tags_come_and_go`, `typing_a_tag`, `choices_of_a_segmented_control`, `choices_of_tabs` and `choices_of_a_radio_group`. Section 2 says why.
- `operations` of `dialog`, `sheet`, `popover` and `chooser`: `confirm` on `back` without a key is `bad_args`.
- `pages/network.json` has `reads` for `signal`.
- `derived` has `wheel.fading` for each ground. A skin of an app that was made with the last `kit-skin` lacks it: make it again.

No id and no option that was there has changed. In `pages/` only `network` says more than before, and `undone` has another number in its key, which never counts.

## 1. Read the files again

- `skins.json`: `wheel.fading` has the colours of a row beside the window for every tenth of the way to the edge. You can delete your own mix for the rows between `next` and `farthest`.
- `icons.json`: `bolt`. `metrics.json`: seven new `parts`. `words.json`: 148 more words. Reasons are the same.
- `components.json`: `record` says what the things in a list are called, so that a `point` of a chart and a `key_value` aren't taken for each other: both have `label`, `value` and `id`, and the value is a number in one and a text in the other.
- `dial.entry` is the component that `stops` was counted for. `code_block` has one place there because its `entry` has `rows`, and none without, as `counted` says.
- README.md says now how to compare numbers, and that typing goes nowhere while the dial is on nothing. `typing_a_tag` begins with a turn for that reason.

## 2. What answers something else

| What | Was | Is |
| --- | --- | --- |
| The handle of `slide_to_confirm` reaches its end | nothing, until a press or a finger that lets go there | it confirms and lets go (62) |
| A finger that slides to the end and back again before it lets go | nothing | it has confirmed |
| A press on the handle before the end | brings it back, `slide_further` | the same |
| `select` on segmented, radio, tabs, bottom bar and swatches without choices | `unknown_option` | `no_effect` (40) |
| `confirm` on `back` without a key | `unsupported` | `bad_args` |
| The app gives a `tag_field` fewer tags | the dial stays past the last | it goes to the place for another one (23) |
| The last tag of a required field is taken away under the dial | the same key | another key, as with every other tag |

**For the slide, two platforms guessed otherwise than this**: a press at the end isn't needed, and a tap on the handle isn't one. A crown takes the handle by a tap beside all controls, and turning to the end confirms: `slid_by_a_crown`. Where the slide is all there is for the dial, the rest of the same turning must not confirm
again: `slid_where_it_is_alone`.

## 3. Rules that had no case

- **Which component is which** (61): README.md has the rule. `a_title_that_changes` holds you to the id.
- **An old key never confirms a new text**: `another_text_to_read` makes a `read_first` anew under the same id. One platform took the old key.
- **The day that was wanted** (55) also when the app says each date again: `the_day_that_was_wanted`. A value that is the same as before must not reset it.
- **What is typed right after a comma** in a `tag_field` while the app hands the tags back: `typing_on_after_a_tag`. No letter is lost, and no tag is added twice.
- `nothing_among_choices_and_swatches`.

## 4. New on what is there

- `signal`: `label`, `known`, `shows_dbm`, `none_at`, `best_at`, and `reads()`. As before without them.
- `wheel`: `ids` for its items, and as a second thing that `set_items` takes. For words that are translated.

## 5. New components

Begin with `cases/measures.json`: units, rounding, zones and ages are in all of the first five groups. Then one generic component that has a label, a value or `--`, a picture, a note, its age and a button. Most of them are that with another picture.

| Group | Components | What to begin with |
| --- | --- | --- |
| Motion and orientation | `level`, `attitude`, `compass`, `axes` | `motion.json`. An angle always turns the shorter way, also while it moves on the screen: from 350 to 10 through 0 |
| Air and weather | `thermometer`, `hygrometer`, `barometer`, `altimeter`, `air_quality`, `light_level`, `wind` | `air.json`. The altimeter has your `stepper` in it |
| Power and place | `battery`, `power_meter`, `position` | `places.json`: there are never 60 minutes |
| Near and far | `distance`, `presence`, `tank`, `scale` | |
| Body | `pulse` | |
| Dates and lengths of time | `clock`, `weekdays`, `date_picker` | `clocks.json`. The picker is three of your wheels and the arithmetic of `date_field` |
| Charts, more to show | `donut`, `usage_bar`, `status_dot` | |
| Choosing, moving, over other things | `pad`, `reorder_list`, `pager`, `bottom_bar`, `drawer` | `pad` is your range slider with two directions, `bottom_bar` your tabs, `drawer` a list in a sheet |

What is easy to get wrong:

- **Null isn't 0.** `power_meter` can know the voltage and not the current. `compass` without a heading has no north to show. A `pulse` that isn't worn isn't unknown.
- **What a value counts as goes by what is written**: 999.6 ppm is 1000, and fair.
- **The trend of a `barometer`** needs samples that go back three hours. With less there is none, and no guess.
- **Calibrating is held** (60), and an `invoke` on it is `unsupported`. Zero and tare are a press.
- **`reorder_list`**: the dial goes with the item, and a late `<id>-up` moves the item that was meant.
- **`date_picker`**: when a month is shorter the day goes back first and the wheel gets fewer days after that, or your wheel thinks its value is gone and gives another key.
- **Nothing moves by itself.** A clock stands still until the app says another time.

## 6. Pages

New: `movement`, `air`, `aboard`, `near`, `week`, `house` and `drawer_open`. Each of the 130 components is on one. On the first four most things say nothing to others: look at `reads`.

## 7. A2UI

`a2ui/kit.catalog.json` has all 130. An option that is `nullable` isn't required there, and is left out while it isn't known.

# From the third round to the fourth

For who brings a platform up to it, in the order in which to do it: each step leaves something that works. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 40 to 56 are new. Sections 1 to 5 are mends and small. Section 6 is 25 new components, group by
group, and any group can come before another but for what it says.

**What breaks** if you only read the new files with your old code:

- `v` is 4 in `components.json`, `skins.json`, `icons.json` and `metrics.json`.
- `operations` has a ninth operation, `confirm`, for every component, and `tried` has a `key` for it: `"now"`.
- `parts` of `color_field`: `with` has `{"color": {"word": "part_red"}}` where it had `{"color": "red"}`.
- `derived` and `anywhere` have more. A skin of an app that was made with the last `kit-skin` lacks them: make it again.
- Some answers and labels are others: section 2.
- `empty` can be pressed. It has a place for the dial and offers an action, if it has an `action`.
- `asides` can have `options`. Without looking at them, the two of `port_field` fail as they did before.
- `stage.json` has new things to do: `press_down`, `press_up`, `call`, `type`, `backspace`, `paste`. Steps can have `refused`. Page files can have `reads`.

No id and no option that was there has changed, and no case of `stage.json` that was there.

## 1. Read the files again

- `words.json`: `for_many` is 100. Hand that to your rules for plurals if a count isn't a number, such as 2^64.
- `metrics.json`: `tiny.capitals` is 7, how high the capitals of the font on a tiny screen are. `tiny.text` is still 8: what a part has beside its text goes by that. `dial.kinds` has `crown_or_bezel` beside the two, for who can't tell them apart (Swift, Android). `rules.wheel_dimming` is new.
- `skins.json`: for each ground `wheel` (its window, the row beside it and the farthest) and `area` (below the line of a chart). In `anywhere` there are `focus_glow`, `thumb_shade` and `tab_shine`, each null in a skin that has none.
- `seeds/examples/harbour.skin.json` is new: a skin that `kit-skin` made. Load both of its forms in a test.
- New files: `cases/dates.json`, `series.json`, `units.json`, `gradients.json` and `qr.json` are arithmetic without a screen.

You can now delete: what you still mix by hand for the paler rows of a wheel, the glow of the focus mark, the shadow under a thumb and the shine under tabs.

## 2. What answers something else

| What | Was | Is |
| --- | --- | --- |
| `select` on a wheel without items | `done`, or `unknown_option` with an option | `no_effect` (40) |
| `move` on a radial menu without items | `bad_args` | `no_effect` (40) |
| `select` on a radial menu without items | `unknown_option` | `no_effect` (40) |
| A rating without a label is called | nothing | "Rating" |
| The cross of an alert without a title is called | "Close " with a space | "Close" |
| `invoke` on a select or menu that is open already | another list over it | `done`, and nothing happens (50) |

What was so and had no case: going to the last part of a breadcrumb is `no_effect` (41), and the parts of a field don't repeat `changed` and `now` (42). `stage.json`: `nothing_to_choose_from`, `nothing_in_a_list`, `the_end_of_a_breadcrumb`, `the_whole_says_what_is_new`, `what_has_no_name`.

## 3. Words

- `rating` and `close`, for section 2. `is_open` and `is_closed` for an accordion that is read out.
- **What stands between two parts that are read out**: `joined`, `sentences` and `sentences_after_a_mark` (54). README.md has how to put them together. Look for `", "` and `". "` in your code: a stat, a row, a moment of a timeline, the title and text of a dialog.
- 61 more for the new components, and 14 reasons.

## 4. New on what is there

- `stat`: `trend`, an arrow before the change. `sparkline`: `label`, `marked`, `step`, `unit`, and `mark()`. `empty`: `action` and `on_action`.
- `reads()` on these three and on everything new that shows something: what it shows, in words. Give it to your platform's screen reader. The page files have it in `reads`.
- The stage: `press_down()` and `press_up()` (43). A key that is held down is one press, not several.

## 5. `confirm` (43, 44)

Do this before the first group. An affordance can have `confirm` (`hold`, `slide`, `read`) and `read_first`. The operation `confirm` needs a `key`: without one it is `bad_args`, whatever it is sent to that isn't disabled. On what doesn't ask for it, it is `unsupported`, and on what does, `invoke` is.

## 6. New components

| Group | Components | What to begin with |
| --- | --- | --- |
| For what can't be undone | `hold_to_confirm`, `slide_to_confirm`, `read_first` | Section 5, and the five cases from `held_until_it_is_full` on. The clock is one that a test can hand in |
| Dates and lengths of time | `date_field`, `date_range`, `duration_field`, `countdown`, `stopwatch` | `dates.json`. The fields are your generic field with `parts`, but that a day depends on its month: `date_field.json` has the 31st that comes back. The other two get a `clock`, and as data what it says: `at` |
| Charts | `line_chart`, `bar_chart`, `level_meter`, `range_bar` | `series.json`, then `points_of_a_chart` |
| More to show | `qr_code`, `log_view`, `key_values`, `code_block`, `badge_row`, `step_progress` | `qr.json`: do `correction` and `format_bits` first, then whole codes with a mask, and the choice of the mask last. If your platform makes QR codes itself, any code that a reader reads is fine: say so in `missing.json` for the masks |
| More to choose with | `tree`, `transfer_list`, `tag_field`, `combo_box`, `stepper`, `pin_pad` | `combo_box` is your select, list and search field. `pin_pad` is your keypad, but offers none of its keys. `units.json` for `stepper` |
| Colour | `gradient_field` | `gradients.json`, and the sheet of your `color_well` |

What is easy to get wrong:

- **Nothing here is known by its number.** Lines of a log, points, tags, rows of a tree and colours of a gradient have ids, and keep them.
- **The dial goes with an item that a person moves** in `transfer_list`, so that a second press takes it back and doesn't move the next one.
- **Selecting an item of `transfer_list` where it isn't any more** is `unknown_option`. Two taps on their way at once move it once.
- **`pin_pad` counts, and no time unlocks it.** Neither what is entered nor how much of it is in a document, in the tree of a screen reader, or in a log.
- **`log_view` keeps what is in view** when lines come, also when the oldest go.
- **`now` and `changed`** are only at the whole (42).

## 7. Pages

New: `undone`, `dates`, `charts`, `about`, `library`, `pin`, `combo_open`, `gradients` and `gradient_open`. Of the old ones `cards`, `morning`, `showing` and `values` have `reads`, and in `morning` the rating has its label. Each of the 100 components is on one.

## 8. A2UI

`a2ui/kit.catalog.json` has all 100. `clock` is a number there. In `basic.json` DateTimeInput is a `date_field` now, which has the first and the last day, and a filterable ChoicePicker a `combo_box`.

# From the second round to the third

For who brings a platform up to it, in the order in which to do it. The numbers in brackets are those of the rules in `docs/catalogue-round-2.md`; 28 to 39 are new. Small things: most of it is what each platform had to find
out by itself in the second round, now as data.

## 1. Read the files again

- `v` is 3 in `components.json`, `skins.json`, `icons.json` and `metrics.json`.
- `components.json`: `also` can name `value`, a new group in `common_options` (`changed`, `now`), with `value_methods`. `given` is new at the top. Methods that give or take a choice or a record have `values` and `fields`: `host_field.kind()` is `none`, `name`,
  `v4` or `v6`, and `show_only(fits)` is given an item as `item` gives it. You can delete your own list of these.
- `operations`: `takes` has **all** operations now, not only those that are done sometimes, `tried` what exactly each was given, and `entry` the component it was given to. So a test
  can make the entry, send what `tried` has and compare with `takes`, and no longer needs samples or a meaning for each word of its own. `blur` is `done` on everything that is offered.
- `dial.counted`: how many places there are for so many choices, letters and boxes.
- `parts`: each has `word`, and `with`: which word its label is.
- `icons.json`: `wide` at the top, which is **4** and not 3 (38).
- `metrics.json`: `tiny` is the rule for tiny screens as numbers, `parts` the sizes inside components, and tiny screens have `text`. `dial.kinds` takes the place of `turns_only_on` (21): a crown and a bezel only turn, whatever shape the
  watch has.
- `skins.json`: much more in `derived`, and `anywhere` beside it. A look can have an `edge`.
- `cases/words.json` is new (37). In `stage.json` there is a new thing to do, `add`, and `offers` can have `why_not`, `changed` and `now`. A case can have `own_values`.
- Component files can have `holds`, `asides` and `typing`, and there is a `network_row.json`.

You can now delete: every mix of colours that you do yourself, but for a finger on something and what moves from one to another; and your exception for step 3 of `a_page_without_being_told`, whose button is heard now.

## 2. What answers something else

| What | Was | Is |
| --- | --- | --- |
| `select` without an option on a keypad or a keyboard while no key is focused | `done`, and typed the first key | `unknown_option` (32) |
| A nudge that changes nothing: `color_picker` with only hue and light at its end, and all the way around for a hue, hours, minutes and the parts of an address | `done` | `no_effect` (33) |
| `move` on choices or swatches without any | `bad_args` or `done` | `no_effect` |

`stage.json`: `a_key_has_to_be_said`, `a_nudge_without_effect`.

## 3. Names

- A chooser's list is `<id>-list`, and in a circle `<id>-ring`, whatever id its `list` was given (34). Without an id a chooser is `chooser`. Web had it so; Swift and Android took the list's own id.
- On the pages for numbers and signs of `email` and `url`, what is in the last row (`@ . -` and `. - /`) isn't in the rows above any more (35). No page has two keys with one id. If yours can, the second gets a number, `.-2`.

## 4. New options and methods

- **`changed` and `now` on everything with a value** (31): segmented, toggle, checkbox, radio, chip, slider, range_slider, dial, number, rating, row (as a toggle), wheel, select, time_picker, color_picker, calendar, alpha_slider, channels, swatches,
  color_well. Others get both, a range slider's on both ends, and a select's on its action and not on the list. C++ draws a dot at the upper left corner and a line below; where you do is up to you. Not on tabs, carousel, accordion, breadcrumb,
  transport and now_playing: those say where somebody is, and nobody sends that.
- **`code_field`: `on_change(text, valid)`** before `on_done`, and `entered()` (30). `value` takes half a code: `12`, or `1-3` with an empty box between. So it can be kept by the app like every other field. An app that says the same again changes nothing, also not
  that it was `wrong()`.
- `set_choices()` on segmented, radio, tabs, breadcrumb and select, `set_items()` on wheel and radial, `set_count()` on wheel, `set_colors()` on swatches. If options simply change on your platform, that is the same.

## 5. The stage: choices are data (28)

Rule 23 for everything that has choices. Seven cases, `choices_of_...`, `items_of_...`, `colors_of_...`:

- What is chosen stays, by its id, and a swatch by its colour. If it is gone, none is chosen. A wheel always has something in its middle, so it stays at its number, or at the last one.
- The dial stays on what it was on. If that is gone it stays **at the number**, or at the last one, and the context gets **another key**. By their code, web loses the focus there, and Android gives no other key.
- A wheel whose value is gone gets another key as well, which no platform does yet.
- The list of a select that is open stays on its row, and closes if nothing is left.
- What was said to be chosen before there were any choices counts once there are (`choices_that_come_later`). Swift forgets it, as C++ did.

`a_page_that_grows` is the part of rule 27 that can be told as steps.

## 6. Fields

- **A field holds what the app says, valid or not, and marks it** (29): `a_field_may_hold_what_isnt_valid`, and `holds` in the files. A `host_field` begins with a wrong host too; it was empty before in C++. What a field of parts can't show leaves what it had.
- `asides` has the words across from the label. `mask_field` says the length of its prefix there, `/24`, which web doesn't. An IPv6 network with one address says `1 address`.
- **Typing** (36): `typing`, with its rules in README.md. Web does all of it. Swift and Android need it only as far as one can type into the parts there.
- **Pasting** (39): whole or not at all, in every field, also those for text. Web, and C++ before this, typed what isn't a value letter by letter: `1.2.3.4/24` became 1.2.3.42, a port of 70000 became 7000, and "red" changed two digits of a
  colour. Now nothing changes, and the new field method `refused()` says why until something else happens in the field. In `typing` that is `why`. So half an address, or a code with spaces in it, is refused as well.

## 7. Words (37)

Take all from `words.json`, and let an app give others: `set_words()` in C++, beside `set_reason_words()`. Look for what is still in your code: "Back", "Done", "not set", "Group 6 of 8". Take care that no id is made from a word that can be
translated: `mac_field` without a label is `mac-address` and a menu `more` in every language.

## 8. Pages

`form_values` is new: what isn't a field in a form, half a code and a host that isn't one. All others are as they were.

## 9. New, and nothing has to be done for it

`skin.seed.schema.json` and `seeds/`: skins of one's own, by `kit-skin`. README.md has what it writes and how each platform loads that while it runs: web takes `file.skins[0]` as `<Stage skin>`, Swift has `Skin(json:id:)` and `Skin.all(json:)`, Android `Skin.allFrom(text)` and
`Skin.from(JsonObject)`.

# From the first round to the second

For who brings a platform up to it. In the order in which to do it: each step leaves something that works, and the later ones need the earlier ones. The numbers in
brackets are those of the rules in `docs/catalogue-round-2.md`.

## 1. Read the new files

- `v` is 2 in `components.json`, `skins.json`, `icons.json` and `metrics.json`.
- `components.json` has more at the top: `stage`, `common_options` (`control` and `field`), `field_methods`. A component's options are its own **and** those of `common_options` that it names in `also`.
- Each component has new keys: `also`, `children` (none, any, pages), `over`, `operations`, and fields `parts`. An option can have `as_data`. New type: `list<date>`.
- `dial.stops` means one thing now: the component's own places and those of the parts it makes itself, never what an app puts into it. New values beside a number and `per item`: `per item but the last` (breadcrumb) and `per letter` (text, secret, search, host).
- `dial.lets_go_by_itself` and `dial.goes_further_when_fast` describe C++ only. Don't build them.
- **Pages** nest: what is in the page is in its `children`, no longer beside it. New: `after`, `more`, `dial`. `lamp`, `settings` and `morning` are there still, with a few more options in the last two.
- **Cases** moved from `new/cases/` to `cases/`. `invalid` is a list of `{value, why}` in place of texts, also in `colour.json`.
- `skins.json` has `derived` and `track_empty` for each skin. The other values are as they were.

You can now delete: your converter for icons, your copies of sizes, and your port of `readable()`, `mix()` and the looks of controls.

## 2. Rename and retype

| Component | Was | Is |
| --- | --- | --- |
| breadcrumb | option `on_choose` | `on_change`, as its method was |
| rating | `on_change(value: float)` | `on_change(value: int)`, and `value()` gives an int |
| color_picker | `on_change(rgb)` | `on_change(rgb, hue, saturation, light, alpha)` (18). In C++ one object, which is also just the colour |
| set_enabled | `(enabled)` | `(enabled, why)` |
| transport, now_playing | play is an action, "Play" or "Pause" | a toggle called "Play" (22) |
| carousel | items `page-1`, `page-2` | ids from the labels: `kitchen`, `hall`, `hall-2`. `page-3` only for one whose label gives none (23) |
| chooser | its list was `-list` without an id of its own | `<id>-list` |
| alert | `close-` for a title that gives no id | `close` |

## 3. New options on what you have

- All controls: `disabled`, `why_disabled`, `hidden`. The reason goes to others.
- `button`: `loading`. `dialog`, `sheet`, `popover`, `chooser`: `on_closed`. `sheet`: `centered`. `carousel`: `chosen`. `list`: `on_focus`, called when a person moved and didn't pick.
- `color_picker`: `saturation`, `alpha`, `layout`, `on_rgba`.
- `alert`: the method `set(title, text)`.
- Data in place of functions: `items` for a list and a wheel, days for a calendar's `marked`.

## 4. The stage. `cases/stage.json` holds you to it

What the dial does:

- A press with nothing in focus only shows where the dial is (1). It never holds, turns or presses.
- A loading button **is a stop** (2). The first round said that it has none.
- What is held lets go when it is disabled or hidden (3). The next turn goes on to what is beside it, not to the first control.
- `back` lets go of a list if there is something else for the dial. Before, a list never let go.
- What has two values begins with the first one at each press that takes hold of it, also after `back`.
- A tap beside all controls only lets go. It presses only with the stage's option `dial_turns_only` (10, 21). On a watch, start with true.

What others get:

- `flip` needs `on`, and changes nothing if it is so already (16). Without it: `bad_args`.
- An operation can have a `key`. If another context is offered by now it is `stale_context`, before anything else is looked at (6).
- A stage has `new_page()`, or your platform's way to say it. If an app never says it, there is a new key once nothing of the old page is left (19).
- `back` from others closes what is open, also while a value is held in it (20). It is `done` only if something was left. For a dialog that can't be left it isn't offered, and is `unknown_affordance` (4).
- What makes no sense is refused and changes nothing (7): `operations` has it for each component. A `nudge` that changes nothing is `no_effect`, also for range slider and now playing.
- A button that is given an `option` answers `bad_args`. So does `back`.
- Lists `<id>-options` of select and menu take no operations.
- Ids: `back` is reserved, rows and choices with one label differ, and what a component adds to its id for its parts is taken too (5). `cases/ids.json`.
- What a context names as focused is always something that is offered.

Data that changes:

- A list stays with its row by the id when others come or go (23). If its row is gone it stays at the number, and its context gets another key.
- A time picker tells the minute that nobody touched as the app gave it (24).
- An alert that a person closed shows again when it says something else (25).
- A toast with something to press stays while it has the focus (11), and a new one waits for it (17).
- What is passed in stays within the range (26). A page notices when what is in it grows (27).
- What the app says a value is, is so, also when it says the same again (8, 9).

## 5. What fields say

`required`, `changed`, `now` and `why_not()` on all 14 fields, and `why_not(text)`. Reasons have ids and words in `cases/reasons.json`. Draw what is only `required` or `incomplete` quietly, as it isn't wrong yet. Never tell others the `now` of a secret.

## 6. New components

21, with `since: 2`: `ipv4_field`, `ipv6_field`, `prefix_field`, `mask_field`, `cidr_field`, `port_field`, `mac_field`, `host_field`, `signal`, `network_row`, `color_field`, `alpha_slider`, `channels`, `swatches`, `color_well`, `keyboard`, `text_field`, `secret_field`,
`search_field`, `code_field`, `hex_field`. Begin with one generic field that is driven by `parts`: most of the others are that field with other data. Each has a file in `cases/`, but `network_row`, which has none.

## 7. The new pages

Each of the 75 components is on one at least. `music` and `cards` have the orders that are easy to get wrong, `form` what fields say, `keyboard_open_secret` what must not be told.

## 8. A2UI

`a2ui/kit.catalog.json` and `a2ui/basic.json` are new. No platform needs them yet: the web's renderer comes first.
