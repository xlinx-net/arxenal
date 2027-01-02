# Changes

## A seventh skin, `xlinx`, 2027-01-02

By rule 331 of `../docs/catalogue-round-2.md`. Blue on dark slate with thin borders, and dark only: `skin="xlinx"`, or `@xlinx/arxenal/skins/xlinx`. `skinIds` has it last. A page with `Stage` is 26 kB larger by it, 3 kB zipped, and one with `SkinStage` isn't.

## The system wins over the skin, 2027-01-02

By rule 330 of `../docs/catalogue-round-2.md`. `skin` of `Stage` and `SkinStage` also takes a list, such as what `loadSkins()` gives: the first that is as dark or as light as the system is used. `skinFor()` and `isDark()` are new. **Who asked the system for more contrast sees another picture in any
skin**: stronger lines, no faint text, and a line around cards and soft buttons. Nothing else changes for an app that gives one skin.

## A file of skins is looked at more closely, 2027-01-01

By rule 329 of `../docs/catalogue-round-2.md`, as on all platforms. `loadSkins()` also throws for what is there and makes no sense: a colour that isn't `#` and six digits, a number that isn't whole or is too large, a word that the kit doesn't know, and a file without any skin. It gave these to the page before. It
takes one skin by itself now. What `arxenal-skin` writes is read as before.

## The package has another name, 2026-12-31

`@arxenal/web` is `@xlinx/arxenal`, as that is the organization that it will be published under. The paths behind it are the same: `@xlinx/arxenal/net`, `@xlinx/arxenal/styles.css` and so on. An app changes its `package.json`
and its imports. It isn't published yet. Nothing else has another name: not a class, a property or an attribute.

## The catalogue's eighteenth round, 2026-12-30

By its `CHANGES.md`, and decisions 310 to 328 of `../docs/catalogue-round-2.md`. 157 components, as before. `scripts/where.ts` points at `../catalogue/next` until that takes the place of `../catalogue`, and `catalogueVersion` is 18.

### Has to be changed in apps

Only for a `Calendar` that an app shows without a day. TypeScript says nothing about it.

| | Before | Now |
| --- | --- | --- |
| **`date=""`** of a `Calendar`, or any text that isn't a day | No day was chosen | That needs `allowEmpty`. Without it the empty text is as nothing said: it has a day, `today` or else 1 January 2000 |
| **`ref.date()`** of a `Calendar` without a day | `""` | The day that a hand begins with. `ref.value()` is `""` |
| **The month of a `Calendar` without a day** | That of the browser's clock, or the one that showed before | That of `today`, which the app says |

### Can be another in apps

| | Before | Now |
| --- | --- | --- |
| **The years of a `DatePicker`** without `first` and `last` | A hundred before the value to a hundred after it | 1900 to 2099, whatever the value is. A value beyond them is refused, or the nearest if it is made with one |
| **Enter** in a `PrefixField`, `MaskField`, `HexField`, `DateRange` and `NoteField` while a part is held | A press, which goes on to the next place or lets go | They are done, and it lets go |
| **Enter in half a year** of a `DateField` | `onDone` with the date from before | "Not complete", and the part stays held |
| **`valid`** in `onChange` of a `CodeField` | Whether all boxes are full | Whether it will do: true for none as well, where there may be none |
| **`whyNot("")`** of `ColorField`, `ColorWell`, `Channels`, `AlphaSlider` and `GradientField` | `not_a_color`, `not_a_percentage`, `not_a_gradient` | `required`. So does `whyNotColour("")` of `/colour` |
| **A turn of a `Calendar` without a day** | The first step only chose the day that it began with | One step from `today` is tomorrow |
| **`ref.set("soon")`** of a `Calendar` | A `RangeError` | `false`, as with everything that it doesn't take |
| **The name of the part for AM and PM** | "AM, PM" | "AM or PM", the word `part_half` |
| **The dial**, after a `ref` said a shorter text and nothing else, in a field with a cross or an eye | It could be on the cross or the eye, by its number | On the last letter |
| **`DateTimeInput` with only `enableTime`**, of an agent with the basic catalog | A `TimePicker` | A `TimeField`, which can be none. `min` and `max` count, and seconds are seen |
| An agent's `Calendar` that is told a day that it can't show | It kept what it had | It is made anew, as every field is |

For a component of your own a `Control` has `valueIs()`, and a `Field` has `beside()`, `halfTyped()` and `stayIn()`, so look whether these names are taken.

### New

- **`allowEmpty`, `null` and the methods for both** of `ColorWell`, `DatePicker` and `Calendar`. README.md, "Fields".
- **`first`, `last` and `today`** of a `Calendar`, and `ref.value()`.
- **`step`** of a `DurationField`, and `isStep()` of `/dates`.
- **`onDone`** of `PrefixField`, `MaskField`, `HexField`, `DateRange`, `NoteField` and `ScaleChooser`.

### Mended

- **In Safari a mouse that dragged something marked the words beside it**, such as from a slider down over the names of what is below. WebKit begins to mark text also from what has `user-select: none`, as soon as the pointer comes to a text that can be marked. Every component that can be dragged says no to that now, from the moment that the button goes down on it until it is up.
  That was half of why `keys.spec.ts:102` failed now and then: it dragged to 60 pixels below the slider, and whether there were words by then went by the other half.
- **The test itself** measured where the slider is while the page was still gliding to the field that the dial had gone to. So the mouse came down beside the slider, or came up over the words. It waits now until the page has that field in its middle or can go no further, and then drags over the words below on purpose. Without the change above it fails each time.

### What the two programs found

With `allowEmpty` on in the three pickers as well, and with none said by others, 74 components and about 46,000 tries:

- **An app that says no**, and **what is set is what would be made**: nothing. The exception for the years of a `DatePicker` is out.
- The three values in the first program that were chosen badly are those of the original now: a note, a date on wheels and a day of a calendar with a last one.

### Looked at, and right already

- **A part of an empty date** was the day that was said. Only the 31st went around in a shorter month, and is its last day now.
- **Tags and a gradient** were always known. **A swatch that isn't there** was none, by `value`.
- There is no language here but English, so the new words have no translations. An app gives its own by `words` and `reasons`: `part_half`, `between_steps`.

### Where this differs from the original

- **The place for none of a wheel's date and of a calendar is a button in the page** with its own name, "Leaves, None", for a screen reader. Others that go by the registry don't get it, as in the original.
- **A screen reader can't step a wheel that nobody knows**, by the browser's own range either, as that says a step from what isn't so. It hears "not known".
- **A day beyond an end is a disabled button**, so a screen reader hears that it is there and can't be chosen.
- After a tap on the cross, and for `entered` and a `Mask`, as in round seventeen.

### For the catalogue

- **`counted` of a `date_picker` and a `calendar` without a value** says 4 and 2 places for the dial. It counts the place for none, which is hidden then: a dial finds 3 and 1, as the note beside it and the cases say. For a `color_well` it says 1, as that place is its own.
- A picker that nobody knows can't be set by a dial alone, nor by a finger on the wheels of a date: only by others, or by the app.

### For who works on it

- **`There`** in `src/core/there.ts` says whether there is a value, none, or nobody knows it, for fields and for the three pickers.
- **`NoneRow`** in `src/components/none.tsx` is the place for none of a picker without a box. It is a component of its own for the dial, `<id>-none`.
- What came with a component asks that by `partOf.whole.valueIs()` whether there is a value, so a wheel of a date has no option for it.
- `stage-cases.test.tsx` takes the field that a letter goes into from the step.

## The catalogue's seventeenth round, 2026-12-30

By its `CHANGES.md`, and decisions 290 to 309 of `../docs/catalogue-round-2.md`. 157 components: `TimeField` and `UnseenField` are new. `scripts/where.ts` points at `../catalogue/next` until that takes the place of `../catalogue`, and `catalogueVersion` is 17.

### Has to be changed in apps

Only what TypeScript says, and only for four fields. An app without `PortField`, `PrefixField`, `DurationField` and `NoteField` has nothing to change.

| | Before | Now |
| --- | --- | --- |
| **`ref.value()` of these four** | `number` | `number \| "" \| null`: none, and nobody knows. Without `allowEmpty`, `required` and a `null` of your own it is a number as before |
| **The types `PortFieldOptions` and the like**, if you name them | `onChange` has a `number` | It has `number \| ""`. On the component itself it is a plain `number`, as long as you don't say `allowEmpty` |

### Can be another in apps

| | Before | Now |
| --- | --- | --- |
| **`allowEmpty`** of `DateField`, `DateRange`, `Ipv4Field` and `HostField` | It could be empty | It also has a cross at the end of the box, which is one more place for the dial and for Tab, and its value has 48 units less room. "None" stands across from the label while there is none |
| **An operation `set` without a text**, to a field | It emptied it, where that could be | `"bad_arguments"`. `option: ""` says none |
| **`option: ""` for a field with a number** | `"bad_arguments"`, as nothing was said | None, where there may be none. Otherwise it is refused as before |
| **`whyNot("")`** of a field that has to have something | `not_a_port`, `not_ipv6` and so on in ten of them | `required` |
| **`value=""` with `required`**, where a field has a value of its own, such as an `Ipv6Field` | It kept that, `::` | It is empty, and says "Required" |
| **A turn after a date was emptied**, without `today` | From the date before | From 1 January 2000, or of the year of `first`, as in one that is made empty |
| Others set a part of an empty date with `today` | So much after today | That very day, month or year |
| **Enter in a text that was held by a press** after typing | It was done, and still held | It lets go, as every field does |
| Rows and controls of a tiny screen, in skins with a density other than 100 | Up to a pixel higher, in fractions | Whole pixels, rounded down |
| **An agent's field that is told what it can't show** | It kept what it had | It is made anew, and begins as without. So are `ColorWell`, `Channels` and `DatePicker` |
| An agent's place in the data where nothing is, for the `value` of a field | Left out | Left out, as before. It has no word for what nobody knows |

