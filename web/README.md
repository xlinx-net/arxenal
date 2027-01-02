# Arxenal for the web

The kit's 157 components for React 19: one stylesheet, seven skins, and one way to use all of them with a dial, a keyboard, a
finger or from another program. What a component is called and what it takes, its sizes, icons and colours, and everything that it
says itself come from `../catalogue`.

It is `@xlinx/arxenal` on npm from the first release on, 0.19.0: [docs/packages.md](../docs/packages.md) has how to add it. From a checkout: `pnpm install` and
`pnpm build` in here, and `"@xlinx/arxenal": "link:<this repository>/web"` in the app.

## Ten lines

```tsx
import { Button, Page, Slider, Stage } from "@xlinx/arxenal";
import "@xlinx/arxenal/styles.css";

export function Lamp({ level, setLevel, save }: { level: number; setLevel: (level: number) => void; save: () => void }) {
  return (
    <Stage skin="paper" width={466} height={466} round page="lamp" app="lamp" title="Lamp">
      <Page title="Lamp">
        <Slider label="Brightness" value={level} unit="%" onChange={setLevel} />
        <Button label="Save" primary onPress={save} />
      </Page>
    </Stage>
  );
}
```

A `Stage` is one screen. Without `width` and `height` it is as wide as what it is in and as high as what is in it. `ref`
gives its `StageCore`: `turn(1)`, `press()`, `back()`, `show((done) => <Toast text="Saved" onClosed={done} />)` and
`registry`.

## A stage is a part of a page

It can be all there is, as on a device, or a panel beside other things of the page. The kit takes it for a part, and that decides what it may do:

- **What opens in it covers the stage, and not the page.** Nothing under it in the stage can be used, and Tab goes around in what is open until it is closed. What is
  beside the stage can still be clicked. A dialog has no `aria-modal`, as that would tell a screen reader that the rest of the page is gone.
- **`wholePage`** says that there is nothing else. Then a dialog says `aria-modal="true"`. Nothing else differs.
- **Its keys are only for what is the kit's.** Something of your own in a page, such as an `<input>`, a `<video controls>` or a `<div tabIndex={0}>`, keeps its arrows, Enter and Space. Only Escape
  still goes back, if yours doesn't take it (`preventDefault()`).
- **The page's focus stays in the stage** when what had it goes, is disabled or closes: it goes to where the dial is. So nobody who uses a keyboard starts again at the top of the page.
- It can be in a shadow root, or in the page of an iframe through a portal. The styles have to be in there too.
- **Sizes go by the text size of the browser**: with 24 pixels in place of 16 all is half as large again. A stage with a `width` and a `height` keeps those, so less fits in it.
- **`partOfPage` is for one control on a stage of its own**, in a page that you draw yourself. A stage that is lower than 128 is a tiny screen otherwise, with a tiny screen's letters. With it only `width` and `height` are the stage's own, and its sizes are those of the screen that the page is on, which is the window: its shorter side by 466. On
  a desk that is large, so say `scale` there, which goes before that. It is never round.
- **Each size of the catalogue is whole pixels**, rounded by itself before anything is worked out from it: a page of 390 has a pad of 18 and a column of 354. That needs CSS's `round()`: Chrome 125, Firefox 118 or Safari 15.4, or later.

## In a scene of your own

For an app that draws the kit's components over something else that takes fingers, and that has its own dial and its own idea of what is selected:

```tsx
<Dial label="Mix" value={mix} letsThrough onChange={setMix} />
<Envelope label="Amp" stages={stages} markedPart={selected} markedPartHeld={turns} />
<ColorPicker label="Living room" hue={hue} emptyMiddle />
tell({ arxenal: catalogueVersion, items: mostItems.card_hand });
```

- **`letsThrough`** of a `Dial`, a `Radial` and a `CardHand`: a finger beside what is drawn is for what lies behind, as if nothing were there. Of a dial its ring is there, also where that is open, and of an endless one all of its circle. What began on it stays with it. The elements around it take no pointer events then
  (`pointer-events: none`), so what is behind gets them from the browser itself. If nothing is, it is a tap beside all controls. All other components fill their box.
- **`markedPart`** and `markedPartHeld` of what has `disabledParts`, by the same names, or `ref.setMarkedPart(part, held)`: this part has the dial's mark. **It is only drawn**, on any stage, also with `dial="none"`: the stage's own focus and what that holds stay, no value is another, you are told nothing, and others can't
  notice it. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, so `x` and `y` of a pad each have theirs. An empty name, or one that isn't there, takes it away. An agent can't say it.
- **`emptyMiddle`** of a `ColorPicker` leaves the middle of its ring to the colour. Without it the name is there only if it has room as a whole, in one line or in two.
- **`catalogueVersion` and `mostItems`** are read from the catalogue when the kit is made. Tell others these, and never a number of your own.
- What of all that is written by the component itself, and what you write, is `writes` in `../catalogue/shown_as.json`, and `names` for what a part is called.

### What you call the parts

```tsx
<Envelope label="Amp" partNames={[{ part: "attack", name: "Anschlag" }, { part: "sustain" }]} />
<MixerStrip label="Drums" onMute={setMute} partNames={[{ part: "mute", name: "Stumm", letter: "M" }]} />
```

- **`partNames`** of the eleven that have `disabledParts`, by the same words, or `ref.setPartNames(names)`, which says all of them anew. A name is written wherever the component writes one, and is what a screen reader and others hear. Ids, and the words that a callback is told, stay.
- **A part with an empty name, or none, isn't written**, for an app that writes the name of what is selected beside the component. Who hears it gets the kit's word all the same. A part that isn't in the list has that, too.
- **Where only a letter stands for a part**, as on the switches of a strip, on the days and before a track, it is the first letter of the name, or `letter`. Say that where two would have the same. It stays where the name is left out, as it says which one that is.
- It goes before the `label` of a stage of an `Envelope` or of a target of an `XyField`, whose part is its id.

## What a page ships

`Stage` knows all seven skins by name, so they are all in a page that has one. If you use one skin, `SkinStage` leaves out the others:

```tsx
import { Button, SkinStage } from "@xlinx/arxenal";
import { paper } from "@xlinx/arxenal/skins/paper";
import "@xlinx/arxenal/base.css"; // Not styles.css, which has the colours of all seven. The stage brings those of its skin, or import skins/paper.css and say `styled`
<SkinStage skin={paper}><Button label="Save" /></SkinStage>
```

| A page with one button, without React | JavaScript | Zipped | CSS | Zipped |
|---|---|---|---|---|
| `Stage` and `styles.css` | 264 kB | 54 kB | 465 kB | 69 kB |
| `SkinStage`, one skin and `base.css` | 107 kB | 35 kB | 267 kB | 42 kB |

Components that you don't import aren't in it. `pnpm weigh` measures that, and `test/weight.test.ts` fails when it grows.

## What the app says, and where something starts

What a person can change has two options:

- **`value` is so.** The screen shows what the app draws, also if that is the same as before. A person's change is shown
  at once and told to `onChange`; if the app doesn't draw it, the old value is back with the next drawing. So an app that
  refuses or limits a value is what the screen shows. An app that asks a server first shows the old value until it knows.
- **`defaultValue` is only a start.** The component keeps what a person sets, and other defaults later change nothing.

**What a finger has goes by the finger until it is up**, for everything that can be dragged, and for the amount of a pad that is held and turned. So an answer for where it was a moment ago takes nothing from under it, and neither does an app that refuses: that is seen once the finger is up. What you say of the other
parts, such as the other end of a `RangeSlider`, counts at once. A dial isn't ahead, as it says one step more and not where: there your word is so at once.

- With `value` it is what you draw then. If you ask a server first, draw what you were told right away, and correct it when the answer comes. Else it goes back to the value of before, and forth again.
- With `defaultValue` and a `ref` (`setValue()` and the like) the last that you said counts, unless you were told of another value since. So you can hand on each answer as it comes, however late: only one to the last of what you were told changes anything.
- In a `ReorderList`, a `GradientField` and a `PianoRoll` all of it waits, as one that goes away would move the others.
- No time is in any of it. For a component of your own: `fingerHas(part)` before each value that a drag sets, `outdated(part)` where a person has changed it, and `if (this.waitsFor(part, () => this.setValue(value))) return;` where the app says it. `useDrag` does the rest.

| Components | The app says | Only a start |
|---|---|---|
| Slider, Fader, Dial, Number, Rating, NoteField | `value` | `defaultValue` |
| RangeSlider | `low`, `high` | `defaultLow`, `defaultHigh` |
| Toggle, Checkbox, Chip, Row | `on` | `defaultOn` |
| Segmented, Radio, Tabs, Wheel, Select | `chosen` | `defaultChosen` |
| Accordion | `open` | `defaultOpen` |
| Calendar | `date` | `defaultDate` |
| TimePicker | `hour`, `minute`, `second` | `defaultHour`, `defaultMinute`, `defaultSecond` |
| ColorPicker | `hue`, `saturation`, `light`, `alpha` | `defaultHue`, `defaultSaturation`, `defaultLight`, `defaultAlpha` |
| Carousel | `chosen` | `defaultChosen` |
| All fields, AlphaSlider, Channels, Swatches, ColorWell | `value` | `defaultValue` |
| Transport | `playing` | `defaultPlaying` |
| NowPlaying | `at` | `defaultAt` |
| DateField, DateRange, DurationField, GradientField | `value` | `defaultValue` |
| Stepper | `value`, `unit` | `defaultValue`, `defaultUnit` |
| TagField | `tags` | `defaultTags` |
| ComboBox, TransferList | `chosen` | `defaultChosen` |
| Tree | `open`, `chosen` | `defaultOpen`, `defaultChosen` |
| LineChart, BarChart | `point` | `defaultPoint` |
| DatePicker | `value` | `defaultValue` |
| Weekdays | `days` | `defaultDays` |
| Pad | `x`, `y` | `defaultX`, `defaultY` |
| ReorderList | `items` | `defaultItems` |
| Pager | `page` | `defaultPage` |
| BottomBar | `chosen` | `defaultChosen` |
| Altimeter | `reference` | `defaultReference` |
| Cell | `on`, `amount` | `defaultOn`, `defaultAmount` |
| CellGrid | `cells` | `defaultCells` |
| Envelope | `stages` | `defaultStages` |
| Waveform | `start`, `end`, `loopFrom`, `loopTo` | `defaultStart`, `defaultEnd`, `defaultLoopFrom`, `defaultLoopTo` |
| Keys, MpeKeys | `octave` | `defaultOctave` |
| StepSequencer | `on`, `length` | `defaultOn`, `defaultLength` |
| PianoRoll | `notes`, `selected`, `zoom`, `view`, `zoomNotes`, `viewNotes` | the same with `default` |
| XyField | `targets` (each with its `value`), `x`, `y` | `defaultTargets`, `defaultX`, `defaultY` |
| XyzSurface | `mode`, `faders` | `defaultMode`, `defaultFaders` |
| CardHand | `picked` | `defaultPicked` |
| ScaleChooser | `root`, `mode` | `defaultRoot`, `defaultMode` |
| MixerStrip | `level`, `pan`, `mute`, `solo`, `arm` | `defaultLevel`, `defaultPan`, `defaultMute`, `defaultSolo`, `defaultArm` |
| Transport, besides `playing` | `record`, `loop`, `metronome`, `tempo`, `loopFrom`, `loopTo` | the same with `default` |

