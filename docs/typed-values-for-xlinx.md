# Values that have a type: the kit's side, for xlinx

For who builds xlinx's engine, a program that draws an app's controls on other devices. Written for objections, 2026-12-30. **xlinx has answered. What came of that is at the end, "After xlinx's answer", and counts where the rest says something else.**

xlinx has a design for a colour, a date and an address as one value each, called "the design" here. It is a document of xlinx, and not in this repository. So are the files of xlinx that are named below. The kit has 24 components for such values. Until now its table only said `typed` of them, so nobody could ask for one. Now it says of each which type it is for, or which type is missing.

- The table: `typed` and `without_type` in `catalogue/shown_as.json`. In words: "Values that have a type" in `catalogue/README.md`.
- The cases: `typed` and `entered` in `catalogue/cases/shown_as.json`. The kit's half is tried on the real components. The engine's half is tried only on a small program that says what we mean, `catalogue/tools/shown_as.py`. **No engine has run them.**
- The rules: 217 to 230 in `docs/catalogue-round-2.md`.

## What is there in xlinx today

Read in its code on 2026-12-30, not run.

| Built | Where |
| --- | --- |
| `shown_as` for one control, and `together` for several | `affordances.py`, `shown_as.py`. The table comes in by `tools/arxenal.py`, which copies ours |
| Five network fields, in the form of an app file: address, prefix, mask, port, host. With the kit's names, its reasons and a copy of its cases | `packages/xlinx-app-file/src/fields.ts` |
| A form as a whole, kind `fields`, with `value` and `says` of each, and `fill`. The values have no type there | `_fields` in `affordances.py` |
| A draft that belongs to the app, and knows what was so when somebody began | `packages/xlinx-app-file/src/draft.ts` |
| `op.value_changed` with its words | `focus.py`. For steps and for undo |

| Only designed | |
| --- | --- |
| The kind `field` with `type` and `limits` | No schema has it. The engine leaves out a kind that it doesn't know |
| `set` with a text, and `from` | `args.value` is a number or true and false |
| What a surface can take: `fields`, by now called `enters` | No schema has it |
| Rows for the parts of a value, made by the engine | An app file makes its own, for an address and a port |
| `private` on one control | Only a list has it |

So on the wire no value has a type yet. The five fields go out as an action that opens ranges, or as a range or a choice.

xlinx has a copy of the table of catalogue 12, and the kit is at 13. Its `tools/arxenal.py` reads `components` and `together` by name, so two more maps shouldn't disturb it. Nobody has tried that.

## What the kit offers for each type of the design

| Type | To change it | On a dial | What the kit adds |
| --- | --- | --- | --- |
| `text` | `text_field`, `search_field` | Nothing | Up to 255 letters |
| `color` | `color_field`, `color_well` | The parts of `color_picker` | `alpha` |
| `date` | `date_field`, `date_picker`, `calendar` | Day, month, year | `first`, `last`, but not for `calendar` |
| `time` | None. `clock` shows it | `time_picker`, hours and minutes | |
| `duration` | `duration_field` | Hours, minutes, seconds | `min`, `max`. Days, if it is more than 99:59:59 |
| `ipv4` | `ipv4_field` | Four numbers | `kind`: `any`, `host`, `private` |
| `ipv6`, `cidr`, `mac` | One field each | Nothing | |
| `host` | `host_field` | Nothing | A name or an address |
| `port` | `port_field` | Five digits | |

What a dial can have was worked out from the parts in `components.json`: only plain numbers with two ends. It came out as the table in the design has it.

## The nine without a type

| Component | Would need | What that is |
| --- | --- | --- |
| `prefix_field` | `prefix` | A whole number from 0 to 32, or to 128. App files have it already. A range is nearly the same: only `/24` and the mask beside it are more |
| `mask_field` | `mask` | One of 33 texts. App files have it as a choice, and that works |
| `date_range` | `date_range` | `2026-12-24/2026-12-31`. The end is never before the beginning, so two dates are not the same |
| `hex_field` | `bytes` | 1 to 32 bytes, two digits each. Needs how many |
| `note_field` | `note` | A number from 0 to 127. What 60 is called differs, C3 or C4, so the number has to go over the wire |
| `scale_chooser` | `scale` | A root from 0 to 11 and one of 14 names. Two choices together would do as well |
| `code_field` | `code` | 1 to 12 digits or letters, all of them or none. Often it is as good as a secret |
| `alpha_slider` | `alpha` | How solid a colour is. It is a part of one and no value by itself: `color` with `alpha` has it. We would leave this out for good |
| `secret_field` | `secret` | See below. It waits for the owner's decision |