`isWrong()` is false for `not_known`, too. For a component of your own a `Control` has `lineWords()`, so look whether that name is taken.

### New

- **`TimeField`** and **`UnseenField`**. README.md, "Fields".
- **A value, none, and what nobody knows** in 19 fields: `allowEmpty`, `value={null}`, and `known()`, `isEmpty()`, `setUnknown()`, `clear()`, `setAllowEmpty()` and `holdValue()` of a `ref`. All 532 cases of `none.json`, where the app says something once by the option and once by the `ref`.
- **`sizedAs()`**: `fits` without a stage. Until now it took one, so an app had to have an empty one on the page to ask before there was another.
- `sizes.signs` is the catalogue's, and a value in a row is broken by that.

### Mended

- **A list of an agent that is bound to a place that can't be written**, such as `/a~`: a person who changed something in it had an exception thrown at them. The agent hears of it instead. It was so before this round, and message number 207 by chance found it.

### What the two programs found

With `allowEmpty` on in every field that has it, and with none said by others, 74 components and about 46,000 tries:

- **An app that says no**: nothing in the fields that were there, and nothing in the two new ones.
- **What is set is what would be made**: a `TimeField` of an agent that is told another time and then none kept the time. That led to one rule for all fields, in place of a list of nine: what an agent says and a field can't show makes it anew.
- What the cases found on the way: a text that was held by a press kept hold after Enter, and the page's focus stayed on the cross when what nobody knew got its parts by the first letter.

### Looked at, and right already

- **The line above the kit's keyboard** was called what its field is called since the sixteenth round. Codes, bytes and tags are tried now as well.
- **A prompt** is the input's `placeholder`, which is heard as a hint, and in no document.
- **A control's height** was rounded down but for a tiny screen. **A `Radio`** has no icons, and `fits` counted none.
- **An app that takes a change and takes it back**, and choices that come back: by the cases, without a change.
- There is no language here but English, so the new words have no translations. An app gives its own by `words` and `reasons`: `entered`, `time`, `not_known`, `not_a_time`, `another_by_now`.

### Where this differs from the original

- **After a tap on the cross the input that has the focus says `inputmode="none"`** until a finger is on the field again, as an input that gets the focus brings up a phone's keyboard.
- **With `known()` false a held part goes to the first one**, and never onto the cross. The original goes to the last place that is left, which can be that.
- **`setUnknown()` does nothing to a `TagField` and a `GradientField`**: they haven't got the option either, and always know what they have.
- **An operation on a part of an empty date counts from `today`**, as a hand does. In the original day 9 of an empty date with the 5th as `today` is the 13th.
- `entered` of an `UnseenField` is what a person changes too, so there is `defaultEntered`, and to draw what was there is a no.
- A `Mask` in small room can be drawn a size larger while there is none than with a long mask in it.

### For the catalogue

- **A step `type` in `cases/stage.json` doesn't say into which field.** Where the program that writes them goes to another one first, as in `none_in_place_of_what_is_kept`, only the focus afterwards tells.
- **The part for AM and PM has no name** for a screen reader: `part_...` has none for it. Here it is called by both words, "AM, PM".
- `components.json` says of `set_unknown` that all fields have it, and not what it does to tags and a gradient.
- The date above: others hear 1, 1 and 2000 as its parts, and a hand begins with `today`.

### For who works on it

- **`Field` has the state for all of them**, in `src/core/field.ts`: a field says `parts()`, `hold()`, `tellIt()`, `beginAgain()` and what is wrong with a value that is there, and nothing about none.
- `nowHas()` is what puts a value in. It is true if anything is another by that, so also where the same number was there and nobody knew it.

## The catalogue's sixteenth round, 2026-12-30

By its `CHANGES.md`, and decisions 279 to 289 of `../docs/catalogue-round-2.md`. 155 components, as before. `scripts/where.ts` points at `../catalogue/next` until that takes the place of `../catalogue`, and `catalogueVersion` is 16.

### Has to be changed in apps

Nothing. No name, option or type that an app uses is another one.

### Can be another in apps

| | Before | Now |
| --- | --- | --- |
| **`onDone` after a whole value by the registry**, where the app doesn't draw what it was told | It came all the same | It doesn't: not to draw it is a no. React draws the answer first, so a state that is set in `onChange` is in time, and one that is set after an answer from elsewhere isn't |
| **`onDone` by the last digit of a `CodeField`**, after a no | It came | It doesn't. A press on the last box and Enter still say it |
| **A nudge from outside that the app says no to**: ends of a range, wheels of a time, a calendar, what is playing, a field's part, a colour's place, notes that are cut in two | `"no_effect"` | `"done"` |
| **`ref.choose()` with a number that no option has**: `Segmented`, `Radio`, `Tabs`, `BottomBar`, `Select`, `ComboBox` | It changed nothing | None is chosen |
| The same of a `Wheel`, and `ref.show()` of a chart | It changed nothing | The nearest end, or the last point |
| **`ref.setMark()` of a `Waveform`** | Cut at its neighbours at that moment | Where it was said, as soon as there is room. A mark after it is pushed |
| **A `Row` whose name and value don't fit beside each other** | The value had 60% at most, and both were cut with dots | The value is below the name, whole, in as many lines as it needs, so the row is higher. A name has up to two lines, also without a value |
| **`KeyValues`** | A long name went on in another line | It is cut with dots, and a value is broken after one of its signs |
| **A finger beside a part that is smaller than a small button** | A tap beside all controls | It is for that part. A mouse is still exact |
| **Names in a `Segmented` that has little room** | 0.3 of its height was kept free on both sides, so they were cut early, and one long name made its part wider than the others | 6 units on both sides at least, and all parts are as wide as each other |
| A `Radio` | 2 units higher than its rows | As high as its rows |
| **An `svg` rule of the app's after the kit's sheet** | Made the kit's icons, arcs, lines and rings as small as it says | Doesn't touch them |
| The line above the kit's own keyboard, of a field without a label | Called "Text" | By the word for its kind, such as "Password" |
| `mostItems` | Only lists | The five for a choice as well. Who took it for the sign of a list has to name those |
| On a tiny screen | 3 pixels beside the words of a `Segmented`, 2 in a `BottomBar` | 1 and none, as in the original |

### New

- **`fits()`** and **`useFits()`**, and **`noneSince`**. README.md, "Does it fit?". All 129 cases of `fits.json`.
- README.md, "An app that says no" and "Your own rules for `svg`".
- For a component of your own a `Control` has `hasTold()` and `isKept()`, a stage `onStyle()` and `smallPart()`, so look whether a name of yours is taken. `Choosing` has no `say()` any more: `choose()` does that.

### What the two programs found

**An app that says no**, 72 components and about 41,700 tries, by drawing and by a `ref`:

- What an app put in place of a whole value was told as `onDone`: all fields, `Calendar`, `DatePicker`, `ColorWell`, and `CodeField` by its last digit.
- Who asked for a step was told `"no_effect"` after a no: `RangeSlider`, `TimePicker`, `Calendar`, `NowPlaying`, `GradientField`, a field's parts, `PianoRoll`.
- The three switches of a `MixerStrip` kept what the hand had made of them if the app said no by its `ref`.
- `onRgba` of a `ColorPicker` had what the app had just answered to `onChange`, and not what the hand chose.
- A colour of a `GradientField` that was taken away and came back had another id, and so had those after it.
- `choose()` and `show()` left what was there if they were told of something that isn't, and `setMark()` cut a mark at places that were about to change.

**What is set is what would be made**, with any other value:

- `ScaleChooser`: a root beyond 11 changed nothing. It is the nearest end.
- `LogView`, `MidiMonitor`: with a smaller `most` and then the old one again, lines that the app still says were gone.
- `ColorPicker` on a square: black forgot how much colour there was, so the next light one from `ref.set()` was grey.
- **An agent's `alpha`, `bytes`, `digits` or `seconds`** at another value left a field with a part of a value that it can't have. `ColorWell`, `ColorField`, `HexField`, `CodeField` and `DurationField` are made anew then.

What is left, and is no fault: in an app these five keep what they had, as a field does that is told what it can't show; an arrow that went around past north stands at the same place by another number of turns; the lines of a log go on with their numbers when others are there; the time of a `Countdown` goes on; which tool of a roll is on no app is told; and two other
colours in place of the two that are left of three keep the names of those.

### Looked at, and right already

- **The name of a field**: 23 of them with and without a label, a value and a prompt, what others get and what the input and its group are called. Only the line above the kit's keyboard was wrong.
- An app that shows nothing new says no in all 72, at once and after a drag.

### Where this differs from the original

- **To draw nothing new is a no**, as with every controlled input. For `onDone` that is asked at once, so an app that takes its value only after an answer from far away hears of a whole value by `onChange` alone. When somebody leaves the field it is as before: what a person made of it is remembered.
- **A mouse beside a small part is beside it.** The original can't tell a mouse from a finger.
- What lies beside a small part is found when a finger has tapped there. A drag that begins beside one isn't for it. The only one of the small parts that drags is the name above keys.
- **`fits` is a function and no method of a `ref`**, as it is asked before there is one. It goes by whole pixels where the page has fractions, so it may say no to a name with less than one to spare.
- Whether a value goes below its name is measured in the page, so in what a server sends it is beside it.

### For the catalogue

- **`fits` is among the methods of a component** in `components.json`, where only its `summary` says that it is asked before there is one. A field for that would tell a generator.
- **Nothing says how an app puts back a text that won't do** by a method: `hold_value()` of the original is in its README.md and not in `components.json`. Here only `value` does.
- `a_color_that_was_taken_away` has the app answer inside of the callback. An app that takes each change and says the old value later isn't in a case. Here the ids are the old ones then, too.
- What a value in a row is broken after isn't listed: the prose names `:` and `.`, the original takes `:./-,;`, and so does the web.

