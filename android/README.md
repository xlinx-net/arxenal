# Arxenal for Android

157 components for Jetpack Compose, drawn by the kit itself and made for screens that may be small, round, and used with a
dial. It is the Android counterpart of `../lvgl`, `../web` and `../swift`, and is held to the same `../catalogue`: the
same components, options, skins and documents. All of it is Kotlin. It doesn't use Material.

It is `net.xlinx:arxenal` on Maven Central from the first release on, 0.19.0: [docs/packages.md](../docs/packages.md) has how to add it. An app in this repository takes it as a project: `implementation(project(":arxenal"))`, from Android 8 (API 26) on. The
arithmetic of addresses, colours, letters, dates, units, charts, QR codes, music, MPE, scales, envelopes, waves and playing cards, and of what sensors measure is in `:arxenal-math`, which is plain Kotlin without Android, and comes with it.

## Use it

```kotlin
import net.arxenal.*

@Composable
fun Lamp() {
    var brightness by rememberSaveable { mutableFloatStateOf(60f) }
    ArxStage(skin = Skins.paper) {
        ArxPage(title = "Lamp") {
            ArxSlider("Brightness", brightness, unit = "%") { brightness = it }
            ArxToggle("Follow the sun")
            ArxButton("Save", icon = Icons.check, primary = true) { save(brightness) }
        }
    }
}
```

Everything of the kit has to be in an `ArxStage`: that is the screen, with its skin, its dial and what is open over it.
It is as large as it is allowed to be, takes the shape of the device's screen unless you say `round`, and has a layout of
its own for tiny screens (the shorter side less than 128 dp).

**Names.** Every composable starts with `Arx`, and so do the options and the state of each component: `ArxSlider`,
`ArxSliderOptions`, `ArxSliderState`, `rememberArxSliderState`. What several components share has no prefix: `Stage`,
`Skin`, `Icon`, `Tone`, `Variant`, `Size`, `Width`, `Choice`. What a component is about comes first and has to be given,
then `modifier`, then what can be left out. `ArxSliderOptions` says what each option does.

## Values and state

There are two of each component that has a value.

| | |
| --- | --- |
| `ArxSlider("Volume", volume) { volume = it }` | The app has the value. What you pass is so. If you don't take over a change, or limit it, the screen shows what you passed, also if that is the same as before. |
| `ArxSlider("Volume", state = rememberArxSliderState(40f))` | The component has the value, starts with 40, and keeps it when the activity is made again. `state.value` reads it, `state.setValue()` changes it. |

- Without `state` the second one remembers its own: `ArxToggle("Follow the sun")`.
- `onChange` is only for what a person did. Setting something from code never calls back.
- With the first, the new value has to be there when Compose composes next. Until then the component shows what the person
  did, so several turns between two frames all count. If your value only comes later, such as from a server, keep what
  the person did in the app meanwhile.
- **While a finger drags something it goes by the finger**, also if your value says something else: a thumb would jump back under the finger otherwise. That is so with both, and for what is set through the state as well. Only the last
  that you said counts once the finger is up, and nothing that you said before you were told of something newer. Other parts don't wait, such as the other end of a range. No time is in that, and a dial isn't ahead: it says one step more, and not where.
- `ArxList(focused = )` only says where it starts, as a list has no callback for that. What nobody but the app can change
  (a progress, a gauge, the words of a badge) shows what came last, whether you passed it or set it on its state.
- What isn't a value of the app's is kept too: where a page is scrolled to, which item a list is on, which page a carousel
  shows, which accordion is open, that an alert was closed, the lines of a log, how much of a countdown has gone. A code in an `ArxKeypad` isn't, unless `secret = false`, and
  what is in an `ArxSecretField` never is.
- What is chosen and what the dial is on is known by its id, not by its number. If items come in above it, a list, a wheel
  or a row of buttons stays on the one that it was on. Give items an `id` if their labels can change. If what the dial was on
  is gone it stays at the number, and the key of the page changes (see below). If what was chosen is gone, none is.
- `chosen` can be said before there is anything to choose from. It counts once there is. **A number that no option has chooses none**, and in a wheel, a carousel and a chart it is the nearest end, or the last.
- An alert that a person closed stays closed until it says something else. So does an `ArxToast` that is still composed.
- An option that is a function, such as the `item` of a list, is data. If it reads what Compose watches (a
  `SnapshotStateList`), changes are noticed. If not, call `state.setCount()`.

- An `ArxReorderList(items)` shows the order that the app gives. `ArxReorderList(items, rememberArxReorderListState())` has one of its own, as
  `state.order`, and what the app adds comes after what it has it after.

### An app that says no

An app says no to a change by saying what is so, and hears of none of what it said.

```kotlin
ArxSegmented(modes, mode, label = "Mode") { if (engine.set(it)) mode = it }              // The app has the value: saying nothing is a no
ArxSegmented(modes, label = "Mode", state = choice) { if (!engine.set(it)) choice.choose(engine.mode) }   // The state has it: say the old one, or another
```

- **Inside of the callback or later is the same.** What is drawn after that, and what others are offered, is what the app said. Whoever asked through the registry gets `Outcome.Done`, as the app was told, and sees in the value what came of it.
- **While a finger is down its value shows**, also after a no. Once it is up what the app said last counts, unless it was told of something newer since. So say no to each callback that you don't want. A dial, a press, a key and others have no such time.
- **`onDone` isn't called for a value that the app put there**, neither when somebody goes elsewhere nor when all of it was given at once. Return does call it, as whoever presses that means what is there. An app that has the value answers with its next composition, so `onDone` comes after that, and before what somebody went on to is pressed.
- Of two callbacks for one act, `onChange` and `onTime` of an `ArxTimePicker`, both have what the hand chose. So whoever says no to the first has to say it to the second as well.
- What comes back is the one that it was: a colour of an `ArxGradientField` has its old id, and a note of an `ArxPianoRoll` is selected if it was.
- **What a callback tells of is the app's**, also where that isn't the main value: with `onOpen` the `open` of an `ArxTree` is what is so, and with `onSelect` and `onView` the `selected` and the `zoom`, `view`, `zoomNotes` and `viewNotes` of an `ArxPianoRoll`. Without the callback they are where it starts, and a person's from then on. With a state they are the state's, and its methods say no.
- An `ArxDrawer` is closed once somebody went somewhere, so there is nothing to say no with. How far the knob of an endless `ArxDial` was turned is nothing that an app sets.

Some things are opened from code too: `stage.show(ArxToastState(ArxToastOptions("Saved")))`.

## The dial

- **Turning** moves the focus. **A press** uses what has it. If nothing has it, a press only shows where the dial is.
- Pressing something with a value **holds** it: then turning changes it, until the next press, a tap beside it, or back.
  If it is the only control on the screen, turning changes it at once.
- What is held lets go when it is disabled or hidden, or when something covers it, under a finger as under the dial, and so does a drag, a slide and a hold. What
  it had opened closes. A button that is busy keeps the focus, and a press on it does
  nothing.
- **A dial that tells when it goes down and when it comes up** should say so: `stage.pressDown()` and `stage.pressUp()` in place
  of `stage.press()`, with the time that whoever saw it says: `stage.pressDown(event.eventTime)`. How long something is held is the time between the two, and
  not how late the app heard of them. An `ArxHoldToConfirm`, an `ArxCell` and an `ArxKeys` go by that. Everything else is pressed when it goes down, and once.
- With a dial that can't be pressed, a tap beside all controls presses. That is `ArxStage(dialTurnsOnly = true)`, and what
  a watch with a crown or a bezel has if you leave it out, whatever shape it is.

