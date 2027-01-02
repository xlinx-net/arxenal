# Arxenal for SwiftUI

The components of [the catalogue](../catalogue/README.md) for iPhone, iPad, Mac, Apple Watch and Vision Pro: all 157 of
them, in seven skins, usable with a finger, a dial, a keyboard or by another program. Swift 6, no dependencies.
Needs iOS 18, macOS 15, watchOS 11 or visionOS 2.

The package is this repository: its one `Package.swift` is at the root, as SwiftPM looks for it there when it fetches a package by its Git
address, and names the folders in here. Its products are `Arxenal`, `ArxenalA2UI` and `ArxenalMath`. From the first release on, 0.19.0, it is had by the address of the repository: [docs/packages.md](../docs/packages.md). From a checkout beside the app:

```swift
dependencies: [.package(path: "../arxenal")],
targets: [.target(name: "App", dependencies: [.product(name: "Arxenal", package: "arxenal")])]
```

The name after `package:` is that of the folder.

## Use it

```swift
import Arxenal
import SwiftUI

struct Lamp: View {
    @State private var isOn = true
    @State private var brightness = 60.0

    var body: some View {
        StageView(skin: .paper) {
            ArxPage(title: "Lamp") {
                ArxToggle(label: "On", on: $isOn, width: .fill)
                ArxSlider(label: "Brightness", value: $brightness, unit: "%").arxDisabled(!isOn)
                ArxButton(label: "Save", primary: true, onPress: save)
            }
        }
    }

    private func save() {}
}
```

The names are the catalogue's with `Arx` before them, as SwiftUI has a `Slider`, a `Text` and a `List` of its own.
Whatever can be used has the options `disabled`, `whyDisabled` and `hidden`, and `arxDisabled(_:why:)`, `arxHidden` and `arxLoading` say the same for all that is in
a view; `arxDialog`, `arxSheet`, `arxPopover`, `arxDrawer`, `arxToast` and
`arxHint` open something while a binding is true. What is in something disabled is disabled, too.

To build a screen from data or without views, use the models: `Factory.page(_:on:told:)`, or `stage.add(SliderModel(…))`,
drawn by a `ComponentView`. In data, things nest: what is in a page or a card is in its `children`, and a carousel has `pages`.
`Factory.change(_:_:to:)` gives a component that came from data another value for an option.

## Values

What the app says a value is, is so. A person's change that the app refuses or limits goes back.

| Written as | Whose it is |
| --- | --- |
| `ArxSlider(label: "Level", value: $level)` | The app's. What the binding makes of a change is what shows |
| `ArxSlider(label: "Level", value: level, onChange: { level = min($0, 50) })` | The app's. Without an `onChange` that follows it, it can't be moved |
| `ArxSlider(label: "Level")` | The component's own, from the catalogue's default on |
| `ArxSlider(SliderOptions(label: "Level", value: 40))` | The component's own, from 40 on. It counts again when you give another |

`onChange` is only called for what a person, the dial or another program did, never for what the app set. A `List`'s
`item`, a `Wheel`'s `item`, a `Calendar`'s `marked` and the `clock` of what counts time are data: when your view is drawn again they are asked again, and
others are told if the answers differ. `focused` of a list only says where it begins, or goes when it is another.

What is on one of several things is known by what that is, never by its place: a list stays with its row when others come or go above it, a carousel with
its page, a chart with its point, a tree with its row, a log with what is in view, and what is chosen or has the dial in tabs, swatches and the like with its id. If what was chosen is gone, none is; a wheel always has something in
its middle, so it stays at its number. If what the dial was on is gone, the dial stays at the number, where something else is now. Then
the context has another key, and what others meant for the one before is refused. What you said to be chosen before there were any choices counts once
there are. In code, `setChoices(_:)`, `setItems(_:)` and `setColors(_:)` do the same as giving others.

**While a finger drags something, that goes by the finger.** What your app says of it meanwhile waits until the finger is up, and only the last of it counts, so an app that answers late pulls nothing back. An app that refuses is
heard as soon as the finger leaves. What it said before it was told of something newer doesn't count any more. Only the part that the finger has waits: the other end of a range goes on, and so do the notes of a roll while a finger moves what is seen of it. Turning a dial isn't ahead of the app, and no time is in any of this. The amount of a pad
that is held and turned waits, too, from the first step that turns it. An app that says a value all the time says what it was told right away: nobody can tell whether a value that comes again was said anew.

**When a finger doesn't lift:** if the system takes it, or something covers, hides or disables what it is on, a value stays what it was then, what waited counts, a spring goes back and says so, and what is decided only at the end isn't done. If the control is gone nobody hears anything of it any more, but for the end of a note, a touch or a hold. If only a part
becomes dim it isn't the finger's any more; one that has two values goes on with the other one, and never with what is beside it.