We would add `prefix`, `mask` and `date_range` when somebody needs them, and none now.

## Where the two disagree

**Names**

1. The kit calls it `color_field`, and the design says `color`. An app file writes `ipv4_field:` as the word for the control. If typed values come to app files, is it `ipv4_field: Address` or `field: Address, type: ipv4`? We propose that app files stay as they are, and only the wire has `type`.
2. The design says `fields` for what a surface can take, and its last section `enters`. Our cases have `enters`.

**Forms**

3. **A port and a duration are numbers in the kit, and a port is one in app files. The design writes a duration as a text,** and doesn't say it for a port. Our cases have texts for all types, so that two values are the same if their texts are. Then `fill` takes a number for a port, and `set` a text. Say which.
4. The kit's clock takes `6:45`. The design writes `06:45`. The table has the design's form.
5. A `mac` has colons and small letters on the wire. A person may see hyphens. That is the device's own setting.
6. A duration is typed as `1:30:00`, or as seconds. `1:30` is refused, as nobody knows what it would be. If a device leaves the seconds out, `1:30` is an hour and a half, and `5401` can't be shown. So a device may leave them out only if the app says that it wants whole minutes. The design has no word for that.

**Limits**

7. Text: 200 letters in the design, 255 in the kit. The device gives the kit 200. Both count code points: please check that yours does.
8. The design has no word for a value that may be empty. The kit has `allow_empty` and `required`. Without a word a device can't know whether it may offer to empty the field.
9. `kind` of an address: the design has `private`, the kit and app files have `host` as well. The kit's `host` takes the length of the network's prefix besides, and then refuses the network itself and its broadcast.
10. `min` and `max` of a duration: a number or a text? Our cases have numbers.
11. A `calendar` has no first and last day, and a `date_picker` can't be empty. The table says so, and an engine then leaves the look out.

**What is missing in the kit**

12. **Nothing in it takes a time as one value.** `time_picker` is two ranges, without seconds. So rows for `06:45:30` would lose the 30: open them only for a time without seconds. The kit also has no reason for what is no time.
13. **Twelve of the fields have no "done".** Only `text_field` and `search_field` call `on_done`. All others call `on_change` with each digit, and each time it is a whole valid value. An address is another device's address on its way from .5 to .16. So a device keeps what was changed, with the kit's dot for "not sent yet", and has a row of its own for "Set to". The kit should get `on_done` for them in its next round.
14. A colour has no white channel and no warmth. A lamp has both. We would make them values beside the colour, not parts of it, as `#rrggbb` stays the same for all others then.
15. A colour as `#rrggbb` loses its hue when it passes through white. The kit's picker keeps hue, saturation and lightness as long as nobody gives it another colour. An engine that makes rows has to do the same, for each device.

**What a partial entry is**

16. In a field of numbers there is none. One of letters has it: a host may be `nas.` for a moment. The kit calls `on_change` with it, and says that it isn't valid. **It must not leave the device.** The design doesn't say so.

**`from`**

17. The design refuses if the value isn't `from` any more. If it is by then the very value that somebody sends, we would call it done, as a flip that is so already is a success.
18. After a refusal the person sees what is so and presses again. That time `from` has to be the new value. The design doesn't say when a device may do that. We say: only after a refusal, and never by itself when a new value comes in.
19. In a form `from` is what the form shows. The form's `aim` changes with any change of the form. If a field had to name it, a switch that somebody else flips would throw away an address that is half typed. So a field names `from`, and only what sends the form names `aim`.

## The four rules that matter most