**The last thing that a callback is told is who did it**: `onChange={(value, by) => ...}`, where `by` is `"hand"` (a finger, a key, the dial, a screen reader) or `"program"`
(the registry). A callback that is told nothing, such as `onPress`, isn't told that either.

**A callback may do anything**: close what it is in, open a dialog, disable or remove its own component, or go to another page. What the kit does after it goes by what
is so then. What is gone tells nobody anything, but for `onClosed` and the end of a note, a touch or a hold that you were told of.

- Where something comes after a callback (a spring, a pad that is let go of, the button of a toast) the kit asks React to draw first, with `flushSync`. If you do such a thing *while an effect of yours
  runs*, such as `stage.operate(...)` in a `useEffect`, React can't, and writes "flushSync was called from inside a lifecycle method" to the console in development. It is done all the same.
  Do it in an event or in a `queueMicrotask()`, and there is no warning. Setting something through a `ref` in an effect gives none.

**Options are taken together.** Another `value` with another `pickup`, `min` or `scale` in the same drawing means what it would have meant from the start, and isn't told to `onChange`.

`onChange` is only for what a person or another program did. What is set through a `ref` (`setValue()`, `setOn()`, `setAt()`) lasts where the
app leaves the value to the component; with `value` the app's word goes first. `ColorPicker` tells the colour and its parts:
`onChange={(rgb, hue, saturation, light, alpha) => ...}`, always those of HSL, and `onRgba` the number with its alpha channel.
`CodeField` tells each box, `onChange={(text, valid) => ...}`, and its `value` takes half a code: `12`, or `1-3` with an empty box between. After
`wrong()` its boxes are empty, and an app that still says the same code means nothing by it.

- **What nobody touched comes back as you gave it.** `<TimePicker minute={57} step={5} />` shows 55 and says 57 to others, and
  turning the hour tells 57. The first step down from there is 55.
- **A time has seconds only if you give it some.** `<TimePicker second={30} onTime={(hour, minute, second) => ...} />` has a third wheel. Without `second`, or with null, there is none and `onTime` isn't called, so nobody sees a time without the seconds that it has. `onChange` has the hour and the minute as
  before, and comes first where one of these is another.
- **Of two records for the same thing the first counts**: two cells of a `CellGrid` in one place, or two steps of a `StepSequencer`.
- **An empty list is as one that is left out**: an `Envelope` without `stages` has the four of an ordinary one.
- **A value stays in its range.** `at={215.4}` of 215 seconds is the end.
- **A `date` that isn't one**, such as `""` from an empty field, is no day: none is chosen until a person does. One that
  doesn't exist, such as `2026-02-30`, is the nearest that does.
- **What was closed comes back when it says something else.** An `Alert`, `Toast`, `Dialog` or `Hint` that you still draw is
  there again with another title or text (for a toast, another action too), and not with the same. For the same words twice
  give it another `key`. A `Sheet`, `Popover` or `Chooser` is a place and no message: draw it anew.

**Things are known by their `id`, or else by their label, and never by their number.** When rows come or go above it, a
`List` stays on its row; so do a `Wheel`, a `Carousel`, the focus in anything with choices, and what `defaultChosen` started.
If what the dial was on is gone, it stays at the number, or at the last one. If a choice is gone that the component kept itself, none is
chosen; a wheel stays at the number, as something is always in its middle. `defaultChosen` counts once there is something to choose from. So
give an `id` to whatever changes its label. With `chosen` the app says a number, and that counts for what it draws with it.

A `List`'s `focused` is where it goes when that changes, as nobody tells an app where a list was turned to. Other options,
such as a label or the value of a `Progress`, keep what a `ref` set until the app gives another one.

`List` takes its rows as `items`, `Wheel` too, and `marked` of a calendar can be a list of days. As functions (`item`, `marked`) what
they answer is data as well: other answers are shown
and told to the registry. For rows of thousands keep the function the same with `useCallback`, as each new one is asked for
all rows, to see where they are now.

**What shows no label** can have an `aria-label`: `<Slider aria-label="Light" icon="sun" />`. It isn't drawn, and is what a screen reader and others call it.

## Ranges: scales, marks and words

```tsx
<Dial label="Cutoff" min={20} max={20000} scale="log" unit="Hz" value={hz} onChange={setHz} resetTo={1000} />
<Fader label="Volume" min={-60} max={6} scale={[{ at: 0, value: -60 }, { at: 0.8, value: 0 }, { at: 1, value: 6 }]}
  marks={[{ value: 0, word: "0 dB" }]} unit="dB" step={0.1} fill="start" />
<Number label="Wave" max={2} says={(value) => ["Sine", "Saw", "Square"][value] ?? ""} />
```

`Slider`, `Fader`, `Dial` and `Number` have all of these.

- **`scale`** is `even`, `log`, or points. It has whole `steps`, 200 if you don't say, and the dial goes by those. Others get `steps` and `at` in place of `step`, and can set either
  `value` or `at`. `ref.at()` and `ref.setAt()` are the same for an app.
- **A value is taken as it is, also between two steps**: 440 stays 440, and `at` is the step nearest to it. Only turning and a finger go by steps. It is written
  as exactly as it takes to tell it from its neighbours: 20.7 Hz, and 8148 Hz.
- **The dial stops on a mark**: one more step in the same direction goes on. No time is in that.
- **`says`** writes something else in place of a number. An empty text is the number. Others get it as well.
- **`fill` and `fillFrom`** say where the fill begins: at 0, at the start, at a value, or nowhere.
- **The step of a mark has the mark's very value**, 1000 and not 990.9. A number that isn't one (`NaN`, `Infinity`) changes nothing.
- **`resetTo`** is what `ref.reset()` and others put it back to, with a scale also between two steps. The catalogue calls it `default_value`, but `defaultValue` is React's word for a start.
- **An `endless` dial** has no ends to its ring. A finger that is put on it changes nothing, and turns it from there.
- **`sprung`** (fader and dial): back to exactly `resetTo`, or else 0, when a hand lets go, also where no step is. A turn from between two steps goes to the next one on that side. What others set stays.
- **`passing`** says that a value is of the moment, such as how far a song is. Others see that, so who keeps how a page is leaves it out. A spring says it by itself. `Toggle`, `Checkbox` and `Chip` have it too.
- **`pickup`** is where a control in somebody's hand is that can't move by itself. `ref.controlAt(x)` says the same from code. **`takesHold`** says from when on it has the value:
  - `"pickup"`, as without it: once it has reached the value or gone past it. Until then where it is is shown and said, and it changes nothing. A finger that drags the cap is such a hand too, and a tap isn't.
  - `"jump"`: at once, and the value goes to where it is.
  - `"scaled"`: at once, and the value goes by a share of the way that is left on that side, so it never jumps. Once the control was at an end the two are together.

  At once means that a hand has moved it 0.02 of its way from where it was when it last held nothing, and never a time. The first place that you say isn't a hand. With the last two nothing shows where it is, and a finger drags the value.
  What is disabled, hidden or covered, by itself or with what it is in, isn't changed by it, and it has to be moved again after that. `MixerStrip` has `takesHold` for its level. If another value comes together with another `pickup`, the
  control stands there and hasn't gone past anything. In code that is `ref.setValueAndControl(40, 60)`. A `Fader` tells `onControl` where a finger left the hollow cap before it had reached the value. `<Envelope pickup={{ release: 400 }}>` has one for each stage.
  **What a finger drags is settled when it comes down**, the hollow cap or the value, until it lifts. A control that comes to the step on which a value lies has it, and leaves it as it is: 440 stays 440, and nobody is told.
- **`mustReach`** says that a jump would do harm, as with a heater. Then a control in the hand has to reach the value, whatever `takesHold` says, and others get `takes_hold: "pickup"` in the document for theirs. `Stepper` and the level of a `MixerStrip` have it, too.
- **`value={null}` is one that nobody knows**, for `Slider`, `Fader`, `Dial`, `Number`, `Stepper` and the `level` of a `MixerStrip`, and so is `on={null}` of a `Toggle`: such as that of a machine that hasn't answered yet. That isn't 0 and not off, and not `undefined` either, which is no
  `value` at all. A first value that isn't a number is one too; later such a one changes nothing. It shows as `--`, with nothing lit and nothing to take hold of. Who says where to can set it: others, a finger on its way, `reset()`. Who only says one step more, or the other way, does nothing: a turn, a plus, a
  press on a toggle. Others get `value: null`, and a toggle without `on` in the document (`on: null` in `list()`). A stepper's unit can be changed all the same, and `onChange` gets null then. To a screen reader such a toggle is no switch, as that would be off, but a button called "Pump: not known". `ref.known()`,
  `ref.setUnknown()` and `ref.reads()`.
- **`resetTo` is also on `Toggle`, `Checkbox`, `Chip`** (on or not) **and `Segmented`, `Radio`, `Wheel`** (the id of a choice). `ref.reset()` does it as a person would, so it is told.
- **`length` of a `Fader` is in pixels, as is every size that you say**: `width`, `height`, `size`. Only what the kit chooses itself follows the screen's scale, and a `length` of 0 is that. For a length that does too, say `length={240 * useStage().metrics.scale}`.
- `<Fader showsWords={false}>` draws the lines of its marks without their words. Others still get those.

`stage.answer(id, operation, key)` is `operate()` with where it led: `{ result: "done", at: 113, mark: { at: 113, word: "1 kHz" } }`.

## Words for each part, and places in place of values

For an app that draws somebody else's controls and doesn't know what their values are, such as a remote control: it has a place, "step 89 of 200", and words for it, "5 ms".