Everything that a person sets to a value has `changed` (it wasn't sent yet: a dot) and `now` (what it is elsewhere by now, in words: a line below). You say
so, the kit never finds out by itself:

```swift
ArxSlider(label: "Level", value: $draft.level, changed: draft.level != sent.level, now: elsewhere.map { "\($0) %" } ?? "")
```

`Gallery` has a form with both, and with a button that sends.

**What you set is what one is that is made with the same options.** It doesn't matter which of two came first, a list or what you say is chosen in it, a value or its ends: what you said counts again once there is a place for it. What a person changed since then stays, as far as it has room.
Of two records for the same pad or step the first counts, and an empty list of stages or faders is as one that is left out.
A choice that isn't there, such as 7 of three options, chooses none, and in a wheel, a carousel and a chart it is the nearest end, or the last one.

### An app that says no

To say no is to say what is so: the value from before, or another one. **A binding does that by itself**: what it makes of a change is what shows, as soon as the views are drawn again.
Without a binding what a person chose stays until you say otherwise, with the same method as at any other time, also right in the callback:

```swift
wave.onChange { index in if !engine.set(wave: index) { wave.choose(engine.wave) } }                 // A model of yours
```

- **You hear of none of what you say yourself**, at once or later, and what is drawn and what others are offered after that is what you said.
- **While a finger is down its value shows**, also after a no. Once it is up what you said last counts, unless you were told of something newer since. So say no to each `onChange` that you don't want. A dial, a press and a key have no such time.
- **`onDone` isn't called for a value that you put there yourself**, not by going elsewhere and not after a whole value that another program gave. Return does call it, as somebody means what is there. A binding answers only once the views are drawn, so `onDone` of a whole
  value that another program gave comes before that, with what it gave. If you want to say no before that, set it in `onChange` with the model.
- Other programs get `.done` for what you were told of, whatever you make of it: that is in the value.
- What comes back is the one that it was: a colour of a gradient has its old id, and a note is selected if it was.

`ArxSlider(SliderOptions(value: 40))` and its like say 40 once, so giving the same options again isn't a no. Bind the value for that, or give `value:`.

## The dial

One stage has one dial: `stage.turn(_:)`, `stage.press()` and `stage.back()`. `StageView` connects it to the Digital Crown,
and to the arrows, Return and Escape of a keyboard. Pass a `Stage` of your own to connect another one:
`StageView(stage) { … }`.

- Turning moves the focus. Pressing uses what has it, or holds it if it has a value: then turning changes the value, until
  the next press, a tap beside it, or back. If nothing has the focus, a press only shows where the dial is.
- If one control with a value is all there is, turning holds it at once.
- On a watch nothing scrolls by itself, as whatever does takes the crown: the dial moves the page along, and a finger does through the kit. A `ScrollView` of your own inside a stage takes the crown there.
- What is held lets go when it is disabled, hidden or covered. A button that is busy keeps its place, and a press on it
  does nothing.
- Something that has to be held, `ArxHoldToConfirm`, hears both ends of a press. If you connect a dial of your own, call `stage.pressDown()` and `stage.pressUp()` in place of `press()`: all else is
  pressed when the dial goes down. `StageView` does it for Return, but in a field, where Return can say that a person is done: `stage.enter()`, and a press only if that says no.
- A crown and a bezel can be turned but not pressed. With them a tap beside all controls presses what the mark is on, and with others it does nothing. On a range, a time or whatever else has two values the next tap goes on
  to the second one, and the one after that lets go. It
  goes by what the dial is, not by the device: `StageView(dial: .knob)`, or `stage.dial`, if your app connects one of its own, also on a watch. Left out it is
  the crown of a watch, and the arrows of a keyboard elsewhere. `dialTurnsOnly` decides otherwise.
- **Where there is nothing to turn, as on a phone, say `StageView(dial: .noDial)`.** Then no mark shows after a finger, what it holds looks so only while the finger is there, and a tap does at once what it is for. The focus is there all the same: the first key of
  a keyboard shows it and goes on from what was touched last. A field that takes letters always shows that it does. The name isn't `.none`, as Swift would take that for a missing `dial`. Without it an app that never turns anything is as it was.
- A drag with a mouse leaves no mark, with any dial. A click does.
- A keyboard that is really there types into the field that the dial is on. Its digits and its delete key are also those of a keypad that is on the screen.
- What has a value can have the focus of the system, too, where that is on (on a Mac: Keyboard navigation in the settings).
  It is held as long as it does, so its arrows change it, and Tab goes on. VoiceOver changes it with its adjustable
  action.
- Its keys are only for what is the kit's. Something of your own on a page that has the keys, such as a view with `focusable()`, keeps them. Only Escape goes on to the stage.
- A callback may do anything: close what it is in, open a dialog, disable or remove its own component, or go to another page. What the kit was about to do is looked at again afterwards.
- Nothing here depends on how long ago something happened. A toast with something to press stays while it has the focus, and a new one waits for it.

**A finger that comes down a little beside something small is on it.** A switch of a channel, a day of the week or the minus of a number looks as it did, and a tap is for it as far as a finger needs: 44 points both ways, or the smallest control on a screen of a watch or a
round one of 240. Of two it is for the nearer one, and what another control has stays with that. So parts that touch each other, such as keys, steps of a pattern and the parts of an address, are as large as they are drawn. A `ScrollView` or a tap of your own around a control
gets what is beside it before the stage does.

## Steps, scales and marks

```swift
ArxSlider(label: "Cutoff", value: $cutoff, min: 20, max: 20_000, unit: "Hz", marks: [RangeMark(value: 440, word: "A")], scale: .log, defaultValue: 1000)
ArxFader(label: "Main", value: $main, min: -60, max: 6, step: 0.1, unit: "dB", marks: [RangeMark(value: 0)], scale: FittedScale.levels(min: -60, max: 6))
ArxDial(label: "Shape", value: $shape, max: 3, endless: true, marks: (0...3).map { RangeMark(value: Double($0)) }, says: { names[Int($0)] })
```

- **A scale says how far a value is on its way**: `.log`, `.even`, or points of your own. It has whole steps, 200 or `steps`, and what another program does goes by those as well: `.go(to: 57)`. A value that you or
  others say stays as it is, also between two steps.
- **The dial stops on a mark**, and the next step in the same direction goes on. No time is in that.
- `says` writes something in place of the number: see "Your own words for a value". `reset()` goes back to `defaultValue`.
- `sprung` goes back when a hand lets go. An `endless` dial has no ends that one could feel.
- **A spring rests at exactly its default**, or at 0, also where no step is. A turn from between two steps goes to the next one on that side.
- `setValue(_:control:)` says a value and where the hand is in one go: the control begins there, and didn't go past the value. New options with both mean the same.
- `learning` draws short lines around a control that waits to be given a knob elsewhere. Your app ends it: `assign(to: "CC 74")` of the model, or the option.

### Your own words for a value

Often only your app knows what a value means: step 89 of 200 is 440 Hz on one oscillator and something else on the next.

```swift
ArxSlider(label: "Cutoff", value: $step, max: 200, says: { hertz(at: $0) }, onlySays: true)
ArxRangeSlider(label: "Band", low: $low, high: $high, lowSays: hertz, highSays: hertz)
ArxTransport(tempo: tempo, onTempo: { tempo = $0 }, tempoSays: { _ in "Follows the host" })
```

There are three answers, and they aren't the same:

| | On the screen | To VoiceOver | In the document |
| --- | --- | --- | --- |
| No `says` | The kit's number, with its unit | The same | No `says` |
| `says` gives words | These | These | These |
| `says` gives `""` | Nothing | "Not known" | `says: ""` |

- **With `onlySays` the kit never writes its number**, also before your words are there. Use it where the number means nothing to a person.
- Each part has its own: `lowSays` and `highSays` of a range, `amountSays` of a cell, `levelSays` and `panSays` of a strip, `tempoSays` of a transport, `says` of a target of an `ArxXyField`, `timeSays` and `levelSays` of a stage of an envelope. What a cell says is only heard, as its amount is drawn as a bar.
- **In data** (`Factory`, and an agent's) words are a list of values with their texts. A value beyond an end is that end, and so is that of a text: 120 with "far", where 100 is the end, is one pair. A function that you write is asked for the value that is there.
- If your words change and nothing else does, that shows as soon as your view is drawn again. For a model that you use without a view, set them again: `setSays(_:)` and those like it.
- **A stage of an envelope can be a place** and no time: `EnvelopeStage(id: "attack", place: 0.4, steps: 128)`, from 0 to 1. Nothing writes a time of it. `onChange` says `"place"` for its part then. `levelSteps` are those of a level, and of the level of an `ArxMixerStrip`.
- **The unit of a tempo and of a level** is written as you give it: `tempoUnit: "BPM"` of a transport, `levelUnit: "dBFS"` of a strip. An empty one is none, and `nil` is the kit's own. It changes only what is written: a tempo is quarters in a minute, and without `tempoSays` it is 1 at least, whatever `slowest` says.
- The pan of a strip has the ends that you give it: `panMin: -64, panMax: 63, panStep: 1, panMiddle: 0`.

### One part that can't be changed

```swift
ArxEnvelope(label: "Filter", stages: $stages, disabledParts: [DisabledPart(part: "attack", why: "The sample has its own")])
```

What is several controls in one can have some of them dim, while the others work: a range, a cell, a strip, an envelope, a transport, a pad, a time picker, a colour picker, channels, weekdays and an `ArxXyField`. The dial passes these by, a finger and other programs don't change them, and others get the reason. What is held and becomes dim lets go. In a model it is `setDisabledParts(_:)`.
`ShownAs.table` has the names of the parts, and what an id ends with is one as well, with hyphens: `attack-level`, `loop-from`. A name that the component doesn't have does nothing. The button to tap a tempo has none: it is dim with the tempo. `on` of a pad is what a press is for, so one that is momentary can't be pressed or held without it.

`.arxDisabled(why:)` around several things gives its reason to all that have none of their own: the nearest one counts.

### What the parts are called

```swift
ArxEnvelope(label: "Amp", stages: $stages, partNames: [PartName(part: "sustain", name: "Halten")])
ArxMixerStrip(MixerStripOptions(label: "Drums", onMute: mute, onSolo: solo, partNames: [PartName(part: "mute", name: "Stumm", letter: "M"), PartName(part: "solo", name: "Solo")]))
```

`partNames` of the same eleven goes by the same names of parts. In a model it is `setPartNames(_:)`, which says all of them anew.

| | On the screen | To VoiceOver and others |
| --- | --- | --- |
| The part isn't in the list | The kit's word | The same |
| It has a `name` | That | That: "Amp, Halten" |
| Its `name` is left out | Nothing, for who writes it beside the component | The kit's word, as something has to be there |

Where only a letter stands for a part, on the switches of a strip, on the days, before a track and below an envelope without room, it is the first of its name, or `letter`. It stays where the name is left out, as it says which part that is. Ids don't go by names, and `onChange` says `attack` as before. A name goes before the `label` of a stage or
of a target. `names` in `ShownAs.table` says which components write a name at all: only an envelope does in every layout, and a colour picker in its middle while a part is held.

### A control in the hand

A fader or a knob without a motor stands somewhere else than the value after every change of the app. Say where it stands with `pickup`, or `controlAt(_:)` of the model, and `takesHold` says from when on it has the value:

```swift
ArxFader(label: "Main", value: $main, pickup: hardware.main, takesHold: .scaled)
```

| | |
| --- | --- |
| `.pickup` | Once it reaches the value or goes past it. Until then a hollow cap shows where it stands and which way it has to go, and a finger can drag that: `onControl` is told if it lets go too early |
| `.jump` | As soon as a hand has moved it 0.02 of its way. The value goes to where it is |
| `.scaled` | The same, but the value doesn't jump: it goes by a share of the way that is left |

It is a distance and never a time. What a control does while the fader is disabled, hidden or covered, by itself or with what it is in, changes nothing, and it has to be moved again after that. A control that comes to the step on which the value counts has it, and calls nobody, also where that lies between two steps. `ArxMixerStrip` has it, too, and the rule by itself is `Pickup` in `ArxenalMath`.

**Where a jump would do harm**, as with a heater, say `mustReach: true`. Then every control has to reach the value first, whatever `takesHold` says, and others get that as `takes_hold: "pickup"` in the document. A slider, a fader, a dial, a number, a stepper and a strip have it.

### A value that nobody knows

The value of an `ArxFader`, an `ArxDial`, an `ArxSlider`, an `ArxNumber` and an `ArxStepper`, the level of an `ArxMixerStrip` and `on` of an `ArxToggle` can be `nil`, such as that of a machine that hasn't answered yet. That isn't 0 and not off, and it isn't the same as leaving it out. It shows as `--`, without a cap or a thumb and with nothing lit.

**What says where to sets it:** a finger on its way, another program, `reset()`, and a flip that says which way. **What only says one step more, or the other way, does nothing:** turning, a plus or a minus, and a press on a toggle. The unit of a stepper can still be another one, and `onChange` gets `nil` for the value then. A control in the hand takes hold at once, whatever `takesHold` says. In the model it is
`isKnown` and `setUnknown()`; `value` is the lowest one then, and `isOn` false. A first value that isn't a number isn't known either. Later one like that changes nothing.

```swift
@State private var heater: Double?
@State private var pump: Bool?
ArxDial(label: "Heater", value: $heater, unit: "%", mustReach: true)
ArxToggle(label: "Pump", on: $pump)
```

### In a scene of your own

An app can draw one of these components among other things, with a dial that it reads itself.

```swift
ArxEnvelope(label: "Filter", stages: $stages, markedPart: "decay", markedPartHeld: isTurning)      // Your dial is on the decay
ZStack { Map(); ArxDial(label: "Zoom", value: $zoom, letsThrough: true) }                          // Beside its ring a finger is for the map
ArxColorPicker(label: "Wall", hue: hue, light: light, emptyMiddle: true)                           // You write the name beside it
```

- **`markedPart` puts the mark of the dial on a part**, by the names that `disabledParts` has, and `markedPartHeld` makes it that of something that is held. It is only drawn, with every kind of dial and with none: the stage's focus stays where it is, nothing is held, no value changes, and nobody is told. While it is there the component has no other mark. A part that is
  dim can have it, too. Empty, or a name that the component doesn't have: none. In a model it is `setMarkedPart(_:held:)`. An agent can't say it, as people go by that mark when they press.
- **`letsThrough` of a dial, a radial menu and a hand of cards** leaves the fingers beside what is drawn to what is behind. A dial has its ring, all the way around, and an endless one all of its knob; the others have their items and their cards. What is behind can be on the same stage. Or it is behind a `StageView(partOfPage: true)` on which everything lets
  through: that one draws no background then. A finger that nothing of yours takes is a tap beside all controls.
- **What is written twice:** a name stands in the middle of a colour ring only if it is there as a whole, in one line or two, so nobody can count on it. `emptyMiddle` leaves the colour alone. `writes` in `ShownAs.table` says of each part of the ten components that are several whether they write its value themselves.
- **`ArxCatalogue.version` and `ArxCatalogue.Most`** are which round of the catalogue this is and how many items a list may have for each component that shows one: what you tell an engine that sends you pages. Read them, and don't write the numbers down.

## Music and sound

```swift
ArxKeys(label: "Keys", highlight: scale, onNote: { note, velocity, on in synth.play(note, velocity, on) })
ArxEnvelope(label: "Loudness", stages: $stages)
ArxStepSequencer(label: "Beat", rows: ["Kick", "Snare"], on: $steps, playhead: step)
ArxMixerStrip(label: "Drums", level: $level, pan: $pan, left: left, right: right, onMute: { mute($0) })
```

- **Nothing here makes a sound, opens a MIDI device or keeps time.** Your app says where something plays (`playhead`, `position`), and how loud it is.
- **A note goes straight to your app**, when a finger comes down and when it goes up, and never through the registry. Each finger has its own, a slide goes to the next key, and every note that began ends once, also if
  the keys are covered, disabled or taken away.
- **A lit pad is pressed, and held.** Held, turning changes how much of it there is, and then letting go doesn't switch it. Hold several with several fingers. With a crown a tap beside takes it.
- A pad with `momentary` is no switch: `onHold` tells both ends, and `onPress` comes when it is let go of, unless you called `useHold()` meanwhile.
- A clip only asks: what it shows is what your app says.
- The arithmetic of notes, scales, bars and tempo is in `ArxenalMath`, without a screen.

### An editor for notes

```swift
ArxPianoRoll(label: "Lead", notes: $notes, velocities: true, tools: true, onEdit: { undo.append($0.before) })
```

What a hand does until it lets go is one `onEdit`, to however many notes, with what was before and what is after by their ids. To undo it, put those of `before` back. `snap` is how far a hand goes: a note that is shorter, or begins between two, stays so. `onChange` and the binding also hear of each step on the way. With `tools` there are buttons to select several, split, remove
and come closer. Others name notes then, and all of them are changed or none: `lead-change` with `"note-1 note-4: at +0.5, velocity 90"`.

### Several fingers, and how hard they press

```swift
ArxMpeKeys(label: "Keybed", onStart: { send(MPE.noteOn(channel: $0.channel, note: $0.note, velocity: $0.velocity)) },
           onMove: { send(MPE.bend(channel: $0.channel, semitones: $0.bend)) }, onEnd: { send(MPE.noteOff(channel: $0.channel, note: $0.note, velocity: $0.lift)) })
ArxXyzSurface(label: "Pads", pads: pads, columns: 4, rows: 2, onStart: { play($0.note, $0.pressure ?? 0.8) }, onEnd: { stop($0.note) })
ArxXyField(label: "Timbre", targets: $targets)
```

SwiftUI's gestures give one finger, so on iOS and iPadOS a `UIGestureRecognizer` of the kit hears each touch by itself, as for `ArxKeys`.

| | Fingers | Pressure |
| --- | --- | --- |
| iPhone, iPad | As many as the system tells of | Of an Apple Pencil, and of a finger on an iPhone with 3D Touch. Not known on all others |
| Vision Pro | Each hand and each finger that `SpatialEventGesture` tells of | Not known |
| Mac | The pointer | Not known, also with a Force Touch trackpad |
| Apple Watch | One | Not known |

**Not known is `nil`, and never 0**, though the system itself reports 0. Then a ring of one size is drawn. Nothing says how fast a finger came down: notes have `velocity`. If your app knows more, such as from a surface of its own, call `fingerDown(_:)`, `fingerMove(_:)` and `fingerUp(_:speed:)` of the model.

`MPE` and `Keybed` in `ArxenalMath` have the zones, the bytes, which channel a note gets, and where keys lie. The kit sends nothing. `ArxNoteLanes` lines up with `ArxKeys` if both are given the same `from`, `to` and `octave`, and the same width; put them in a page with `gap: 0`.

## Playing cards

```swift
let deck = Decks.shuffle(Decks.deck(), seed: 7)                    // The same order on every platform
ArxCardHand(label: "Hand", cards: hand, onPlay: { play($0) })
ArxCardPile(label: "Stock", count: stock.count, onPress: draw)
ArxPlayingCard(card: "QH")
ArxPlayingCard(faceUp: false)                                      // One whose code nobody was told: it has a back, and is "a card, face down"
```

They are drawn from shapes. **None of them moves a card**: a press asks, and what lies where is what your app says next. **What lies face down is never told**: not to other programs, not to VoiceOver, and not in an id that the kit makes: once those that lie face down are in another order, all of them get new ones. Give your cards ids that don't say it either. The shuffle is for a game among friends, not for money.

## A component of your own

What your app draws can be one of the kit's to a stage: the dial reaches it, others see it and can use it, and it is disabled, hidden and coloured as all are.

```swift
@Observable final class Pattern: OwnComponent {
    private(set) var on: Set<Int> = []
    var told: (Int, Bool) -> Void = { _, _ in }

    override var places: Int { 8 }                                                  // For the dial
    override func press(_ place: Int) { flip(place) }                               // At one of them
    override var suffixes: [String] { (1...8).map { "-\($0)" } }                     // What it adds to its id
    override var offers: [Affordance] {                                             // What it is to others
        (0..<8).map { step in offer(.toggle, "-\(step + 1)", "\(label), step \(step + 1)") { $0.on = on.contains(step) } }
    }
    override func use(_ ending: String, _ operation: ArxOperation) -> Outcome {     // What they can do
        guard let step = Int(ending.dropFirst()), (1...8).contains(step) else { return .unknown }
        guard case .flip(let wanted) = operation else { return .unsupported }
        if wanted != on.contains(step - 1) { flip(step - 1) }
        return .done
    }
    override func draw(_ look: OwnLook) -> AnyView { ... }                          // With .place(step, of: self) on each

    private func flip(_ step: Int) {
        on.formSymmetricDifference([step])      // In one place,
        said()                                  // then the stage hears of it,
        told(step, on.contains(step))           // and the app last, as it may take this away
    }
}

ComponentView(pattern)
```

- `holdsValue(at:)` and `turn(_:value:by:)` are for a value. `needsBothEnds(at:)` and `pressed(at:down:when:)` are for what has to be held for a while: go by the difference between the two moments.
- Ask `canGoOn` after each call into the app or the stage. `drag(_:)` answers with each step of a finger whether that still has it.
- Colours and sizes come from the `OwnLook`. `Tests/ArxenalTests/OwnComponentTests.swift` has a whole one, and holds it to this.

## Fields

```swift
ArxIpv4Field(label: "Router", value: $router, kind: .private, required: true)
ArxSecretField(label: "Password", value: $password)
ArxColorWell(label: "Accent", value: $accent, onDone: { text, _ in send(text) })
```

There are fields for addresses, networks, ports, hosts, colours, gradients, dates, times of a day, lengths of time, tags, text, passwords, codes and bytes, and one for a text that only your app has. Each says `isValid` and `whyNot()`, and `whyNot(_:)` of a text. A `Reason` has an
`id` for your code and words for people. To translate them, add a String Catalog called `ArxReasons` to the app with the ids as its keys, or set `Reason.translate`. The
ids are in `Reason.all`, and `Translations/ArxReasons.xcstrings` is such a catalog in English.

A field holds what your app says is in it, valid or not, as far as it can show it, and says why it won't do. That is also `holdValue(_:)` of the model. Setting it from code (`setValue(_:)`), and what others set, has to be
valid. Half a code is told, too (`40`, or `1-3` with a hyphen for an empty box), so an `ArxCodeField` is bound like the others; `onDone` comes once it is whole.

**`onDone` says when a person is done**, and `onChange` each step on the way. An address on its way to another one is that of somebody else's device, so send what `onDone` gives. It is there for all that has a value of a type: the fields of addresses, networks, prefixes, masks, ports, hosts, bytes, colours, dates, two dates, times, lengths of time and notes, and for `ArxColorWell`, `ArxDatePicker`, `ArxCalendar` and `ArxScaleChooser`:

| | |
| --- | --- |
| The focus goes elsewhere on the stage | Told if something is another than when it came, or than what your app has said since. From one wheel of a date to the next isn't elsewhere. It comes before what was gone to hears anything |
| Return, or the key of the keyboard for it | Told in any case, as somebody means it. In a field with parts only while one is held, else it is a press. What is held lets go |
| The picker of a colour well closes | Told if the colour is another, however it closed |
| Another program gives all of it, or a day by its id | Told in any case |
| The place for none | Told, as that is all of a value in one go. So do fields for any text, a password, a search and a code |
| A part lets go, a day is tapped, a wheel rests, something is pasted | Not told, as another may follow |
| It is disabled, hidden, covered or gone, or won't do | Not told |
| Return in the middle of a mask, or of a year | Not told. What is half typed is seen, and until it is whole the field has the value from before. It says that something is missing, and the part stays held |

No time is in it. **A page with this one control only has nowhere else to go**, and neither does the stage hear of a tap on something that isn't the kit's: put a button there that says "Set". A field for any text, a password or a search has `onDone` as before, for Return, its key and a press on the free place after the last letter, and never by going elsewhere.

`required` is for forms, as `changed` and `now` are. What is only missing is said quietly, and what is wrong is framed.

### A value, none, and what nobody knows

Three things can be so in a field, and no two of them are the same:

| | A value | None | Nobody knows |
| --- | --- | --- | --- |
| You say | `"10.0.0.1"`, `8080` | `""`, or `.empty` where it is a number | `nil` |
| In the box | The value | Hyphens, or the prompt | `--` |
| Across from its label | What follows from it | "None", if you allow it | "Not known" |
| Others hear | "Address: 10.0.0.1" | "Address: not set" | "Address: not known" |
| It is valid | If nothing is wrong with it | If `allowEmpty` says so | Never. `onDone` isn't called, and nobody is told of a none that nobody meant |
| Turning, and a step more | One on | A hand begins with what the field begins with | Does nothing |

```swift
@State private var address: String? = nil                              // The machine hasn't answered yet
@State private var port: FieldNumber? = 8443                           // A number, .empty, or nil
ArxIpv4Field(label: "Gateway", value: $address, allowEmpty: true)
ArxPortField(label: "Second port", value: $port, allowEmpty: true)     // onChange and onDone get a FieldNumber
ArxPortField(label: "Port", value: $always)                            // An Int, and Ints in the callbacks, as ever
```

- **`allowEmpty: true` is the one word for "there may be none".** Then a cross stands at the end of the box while there is something. A tap or a press on it says that there is none, at once: `onChange` and `onDone` are called. Its room stays, so that nothing moves. `required` is the mark of a form that others hear, and counts first.
- **A binding to what is always there works as before**, a `String` or an `Int`. A `String` gets `""` for none. The four fields that have a number, `ArxPortField`, `ArxPrefixField`, `ArxDurationField` and `ArxNoteField`, take `Int` without `allowEmpty`, and a `FieldNumber` with it, also with `allowEmpty: false`. So nobody can allow none and not hear of it. In their options and models it is always a `FieldNumber`.
- A field for letters or a code could always be empty. With `allowEmpty` left out it is as it was, and has no such place. `false` is "there has to be something", without the mark of `required`.
- In a model: `isKnown`, `isEmpty`, `setUnknown()`, `clear()`, `setAllowEmpty(_:)`. An `ArxTagField` and an `ArxGradientField` are always known: `setUnknown()` does nothing there.
- **The dial is on the place for none only if somebody went there**, and on the eye of a password likewise. If your app says a shorter text while the dial is on a letter, it is on the last one that there is, and the next press takes nothing away.
- Other programs that say one part of a date that there isn't get that part, and the rest is that of `today`. The 31st in a shorter month is its last day, and comes back in one that has it.

**A colour well, a date on wheels and a calendar have the same three**, by the same words:

```swift
@State private var flag: String? = "#3d9bff"
@State private var booked: FieldDate? = .empty                          // A day, .empty, or nil
ArxColorWell(label: "Flag", value: $flag, allowEmpty: true)             // A place for none at the end of its row
ArxDatePicker(label: "Leaves", value: $leaves, allowEmpty: true, today: "2027-01-05")          // Below its wheels
ArxCalendar(label: "Booked", date: $booked, allowEmpty: true, first: "2027-03-03", last: "2027-04-20")          // In its last row, where no day ever is
ArxCalendar(label: "Day", date: $always)                                // An ArxDate, and ArxDates in the callbacks, as ever
```

- Without `allowEmpty` none of them is ever empty: the empty text is as nothing said, and there is no `required`. Who needs a value that is still missing draws the field.
- From none a hand begins with black, or with `today`. Opening the picker of a well sets nothing, though it shows black, as an `ArxColorPicker` has no none. What nobody knows no step changes, and who says which one it is sets it: a tap on a day, a colour, another program.
- `value` of their models is empty for both, and `date` of a calendar and of a date on wheels is then the day that a hand would begin with: ask `isKnown` and `isEmpty`.
- **A calendar has a `first` and a `last` day.** Those beyond are faint, or left out where there is only black and white, and nobody gets there, by the month neither. What you say beyond an end `set(_:)` refuses.
- **The years of an `ArxDatePicker` go by `first` and `last`, and never by its value.** Without them they are 1900 to 2099.

### A time of a day

```swift
ArxTimeField(label: "Wake", value: $time, first: "05:00", last: "09:30")        // "06:45"
ArxTimeField(label: "Bell", value: $bell, step: 1, twelve: true)                // "18:45:30", which a person sees as 6:45:30 PM
```

**Seconds never come or go:** `06:45` and `06:45:00` are two values. One that has seconds has a part for them, whatever `step` says, and a paste without them is refused. `step` says it while there is no value. `twelve` is for the person's eyes, and the value is `18:45` all the same: an A or a P on a keyboard says which half, from any part.
`first` and `last` are of one day. A night is two fields, one for each end. `ArxTimePicker` has the same as wheels.

### A length of time in steps

```swift
ArxDurationField(label: "Nap", value: $nap, step: 300)                          // 0:55, 1:00: every five minutes
```

`step` is in seconds: 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 or 30, or so many minutes. Any other counts as 1. With whole minutes there is no part for seconds. A length between two steps is shown and won't do, for the reason `between_steps`, as somebody may be on the way to another one. From there a turn goes to the next step.

### What only your app has

`ArxUnseenField` is for a text that is kept elsewhere and never comes to the screen. It says "Entered", and what somebody types takes the place of all of it:

```swift
ArxUnseenField(label: "Search", entered: kept != nil, mark: revision, value: $draft, onDone: { text, from, entered in
    guard from == revision else { return }                  // Another one was there by then. What was typed stays, and the next press means that one
    keep(entered ? text : nil)                              // Then `entered`, `mark` and an empty `draft` say that you have it
})
```

- `mark` is any text that is another one each time that yours is set. It is never shown, said or written, not to VoiceOver either, and only comes back as `from`: that of the one that was there when they began, or that they were told of since they gave it the first time. Is it another one by now, that stands below the box.
- **Whether there is one is always yours to say.** `entered` is what you give, whatever a person did, and `nil` is that nobody knows.
- It isn't an `ArxSecretField`: that has what is typed and hides it. Here what is typed can be read, and is all that the text field of the system ever has. Others hear "Search: Entered" and no more, not even that somebody types. The system corrects and fills in nothing there.
- With a model, `wasTaken(mark:)` says all three at once.

**VoiceOver has the name of a field, and never takes its value or its prompt for one:** its `label`, or without one the kit's word for its kind, such as "Password". The text field of the system in it is called the same. So give a label also where you write the name yourself,
or say it with `.accessibilityLabel`. A prompt is a hint, after the name and the value, and only while there is nothing in the field. The place for none is a button: "Port, None".

**What is pasted is taken whole or not at all,** without the spaces around it. If it isn't a value nothing changes, and the field says why, until something else happens there:
`refused` has that reason. `1.2.3.4/24` never becomes 1.2.3.42 in a field for an address. In a text it goes in where the dial or the caret is, and all of what that makes has to be a value.
The text field of the system can't say whether something was pasted, spoken or suggested. So there a text is refused if it can't be in the field (too long, or not one line), but not because it
isn't finished yet. In a field for a host it has to be one.

By dial, a press holds a part of the field, and turning changes it. By hand, a tap holds a part and dragging up and down turns it. VoiceOver reads a field as one thing
whose parts can be adjusted. Text comes from the keyboard of the system: text fields are the system's own, a password is a `SecureField`, and a code offers the
one from a message. A round or a tiny screen has no system keyboard, so there a tap opens the kit's in a sheet, with the text above it. `StageView(keyboard:)` decides
otherwise. **On a watch it is always the system's**, with dictation and whatever else it has: the kit's keys would be too small for a finger there. The crown turns letters all the same.

Everything goes from the left to the right, in every language and on every platform. Only words follow their script.

A password is never in the document, in a context or in `more`, and its options print without it. Others only hear whether there is one.

Nobody can count its letters either: nothing that others get says that one came. Swift can't overwrite a text in memory, so it isn't.

The arithmetic is in a library of its own, `ArxenalMath`, without SwiftUI: `IPv4`, `IPv6`, `Network`, `MAC`, `HostKind`, `RGBA`, `ColorSpace`, `ColorGradient`, `ArxDate`, `DateSetting`, `LengthForm`, `Series`, `Conversion`,
`QRCode`, `Letters`, `Key`, `Octets`, and what sensors measure: `Quantity`, `Measures`, `Orientation`, `Air`, `PlaceText` and `TimeOfDay`. Dates are counted there and never asked of the system's calendar, so they are the same on all platforms.

In an `ArxTagField` a comma or Return adds what was typed, and a text with commas is pasted whole or not at all. An `ArxComboBox` is a select with a field over its list: when one row is left, being done with the text picks it.

A search field narrows a list with this id on the same stage: `ArxSearchField(label: "Find", value: $text).searching("rooms")`.

## What can't be undone

```swift
ArxHoldToConfirm(label: "Delete the log", icon: .trash, onConfirm: erase)          // Held until its ring is full: 1.5 seconds, or `ms`
ArxSlideToConfirm(label: "Power off", icon: .power, onConfirm: off)                // All the way: its end is the yes
ArxReadFirst(title: "Before you sail", text: terms, button: "I agree", onConfirm: agree)
```

None of them is done by one press. Who stops halfway has done nothing, and it says so where the label is, and to VoiceOver, until something else happens there. `refused` has the reason.

- **A slide is confirmed by reaching its end**, by a finger and by every dial. No press is needed there, and a tap on the handle isn't a yes.
- **A crown that can't be pressed can't hold anything.** So on a watch a tap beside all controls while the mark is on something to hold asks, as below, and the next such tap is the yes. With a slider that tap takes the handle, and turning it ten steps to the end confirms. A finger can slide, and hold, on a watch as well.
- What is held ends when the finger goes elsewhere, the dial turns, something covers it, it is disabled or hidden, or the app isn't in front any more. A slide that was interrupted begins anew.
- **How long it was held goes by the times of the events**, so a short tap never confirms, however busy your app was. With a dial of your own say when it was: `stage.pressDown(at: .seconds(event.timestamp))`.
- **Who can only activate things**, with VoiceOver, Switch Control, Voice Control or a keyboard, can't hold or slide. A click has no length, so it never confirms. It asks: a button comes that says "Confirm: Delete the log" and has the focus. Activating
  that is the yes. It goes when they go elsewhere, begin to hold or slide, or something covers or disables it, and never by itself. In code that is `stage.click(_:stop:)`: call it for whatever of yours activates things without a finger or a dial.
- Another program can't press them either: `.invoke` is refused, and `.confirm` has to have the key of what a person saw.

```swift
stage.registry.operate("delete-the-log", .confirm, in: seen)
```

How long something is held is the only thing here that goes by time. A test hands in its own, with `Stage(sleep:clock:)`.

## What sensors say

```swift
ArxThermometer(label: "Outside", value: outside, unit: .f, feels: feels, age: 120)
ArxCompass(label: "Course", heading: heading, target: 300, onCalibrate: { sensor.calibrate() })
ArxBarometer(label: "Pressure", value: now, samples: today)                                   // How it changed in three hours, if they go back that far
```

- **The kit reads nothing**: not CoreMotion, CoreLocation, the battery or a clock. Your app does, and hands in what it knows. How old that is, it says with `age`.
- **Not known is nothing, and never 0.** Every value is optional. `nil`, and what isn't a number, is drawn as `--` and said as "not known". Out of range, not on a finger and no fix are states of their own.
- **Values come in one unit**, the first of their `Quantity`: °C, hPa, m, m/s, g, l, Wh. `unit` only says what is written. What is written and what it counts as are rounded alike.
- **What is good, dry or strong is data**: `zones` has where each part begins and ends, a word and a tone. The defaults are named for whom they follow, in the documentation of the option. A `word` is the id of one of the kit's, or your own words.
- **What a sensor can be told is a button of the component**, there if you give the callback. Zero and tare are a press; calibrating and resetting are held and confirmed. The component keeps nothing of it: hand in other values.
- What changes moves there, an angle the shorter way, and not at all for who doesn't want motion. What wasn't known before is there at once. Nothing moves by itself.

`Orientation.tilt(gravity:)` and `heading(gravity:field:)` in `ArxenalMath` make angles of what an accelerometer and a magnetometer say. Look at their axes first: those of `CMDeviceMotion` aren't the same.

## An order, a pad, a drawer

`ArxReorderList(items: $rooms)` puts the items in another order: by its handles, by dial (a press takes one, turning moves it), by the keys, and with the actions "move up" and "move down" of VoiceOver.
An `ArxPad` is two ranges. One dial sets x and then y; an app with two dials calls `nudge(x:y:)` of the model. A drawer closes before it says where somebody goes, so that `onChange` can open something else:

```swift
.arxDrawer(isPresented: $open, DrawerOptions(title: "House", choices: places, chosen: here, onChange: { go(to: $0) }))
```

## Dates and time

No component knows what day or time it is. A date field is told with `today`, and a countdown and a stopwatch are given a clock: any function that gives milliseconds, or `ArxClock.running`.

```swift
ArxDateField(label: "Departure", value: $day, week: true)                                          // "2026-12-28", whatever order it is shown in
ArxCountdown(label: "Tea", length: 240_000, clock: ArxClock.running, onDone: ring)
ArxTimePicker(label: "Lap", hour: $hour, minute: $minute, second: $second)                         // A third wheel. Without `second` there are two, as before
```

A time picker with a `second` calls `onTime(hour, minute, second)` for each change, after `onChange` where the hour or the minute is another. A time that has seconds is never shown as one without: who has such a time gives them.

`ArxClock` is a face with hands or digits as well. It stands still until you give it another `time`. A countdown and a stopwatch only show. To start and stop them give `running:`, or call `start()`, `stop()` and `reset()` of the model.

## Charts

`ArxLineChart` and `ArxBarChart` are drawn by the kit, without Swift Charts. A press holds one, and turning, dragging or VoiceOver's adjustable action goes from point to point. It is on the last one until somebody goes elsewhere: bind `point:`, or give -1.

**A value that is `nil` is a hole:** nobody knew it then. No line goes through it, it is in no scale, and a value alone between two is a dot. The dial goes to it as to any other, and it says that it isn't known.

```swift
ArxLineChart(label: "Heat", points: days.map { ChartPoint(label: $0) },
             series: [ChartSeries(label: "Inside", values: inside), ChartSeries(label: "Outside", values: [3, 7, nil, 9])], leastStep: 0.5, unit: "\u{B0}")
```

- **Several lines** have a name each, which stands below with its value at the point that the chart is on. They differ in colour, in how they are drawn and in their dots, so many who can't go by colour can tell the first four apart. The points only say what the values stand for, and can be left out. `ownScales` is for what can't share a scale, such as °C and %: then no numbers stand beside them.
- **`leastStep`** is the values' own smallest step, as you or whoever measures says it. A line never spans less than ten of these, so what hardly changes looks so. Without it the line fills its height, and nothing is guessed. `ArxSparkline` and `ArxReading` have it, too.

## A value that others say, and words that go by

```swift
ArxReading(label: "Room", value: room, step: 0.5, unit: "°C", past: lately)      // nil shows as --, and is a hole in `past`
ArxReading(label: "Door", text: "Open")
ArxMarquee(text: song, moves: !isStopped)
```

- **An `ArxReading` is offered to others, who can do nothing with it.** The dial passes it by. `past` is a small line beside it, or below if there is no room, and only for who looks or listens: it isn't in the document. Where not all of it fits the newest is drawn.
- Take the component of a sensor if there is one, an `ArxStat` for one large number, an `ArxGauge` for one on a scale, and a reading for one of many.
- **An `ArxMarquee` moves only while its words are too long for their place**, and not at all with Reduce Motion, in a skin that doesn't move, or with `moves: false`. Then they are cut. VoiceOver has all of them, once, and they never change as they move. Where they are follows from the clock, `ArxClock.running` or your own, and nothing else follows from that.
- **Give people a way to stop it** if it moves for more than five seconds beside other things to read: that is `moves`, and a button of yours. `Gallery` has one.

Everything that only shows something says in words what that is: `reads` of its model, such as "Outside: 5 points, from 3° to 12°, last 11°". VoiceOver reads that.

## Words

All that the kit says itself, on the screen, to VoiceOver or to other programs, is in `ArxWords`, by ids that stay the same in every language. To translate it, copy
`Translations/ArxWords.xcstrings` into the app and add languages; Xcode asks for the forms that a language has for numbers. A name in braces, such as `{n}`, is where a value goes, and has to stay.
Or set a function, for all or for some. `count` is always a number: for 2^64 it is 100, which is said as any large one.

```swift
ArxWords.translate = { id, count in id == "hosts" ? (count == "1" ? "{n} Gerät" : "{n} Geräte") : nil }     // Nothing leaves it as it is
```

What stands between two parts that are read out is a word, too: `joined` and `sentences`.

No id of a component is made from one of these words: a menu without a label is `more` in every language. The labels that you give do make ids, so give an `id` as well if you translate them.

## For other programs

Every stage says what is on it as plain data, and can be used through that:

```swift
stage.registry.boot = launchID                   // Once, so that keys of two starts differ
stage.registry.onChange { send(stage.registry.json(.init(app: "lamp", title: "Lamp"))) }

let seen = stage.registry.key                    // "main#…", also in the document
stage.registry.operate("brightness", .nudge(2), in: seen)
stage.registry.operate(["id": "pump", "op": "flip", "on": true, "key": .string(seen)])      // The same as data
```

- Ids come from labels and are unique: a second "Intro" is `intro-2`, also in a list. `back` leaves what is open, and no
  component gets that id. It isn't offered for a dialog with `canLeave: false`.
- Each page and each thing that is open has a key. `operate(_:_:in:)` with another key than that of what is offered now does nothing
  and answers `.stale`. Without a key, whatever has the id now is used. A stage gives a new key when nothing of what was on
  it is left; if something stays from page to page, name them: `StageView(stage, page: "settings")`, or call `newPage()`.
- A flip says which way: `.flip(on: true)`. Without that it is refused, and if it is so already nothing happens. Play is such a switch, too, called "Play" also while it plays:
  a pause that arrives after the end of a song never starts one.
- A value to look at is a `.reading`: its state has `value`, a number, a text or null, and `unit`. Every operation on it is `.unsupported`. It has no `enabled`, also in something that is disabled.
- **`says` of an affordance is optional.** `nil` is that the app has no words, so write the number. `""` is that it has words and none for this value: then write nothing, or that it isn't known, and never the number.
- **`ShownAs` is for a program that shows a page on something else**, such as a row of knobs or a small screen. `ShownAs.table` has what each component can be shown as, `ShownAs.gets(control:device:)` and `gets(page:device:)` say what a device gets, and `ShownAs.fits(_:as:of:beside:)` whether a way to change something can be that part. All of it is data, as in the document.
  `ShownAs.gets(field:device:)` is for one value that has a type, such as an address or a date. Such a value is always a text in one form, and so are its limits: a length of time is `1:30:00`, which `LengthForm.value(ofSeconds:)` writes and `LengthForm.seconds(ofValue:)` reads, as the field itself has seconds. A port is
  `"8443"`. `limits.step` of a length and of a time is its `step`, 60 for whole minutes: since round 18 a length can have others. `limits.empty` is `allowEmpty`. A value that is left out is one that nobody knows, and `""` is none: each needs a component that can show just that, which `unknown` and `empty` in `ShownAs.table` say. Of a type that the table doesn't have only the app's words go on, never the value.
  A `text` that is `private` is one for an `ArxUnseenField`: say `mark` in place of the value, which goes to nobody also if you say it all the same. `begins_with_one` in the table is for a picker that would show a value of its own where there is none.
- **How many options a component for a choice takes** is in `ArxCatalogue.most` as well, beside those for a list: 7 for `segmented` and `bottom_bar`, 256 for `radio`, `tabs` and `wheel`. `ArxCatalogue.none` has those that can show that none is chosen, or that nobody knows which. A wheel always shows one, so it isn't in there.
  Give `options` and `selected` of a choice to `ShownAs.gets(control:device:)`, and it goes by both.
- **Whether the names fit says the component**, before you make it: `fits` of `ArxSegmented`, `ArxBottomBar`, `ArxTabs`, `ArxRadio` and `ArxWheel`. Never go by the number of letters.

  ```swift
  let wave = SegmentedOptions(label: "Wave", choices: waves)
  if waves.count <= ArxCatalogue.Most.segmented, ArxSegmented.fits(wave, width: 320, on: stage) { … } else { … }                   // Else a plain row that opens a list
  ArxRadio.fits(RadioOptions(choices: waves), width: 320, height: 200, skin: .paper, metrics: Metrics(size: size, partOf: screen))   // Without a stage. Set `textScale` as the person did: `Metrics.textScaleOfTheSystem`
  ```

  With a skin and `Metrics` it needs nothing that is drawn, and all but that of a wheel can be asked on any thread. A row of `ArxRadio` has no icon, and one that you give takes no room there.
  It goes by the same lines as the view, so what it says is what is drawn. Without a width it is one as wide as a column. Ask again when the options, the width, the skin or the size of the letters are others.
- What nobody knows has `isKnown` false. In the document `value` is null then, and a toggle has no `on`.
- Several things of which one is what is set are a `.choice`: segmented controls, radio groups, tabs, wheels, units and the like. Its state has `options`, `selected`, and `default` if you gave `resetTo`. `.choose("saw")` sets it, and `.select` still does. What is gone through is a `.list`, and so is a wheel with more than 256 values.
- `default` is in the state of a switch, a choice and a range, and `reset()` puts it back. What says `passing` is of the moment, such as how far a song is: leave it out if you keep how a page is.
- What belongs to one component has the same `together` in `more`, the id of that: the ends of a range, the stages of an envelope, the parts of a strip.
- **The sections of a page** are your app's, and only the document has them. A device with few controls looks at one of them. Say what is in each by its id, and what it is called there, next to the name of the section. On the page, in VoiceOver and in `list()` it keeps its whole name:

  ```swift
  stage.registry.json(.init(app: "synth", groups: [PageSection(id: "filter", label: "Filter", has: ["cutoff": "Cutoff", "filter-envelope-attack": "Attack"])]))
  ```

  A section of which nothing is there just now is left out. An empty name leaves the whole one, and a section without a label is called by its id.
- `registry.more` has what the document has no place for: why something is disabled, what fields say, which items are chosen, and what has to be confirmed, with all that has to be read before that.
- A PIN pad only says that it is there and whether it is locked. Neither its digits nor how many there are is in a document, in what VoiceOver reads, or in what is printed. A QR code never says what is in it.
- What makes no sense is refused with `.badArguments` and changes nothing: a number that isn't finite, or a switch set to
  anything but 0 or 1.
- An operation on a field has to say something: `.write("")` is none, where there may be none, and as data a `set` without `option` is refused with `.badArguments`.

## An agent's surfaces

[A2UI](https://a2ui.org) 1.0 lets an agent describe a screen as messages. `ArxenalA2UI` is a library of its own in this package, so an app that doesn't add it has nothing of it. It takes the messages, keeps the data, draws each surface with
the kit's components, and hands you what goes back. It has no network in it: how messages come and go is yours. [The contract](../catalogue/a2ui/README.md) says what it does, for all platforms alike.

```swift
import ArxenalA2UI

let agent = A2UIRenderer(openURL: { open($0) }) { message, dataModel in connection.send(message, dataModel) }     // ArxValue is Codable
let stages = A2UIStages(agent, stage: { _ in Stage(skin: .paper) })

connection.onText = { agent.receive($0) }           // One message, a list of them, or lines

A2UISurfaceView(stages, "main")                     // One surface, wherever you want it. stages.surfaces has all of them
```

- **Tell the agent what this can show:** `A2UIRenderer.capabilities`, wherever your transport has a place for it. That is the kit's own catalog (`../catalogue/a2ui/arxenal.catalog.json`), and A2UI's basic one.
- **One renderer is for one agent.** With two, neither's data goes along to the other.
- **Each surface has a stage of its own:** `stages.surface("main")?.stage`, with its dial and its registry. So nothing of an agent covers your screen or is taken for yours. Say outside of it whose it is: an agent can write what it wants in there.
- **It takes the focus from nobody.** With `isAlone: true` a surface is all that there is on the screen, as on a watch, and takes the keys and the crown. After an agent opened something the first press only shows where the dial is.
  For something else of yours that opens by itself, `stage.isAsked = false` while it does so means the same.
- **No address is opened and no picture is loaded unless you say so:** `openURL`, only for a person and only http and https, and `allowsPicture`. What you load you hand in as `picture:` of the stages; call `picturesCame()` when it is there. A picture that is in the message
  itself is read here.
- **What was typed goes out only with an action, and a password only with one that names its very place.** `dataModel` is what goes along, if the agent asked for it.
- **A pattern of an agent has an end:** 5000 steps, 1 million things to look at for one pattern in one text, and 2 million for all of them in one drawing of a surface. What a person does before that has 2 million of its own, and so has each question that a field asks while somebody types. What goes by typed text has as much of its own, so an agent can't read by that what somebody typed. It is counted
  alike on all platforms, to the last one. A class counts as many as are written in it, so `\w` is one, and `email` is a pattern like any other. One that goes too far has taken what there was for it, and no more of what is there for the others. What is beyond can't be read as a pattern, and the agent hears so. It goes by what is done and not by the clock.
- **Nothing in the data where a field looks is a field that nobody has filled in yet**, and not one that nobody knows. The empty text there is none, also for a number, where the field has `allowEmpty`.
- `limits` can be lowered, these too, `words` and `language` changed, and `now` is the clock of the `timestamp`. Nothing goes by it.
- Give the messages as text, as they came. As an `ArxValue` their names have no order any more, so faults are told in that of the alphabet.
- To handle what is on a surface as data: `agent.entries(of: "main")`.

`Gallery` has a page where messages can be pasted: `Example/App/AgentPage.swift`.

## Skins and screens

`.graphite`, `.paper`, `.hairline`, `.bubble`, `.ink`, `.console` and `.xlinx`. Setting `stage.skin` changes everything and keeps all
state. `skin.hardToRead` names the first pair of colours that is hard to read.

For one of your own, write a [seed](../catalogue/README.md): a page, an accent and whatever else matters to you. `arxenal-skin make` works out every colour on every ground from it, and
the app loads what it wrote while it runs. `skin.colors` alone doesn't change buttons.

```swift
let skins = try Skin.all(json: text)                                // harbour_dark and harbour_light
stage.skin = try Skin(json: text, id: "harbour_dark")
```

**The system wins** (330). `StageView(skins: skins) { … }` uses the first that is as dark or as light as the system, or else the first, and another one once that changes. Text grows with Dynamic Type, and with Increase Contrast lines are stronger and no text is faint, in any skin. The accent is always the
skin's, and not that of the app or the system. `skins.fit(dark:)` and `skin.isDark` say the same for a `Stage` of your own.

All that is drawn with is looked for when the file is loaded. One that was made with an `arxenal-skin` from before the ninth round lacks colours and is refused, with the id of the skin and what it lacks (`FactoryError.skin`): make it again.

A round screen is `StageView(shape: .round)`. A stage of less than 128 points on its short side has the tiny layout: lines
of 12 to 20 points, letters of 8, less around things, and fewer words (no details, no cover, a keypad in two lines). It is made for
looking at and for a dial, not for fingers.

**One control in a page that your app draws itself** is no small screen, though it is low. Say so, or it gets the tiny layout: `StageView(partOfPage: true) { ArxSlider(label: "Level", value: $level) }`. Then its sizes are those of the window that it is in, and only its width and height are its own. It fills these with the background of its skin, and nothing beyond.
A `Metrics` of your own has `Metrics(size:partOf:)`. Several of them on one page can share a `Stage` only if they are in one `StageView`.

## See it

`Gallery()` is a view with every component and a switch for the skin. Each has a preview in
`Sources/Arxenal/Generated/Previews.swift`.

**On your own iPhone or Apple Watch:** open `Example/ArxenalGallery.xcodeproj` in Xcode and choose the scheme `Gallery`, or `WatchGallery` for the watch. In the target's
"Signing & Capabilities" choose your team, and change the bundle identifier if Xcode says that it is taken. Choose your device above, and press Run. The phone has to be in Developer Mode
(Settings, Privacy & Security), and asks once whether you trust yourself (Settings, General, VPN & Device Management). In a simulator none of that is needed. `-component slider -skin paper`
in the arguments of the scheme begins on a page in a skin, `-component a2ui` on the one for what agents say, `-component part` on a page that isn't the kit's and has one control of it, `-component own_scene` on what an app needs for a scene of its own, and `-shape round` shows the round screen. The project is made from `Example/project.yml` with XcodeGen; you only need that to change it.

For pictures of all of them in all skins and five sizes:

```sh
ARXENAL_PICTURES=/some/directory swift test --filter PictureTests      # ARXENAL_ONLY=slider,synth ARXENAL_SCREEN=tiny for some
```

## Work on it

In this folder. `swift` finds the `Package.swift` above it.

```sh
swift test
python3 Scripts/generate.py            # After the catalogue changed. --check only says whether something would
ARXENAL_CATALOGUE=/some/other/catalogue swift test                      # Both go by another one if you say so, such as that of a round that isn't in ../catalogue yet
ARXENAL_FUZZ_SEEDS=100 swift test --filter FuzzTests                    # Anything at all on every page, for longer than usual
swift test --filter ArxenalA2UITests                                    # Every case of ../catalogue/a2ui. ARXENAL_FUZZ_SEEDS counts for them, too
swift test --filter A2UISet                                             # Each component with each option taken away, put back and as others, and everything done to it: is it as one that is made anew, and does it look so?
swift test --filter A2UISaysNo                                          # An app that says no, to everything that a hand and others can do to every component
ARXENAL_SET_ALL=1 swift test --filter 'A2UISet|A2UISaysNo'              # Both with every way, and every picture. Half an hour. ARXENAL_SET_LOOK=/some/directory has the pictures that differ, ARXENAL_SET_ONLY=row,wheel does some
ARXENAL_SMALL=1 swift test --filter FingerTests                         # What is smaller than a finger, and how small

# In a simulator, one of them at a time. The tests of all pages take a quarter of an hour; TEST_RUNNER_PAGES=slider,dial before it does some of them
xcodebuild test -project Example/ArxenalGallery.xcodeproj -scheme Gallery -destination "platform=iOS Simulator,name=iPhone 17" -parallel-testing-enabled NO
xcodebuild test -project Example/ArxenalGallery.xcodeproj -scheme WatchGallery -destination "platform=watchOS Simulator,name=Apple Watch Series 12 (46mm)" -parallel-testing-enabled NO
```

`Sources/Arxenal/Generated`, `Sources/ArxenalMath/Generated`, `Sources/Arxenal/Resources`, `Sources/ArxenalA2UI/Resources` and `Translations` are written by that script; change the script or the catalogue, never the files. No other file may have a word in it that
somebody reads, which a test looks for. The tests run every case, page and operation of
the catalogue. What this platform
lacks is in `missing.json`. What changed is in [CHANGES.md](CHANGES.md).

## Tried in a simulator, and not on a device

The tests with `swift test` use the models, and views in a Mac window that nobody sees: `UnseenWindow` in the tests, which is beyond every screen and never takes the keys. Make no other window there, as somebody may be working at that Mac. Those in `Example/PhoneTests` and `Example/WatchTests` run the gallery in the simulators of an iPhone
and an Apple Watch, with iOS and watchOS 27.3, and drive it as a finger, a keyboard and a crown would. [CHANGES.md](CHANGES.md) says what that found.

**Since the sixth round nobody ran those in a simulator.** They compile, also `SoundTests`, `SurfaceTests` and what `CrownTests` has more by now. What they passed was the fifth round. In the ninth `PhoneTests` was started once: it hung for five minutes without beginning a test, and was stopped. Developer mode is off on the Mac that this was made on.
In the eleventh and from the thirteenth to the eighteenth they weren't started either. So **nothing of the sixth to the eighteenth round has ever run on iOS, watchOS or visionOS**, in a simulator or on a device: above all not several fingers on `ArxMpeKeys` and `ArxXyzSurface`, their pressure, a finger in a piano roll, or a control that goes from under a finger. The models were driven with fingers that a test makes up, and the views were drawn on a Mac.

A simulator has no finger, no crown, and the chip of a Mac. So nobody has tried:

- how anything feels: dragging, throwing a page or a list, holding, sliding, and whether a finger hits what it wants,
- a real Digital Crown: its steps, how fast it turns, and what one feels of it,
- VoiceOver, Switch Control or any other help. The tests read what the system would tell them, and ran its audit; nobody listened,
- one-time codes from a message, passwords that are filled in, dictation, and whether iOS asks before something from another app is pasted,
- how fast it is on a phone or a watch, and what it takes of a battery,
- any real sensor: every value came from a test,
- what several fingers play, an Apple Pencil or 3D Touch, and MPE with an instrument,
- whether a phone reads the QR codes, which are those of the catalogue dot by dot,
- an iPad and a Vision Pro: it compiles for both. On a Vision Pro a page may stay where it is if the hand begins on a slider, as it did on an iPhone,
- a String Catalog in a real app: the tests read what Xcode makes of one.

What is known and wasn't changed, as the catalogue or a decision comes first:

- A watch writes its time in white over everything, which is hard to see on a light skin (`Example/Pictures`).
- By touch there is no way to paste into the parts of an address. With a keyboard there is.
- In an `ArxTable` a long word is cut with the largest text, and titles and addresses grow to twice their size and no further.
- Text on a watch replaces a code or bytes as a whole: what the system offers there begins empty.