### For who works on it

- **Every rule for the size of an svg ends with `:not(#_#_)`**, or it does nothing. `browsers/tests/sixteenth.spec.ts` fails without it.
- `test/answering.tsx` is the app that answers, `test/say.ts` how it says something by a `ref`, and `test/made.tsx` has what is compared.
- A page with one button has 1 kB more of JavaScript, as a stage finds what is beside a small part, and `test/weight.test.ts` allows that.

## The catalogue's fifteenth round, 2026-12-30

By its `CHANGES.md`, and decisions 260 to 278 of `../docs/catalogue-round-2.md`. 155 components, as before. `scripts/where.ts` points at `../catalogue/next` until that takes the place of `../catalogue`, and `catalogueVersion` is 15.

### Has to be changed in apps

Nothing that an app names has another name or another shape. In TypeScript every `Handle` has `setPartNames()` now, and a `TimePickerHandle` `second()` and `setSecond()`, so an object of your own that stands for one, such as in a test, needs them too.

### Can be another in apps

| | Before | Now |
| --- | --- | --- |
| **Enter in one of the twelve fields that have `onDone`**, while a part is held, also without an `onDone` | A press: to the next digit, or it let go | The field is done with and lets go of all of it. While its value won't do nothing happens, and it stays held |
| **Enter in a text, a host or a secret whose letter the dial is on** | A press: it held that letter | It is done, as with the caret in it |
| **Letters that are typed into a part that has the focus and isn't held** | It stayed that way | It is held from then on, so the arrows change it |
| **`ref.paste()`** of a `TextField`, a `SecretField` or a `SearchField` | Told `onDone` | Only `onChange` |
| **A `HostField`** | A press on the free place after the last letter only let go, and with 253 letters there was none | It says `onDone`, and the place is always there |
| **Two cells or steps for one place** | The last counted | The first |
| **A `List` whose rows come later than `focused`** | It began at the first row | At `focused` |
| **An `Empty` that gets its `action` later** | Its button was called `empty` for others | By the action, such as `add-some` |
| **What was a stop and is none any more**, such as a text that doesn't scroll any longer | Its element kept `data-arx-stop` | It hasn't got it |
| **An agent that says an option no more** | A person's or the agent's last value stayed: a secret that was gone was still "set" | As if it had never been said |
| **The wheels of a `TimePicker` in the page** | Always two wheels | `data-arx-parts` says how many there are |

- For a component of your own a `Control` has `heardPart()`, `writtenPart()`, `letterFor()`, `comeTo()`, `goneFrom()`, `enterKey()`, `begun`, `byHand()` and `isByHand()`, and a `Field` `takeWhole()`, `sayDone()` and `tellsDone()`, so look whether a name of yours is taken. A field for letters has no `finishes()` any more.

### New

- **`onDone`** of `Ipv4Field`, `Ipv6Field`, `CidrField`, `MacField`, `HostField`, `PortField`, `ColorField`, `ColorWell`, `DateField`, `DatePicker`, `Calendar` and `DurationField`. README.md, "Fields". `stage.enter()`.
- **`second`** (`defaultSecond`) and **`onTime(hour, minute, second)`** of a `TimePicker`.
- **`partNames`** of the eleven that have `disabledParts`, and `ref.setPartNames()`. README.md, "What you call the parts".
- **`lengthOfValue()`** of `@xlinx/arxenal/dates`, for a length of time as other programs have it.

### An agent's surfaces

- **A secret whose place is no more**: when the object around it became a list or a text, every action of that surface came to nothing, with `EXECUTION_ERROR` in its place, for as long as the data stayed that way. Nothing was thrown, nothing hung, and no secret went out. The field still said that it was set. Both are mended.
- **How much a pattern takes** is counted as everywhere, to the last one. The web counted the length of the pattern and of the text, each part of the tree, one more for each class, and a letter that was asked of a class again as nothing. It stopped looking at letters as soon as the end was come to. Now all numbers of `patterns.json` come out, and each of them is found with just as much and not
  with one less.
- **What was drawn twice**, as a place turned out to be a secret, counted twice.
- **What a person changes in what the component made up** is kept with all of that: a fader of four that nobody named, a stage of an envelope.

### What the program found that sets and makes

`test/set-is-made.test.tsx` goes through all 155, once as an agent says them and once as an app does. As an agent says them:

- **`color_well`, `color_field`, `hex_field`, `date_field`, `date_range`, `date_picker`, `gradient_field`**: without `value` they kept the last one. A `color_picker` kept its `saturation`, and the button of a `now_playing` whose `transport` is gone stayed on. These nine are made anew now, only when an agent says that no more.
- **All that a person changes too**, such as the stages of an envelope or the value of a slider: what the agent said no more stayed. They get what they have without it.
- **`list`**: rows that came later than `focused`. **`empty`**: an action that came later.

In an app `value` that is left out later stays what it is, as with every input of React: README.md, "What the app says, and where something starts". It isn't `null`, which is a value that nobody knows.

What is left, and is no fault: the parts of a `color_picker` are finer than the whole numbers that an app is told, so one that is made from these is a little beside it, and black has no saturation then; the years of a `date_picker` without a first or a last day, which the catalogue has as open; where a dial was turned to in a list, and what a component keeps because nobody asked for it, such as the octave of keys.

### Where this differs from the original

- **Going elsewhere is also going to something of the page's own outside of the stage**, or to nothing there. The original has only its stage. While another window has the keys nobody has gone.
- **An app that takes a while to say back what it was told** still gets its `onDone`: what a person made of it is remembered. In the original the old value, said once more in between, ends that.
- **With `keys={false}` Enter says that a field is done also where nothing is held**, as nothing is by Tab then. Without `onDone` that key is left to the page, such as for a form.
- **Tab holds the field that it comes to**, as before, and the case `done_by_enter` has it not held. What comes after is the same.
- **What an agent's fields ask about the texts that are there**, each time that they are drawn, has two million steps for all of them together, beside what the drawing found already. In the original each has two million of its own, and a page with 1000 fields could then take seconds for every letter. Another text, such as one that somebody types, has as much as there.
- A play button of a `Transport` that the app has a name for has `aria-pressed`, as the name doesn't change between "Play" and "Pause".

### For the catalogue

- **`email` with a text of more than 4096 letters**: "Patterns" says that such a text is looked for as an empty one, and that `email` is a pattern like any other. The original counts nothing for it. The web does what is written. No case has it.
- **Enter without an `on_done`**: "has something else than a press in a field that has `on_done`" can mean the option that the component has, or that an app gave one. The original goes by the first, and so does the web.
- **What `validate` has for its patterns while a surface is drawn** isn't written: only what a drawing has, and what a field asks while somebody types.
- The case `a_pattern_that_takes_all_there_is` needs that a field whose pattern had no room in the drawing says that it is fine when it is asked by itself. So a page and its fields can say two things of one text.

### For who works on it

- `test/fifteenth.test.tsx`, `test/set-is-made.test.tsx`, `test/made.tsx` and `browsers/tests/fifteenth.spec.ts` are new. Messages that nobody would write are followed by all that others can do, and compared with a surface that is drawn from nothing.
- `test/a2ui-cases.test.tsx` compares numbers in `sends` as the catalogue says, to a thousandth.
- A page with one button has 1 kB more of JavaScript, and `test/weight.test.ts` allows that.

## The catalogue's fourteenth round, 2026-12-30

By its `CHANGES.md`, and decisions 231 to 259 of `../docs/catalogue-round-2.md`. 155 components, as before. `scripts/where.ts` points at `../catalogue/next` until that takes the place of `../catalogue`.

### Has to be changed in apps

Nothing that an app names has another name or another shape. `Says`, `dial="none"`, `partOfPage`, `canChoose={false}`, `disabledParts`, and `place` and `steps` of a stage are used as before. In TypeScript every `Handle` has `setMarkedPart()` now, so an object of your own that stands for one, such as in a test, needs it too.

### Can be another in apps

- **Sizes are whole pixels**, each rounded by itself: a `Page` of 390 has a column of 354, where it had 353.18, and letters, controls, icons and gaps are up to half a pixel larger or smaller. A test that compares pictures or places has to change. It takes CSS's `round()`: Chrome 125, Firefox 118, Safari 15.4.
- **A tempo without `tempoSays` is 1 at least**, whatever `slowest` says. `tempo={0} slowest={0}` was 0. With words it may begin anywhere, as before.
- **A part that is disabled under a finger**: a finger that was for two values, on a pad, a field or a stage of an envelope, goes on with the other one, and holds it. It let go of both in the dial's sense, and the finger went on. One that has nothing left does nothing until it comes down anew. On a `RangeSlider` it could take the other end.
- **A `Cell` with `momentary` and `on` in `disabledParts` can't be pressed or held**, by a finger, the dial or others, and one that is held when that comes tells `onHold(false)` and no `onPress`. Others get it as `enabled: false`.
- `{ part: "tap" }` of a `Transport` counts for nothing. "Tap" goes with `tempo`.
- **With `dial="none"` every field but a gradient shows its mark after a touch**, and not only those with an `<input>` of letters: an `Ipv4Field`, a `DateField` and so on.
- **A click with a mouse on something without a value shows the mark also after a mouse has dragged something**, as it does otherwise. It showed none until a key was used.
- **In a ring of a `ColorPicker`** the arcs are as wide at any size, the middle of a ring below 280 is a little smaller, and the name in it is there as a whole, in one line or two, or not at all. It was cut with three dots. Who hears it has it in any case. While the dial holds a part its number goes before its name.
- **What moves the view of a `PianoRoll` under a finger waits**: `view`, `zoom` and the like, and `setView()`. An app that follows what plays doesn't pull it away. What it says of the notes is so at once.
- On a square of a `ColorPicker` of which one way can't be changed a finger holds the other way, whichever that is, and the next turn goes on with it.
- **A2UI**: what a person does has two million steps for patterns, and the drawing after it two million of its own. An option that a person changed never hides from an agent what is wrong with its component.
- For a component of your own a `Control` has `hasPart()`, `placeFor()`, `partMark()`, `marksPart()`, `marksGiven()`, `takeUp()`, `partsAreOff()` and `takesLetters()`, so look whether a name of yours is taken.