| Input | What it does |
| --- | --- |
| Rotary input (a crown or bezel) | Turns. Compose brings it as rotary scroll events. |
| D-pad, arrow keys | Right and down turn on, left and up turn back. While a number is held, up is more. |
| Center, Space | Press, and hold for as long as the key is down. While somebody writes a word, Space is a letter. |
| Return | The same, but in a field that is held or that somebody writes into: there it says that they are done, see [When somebody is done](#when-somebody-is-done). Your own dial or keyboard says that with `stage.enter()`, and presses if that is false. |
| Back, Escape, the back gesture | Lets go, or closes what is open. Otherwise it is left to the system. |
| Tab, Shift + Tab | Goes from control to control, and holds a number at once, so that the arrows change it. An item of an `ArxReorderList` is only taken by Return. After the last one it leaves the stage. |
| Letters, digits, Backspace, Paste, Ctrl + V | Go to the field, keypad or keyboard that the dial is on: see [Fields](#fields). In a field that is held, Space is a letter. |
| Anything while something of the app's own on the stage has the focus of the system | Is for that, and not for the dial. |
| Any other dial | Call `stage.turn(steps)`, `stage.press()` and `stage.back()` on `ArxStage(stage = rememberStage())`. |

The keys and the crown go to the stage that has the focus of the system. It asks for that by itself unless
`takesFocus = false`.

Nothing that is dragged goes further for having been fast: a list and a wheel stay at the row that is nearest to where they were let go of. Only the page scrolls on.

**A control in the hand that can't be moved for the value**, such as a knob with ends that sends MIDI, says each time where it stands: `state.controlAt(at)` of an `ArxFader`, a
`ArxDial` or an `ArxMixerStrip`. From when on the value follows it `takesHold` says, and none of that goes by time:

| | |
| --- | --- |
| `TakesHold.Pickup` | Once it reaches the value or goes past it. Until then the component shows where the control is and which way it has to go. This is so if you say nothing |
| `TakesHold.Jump` | As soon as a hand has moved it 0.02 of its way. The value goes to where it is |
| `TakesHold.Scaled` | As soon as that, too. The value doesn't jump, but goes by a share of the way that is left |

Where it only comes to the step that the value counts to it has the value, and sets nothing. It has to be moved again after somebody else set another value, and after the component was disabled, hidden or covered, by itself or
with the card that it is in: where no finger gets, no control does. A finger that drags the value or the hollow cap goes on with what it took until it lifts. If a value comes from somewhere else and the control is known to be there with it, say both at once:
`state.setValueAndControl(value, control)`.

**A device without a dial**, such as a phone that nothing is connected to, should say so: `ArxStage(dial = DialKind.None)`. Then no mark shows after a finger, nor anything that a component draws because it is held. The focus is there all the same, for keys and for
TalkBack: the first key shows it and goes on from the last touch, and the next touch takes the mark away. Nothing waits for a dial either: a first tap opens, `stage.back()` closes in one go. `dial` has names for the other kinds, too, and goes before `dialTurnsOnly`.
Left out, a mark shows after a touch, as somebody may turn something next. `stage.marksFocus` says whether anybody sees it. A drag with a mouse leaves none on any stage, and a click does.

**One control in a page that you draw yourself** gets a stage of its own: `ArxStage(partOfPage = true, dial = DialKind.None) { ArxSlider(...) }` in a box that is 90 dp high. Without `partOfPage` a stage lower than 128 dp is a tiny screen, with a tiny screen's letters. With it the
sizes are those of the window that the page is in.

## Values on a scale

An `ArxSlider`, an `ArxFader`, an `ArxDial` and an `ArxNumber` have `ArxRangeOptions` in common.

```kotlin
ArxSlider("Cutoff", hertz, min = 20f, max = 20_000f, unit = "Hz", scale = RangeScale.Log, marks = listOf(Mark(1000f, "1k")), defaultValue = 1000f) { hertz = it }
```

- `scale` is `Even`, `Log` or `RangeScale.of(points)`. The way then has whole `steps`, 200 if nothing else is said, and `step` says nothing. A value that you set is taken as it is,
  also between two steps: a turn goes on from there.
- `marks` are values that matter. The dial stops on one, and one more step goes on. The step that a mark is on has the very value of the mark.
- `says` writes something in place of the number: "Saw", "20L". Others hear that, too. See [Your own words](#your-own-words).
- `state.reset()` goes back to `defaultValue`, as if a person did it. What a switch or a choice goes back to is `resetTo`. Left out, nobody knows it, which isn't off.
- `passing` says that a value is only on its way, such as the position of a song, so that whoever keeps settings leaves it out. What springs back says so by itself.
- **A value that nobody knows is null**, such as that of a machine that hasn't answered yet: `value` of an `ArxFader`, an `ArxDial`, an `ArxSlider`, an `ArxNumber` and an `ArxStepper`, `level` of an `ArxMixerStrip` and `on` of an `ArxToggle`. That isn't 0, and not off. It shows as `--`.
  What says where to sets it: a finger on its way, others, `reset()`. What only says one step more, or the other way, does nothing: a turn, a plus, a press on a toggle. On their states `known` says whether somebody knows it, and `setUnknown()` that nobody does any more.
  `Affordance.unknown` says it to others. In a document the value is null, and a toggle has no `on`.
- What isn't a number changes nothing, wherever it comes from. If it is the first value, that is one that nobody knows.
- **`mustReach`** says that a jump would do harm, as with a heater. Others get it as `takes_hold`, so that a control with a place of its own always has to reach the value first, and the one in the hand here has to, whatever `takesHold` says. There is no option to ask for less care.
- `ArxFader(sprung = true)` goes back when a hand lets go of it, whatever made it let go, and to exactly its `defaultValue`, also between two steps. `ArxDial(endless = true)` has a knob that turns on and on. Its value has ends all the same.

**A scene of your own**, with other things that take fingers and perhaps a dial that your app reads itself, needs three things of the kit:

```kotlin
ArxStage(dial = DialKind.None) {
    Box {
        MyMap()                                                                    // Gets each finger that comes down beside the ring
        ArxDial("Mix", mix, size = 200.dp, letsThrough = true) { mix = it }
        ArxEnvelope("Amp", state = amp, markedPart = selected, markedPartHeld = down)
    }
}
```

- **`letsThrough`** of an `ArxDial`, an `ArxRadial` and an `ArxCardHand`: a finger that comes down where nothing of it is, is for what lies behind it, as if nothing were there. Of a dial its ring is there, all the way around, and of an endless one all of its circle. Of the others it is
  their items and their cards. What is behind has to be in the same `ArxStage`, as that has a ground of its own. If nothing is, it is a tap beside all controls. What a finger began stays with it. The dial, keys and TalkBack don't notice.
- **`markedPart`** of everything that has `disabledParts`, by the same names: that part has the mark of the dial, a stronger one with `markedPartHeld`. `state.setMarkedPart("attack", held = true)` does the same. **It is only drawn**: the focus of the stage stays, nothing is held, no value
  changes, and nobody is told. It shows on any stage, and meanwhile the component has no other mark. `x` and `y` of a pad have one each, as have `on` and `amount` of a cell. An agent can't say it.
- **`ArxCatalogue.VERSION`** is the round of the catalogue that the kit is of, and `ArxCatalogue.most` how many items each kind of list may have, such as `CARD_HAND_MOST`. Tell others these, and never numbers that you wrote down.

## Your own words

An app that draws the controls of something else may only know a place, such as step 89 of 200, and the words for it, "5 ms". So every number that a component writes can be yours, each part by itself:

```kotlin
ArxSlider("Cutoff", place, max = 200f, says = WordsFor(89f to "5 ms"), onlySays = true) { place = it }
ArxRangeSlider("Band", low, high, max = 200f, lowSays = { hertz(it) }, highSays = { hertz(it) }) { from, to -> set(from, to) }
```

| | |
| --- | --- |
| `ArxSlider`, `ArxFader`, `ArxDial`, `ArxNumber` | `says`, and `onlySays` |
| `ArxRangeSlider` | `lowSays`, `highSays` |
| `EnvelopeStage` | `timeSays`, `levelSays` |
| `XyTarget` | `says` |
| `ArxMixerStrip` | `levelSays`, `panSays` |
| `ArxTransport` | `tempoSays`. The tempo has no unit then, and no time is worked out from it |
| `ArxCell` | `amountSays`. It is drawn as a bar, so that is for others and for who hears it |

- It is a function of the value. `WordsFor` is one that is made of a list, and two with the same words are equal. A text is for one value, within a millionth of it, and has the unit in it.
- **An empty text says that you have none for this value**, as after a person moved it and before the other side answered. Then nothing is written, `Affordance.says` is `""`, and TalkBack says "not known", and never a number that means nothing or a percentage of the system's.
  Null is something else: you have no words at all, and the kit writes its number. So `WordsFor()` isn't the same as null.
- `says` of a control alone writes the number where it has none, as a dial with three names wants that. With `onlySays` it doesn't.
- **Only another unit** needs no words: `ArxTransport(tempoUnit = "BPM")` and `ArxMixerStrip(levelUnit = "dBFS")` are written as you give them, `""` is none, and null the kit's own. The tempo is quarters in a minute all the same, and 1 at least unless it has your words.
- They can also be said from code, before the value or after it: `strip.levelSays = ...`, `amp.setTimeSays("attack", ...)`.

**Places without words.** `EnvelopeStage(place = 0.45f, steps = 200)` says how long a stage is as a share of its longest, and `levelSteps` gives its level steps of its own. With `levelSteps` the level of an `ArxMixerStrip` is a place between `min` and `max`: no dB, no mark at 0 and nothing that it is put
back to. Its pan goes from `panMin` to `panMax` by `panStep`, with its middle at `panMiddle`.

## One part that can't be changed

```kotlin
ArxTransport(playing, tempo = 120f, onTempo = { }, disabledParts = listOf(DisabledPart("tempo", "Follows the clock")))
```

`disabledParts` is there for what is several controls together: `ArxEnvelope` (`attack`, `attack-level`, `attack-curve` and so on), `ArxPad` (`x`, `y`), `ArxRangeSlider` (`low`, `high`), `ArxMixerStrip`, `ArxTransport`, `ArxCell` (`on`, `amount`), `ArxTimePicker`, `ArxWeekdays`, `ArxChannels`,
`ArxColorPicker`, and `ArxXyField` by the ids of its targets. Such a part is dim, the dial passes it by, a finger moves only what is left, and others get `NoEffect`. Your app can still say what it is. The reason isn't drawn: others get it, and TalkBack says it. A whole colour that would change
a part that is dim is refused as a whole. A part that goes dim while a finger drags it isn't the finger's any more: a finger on a pad goes on with the other way, and one that has nothing left is for nobody until it comes down anew. What is disabled has the nearest reason that says something: its own, or that of what it is in.

## What you call the parts

```kotlin
ArxMixerStrip("Drums", level, onMute = { }, onSolo = { }, partNames = listOf(PartName("mute", "Stumm", letter = "X"), PartName("solo", "Solo"))) { level = it }
```

`partNames` has everything that has `disabledParts`, by the same words. The name is written where the kit would write its own, and others and a screen reader get it: "Drums, Stumm". `state.partNames` says all of them anew. Ids stay as they are, and so do the words that a callback gets. It goes before the `label` of an
`EnvelopeStage` or of an `XyTarget`.

- **A name that is empty isn't written**, for who writes it beside the component. Others and a screen reader get the kit's word then, as something has to be there. A part that isn't in the list has the kit's word everywhere.
- **Where only a letter stands for a part**, as on the switches of a strip, on the days and beside a track, it is `letter`, or else the first one of the name. Say it where two would have the same. It stays where the name is empty, as it says which part that is.
- Only an `ArxEnvelope` writes the name of a part in every case. An `ArxColorPicker` does while the dial holds it, and an `ArxXyField` where only one of its two values has words.

## Does it fit?

A choice whose names are cut says nothing. `fits` says before there is one whether every name is seen whole, by the skin, the letters and the sizes of the stage, and by the same lines of code as what is drawn:

```kotlin
val options = ArxSegmentedOptions("Mode", choices = modes)
if (modes.size <= ArxCatalogue.SEGMENTED_MOST && options.fits(LocalStage.current, width = 300.dp)) ArxSegmented(modes, mode, label = "Mode") { mode = it }
else ArxRow("Mode", value = modes[mode].label, trailing = Trailing.Chevron, onPress = { choosing = true })
```

- `import net.arxenal.fits` has it for `ArxSegmentedOptions`, `ArxBottomBarOptions`, `ArxTabsOptions`, `ArxRadioOptions` and `ArxWheelOptions`. Only what can be chosen matters there, and the `size` of a segmented control. Without `width` it is as wide as a column. That of an `ArxRadio` has a `height`, too, for where no page scrolls.
- **Inside of an `ArxStage`** ask with `LocalStage.current`. In a composition it is asked again by itself when the skin, the letters or the size are others.
- **Before there is anything on the screen** ask with a `Measurer`. It needs a context for the fonts, a skin and the sizes of the screen, and no stage:

  ```kotlin
  val on = Measurer(context, Skins.paper, Metrics(390.dp, 844.dp))                        // The size of letters that the person has set
  val other = Measurer(context, Skins.paper, watch, density = Density(2f, fontScale = 1.3f)) // Or one that you say
  options.fits(on, width = 300.dp)
  ```

  It says what a stage with the same says, as both make their letters with the same lines of code. Give it the `fonts` and the `Metrics` that the stage will have, with `page` for a part of a page. It remembers what it has measured, so keep it, and make another when the skin, the
  screen or the letters are others. It can be asked on any thread, on one at a time.
- An icon of a choice isn't drawn in an `ArxRadio`, and takes no room there.
- Never go by the number of letters: an i is much narrower than a W, and each language has its own words.
- Tabs that don't fit are whole all the same, and move sideways. A wheel takes any number.
- What is less than one dp too wide is drawn whole, though `fits` says no.
- **How many options one takes**, and whether it can show that none is chosen, is in the table: `ArxCatalogue.SEGMENTED_MOST` and the like, `ArxCatalogue.most` and `ArxCatalogue.none`. An `ArxWheel` isn't in the last one, as something is always in its middle. `ShownAs.ofControl()` goes by both, if the control says its `options` and what is `selected`.

## Lines, holes and readings

```kotlin
ArxReading("Room", 21.5f, step = 0.5f, unit = "°C", past = listOf(19f, 19.5f, null, 20f, 21.5f))
ArxLineChart(days, label = "Heat", unit = "°", series = listOf(ChartSeries("Inside", inside), ChartSeries("Outside", outside)))
```

- **Null in a list of values is a hole:** nobody knew it then. No line goes through it, and one value alone between two is a dot. The dial goes to a hole as to any other point, and `reads` says how many there are. If the last one is a hole then the last value isn't known either.
- **Several lines** in an `ArxLineChart` differ in their colour, in how they are drawn and in their dots, so that nobody has to go by colours. After the fourth they begin again. The points only say what the values stand for then, and can be left empty. `ownScales = true` gives each line a scale of its own, without numbers beside it.
- **`leastStep`** is the smallest step of the values, as whoever measures says it: 0.1 for a thermometer that says 21.5. A line never spans less than ten of these, so what hardly changes looks so. It is never guessed.
- **An `ArxReading`** is a value to look at, of the kind `Kind.Reading` to others: a number, a `text` or null, and a unit. Nobody can do anything with it, and the dial passes it by. Its `past` is drawn and read out, and is in no document. If the room is too small the newest of it is drawn.
- **An `ArxMarquee`** has words that go by, only while they are too long for their place. With "Remove animations", in a skin without motion and with `moves = false` they stand still and are cut. A screen reader has all of them, once. Where they are follows from `clock`, which is that of the stage if you hand in none.
  If it goes on for more than five seconds beside other things to read, give people a button that sets `moves`.

## Music

Nothing here keeps time or makes a sound. The app says where a playhead is and how loud it is, and hears what a person does.

```kotlin
ArxKeys(label = "Keys", highlight = scale.notes) { note, velocity, on -> if (on) synth.start(note, velocity) else synth.stop(note) }
```

- **A note is never played through the registry.** It goes to `onNote` at once, and every one that began ends: also when the keys are covered, disabled or hidden, go off
  the screen under a hand, or are taken out of the composition. Then its end is told right after that. Several fingers play several notes, and slide from key to key.
- **A pad is held while something else turns.** Hold an `ArxCell` by a finger, a key or the dial, and turning changes its amount. Then coming up doesn't switch it. If you used the hold for
  something of your own, say so with `state.useHold()`. With `momentary = true` a cell is no switch, but only down while it is held.
- `ArxStepSequencer`, `ArxPianoRoll` and `ArxClipGrid` are what a sequencer has. A press in a clip grid asks: what becomes of it the app says, with `state.setState()`.
- `ArxTransport` has a button for each callback that you give it: stop, record, loop, metronome, a tempo and a place to tap it, and the ends of the loop. A tap counts when the
  finger came down.
- `ArxScaleChooser` has `state.notes`, which is what `highlight` of the keys and of a roll takes.
- **`learning`** on every control waits to be given one somewhere else: `state.assign("CC 74")` ends that, and others see both.
- `Music`, `Taps`, `Envelopes`, `Waves` and `Travel` in `:arxenal-math` have the arithmetic.

### An editor for notes

`ArxPianoRoll` moves, stretches, draws, splits and removes notes, as many as are selected. All that a hand did until it let go is one `RollEdit`, with the notes as they were and as they
are. So undoing it is this, and the kit has no undo of its own:

```kotlin
ArxPianoRoll(label = "Lead", velocities = true, tools = true, state = lead, onEdit = { edits += it })
ArxButton("Undo", enabled = edits.isNotEmpty()) {
    val last = edits.removeAt(edits.lastIndex)
    lead.setNotes(lead.notes.filter { it.id !in last.ids } + last.before)
}
```

- `tools` puts buttons below it: to select several, to split, to remove and to come closer. Others get actions that name notes then, in place of ranges for each. There is a lane for how loud each note is with `velocities`.
- All notes that are named are changed, or none: `state.split()` and `state.removeNotes()` say whether they were. They call `onEdit`, as a person's hand does. `state.setNotes()` doesn't.
- `snap` says how far a hand goes, and nothing about the notes that are there. One that is shorter, or begins between two, stays so until somebody changes that very thing.
- `zoom` is how many times closer it is in time, from 1 to 16, and `view` the quarter at which it begins. `zoomNotes` and `viewNotes` are the same for how high notes are. A finger beside all notes moves a view that is closer. One that shows everything leaves the drag to the page.

`ArxNoteLanes` has notes that fall on the keys below it, for somebody who learns them. Where `time` is, and whether a note was hit, the app says.

### Fingers, and how hard they press

`ArxMpeKeys` is a keybed on which each finger is a note of its own, that bends, slides and is pressed by itself. `ArxXyzSurface` is pads, faders, a drum kit or a free surface, whichever
`mode` says. `ArxXyField` is one finger for two values at once, each with a range, a scale and marks of its own.

```kotlin
ArxMpeKeys(label = "Keybed", onMove = { synth.move(it) }, onEnd = { synth.end(it) }) { synth.start(it) }
```

- A note stays the one that it began as, however far the finger goes. `MpeNote` has its channel, its bend in semitones, its slide and its pressure. `Mpe` in `:arxenal-math` makes the bytes of a
  MIDI message from each, and `Mpe.Channels` gives channels to notes if you have keys of your own.
- **`pressure` is null while nobody knows it**, and so is `velocity` of a surface. Android has a number for every finger, but most touchscreens say the same one for all. So a screen counts as one that measures once it
  has said two different ones for fingers that were on it. The first finger on one that does is not known until it presses harder or softer. A stylus that declares a range is believed at once.
- What is touched is an event and in no document. What others get is what is so: the mode, which pads are lit, where the faders are.
- `state.fingerDown()`, `fingerMove()` and `fingerUp()` take a `Finger` from elsewhere, such as a pad that is plugged in.

## Playing cards

`ArxPlayingCard`, `ArxCardHand` and `ArxCardPile` draw a French deck, and know no rules. A press asks, and what lies where is what the app says next.

```kotlin
val deck = Decks.shuffle(Decks.deck(), seed).map { it.code }     // "QH", "10S": the same order everywhere for the same seed
ArxCardHand(hand.map { HandCard(it.id, it.code) }, label = "Hand", onPlay = { id -> play(id) })
ArxCardPile(count = stock.size, label = "Stock") { draw() }
```

- **What lies face down is told to nobody:** not to a screen reader, not in a document or an id, nor by `toString()` of the options and the states. It is "a card, face down".
- An id that you give is told as it is. So don't make one from the card. Without one the kit gives them, and all that lie face down, or did before, get new ones when their order changes, as they
  could be followed otherwise. If you give ids, do that as well.
- `seed` is 32 bits, and whoever knows it knows the order. `Decks` is for games among friends, and not for money.
- `picks = true` lets a person pick several, up to `most`, and tells `onPick`. Playing them is a button of yours then.

## What can't be undone

Nothing of it is done by one press, nor by one `invoke` of another program.

```kotlin
ArxHoldToConfirm("Delete the log", icon = Icons.trash) { delete() }     // Held until its ring is full: `ms`, 1.5 seconds
ArxSlideToConfirm("Power off", icon = Icons.power) { off() }            // All the way across: the end is the yes
ArxReadFirst(terms, "I agree", title = "Before you sail") { agree() }   // Does nothing before the end of the text was in view
```

- Doing half of it does nothing, and it says so: `state.refused`. So do a tap, a turn, being disabled, and another page.
- A slide confirms when its handle reaches the end, for a finger and for every dial, and once for each time that somebody turns or drags. No press
  is needed there. A press before the end, and letting go before it, bring the handle back.
- What would lose what a sensor knew, `ArxCompass(onCalibrate = )`, `ArxAirQuality(onCalibrate = )` and `ArxPowerMeter(onReset = )`, has to be held, too.
- How long it is held is the only thing here that goes by time, and it is the time between the events of the finger or the key. A tap stays a tap if the app was busy meanwhile. `Stage.clock`
  is only for the ring. A test hands in its own.
- Covered, hidden or disabled ends it. A slide that was interrupted starts at its beginning again.
- **Who has only a click**, with TalkBack, Switch Access or Voice Access, does it in two steps: a click asks, and then there is a button "Confirm: Delete the log" that does it. The dial is on
  that, and goes back from it as from everything else, which takes the question away. One click never confirms. TalkBack's gesture for a long press confirms at once, and the handle of a slide is adjusted like a slider.
- A crown can't be pressed and held. So a tap beside all controls asks on an `ArxHoldToConfirm`, and the next one is the yes. On an `ArxSlideToConfirm` it takes the handle, and turning does the rest.
- If something else of yours sends clicks that have no length, use `stage.click(on)`, and not `press()`.
- With "Remove animations" the ring fills in four steps, and how long it takes stays.
- Other programs send `Operation.Confirm`, and always with the key of what they saw: see below.

## What counts time

`ArxCountdown` and `ArxStopwatch` never ask a clock of their own. Without one they stand still.

```kotlin
val tea = rememberArxCountdownState()
ArxCountdown(180_000, SystemClock::elapsedRealtime, label = "Tea", state = tea, onDone = { ring() })
ArxButton(if (tea.running) "Stop" else "Start") { if (tea.running) tea.stop() else tea.start() }
```

If the clock goes on while the activity is made again, so do they. No date field knows what day it is either: that is `today`.

## What sensors say

19 components show what a sensor measures: `ArxLevel`, `ArxAttitude`, `ArxCompass`, `ArxAxes`, `ArxThermometer`, `ArxHygrometer`, `ArxBarometer`,
`ArxAltimeter`, `ArxAirQuality`, `ArxLightLevel`, `ArxWind`, `ArxBattery`, `ArxPowerMeter`, `ArxPosition`, `ArxDistance`, `ArxPresence`, `ArxTank`,
`ArxScale` and `ArxPulse`. None of them asks a sensor, a clock, the battery or a radio of the phone. The app hands in what it knows:

```kotlin
ArxThermometer("Outside", celsius, unit = TemperatureUnit.F, age = seconds)     // celsius is a Float?, null while nobody knows it
ArxScale("Flour", grams?.minus(tare), tare = tare) { tare = grams ?: 0f }       // The callback puts a button below
```

- **Null isn't 0.** It is drawn as `--` and read out as "not known", and so is what isn't a number. Out of range, not on a finger and no fix are
  states of their own.
- **Values come in the first unit** of their quantity: °C, hPa, metres, m/s, grams, litres, Wh. `unit` says which one is shown. The names of units
  are the same in every language.
- **What is good, dry or strong is data:** `zones`, with an end, a word and a tone for each. `Zones` has the defaults, and says whose they are. They are
  only that, and there is none for a temperature, a tank or a pulse. A word is the id of one of the kit's, or your own words.
- **What a sensor can be told** is a button that is there if you give the callback. The component keeps nothing of it: hand in other values.
- **Nothing moves by itself.** A value that changes goes to where it is by then, degrees the shorter way around, and with "Remove animations" at once.
  An `ArxClock` stands still until it is given another time.
- `state.reads` has what TalkBack says of each, such as "Course: heading 271 degrees, west".

`Air` (heights, dew point, heat index, wind chill), `Orientation` (tilt and heading from gravity and a magnetic field), `Measures` and `Places` in
`:arxenal-math` have the arithmetic, each formula with its source and null outside of the range that it was made for.

## Fields

A field says what is wrong with what is in it, and a form asks it:

```kotlin
val address = rememberArxIpv4FieldState("192.168.1.10")
ArxIpv4Field("Address", kind = Ipv4Kind.Private, required = true, state = address)
ArxButton("Save", enabled = address.isValid)

address.whyNot()             // Null, or a Reason with an id ("not_private") and words ("Not private")
address.whyNot("8.8.8.8")    // The same for another text
```

- `required` is for forms. `whyDisabled` says why something can't be used.
- A field shows what you say is in it, valid or not, and says why it won't do. What it has no way to show leaves what it had.
- `validate` of the fields for text is the app's own rule: `Verdict(it != "root", id = "taken", why = "Taken")`.
- With a dial each part of a field is a place of its own: a press holds it, turning changes it, the next press goes on to
  the next part. For TalkBack a field is one element, whose parts can be adjusted one after the other.
- A time as one value is an `ArxTimeField`: see below. On wheels, one with seconds is `ArxTimePicker(6, 45, second = 30)`, with a third wheel. `onTime(hour, minute, second)` is told of all three, and `onChange` of the hour and the minute as before. Without `second` there is none of it, so whoever has a time with seconds gives them: they are never dropped without a word.
- `ArxCodeField` tells each box: `onChange(text, valid)`, before `onDone`. Half a code is `12`, or `1-3` with a hyphen for an
  empty box, and can be given back as `value`. On its state that is `entered`.

- A date is written as ISO 8601 has it, `2026-12-28`, in whichever `order` it is shown. The day that was wanted comes back after a
  shorter month, also if the app has the value. A range that ends before it begins isn't valid, and neither end moves the other.
- `ArxTagField` has its `tags` as a list. As a text, for others and for pasting, they have commas between them.
- `ArxGradientField` has its value as a text, `#ff0000 0%, #0000ff 100%`. Its colours are called `color-1` and so on, and keep that.
- An `ArxStepper` has its value in its first unit, whichever is shown. `unit` left out leaves the one that the person took.

### A value, none, and what nobody knows

```kotlin
ArxDateField("Booked", booked, allowEmpty = true) { text, _ -> booked = text }        // "2026-12-28", "" or null
ArxPortField("Port", port, allowEmpty = true) { port = it }                           // FieldNumber(443), .None or .Unknown
```

Three things can be so in a field, and no two of them are the same:

| | A value | None | Nobody knows |
| --- | --- | --- | --- |
| `value`, a text | `"2026-12-28"` | `""` | `null` |
| `value`, a number | `FieldNumber(443)` | `FieldNumber.None` | `FieldNumber.Unknown` |
| On its state | `known` | `known`, `isEmpty` | Neither |
| Shown | The value | Hyphens, and "None" across from the label | `--`, and "Not known" |
| `whyNot()` | What is wrong with it | `required`, if there has to be something | `not_known` |

- **`allowEmpty` is the one word for whether there may be none.** `required` is the mark of a form, and counts first. A field for letters or a code may be empty if nobody says either; `allowEmpty = false` says that it may not.
- **With `allowEmpty = true` a cross at the end of the box says at once that there is none**, by a tap, by the dial and as a button of a screen reader, "Port, None". `onChange` and `onDone` are told. It is there while there is something, and its room stays.
- **What nobody knows is never told to you as none.** Neither Return nor going elsewhere gives it over, and a turn does nothing to it. Whoever says all of it, or begins to type, sets it. Say null for a machine that hasn't answered, and `""` only where you know that there is none.
- `ArxPortField`, `ArxPrefixField`, `ArxDurationField` and `ArxNoteField` also take an `Int` as before, for an app that always has one. These have no `allowEmpty`.
- On the state: `clear()`, `setUnknown()`, and `holdValue(text)` for what the app says is in it, whether or not it will do.
- `ArxTagField` and `ArxGradientField` have none of this: no tags are none, and a gradient always has colours. Both are always known, so `setUnknown()` does nothing there.
- **The dial stays on what it is on**, whatever you say meanwhile: with a shorter text it is on the last letter that there is, and never comes to the cross or to the eye of a secret by that. `valid` in a callback is what `isValid` says, so it is true for none where there may be none.

### Three pickers

```kotlin
ArxColorWell("Flag", flag, allowEmpty = true) { text, _ -> flag = text }                       // "#3d9bff", "" or null
ArxDatePicker("Leaves", leaves, allowEmpty = true, today = today) { leaves = it }              // "2027-03-31", "" or null
ArxCalendar(booked, allowEmpty = true, first = "2027-03-03", today = today) { booked = it }    // FieldDate(day), .None or .Unknown
```

They have the same three, by the same words. Without `allowEmpty` they always have one, unless nobody knows it, and there is no `required`: for a value that has to be there and is still missing draw the field.

- **The place for none** is at the end of the row of a well, in a row below the wheels, and in the last row of a calendar, where no day ever is. A press there tells `onChange` and `onDone`.
- **A hand begins with** black, or with `today`: one step from none is tomorrow. None of them knows what day it is, so say it.
- **What nobody knows** can't be turned, on a wheel, in the calendar or by its arrows. A tap on a day, a colour set in the picker of a well or a value said by others sets it. Opening that picker and closing it again sets nothing, though it shows black.
- On the state are `known`, `isEmpty`, `clear()`, `setUnknown()`, `allowEmpty` and `value`, a text, which is empty for both. `rgba` of a well is 0 then, and `date` of a calendar the day that a hand would begin with.
- **`first` and `last` of an `ArxCalendar`** are the days that will do, for a hand and for others. Those beyond are faint. What you say beyond them is refused.
- **An `ArxDatePicker` goes from 1900 to 2099** if you don't say `first` and `last`, whatever its value is.
- `ArxCalendar` also takes a `LocalDate`, and tells one, for an app that always has a day. That one has no `allowEmpty`.

### A time of a day

```kotlin
ArxTimeField("Wake", wake, first = "05:00", last = "11:00") { text, valid -> wake = text }
```

- `06:45` and `06:45:00` are two values. One with seconds has a part for them and keeps it, and one without has none: neither a hand nor a paste changes that. `step` says it while there is no value: 60 is without, 1 is with, and then a time without seconds is none.
- `first` and `last` are of one day. With `first` after `last` no time will do, so a night is two fields.
- `twelve` is how this person reads it, with AM or PM as a part after the others. What you get is `18:45` all the same.

### A length of time in steps

`ArxDurationField("Nap", seconds, step = 300) { length, valid -> }` goes by five minutes. A step is in seconds, and so many of them go into a minute, or so many whole minutes into an hour: 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 and 30 of either. Any other counts as 1. With whole minutes there is no part for seconds. What somebody typed between two steps is there and isn't
valid, for the reason `between_steps`, and a turn goes from there to the next one.

### What is kept elsewhere

`ArxUnseenField` is for a text that never comes to the screen: it only says that there is one. What is typed takes its place as a whole, and can be read while it is there.

```kotlin
ArxUnseenField("Search", typed, entered = kept != null, mark = version, onDone = { text, from, entered ->
    if (store.replace(text, ifStill = from)) typed = ""                               // Else it stays, and they can press again
}) { typed = it }
```

- **`mark` is another one each time that the text is set**, also to the same. It is in no word, no document, no `toString()` and nothing that a screen reader is told, and comes back to you as `from`: that of the one that was there when somebody began. If it is another by now, that stands below the box.
- After `onDone` was told once, the same press comes with the mark that you have said since, as they have seen that there is another.
- With nothing typed there is nothing to give. None is the empty text, with `entered = false`, by the cross with `allowEmpty = true`.
- The text field of the system begins empty, and only ever has what is typed here. It is marked as sensitive, so only a screen reader and the like gets that. Nothing of it is kept when the activity is made again. A state of its own has `wasTaken(mark)`, `setMark()`, `entered` and `another()`.

### When somebody is done

```kotlin
ArxIpv4Field("Router", router, onDone = { connect(it) }) { text, _ -> router = text }
```

`onChange` is told of each step, and an address on its way to another one is that of another device. `onDone` is told once a person is done with it, with the same value and never with one that won't do. `ArxIpv4Field`, `ArxIpv6Field`, `ArxCidrField`, `ArxMacField`, `ArxHostField`, `ArxPortField`, `ArxColorField`,
`ArxColorWell`, `ArxDateField`, `ArxDatePicker`, `ArxCalendar`, `ArxTimeField`, `ArxDurationField`, `ArxPrefixField`, `ArxMaskField`, `ArxHexField`, `ArxDateRange`, `ArxNoteField` and `ArxScaleChooser` have it: all whose value has a type.

- **Going elsewhere** says so, if the value is another than when they came, or than what you have said since. That you take over what `onChange` told changes nothing about it. From one wheel of a date to the next isn't elsewhere. It is told before what they went to hears anything.
- **Return** says so while a part is held, and in a host wherever the caret is, also if nothing is another: somebody means it. What won't do stays held. The keyboard's own key for it does the same for a host and for bytes.
- **What is only half typed is given to nobody.** A mask, and a year of two digits, are seen while they are typed, and the field has the value from before. Return says that something is missing then, and the part stays held.
- **The place for none** says all of a value in one go, so it is told there, too. Whoever presses that is done.
- **An `ArxColorWell`** is done with when its picker closes with another colour, however that is.
- **Others** who give all of it at once have said it, a screen reader too.
- When a part lets go, a day is tapped, a wheel rests or something is pasted nobody is told, as more may follow. **No time is in it.** Who has only one field on a page, and only a dial, never goes elsewhere: put a button beside it.
- What is disabled, hidden, covered or gone isn't done with.
- `onDone` of an `ArxTextField`, an `ArxSecretField` and an `ArxSearchField` is as before. Who only goes elsewhere has begun no search, and signed nobody in.

**Typing.** A tap on a field for text puts the text field of the system in its place, with the keyboard that fits, and
autofill for passwords and mail addresses. What an input method composes is left alone until it is done, so that it writes nothing twice. On a device without a keyboard, such as many round ones,
`ArxKeyboard` opens in a sheet instead. `ArxStage(systemKeyboard = )` decides that if you don't want what the device says.

With a real keyboard, what is typed goes into the part that the dial is on, and on to the next one by itself: when nothing
more fits, or at a point, colon, slash or space. `stage.type()`, `erase()` and `paste()` do the same from code.

**Pasting.** What is pasted is taken whole or not at all, without the spaces around it. `1.2.3.4/24` isn't an address, so
nothing changes, and the field says why until something else happens in it: `address.refused`. What is in it is as good as
before, so `isValid` and `whyNot()` stay as they were. In a field for text it goes in where the caret is, and all of what that
makes has to be a value: too long is refused, not cut off. The text field of the system doesn't say what was pasted and what
its keyboard completed. More than one letter at once counts as pasted, but in a text the space after a completed word stays.

**A prompt** (`placeholder`) is the hint of the element for a screen reader, after its name and its value, and only while there is nothing in the field. It is never its name.

**Secrets.** What is in an `ArxSecretField` goes to `onChange` and `onDone`, and nowhere else: not into the documents, nor
the saved state, nor `toString()` of its options or its state. Others only hear whether something is in it, and nobody how long it is: neither the number of changes, nor the dots
that a screen reader is told of, say that. What it is elsewhere by now isn't written out either. What the eye shows hides again with another value from the app, and when the keyboard
closes, the dial goes on or the field can't be used. An `ArxKeypad` for a secret doesn't tell others where the dial is.
A person who looks at the value on the screen with the eye sees it, and so would a screenshot: set `FLAG_SECURE` on the
window if that matters.

## Forms

Everything with a value has `changed` and `now`: a toggle, a slider, a select as well as a field.

```kotlin
ArxToggle("Pump", draft.pump, changed = draft.pump != sent.pump, now = "off") { draft = draft.copy(pump = it) }
```

- `changed` draws a dot: it wasn't sent yet. `now` is what it is elsewhere by now, and is drawn beside or below it: "Is off
  now". A screen reader and others get both.
- The kit doesn't compare anything, and has no form. The app keeps the draft, and says both and takes them back. The demo has
  an example, "Form".
- Tabs, a carousel, an accordion and a player have neither, as they only say where somebody is.

## Words

What the kit says itself, on the screen, to a screen reader or to others, are string resources: `arxenal_word_back`,
`arxenal_word_not_set` and so on, and `arxenal_reason_required` for why a value won't do. They are English.

- **To translate one,** put it in `values-de` of the app. To say something else, put one with the same name in `values`.
- What is put in is `%1$s`, `%2$s`, in any order: `arxenal_word_group_of` is `Group %1$s of %2$s`.
- What is counted, such as `arxenal_word_hosts`, is a plural with the forms that the language has.
- What stands between two parts that are read out is a word too: `arxenal_word_joined`, `arxenal_word_sentences`.
- What only shows something says it in words: `reads` on its state, such as "Outside: 5 points, from 3° to 12°, last 11°".
- `arxenal_reason_changed_elsewhere` has `{now}` in it.
- `arxenal/build/generated/catalogue/res/values` has all of them, with where each is said.
- Ids never come from them, so they are the same in every language.

## What is on the screen, for others

`stage.registry` has everything that can be used now as plain data, in the words of xlinx's affordance documents:

```kotlin
val registry = stage.registry
registry.boot = "b7"                                  // Another one for each start of the app
registry.onChange { send(registry.document(About(app = "lamp", title = "Lamp"))) }

when (registry.operate("brightness", Operation.Set(80f), key = "main#b7.0")) {
    Outcome.Done -> {}
    Outcome.Stale -> {}                               // Another page is there by now, or something is open over it
    else -> {}
}
```

- Ids come from the labels, and are unique: two buttons "Go" are `go` and `go-2`, two rows "Intro" `intro` and `intro-2`.
  `back` is reserved for leaving what is open. It is only offered if that can be left.
- **A page has a key.** It is in the document, and is `registry.key`. Whoever uses something should say which one it
  saw, as `key`; if another is there by now, nothing happens and the outcome is `Stale`. The key changes when nothing of
  the page before is left. If something stays when you change pages, such as a bar, say `ArxStage(page = route)` or call
  `stage.newPage()`. It also changes when what the dial was on, or what was in the middle of a list or wheel, is gone.
- **What is in something that is disabled is disabled with it**, such as all in an `ArxCard(enabled = false)`, for the same reason if it has none of its own. Afterwards each is as it was set by itself. An `ArxReading` stays one.
- **A switch is told which way.** `Operation.Flip(on = true)` does nothing to what is on already, so a late one does no
  harm. The play button of a player is a switch, too.
- **The sections of a page**, such as a filter and an echo, only the app knows, and only a document says them. A device with few controls looks at one of them:

  ```kotlin
  About(app = "synth", groups = listOf(DocumentGroup("filter", "Filter", mapOf("cutoff" to "Cutoff", "filter-envelope-attack" to "Attack"))))
  ```

  There each has the short name that is given here, as the section stands beside it. On the page, to a screen reader and in `registry.list()` it stays "Filter, Cutoff". An empty name leaves the whole one, and a section of
  which nothing is there is left out.
- **A choice** (`Kind.Choice`: segmented buttons, radio buttons, tabs, a wheel and so on) has all its `options`, which one is `selected`, and the `default` if it has a `resetTo`.
  `Operation.Choose` takes one, and `Select` and `Move` still work. One with more than 256 is a list, as is what one goes through or picks from.
- **What can't be undone** has `Affordance.confirm`, and `readFirst` if there is something to read. An `Invoke` on it is `Unsupported`.
  `Operation.Confirm` does it, and is refused without a `key`. Whoever sends it says that a person meant it and had that text before
  them. If it is another text by now the key is another one, and the outcome is `Stale`.
- What is entered in an `ArxPinPad`, and how much of it, is in no document. An `ArxQrCode` never says what is in it.
- **An order** is changed by saying which item goes where to: `<id>-up` and `<id>-down` of an `ArxReorderList` take the id of an item. Selecting one in
  the list does nothing. An `ArxPad` is two ranges, `<id>-x` and `<id>-y`, and the days of an `ArxWeekdays` are toggles, `<id>-monday` to `<id>-sunday`.
- `back` closes what is open, also while something in it is held.
- What is given is checked. A number that isn't one, `Set` with a number for a text, `Flip` for a range, or an option that
  isn't there change nothing. `registry.operate(id, json)` takes an operation as it comes from others.
- **What belongs together says so:** `Affordance.together` is the id of the component that several are of, such as `drums` of `drums-pan` and `drums-level`.
- **On a scale** `at` is the step that it is on, of `steps`, and `Operation.Set(at = )` goes to one. The marks are in its state, too, up to 16. `registry.answer()` does the same as `operate()` and says where that led.
- An id with more than 64 letters is cut and ends with eight digits for all of it: `fittedId()`.
- What has no label is called Button, Switch, Value or Choices. Better give one. On most it needn't be drawn: `showsLabel = false`.
- `Affordance.says` is null where the number is to be written, and `""` where the app has words and none for this value: don't write a number then. In a document it is the same.
- **`ShownAs`** has which component a device may draw for a control of something else, or for several that are one: `ShownAs.ofControl()`, `ofPage()`, and `fits()` for one range. It has the table of `../catalogue/shown_as.json`, and draws nothing.
- **An operation without a text says nothing**, and is refused with `BadArguments`: `Operation.Set()`. None is said with the empty text, `Operation.Set("")`, or `"option": ""` as data.
- **A value that has a type**, such as an address or a day, is a text wherever it goes over a wire, also a port and a length of time: `ShownAs.ofField()` says what a device is told of one, and `entered()` what becomes of what somebody entered there. The kit's own `ArxDurationField` has seconds and `ArxPortField` a number, so whoever
  sends those writes them: `ShownAs.lengthText(5400)` is `1:30:00`, and `secondsOf()` reads it. A text has 200 letters at most, so draw it with `maxLength = 200`. A value that is null or left out is one that nobody knows, `""` is none, and `limits.empty` is `allowEmpty`. No night goes to an `ArxTimeField`, and no value whose seconds would go. A text that is `private` never goes to a device, only its `mark`: an `ArxUnseenField` is for that. `version` of a prefix is `family`, and `bytes` and `max_length` say how many.
- **Of two that are given for the same thing the first counts**, such as two `GridCell`s for one pad.
- For a list of more than 101 items, give each an `ArxListItem(id = )`. Without them all items are asked for, to know which
  labels are there twice.

Components can also be made from data: `ArxFromData(Blueprint.of(json), onEvent = { })`, with the names and options of the
catalogue. The values in it are what is so; with `keepsChanges = true` they are only where it starts, until the data says another. A component is the same one as before while its `id` in the data is.
Without one it goes by its kind and its place among those of its kind, and never by its words, so give what comes and goes an `id`. What the data says then is what one is that is made from it: an option that it doesn't say any more has its default again. `called` in the data is what others and a screen reader call it.

## An agent's surfaces

[A2UI](https://a2ui.org) lets an agent describe a screen as data. `:arxenal-a2ui` draws that with the kit's components, by the contract in `../catalogue/a2ui`. It is a module of its own, so that an app without an agent has nothing of it:
`implementation(project(":arxenal-a2ui"))`, which brings `:arxenal`. It needs no other library, and has no code for a network.

```kotlin
val renderer = A2uiRenderer(send = { message, along -> connection.send(message, along) }, openUrl = { open(it) })   // Kept in a ViewModel
connection.onMessage = { renderer.receive(it) }                                                                 // A message or a list of them, as text or as JSON

@Composable
fun Agent(renderer: A2uiRenderer) {
    for (surface in renderer.surfaces) key(surface) {
        ArxA2uiSurface(surface, Modifier.height(400.dp))
    }
}
```

- `receive()` never throws for what an agent says. What is wrong with it goes to `send`, in A2UI's words. `A2uiRenderer.capabilities` is what an agent has to be told first.
- **What a person does is in the data at once**, and goes out only with an event that the agent asked for. `along` is the data of the surfaces that were made with `sendDataModel`: null, or for wherever your transport has a place for it.
- **Each surface has a stage of its own.** It covers nothing but itself, and its document is its own: `rememberA2uiStage(surface)` is that stage. One that the agent deletes and makes again is another one, and what was meant for the one before is `Stale`.
- **An agent takes the focus from nobody.** `takesFocus` is false. The first press after something opened that nobody asked for only shows where the dial is. For things of your own that open by themselves say that, too: `stage.show(dialog, askedFor = false)`.
- **Show whose surface it is, outside of it.** An agent can write "Password" on a plain field.
- No address is opened without `openUrl`. No picture is loaded from anywhere without `allowsPicture`, as whoever has the address hears of it. The app loads it, and hands it in as `picture` of `ArxA2uiSurface`. Those that are in the message itself are drawn without that.
- What was typed into a secret field goes out only with an event that names that very place in the data, whatever the agent makes of what is around it.
- `language` is for numbers, dates and plurals, `words` for what the renderer says itself, by the ids in `../catalogue/a2ui/renderer.json`, and `limits` for lower ones on a small device. There are English words only.
- **Whatever an agent writes ends**, patterns as well: a text is gone through once for each, and how much is done for them has an end for one, for all of a message, and for those that go by what somebody typed.
- For what `ArxA2uiSurface` has no parameter for, make the stage yourself, one for each surface: `ArxStage(stage = rememberA2uiStage(surface), page = surface.id, takesFocus = false) { ArxA2uiContent(surface) }`.
- `receive()` and everything else are for the main thread. The renderer lives as long as the process: what an agent said isn't saved.
- `description`, `live` and `hidden` of `@accessibility` do nothing yet, on all platforms.

## A component of your own

The stage, the dial, a finger, TalkBack and the registry treat it as they treat the kit's. Make a state of it from `ArxOwnState`, and put it on the screen with `ArxOwn`. This one has the
steps of a pattern, as many toggles in a row:

```kotlin
class PatternState(private val count: Int = 8, private val onChange: (step: Int, on: Boolean) -> Unit = { _, _ -> }) : ArxOwnState() {
    private var on by mutableStateOf(emptySet<Int>())

    // How large it is, and what it looks like in this skin
    override fun sizeFor(width: Dp?, px: (Int) -> Dp) = DpSize(width ?: px(330), px(44))

    override fun ArxDrawing.draw() {
        for (i in 0 until count) face(placeAt(i, size), if (i in on) Variant.Solid else Variant.Outline, Tone.Primary)
    }

    // Where the dial stops, and what a press there does. A finger comes here, too
    override val places get() = count

    override fun placeAt(place: Int, size: DpSize): DpRect {
        val each = size.width / count
        return DpRect(each * place + 1.dp, 0.dp, each * (place + 1) - 1.dp, size.height)
    }

    override fun press(place: Int) = put(place, place !in on)

    // What it is to others, and what they can do
    override val endings get() = (1..count).map { "-$it" }

    override fun affordances() = (0 until count).map { affordance(Kind.Toggle, "-${it + 1}", "$label ${it + 1}").copy(on = it in on) }

    override fun operate(ending: String, operation: Operation): Outcome {
        if (operation !is Operation.Flip) return Outcome.Unsupported
        put(ending.drop(1).toInt() - 1, operation.on)
        return Outcome.Done
    }

    // One place where something changes: tell others, and the app as last
    private fun put(place: Int, now: Boolean) {
        if (now == place in on) return
        on = if (now) on + place else on - place
        tell()
        if (isThere) onChange(place + 1, now)
    }
}

ArxOwn(remember { PatternState { step, on -> beat[step] = on } }, label = "Kick")
```

What the dial takes hold of says so with `takesHold()`, and gets `turn()`. What is dragged gets `drag()`. `reads` is what TalkBack says of what only shows something.

## Skins

`Skins.all` has the seven of the catalogue: Graphite, Paper, Hairline, Bubble, Ink, Console and xlinx. To make one, copy one:
`Skins.graphite.copy(name = "Mine", cardRadius = 8)`. `hardToRead(skin)` says which of its colours can't be read on
which. The kit doesn't work out colours: `Skin.grounds` has the readable ones for each ground, and `Skin.anywhere` those that
are the same on everything, so a skin with other colours has to bring its own.

`arxenal-skin` (in `../lvgl/desktop/skin`) works them out from a page, an accent and a shape, and writes a file. `../catalogue/README.md`
says how. The app reads that while it runs:

```kotlin
val mine = Skin.allFrom(assets.open("harbour.json").bufferedReader().readText()) // harbour_dark and harbour_light
ArxStage(skins = mine) { } // As dark or as light as the system
```

**The system wins** (330). Of several `skins` the first that is as dark or as light as the system is used, or else the first, and another one once that changes. Text grows with the size that a person set. Since Android 14 the system can be asked for more contrast: from medium on lines are stronger and no text is
faint, in any skin. The accent is always the skin's, and no colour of the wallpaper. `mine.fit(dark)` and `skin.isDark` say the same elsewhere.

`Skin.from()` reads one of them. Both throw an `IllegalArgumentException` that says which skin it is about and what is missing or makes no sense, when the file is read and not when something is drawn. They
read what the tool made, not the seed that a person writes.

## What is generated

The build writes the skins, the icons, the sizes, the words and reasons, the options and composables of the 105 newest components, the `Zones`, the table of `ShownAs` and `ArxCatalogue`,
from `../catalogue`, with the task `:arxenal:generateFromCatalogue`. That runs before everything is compiled, so it can't be
older than the catalogue. It writes to `arxenal/build/generated`, and nothing of it is checked in. The code for it is in
`buildSrc`.

## The demo

`demo/` shows every component in every skin, on a round, a tall and a tiny screen. It is made of the kit too. "Agent" takes messages of A2UI that are pasted there, and shows their surfaces and what goes back.
"Remote" has controls whose numbers only the app knows, with switches for its words, for what is locked and for the dial, and "PartOfPage" one control in a page that isn't the kit's.

```sh
export JAVA_HOME=...      # A JDK 21
export ANDROID_HOME=...   # With platform 37.2 and build tools 36.0.0
./gradlew :demo:assembleDebug
```

## Tests

```sh
./gradlew :arxenal:assembleRelease :arxenal:test :arxenal:lintDebug :demo:assembleDebug :demo:testDebugUnitTest
./gradlew :arxenal-math:test
./gradlew :arxenal-a2ui:test :arxenal-a2ui:lintDebug
```

The library is at the eighteenth round of the catalogue, which is what `../catalogue` has. While a next round is in `../catalogue/next`, a library that is at that one needs `-Parxenal.catalogue=../catalogue/next` with every command here.

They run without a device, with Robolectric for those that need a screen. Pictures of the components go to
`arxenal/build/pictures`.

| | |
| --- | --- |
| `ComponentCasesTest` | The cases of each component in `../catalogue/cases`, what is typed and pasted, and every operation. |
| `CasesOnScreenTest` | The cases of the stage, and the pages of `../catalogue/pages`, in a real composition. |
| `CatalogueTest` | The names, options, defaults, skins, icons and sizes of the catalogue, and a file of skins that is read. |
| `ThirdRoundTest`, `ThirdRoundScreenTest` | The decisions 28 to 39. No word is in the source, and in another language nothing in English is left and no id is another. |
| `FourthRoundTest`, `FourthRoundScreenTest` | The decisions 40 to 56, with clocks that are handed in, and a skin that `arxenal-skin` made. |
| `FifthRoundTest`, `FifthRoundScreenTest` | The decisions 57 to 68: each display on its own class, what isn't known, units and zones, an order by finger, key and screen reader, and the back gesture. |
| `EighthRoundTest`, `EighthRoundScreenTest` | What the reviews of the original and of the web kit found, looked for here: callbacks that take away what calls them, holds, covered drags, secrets that somebody counts, NaN in every option of every component, an input method that composes, the mark of the dial in every skin. |
| `NinthRoundTest`, `NinthRoundScreenTest` | The decisions 117 to 129: clicks that ask, ends that are owed, fingers that slide off, how hard a finger presses, one edit for each drag, and a face-down card that is looked for in everything that is written down or read out. |
| `TenthRoundTest`, `TenthRoundScreenTest` | The decisions 130 to 139: how a control in the hand takes hold where an app answers late or with another value, a value that nobody knows, sections, ids after a shuffle, and a file of skins that lacks something. |
| `EleventhRoundTest`, `EleventhRoundScreenTest` | The decisions 140 to 153: pixels between two holes, four lines in one colour, what hardly changes, words that go by with a clock that is handed in, a card that is disabled, notes that get longer, and what nobody knows on a screen and to a screen reader. |
| `ThirteenthRoundTest`, `ThirteenthRoundScreenTest` | The decisions 189 to 216: words and none, everything that can be dragged while an app answers late, says nothing or takes it away, parts that are dim under a finger and by the pixels, no mark without a dial and after a mouse, a low part of a page, and marks at an edge. |
| `FourteenthRoundTest`, `FourteenthRoundScreenTest` | The decisions 231 to 259: what is behind a dial, a ring of items and a hand of cards, marks that somebody else gives, by the pixels in every skin and on a tiny screen, fingers whose part goes dim, names in a ring at every size, whole sizes, units, and what an app reads from the kit. |
| `FifteenthRoundTest`, `FifteenthRoundScreenTest` | The decisions 260 to 278: every option of every component of the pages taken away and put back, and compared with one made anew, being done where the app does anything it likes, wheels that come and go on every screen, and names by the pixels. |
| `SaysNoTest` | An app that says no (279 to 283): the 74 components that a hand can change, by every operation, the dial and Enter at every place, letters, taps and drags at three points of each part, and what opens. Each with six apps: one that says nothing, one that takes it over and says no later, one that says something else, and the same three that say it to a state. Afterwards it has to be one that is made from what the app said, to every pixel. 47466 tries. |
| `SetIsMadeScreenTest` | What is set is what would be made (285): each number at five others, some far beyond its ends, each switch the other way, each word another one, also what nobody had said, and so in the first record of each list; and each option left out. What is offered, read out, measured and drawn is compared, to every pixel, and once more when it is as it was. 4965 ways. |
| `SixteenthRoundTest`, `SixteenthRoundScreenTest` | The decisions 279 to 289: values that are whole on round screens in every skin, that `fits` says what is drawn, places beside every small part, and what a screen reader is told of each field with and without a label, a value and a prompt. |
| `SeventeenthRoundTest`, `SeventeenthRoundScreenTest` | The decisions 290 to 309: `cases/none.json` and `cases/unseen_field.json`, what a screen reader and a log are told of what is kept elsewhere, the text field of the system in it, the hint of an element as Android gets it, and a tap on the place for none. |
| `EighteenthRoundTest`, `EighteenthRoundScreenTest` | The decisions 310 to 328: where the dial is after every change of a text, pickers with a value, with none and with one that nobody knows, by the pixels in every skin and on a tiny screen, the days and the arrows of a calendar by a finger, wheels that a finger can't pull, years, steps, and half a value. |
| `FitsTest` | `cases/fits.json`, with how wide the catalogue says that each name is, and that a `Measurer` says what a stage does: in three skins, on three screens, with three sizes of letters. |
| `ShownAsTest` | `cases/shown_as.json`, and that the kit's own fields say the same of each value. |
| `DrawnTest` | `cases/drawn.json`, and where the signs of `cases/cards.json` lie, by the pixels that are there. |
| `FuzzTest` | Every example, with callbacks that do what an app may do at any moment and hands that do anything. Another seed: `-Parxenal.fuzz.seed=7 -Parxenal.fuzz.steps=300`. |
| `OwnTest` | The example of a component of one's own. |
| `FromDataTest` | What whoever builds a page from data can say besides the options, and the press after something that nobody asked for. |
| `:arxenal-a2ui`, `CasesTest` | All of `../catalogue/a2ui/cases`: 111 cases with 479 steps, 94 calls and 39 patterns, and 41 that are none. What is shown, what is offered on a real composition, and what goes to the agent. |
| `:arxenal-a2ui`, `PagesTest`, `TablesTest` | Each page of `../catalogue/pages` as a surface, and the properties against the catalog that an agent gets. |
| `:arxenal-a2ui`, `SetIsMadeTest` | Every component of the pages as an agent says it, with each option taken away and put back, each list empty, every operation done, and each number, switch and word another one, compared with what one offers that is made from the same: 6324 ways. |
| `:arxenal-a2ui`, `SurfaceTest`, `ValuesTest`, `PatternTest` | What the cases can't say: how much is done for patterns, to the last one, what comes between two frames, the focus, an app that does something while it is told, messages that nobody would write (more of them with `-Parxenal.fuzz.seeds=300`), secrets whose place becomes something else, and numbers and letters as Kotlin has them. |
| `ReviewTest`, `ReviewScreenTest`, `SecondRoundTest`, `SecondRoundScreenTest` | The cases of `../docs/review` and the decisions 16 to 27, and typing. |
| `OnDeviceTest` | What the first run on Android itself found, as far as a JVM can show it. |
| `:arxenal-math` | The arithmetic: `colour.json`, `letters.json`, `dates.json`, `series.json`, `units.json`, `gradients.json`, `qr.json` to the dot, `measures.json`, `air.json`, `motion.json`, `places.json`, `clocks.json`, `ranges.json`, `scales.json`, `music.json`, `shapes.json`, and the cases of the fields. |

`-Parxenal.only=slider` lets the first two programs try one component, or several with commas between them, and `-Parxenal.look=/a/folder` puts there what they saw that is another, each picture beside what it should have been.

`arxenal/build/cases.txt` and `arxenal-a2ui/build/cases.txt` have how many cases of each kind passed. `missing.json` lists what isn't built and what isn't compared: nothing.

## On a device

The instrumented tests of the demo need an emulator or a device. They use the demo as a person does: touches, keys, gestures and the turns of a
crown go in where the system brings them, and what is on the screen is read from what it tells screen readers.

```sh
./gradlew :demo:installDebug :demo:installDebugAndroidTest
adb shell am instrument -w net.arxenal.demo.test/androidx.test.runner.AndroidJUnitRunner
adb shell am start -n net.arxenal.demo/.GalleryActivity --es open Slider --es skin Paper --es screen Whole   # Straight to a page
```

| | |
| --- | --- |
| `HandsTest` | Taps, drags, two fingers at once, two notes that bend by themselves, how hard a finger presses, a drag in a piano roll that is undone, a face-down card that no screen reader is told, a tap while the app is busy, holding and sliding to confirm, typing with the system's keyboard and a real one, pasting, the PIN pad, the gesture for back, and turning the device. |
| `HeardTest`, `ActionsTest` | The checks of the Accessibility Test Framework on every page, a name and a role for everything that can be used, and what custom actions do. |
| `WatchTest` | A crown that only turns. It only runs on a watch. |
| `PicturesTest` | Pictures of every page. Only when it is asked for: it says how. |

- They need the keyboard of the system to be in English, and the switch for animations on.
- `-Parxenal.catalogue=/where/it/is` builds against another state of the catalogue, such as that of the round this library is at.
- A cutout in landscape: `ArxStage(insetLeft = , insetRight = )`, from `WindowInsets.safeDrawing` as `insetTop` and `insetBottom` are. With the keyboard in
  `insetBottom`, as `safeDrawing` has it, what somebody types into is scrolled to where it can be seen.
- The kit doesn't draw behind the clock of the system, nor set its colour: `enableEdgeToEdge()` goes by the system's light or dark, and not by the skin.
  The demo has an example, `BarsOver`.

## Never tried

An emulator with Android 16 is all that it has run on, a phone and a round watch. So nobody knows of:

- **A real device.** How fast it is, how it feels under a finger, and other versions of Android. The kit starts from Android 8.
- **TalkBack.** The tests read what the system tells it, and do what its actions do. Nobody has listened to it, nor used a switch or voice access.
- **A real rotary crown or bezel.** One click of the emulator's is one step. A real one may send parts of a click, or many at once.
- **Other keyboards, and autofill.** Gboard typed in the emulator. Whether a password manager fills a field in, nobody has seen.
- **A real sensor.** Nothing of what one says was ever handed in, only numbers that somebody made up.
- **Another language.** With English in accents (`en-XA`) every word of the kit changes. Nobody has translated it.
- **From right to left.** Numbers and texts read right there, and nothing is mirrored: a stage is always laid out from left to right.
- **An instrument.** Nobody has played the keys on a device, nor measured how long a note takes to get to the app. No synthesizer has heard the bytes of `Mpe`.
- **A screen that measures how hard a finger presses.** The tests hand in numbers as such a screen would say them. What one really says, and how much it shakes, nobody has seen.
- **An agent.** No surface of A2UI came from one, and no transport was tried. The messages of the cases and of the demo are all there was.
- **A mouse, and an app that answers late.** Tests moved a mouse, a finger and such an app.
- **How much an `ArxMarquee` takes.** It looks at the clock for each picture while it moves, which was measured nowhere.
- **A QR code in front of a camera.**
- **Holding, with TalkBack or Switch Access.** The tests do what the gesture for a long press does.

Labels that are too long are cut with dots, also where somebody has large letters: `demo/pictures` has some at twice the size. Values are drawn smaller instead, and in an `ArxRow` and an `ArxKeyValues` a value that has no room beside its name goes below it, in as many lines as it needs.

**What takes a finger is 48 dp**, however small it is drawn, on a watch as well: a switch of a mixer strip, a day of the week, a star, a handle of a gradient. What comes down beside a small part counts for it, and of two for the nearer one. What another control has stays with that. So parts that lie close to each other get only what is
free around them: the days of a calendar, the letters of the kit's keyboard, the keys of a piano, the steps of a pattern and the parts of a long address are as they are drawn on the sides where they touch. On a tiny screen (the shorter side less than 128 dp) nothing of this is so. An app that wants none of it sets the `minimumTouchTargetSize` of `LocalViewConfiguration` to zero.
