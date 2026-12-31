# Notes

What is good to know for who builds a platform from this, and what is open. True for the C++ in `lvgl/` as of the eighteenth round.

## Good to know

- **There are 157 components**: 54 of the first round, 21 of the second, 25 of the fourth, 30 of the fifth, 3 of the sixth, 13 of the seventh, 7 of the ninth, 2 of the eleventh and 2 of the seventeenth (`since`). The third, the eighth, the tenth, the twelfth to the sixteenth and the eighteenth had none.
- **Values that the app sets** stay within the range, and aren't moved to a step, unless the range has a scale. A finger, the dial and others go by steps.
- **Segmented control, radio group, tabs and breadcrumb call back also when what is chosen is pressed again.** Select, wheel, swatches and calendar don't.
- **A step of the dial** changes a colour picker by 4 degrees or 2 percent, and one of the registry by 1.
- **A menu with `radial`** shows eight items, and offers all of them to others.
- **The radial menu** stops at its first and last item. The dial doesn't go around.
- **Popover** is above what it is about, or below if there is no room.
- **`accordion.alone`** closes the ones beside it when a person opens one, and not when it is opened from code.
- **The lists of a select and a menu** have no items in a document until someone chooses (`focus` on the action). `more` and `components.json` don't change that.
- **Ids by a fallback**: rows and choices get `item-3`, pages of a carousel `page-3`, components what `cases/ids.json` has under `fixed`.
- **A list asks for its rows** once in full if they have no ids and somebody wants to know them, as ids have to differ. With ids of its own, a list of more than 101 trusts that they do.
- **A list whose row is gone** gets another context key. One that only shows fewer rows for a search doesn't: it goes back to the row when that shows again.
- **A minute that is no step** makes the range of the minutes end there, if it is the largest: 57 with steps of 5 has a maximum of 57, not 55.
- **`why_not` and `is_valid`**: a code that is half entered isn't valid, for the reason `incomplete`. It isn't drawn as wrong, as neither is what is only `required`.
- **The words in a document are those of `words.json`**, so another program gets them in the app's language: "Position", "Play", "part 1", "not set". What it goes by are ids, which are the same in all.
- **A key of a keyboard is known by what it types.** `delete` typed as a word would be the key, but no key types more than one letter.
- **`changed` and `now` are what the app says.** A component never finds out by itself, and a person changing the value takes neither away.
- **Half a code** has a hyphen for an empty box, which is no digit or letter that a box can have.
- **Colours** are in capitals (`#3D9BFF`) where the type is `color`, and in small letters (`#3d9bff`) where they are texts: what `value()` gives and what `on_change` of the fields has in `text`. Both are read everywhere.