### New

- **`letsThrough`** of `Dial`, `Radial` and `CardHand`; **`markedPart`, `markedPartHeld`** and `ref.setMarkedPart()` of the eleven that have `disabledParts`; **`emptyMiddle`** of a `ColorPicker`. README.md, "In a scene of your own".
- **`tempoUnit`** of a `Transport` and **`levelUnit`** of a `MixerStrip`, also for what its meter says.
- **`catalogueVersion` and `mostItems`**, both made from the catalogue.

### Mended

- On a square of a `ColorPicker` whose value can't be changed a drag could hold the alpha or the hue for the dial, and not the saturation.
- A finger that came down exactly at the top of an endless `Dial` went between both ends of the ring that takes it, and scrolled the page.
- The three switches of a `MixerStrip` leave between them what is left of its width, and never go beyond it.
- With two colours the mark on an edge that is white itself couldn't be seen. It lies further inside, on a dark line.

### Looked at, and right already

- **A control that goes under a pointer**: `test/fourteenth.test.tsx` takes each component that lies on a page away from under one, in several ways, and nothing is told but the end of a hold, a note or a touch. `browsers/tests/fourteenth.spec.ts` does it with six of them, by a mouse and by touch.
- What the system takes, `loop-from` as a name, an amount that goes by the hand from the first step on, words beyond an end, an order in a hand, and that a class counts all its parts.

### Where this differs from the original

- **Whole pixels are the sizes that the catalogue names** in `metrics.json`: controls, icons, gaps, letters, handles, lines, tracks, marks and `parts`. What a component adds itself, such as 8 units between two things, and all that is drawn as SVG, is still a fraction of a pixel, which a screen with more than one dot for each can show.
- Whether a name has room in a ring is measured in the page, with the font that is there. So in what a server sends the middle is empty until the page runs.
- A part of a `MixerStrip` has its mark in place of any that the strip's own parts would have. In the original a part that the stage's dial is on would draw its own beside it.

### For the catalogue

Settled there since:

- `told` has the `on_press` of "Next" in the three cases that lacked it, and `test/stage-cases.test.tsx` names no exceptions any more.
- `a_press_and_other_patterns_than_the_drawing` is a second case for the sum that a press has. In `a_press_has_as_much_of_its_own` all patterns are the same, and what was found once costs nothing here, so it passed with one sum for both as well.
- README.md says that the 101 of `mostItems` for a `list` and a `log_view` is how many of them are sent at once, and no limit of rows.

### For who works on it

- `test/fourteenth.test.tsx` and `browsers/tests/fourteenth.spec.ts` are new. The steps `point`, `lift` and `lost` of the stage's cases are in `test/stage-cases.test.tsx`, which gives what is dragged places, as jsdom knows none.
- A page with one button has 1 to 2 kB more of JavaScript, as any component can have a mark that somebody else gives, and `test/weight.test.ts` allows that.

## The catalogue's thirteenth round, 2026-12-30

By its `CHANGES.md`, and decisions 189 to 216 of `../docs/catalogue-round-2.md`. 155 components, as before. `scripts/where.ts` points at `../catalogue/next` until that takes the place of `../catalogue`. What the two entries below had ahead of the catalogue is in it now, with the names that it has here.

### Has to be changed in apps

| Before | Now |
| --- | --- |
| Types `EnvelopeStageProps`, `EnvelopeProps` | `EnvelopeStage`, `EnvelopeOptions` |
| Types `XyTargetProps`, `XyFieldProps`, `XyFieldControl` | `XyTarget`, `XyFieldOptions`, `XyFieldHandle` |
| Types `StageExtras`, `StripExtras`, `RangeSliderSays`, `TempoSays`, `OnlySays` | Gone: what was in them is in `EnvelopeStage`, `MixerStripOptions`, `RangeSliderOptions`, `TransportOptions` and `RangeOptions` |
| In a component of your own: `words()`, for what it is called | `ownName()`, as a `RangeSlider` has a method `words()` for others now |
| Other words for `from` and `to`, of which a `RangeSlider` cut "to 3.6 kHz" | `only_from` and `only_to`, each a sentence of its own with `{value}` |

No option has another name or another shape: `Says`, `place`, `steps`, `timeSays`, `levelSays`, `says` of a target, `lowSays`, `highSays`, `panMin` to `panMiddle`, `levelSteps`, `tempoSays`, `onlySays`, `canChoose={false}` and `dial="none"` stay as they are.

### Can be another in apps

- **A value that a finger drags goes by the finger until it is up, in everything that can be dragged.** It did so in five components. An app that says all the time what a `Slider` is, and limits or refuses it, is seen to do so once the finger is up, and not under it. A test that looks in the middle of a drag has to change.
- **What is set through a `ref` during a drag waits as well**, such as `setValue()`, and is dropped if the app was told of another value since. So what an app did itself to keep late answers from a finger can go.
- **`<RangeSlider unit="Hz" highSays={...}>` writes "40 Hz - 3.6 kHz"**, where it wrote "40 - 3.6 kHz": the unit is said beside words of the app's.
- **A `TimePicker` is as wide as its wheels**, and no longer as its page. In a `Page` it is in the middle. CSS that put its wheels somewhere has to put the component there.
- **What is disabled by itself without a reason has that of what it is in**, `why` for others, if that is disabled for one. It had none.
- **A `Reading` is written rounded to its `step`**, 21.3 with 0.5 as 21.5, as others are told. Its past in words as well.
- `held` and `highlight` of `Keys` and the like take a note with a fraction for the nearest one. It drew nothing, or stopped with an error.
- For a component of your own that is `Parted`: `part()` and `inHand()` pass by what can't be changed, `take()` is false for that, and `partName()` is what a part is called. A `Control` has `canUse(stop)`, `off()`, `hasFinger()` and more, so look whether a name of yours is taken.

### New

- **`disabledParts`** of `Envelope`, `Pad`, `RangeSlider`, `MixerStrip`, `Transport`, `Cell`, `TimePicker`, `Weekdays`, `Channels`, `ColorPicker` and `XyField`: `[{ part: "tempo", why: "Follows the clock" }]`, and `ref.setDisabledParts()`. README.md, "Disabled".
- **`amountSays`** of a `Cell`, **`levelSteps`** of a stage of an `Envelope`, and **`onlySays`** also on `Slider` and `Number`.
- Words from code: `setTimeSays()`, `setLevelSays()`, `setLowSays()`, `setHighSays()`, `setPanSays()`, `setTempoSays()`, `setAmountSays()`, `setSays()` of an `XyField`, and a second argument, `onlySays`, of that of a range. `words()` of a `RangeSlider`.
- **`partOfPage`** of a `Stage`, for one control on a stage of its own in a page of something else. README.md, "A stage is a part of a page". `dial` can be null.
- `place` in what `pictureOf()` of `@xlinx/arxenal/music` is given.
- For a component of your own: `Paired`, `fingerHas()`, `waitsFor()`, `outdated()`, `off` of `NativeRange`. README.md, "What the app says" and "Disabled".
- **A2UI**: words, places and disabled parts through it. `limits` can be lower for how much is done for patterns. An `icon_button` for a basic `Button` has no `tone` any more. What each message has, the pieces of these, the icons without a picture and all limits are read from the catalogue's `renderer.json`, and the tables in the code are gone.
- In the demo: "Some of it".

### Mended

- On a stage without a dial a mark of a `Waveform` that was touched before took a finger that scrolled the page.
- A strip wrote what the app said of its level while a finger was somewhere else with the fader.
- A dial or a slider with `onlySays` said nothing in `reads()` while it had no words. It says that it isn't known.

### Where this differs from the original

- **The amount of a pad goes by the hand from the first step on**, and not from the moment that the pad is held: the catalogue says that a finger that has moved nothing has nothing.
- The dial passes by "Tap" of a `Transport` whose tempo can't be changed. In the original it stops there, and a press does nothing.
- With two colours a line of a pad that can't be changed has gaps across it, and the handle on a ring of hues has lines through it.
- `partOfPage` takes the window for the screen.

### For the catalogue and the original

- **`loop_from` or `loop-from`**: the catalogue says that a part has the word that its id ends with, which is `loop-from` here. The original looks for `loop_from`. No case has it.
- **What an app says with `value` all the time** goes back to the value of before when the finger is up, if the app answers later than that. The rule about what is out of date can't help there, as nobody knows whether that was said anew. README.md says to draw what one was told right away.
- Neither is "Tap" beside a tempo that can't be changed in a case, nor a part that becomes dim under a finger while the app has said something else of it. Here that is so at once then.
- `parts_of_pages` has a column in whole pixels, 354 for 390, where the web has 353.18.

### For who works on it

- `test/thirteenth.test.tsx` and `browsers/tests/thirteenth.spec.ts` are new. The cases of `../docs/round-13-proposal.md` come from the catalogue now, and `own` in `test/catalogue.test.tsx` has no options any more that are ahead.
- A page with one button and one skin has 1 to 2 kB more, as any component can be under a finger that is ahead of its app, and `test/weight.test.ts` allows that.

## On a phone, 2026-12-29

Ahead of the catalogue as well: `../docs/round-13-proposal.md`, rules 9 to 14.

### New

- **`dial="none"`** of a `Stage`: this device has no dial. No mark is drawn after a touch or a click, and nothing looks as if it waited to be turned. Keys show where they are, from the first one on. README.md, "The dial and the keys". Without it nothing is another.
- For a component of your own: `looksHeld()`, `markedStop()`, and `taken` of a `Touch`. `stage.isQuiet()`.