```tsx
<Envelope label="Amp" stages={[
  { id: "attack", place: at / 200, steps: 200, level: 1, fixed: true, timeSays: [{ value: at / 200, text: "5 ms" }] },
  { id: "sustain", level: 0.7, levelSays: [{ value: 0.7, text: "-3 dB" }] },
]} onChange={(stage, part, value) => send(stage, part, value)} />
<XyField label="Filter" canChoose={false} targets={[
  { label: "Cutoff", value: 0.6, max: 1, scale: "even", steps: 200, says: [{ value: 0.6, text: "1.3 kHz" }] },
  { label: "Peak", value: 3, min: -20, max: 20, unit: "dB" },
]} />
```

- **Words of an app's own** are `timeSays` and `levelSays` of a stage, `says` of a target of an `XyField`, `lowSays` and `highSays` of a `RangeSlider`, `levelSays` and `panSays` of a `MixerStrip`, `tempoSays` of a `Transport`, and `amountSays` of a `Cell`, which draws a bar, so that others and who hears it get them: a list of values with their words, or a function. They stand in
  place of the kit's number, on the screen, for a screen reader and for others.
- **Words belong to the value that they name.** So once a hand has moved something nothing is written for it until you have words for where it is now: not the old ones, and no number that may be wrong. No time is in that, and words that come too late are for nothing. Write the value that they are for into
  them, and not the one that you draw. A screen reader hears "not known" meanwhile, and others get `says: ""`. Without the option, or with `null`, the kit writes its number; an empty list means that there are no words yet.