**A secret.** The kit's own field tells others that there is something in it, and not how much. Its value can't be set or read from outside, and a test looks that nothing of it stays in memory that is given back. Over the wire there is no type for it, and we don't propose one before the owner has decided whether a secret may go through the broker. What the engine can do today: **of a type that it doesn't know it passes on `says` and never `value`.** Then an app that sends one by mistake doesn't show it on ten screens. It still stood in the document, and that is retained. So the program that writes the document has to refuse it, too. If the type comes, the same rule stays: the value goes from the device that typed it to the app, and never comes back, to nobody.

**Two people at once.** What was typed stays. What is so stands beside it: "Is #000000 now". Which one counts is decided by `from`, and never by how long somebody took.

**A value that won't do.** The device says why, with the kit's reason, and sends nothing. A device without the kit sends what was typed. The engine can refuse what isn't written in `form`. The app has to look at the rest, whoever sent it. The ids of the kit's reasons could come back with `op.bad_args`, so that the device has words in its person's language. That would be new on the wire.

**A device without a keyboard.** It gets the plain row. For numbers a press opens rows. For letters the row says "Enter it on a phone".

## What the engine would have to add

1. The kind `field` in the schema and in `affordances.py`: `type`, `value`, `limits`, `alpha`, `live`, `says`. The same two words `type` and `limits` in `state.fields` of a form.
2. Text and `from` in `operation.schema.json`. The app compares, as only it knows what is so. The engine may refuse early.
3. `enters` of a surface. An input with what was entered and its `from`.
4. Rows of parts for a dial. This is the largest piece. The numbers come from `parts` in our `components.json`, for a `port` with the rule that some digits are passed over. A colour needs its hue remembered, and the acknowledgement of an input for a row has to be translated.
5. `gets_typed()` in `shown_as.py`, about thirty lines, with our cases as its tests. The table through `tools/arxenal.py`.
6. `private` on a single control, before `text`.

## In which order

1. **`color`.** A person gains most: three sliders become one thing. It tries everything that is hard, with `live`, rows and a remembered hue. No text goes through the broker, and none of it is private.
2. **`ipv4` and `port`, then `host`.** App files have them and their cases. They bring `from` and "Set to" on real forms. `prefix` and `mask` stay a range and a choice, as today.
3. **`date` and `duration`.** Their parts depend on each other: how many days there are goes by the month.
4. **`time`.** After the kit has a field for it, or without seconds until then.
5. **`text`,** after `private`.
6. `ipv6`, `cidr` and `mac` need nothing new by then but a device with a keyboard.
7. `secret`: only after a decision.

An objection to this order: the network fields first would be less work, as nothing of them is `live` and nothing is remembered. If rows made by the engine turn out to be a week of work, begin with `ipv4`, whose four rows app files make already.

## What we are not sure of

- Whether `live` belongs to the field or to what the app says of each turn. Our cases have it on the field.
- Whether a colour with `alpha` needs a type of its own. A component that knows no `alpha` is told nothing, which seems to be enough.
- Whether `form` is worth its place in the table: all types but `text` could be left to the app. It costs less than 1 KB, and lets the engine drop nonsense without knowing the types.

## After xlinx's answer

xlinx settled it on 2026-12-30, in "Settled with the kit" of its design. The kit has it since its fifteenth catalogue: rules 264 to 270 and 274 to 278 in `docs/catalogue-round-2.md`, the table and the cases in `catalogue/next/`. Still no engine has run the cases.

**What the kit changed for it**

| Settled | In the table and the cases |
| --- | --- |
| 1, 2. Only the wire has `type`. What a surface takes is `enters` | It was so |
| 3. A value of a type is a text, always | A length of time is `1:30:00`, no longer `5400`. `least` and `most` are `0:00:00` and `2399:59:59`. The kit's `duration_field` still has seconds and its `port_field` a number: `gives` in `components.json` says so, and the device writes the text |
| 4. Limits have the form of the value, and `step` is in the smallest unit | `min` and `max` are texts. `duration_field` takes a `step` of 1 or 60. With a value or an end that has seconds beside a step of 60 no component is told |
| 5. `limits.empty: true` | `empty` in `takes`, of five components. The engine refuses an empty text without it. A `date_picker` and a `calendar` aren't told for a field that may be empty |
| 6. `any`, `host`, `private` | It was so. Cases for all three |
| 7. 200 code points | `most_letters` is 200, and was 255. The engine counts by it |
| 8. What is half typed never leaves the device | `on_done` says when a person is done, for the twelve fields that had only `on_change`. So a device needn't guess (13 above) |
| 9, 10. `from`, and only a form has an `aim` | It was so |
| 11. Of an unknown type only `says` | It was so |
| 12. White and warmth beside the colour | The kit adds nothing to a colour |
| 13. No rows for a time with seconds until something can show them | `time_picker` has a part `second` since catalogue 15. A table that has it opens three rows, and an older one none |