### Can be another in apps

- **The ring of a `ColorPicker` is about 6 % narrower in the same box**, as its handle has room inside now. CSS that made room around it can go. A small one, below 280 units, has less between its parts, and no words in its middle where none could be read.
- **While a finger drags in a `ColorPicker`, `Channels`, `AlphaSlider` or `TimePicker`, or turns a `Cell` that a hand holds, that part goes by the hand**, whatever the app says of it. When the hand lets go it is what the app says. An app that refuses or limits a value there is seen to do so only then, and not
  under the finger.
- `.arx-time-colon` stands between the two wheels in the page now, and not after them.

### Mended

- **The handle on the ring of hues was cut off** where the ring touches the edge of its stage or of something that hides what is beyond it.
- **The colon of a `TimePicker`** was placed from the left edge of the component, and not between the wheels.
- **An app that answers late took a channel, a hue, a wheel or an amount from under a finger.** An amount that is turned while a pad is held never got further than one step.
- **A2UI: `${and(values: 1)}` in a template threw out of `receive()`**, and so did `or`. The agent hears "values of and has to be a list." now.
- **A2UI: what a person did with a pad that they had added went to where another one is bound**, if one that the agent wrote was left out. And what a person changed in a list went to the wrong one once one before it came.

### For who works on it

- Tests may take 60 seconds in place of 5. One that draws every component took 5.9 on a build machine.
- The test of a transport's tapped tempo doesn't go by how busy the machine is any more.

## An app's own words for each part, 2026-12-29

**All of it is ahead of the catalogue until its thirteenth round**, and no other platform has it yet. Names can still change then. `../docs/round-13-proposal.md` has the rules, the reasons and the cases. README.md, "Words for each part, and places in place of values".

### Can be another in apps

- **A card without a code that lies face down is a card**: `<PlayingCard faceUp={false} />`, and `{ faceUp: false }` in a `CardHand`. It was drawn as an empty place and called "no card". For a place leave `faceUp` out.
- **After a drag with a mouse there is no mark of the dial**, `data-arx-mark`, on what was dragged, nor a ring on its handle, until a key or the dial is used. `stage.held()` and `stage.showsFocus()` say what they did. A test that looks for the mark after such a drag has to change. By a finger and by a click it is there as before.
- For a component of your own that is `Parted`: it has `textOf()`, `heard()` and `saysOf()` now, and `followed()` does something. What draws a frame around a part by `held()` should ask `showsHeld()`.
- In TypeScript `ref` of an `Envelope` and an `XyField` give stages and targets with the new fields. What takes an `EnvelopeHandle` or an `XyFieldHandle` still takes them.

### Mended

- **The frame of the dial was cut off at the edge of the stage** around whatever is as wide as that, such as `<XyField width="fill" />` without a `Page` around it. Where there is no room beside it, it is drawn inside now. In a `Page` there is room, and nothing changed. That is so for every component; looked at were `XyField`, `Pad`,
  `RangeSlider`, `Slider`, `Envelope` and `MixerStrip`. Two things are as they were: a tiny screen, and a round one, where only the square around it counts and its curve can still cut a frame.

### New

- **`timeSays` and `levelSays`** of a stage, **`says`** of a target of `XyField`, **`lowSays` and `highSays`** of `RangeSlider`, **`levelSays` and `panSays`** of `MixerStrip`, **`tempoSays`** of `Transport`. A value without words shows nothing, and is `says: ""` in `list()` and in the document. `onlySays` of `Dial` and `Fader` is the same rule for
  those.
- **`place`, `steps` and `defaultPlace`** of a stage of an `Envelope`, in place of a time in ms.
- **`panMin`, `panMax`, `panStep`, `panMiddle` and `levelSteps`** of `MixerStrip`.
- For a component of your own: the type `Says`, and `ownWords()`.
- In the demo: "Remote".

### Not changed

- **`length` of a `Fader` stays in pixels.** So are all sizes that an app says, and the catalogue says that of each. README.md, "Ranges: scales, marks and words", has how to follow the scale.

### For who works on it

- `test/stage-cases.test.tsx` reads the cases of the proposal as well. Once the catalogue has a case of the same name that one counts. `own` in `test/catalogue.test.tsx` lists the options that are ahead; they leave it with the round.

## The prefix is `arx`: the catalogue's twelfth round, 2026-12-29

By its `CHANGES.md`, and decision 173 of `../docs/catalogue-round-2.md`. `../docs/name.md` has all of it. The old names are gone.

### Has to be changed in apps

- **In an app's own CSS and in tests**: classes `.kit-…` are `.arx-…`, properties `--kit-…` are `--arx-…`, and attributes `data-kit-…` are `data-arx-…`.
- **`keyboard="kit"`** of a `Stage` is `keyboard="arx"`.

The components' names, `@xlinx/arxenal` and its paths are as they were.

## An agent can't make a page stand still, 2026-12-29

### Mended

- **A pattern of an agent could stop the page for minutes.** Groups with nothing in them, counted in counts, never ended; what looks ahead had 5000 steps of its own each time; and 5000 steps at each of 4096 letters are 20 million, which took seconds. All that a pattern does is counted now, and there is an end: 5000 steps as written out, with those that look ahead, 1 million for one pattern and one text, and 2 million for all patterns together after a message or after what a person does. As much again is for patterns that go by what a person typed. What is beyond is "The pattern can't be read." No pattern of the cases comes near that.
- A text of many digits that is no number took seconds, too.
- **What is in a place that becomes secret was shown once** by components before the secret field.
- **A thing of a list without an id could get the number of one that is gone**, after more than 1000 lists on a surface.
- **A fault was told twice** if what was wrong went by what a person typed in between. It isn't now, and the agent can't tell by it whether that was right.
- **An agent heard at once whether what was typed is a number, or a date**, by a fault of a component that is only there if it is.
- A fader of an `XyzSurface` without an id and a label forgot what a person did with it.

### Not in the catalogue yet

The contract says 5000 steps and nothing of how much is done with them. It needs words for that, and cases for all of the above.

## Surfaces of an agent, 2026-12-29

By `../catalogue/a2ui/README.md`, and decisions 154 to 172 of `../docs/catalogue-round-2.md`.

### New

- **`@xlinx/arxenal/a2ui`**: `A2uiRenderer`, `A2uiSurface` and `A2uiSurfaces` render what an agent says in A2UI 1.0, with the kit's 155 components or those of A2UI's basic catalog. README.md, "What an agent makes: A2UI". No dependency came with it, and a page that doesn't use it ships nothing of it.
- `asked` of `StageCore`: what opens on a stage comes because a person did something there. An app that opens something of its own accord, such as for a message from elsewhere, can say `stage.asked = false` before: then it takes the page's focus from nobody outside of the stage, and the first press only shows where the dial is. The stage says yes again by itself with the next thing that a person does. Without that all is as it was.
- In the demo: "Messages of A2UI".

### For who works on it

- `pnpm generate` writes `src/generated/a2ui.ts`, from `components.json` and `a2ui/renderer.json`.
- `offersOf()` and `topOf()` of the tests are in `test/entries.tsx`.

## The catalogue's eleventh round, 2026-12-29

By its `CHANGES.md`, and decisions 140 to 153 of `../docs/catalogue-round-2.md`. 155 components. `scripts/where.ts` points at `../catalogue/next` until that takes the place of `../catalogue`.

### Has to be changed in apps

- **A new kind, `"reading"`**, in the registry's document and in `list()`. In TypeScript a `switch` over `kind` has one case more, and **`value` in the state of a document can be a text**, as a reading's is.
- **`on` of a toggle can be `null` in `list()`**, and is left out of the document then. Only a `Toggle` that the app gives `null` says that.
- **`Stepper` tells `onChange` a `value` that can be `null`**, as its unit can be changed while nobody knows the value. TypeScript asks what then.
- **`value` of a chart's `points` can be `null`**, also in what `ref.points()` gives.
- **What is in something disabled is disabled**: a `Card`, a `Page`, a component of your own with others in it. Only the card itself was until now.
- **A first `value` that isn't a number (`NaN`) is one that nobody knows**, and no longer the lowest one, for `Slider`, `Fader`, `Dial`, `Number`, `Stepper` and the `level` of a `MixerStrip`.
- **What is covered follows no control in the hand**, by a dialog or by the list of a `Select`. It has to take hold again after that.
- What a finger drags on a `Fader` is settled when it comes down. While nobody knew the value, or no control was there, it is the value until it lifts.
- A `Sparkline` with one value draws a dot, or a bar. It drew nothing.
- What is said of a chart says how many values weren't known, and if the last one is a hole that the last isn't known.
- **For a component of your own**: `gone` of `Control` is `removed`, as a `Marquee` has a method of that name. `Pickup.lies()` takes the way and the value as well, and `moved()` is false where the control only came to the value. `forgetValue()` of `Ranged` is `setUnknown()`, for one whose `canBeUnknown()` says so. What `switched()` calls is told which way, and its `on` can be null.

### New

- **`Reading`** and **`Marquee`**, and holes, `leastStep`, `series` with `setSeries()`, and `ownScales` in charts. README.md, "Lines, holes and readings".
- In the demo, under "Together": "Readings" and "What nobody knows". Its list of components comes from `src/generated/groups.ts`, so only `scripts/where.ts` says which catalogue all of this is held to.
- **`null` for the `value` of `Slider`, `Number` and `Stepper` and for `on` of `Toggle`**, with `known()`, `setUnknown()` and `reads()`.
- **`mustReach`** on all ranges, `Stepper` and `MixerStrip`, with `setMustReach()`.
- For a component of your own: `covered()`, `canFollow()`, and `onlyShown()` for options that others don't get.

### Mended