- **`dial.stops` of `read_first` is always 2**, also if the text fits and there is nothing to scroll. How many lines there are depends on the font, so no page may.
- **`press_down` presses at once** what isn't held down, and `press_up` does nothing then. So a platform can always send both.
- **A press that opens a sheet** (a gradient's colour that is held) lets go of what it was on, as everything that opens does.
- **`duration_field` takes a number as a text**, too: seconds. A colon says that it is the other form.
- **The scale of a chart** isn't the range of its values: it has round ends. `cases/series.json`.
- **A mask of a QR code** is as right as any other. `cases/qr.json` has those that the kit chooses, so that all platforms draw the same picture.
- **The names of units** (°F, km/h) are the app's, or those of `measures.json`, and are never translated here.
- **An altimeter shows the height of the standard atmosphere**, as every one does: on a warm day it is a few percent too low.
- **The regression for the heat index** has an error of 1.3 °F, as Rothfusz says himself, and `published` has the weather service's chart. So `gives` and `published` differ there, by up to 0.8 °C. The chart leaves out what the service's rule adds in humid air: at 26.7 °C and 100 percent it has 30.6, and the rule gives 31.8.
- **The particles of the World Health Organization are a mean of 24 hours**, and carbon dioxide is of the moment. An app that hands in what a sensor for particles says right now compares two things.
- **440 Hz isn't on a scale of 200 steps** from 20 Hz to 20 kHz: the nearest step is 432.5. An app that needs a value exactly takes a number of steps that has it, or points.
- **A finger on a tiny screen** has no words for marks to go by, only their lines.
- **A pad's `amount`** goes from -1 or 0 to 1 to others, and is written in percent.
- **An envelope's times** are on a scale with 200 steps from `shortest` to `longest`. 400 ms stay 400 until somebody turns, and then it goes on from the nearest step, 398.
- **Notes have two names.** Makers don't agree whether 60 is C3 or C4, and no standard says so. The default is C3, and `middle_c` has the other. The number is what counts, and what others get.
- **MIDI's values with more bits** go by the way that the MIDI Association describes: the middle stays the middle. So 7 bits to 14 and back is the same again, but 100 isn't 12800: it is 12873.
- **A keyboard isn't offered to others**, but for its octave, and neither is the button to tap a tempo. Both are about when.
- **The arithmetic is done in doubles** in C++, and what comes in and out is a float.
- **A `read_first` that is made gives its context another key**, also the first one on a page, so a document may begin with `main#2`. The number says nothing.
- **The months of a `date_picker`** are numbers on the screen if a name in the app's language has no room.
- **The clock of a `countdown`** as data (`at`) is one number. `as_data` has its `type` now.

- **A `choice` has at most 256 options, and a range at most 16 marks in its state**, as in xlinx's schema. A wheel with more is a list, and a list is sent as a part of up to 101 around its focus.
- **The id of a card** that nobody named stays with the card while others are played, and is `card-3` or so, which says nothing about it. Two cards that are the same, from two decks, are told apart by their order.
- **An edit of a `piano_roll`** by a dial begins again if the app hands in other notes meanwhile. If it only says again what `on_change` told, it goes on. While a finger drags they wait.
- **A mark on a `note_lanes`** is only what the app says: it doesn't know whether a note was hit.
- **Two ways of taking hold differ from xlinx's libraries where the kit had a rule before**: a control has lost the value once that is on another step, and not only after more than one step. One on which the app puts the value has it at once, and doesn't have to be moved first.
- **A shuffle that leaves all cards where they were** can't be told from no shuffle, so the ids stay.
- **An empty `code_field` and one with half a code** have the same `value()`, which is empty. `is_empty()` and `why_not()` tell them apart.
- **The parts of a field that has none** have the numbers that a hand would go on from: 1, 1 and 2000 of a date. Whether there is one is in the words of the whole.
- **A2UI has no null for a number or a switch**, so a value that nobody knows has to be bound to data there that isn't there. In a list of numbers a hole can be null.
- **A document of xlinx has no `on` for a toggle that nobody knows**, and there such a one can't be used. Here a flip that says which way is done, as that needs nothing else.
- **The list of a select, and the like, covers the page as a dialog does**, so a fader below it doesn't follow its control either (150). To others the page is still offered then, as the list belongs to one of its controls. An engine would let the fader go on.
- **An engine keeps the past of a reading itself** and gives it to devices apart from the document. `past` here is for what is drawn. `every` and `to`, how long a point is and when the last one was, are xlinx's, and the kit doesn't draw a time.
- **Of `least_step` and `step`** the first is what the values can differ by, and the second how they are written. They are often the same, and the kit doesn't take one for the other.

- **A place isn't a share of the time.** 0.5 of an envelope's place is the middle of its way, which is 100 ms and not 5 seconds where that goes from 1 ms to 10 seconds. A device needn't know that.
- **A mark that somebody else gives** (`marked_part`) is for a device with a dial and a scene of its own. An app whose stage has the dial has the focus, and needs none.
- **What lets a finger through** can't be reached there by a finger at all. So a hint or a menu that opens on a long press in the middle of a dial has to be the scene's.
- **A name in `disabled_parts` that the component hasn't** counts for nothing, so an app can say `alpha` for a picker that has none now. The check of a platform can't find a name that is misspelt, but its types can.

## Only in C++

- LVGL can't tell a mouse from a finger, so an app says which of its pointers is one: `Stage::mouse()`.
- `dial` of the stage is `Metrics::without_dial()` and `dial_turns_only`, and `part_of_page` is `Metrics::part()`, as sizes and input are one thing there.

- What is held lets go after 8 seconds in the components with `lets_go_by_itself`, which are the old ones (115). A platform needn't do it, and no case waits that long with one of those held.
- **A note that sounds when its keys are deleted ends in LVGL's next round** (118). A platform that takes things away in one go says it right after that.
- **LVGL has one finger and no pressure.** In C++ `finger_down()` and the like take as many as a driver has. What the pictures show of several was drawn that way, and none of it was tried on hardware that has them.
- How a secret is overwritten in memory: `lvgl/README.md` says what the kit can't reach. A platform whose texts can't be overwritten says so.
- Turning fast goes further in those with `goes_further_when_fast`. No case turns something with so many steps.
- `Fonts::mono` for `code_block`. Other platforms take their own font for code.
- A stage, a container and a component are LVGL's or C++'s. `obj`, `content` and `add_page` have no counterpart where things are put into each other.

## Open

- **What only shows something offers nothing**, but for `reading`: progress, gauge, stat, signal and the like are `none`, and so are the 19 components for sensors, but for what they can be told. What they show is in `reads()`, which no document has.
- **Other values that nobody knows**: a checkbox, a chip, a row with a switch, a lit pad and its amount, a range slider, a pad, an envelope, channels, a `color_picker`, a `time_picker`, a rating and a tempo can't say it. Every field but tags and a gradient can, and so can a colour well, a date on wheels and a calendar. A choice can: `selected` is null.
- **More than four lines in a chart** begin again with the first stroke, and differ only in colour from the fifth on.
- **`form`**: see `FORM.md`.
- **xlinx's schema** allows what `more` has without describing it: why something is disabled, `required`, `changed`, `why_not`, `now`, and which items are chosen. Nor does it have `confirm` and `read_first`, or an operation `confirm`.
- **Sections**: the app writes the bare name of each control beside its whole one. If it changes the label of a control it has to change that as well.
- **Several fingers on `keys`**: the C++ has one, as LVGL has. A platform with more plays a note for each, and each ends as the one it began.
- **The kind of a scale** isn't in xlinx's documents, only `steps`, `at` and `default_at`. `more` has it. Marks are in the state of a range.
- **`means`** (volume, play, next) is in xlinx's documents and not here. Now playing and transport could say it.
- **Several at once**: only `weekdays`, `card_hand` and the notes of a `piano_roll` with `tools` choose more than one. A2UI's ChoicePicker can. xlinx's document has no place for which are chosen: `more` has it.
- **The catalog's id** in `a2ui/` is `https://arxenal.net/a2ui/arxenal.catalog.json`. It is a name, and nothing is served there yet.
- `validate` can't be given as data. A few patterns could be named, if pages by agents need it.