**Where the two still disagree, or one of them says nothing**

1. **The design's first table still has `5400`** for a length of time, beside `1:30:00` in what is settled. We took the second.
2. **How long a length of time can be.** The design has no end. The kit holds 99 days, 23:59:59, which is `2399:59:59`. With more no component of ours is told, and the row has the app's words.
3. **Steps between.** A `step` of 300 is a fair wish, "in steps of five minutes", and the design allows it. The kit's field can't hold somebody to it, so it isn't drawn then. Rows on a dial can have it.
4. **`step` of other types.** The design says it for each type that has a smallest unit. No component of ours takes it for a time or a date yet. A `time_picker` has `step` for its minutes, which a device can use for the rows.
5. **`6:45`, `1:30` and seconds are taken from a person** and sent in the one form. `1:30` only where there are no seconds, as elsewhere nobody knows what it is.
6. **A field for text isn't done with by going elsewhere** (277): it would begin a search. So for `text` a device has its row "Set to", or Enter.
7. **What a person does with one field on a dial.** On a page with nothing else the focus never goes elsewhere, so `on_done` never comes. The device's own "Set to" is needed there in any case.
8. **`takes` in the table is a hint for components, and no list of what limits a type has.** An engine that gets a word that it doesn't know, such as `limits.weekday`, passes it on. Whether it should refuse it nobody has said.

**Left for the owner**, as before: whether a secret may go through the broker, and whether the nine without a type get one.

## After the eighteenth round

The kit's eighteenth catalogue, 2026-12-30: rules 318 to 328 in `docs/catalogue-round-2.md`, the table and the cases in `catalogue/next/`. xlinx has built most of its types meanwhile, read in its design on that day and not run. **No engine has run the new cases.**

| | In the table and the cases |
| --- | --- |
| **Six types that xlinx hasn't got** | `prefix`, `mask`, `date_range`, `bytes`, `note` and `scale`, by the names that the kit had asked for. An engine that takes its types from the table passes their values on. One that has a list of its own leaves them out until it knows them. **xlinx has a list of its own** (looked up in its code on 2026-12-31): with `says` a device gets a reading with those words and nobody can set it, and without `says` there is no row. None of the six is added there yet: the first app that needs one brings it |
| **`private`** | As xlinx built it: a `text` with `private: true` and a `mark`. `unseen_field` is for these alone. The table says so with `only_if` |
| `max_length` | xlinx has it for a text. The table takes it now, so a component is told for such a field |
| `first`, `last` and `empty` of a day | A `calendar` and a `date_picker` have them, and a `color_well` has `empty`. On a device of catalogue 18 |
| `step` of a length of time | 300 and the like, on a device of catalogue 18. On an older one only 1 and 60 |
| `on_done` | All with a type have it, so a device needn't guess for any |

**Objections are welcome to these:**

1. **The six names and forms.** A prefix is `24` with `version: 6` for the long ones, and bytes are `c0dec0de` with `bytes: 4`. An app file has a prefix as a number.
2. **A code has no type.** With one its value would stand in a document that is retained. It could be a `text` that is `private`, as long as nobody needs the boxes.
3. **`begins_with_one`** has to be looked at before a well, wheels or a calendar is drawn for a field that has nothing yet.
4. **The years of wheels** are 1900 to 2099 where the app says no end. xlinx goes a hundred years from where a person began. Both are right for themselves: rows aren't made anew while somebody turns them.
5. White, warmth and what a `secret` is are as before.