- `length 2` for a note near the end of a `PianoRoll` with `tools`, as others say it, moved its beginning. By the dial, a finger and with a sign it didn't.
- What was disabled inside of something disabled faded twice, such as the parts of a `MixerStrip`.

### Where this differs from the original

- While nobody knows a `Toggle` it is no `role="switch"`: a browser takes one without a state for off.
- A marquee looks at its clock 60 times in a second and not 30, as a screen of a computer shows both. Where the words are is the same.
- A `Reading`'s line goes below by how wide the words are drawn. A server can't know that, so it draws the line beside them, and the page moves it at once.
- The dots of a sparkline and a chart that stand alone are at least 3 pixels wide, or 4 with several lines, on a small screen.

### For the catalogue and the original

- **A reading can show one number and tell another**: 21.3 with a `step` of 0.5 is written "21.3", as `number_text()` goes by the digits of a step, and told to others as 21.5, as `describe()` goes by the step itself. No case has it. This does the same.
- **Whoever is disabled by itself without a reason, in something that is disabled with one**: 148 reads as if it then had that reason, and the original says none. No case has it. This does as the original.
- `CHANGES.md` there says of the end of a roll that it was wrong on all platforms. Here only one way in was, see above, and the case `longer_at_the_end_of_a_roll` passed before that was mended: it has no roll with `tools`.

## The kit is called Arxenal, 2026-12-29

`@kit/web` is `@arxenal/web`, with the same paths behind it. Classes, properties and attributes stay `kit-`, `--kit-` and `data-kit-`. All of it is in `../docs/name.md`.

## The catalogue's tenth round, 2026-12-29

By its `CHANGES.md`, and decisions 130 to 139 of `../docs/catalogue-round-2.md`. No new components.

### Has to be changed in apps

- **`value` and `at` of a range can be `null`** in the registry's document and in `list()`: nobody knows it. In TypeScript whoever reads them has to say what then.
- **What is disabled or hidden isn't changed by a control in the hand** (`pickup`, `controlAt()`), and that has to be moved again afterwards. It was changed until now. An `Envelope` as well.
- **A wheel with 102 to 256 items is a `choice`** to others, and no `list`: also the years of a `DatePicker`.
- **`back` answers as other actions do**: `choose` without an `option` is `"bad_arguments"`. So is a `set` with `at` on whatever has no steps, which was `"unsupported"` on an action.
- **Cards that lie face down, or did, all get new ids once they are in another order**, if the app gives them none. What was picked among them isn't any more. If you give ids, give new ones after a shuffle.
- **A note of a `PianoRoll` that is shorter than `snap` stays so**, and one that begins between two steps too. Making one longer never moves where it begins.
- The button of a roll that selects several is called "select several" and no longer "selected". A test that looks for it by its name has to change.
- In a section, an empty name in `has` leaves the whole one, and a section without a `label` is called by its id. Both were empty.

### New

- **`takesHold`** on `Fader`, `Dial` and `MixerStrip`: `"pickup"`, `"jump"` or `"scaled"`, with `takesHold()` and `setTakesHold()`. README.md, "Ranges".
- **`value={null}`** on `Fader` and `Dial`, and `level={null}` on `MixerStrip`, for what nobody knows, with `known()` and `setUnknown()`.
- **`loadSkins(file)`** looks at a file of `kit-skin` when it is loaded, and says which skin lacks what.
- `rowGap` on `StepSequencer`. On a tiny screen `gap` counts now, too.
- What a tool of a roll does stands across from its label while the dial is on it.
- For a component of your own: `Pickup` has `target()`, `has()`, `lies()` and `letGo()`, and `moved()` and `way()` take `null` and the way in which it takes hold. `moved()` is true only if there is something to do. `canBeUsed()` and `lost()` of `Control`.

## After the ninth round, 2026-12-29

- `groups` on `Stage` and `SkinStage`, and in `document()`: the sections of a page, as xlinx's `groups` and `group`, with the bare name of each control. Nothing changes without it. Asked for by
  a synthesizer's panel that was made with the kit. The catalogue has it since its tenth round.

## The catalogue's ninth round, 2026-12-29

By `../catalogue/CHANGES.md`, and decisions 117 to 129 of `../docs/catalogue-round-2.md`. 153 components.

### Has to be changed in apps

- **`list()` of the registry says `kind: "choice"`** for what is one, as the document did already, with `selected` and maybe `default`. It was a `"list"` with `sets`. A component of your own still says `this.list(..., { sets: true })`.
- **`choose` is only for a choice.** On a list it is `"unsupported"`: send `select`. A `Breadcrumb` is a list now, as it sets nothing.
- **`SlideToConfirm` asks a click as well, and the question is a second place for the dial.** `asks()` says whether it is there. A test that clicks one has to press "Confirm: ..." too. The click that brings it no longer says that it was too short.
- **With a dial that only turns, a tap beside all controls asks** where that is on `HoldToConfirm`. It did nothing.
- **A turn from between two steps goes to the next one on that side**: from 9.75 by tenths to 9.8, and not to 9.9. A spring rests at exactly `resetTo` or 0, and not on the nearest step.
- **`onHold` of a pad tells the end also when the pad is taken away**, as `onNote` did. Both do so once React has taken it away, so their `ref` is of no use there.
- **A keypad for a secret needs the key in a `select`.** Without one it is `"unknown_option"`.
- **What springs back, and the position of `NowPlaying`, say `passing`** to others.
- `Cell`: `momentary` and `onPress` are the catalogue's now, and the type `MomentaryProps` is gone. One that is held says `held`, also as an action, and has no `together`.
- `webWords` is empty: `confirm_it` is one of the catalogue's `words`. Words of your own for it stay where they are.
- **A `Skin` needs more**: `cards`, `fader_cap` for each ground in place of `anywhere.fader_cap`, and `ring` in `cell`. Make it again with `kit-skin`. In CSS `--kit-<tone>-cap-...` is `--kit-b-<tone>-cap-...`, and so on for each ground.
- A click beside all notes after the pointer went elsewhere adds no note to a `PianoRoll`.

### New

- **`NoteLanes`, `MpeKeys`, `XyField`, `XyzSurface`, `PlayingCard`, `CardHand` and `CardPile`.** README.md, "Several fingers" and "Playing cards".
- **`PianoRoll` edits**: `tools`, `velocities`, `selected`, `onEdit`, `zoom` and `view` with `onView`, `loopFrom` and `loopTo`, and `split()`, `removeNotes()`, `select()`, `setView()`, `setLoop()` and `setSnap()`. A note can be taken by its beginning.
- `resetTo` and `reset()` on `Toggle`, `Checkbox`, `Chip`, `Segmented`, `Radio` and `Wheel`. `passing` on what is on or off and on ranges.
- `setValueAndControl()` on ranges, and `onControl` on a `Fader`.
- `useHold()`, `amountMarks`, `amountResetTo` and `amountEnding` on `Cell` and `CellGrid`, `resetAmount()`, `width` and `height` on `Cell`. `width` on `Chip`. `gap` on `StepSequencer`.
- `stage.click(control, stop)`, for who has only a click.
- `@kit/web/decks`, and `Board` and `mpe` in `@kit/web/music`. `Pressures`: what a browser's `pressure` is worth.
- For a component of your own: `tellEnd()`, `clicked()`, `goBack()` and `reserves()`.

### Better

- In `ink` the notes of a roll are white, and not grey. The ring of a pad that is held can be seen on its light.
- The edge of a fader's cap is the catalogue's for each ground, and not worked out here.

## The catalogue's eighth round, a review, and the first app made with it, 2026-12-29

By `../catalogue/CHANGES.md`, decisions 101 to 116 of `../docs/catalogue-round-2.md`, all 31 findings of `../docs/review/web-review-3.md`, and what a synthesizer's panel that was made with the kit asked for.

### Has to be changed in apps

- **Callbacks are told one thing more, and last: who did it**, `"hand"` or `"program"`. `onChange={setLevel}` stays as it is. Look where a function has an optional argument there, such as
  `onChange={update}` with `update(value, again = false)`. A callback that is told nothing still isn't told anything.
- **What others get, in the registry's document:**
  - A choice has `kind: "choice"` with `options` and `selected`, and no longer `"list"` with `items`. It is set with `choose`; `select` still works. A list of your own component needs `sets: true` for it.
  - What is one component says `together`. In `list()` that was `group`.
  - A range has its `marks`. A label is never empty. An id of more than 64 letters is another one than before.
  - A keypad for a secret (`Keypad` without `secret={false}`, `PinPad`) says nowhere any more on which key the dial is.
- **A value on a scale stays as it is said, also between two steps**, by whoever, in an `Envelope` too: 400 ms and not 398. `reset()` goes to `resetTo` as it is written. The step of a mark has the mark's value.
- **`HoldToConfirm` asks whoever has only a click once more**, with a second button. A test that clicks it has to press that too. How long it was held goes by the times of the events.
- **`StereoMeter` has its lamps for clipping only with `clip`.**
- **A dialog no longer says `aria-modal`**, unless the Stage has `wholePage`. Give it that if the Stage is all there is. Tab goes around in what is open.
- **All sizes go by the text size that a person set in the browser.** With 16 pixels, as it is at first, nothing changes.
- **`aria-label` is what others and a screen reader call it, and `label` is what is drawn**, if it has both. Some components drew the `aria-label`.
- **Your own elements in a page keep their keys.** Arrows and Enter on a player, a `<select>` or something with a `tabIndex` were the dial's.
- **What is gone calls nothing any more**, but for `onClosed` and the end of a note.
- **A number that isn't one changes nothing.** What only shows something says that it isn't known.
- **No list and no wheel goes on by itself after a finger.**
- A secret that is too long for its field is refused and not cut off. Showing one ends when it is set from outside. `now` of one is never drawn.
- A digit that is held down on a keypad is entered once.
- For a component of your own: `StageCore.focus()` answers whether the dial is there. Tell the app with `this.tell()`.