- `Slider`, `Fader`, `Dial` and `Number` write a number for what `says` doesn't have. With `onlySays` they do as above.
- Each can be said from code as well: `ref.setTimeSays("attack", says)`, `ref.setLowSays(says)`, `ref.setSays(target, says)` of a field, `ref.setSays(says, true)` of a slider, where the second is `onlySays`.
- `RangeSlider` says which end is which where one has no words now: "to 3.6 kHz". Those are words of their own, `only_from` and `only_to`, for another language.
- **`place` of a stage** is how long it is as a share of its longest, with whole `steps` of its own (200 if you don't say), in place of a `time` in ms. `onChange` calls the part `"place"`, and `defaultPlace` is what `ref.reset()` puts it back to. Without `timeSays` it is written in percent. Marks for it are
  in `ranges`: `ranges={{ attack: { marks: [{ at: 100 }] } }}`. **`levelSteps`** are the whole steps of its level. Without them that goes by hundredths, and a dial would pass by the steps of an app that has 128, or do nothing on every other turn for one that has 7.
- **`panMin`, `panMax`, `panStep` and `panMiddle`** of a `MixerStrip`: -1 to 1 by 0.01, -64 to 63, or 0 to 127 with 64 in the middle.
- **`levelSteps`** makes its level a place from `min` to `max`, with so many even steps, no dB and no mark at 0.
- **`tempoUnit`** of a `Transport` and **`levelUnit`** of a `MixerStrip` are written, read out and told as you give them: `"BPM"`, `"dBFS"`, and `""` for none. Left out, or null, it is the kit's own. Only what is written changes: a tempo is quarters in a minute all the same, and a scale one of dB.
- Words for a value beyond an end are for that end, as the value itself is.
- Without `tempoSays` a tempo is 1 at least, whatever `slowest` says. With them it may begin anywhere, also at 0.
- With `tempoSays` nobody is told that the tempo is in bpm, and a `position` doesn't show how long it took. Leave `clock` out if your number isn't in bpm, as tapping counts in that.
- **For two ranges of an app take an `XyField` with `canChoose={false}`**, as each of its ways has ends, steps, a unit and words. A `Pad` has one step and one unit for both.

In the demo that is "Remote", with a switch for whether the app answers.

## Lines, holes and readings

```tsx
<Sparkline label="Wind" values={[3, 4, null, 5, 6]} />
<LineChart label="Heat" unit="°" points={days} series={[{ label: "Inside", values: inside, step: 0.5 }, { label: "Outside", values: outside }]} />
<Reading label="Room" value={21.5} step={0.5} unit="°C" past={lately} leastStep={0.1} />
<Marquee text={news} moves={!stopped} />
```

- **`null` in a chart is a hole**: nobody knew the value then. No line goes through it, it is in no scale, and a value alone between two is a dot. The dial goes to it as to any point, and it says that it isn't known. If the last one is a hole, nobody knows how it is now, and
  what is said of the line says that.
- **`leastStep` is the smallest step of the values themselves**, such as 0.1 of a thermometer. Then a line never spans less than ten of these, so 21.0 to 21.1 looks as still as it is. It is never guessed, and without it the line fills its height.
- **`series` of a `LineChart` are several lines**, at most four that differ in how they are drawn. The points then only say what the values stand for. Each line has a colour, breaks and dots of its own, and stands below with its value at the point that the chart is on. `ownScales` gives each its own
  scale, such as for °C beside %, without numbers beside them. To others and to a screen reader it is one list of points, each with all values.
- **A `Reading` is a value that somebody else says**: a number, a `text` or null, with a name and a unit. Others get it as `kind: "reading"` and can do nothing with it, and neither the dial nor Tab stops there. Its `past` is drawn, the newest that fit, and read out, and others don't get it. The line goes below where
  it has no room beside the words.
- **The words of a `Marquee` go by only while they are too long for their place.** They stand still, cut, if the app says `moves={false}`, if a person wants less motion, or with a skin that has none. A screen reader has all of them, once, and they never change as they move. Where they are follows
  from the Stage's `clock`, or one of your own in `clock` or `at`, and nothing follows from that. **If they are shown for more than five seconds beside other things, give people a button that stops them** (WCAG 2.2.2): that is `moves`.
- `summaryOf`, `spanOf`, `piecesOf`, `newest` and `strokes` in `src/series.ts` are the arithmetic of it, for whoever works on the kit.

## Disabled

**What is in something disabled is disabled with it**: `<Card disabled whyDisabled="Locked">` or a whole `Page`. Others get the same reason. What is disabled by itself keeps its own, and stays so when the card can be used again. What a hand has in there it lets go of at once. What lies over the page, such as a
dialog or a toast that is written inside of the card, can still be used, and so is a `Reading` as true as before. The nearest reason counts: one that is disabled by itself and says nothing has that of the card.

**One part can be disabled while the others aren't**, in what is several controls together: `Envelope`, `Pad`, `RangeSlider`, `MixerStrip`, `Transport`, `Cell`, `TimePicker`, `Weekdays`, `Channels`, `ColorPicker` and `XyField`.

```tsx
<Transport tempo={120} onTempo={setTempo} disabledParts={following ? [{ part: "tempo", why: "Follows the clock" }] : []} />
```

- It is pale, the dial and Tab pass it by, neither a finger nor others change it (`no_effect`), and you still can. `why` is for others and for a screen reader, and isn't drawn.
- **A part has the component's own word**: what its id ends with, such as `attack`, `attack-level`, `low`, `y`, `tempo`, `loop-from`, `mute`, `amount`, `minute`, `sunday`, `hue`. For a `Cell` that is switched it is `on`, and for an `XyField` the id of a target, on whichever axis it is. Any other counts for nothing.
- **Where one gesture is for two values, only the one that can be changed goes**: a pad up and down and not to the side, the end of a stage to another level and not to another time. A press begins with the first that can. A whole colour that would change a part that can't be changed is refused.
- **A pad that is only held (`momentary`) can't be pressed or held while `on` is one of these**, by nobody. "Tap" beside a tempo goes with that, and has no name of its own.
- What a hand has and becomes one of these it lets go of, and what you have said of it meanwhile is so at once. A finger that had two goes on with the other one. One that has nothing left does nothing until it comes down anew. `ref.setDisabledParts(parts)` says it from code. For a component of your own: `off(part)`, `sayOff(part)` in what you describe, `canUse(stop)`, `partInHand()`, and `Paired` or `Parted`, which do most of it. `data-arx-off` makes an element pale.

## Lit pads

`Cell` is one, `CellGrid` rows and columns of them. A press switches it. **While it is held, turning changes its amount, and then letting go doesn't switch it.** That goes by what was done
meanwhile, and never by how long it took. Several fingers can each hold one; the dial is for the last. With a keyboard hold Space and use the arrows. For who can't hold and turn, each amount is
a range of its own for a screen reader and for others.

- `CellGrid`: `gap={{ column: 21, row: 9 }}` in pixels, `cellId={(row, column) => ...}` for the ids that others get, `showsNames={false}`, and `most={1200} unit="ct"` for what an amount
  of 1 is. The wheel of a mouse changes the pad that it holds.
- `<Cell momentary onPress={...} onHold={...} />` is a pad that is only pressed: no switch and no amount. To others it is an action that says whether it is held.
- `ref.useHold()` says that a hold was for something else, such as a fader that was moved meanwhile. Letting go neither switches nor presses it then.
- `amountMarks`, `amountResetTo` (with `ref.resetAmount()` on a `Cell`) and `amountEnding`, for what the id of an amount ends with.
- `width` and `height` on a `Cell`, `width` on a `Chip`, and `gap` on a `StepSequencer`.
- `size` is on `StepSequencer` and `Chip` too, and `<Radio look="buttons" />` is a button for each choice, with `size`, `gap`, `across`, or `places` for each, as on a panel.

## Sound and MIDI

```tsx
<Keys label="Keys" from={48} to={72} held={sounding} onNote={(note, velocity, on) => synth.play(note, velocity, on)} computerKeys />
<Transport defaultPlaying={false} tempo={tempo} onTempo={setTempo} clock={() => performance.now()} position={ticks} />
```

- **A note is an event, and goes straight to the app.** `onNote` is called in the event of the finger. No note is in the registry, so none waits for anybody and others can't play. They get
  the octave.
- **Each note that began ends once**: when the finger is up, slides on, or is taken away by the page, and when the keys are disabled, hidden, covered or gone.
- Several fingers play, and a slide goes from key to key. `byPlace`: further down is louder. A computer has no velocity for its keys, so those play with `velocity`.
- `computerKeys`: A to K are the white keys and those above them the black ones, by where they are and not by their letters. Not while somebody types, and not with Cmd, Ctrl or Alt.
- **Without `Keys` on the page** `computerKeys({ onNote, first })` is the same as something to wire yourself. It listens to nothing: hand it the `keydown` and `keyup` that you mean, and call its
  `release()` when your window loses the focus.
- `StereoMeter` has lamps for clipping only with `clip`.
- `Envelope`: `ranges={{ attack: { longest: 2000 } }}` for a stage with times of its own, and `picture` for one that is only looked at.
- **Nothing here keeps time.** A playhead, a level, a peak that stays for a while, a queued clip and a position are where the app says. Tapping a tempo uses the app's `clock`; without one
  there is no button for it.
- **`PianoRoll` is an editor.** A drag takes a note by its middle or either end, `velocities` is a lane for how hard each is, `loopFrom` and `loopTo` show what is played again, and `snap={1 / 3}` is for triplets. With
  `tools` there are buttons to select several, to split, to remove and to come closer. `onChange` tells each step. **`onEdit` tells what a hand did until it let go, once**: `{ ids, before, after }`. To undo it put
  back what was `before`, by the ids. An app that takes no `onChange` hears of no edit.
- With `tools` others get no ranges for each note, as there may be hundreds. They name notes: `{ op: "invoke", option: "note-1 note-4: at +0.5, velocity 90" }` on `<id>-change`, and `-split`, `-remove` and `-add`. All that are
  named are changed, or none.
- `ClipGrid` only asks. A clip plays when the app says so.
- `Envelope`, `Waveform`, `PianoRoll` and `StepSequencer` tell which part changed. A note that somebody shortens to nothing goes when it is let go of.
- **`learning`** on any control marks it as waiting to be assigned. It works as before. `ref.assign("CC 74")` ends it, and so does the app's next drawing without it.

**The kit never opens Web MIDI**, as that asks a person for something. An app does, when somebody wants it:

```tsx
const fader = useRef<FaderHandle>(null);
const log = useRef<MidiMonitorHandle>(null);
async function listen() {
  const access = await navigator.requestMIDIAccess();
  for (const input of access.inputs.values()) {
    input.onmidimessage = ({ data }) => {
      const [status = 0, number = 0, value = 0] = data ?? [];
      if (status >> 4 === 0xb && number === 7) {
        fader.current?.controlAt((value / 127) * 100); // It has to catch up first
        log.current?.add({ kind: "control", channel: (status & 15) + 1, number, value });
      }
    };
  }
}
```

## Several fingers

```tsx
<MpeKeys label="Keybed" onStart={(note) => synth.start(note)} onMove={(note) => synth.move(note)} onEnd={(note) => synth.end(note)} />
<XyzSurface label="Pads" pads={[{ label: "Kick", note: 36 }]} onStart={...} onEnd={...} />
<XyField label="Timbre" defaultTargets={[{ label: "Cutoff", min: 20, max: 20000, scale: "log" }, { label: "Drive" }]} onChange={(target, value) => ...} />
```

- **Each pointer is a finger of its own** until it is up or taken away, by the browser's `pointerId`. `MpeKeys` gives each a note, a channel, a bend and a slide; it stays the note that it began as. `XyzSurface`
  has pads, faders, drums or nothing on it, and each touch stays that of the pad on which it came down. The dial plays one too, as finger -2.
- **`pressure` is `null` where nobody knows it, and that isn't 0.** A browser doesn't say whether it measures one: a mouse and many screens always say 0.5, some 0 or 1. So a mouse is never known. For a finger or a pen it is known from
  the first other number on, for that kind of pointer on that component. The very first touch on a screen that does measure can say `null` if it happens to be exactly one of those three. `Pressures` is that rule, for a surface of your own.
- `speed` is always `null` and `lift` 64, as no browser says how fast a finger comes down. Notes then have `velocity`.
- What sounds, or is touched, ends once, also when the component is taken away. That is told as soon as React has taken it away, so don't count on its `ref` there.
- `mpe` in `@xlinx/arxenal/music` has the zones, the bytes and the channels of MIDI Polyphonic Expression: `mpe.bend(note.channel, note.bend, 48)`. The kit sends nothing.
- `ref.fingerDown({ id, x, y, pressure })`, `fingerMove` and `fingerUp` are for fingers from somewhere else, such as a pad on a cable.
- In an `XyField` **the value is the truth**: with another target on an axis the puck goes to where that one is. Choosing what the other axis has swaps them.
- `NoteLanes` shows notes that come down on the `Keys` or `MpeKeys` below it. Give both the same `from`, `to` and `octave`, and it the `time`.

## Playing cards

```tsx
import { deck, shuffle } from "@xlinx/arxenal/decks";

const cards = shuffle(deck(), seed); // The same order on every platform for the same seed
<CardPile label="Stock" count={cards.length} onPress={draw} />
<CardHand label="Hand" cards={hand} onPlay={(id) => play(id)} />
```

- A card is `"QH"`, `"10S"`, `"JOKER"` or `"JOKER-RED"`. Its name is made of words, so it can be in another language.
- **What lies face down is told to nobody.** It isn't in the page: no text, no attribute, no name, no shape. It isn't in the registry either. But you gave it to the component, so it is in the memory of the page, and somebody who opens the
  developer tools of a browser can find it. **In a game against others don't send a card to a page that may not know it.** `<PlayingCard card="AS" faceUp={false} />` draws the back whatever is on the other side, and `CardPile` needs no `top` for it.
  `<PlayingCard faceUp={false} />` and `{ faceUp: false }` in a hand are cards that you don't know yourself: they have the same back, and are called "a card, face down" as well. An empty `CardPile` is a place, whichever way it lies.
- Give cards ids that don't say which they are. Left out, they get some, and keep them.
- Nothing moves by itself: a press asks, and the app says what is so by then. There is no table, as that is a layout, and its rules are the app's. The seed comes from the app as well, and 32 bits are for a game among friends.

## Does it fit?

Whether the names of a choice are seen whole in a `Segmented`, a `BottomBar`, `Tabs`, a `Radio` or a `Wheel`, before one is made. Never go by the number of letters: an `i` is much narrower than a `W`.

```tsx
const beside = useFits("segmented", { choices }, { width: 280 });   // Inside of a <Stage>
return beside ? <Segmented choices={choices} width={280} ... /> : <Row label="Mode" value={now} ... />;

fits(stage, "radio", { choices }, { width: 280, height: 200 });      // Once, with a stage's `ref`
mostItems.segmented; // 7: with more a finger has no room for each
noneSince.segmented; // 4, the round. What isn't in it always shows one as chosen, as a `wheel` does
```

- The names are the catalogue's: `segmented`, `bottom_bar`, `tabs`, `radio`, `wheel`. It takes the options that the component would get. Without a `width`, or with 0, it is as wide as a column of the page. `height` is for a `radio` that has to be seen as a whole, as a list and not with `look="buttons"`.
- **It goes by the component's own layout**: `src/core/fits.ts` works out what is around the words, and the component writes those numbers where its styles read them. Names are measured in the page, in the font, the skin and the sizes of the stage. Nothing is made, and nothing stays there.
- **It goes by whole pixels**, as the catalogue does, so of a name that has less than a pixel to spare it may say no. With a yes nothing is cut.
- **`Tabs` that don't fit** are whole all the same and move sideways, so you may draw them with a no.
- **Ask again when the options, the room, the skin or the sizes are others, and once a font has come.** Until a web font is there the page draws and measures with the one before it in `--arx-font`, and names are wider or narrower in that. `useFits` asks again by itself, by `loadingdone` of `document.fonts`, and draws only if the answer is another
  one. With `fits` wait for `document.fonts.ready`, and listen to that event if more fonts may come.
- **It needs no stage** (301): `fits(sizedAs({ skin: paper, width: 466, height: 466, round: true }), "tabs", { choices })` asks for a screen that isn't there yet, or isn't this one. `sizedAs` takes what a `Stage` takes about its size, `text` for how much larger letters are, which is what the person has set in this browser if you leave it out, and
  for a `partOfPage` the shorter side of its `screen`. Names are measured in the letters of the page then, so set `--arx-font` where the page has it, and not only on a stage. In a worker, where there is no page, hand in your own `measure`.
- **Where nobody can measure**, on a server or in a stage that isn't drawn (`display: none`), each letter counts as 0.56 of the size. The first drawing in the page asks properly.
- Who has measured the names hands that in: `fits(stage, name, options, room, (texts, face) => widths)`, with `face` as `"small"`, `"text"` or `"title"`. So all cases of `../catalogue/cases/fits.json` come out, whatever font is there.

## A component of your own

It is in the registry, the dial reaches it, and it looks like the rest. All that it takes is exported. `demo/own.tsx` has two whole ones, and `test/own.test.tsx` holds them to it.

```tsx
class PatternModel extends Control<PatternOptions> {
  wants() { return idOr(this.options.id, this.options.label, "pattern"); } // The start of its ids
  suffixes() { return this.steps().map((n) => `-${n}`); }                  // One for each thing that it offers
  stops() { return this.options.count; }                                  // Where the dial stops
  activate(stop: number) { this.put(stop + 1); }                          // A press there
  describe() { return this.steps().map((n) => this.toggle(this.isOn(n), { id: `${this.id()}-${n}`, label: `Step ${n}` })); }
  perform(id: string, operation: Operation) { ... }                       // What others can do
}
export const Pattern = define<PatternOptions, PatternModel, PatternModel>("pattern", PatternModel, PatternView, defaults, { on: "defaultOn" });
```

- Change a value in one place, then `this.changed()`, and tell the app last.
- The last argument of `define` says which options a person changes too, and what their starts are called.
- In the view, `rootProps(model)`, `model.stopRef(i)`, `model.tabIndex(i)` and `pressProps(model, ...)` are what the stage needs, and `data-arx-mark={model.dialMark(i)}` shows the focus.
  Colours are the custom properties of the skin, such as `--arx-primary-solid` and `--arx-primary-solid-ink`.
- **Tell the app with `this.tell(this.options.onChange, value)`**, which adds who did it and is silent once your component is gone. The end of something that it was told of goes by `tellEnd()`, which isn't. With `tellFirst()` what the app does because of it is drawn before you
  go on. Look then whether you still can: `this.usable()`.
- For one of several extend `Choosing` or `Listed`, which others get as a `choice`. A `this.list(...)` of your own needs `sets: true` for that. `Pickup` is a control in the hand beside a value.
- `enabled()` and `usable()` know what your component is in. `lost()` is called when it can't be used any more, and `covered()` when something opened over it; `canFollow()` says whether a control in the hand counts now.
- What belongs to one component (`isGroup()`) has the same `together` for others.
- **For marks that somebody else gives** take `markedPart` and `markedPartHeld` into your options, say in `hasPart(part)` which parts there are, and in `placeFor(part)` which stop's mark is that part's. Then `dialMark(i)` does it. `Parted` has both already, and `partMark(part)` is for what has no stop of its own.
- **For parts with names of the app's** take `partNames` into your options: `heardPart(part, word)` is what others hear, `writtenPart(part, word)` what is written, and `letterFor(part, letter)` a letter for it. The second is the kit's or your own word each time.
- **When a person is done with it**: `comeTo()` is called when the focus comes to it or to something in it, `goneFrom()` once it is in none of that any more, and `enterKey()` for Enter, which is a press unless you give true. `this.begun` remembers what was there: `begun.at(text)` in the first, `begun.is(text, this.isByHand())` in
  `changed()`, and `begun.other()` in the second. What a person changes goes into `this.byHand(() => ...)`. `Field` does all of that for its own.
- **For a number extend `Ranged`** and draw a `RangeInput`: scale, marks, words, holding and the reset come with it. For several values in one there is `Parted`.
- Children, dragging and what covers a page work as for the kit's own: `useDrag` calls `touch()`.

## Fields

```tsx
<Ipv4Field label="Address" kind="host" prefix={24} value={address} onChange={(text, valid) => ...}
  required changed={address !== saved} now={elsewhere} />
<SecretField label="Password" onDone={connect} />
<Stage reasons={{ required: "Fehlt", not_private: "Nicht privat" }}>...</Stage>
```

- **What a field takes, others and the dial get too**, and all by the same rules. `whyNot()` says why it won't do as it is, and
  `whyNot(text)` why a text isn't a value for it: `{ id, words }`, or null. The ids are those of `reasonWords`; other words for them go
  to the Stage as `reasons`. What is only missing is said quietly. What is wrong has a frame.
- **A field shows what the app says, valid or not**, and says why it won't do. What one of parts can't show, such as half an address, leaves
  what it had. `setValue()` and others are refused.
- **A text is a real `<input>`**, with the system's keyboard, selection and autofill. `Enter` says that it is done. While the dial is on one
  of its letters, those are shown over it, and typing brings the input back.
- **`onDone` says that a person is done**, for `Ipv4Field`, `Ipv6Field`, `CidrField`, `MacField`, `HostField`, `PortField`, `ColorField`, `DateField`, `TimeField`, `DurationField`, `DatePicker`, `Calendar` and `ColorWell`, and since the eighteenth round for `PrefixField`, `MaskField`, `HexField`, `DateRange`, `NoteField` and `ScaleChooser`. 192.168.1.16 on the way to 192.168.2.16 is another device's address, so who sends it somewhere waits for that.
  - **Enter** says it while something in the field is held, also if the value is no other, and lets go. What is typed into is held. While nothing is, Enter is a press.
  - **Going elsewhere** says it if the value is another than when they came, or than what you have said since: to another component, to something of yours outside of the stage, or to nothing. Not when another window gets the keys, as they are still there then.
  - **What is only half typed is given to nobody** (328): a mask, and a year of fewer than four digits, are seen while they are typed, and until they are whole the field has the value from before. Enter says "Not complete" then, and the part stays held.
  - A `ColorWell` says it when its picker closes, however that is, and what another program gives as a whole is done as well.
  - Never by time, not when a part lets go or a day is tapped, not with a value that won't do, and not when the field is disabled, hidden, covered or gone.
  - `onChange` is told each step as before, and first. `onDone` has what that has, without `valid`.
  - A `TextField`, a `SecretField` and a `SearchField` say it by Enter and the keyboard's own key, and never because somebody went to the next field.
- **A value, none, and what nobody knows are three things** (290 to 294), in every field but `TagField` and `GradientField`:

  | | A value | None | Nobody knows |
  | --- | --- | --- | --- |
  | `value` | A text or a number | `""`, also where it is a number otherwise | `null` |
  | By a `ref` | `known()` | `known()` and `isEmpty()` | Neither. `value()` is `""` for a text and `null` for a number |
  | In the box | The value | Hyphens, or the prompt | `--` |
  | `whyNot()` | What is wrong with it | `required`, if there has to be something | `not_known`, always |

  **`allowEmpty` says whether there may be none**, and nothing else does. With it a cross stands at the end of the box as long as there is something: a tap or a press there says none at once, with `onChange` and `onDone`. Its room stays, so nothing moves. `required` counts first, as the mark of a form. Fields for text and for a code could always be empty: without `allowEmpty`
  they are as they were, with `false` there has to be something, and with `true` they have the cross. What nobody knows is never given over by Enter or by leaving, and a turn does nothing; what is typed, given by others or set by you sets it.
- **`valid` in a callback is what `isValid()` says** (316), so it is true for none where there may be none.
- **The dial comes to the cross, and to the eye of a password, only if somebody goes there** (310). With a shorter text it is on the last letter that there is, whoever said that text. Who is on the cross stays on it, and is on the last part once it goes.
- **`ColorWell`, `DatePicker` and `Calendar` take the same words** (319, 320): `allowEmpty`, `""`, `null`, and `known()`, `isEmpty()`, `setUnknown()`, `clear()` and `setAllowEmpty()` of a `ref`.

  ```tsx
  <Calendar label="Booked" date={day} allowEmpty first={today} today={today} onChange={setDay} />
  ```

  The place that says none is at the end of the row, below the wheels, and in the last row of the month, where no day ever is. There is no `required`: without `allowEmpty` the empty text is as nothing said, and they have a value of their own then, black or `today`. While there is none a hand begins with that as well, and nobody is told before it sets something. What nobody knows no step changes: a tap on a day, a
  colour set in the picker, others and you say what it is. `value()` is `""` for both. `date()` of a calendar is the day that a hand begins with then.
- **A `Calendar` has `first` and `last`** (322). Those beyond are faint and can't be chosen, others don't get them, and a hand stays at the ends. None of the kit knows what day it is, so say `today`.
- **The years of a `DatePicker` go by `first` and `last`, and never by its value** (321): 1900 to 2099 without them.
- **A `DurationField` goes in steps** with `step`, in seconds (323): `step={300}` is every five minutes, and has no part for seconds. So many have to go into a minute, or so many minutes into an hour: `isStep()` of `/dates` says whether. Any other is as 1. A length between two steps is shown and won't do.
- **`PortField`, `PrefixField`, `DurationField` and `NoteField` tell a plain number**, unless you say `allowEmpty`: then `onChange` and `onDone` have `number | ""`, and TypeScript says so.
- **`holdValue(text)` of a `ref` is what `value` is**: also one that won't do is in the field then, and it says why. What it can't show at all, such as note 100000, leaves what was there, and one that is made with that begins as without a value. `setValue()` refuses both.
- **`TimeField` takes a time of a day as one value**, `06:45` or `06:45:30`, always from 00:00 to 23:59:59. `TimePicker` has the same as wheels. Seconds never come or go by a hand or a paste, and `step={1}` asks for them. `first` and `last` are of one day: a night from 22:00 to 06:00 is two fields. `twelve` is the person's, and changes nothing that you get.
- **`UnseenField` is for a text that isn't here** (297 to 299): you say only `entered`, and a `mark`, any text that is another each time that yours is set. It says "Entered", and what is typed takes the place of all of yours.

  ```tsx
  <UnseenField label="Search" entered={is} mark={mark} value={typed} onChange={setTyped}
    onDone={(text, from, entered) => from === mark ? save(text) : refuse()} />
  ```

  `from` is the mark of when they began, so refuse it if that isn't yours any more: what they typed stays, and "There is another one by now" stands below. Their next Enter has the mark that you said since. Once you have it, say `value=""`, `entered` and the new mark, or `ref.wasTaken(mark)`. The mark is in no attribute, no document for others and no word, and the
  `<input>` only ever has what was typed into it. What is typed isn't told to others either, but it is in the page as in any input: for a password take `SecretField`.
- **An address, a code or a colour is a group of inputs**, one for each part. Typing goes from part to part by itself or by its dot, colon
  or slash, or by a space. Up and down turn a part, left and right go to the next.
- **What is pasted is taken whole or not at all**, without the spaces around it, into whichever part. `1.2.3.4/24` is no address, so nothing
  changes, nothing is told, and the field says why until something else happens in it: `refused()`. What is in it is as good as before, so
  `isValid()` stays. In a text it goes in at the caret, and what the field would have then has to be a value: too long is refused, and not cut off.
  The same goes for what is dropped on a part or filled in by the browser.
- **A secret** is `type="password"` with `autoComplete="current-password"` (say `new-password` for a new one). It is never in the
  document for others, in the page's HTML or in what a server draws. An app that is told it with `onChange` has it, of course.
- **Nobody can count its letters**: nothing that others get, no number of changes and no live region says that one came. `now` is never written, only that it is another one. The button that shows it is off
  again as soon as something is set from outside.
- **While an input method is at work** all keys are its own, and each letter that it makes goes in once. In a field of parts the page's focus stays where it is until that is done.
- **Without a keyboard**, `<Stage keyboard="arx">` lets fields open the kit's own. A stage with `input="dial"` does so by itself. There
  is `type()` to open it from code.

- **What was typed into a TagField and won't do** stays there to be mended. Enter or a comma makes a tag of it, and Backspace in an empty one takes the
  last tag away.

## What sensors say

```tsx
<Thermometer label="Outside" value={celsius} unit="f" age={secondsOld} />
<Compass label="Course" heading={heading} target={300} onCalibrate={calibrate} />
<Scale label="Flour" weight={grams} tare={tare} onTare={() => setTare(raw)} />
```

- **They show what the app hands in**, and never ask a sensor, a clock, a radio or the browser for it. Nothing moves by itself: a `Clock` stands still until it
  gets another `time`. Where a value changes, its hand goes there, a bearing always the shorter way, and at once where motion is reduced.
- **`null`, `undefined` and `NaN` are not known**, which isn't 0: two hyphens, no hand, and "not known" for who doesn't see it.
- **Values come in the first unit** of their kind (°C, hPa, m, m/s, g, l, Wh), and `unit` says what is written.
- **What counts as good, dry or strong is `zones`**, data that you can replace. `word` is an id of `words`, or words of your own.
- What a sensor can be told is a button that is there if you give its callback. Others know it as `<id>-zero`, `-tare`, `-calibrate` or `-reset`. The last two
  have to be held, and others can only `confirm` them. What was taken away is for you to remember.
- The picture is one image with a text for a screen reader, the same as `reads()` gives, and its button stands beside that.

A `ReorderList` tells the ids in their new order. Give its items an `id` each, or two with the same label can't be told apart when you say them again. By
keyboard the arrows go from item to item, Enter takes one, the arrows move it, and Enter leaves it there. The arrows on a `Pad` go where they point.

## What can't be undone

```tsx
<HoldToConfirm label="Delete the log" tone="bad" ms={1200} onConfirm={remove} />
<SlideToConfirm label="Power off" onConfirm={off} />
<ReadFirst title="Before you sail" text={terms} button="I agree" onConfirm={agree} />
```

- **`HoldToConfirm` is held with a finger, Space, Enter or the dial.** How long is its `ms`, and that is the only place where time decides anything. Letting
  go early, moving off it, a page that scrolls, or the focus going elsewhere ends it, and nothing happens. Where motion is reduced it fills in quarters.
- **`SlideToConfirm` confirms when its handle reaches the end**, by a finger, a dial or a keyboard. No press is needed there. One drag or one turning confirms once.
- **Whoever has only a click** (a screen reader, a switch, a voice) is asked once more: the click puts a second button there, "Confirm: Delete the log", with the page's focus on it, and only that one
  confirms. It is a second place for the dial, so a press does it too. `SlideToConfirm` asks the same. Going elsewhere, `back`, a turn, beginning to hold or slide, and whatever covers or disables it take the question away, and no time does. A
  tap or a short key never asks: that is a hold that was too short. `stage.click(control)` is such a click from code. A tap beside all controls, with a dial that only turns, asks as well.
- How long something was held is what lies between the events (`timeStamp`). A page that is busy and hears late of a short tap doesn't confirm.
- What covers, hides or disables it ends the hold, by whichever hand. It doesn't begin again by itself.
- `ReadFirst` can be agreed to once the end of its text was in view. Another text has to be read again.
- **Others only have `{ op: "confirm" }`, with the `key` of the page that they saw.** Without a key it is `"bad_arguments"`, with an old one `"stale"`, and
  `invoke` is `"unsupported"`. What has to be read first comes along as `readFirst`.

## Clocks

`Countdown` and `Stopwatch` go by a `clock` that the app hands in, a function that says the milliseconds, or by `at`, what that clock shows as the app draws.
Without either they stand still, so a server draws them as well. What wakes them, and how long something is held, goes by the Stage's `clock`: `now()` and
`every(ms, tick)`. Leave it out in an app. In a test hand in your own, and nothing has to sleep.

## Secrets on a PinPad

The digits are in a private field of the pad (`#entered`), and go only to `onDone`. They aren't in the HTML, in an attribute, in React's state or props, in the
registry or in a log, and there is no method that gives them. Others aren't told on which key the dial is, as that would say each digit. What can't be helped: whoever sees the screen sees how many dots are filled; the page gets
the events of the keyboard and knows which key was tapped; and an app has what `onDone` tells it. A `QrCode` doesn't say its text to others either, but
its picture is there for anybody to scan.

## Forms

Everything with a value takes `changed` and `now`, as fields do: that it wasn't sent yet, and what it is elsewhere by now. A field has room for them
beside its label. All others get a dot at their corner and a line below. Others get both too. A component never finds out by itself: the app says so,
and takes it back. `pnpm dev` has a whole form under "Together".

```tsx
<Slider label="Level" value={draft} changed={draft !== saved} now={elsewhere === saved ? "" : `${elsewhere}%`} onChange={setDraft} />
```

## Other languages

What the kit says itself is in `words`, by ids, and why a value won't do in `reasonWords`. Give others to the Stage; what is left out is English.

```tsx
<Stage language="de" words={{ back: "Zurück", hosts: { one: "{n} Gerät", other: "{n} Geräte" } }} reasons={{ required: "Fehlt" }}>
```

- `{n}` and the like are where values go, in any order. What is counted can have a form for each number, by the names of `Intl.PluralRules`, which
  goes by `language`.
- Labels, and what others get, change with them. **Ids never do**: a menu without a label is `more` in every language.
- Options that have a word when they are left out (`hint` of a select, `placeholder` of a search) have it in that language.

## Arithmetic without React

`@xlinx/arxenal/net`, `/colour`, `/letters`, `/dates`, `/qr`, `/sensors`, `/scales`, `/music` and `/decks` have the arithmetic only. They need neither React nor the DOM:

```ts
import { parseCidr, hostCountText } from "@xlinx/arxenal/net";
import { parse, over, inkOn } from "@xlinx/arxenal/colour";
import { turned, found, parseBytes } from "@xlinx/arxenal/letters";
import { parseDay, weekOf } from "@xlinx/arxenal/dates";
import { encode } from "@xlinx/arxenal/qr";
import { altitude, dewPoint, headingOf, tiltOf, written, unitOf } from "@xlinx/arxenal/sensors";
import { fitted, valueAt, stepAt } from "@xlinx/arxenal/scales";
import { Board, frequency, mpe, parseNote, notesOf, placeOf, Taps, waveAt } from "@xlinx/arxenal/music";
import { deck, parseCard, shuffle } from "@xlinx/arxenal/decks";
```

`/sensors` has units and rounding, zones, how something changed, height from pressure, dew point, heat index, wind chill, tilt and heading, coordinates and the hands of
a clock. What a formula wasn't made for is `null`. `/scales` has uneven ranges. `/music` has notes, scales, levels, tempo and bars, the shapes of envelopes, waves and spectra, where the keys of a
`Board` lie, and `mpe`. `Taps` gets its moments from you. `/decks` has playing cards and a shuffle by a seed.

**Between programs a value with a type is a text**, also a port and a length of time, though a `PortField` has a number and a `DurationField` seconds. `lengthText(seconds, false, true)` of `/dates` writes `1:30:00`, and `lengthOfValue("1:30:00")` reads it, or gives null. A field for such a text gets `maxLength={200}`.

## The dial and the keys

- Turning moves the focus, a press uses what has it. With nothing in focus a press only shows where the dial is.
- A press on something with a value holds it: turning changes the value until the next press, `back()`, or a tap beside it.
  The only control on a screen is held from the first turn on.
- What is disabled, hidden or covered is passed by, and lets go; the next turn goes on to what is beside it. `whyDisabled` tells
  others why. A busy button (`loading`) stays where it is, and a press
  on it does nothing.
- A tap beside everything presses nothing. **For a dial that can't be pressed** say what it is, `dial="crown"` or `"bezel"`: then a tap presses what
  has the mark. It still lets go of a value that is held. `dialTurnsOnly` says it without a kind.
- **A device without a dial, such as a phone, says `dial="none"`.** Then no mark is drawn after a touch or a click, nothing looks held once the finger is up, and nothing waits to be turned: `back()` and Escape go back at once, a tap on a colour of a
  gradient opens it, and a finger scrolls the page over a slider that it touched before. **Keys show where they are all the same**, from the first one on until the next touch, and go on from what the finger had. What letters go into, which is every field but a
  gradient, says so in any case. Left out, there may be one, as before. A tiny stage takes touch then, too. `stage.isQuiet()` says that nothing is to be drawn now; a component of your own that draws something by `held()` should ask `looksHeld()`.
- `back()` is true if it did something, and for a dialog that can't be left too, so that whoever passes it on doesn't leave the app.
- Arrows turn, Enter and Space press, Escape goes back. In a field with `onDone` Enter says that it is done, once something in it is held: "Fields". `stage.enter()` is the same from code, and false if it is a press. **A range that Tab comes to is held at once**, so that the arrows
  change it, and Tab leaves it. `keys={false}` leaves the keys to the browser.
- **What a mouse drags marks no words**, however far beside it the pointer goes. Safari would, also from something with `user-select: none`, so the kit says no to that until the button is up. A text that is typed into is marked as ever.
- **What a mouse drags gets no frame.** The dial and the keys go on from there, and the first of them shows it. A click on something with a value does show one, as it chose what the keys are for, and so does a finger, as beside a screen that is touched there may be a dial.
- **The frame is around what has it, or inside where the stage would cut it off**, such as around something that fills a stage without a `Page`. A `Page` leaves room at its sides.
- A keypad takes digits and Backspace from a real keyboard while it has the focus. With `digits={0}` Enter ends it.
- A toast with an action stays while it has the focus. A new one waits until that one was used or left; only the last waits.

## For others: the registry

`stage.registry` has everything that is on top now as plain data, in the words of xlinx:

```ts
const document = stage.registry.document(); // or JSON.stringify(stage.registry)
stage.registry.onChange(() => send(stage.registry.document()));
stage.registry.operate("brightness", { op: "nudge", delta: 2 }, document.contexts[0].key);
```

- The third argument is the `key` of the context that the sender saw. If another page or dialog is there by now, the answer
  is `"stale"` (`errorKey()` gives xlinx's `op.stale_context`) and nothing changes.
- **Give each page of an app its own `page` on the Stage**, or call `newPage()` on it. The key follows it, also if React keeps the
  controls. Without that, a page is another one only once nothing is left of what was on it.
- `boot` on the Stage makes keys differ from those before a restart.
- **A `flip` says which way:** `{ op: "flip", on: false }`, by what the sender saw. What is so already stays, and without
  `on` it is refused. Play of `Transport` and `NowPlaying` is such a toggle, always called "Play" and on while it plays, so a
  pause that comes too late never starts anything. Only its button says "Pause".
- When what the dial was on is gone, or the value of a wheel, the context has a new key: nothing that was meant for it counts for what is in its
  place.
- A `select` without an `option` takes what the list says is focused, and is `"unknown_option"` if it says none. A `nudge` that changes nothing is
  `"no_effect"`, also all the way around.
- **A choice is a `choice`** (`Radio`, `Segmented`, `Tabs`, `Wheel` and the like), in the document and in `list()`: `options`, `selected` as an id, and `default`. Set it with `{ op: "choose", option: "saw" }`, which is only for a choice.
  What is only gone through is a `list`, such as a breadcrumb and the rows of a `Select`, which itself is an action.
- **What nobody can change is a `reading`**, with `value` (a number, a text or null) and `unit`. All that is sent to one is `"unsupported"`.
- **`takes_hold: "pickup"`** on a range (`mustReach` in `list()`) asks whoever has a control with a place of its own to reach the value first. Do that if you are such a program.
- **`together`** is the same on all that is one component: a pad's switch and its amount, the stages of an envelope, the parts of a strip. It is an id that names nothing. It isn't xlinx's `group`, a
  section of a page of which a device looks at one.
- **Sections are said with `groups` on the Stage**: `[{ id: "filter", label: "Filter", has: { cutoff: "Cutoff" } }]`. The document then has them as `groups`, and "Cutoff" with `group: "filter"`.
  On the page and in `list()` the control keeps the name that you gave it, such as "Filter, Cutoff". A section is left out while nothing of it is there. An empty name in `has` leaves the whole one, and a section without a `label` is called by its id. What several name is in the last of them.
- The state of a range has its `marks`, and that of a toggle and a range its `default`. `passing` beside the state says that it is of the moment.
- **Nothing is without a name.** A button that nobody named is "Button", and its id isn't made of that.
- `list()` has more than the document has a place for: `why` something is disabled, `changed` and `now`, and what a field says (`required`,
  `whyNot`).
- A field, and what has a colour, takes a text: `{ op: "set", option: "10.0.0.1" }`.
- What an operation carries is checked, and refused as `"bad_arguments"` if it doesn't fit.
- Ids are unique: the second "Intro" is `intro-2`. `back` is only for closing what is open, and isn't offered for a dialog
  with `canLeave={false}`. From here it closes that also while something in it is held, and is `"no_effect"` if nothing closed.
- `"done"` says that the operation was used, as if a person had done it. The app can still refuse the value, and then the
  next document has the old one.

## What an agent makes: A2UI

```tsx
import { A2uiRenderer, A2uiSurfaces } from "@xlinx/arxenal/a2ui";

const renderer = new A2uiRenderer({
  send: (message, along) => socket.send(JSON.stringify({ message, metadata: along })),
  allowsPicture: (address) => address.startsWith("https://pictures.example.com/"),
  openUrl: (address) => window.open(address, "_blank", "noopener"),
});
socket.onmessage = ({ data }) => renderer.receive(JSON.parse(data));

<A2uiSurfaces renderer={renderer} skin="paper" width={390} height={600} />
```

An agent describes a page as messages of [A2UI](https://a2ui.org) 1.0, with the kit's components or with those of A2UI's basic catalog. **What comes of each message and of what a person does is written down for all platforms** in
[`../catalogue/a2ui/README.md`](../catalogue/a2ui/README.md), with cases. This is only what is the web's own.

- **It has no network in it.** `receive()` takes a message, or a list of them, as it came out of JSON: from a socket, a request or a file. It never throws for what is in there; what is wrong goes to the agent by `send`. `along` is what goes beside a message, wherever your transport has a place for metadata. Tell the agent
  `A2uiRenderer.capabilities` as `a2uiRendererCapabilities`.
- **`A2uiSurfaces`** draws all surfaces, one below the other. `<A2uiSurface surfaceId="main" ... />` draws one where you want it, and nothing while there is none. Both take what a `Stage` takes, but for `page` and `boot`: each surface has a stage of its own, so nothing that an agent makes covers your page, or is taken for yours. `ref` gives its `StageCore`, with
  the registry for others.
- **One renderer for one agent.** Data that goes along is of all its surfaces.
- **Without `openUrl` no address is opened, and without `allowsPicture` no picture is loaded** but those that are in the message itself. An address can have in it what a person typed, so think of `allowsPicture` as of a list of whom you trust.
- **What was typed goes out only by an action**, and a secret only by one that names its place. An agent can still put the word "Password" on a plain field, so say beside the surface whose it is.
- **What each message has, the limits and the icons without a picture come from `../catalogue/a2ui/renderer.json`**, as all of its tables, by `pnpm generate`. So do the limits of patterns: 5000 steps, a million for one of them, and two million for all of one drawing of a surface, with two million more for what a person does before it. `limits` can be lower for these three as well. How much a pattern takes is counted as on every other platform, to the last one, so an agent hears of the same ones
  everywhere.
- `now` is the clock for the `timestamp` of an action, for tests. `language` and `words` are for what is said to a person, `limits` for less than the usual.
- **A time by itself of the basic catalog is a `TimeField`** (318): `DateTimeInput` with only `enableTime`. It can be none, `min` and `max` count, and its seconds are seen if it has some. Beside a day the time is a `TimePicker` as before.
- **What an agent says no more is as if it had never said it.** Some components keep something of their own when an app says nothing any more, such as the value of a colour field, and a field keeps what it had when it is told what it can't show, such as an address that isn't one (305). For an agent these are made anew then, and lose the focus if they had it.
- **A place in the data where nothing is, is a field that nobody has filled in yet**, and not one that nobody knows (309). None is `""` there, also for a number.
- It brings all components, so a page that uses it is as large as the kit: 1.3 MB before anything makes it smaller, 310 kB zipped. **A page that doesn't use it ships nothing of it.** For a stage that isn't the web's take the renderer alone: `renderer.shown(surfaceId)` gives the components with their options, as the catalogue's pages have them.

In the demo, "Messages of A2UI" takes what you paste and shows what goes back.

## An app that says no

A component shows what a hand chose, and then tells you. If you don't want that, say what is so: the old value or another one, at once or later. README.md of `../lvgl`, "An app that says no", has the rules, and they are the same here.

```tsx
<Segmented choices={modes} chosen={mode} onChange={(to) => { if (allowed(to)) setMode(to); }} />                    // Saying nothing is a no
<Segmented choices={modes} defaultChosen={0} ref={ref} onChange={(to) => { if (!allowed(to)) ref.current?.choose(before); }} />
```

- **With `value`, `chosen` and the like the next drawing is your word**, and it is what you draw: so to do nothing is to say no. **With `defaultValue` and a `ref`** nothing goes back by itself, and you say it with the same methods as ever, also inside of the callback.
- **While a finger is down its value shows**, also after a no. Once it is up what you said last counts, unless you were told of something newer since: so say no to each `onChange` that you don't want.
- **You are told of nothing that you said yourself.** `onDone` isn't called for it when somebody goes elsewhere, nor after a whole value that another program gave, nor by the last digit of a `CodeField`. Enter does call it, as somebody means what is there. Where that matters, and you gave an `onDone`, the kit has React draw your answer before it goes on.
- Where one act has two callbacks, as `onChange` and `onTime` of a `TimePicker`, both have what the hand chose. Who asked by the registry gets `"done"`, as you were told.
- **What comes back is the one that it was**: a colour of a `GradientField` that somebody took away, and that you say again, has its old id.
- `setValue()` of a field takes only what will do. To put back a text that won't do call `holdValue()`, or say it as `value`.
- **You may take a change and take it back later** (303): the old value is one like any other then.

## Your own rules for `svg`

What the kit draws as SVG keeps its size on a page with a rule such as `.page svg { width: 1.4em }`, wherever that comes. The kit's own rules for it end with `:not(#_#_)`, which counts as much as two ids and names one that nothing has. There is no `!important` in it, so a rule of yours with three ids, or with `!important`, still goes before it. Your
own drawings in a stage are yours: no rule of the kit is for them.

## Skins and fonts

`skin` is one of `skinIds`, or a `Skin` of your own, which is plain data. For other colours write a seed, a small file with a page and an accent, and let
`arxenal-skin` make the whole skin of it: "Skins of one's own" in `../catalogue/README.md`. What it makes has the form of `skins.json`, with a skin for each
form of the seed, so take one out of `skins`:

```tsx
import harbour from "./harbour.json"; // arxenal-skin make harbour.seed.json -o out/
import { loadSkins } from "@xlinx/arxenal";

const mine = loadSkins(harbour); // harbour_dark and harbour_light. A seed with one form gives one
<Stage skin={mine}>...</Stage> // As dark or as light as the system. skin={mine[0]} is always the dark one
```

**The system wins** (330). Of several skins a stage takes the first that is as dark or as light as the system (`prefers-color-scheme`), or else the first, and another one once that changes: `skin={["paper", "graphite"]}` does it with the kit's own. Who asked for more contrast (`prefers-contrast`) gets
stronger lines and no faint text, in any skin. The accent is always the skin's. `skinFor(skins, dark)` and `isDark(skin)` say the same outside of a stage. A server knows neither, so what it draws is light and has the usual lines until the page runs.

**`loadSkins()` looks at all that the kit draws with**, and throws an error that names the skin and what is wrong with it, such as `skin 2, harbour_light: no derived.surface.cards` or `colors.muted can't be "blue"`. It also takes one skin by itself. A file that an older `arxenal-skin` made can lack what a later
round needs. `harbour.skins[0]` without it works as well, until something is drawn that isn't there.

For other shapes only, change one of the seven: `{ ...skins.paper, id: "mine", control_round: 40 }`. A skin with other `colors` needs its own `derived` and
`anywhere`, which are all that is made of them: nothing here mixes a colour. The font is that of `--arx-font`, which neither the kit nor a skin
brings: `:root { --arx-font: Poppins, sans-serif }`.

A stage whose shorter side is under 128 pixels has the tiny layout: less around things, fewer words, 10 pixel letters, and
no pointer unless `input="touch"` is given. It is made for `skin="ink"` on 128 x 64.

## Working on it

`pnpm dev` shows every component in each skin, a whole page for each of the groups of fields and colours, and with `&sheet=tiny` or
`&sheet=wide` in the address an OLED and a panel. `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm build:demo` have to pass.
`pnpm weigh` says what a page ships. `src/generated` is written by `pnpm generate` from the catalogue that `scripts/where.ts` names, which the tests read as well: options, icons, sizes, skins, words, reasons and the names of parts. Which
options have a `default...` is listed in `scripts/generate.ts`. A test fails when it is stale.

What the catalogue says is held by `test/stage-cases.test.tsx` (its rules as steps), `test/pages.test.tsx` (whole pages, with the dial's
order), `test/components.test.tsx` (values, typing, pasting, ids, colours, letters), `test/words.test.tsx` (no English in the source, and no word in an
id), `test/operations.test.tsx` (what others get as an answer) and
`test/catalogue.test.tsx` (options and methods). `test/arithmetic.test.ts` holds dates, lengths of time, units, charts, gradients, QR codes and what sensors measure to its cases, and
`test/sound.test.ts` scales and music, `test/mpe-and-decks.test.ts` keys, MPE and playing cards. `test/customer.test.tsx` has what the first app made with the kit asked for, `test/web-review-3.test.tsx` what the last review found, `test/numbers.test.tsx` what isn't a number in every option,
`test/together.test.tsx` options that change together, and **`test/fuzz.test.tsx` every component with callbacks and hands that do anything, by a seed**: `FUZZ_SEED=7 FUZZ_STEPS=400 pnpm vitest run test/fuzz.test.tsx`.
`test/device.test.tsx` has what an app on a phone asked for: no dial, and answers that come late. `test/says.test.tsx` has an app's own words for each part, and `test/thirteenth.test.tsx` each thing that can be dragged under an app that answers late, and parts that can't be changed. `test/fourteenth.test.tsx` takes every component away from under a finger, gives every part a mark, and looks whether each writes what the catalogue says that it writes.
`test/fifteenth.test.tsx` has when a person is done on a page that has more than the stage, names of parts and a third wheel.
**`test/set-is-made.test.tsx` and `test/set-is-made-agent.test.tsx` take every option of every component away and put it back**, set each number, switch and choice to others, also in the first record of each list, empty each list and do all that others can do, and after each of these compare what is offered, read out and drawn with a component that is made anew from the same options, once as an app says it and once as an agent does.
**`test/says-no-by-drawing.test.tsx` and `test/says-no-by-ref.test.tsx` are an app that says no**: 74 components, by all that a hand, a dial, a keyboard and others can do, with an app that says no at once, one that says it later and one that says something else. `ARXENAL_TRY="stop 0" pnpm vitest run test/says-no-by` tries only what has that in its name, and says how much that was. `test/sixteenth.test.tsx` has what fits, and the names of fields. In both programs every field that can have the word may be empty, and others say so.
`test/seventeenth.test.tsx` has a value, none and what nobody knows in each of 19 fields, a time of a day, what is kept elsewhere, and `fits` without a stage.
`test/eighteenth.test.tsx` has where the dial stays under texts of any length, the three pickers with a value, with none and with what nobody knows, in every skin and as one that is made so, a calendar's ends, years and steps.
`test/a2ui-cases.test.tsx` has every case of `../catalogue/a2ui/cases`, and with `A2UI_RECORD=1` writes down what comes of them, which a person has to read; `test/a2ui-pages.test.tsx` says all pages as an agent would, and `test/a2ui.test.tsx` has messages that nobody would write, with the same comparison after each: `A2UI_SEEDS=600 pnpm vitest run test/a2ui.test.tsx -t "break nothing"` sends more of them.
**`test/drawn.test.tsx` reads what was drawn** and not what was worked out: which end of a horizon is higher, where a bar begins, where a key is.
`test/fourth.test.tsx`, `test/fifth.test.tsx`, `test/seventh.test.tsx`, `test/ninth.test.tsx`, `test/tenth.test.tsx` and `test/eleventh.test.tsx` have what only a browser has, and `test/browsers.test.tsx` what other browsers showed. What isn't here would be in `missing.json`, with the reason.

A test may take 60 seconds, in `vite.config.ts`: that is only when to give up, as a build machine takes about six times as long as a desk. No test waits.

### In three engines

`browsers/` has tests by Playwright, for the engines of Chrome, Firefox and Safari, on a phone, a round screen and a desk. It is a package of its own, so the library has no dependency
more: `cd browsers && pnpm install && pnpm browsers`, which gets the three of them (about 820 MB), and `pnpm test`, which takes one after the other. `pnpm compare` then lists where their
pictures differ. Everything it writes is in `browsers/out`, and `pnpm clean` takes that away: on a Mac the home folder that Firefox gets there is protected.

## What was tried, and what wasn't

Tried: the tests, in jsdom; in Chrome on a Mac the keyboard on buttons, sliders and all fields, controlled values, twelve of the new components in the six
skins on a round screen, most of them on a tiny and some on a wide one, and that none of the 75 writes an error to the console; there too, a page
that grows, a carousel that gets a page before the one that shows, and the system's high contrast (`forced-colors`), by eye: 32 components
in a dark palette and three in a light one, and of the fields only `ipv4_field`.

With the third round: in headless Chrome pasting into all 14 kinds of fields from its clipboard, what is a value and what isn't, and taking it back in
three of those for text; the form in two skins, and eight components in the six skins or on a tiny screen, by eye. High contrast wasn't looked at again.

With the fourth: in headless Chrome all 25 in the six skins on a round screen and in two on a tiny one, the six groups on a wide one, and eight in high
contrast, by eye. There too, with a mouse and keys: holding, sliding, reading, typing a date, tags and into a combo box, moving and opening the
colours of a gradient, a chart, a log that others write to, a stepper's unit, a tree, and a wrong PIN. The pictures of the QR code were read by macOS's
own decoder, in all six skins and on the tiny screen.

With the fifth: in headless Chrome all 30 and the signal in the six skins on a round screen and in two on a tiny one, three groups on a wide one, and 18 in high contrast,
by eye. There too, with a mouse and keys: a drawer, an order, a pad, a day of the week, sliding to the end, and a needle through north, with and without reduced
motion. No sensor was ever connected.

In WebKit 27.2, Firefox 162 and Chromium 161 as Playwright has them, on a Mac: every specimen on a phone, a round screen and a desk, the demo's in all six skins and tiny, the dial's rule by keyboard, typing
and pasting in every kind of field, less motion, high contrast, a page from right to left, and 200 %. Touch events that go through the engine: Chromium and WebKit, where WebKit scrolls nothing by them.
Firefox got taps only. **That is no device.** By default Safari's Tab only goes to what is typed into; Option and Tab goes everywhere, and that is what was tried.

With the sixth and seventh: in headless Chrome all 16 in the six skins on a round screen and in two on a tiny one, the page with marks and scales, the one with an app's own components and
the start and the end of the catalogue's `synth`, by eye. In all three engines, by touch, mouse and keys, what `browsers/tests/sound.spec.ts` has: a fader, keys with slides, a pad that is held while the dial turns, and the handles
of an envelope. Two fingers at once only in Chromium. All 16 in high contrast in a dark palette, by eye. **No sound was ever made with it, and no MIDI device was connected.**

With the eighth, in all three engines: `browsers/tests/review.spec.ts` goes by Tab through every specimen, takes a picture with and without the mark in six skins and fails where nobody could see
the difference; also a page that is busy during a tap, a mouse that holds again and again, the focus after what had it is gone, a dialog, a shadow root and an iframe. An input method only in
Chromium, as its developer tools compose, and the text size of the browser there too. Playwright makes Firefox's keys in the page itself, so a key on a busy page is only tried in the other two.

With the ninth: in headless Chrome all seven and the roll in the six skins on a round screen, in `ink` and `graphite` on a tiny one, and the pages of both groups on a phone in `paper`, by eye. In all three engines what
`browsers/tests/ninth.spec.ts` has: a mouse that bends a note and whose pressure isn't known, a drag in a roll that is one edit, a finger that slides off a button, going around notes, a field for two things, and that a card that lies face
down is nowhere in the page. Two fingers that press, each as hard as it does, only in Chromium, whose developer tools send that. **No hardware that knows a pressure was touched, no MPE instrument was connected, and no sound was made.**

With the eleventh: in headless Chrome both new components, the page of readings and the one of what nobody knows, in the six skins on a round screen, in `ink` and `graphite` on a tiny one and on a phone's width in three, by eye, the charts beside the original's pictures. In all three engines what
`browsers/tests/eleventh.spec.ts` has: the pixels of a line between two holes, four lines in one colour, where words are by a clock and that they stop when the system asks for less motion while they are there, a finger that turns back on a fader, and a card that is disabled under a mouse. Whether a screen
reader says a reading or a marquee well was heard by nobody.

With words for each part: in all three engines what `browsers/tests/says.spec.ts` has, an envelope that a mouse drags while no words come, and a fader without a frame after that; and `browsers/tests/edge.spec.ts`, the frames of six components that are as wide as the stage, in four skins. The demo's page "Remote" by eye, with and without answers, in headless Chrome in `graphite` on a wide screen, and hands of cards in the six skins and tiny.
**No real remote control was ever connected, and what a screen reader does as the words come was heard by nobody.**

With the thirteenth: in all three engines what `browsers/tests/thirteenth.spec.ts` has, a mouse that drags a slider and one end of another while the app says other values, parts that can't be changed and one that becomes so under a hand, how wide a time is, and a stage that is a part of a page. The demo's page "Some of it" by eye, in
headless Chrome in the six skins on a wide screen, and in `ink` and `graphite` tiny. Everything else that can be dragged was tried under an app that answers late only in jsdom.

With the fourteenth: in all three engines what `browsers/tests/fourteenth.spec.ts` has: something behind two dials, a ring of tools and a hand of cards that gets the clicks beside them, six components that go away under a mouse, and in Chromium and WebKit under a finger, the pixels of a mark that somebody else gives on two parts of twelve
components in three skins, one on a white edge with two colours, names in rings of three sizes, and whole pixels. Those marks by eye in headless Chromium, in `ink` and `console` on a phone's width. A finger that the system takes was an event in jsdom, and in Chromium only the page's own scrolling.

With the fifteenth: in all three engines what `browsers/tests/fifteenth.spec.ts` has: a field that is left for an input, a button and for nothing outside of the stage, Enter, Tab from a host and from a text, two wheels of a date, three wheels of a time on round screens of 180 to 466, and an app's names and letters. That another window gets the keys was an
event in jsdom. A page that a browser fills in by itself was tried nowhere.

With the sixteenth: in all three engines what `browsers/tests/sixteenth.spec.ts` has: 600 choices with names by chance, each asked for and then made and measured, values of full length in every skin on round screens of 466 and 240, taps beside every small part of ten components, names of fields as the engine has them, and an app's own rule for `svg` after the kit's sheet,
for every specimen. The pictures of all specimens were compared in Chromium with those from before. A font that comes late was an event in jsdom.

With the seventeenth: in all three engines what `browsers/tests/seventeenth.spec.ts` has: 20 fields with a value of full length, with none and with what nobody knows, in every skin on a phone, on round screens of 466 and 240 and on a tiny one, and that nothing is cut; how large the place for none is, and that nothing moves once there is none; a tap there, and that the
input asks for no keyboard after it; Tab and Enter there; typing into what nobody knows; that a mark and what is typed are nowhere in the page, and that an engine describes the input by "Entered" and has nothing in it; `fits` without a stage in six skins; and how high a control is. The three pages by eye in headless Chromium, in `graphite`, and one in `ink` and tiny.
**That a phone's keyboard stays away after that tap was seen by nobody**: only `inputmode` was looked at.

With the eighteenth: in all three engines what `browsers/tests/eighteenth.spec.ts` has: the three pickers with a value, with none and with what nobody knows, in every skin on a phone, on round screens of 466 and 240 and on a tiny one, that nothing is cut, that nothing moves from one to the next and that the three look different; how large the places for none are, and that no day lies under one;
taps, Tab and Enter there; half a mask; and a text that gets shorter under a keyboard. The page with all three by eye in headless Chromium, in `graphite` and `ink`, and tiny. `keys.spec.ts` drags a mouse from a slider over the words below it.

With A2UI: in all three engines what `browsers/tests/a2ui.spec.ts` has: typing into a field that is bound, with the caret where it was, a list that grows around a person, the focus that an agent takes from nobody, an Enter that comes just as a dialog does, and that no address is asked for. The demo's page for it was looked at in
Chromium, in one skin. **No agent was ever connected**: all messages were written by hand, and held to A2UI's schemas.

**Not tried: an iPhone or any other touch screen, Safari itself, Windows with its own high contrast themes, a phone's keyboard, autofill by a password manager, a real input
method for Chinese or Japanese, and any screen reader.** Roles, names and descriptions are there and tested as attributes; how they are spoken
isn't known, least of all for a toast, which comes together with its live region.