### Mended

- A hold confirmed, and a drag went on, under a dialog, hidden or switched off. A slide that was interrupted needed only the rest of its way.
- After a callback that closed, removed or disabled something, the kit went on with it.
- What was open for a control that was switched off still picked and typed.
- Two entries of a tree with long, like names had the same id. So had two notes of a roll that the app gave the same one, and then it drew forever.
- The page's focus fell to nothing when a toast was used, a row took itself away or a button was disabled.
- **An input method** (Japanese, Chinese, the keyboard of a phone): its keys were the dial's, and in a field of parts a letter went in more than once.
- In Safari a mouse held `HoldToConfirm` once and never again.
- **Where the focus is could not be seen** on a `LogView`, a `List`, a `Drawer` with one list and a few others, and in `ink` and `hairline` a handle of a `Waveform` or a note of a `PianoRoll` that had it shrank to nothing.
- In a shadow root and in the page of an iframe the dial, the keys and the focus did nothing.
- A `LogView` read out all of it when somebody scrolled. A `Hint` that went took what described its control along.
- A fader that got another value and another `pickup` at once told the app the old one.
- A pad that `nudge()` had changed was switched when it was let go of. "Bb3" was cut off beside a pattern.
- The number of an endless dial lay over its notch. The cap of a fader can be seen on a white card.

### New

- **`SkinStage`, `@kit/web/skins/<id>`, `base.css` and `skins/<id>.css`**: a page with one button and one skin has 90 kB of the kit (30 zipped) in place of 637 (170). With `Stage`, which knows all six, 207 (45).
  Components that aren't used are left out. `pnpm weigh`.
- `wholePage` on the Stage.
- `CellGrid`: `gap`, `cellId`, `showsNames`, `most` and `unit`, and the wheel of a mouse for the pad that it holds. `Cell`: `momentary` and `onPress`.
- `size` on `StepSequencer` and `Chip`. `Radio`: `look="buttons"` with `size`, `gap`, `across` and `places`. `Fader`: `showsWords`, and a finger goes by `pickup` too.
- `Envelope`: `ranges`, `pickup` with `controlAt()`, and `picture`.
- `computerKeys()` for an app without `Keys` on its page.
- For a component of your own: `Choosing`, `Listed`, `Pickup`, `tellFirst()`, `By`.
- `webWords`: what only the web says, beside `words`.

## The catalogue's sixth and seventh rounds, 2026-12-29

By `../catalogue/CHANGES.md`, and decisions 69 to 100 of `../docs/catalogue-round-2.md`.

### Has to be changed in apps

- **A `Skin` needs more**: `level_fill`, `horizon`, `near_area`, `presence_icon`, `shares`, `knob`, `cell`, `keys` and `learning` for each ground, and `fader_cap`. Make it again with `kit-skin`.
- **Some numbers are written otherwise**: from the middle away from 0, a space before every unit but one that begins with %, °, ′ or ″ (`38 µT`), and as many digits as a step needs, up to six.
- **`LevelMeter`: `peak` is `null` if nobody says it**, and not 0. Then no mark is drawn.
- **A `DatePicker` offers an action besides its three lists**, and only that says `changed` and `now`.
- **A `Toast` that gets another action keeps its id.**
- The heat index gives a value from 10 °C on, and in dry air.
- To others: a `set` without a value is `"bad_arguments"`. The state of a range can have `says`, `default`, `marks`, and with a scale `steps` and `at` in place of `step`.
- `Transport` can offer ranges as well, and what belongs together has a `group`.
- A `Slider`, `Dial` or `Number` keeps the value that an app or somebody else gives, also between two steps. It went to the nearest one.

### New

- 16 components: `Fader`, `Cell`, `CellGrid`; `Envelope`, `Waveform`, `Scope`, `Spectrum`; `Keys`, `StepSequencer`, `PianoRoll`, `ClipGrid`, `ScaleChooser`; `MixerStrip`, `StereoMeter`; `NoteField`,
  `MidiMonitor`.
- `scale`, `steps`, `marks`, `says` and `resetTo` on `Slider`, `Fader`, `Dial` and `Number`, with `at()`, `setAt()`, `reset()`, `setMarks()` and `setSays()`. `fill` and `fillFrom` on the first three.
- `Dial`: `endless`, `showsLabel`, `sprung` and `pickup`. The last two on `Fader` as well.
- `Transport`: stop, record, loop, metronome, tempo with tapping, position and the ends of the loop, each only if you give it.
- `learning` on every control, and `assign()`.
- **`aria-label` on everything**, for what shows no label.
- **What it takes to make a component of your own**: `Control`, `define`, `Ranged`, `Parted` and what a view needs.
- `StageCore.answer()`: what `operate()` says, and which step and mark it led to.
- `@kit/web/scales` and `@kit/web/music`.

### Better

- While a pad is held by a key, the arrows change its amount in the direction in which they point.
- In the demo nothing loses its words on a round screen any more, and every control has a name.

## After trying it in the engines of Safari and Firefox, 2026-12-29

### Better

- **A stage goes from left to right on every page.** On one with `dir="rtl"` a slider's filled part was on the other side than its thumb, 192.168.1.20 read 20.1.168.192, and charts
  left the screen, in all three engines. Words go by their own script. Nothing is mirrored: that would be for the catalogue to say.
- Tab doesn't stop at what only scrolls: a page with controls in it, tabs, a breadcrumb, a dialog's card and a drawer in Firefox, and the pages of a carousel in Firefox and Chrome.
- A dot and an icon in a circle that nobody named aren't pictures without a name to a screen reader any more.
- `ref.name()` gives a `ProgressRing` and a `StepProgress` a name.
- `-webkit-user-select`, for versions of Safari that don't know it without that.

## The catalogue's fifth round, 2026-12-28

By `../catalogue/CHANGES.md`, and decisions 57 to 68 of `../docs/catalogue-round-2.md`.

### Has to be changed in apps

- **`SlideToConfirm` confirms when its handle reaches the end.** It used to wait until it was let go of there, or for a press.
- **An `Alert` keeps its id when its title changes.** It used to get one of the new title. Give it another `key` if it is another one. What a component is called when it
  comes is what its id is made of, also if nobody asked before its words changed.
- **The type `Clock` is `StageClock` now**, as `Clock` is a component.
- A `Skin` needs `wheel.fading`. Make it again with `kit-skin`.
- To others: `select` where there is nothing to choose from is `"no_effect"`; `confirm` on `back` without a key is `"bad_arguments"`; a `ReadFirst` that is made anew gives its
  context another key.
- When the app gives a `TagField` fewer tags the dial goes to the place for another one, and the last tag of a required field gives another key as every tag does.
- For who doesn't see it: a signal is "Signal: 2 of 4 bars", which was "Signal 2 / 4", and so in a `NetworkRow`.

### New

- 30 components: `Level`, `Attitude`, `Compass`, `Axes`; `Thermometer`, `Hygrometer`, `Barometer`, `Altimeter`, `AirQuality`, `LightLevel`, `Wind`; `Battery`, `PowerMeter`,
  `Position`; `Distance`, `Presence`, `Tank`, `Scale`; `Pulse`; `Clock`, `Weekdays`, `DatePicker`; `Donut`, `UsageBar`, `StatusDot`; `Pad`, `ReorderList`, `Pager`, `BottomBar`,
  `Drawer`.
- `@kit/web/sensors`, the arithmetic for them.
- `Signal`: `label`, `known`, `showsDbm`, `noneAt`, `bestAt` and `reads()`. `Wheel`: `ids`, and as a second thing that `setItems()` takes.
- `signalShare()` in `@kit/web/net` takes the ends of another scale.
- A wheel gets paler in ten steps to its edge, and not in two.

## The catalogue's fourth round, 2026-12-28

By `../catalogue/CHANGES.md`, and decisions 40 to 56 of `../docs/catalogue-round-2.md`.

### Has to be changed in apps

- **A `Skin` needs more**: how a wheel, an area under a line, the focus's glow, a thumb's shade and a tab's shine look. `kit-skin` makes all of it.
- **In a text the dial is on the letter where the caret is.** It used to stay where it was while somebody typed.
- To others: turning or choosing in a `Wheel` or `Radial` with nothing in it is `"no_effect"`. `back` doesn't take the new operation `confirm`.
- For who doesn't see it: an alert without a title is called "Close", and keeps the id `close` when it gets one. A `Rating` without a label is "Rating".
- An `Operation` can be `confirm` as well, so a `switch` over all of them needs a case for it.

### New

- 25 components: `HoldToConfirm`, `SlideToConfirm`, `ReadFirst`; `DateField`, `DateRange`, `DurationField`, `Countdown`, `Stopwatch`; `LineChart`, `BarChart`,
  `LevelMeter`, `RangeBar`; `QrCode`, `LogView`, `KeyValues`, `CodeBlock`, `BadgeRow`, `StepProgress`; `Tree`, `TransferList`, `TagField`, `ComboBox`, `Stepper`,
  `PinPad`; `GradientField`.
- `Sparkline`: `label` and `marked`. `Stat`: `trend`. `Empty`: a button, with `action` and `onAction`.
- `reads()` on what only shows something: what a screen reader says for it.
- `Stage`: `clock`, for tests. `StageCore`: `pressDown()` and `pressUp()`, for a dial that says when it is let go of. `press()` is as it was.
- The operation `confirm`, and `confirm` and `readFirst` on what it is for.
- `@kit/web/dates` and `@kit/web/qr`.

## The catalogue's third round, 2026-12-28

By `../catalogue/CHANGES.md`, and decisions 28 to 39 of `../docs/catalogue-round-2.md`.

### Has to be changed in apps

- **What is pasted is taken whole or not at all.** It used to be typed letter by letter if it wasn't a value, so that 70000 as a port became 7000. Now nothing
  changes, and the field says why. In a text too: what is too long isn't cut off any more.
- **`CodeField`: `value` is what the app says**, also half a code and also when it says the same again. With `value` and no `onChange` its boxes stay as
  they are. Use `defaultValue` to leave them to it.
- When what the dial was on is gone, it stays at the number or at the last one. It used to be nowhere, so a press only showed where the dial is. Now it
  presses what is there. What others send with the key from before is still stale.
- `StageCore`: `words` has all other words now, and what was in it is in `reasons`. The Stage's own option `reasons` is as it was.
- A `Skin` needs `anywhere`, and more in `derived`. `kit-skin` makes both.
- To others: `select` without an option is `"unknown_option"` on a keypad or keyboard while no key has the focus; a nudge all the way around, and one at the end
  of a lamp's colour, is `"no_effect"`; so are `move` where there is nothing to choose from, and moving to the last part of a breadcrumb.
- For who doesn't see it: a secret's eye is called "Hide" while the text shows, a signal "Signal", a button that is loading "Busy" as well, and a skeleton "Loading".
  A rating without a label has no name any more: give it one.
- Custom properties of the stylesheet have other names where they came from colours, such as `--kit-outline-soft`, now `--kit-outline-faint`. They were never meant for
  apps, but for `--kit-font`.

### New

- `changed` and `now`, `setChanged()` and `setNow()` on everything with a value.
- `Stage`: `words` and `language`, and `dial` for its kind. `words`, `wordsFor()` and the types `Words`, `WordId` and `Forms`.
- Fields: `refused()`. `CodeField`: `onChange(text, valid)` and `entered()`.
- `setChoices()` on `Segmented`, `Radio`, `Tabs`, `Breadcrumb` and `Select`, `setItems()` on `Wheel` and `Radial`, `setCount()` on `Wheel`, `setColors()` on
  `Swatches`.
- `MaskField` says the length of its prefix.

### Better

- The page's own focus stays with the dial when the button that had it goes.
- A wheel whose value is gone gives the context another key.
- `defaultChosen` and `choose()` count once there are choices, for all of them and for the colours of swatches.
- The list of a select closes when there is nothing left to choose.
- A space goes on to the next part of a field while somebody types.
- The keyboards for mail and addresses have no key twice.
- An IPv6 network with one address says "1 address". Icons that are filled are drawn a little wider, as in the original.
- No id is made from a word that can be translated.

### No longer here, as the catalogue has it

All mixing of colours, and the English words. In the tests: the samples and the meanings of each operation, and the exception for
`a_page_without_being_told`. In the generator: which values and records methods give, and the tiny sizes read off a screen. In the stylesheet: the sizes of
switches, tracks, fields, keys, swatches, keypads and calendars.

## The catalogue's second round, 2026-12-28

By `../catalogue/CHANGES.md`. `CATALOGUE-AHEAD.md` is gone, as the catalogue says all of it now.

### Has to be changed in apps

- `Breadcrumb`: `onChoose` is `onChange`.
- `ColorPicker`: `onChange(rgb, hue, saturation, light, alpha)`, where it had one object after the colour (`PickedColor` is gone).
- `Stage`: `besidePresses` is `dialTurnsOnly`.
- A `Chooser`'s list is `<id>-list`, also without an id in `list`. An alert whose title gives no id is `close`. A card without a title is `card`.
- `back()` is true for a dialog that can't be left.
- The dial comes to a carousel before what is in its pages.
- An icon of your own is a list of strokes (`{ line }`, `{ arc }`, `{ dot }`) and no longer numbers.
- A `Skin` needs `derived` and `track_empty`. `contrast`, `mix` and `readable` are gone: `@kit/web/colour` has `inkOn` and `over`.
- A date that doesn't exist is the nearest that does. It was no day before.
- To others: a minute between two steps is told as it is; an `option` for a button or `back` is `"bad_arguments"`; the end of a breadcrumb answers
  `"done"`; `select` without an option on a keypad presses the key that has the focus, or the first.
- An operation that makes no sense for something disabled is `"no_effect"`, and for what isn't there `"unknown"`. It used to be checked first.

### New

- 21 components: `Ipv4Field`, `Ipv6Field`, `PrefixField`, `MaskField`, `CidrField`, `PortField`, `MacField`, `HostField`, `Signal`, `NetworkRow`;
  `ColorField`, `AlphaSlider`, `Channels`, `Swatches`, `ColorWell`; `Keyboard`, `TextField`, `SecretField`, `SearchField`, `CodeField`, `HexField`.
- `ColorPicker` with `saturation`, `alpha`, `onRgba` and the layouts `square` and `sliders`.
- `whyDisabled` on all. `List`: `items`, `onFocus`, `setItem()`, `showOnly()`. `Calendar`: days for `marked`. `Carousel`: `chosen`. `Sheet`:
  `centered`. `Alert`: `set()`.
- `Stage`: `keyboard` and `reasons`; `newPage()` and `operate()` on its `ref`.
- `@kit/web/net`, `@kit/web/colour` and `@kit/web/letters`, without React.

### Better

- After what was held is disabled or hidden, the next turn goes on to what is beside it.
- `back()` lets go of a list if there is something else for the dial.
- A page that nobody named has another key as soon as nothing of it is left. Toasts and hints don't count.
- A component's `id()` stays known after it is gone.

### No longer here, as the catalogue has it

The arithmetic for readable colours, the converter for icons, the copies of sizes, and `scripts/ahead.ts`.

## After the second review, 2026-12-28

By decisions 16 to 27 of `../docs/catalogue-round-2.md`. Where they differ from the catalogue: `CATALOGUE-AHEAD.md`.

### Has to be changed in apps

- **`{ op: "flip" }` needs `on`** and is `"bad_arguments"` without it.
- **Play is a toggle to others** (`player-play`, "Play", on while it plays) and refuses `invoke`. Its button still says
  "Pause" to whoever sees it.
- **`ColorPicker`'s `onChange` has a second argument**, `{ hue, saturation, light, alpha }` (`PickedColor`). `hue()` and
  `light()` give what the app gave, also behind the point.
- **A carousel's pages have ids from their labels** (`attic`), not `page-2`. Those without a label are numbered in the order in
  which they came, and keep that number.
- `minute()` of a `TimePicker` is the minute, which may be between two steps; it used to be the row that shows.
- An alert with another title and a toast with another action get another id, if that is made from it.
- A `Segmented`, `Radio`, `Tabs` or `Select` with `defaultChosen` has none chosen once its choice is gone. It used to
  have the one that took its number. Give choices an `id` if their labels change.
- `Alert` is hidden before `onClose` is called, not after.

### New

- A toggle can be `primary` in the document.
- A keypad takes the digits of a real keyboard.
- High contrast: what is on, chosen or full, and where things end, in the system's colours.
- `date=""` for a calendar without a chosen day.

### Better

- A list, wheel and carousel stay with their row or page when others come or go before it. If a list's row is gone, or what
  had the focus in a ring or in choices, the context gets a new key.
- The list of an open select stays on its row when the choices change.
- A dialog's buttons are known by their names: another one between them doesn't take over the id and the focus.
- A time, a hue and a lightness that nobody touched are told back as they were given, and a value between two steps stays when
  it is set to what it is.
- An alert, toast, dialog or hint that was closed is back when it says something else. Other words in a toast get their own time.
- A new toast waits while another has the focus.
- `at` stays within the song, `focused` of a list and `chosen` of a wheel within their rows, `now` of dots and steps and what a
  gauge and a progress tell a screen reader within their range. `seconds` without an end are no position.
- A page and tabs fade where there is more also after something in them got another size.
- Now playing's line glides again after a drag, also when the app says the position.
- With `besidePresses`, a tap beside a list picks what is in its window.
- `operate("back")` is `"no_effect"` if nothing closed.

## After the first review, 2026-12-28

### Has to be changed in apps

- **`value`, `on`, `chosen`, `low`, `high`, `open`, `date`, `hour`, `minute`, `hue`, `light`, `playing` and `at` are what the
  app says now, and no longer starting values.** `<Slider value={5} />` without an `onChange` that draws another value stays
  at 5. For a start write `defaultValue`, `defaultOn`, `defaultChosen` and so on: the table is in README.md. The same goes
  for `playing` in the `transport` of `NowPlaying`.
- A press with nothing in focus only shows where the dial is. It used to turn, which changed the only slider on a page.
- A range is held as soon as Tab or a screen reader comes to it.
- `Registry.operate()` refuses what doesn't fit: numbers that aren't finite, steps that aren't whole, an empty `option`, and
  for a switch anything but true, false, 1 and 0. Its `Result` can be `"stale"` too.
- `back()` is false for a dialog with `canLeave={false}`, whose document has no `back`. `operate("back")` closes what is
  open, also while something in it is held.
- Ids: a button called "Back" is `back-2`, rows with one name are `intro` and `intro-2`, and rows without letters for an id
  are `item-1` and so on. Controls also keep clear of the ids that others make, such as `comfort-low`.
- `Metrics` has `tiny`.

### New

- `Stage`: `page` gives each page its own key, and `boot`. What an app puts in `registry.options` itself stays there.
- `operate(id, operation, key)` refuses what was meant for a page or dialog that is gone.
- The tiny layout, for stages under 128 pixels.

### Better

- A held control lets go when it is disabled or hidden, and a drag ends when something covers it.
- A busy button keeps the focus.
- `item` of lists and wheels and `marked` of calendars are data: other answers are shown and told.
- Callbacks in `buttons` of a dialog and `transport` of now playing are those that the app drew last, not the ones before.
- Two contexts never have the same id, and `focused` never names what is gone.
- A toast with an action stays while it has the focus. A dialog's text and a hint are tied to what they are about.
- The dial stays on "play" when "previous" comes or goes. Range slider, time and colour start with their first part again.
- A hidden dialog doesn't cover the page. A select that is disabled closes its list.
