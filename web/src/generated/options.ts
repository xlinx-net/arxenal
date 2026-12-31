// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
import type { About, Icon, Width } from "../core/types.ts";
import type { Says } from "../core/ranges.ts";
import type { Reason } from "../core/reasons.ts";
import type { By, StageCore } from "../core/stage.ts";
import type { RangeScale } from "../scales.ts";

export type Tone = "primary" | "neutral" | "success" | "warning" | "danger";
export type Variant = "solid" | "soft" | "outline" | "ghost";
export type Size = "small" | "medium" | "large";
export type Align = "left" | "center" | "right";

export interface Choice {
  /** Its id. Made from its label if left out, with a number if one before it has that id. */
  id?: string;
  /** Its words. */
  label?: string;
  /** Drawn before its words. */
  icon?: Icon | null;
}

export interface ValueText {
  /** For this one: within a millionth of it, or 0.000001 if it is below 1. */
  value: number;
  /** What is written, with its unit. */
  text: string;
}

export interface Mark {
  /** The value. It is on the nearest step, and with a scale that step has this very value from then on. One beyond the ends isn't there. */
  value?: number | null;
  /** A word for it, drawn where there is room, such as "0 dB". */
  word?: string;
  /** Its step in place of the value, on a range with a scale. */
  at?: number | null;
}

export interface GridCell {
  /** The id of its row. */
  row: string;
  /** The id of its column. */
  column: string;
  /** Whether it is on. */
  on?: boolean;
  /** How much. */
  amount?: number;
  /** A colour of its own in place of the tone. */
  color?: string | null;
  /** Somebody keeps it, as the app says. */
  held?: boolean;
}

export interface Band {
  /** It goes from the end of the one before it up to here. */
  to: number;
  /** Its colour. */
  tone: Tone;
}

export interface Point {
  /** What it stands for, such as a day. The first and the last are written below. */
  label?: string;
  /** Its value. Null: nobody knew it then, a hole. It is in no scale, and nothing is drawn there. With `series` it counts for nothing. */
  value?: number | null;
  /** Its id for others. Made from the label if left out. */
  id?: string;
}

export interface ChartSeries {
  /** What it is, such as Outside. Left out: line 2. */
  label?: string;
  /** One for each point, the oldest first. Null, or one that isn't there, is a hole. */
  values?: (number | null)[];
  /** Its colour. Null: by its place among them, as the parts of a donut have theirs. */
  tone?: Tone | null;
  /** How exact its values are written. 0: as the chart's. */
  step?: number;
  /** Written after its values. Left out: that of the chart. */
  unit?: string;
  /** As that of the chart. Null: that one. Of several on one scale the largest counts. */
  leastStep?: number | null;
}

export interface Share {
  /** What it is. */
  label?: string;
  /** How much. Less than 0 is 0. */
  value?: number;
  /** Made from the label if left out. */
  id?: string;
}

export interface Moment {
  /** What it was. */
  title?: string;
  /** Below the title. */
  detail?: string;
  /** When, at the end of the line. */
  time?: string;
  /** The colour of its dot. */
  tone?: Tone;
  /** False if it is still to come. */
  done?: boolean;
}

export interface QrDots {
  /** From 1 to 10, or 0 for none. */
  version?: number;
  /** How many dots at a side. */
  size?: number;
  /** Which pattern lies over it. */
  mask?: number;
  /** 1 for a dark one. */
  dots?: number[];
}

export interface KeyValue {
  /** The name. */
  label?: string;
  /** What stands across from it. Nothing is read out as not set. */
  value?: string;
  /** For set_value. Made from the label if left out. */
  id?: string;
}

export interface BadgeItem {
  /** What is in it. Nothing: a dot. */
  text?: string;
  /** Its colour. */
  tone?: Tone;
  /** How it is drawn. */
  variant?: Variant;
}

export interface ListItem {
  /** Its id. Made from its label if left out, with a number if one above it has that id. */
  id?: string;
  /** Its words. */
  label?: string;
  /** A second line below the label. */
  detail?: string;
  /** Drawn before its words. */
  icon?: Icon | null;
  /** The colour of its icon. Danger also colours the label. */
  tone?: Tone;
  /** Marks it as the one that is chosen now. */
  chosen?: boolean;
}

export interface MenuItem {
  /** Its words. */
  label?: string;
  /** Drawn before the words, or alone in a circle. */
  icon?: Icon | null;
  /** Danger for what can't be undone. */
  tone?: Tone;
  /** Called when it was picked. */
  onPress?: (() => void) | null;
  /** Its id. Made from its label if left out. */
  id?: string;
}

export interface TreeNode {
  /** Made from the label if left out. */
  id?: string;
  /** What it says. */
  label?: string;
  /** The id of the one that it is in. Nothing: it is at the top. One whose parent isn't there is left out, with all that is in it. */
  parent?: string;
  /** Before its label. */
  icon?: Icon | null;
  /** At its end, smaller. */
  detail?: string;
}

export interface TransferItem {
  /** Made from the label if left out. */
  id?: string;
  /** What it says. */
  label?: string;
}

export interface Unit {
  /** Such as °F. */
  label?: string;
  /** Made from the label if left out. */
  id?: string;
  /** One of these is so many of the first unit. */
  factor?: number;
  /** None of these is so much of the first unit: °F has -17.77778 beside °C. */
  offset?: number;
  /** How far a step goes in this one. 0 is as far as the component's. */
  step?: number;
}

export interface DialogButton {
  /** Its words. */
  label?: string;
  /** Danger for what can't be undone. */
  tone?: Tone;
  /** Called when it was pressed. The dialog is closed by then. */
  onPress?: (() => void) | null;
  /** Its id. Made from its label if left out. */
  id?: string;
}

export interface Zone {
  /** Where it begins. This is in it. */
  from?: number;
  /** Where it ends. This isn't in it any more. */
  to?: number;
  /** The id of a word in cases/words.json, or the app's own words if there is none with that id. Empty: nothing is said. */
  word?: string;
  /** Its colour. */
  tone?: Tone;
}

export interface Sample {
  /** When, in seconds since anything, the same for all. */
  at: number;
  /** hPa. */
  value: number;
}

export interface TankMark {
  /** Percent. */
  at: number;
  /** Beside the line. */
  label?: string;
}

export interface Swatch {
  /** The colour, as #rgb or #rrggbb, also without the # and in capitals, or with an alpha channel. */
  color: string;
  /** What it is called for others. The colour as text if left out. */
  name?: string;
}

export interface GradientStop {
  /** From 0 to 1. */
  at?: number;
  /** The colour, with its alpha channel. */
  rgba?: string;
}

export interface Verdict {
  /** It will do. */
  valid?: boolean;
  /** Words for a person. Left out, those of the reason. */
  why?: string;
  /** The id of the reason, from cases/reasons.json or the app's own. Left out: not_valid. */
  id?: string;
}

export interface EnvelopeStage {
  /** Its id. Made from the label if left out. attack, hold, decay, sustain and release have their names in words.json. */
  id?: string;
  /** What it is called. Left out: the word for its id. */
  label?: string;
  /** How long it takes, in ms. Null: it lasts as long as the note is held. */
  time?: number | null;
  /** Where it ends, from 0 to 1. Null: at the level of the next stage that has one, as a decay ends at the sustain. */
  level?: number | null;
  /** Its level can't be set: an attack always ends at 1, and a release at 0. */
  fixed?: boolean;
  /** How it gets there. 0 is straight, up to 1 is quick at first and then slower, and down to -1 the other way: cases/shapes.json. */
  curve?: number;
  /** What its time is put back to. */
  defaultTime?: number | null;
  /** What its level is put back to. */
  defaultLevel?: number | null;
  /** How long it is as a share of its longest, from 0 to 1, where nobody knows the ms. It goes before `time`. Null: it says a time, or lasts. */
  place?: number | null;
  /** How many whole steps `place` has. 0: 200. */
  steps?: number;
  /** What its place is put back to. */
  defaultPlace?: number | null;
  /** How many whole steps its level has. 0: it goes by hundredths, and has no scale. */
  levelSteps?: number;
  /** Asked what to write in place of its time, or its place. Null: the kit writes that itself. */
  timeSays?: Says;
  /** The same for its level. */
  levelSays?: Says;
}

export interface SequencerStep {
  /** The id of its row. Empty with one row that has no name. */
  row?: string;
  /** Which one, from 1. */
  step?: number;
  /** Whether it is on. */
  on?: boolean;
  /** How much, from 0 to 1. Only with `amounts`. */
  amount?: number;
}

export interface RollNote {
  /** Its id. Left out: note-1 and so on. */
  id?: string;
  /** Its number in MIDI. */
  note?: number;
  /** Where it begins, in quarters from the beginning. */
  at?: number;
  /** How long it is, in quarters. */
  length?: number;
  /** From 1 to 127. How strong its colour is. */
  velocity?: number;
}

export interface RollEdit {
  /** Of all notes that are other ones, new or gone. */
  ids: string[];
  /** As they were. Those that are new aren't here. */
  before: RollNote[];
  /** As they are. Those that are gone aren't here. */
  after: RollNote[];
}

export interface Clip {
  /** The id of its track. */
  track?: string;
  /** The id of its scene. */
  scene?: string;
  /** What it is called. */
  name?: string;
  /** What it does. */
  state?: "empty" | "stopped" | "queued" | "playing" | "recording";
  /** A colour of its own in place of the tone. */
  color?: string | null;
}

export interface LaneNote {
  /** Its id. Left out: note-1 and so on. */
  id?: string;
  /** Its number in MIDI. */
  note?: number;
  /** When it begins, in quarters, or in whatever `time` is. */
  at?: number;
  /** How long it is. */
  length?: number;
  /** Which hand is to play it: a letter on it, and left_tone for the left one. */
  hand?: "none" | "left" | "right";
  /** What became of it, as the app says. due: it is to be played now. hit and missed: it was, or wasn't. */
  state?: "waiting" | "due" | "hit" | "missed";
  /** A colour of its own in place of the tone. Null: the tone. */
  color?: string | null;
}

export interface MpeNote {
  /** As the platform calls it, until it is gone. Below 0 are the kit's own: -1 is the one finger of a platform that has only one, and -2 the dial. */
  finger: number;
  /** The one that it began as, and it stays that. */
  note: number;
  /** Of the zone's members, from 1. 0: it has none. */
  channel: number;
  /** From 1 to 127. */
  velocity: number;
  /** Semitones from the note, by how far it slid to the side. */
  bend: number;
  /** Up and down the key, from 0 to 1. */
  slide: number;
  /** From 0 to 1. Null: the hardware doesn't say, and that isn't 0. */
  pressure: number | null;
  /** At its end how fast the finger went up, from 0 to 127. 64 where nobody measures that. */
  lift: number;
}

export interface Finger {
  /** The platform's own number for it, the same until it is gone. */
  id?: number;
  /** From 0 to 1, to the right. */
  x?: number;
  /** From 0 to 1, up from the edge towards the player. */
  y?: number;
  /** From 0 to 1. Null: the hardware doesn't say. */
  pressure?: number | null;
  /** How fast it came down, from 0 to 1. Null: nobody measured it. */
  speed?: number | null;
}

export interface XyTarget {
  /** Its id. Made from the label if left out. */
  id?: string;
  /** What it is called. */
  label?: string;
  /** What it is now. */
  value?: number;
  /** The lowest value. */
  min?: number;
  /** The highest. */
  max?: number;
  /** How far one step goes. */
  step?: number;
  /** Written after the value. */
  unit?: string;
  /** Values that matter, each on a step. They are drawn, and others get them. The dial stops on one: it takes one more step in the same direction to go on. */
  marks?: Mark[];
  /** As that of a slider. */
  scale?: RangeScale | null;
  /** How many whole steps the scale has. 0: 200. */
  steps?: number;
  /** What it is put back to, and where a spring goes. Others get it. */
  resetTo?: number | null;
  /** Asked what to write in place of its value, on whichever axis it is. Null: the number and its unit. */
  says?: Says;
}

export interface SurfacePad {
  /** Its id. Made from the label, or pad-1 and so on. */
  id?: string;
  /** On it. */
  label?: string;
  /** It is lit, as the app says. Pressing one changes nothing about it. */
  lit?: boolean;
  /** A colour of its own in place of the tone. Null: the tone. */
  color?: string | null;
  /** What it plays, for the app: a touch says it again. Its name is written if there is no label. -1: none. */
  note?: number;
}

export interface SurfaceFader {
  /** Its id. Made from the label, or fader-1 and so on. */
  id?: string;
  /** At its lower end. */
  label?: string;
  /** From 0 to 1. */
  value?: number;
  /** A colour of its own in place of the tone. Null: the tone. */
  color?: string | null;
}

export interface SurfaceTouch {
  /** As the platform calls it. Below 0 are the kit's own: -1 is the one finger of a platform that has only one, and -2 the dial. */
  finger: number;
  /** The id of the pad or the fader that it came down on, and it stays that. Empty: none. */
  on: string;
  /** Of that pad. */
  note: number;
  /** From 0 to 1, to the right. On a pad it is where on that, and else where on the surface. */
  x: number;
  /** The same, up. */
  y: number;
  /** From 0 to 1. Null: the hardware doesn't say. */
  pressure: number | null;
  /** At its beginning how hard it came down, and at its end how fast it went up. Null: nobody measured it. */
  speed: number | null;
}

export interface MidiEvent {
  /** What it is. */
  kind?: "note_on" | "note_off" | "poly_pressure" | "control" | "program" | "pressure" | "bend" | "clock" | "start" | "continue" | "stop" | "sysex" | "other";
  /** From 1 to 16. 0: it is for all of them. */
  channel?: number;
  /** The note, the controller, or the program from 0. */
  number?: number;
  /** The velocity, pressure or value, or a bend from -8192 to 8191. Of a sysex how many bytes it has. */
  value?: number;
  /** When it came, in the words of the app. */
  at?: string;
  /** Where from, in the words of the app. */
  port?: string;
}

export interface HandCard {
  /** Its id. Left out: card-1 and so on, which says nothing about it, and which it keeps while the same card is there. Those that lie face down, or did before, all get new ones as soon as they lie in another order, as an id that went along would say where each of them is. */
  id?: string;
  /** Which one: "QH", "10S", "JOKER". cases/cards.json has all. */
  card?: string;
  /** It can be seen. */
  faceUp?: boolean;
}

export interface DisabledPart {
  /** The component's own word for it, as in `parts` of shown_as.json: attack, low, tempo. Others that it has are what their ids end with, with hyphens: attack-level, loop-from. Of an xy_field it is the id of a target. One that it hasn't counts for nothing. */
  part: string;
  /** For a person. Others get it, and it isn't drawn, as with `why_disabled`. */
  why?: string;
}

export interface PartName {
  /** Which, by the same word as in disabled_parts. */
  part: string;
  /** What it is called: a noun as it stands alone, such as Halten. Empty: it is written nowhere, for who writes it beside the component, and others hear the kit's own word, as something has to be there. */
  name?: string;
  /** What is written where only a letter stands for it, as on the switches of a strip and on the days. Left out: the first letter of the name, or the kit's own if there is no name. Say it where two would have the same. */
  letter?: string;
}

/** What every control takes besides its own options. */
export interface ControlOptions {
  /** It can't be used. The dial passes it by, others see it as not enabled, and if it was held it lets go. */
  disabled?: boolean;
  /** It takes no room, isn't offered, and the dial passes it by. If it was held it lets go. */
  hidden?: boolean;
  /** It waits to be given a control somewhere else, such as a dial that sends MIDI: a frame of short lines around it. Others see it, and it can be used as before. It ends with assign(), or when the app says so, and never by itself. */
  learning?: boolean;
  /** Why, in words for a person. Others get it with the affordance; it isn't drawn. */
  whyDisabled?: string;
}

/** What everything that a person sets to a value takes besides its own options, unless it is a field. */
export interface ValueOptions {
  /** What it is set to wasn't sent yet: a dot. The app or a form says this, the component doesn't find out. */
  changed?: boolean;
  /** What it is elsewhere by now, in words, if that is something else than what it was when the person began. It is said beside or below it, and what it is set to stays. */
  now?: string;
}

/** What every field takes besides its own options. */
export interface FieldOptions {
  /** It has to have something in it, and others hear that. While it is empty it isn't valid, for the reason `required`, whatever `allow_empty` says. One that isn't given a value can begin with none then. Whether there may be none at all is `allow_empty`: that is the one word for it, and this is only the mark of a form. */
  required?: boolean;
  /** What is in it wasn't sent yet: a dot beside the label. The app or a form says this, the field doesn't find out. */
  changed?: boolean;
  /** What it is elsewhere by now, if that is something else than what it was when the person began. It is said beside the label, and what is in the field stays. For a secret it is drawn but never told to others. */
  now?: string;
}

/** What everything that shows what a sensor says takes besides its own options. */
export interface SensorOptions {
  /** How old what it shows is, in seconds, as the app says. It is written below, by its largest unit: 2 minutes ago. Nothing else follows from it. Null: it isn't written. */
  age?: number | null;
}

/** What everything that is several controls together takes besides its own options. */
export interface PartsOptions {
  /** These parts can't be changed now, while the others can. They are dim, the dial passes them by, and neither a finger nor others change them: `enabled` is false, with the reason. The app can still say what they are. While all of it is disabled so are they, each for its own reason if it has one. Everything that isn't in the list can be changed. */
  disabledParts?: DisabledPart[];
  /** This part has the mark of the dial, by the same word as in disabled_parts. For who has the dial itself and a scene of its own, and only draws with this component. The mark is drawn on any stage, also on one without a dial, and is nothing but drawn: the stage's own focus stays where it is, nothing is held, no value changes, and nobody is told. While a part is marked the component draws no other mark. It goes by the part and not by a place of the dial, as one place can be for two parts: x and y, on and amount. Empty, or a part that isn't there: no mark. */
  markedPart?: string;
  /** Who has the dial holds that part, so the mark is that of something that is held. */
  markedPartHeld?: boolean;
  /** What the app calls these parts, in place of the kit's own words: where the component writes a name, and for who hears it. A part that isn't in it has the kit's word. Ids don't go by it, and neither does the word in disabled_parts and marked_part. An envelope's stage and an xy_field's target can have a `label` of their own: this goes before it. */
  partNames?: PartName[];
}

/** What every range between two ends takes besides its own options: how its values lie, and which of them matter. */
export interface RangeOptions {
  /** Values that matter, each on a step. They are drawn, and others get them. The dial stops on one: it takes one more step in the same direction to go on. */
  marks?: Mark[];
  /** Gives it whole steps, and says which values they have. even: as far from one to the next everywhere. log: ten times as much is as far everywhere, for frequencies and lengths of time; only with min above 0. Points: straight between them, for a level in dB; the first is at 0, the last at 1, they rise in both, and their values are min and max. What can't be is even. Null: no scale, unless `steps` says that there is an even one. cases/scales.json. */
  scale?: RangeScale | null;
  /** How many whole steps go all the way on a scale. 0 is 200. Then `step` only says how exact a value is written. */
  steps?: number;
  /** What it is put back to, by reset() or by others, who get it as `default`. With a scale it is taken as it is, and without one it goes to the nearest step. Null: it has none. */
  resetTo?: number | null;
  /** Asked what to write in place of the number and its unit, such as Saw or 1/8. Others get it, too. Nothing: the number. */
  says?: Says;
  /** The number means nothing to a person, such as step 89 of 200 of a range whose values only the app knows: nothing is written for a value that `says` has no words for, and others get `says` as "". */
  onlySays?: boolean;
  /** It is of the moment, such as how far a song is. Others see that: who keeps how a page is leaves it out. One that is sprung says so by itself. */
  passing?: boolean;
  /** A jump would do harm here, as with a heater. Others get it as `takes_hold: pickup`: a control with a place of its own always has to reach the value before it changes it, whatever anybody has chosen for that one. The same counts for the control in the hand here, whatever `takes_hold` says. It doesn't count while nobody knows the value. There is no option to ask for less care. */
  mustReach?: boolean;
}

/** A scrolling column over the whole screen that knows how wide a round screen is. */
export interface PageOptions {
  /** Drawn at the top, and scrolls with the rest. */
  title?: string;
  /** Pixels between what is in it. -1 is the theme's gap. */
  gap?: number;
  /** For a few things: they are in the middle of the screen. */
  centered?: boolean;
  /** Pixels. 0 is the whole screen; otherwise it is drawn as a sheet with a handle. */
  height?: number;
}

/** A button to press, with words, an icon or both. */
export interface ButtonOptions {
  /** Its words. Without them but with an icon it is a circle: then give it an id. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Drawn before the words, or alone. */
  icon?: Icon | null;
  /** How strongly it is drawn. */
  variant?: Variant;
  /** What it is about, as a colour. */
  tone?: Tone;
  /** How large it is. */
  size?: Size;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** It is what a plain press should do, for whoever shows this screen elsewhere. */
  primary?: boolean;
  /** Called when it is pressed. */
  onPress?: (() => void) | null;
  /** It is busy from the start: it turns, and a press does nothing. The dial stays on it. */
  loading?: boolean;
}

/** A round button that shows only an icon; its label is for those who can't see it. */
export interface IconButtonOptions {
  /** What is drawn. */
  icon: Icon | null;
  /** What it is called to others. Its id is made from this. It isn't drawn. */
  label: string;
  /** Called when it is pressed. */
  onPress: (() => void) | null;
  /** How strongly it is drawn. Solid has the primary tone, the others the neutral one. */
  variant?: Variant;
  /** How large it is. */
  size?: Size;
}

/** A few choices beside each other in one bar, one of them chosen. */
export interface SegmentedOptions extends ValueOptions {
  /** What is chosen here, for others. It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What can be chosen, in order. When they change, what is chosen and where the dial is stay, by their ids: setChoices(). */
  choices?: Choice[];
  /** The index of the one that is chosen. -1 is none. Given before there are any choices, it counts once there are. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: number;
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: number;
  /** How large it is. */
  size?: Size;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person chose one, also if it was the chosen one already. */
  onChange?: ((index: number, by: By) => void) | null;
  /** The id of the choice that it is put back to: reset(). Others get it as `default`. */
  resetTo?: string;
}

/** A switch that is on or off, with its label to the left. */
export interface ToggleOptions extends ValueOptions {
  /** What it is called, on the screen and to others. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Whether it is on. Null: nobody knows it. It shows as --, and is neither on nor off. Who says what it is to be can set it; a press does nothing, as nothing says what the other way is. While it is given it is so: what a person changes stays only if the app draws that. */
  on?: boolean | null;
  /** What `on` is at first, for an app that leaves the rest to the component. */
  defaultOn?: boolean | null;
  /** Whether the label is drawn. */
  showsLabel?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person switched it. */
  onChange?: ((on: boolean, by: By) => void) | null;
  /** How it begins, or is put back to: reset(). Others get it as `default`. Null: nobody knows. */
  resetTo?: boolean | null;
  /** It is of the moment. Others see that: who keeps how a page is leaves it out. */
  passing?: boolean;
}

/** A box to tick, with its label to the right. */
export interface CheckboxOptions extends ValueOptions {
  /** What it is called, on the screen and to others. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Whether it is ticked. While it is given it is so: what a person changes stays only if the app draws that. */
  on?: boolean;
  /** What `on` is at first, for an app that leaves the rest to the component. */
  defaultOn?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person switched it. */
  onChange?: ((on: boolean, by: By) => void) | null;
  /** How it begins, or is put back to: reset(). Others get it as `default`. Null: nobody knows. */
  resetTo?: boolean | null;
  /** It is of the moment. Others see that: who keeps how a page is leaves it out. */
  passing?: boolean;
}

/** A few choices below each other, one of them chosen. */
export interface RadioOptions extends ValueOptions {
  /** What is chosen here, for others. It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What can be chosen, in order. Their icons aren't drawn. When they change, what is chosen and where the dial is stay, by their ids: setChoices(). */
  choices?: Choice[];
  /** The index of the one that is chosen. -1 is none. Given before there are any choices, it counts once there are. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: number;
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person chose one, also if it was the chosen one already. */
  onChange?: ((index: number, by: By) => void) | null;
  /** The id of the choice that it is put back to: reset(). Others get it as `default`. */
  resetTo?: string;
}

/** A small thing to switch on, such as a filter. */
export interface ChipOptions extends ValueOptions {
  /** What it is called, on the screen and to others. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Drawn before the words. */
  icon?: Icon | null;
  /** Whether it is on. While it is given it is so: what a person changes stays only if the app draws that. */
  on?: boolean;
  /** What `on` is at first, for an app that leaves the rest to the component. */
  defaultOn?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person switched it. */
  onChange?: ((on: boolean, by: By) => void) | null;
  /** How it begins, or is put back to: reset(). Others get it as `default`. Null: nobody knows. */
  resetTo?: boolean | null;
  /** It is of the moment. Others see that: who keeps how a page is leaves it out. */
  passing?: boolean;
}

/** A number between two others, on a track. */
export interface SliderOptions extends RangeOptions, ValueOptions {
  /** Drawn above the track, with the value. Without it there is only the track. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** The value, kept between min and max. It is taken as it is, also between two steps. Null: nobody knows it. It shows as --, with nothing lit and no thumb, and can be set, but not turned. What isn't a number is null as well. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number | null;
  /** The lowest value. With points as its scale it is that of the first one. */
  min?: number;
  /** The highest value. With points as its scale it is that of the last one. */
  max?: number;
  /** How far one step of the dial goes. 0 or less counts as 1. Its digits after the point are those that are shown. With a scale it says nothing: there a value is written as exactly as it takes to tell it from the next step. */
  step?: number;
  /** Written after the value. */
  unit?: string;
  /** Drawn before the track. */
  icon?: Icon | null;
  /** Where what is lit begins. zero: at 0 if the scale goes from below it to above it, and else at the lowest value. start: at the lowest value, so that silence isn't lit. none: nothing is lit. */
  fill?: "zero" | "start" | "none";
  /** Or at this value, such as that of a mark. Null: as `fill` says. Nothing is lit with none, whatever this says. */
  fillFrom?: number | null;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another value. */
  onChange?: ((value: number, by: By) => void) | null;
}

/** A slider that stands, with a cap to hold it by. */
export interface FaderOptions extends RangeOptions, ValueOptions {
  /** Below it. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** The value, kept between min and max. It is taken as it is, also between two steps. Null: nobody knows it. It shows as --, with nothing lit and no cap or thumb, and can be set, but not turned. What isn't a number is null as well. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number | null;
  /** The lowest value. With points as its scale it is that of the first one. */
  min?: number;
  /** The highest value. With points as its scale it is that of the last one. */
  max?: number;
  /** How far one step of the dial goes. 0 or less counts as 1. Its digits after the point are those that are shown. With a scale it says nothing: there a value is written as exactly as it takes to tell it from the next step. */
  step?: number;
  /** Written after the value. */
  unit?: string;
  /** How long its way is, in pixels. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. */
  length?: number;
  /** Numbers beside it: those of the points of its scale, powers of ten on a logarithmic one, or round ones, as many as have room. Marks come first. */
  ruler?: boolean;
  /** The value above it. On a tiny screen it is beside it in any case. */
  showsValue?: boolean;
  /** Whether its label is drawn. It is what others call it in any case. */
  showsLabel?: boolean;
  /** The colour of what is lit, and of the line on its cap. */
  tone?: Tone;
  /** Where what is lit begins. zero: at 0 if the scale goes from below it to above it, and else at the lowest value. start: at the lowest value, so that silence isn't lit. none: nothing is lit. */
  fill?: "zero" | "start" | "none";
  /** Or at this value, such as that of a mark. Null: as `fill` says. Nothing is lit with none, whatever this says. */
  fillFrom?: number | null;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** It goes back when it is let go of, to resetTo, or else to 0, or to the lowest value if 0 isn't on its scale: a pitch wheel. Letting go is what a hand does, by a finger, a press, back, or because it can't be used any more. No time does it. A tap doesn't move it, and what others set stays. It goes back to exactly that, also where no step is. */
  sprung?: boolean;
  /** Where the control in the hand stands, if that has no motor. From when on the value follows it, and on_change is called, `takes_hold` says. As long as it has to reach the value it is drawn hollow, with an arrow to where it has to go, and moving it changes nothing. While this is disabled or hidden it changes nothing either, and has to be moved again after that. Null: there is no such control. */
  pickup?: number | null;
  /** From when on the control in the hand has the value. pickup: once it reaches the value or goes past it, and until then the way there shows. jump: as soon as a hand has moved it 0.02 of its way, and the value goes to where it is. scaled: as soon as that too, and the value goes by a share of the way that is left. While nobody knows the value it is always jump. README.md, "How a control in the hand takes hold". */
  takesHold?: "pickup" | "jump" | "scaled";
  /** Called when a person set another value. */
  onChange?: ((value: number, by: By) => void) | null;
  /** With `pickup`, while the hollow cap is to be seen: a finger dragged that, and let go of it before it had reached the value. A finger that drags takes that cap as long as there is one; the value follows from where the cap reaches it. Without a hollow cap, as with jump and scaled, a finger drags the value itself. */
  onControl?: ((at: number, by: By) => void) | null;
}

/** Two numbers on one track, from one to the other. */
export interface RangeSliderOptions extends ValueOptions, PartsOptions {
  /** Drawn above the track, with both values. Without it there is only the track. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** The lower value. While it is given it is so: what a person changes stays only if the app draws that. */
  low?: number;
  /** What `low` is at first, for an app that leaves the rest to the component. */
  defaultLow?: number;
  /** The upper value. While it is given it is so: what a person changes stays only if the app draws that. */
  high?: number;
  /** What `high` is at first, for an app that leaves the rest to the component. */
  defaultHigh?: number;
  /** The lowest value. */
  min?: number;
  /** The highest value. */
  max?: number;
  /** How far one step of the dial goes. */
  step?: number;
  /** Written after the values. */
  unit?: string;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another value for either end. */
  onChange?: ((low: number, high: number, by: By) => void) | null;
  /** Asked what to write in place of the lower value. Null: the number. */
  lowSays?: Says;
  /** The same for the upper one. */
  highSays?: Says;
}

/** An arc around a large number. */
export interface DialOptions extends RangeOptions, ValueOptions {
  /** Drawn below the number. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** The value, kept between min and max. It is taken as it is, also between two steps. Null: nobody knows it. It shows as --, with nothing lit and no cap or thumb, and can be set, but not turned. What isn't a number is null as well. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number | null;
  /** The lowest value. With points as its scale it is that of the first one. */
  min?: number;
  /** The highest value. With points as its scale it is that of the last one. */
  max?: number;
  /** How far one step of the dial goes. 0 or less counts as 1. Its digits after the point are those that are shown. With a scale it says nothing: there a value is written as exactly as it takes to tell it from the next step. */
  step?: number;
  /** Written after the value. */
  unit?: string;
  /** Drawn above the number, if the dial is large enough. */
  icon?: Icon | null;
  /** Pixels across. 0 is as large as the screen allows. */
  size?: number;
  /** The colour of the arc. */
  tone?: Tone;
  /** Whether its label is drawn. It is what others call it in any case. */
  showsLabel?: boolean;
  /** It has no place of its own on the way: a knob in a ring. The ring shows the value, whoever changes it. The knob turns only when a person turns it, and a finger turns it from the value that is there, so nothing jumps. */
  endless?: boolean;
  /** A finger that comes down beside its ring, in the middle of it or outside, isn't for it, but for what is behind, as if nothing were there. For who puts it into a scene of its own, over something else that takes fingers. What a finger began on stays with it wherever it goes. The dial, keys and others don't notice. */
  letsThrough?: boolean;
  /** Where what is lit begins. zero: at 0 if the scale goes from below it to above it, and else at the lowest value. start: at the lowest value, so that silence isn't lit. none: nothing is lit. */
  fill?: "zero" | "start" | "none";
  /** Or at this value, such as that of a mark. Null: as `fill` says. Nothing is lit with none, whatever this says. */
  fillFrom?: number | null;
  /** It goes back when it is let go of, to resetTo, or else to 0, or to the lowest value if 0 isn't on its scale: a pitch wheel. Letting go is what a hand does, by a finger, a press, back, or because it can't be used any more. No time does it. A tap doesn't move it, and what others set stays. It goes back to exactly that, also where no step is. */
  sprung?: boolean;
  /** Where the control in the hand stands, if that has no motor. From when on the value follows it, and on_change is called, `takes_hold` says. As long as it has to reach the value it is drawn hollow, with an arrow to where it has to go, and moving it changes nothing. While this is disabled or hidden it changes nothing either, and has to be moved again after that. Null: there is no such control. */
  pickup?: number | null;
  /** From when on the control in the hand has the value. pickup: once it reaches the value or goes past it, and until then the way there shows. jump: as soon as a hand has moved it 0.02 of its way, and the value goes to where it is. scaled: as soon as that too, and the value goes by a share of the way that is left. While nobody knows the value it is always jump. README.md, "How a control in the hand takes hold". */
  takesHold?: "pickup" | "jump" | "scaled";
  /** Called when a person set another value. */
  onChange?: ((value: number, by: By) => void) | null;
}

/** A number between a minus and a plus. */
export interface NumberOptions extends RangeOptions, ValueOptions {
  /** Drawn to the left. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** The value, kept between min and max. It is taken as it is, also between two steps. Null: nobody knows it. It shows as --, and neither the plus nor the minus does anything. What isn't a number is null as well. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number | null;
  /** The lowest value. With points as its scale it is that of the first one. */
  min?: number;
  /** The highest value. With points as its scale it is that of the last one. */
  max?: number;
  /** How far one step of the dial goes. 0 or less counts as 1. Its digits after the point are those that are shown. With a scale it says nothing: there a value is written as exactly as it takes to tell it from the next step. */
  step?: number;
  /** Written after the value. */
  unit?: string;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another value. */
  onChange?: ((value: number, by: By) => void) | null;
}

/** A few stars to give, from none to all. */
export interface RatingOptions extends ValueOptions {
  /** What is rated, for others. It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "rating" without one. */
  id?: string;
  /** How many are lit. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number;
  /** How many there are. */
  max?: number;
  /** Drawn for each. A star if left out. */
  icon?: Icon | null;
  /** Called when a person set another value. */
  onChange?: ((value: number, by: By) => void) | null;
}

/** A lit pad: off or on, with an amount that it keeps either way. */
export interface CellOptions extends ValueOptions, PartsOptions {
  /** In it. Not on a tiny screen. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Whether it is on. While it is given it is so: what a person changes stays only if the app draws that. */
  on?: boolean;
  /** What `on` is at first, for an app that leaves the rest to the component. */
  defaultOn?: boolean;
  /** How much, from 0 to 1, or from -1 on. It is drawn as a bar, and as its light while it is on. While it is given it is so: what a person changes stays only if the app draws that. */
  amount?: number;
  /** What `amount` is at first, for an app that leaves the rest to the component. */
  defaultAmount?: number;
  /** The amount goes from -1 to 1. The bar begins in the middle then. */
  twoSided?: boolean;
  /** How far one step of the dial changes the amount. */
  step?: number;
  /** The colour of its light. */
  tone?: Tone;
  /** A colour of its own in place of the tone. Null: the tone. */
  color?: string | null;
  /** Somebody keeps it, as the app says: with a button that holds for one hand, or from another device. It is drawn and told to others as if a hand had it. */
  held?: boolean;
  /** Pixels across. 0 is 84 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** How wide it is, if not as `size` says: pixels, natural for that, or fill. */
  width?: Width;
  /** The same. 0: as `size`. */
  height?: number;
  /** It is only pressed: no switch and no amount, and to others an action that says whether it is held. It is lit while a hand has it, and on_press comes when that lets go. */
  momentary?: boolean;
  /** Amounts that matter. A dial stops on them, and others get them. */
  amountMarks?: Mark[];
  /** What the amount is put back to: resetAmount(). Others get it as `default`. */
  amountResetTo?: number | null;
  /** What the id of the amount has after that of the pad. */
  amountEnding?: string;
  /** A person or another program switched it. */
  onChange?: ((on: boolean, by: By) => void) | null;
  /** The amount was changed. */
  onAmount?: ((amount: number, by: By) => void) | null;
  /** A hand took it, or let go of it. Comes before on_change where letting go switches it. Not for `held`. Each that was told of ends, also if the pad is deleted meanwhile. */
  onHold?: ((held: boolean, by: By) => void) | null;
  /** One that is momentary was pressed, by a person or another program, and its hold wasn't used for anything else. */
  onPress?: (() => void) | null;
  /** Asked what to say in place of the amount. It is drawn as a bar, so this is for others and for who hears it. Null: percent. */
  amountSays?: Says;
}

/** Rows and columns of lit pads, with names for both. */
export interface CellGridOptions extends ValueOptions {
  /** Above it. While a cell has the dial or a hand its name and its amount stand there. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Their names. Short ones: the id of a cell is made of all three. */
  rows?: Choice[];
  /** The same for the columns. */
  columns?: Choice[];
  /** What each has, by the ids of its row and its column. One that isn't named is off, with nothing kept. While it is given it is so: what a person changes stays only if the app draws that. */
  cells?: GridCell[];
  /** What `cells` is at first, for an app that leaves the rest to the component. */
  defaultCells?: GridCell[];
  /** The amount goes from -1 to 1. The bar begins in the middle then. */
  twoSided?: boolean;
  /** How far one step of the dial changes the amount. */
  step?: number;
  /** The colour of its light. */
  tone?: Tone;
  /** How wide and high a cell is at most, in pixels. 0 is 64 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** As those of a cell. */
  amountMarks?: Mark[];
  /** As that of a cell. */
  amountResetTo?: number | null;
  /** What the ids of the amounts have after those of the pads. */
  amountEnding?: string;
  /** A person or another program switched it. */
  onChange?: ((row: string, column: string, on: boolean, by: By) => void) | null;
  /** The amount was changed. */
  onAmount?: ((row: string, column: string, amount: number, by: By) => void) | null;
  /** A hand took it, or let go of it. Comes before on_change where letting go switches it. Not for `held`. */
  onHold?: ((row: string, column: string, held: boolean, by: By) => void) | null;
}

/** A bar that shows how far along something is. */
export interface ProgressOptions {
  /** Drawn above the bar, with the percentage. */
  label?: string;
  /** From 0 to 1. */
  value?: number;
  /** The colour of the bar. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** A ring that shows how far along something is, with words in it. */
export interface ProgressRingOptions {
  /** From 0 to 1. */
  value?: number;
  /** In the middle. The percentage if left out. */
  text?: string;
  /** The colour of the ring. */
  tone?: Tone;
  /** Pixels across. 0 is 140 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
}

/** A measurement on a scale, with a needle. */
export interface GaugeOptions {
  /** Drawn at the bottom. */
  label?: string;
  /** What was measured. */
  value?: number;
  /** Where the scale starts. */
  min?: number;
  /** Where the scale ends. */
  max?: number;
  /** Only says how many digits after the point are shown. */
  step?: number;
  /** Written after the value. */
  unit?: string;
  /** Colours along the scale, in order. */
  bands?: Band[];
  /** Pixels across. 0 is 300 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
}

/** Turns while something is being done. */
export interface SpinnerOptions {
  /** How large it is. */
  size?: Size;
}

/** Holds the place of what is still loading. */
export interface SkeletonOptions {
  /** What will be there. */
  shape: "line" | "circle" | "box";
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Pixels. 0 is what fits the shape. */
  height?: number;
}

/** One large value with its name, and how it changed. */
export interface StatOptions {
  /** Its name, above the value. */
  label?: string;
  /** The value, as text. */
  value?: string;
  /** Written smaller after the value. */
  unit?: string;
  /** Drawn below, such as "+4%". */
  change?: string;
  /** The colour of the change. */
  changeTone?: Tone;
  /** An arrow before the change, so that its colour isn't all that says which way it went. */
  trend?: "none" | "up" | "down";
  /** Drawn before the name. */
  icon?: Icon | null;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** A few values over time without a scale; the last one is marked. */
export interface SparklineOptions {
  /** What it is called for who doesn't see it. It isn't drawn. */
  label?: string;
  /** The values, the oldest first. Null is a hole: nobody knew it then. No line goes through one, and a value alone between two is a dot. With only holes nothing is drawn. */
  values?: (number | null)[];
  /** The number of the value with the mark, from 0. -1 is the last. */
  marked?: number;
  /** How exact its values are said. */
  step?: number;
  /** The values' own smallest step, such as 0.1 for 21.5, as the app or whoever measures says it. The scale then never spans less than ten of these, around the middle of what is known, so what hardly changes looks so. Null: it goes from the lowest value to the highest one. Nothing is guessed from the values: cases/series.json, `spans`. Bars stand on 0, so it is their upper end that goes further. */
  leastStep?: number | null;
  /** Said after a value. */
  unit?: string;
  /** Draws bars in place of a line. */
  bars?: boolean;
  /** Its colour. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Pixels. 0 is 84 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
}

/** A value that somebody else says, with its name, its unit and maybe how it came there. */
export interface ReadingOptions {
  /** What it is, to the left and to others. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "reading" without one. */
  id?: string;
  /** The number. Null: nobody knows it, and it shows as --. */
  value?: number | null;
  /** In place of the number, such as Open. */
  text?: string;
  /** How exact the number is written, and told to others: 21.46 is 21.5 with 0.5. */
  step?: number;
  /** Written after the value. */
  unit?: string;
  /** How it came there: a small line beside it, or below it if there is no room, the oldest first. Null is a hole. The newest that fit are drawn: cases/series.json, `newest`. Others don't get it. */
  past?: (number | null)[];
  /** Of that line, as with a sparkline. */
  leastStep?: number | null;
  /** The colour of that line. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Values as one line or several, with a point that the dial can go through. */
export interface LineChartOptions {
  /** Above it, across from the point that it is on. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What it shows, from left to right. No line goes through a hole, and a value alone between two is a dot. With `series` they only say what the values of each stand for. */
  points?: Point[];
  /** Several lines in one chart, each with a value for every point. A name for each stands below, with its value at the point that the chart is on. They differ in colour, in how the line is drawn and in the shape of their dots: cases/series.json, `strokes`. The first four can be told apart without their colours. Empty: one line, of the values of `points`. */
  series?: ChartSeries[];
  /** The number of the point that it is on, from 0. -1 is the last. It stays on the last while others come, until somebody goes elsewhere. While it is given it is so: what a person changes stays only if the app draws that. */
  point?: number;
  /** What `point` is at first, for an app that leaves the rest to the component. */
  defaultPoint?: number;
  /** The lower end of its scale. If both ends are the same they are round numbers around the values: cases/series.json. */
  min?: number;
  /** The upper end. */
  max?: number;
  /** How exact values are written: 0.5 gives 21.5. */
  step?: number;
  /** The values' own smallest step, such as 0.1 for 21.5, as the app or whoever measures says it. The scale then never spans less than ten of these, around the middle of what is known, so what hardly changes looks so. Null: it goes from the lowest value to the highest one. Nothing is guessed from the values: cases/series.json, `spans`. Without `min` and `max` only. */
  leastStep?: number | null;
  /** Written after a value. */
  unit?: string;
  /** Each of several lines has a scale of its own, such as °C beside %. Then no numbers stand beside them. Off: one for all. */
  ownScales?: boolean;
  /** The area below the line has its colour, too, but fainter. Not with one bit, and not with several lines. */
  filled?: boolean;
  /** Its colour. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Of the picture, in pixels. 0 is 150. */
  height?: number;
  /** Called when a person went to another point. */
  onChange?: ((point: number, by: By) => void) | null;
}

/** Values as bars, one of which the dial can be on. */
export interface BarChartOptions {
  /** Above it, across from the point that it is on. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What it shows, from left to right. */
  points?: Point[];
  /** The number of the point that it is on, from 0. -1 is the last. It stays on the last while others come, until somebody goes elsewhere. While it is given it is so: what a person changes stays only if the app draws that. */
  point?: number;
  /** What `point` is at first, for an app that leaves the rest to the component. */
  defaultPoint?: number;
  /** The lower end of its scale. If both ends are the same they are round numbers around the values: cases/series.json. 0 is always on it then. */
  min?: number;
  /** The upper end. */
  max?: number;
  /** How exact values are written: 0.5 gives 21.5. */
  step?: number;
  /** Written after a value. */
  unit?: string;
  /** Its colour. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Of the picture, in pixels. 0 is 150. */
  height?: number;
  /** Called when a person went to another point. */
  onChange?: ((point: number, by: By) => void) | null;
}

/** How much there is right now, and how much there was at most. */
export interface LevelMeterOptions {
  /** Above it, with the value. */
  label?: string;
  /** How much there is now. */
  value?: number;
  /** The most there was of late: a mark. What that means is for the app to say, as the meter remembers nothing. Null: nobody said it, and none is drawn. Neither is one that isn't more than the value. */
  peak?: number | null;
  /** Where the scale begins. */
  min?: number;
  /** Where it ends. */
  max?: number;
  /** How exact the value is written. */
  step?: number;
  /** Written after the value. */
  unit?: string;
  /** Its colour, by where the value is. */
  bands?: Band[];
  /** Its colour if there are no bands. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Where a value lies: within what is usual, or beside it. */
export interface RangeBarOptions {
  /** Above it, with the value. */
  label?: string;
  /** The value. */
  value?: number;
  /** From here on it is as it should be. */
  low?: number;
  /** Up to here. */
  high?: number;
  /** Where the scale begins. */
  min?: number;
  /** Where it ends. */
  max?: number;
  /** How exact values are written. */
  step?: number;
  /** Written after the value. */
  unit?: string;
  /** The colour of what is usual, and of the value while it is within. */
  tone?: Tone;
  /** The colour of the value while it isn't. */
  outside?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** How a whole is divided, as a ring. */
export interface DonutOptions {
  /** What it is called. In a donut it stands in the middle. */
  label?: string;
  /** The parts, in their order. */
  shares?: Share[];
  /** What all of it is. If it is more than the parts the rest stays empty, and otherwise the parts are all of it. */
  total?: number;
  /** How exact values are written. */
  step?: number;
  /** Written after a value. */
  unit?: string;
  /** Whether it says below what each part is. It is read out in any case. */
  legend?: boolean;
  /** Of a donut, across. 0 is 200 on a screen of 466 pixels. A usage_bar doesn't go by it. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** How a whole is divided, as one bar: what fills a disk. */
export interface UsageBarOptions {
  /** What it is called. In a donut it stands in the middle. */
  label?: string;
  /** The parts, in their order. */
  shares?: Share[];
  /** What all of it is. If it is more than the parts the rest stays empty, and otherwise the parts are all of it. */
  total?: number;
  /** How exact values are written. */
  step?: number;
  /** Written after a value. */
  unit?: string;
  /** Whether it says below what each part is. It is read out in any case. */
  legend?: boolean;
  /** Of a donut, across. 0 is 200 on a screen of 466 pixels. A usage_bar doesn't go by it. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** A word or two in a small pill, or a dot. */
export interface BadgeOptions {
  /** Its words. Without them it is a dot. */
  text?: string;
  /** Its colour. */
  tone?: Tone;
  /** How strongly it is drawn. */
  variant?: Variant;
}

/** Someone or something as a picture, an icon or initials. */
export interface AvatarOptions {
  /** Its initials are drawn if there is no picture and no icon. */
  name?: string;
  /** Drawn if there is no picture. */
  icon?: Icon | null;
  /** Drawn before anything else. It isn't copied, so it has to stay where it is. */
  picture?: string | null;
  /** How large it is. */
  size?: Size;
  /** The colour of the icon or the initials, and of what is behind them. */
  tone?: Tone;
  /** Adds a dot, such as for someone who is home. */
  dot?: boolean;
}

/** A surface with a title, and whatever is put in it. */
export interface CardOptions {
  /** Drawn at the top. */
  title?: string;
  /** Drawn below the title. */
  text?: string;
  /** Drawn before the title. */
  icon?: Icon | null;
  /** Its id for others. Made from the title if left out. */
  id?: string;
  /** Pixels between what is in it. -1 is the theme's gap. */
  gap?: number;
  /** What is in it goes up to its edges, such as rows. */
  flush?: boolean;
  /** Makes the whole card a button. */
  onPress?: (() => void) | null;
}

/** One line of a list: something before, a label with a detail, something after. */
export interface RowOptions extends ValueOptions {
  /** What it is called, on the screen and to others. */
  label?: string;
  /** Below the label. */
  detail?: string;
  /** At the end. */
  value?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Drawn before the label. */
  icon?: Icon | null;
  /** A name whose initials are drawn before the label, in place of an icon. */
  avatar?: string;
  /** The colour of the icon or the initials. Danger also colours the label. */
  tone?: Tone;
  /** What is at its end. */
  trailing?: "none" | "chevron" | "switch" | "check";
  /** For switch and check: whether it is on. While it is given it is so: what a person changes stays only if the app draws that. */
  on?: boolean;
  /** What `on` is at first, for an app that leaves the rest to the component. */
  defaultOn?: boolean;
  /** Called when it is pressed. Not with switch or check. */
  onPress?: (() => void) | null;
  /** For switch and check: called when a person switched it. */
  onChange?: ((on: boolean, by: By) => void) | null;
}

/** A small heading over a group, such as rows. */
export interface SectionOptions {
  /** The heading. */
  label: string;
  /** Drawn at the other end. */
  value?: string;
}

/** A line between things, with or without a word in it. */
export interface DividerOptions {
  /** Drawn in the middle of the line. */
  label?: string;
}

/** Words, broken into lines. */
export interface TextOptions {
  /** The words. */
  text?: string;
  /** In the colour for what matters less. */
  muted?: boolean;
  /** In the size of titles. */
  title?: boolean;
  /** Where its lines are. */
  align?: Align;
  /** The last line is cut if there would be more. 0 is all of them. */
  maxLines?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** One line of words that go by while they are too long for their place. */
export interface MarqueeOptions {
  /** The words. */
  text?: string;
  /** In the colour for what matters less. */
  muted?: boolean;
  /** In the size of titles. */
  title?: boolean;
  /** Where they are while they stand still. */
  align?: Align;
  /** Pixels in a second. 0 is 60 on a screen of 466 pixels, as much less as the screen is smaller, and 20 on a tiny one. */
  speed?: number;
  /** Off: it stands still, such as after somebody has stopped it. Whoever shows it for more than five seconds beside other things to read gives people a way to do that. */
  moves?: boolean;
  /** Milliseconds since anything, as long as it only goes on. A test hands in its own. Left out: the platform's. */
  clock?: (() => number) | null;
  /** What that clock says now. */
  at?: number | null;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Something to know, in between other things. */
export interface AlertOptions {
  /** The first line. */
  title?: string;
  /** What there is to know. */
  text?: string;
  /** Its id for others. "close-" and the title if left out. */
  id?: string;
  /** What kind of news it is, as a colour. */
  tone?: Tone;
  /** Left out, it is one that fits the tone. */
  icon?: Icon | null;
  /** Adds a cross that hides it. */
  canClose?: boolean;
  /** Called when a person closed it. */
  onClose?: (() => void) | null;
}

/** What to show where there is nothing yet. */
export interface EmptyOptions {
  /** Drawn above the title. */
  icon?: Icon | null;
  /** What is missing. */
  title?: string;
  /** What to do about it. */
  text?: string;
  /** A button below, such as "Add one". Left out: none. */
  action?: string;
  /** Called when it was pressed. */
  onAction?: (() => void) | null;
}

/** What happened, and what is still to come. */
export interface TimelineOptions {
  /** What happened and what is to come, in order. */
  moments: Moment[];
}

/** Where someone is in a few steps. */
export interface StepsOptions {
  /** Their names, in order. */
  steps: string[];
  /** The index of the step one is at. The number of steps when all are done. */
  now?: number;
}

/** The way to where one is; its earlier parts lead back. */
export interface BreadcrumbOptions {
  /** What it is called to others. It isn't drawn. */
  label: string;
  /** From the start to here. What doesn't fit is left out from the start. */
  path: Choice[];
  /** Called when a person chose a part to go back to. */
  onChange?: ((index: number, by: By) => void) | null;
}

/** A few rows and columns of text. */
export interface TableOptions {
  /** The names of the columns. */
  head?: string[];
  /** The cells, by row. */
  rows?: string[][];
  /** Where the text is, by column. Left if left out. */
  align?: Align[];
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** A QR code for an address, a network or anything else that is up to 271 bytes long. */
export interface QrCodeOptions {
  /** Below the code, and what it is called for who doesn't see it. */
  label?: string;
  /** What is in it. UTF-8 goes in as it is. */
  text?: string;
  /** How much of it may be unreadable: about 7, 15, 25 or 30 percent. */
  level?: "low" | "medium" | "quartile" | "high";
  /** Across, in pixels, with the four dots around it that have to stay empty. 0 is 240. */
  size?: number;
}

/** Lines that arrive, with the newest in view until somebody scrolls up. */
export interface LogViewOptions {
  /** Above it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "log" without one. */
  id?: string;
  /** What is there already, the oldest first. */
  lines?: string[];
  /** How many lines are in view. */
  rows?: number;
  /** How many it keeps. The oldest go. */
  most?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Names, and across from each its value. */
export interface KeyValuesOptions {
  /** Above them. */
  title?: string;
  /** From top to bottom. */
  rows?: KeyValue[];
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Text whose letters are all equally wide: code, or a key to write down. */
export interface CodeBlockOptions {
  /** Above it. */
  label?: string;
  /** Its id. Made from the label if left out, or "code" without one. */
  id?: string;
  /** What is in it. A line that is too long goes on in the next row. */
  text?: string;
  /** How many rows are in view, and the dial scrolls. 0 is all of them, and then it is no place for the dial. */
  rows?: number;
  /** The number of each line is before it. */
  numbers?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Several badges beside each other, in as many rows as they need. */
export interface BadgeRowOptions {
  /** What they are, for who doesn't see it. It isn't drawn. */
  label?: string;
  /** From first to last. */
  badges?: BadgeItem[];
  /** After so many it says how many more there are. 0 shows all. */
  most?: number;
  /** Where a row that isn't full stands. */
  align?: Align;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** A bar in as many parts as there are steps, with the name of the one that is being done. */
export interface StepProgressOptions {
  /** Their names. */
  steps?: string[];
  /** The one that is being done, from 0. As many as there are: all of them are done. */
  step?: number;
  /** How far along that one is, from 0 to 1. */
  value?: number;
  /** Its colour. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** A dot with a colour, and a word. */
export interface StatusDotOptions {
  /** What it means, such as Connected. A colour alone says nothing to many. */
  text?: string;
  /** Its colour. */
  tone?: Tone;
  /** Only its edge, for what is off or isn't known. */
  hollow?: boolean;
}

/** Names of a few places beside each other, one of them chosen; scrolls when there are more than fit. */
export interface TabsOptions {
  /** What is chosen here, for others. It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What can be chosen, in order. When they change, what is chosen and where the dial is stay, by their ids: setChoices(). */
  choices?: Choice[];
  /** The index of the one that is chosen. -1 is none. Given before there are any choices, it counts once there are. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: number;
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person chose one, also if it was the chosen one already. */
  onChange?: ((index: number, by: By) => void) | null;
}

/** Which of a few pages this is. */
export interface DotsOptions {
  /** How many pages there are. At most nine dots are drawn at once. */
  count: number;
  /** The index of this one. */
  now?: number;
}

/** Pages beside each other to swipe through, with their own dots. */
export interface CarouselOptions {
  /** What the pages are, for others. It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Pixels. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
  /** Called when a person went to another page. */
  onChange?: ((page: number, by: By) => void) | null;
  /** The index of the page it starts with. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: number;
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: number;
}

/** A list that fills the screen and turns behind a window in the middle. */
export interface ListOptions {
  /** Drawn before the first item. */
  title?: string;
  /** Its id for others. Made from the title if left out. */
  id?: string;
  /** How many items there are. */
  count?: number;
  /** Asked for the item at an index whenever it is needed. Other items are data: call setCount() when they changed. */
  item?: ((index: number) => ListItem) | null;
  /** The items themselves. Then there is no count. */
  items?: ListItem[] | null;
  /** The index of the item that is in the window at first. */
  focused?: number;
  /** Called when a person picked one. */
  onPick?: ((index: number, by: By) => void) | null;
  /** Called when a person moved to another item, without picking it. Not for what the app did. */
  onFocus?: ((index: number, by: By) => void) | null;
}

/** A few values that turn behind a window; the one in the middle is chosen. */
export interface WheelOptions extends ValueOptions {
  /** What is chosen here, for others. It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** The values. Their ids are made from them. When they change it stays on its value: setItems(). */
  items?: string[];
  /** With item: how many there are. Otherwise it follows items. */
  count?: number;
  /** In place of items: asked for the value at an index. */
  item?: ((index: number) => string) | null;
  /** The ids of the items for others, in their order. Left out: made from their words. For words that are translated, as an id stays the same in every language. */
  ids?: string[];
  /** The index of the one that is chosen. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: number;
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: number;
  /** How many are seen at once. */
  rows?: number;
  /** The first one follows the last. */
  loops?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person chose another one. */
  onChange?: ((index: number, by: By) => void) | null;
  /** The id of the item that it is put back to: reset(). Others get it as `default`. */
  resetTo?: string;
}

/** Shows what is chosen, and opens a list to choose another. */
export interface SelectOptions extends ValueOptions {
  /** Drawn above what is chosen, and the title of the list. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What can be chosen, in order. When they change, what is chosen and where the dial is stay, by their ids: setChoices(). */
  choices?: Choice[];
  /** The index of the one that is chosen. -1 is none. Given before there are any choices, it counts once there are. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: number;
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: number;
  /** Drawn while nothing is chosen. */
  hint?: string;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person chose another one. */
  onChange?: ((index: number, by: By) => void) | null;
}

/** A button that opens a list of things to do. */
export interface MenuOptions {
  /** Its words, and the title of the list. "More" to others if left out. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Alone it is a round button. Three dots if there is neither label nor icon. */
  icon?: Icon | null;
  /** What can be done, in order. */
  items?: MenuItem[];
  /** Opens them in a circle, which holds up to eight. */
  radial?: boolean;
  /** How strongly it is drawn. */
  variant?: Variant;
  /** Whether the label is drawn. */
  showsLabel?: boolean;
}

/** A few things in a circle, with the name of the focused one in the middle. */
export interface RadialOptions {
  /** In the middle until something has the focus. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What is in the circle, clockwise from the top. Only the first eight are used. Without an icon their initials are drawn. */
  items?: ListItem[];
  /** Pixels across. 0 is the whole screen. */
  size?: number;
  /** A finger that comes down beside its items, in the middle of them or outside, isn't for it, but for what is behind, as if nothing were there. For who puts it into a scene of its own, over something else that takes fingers. What a finger began on stays with it wherever it goes. The dial, keys and others don't notice. */
  letsThrough?: boolean;
  /** Called when a person pressed one. */
  onPick?: ((index: number, by: By) => void) | null;
}

/** A heading that opens to show what is below it. */
export interface AccordionOptions {
  /** The heading. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Drawn before the heading. */
  icon?: Icon | null;
  /** What it hides, unless content() was asked for. */
  text?: string;
  /** Whether it is open. While it is given it is so: what a person changes stays only if the app draws that. */
  open?: boolean;
  /** What `open` is at first, for an app that leaves the rest to the component. */
  defaultOpen?: boolean;
  /** Opening it by a tap or the dial closes the ones beside it that say the same. */
  alone?: boolean;
  /** Called when a person opened or closed it. */
  onChange?: ((open: boolean, by: By) => void) | null;
}

/** Earlier and later pages of something long, and which one it is. */
export interface PagerOptions {
  /** For who doesn't see it. Not drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** From 0. While it is given it is so: what a person changes stays only if the app draws that. */
  page?: number;
  /** What `page` is at first, for an app that leaves the rest to the component. */
  defaultPage?: number;
  /** How many there are. */
  count?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person went to another one. */
  onChange?: ((page: number, by: By) => void) | null;
}

/** The few places of an app beside each other, each with its icon over its name. */
export interface BottomBarOptions {
  /** For who doesn't see it. Not drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** From left to right. Three to five are fine, each with an icon. */
  choices?: Choice[];
  /** The number of the one where somebody is, from 0. -1: none. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: number;
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person pressed one, also the one where they are. */
  onChange?: ((index: number, by: By) => void) | null;
}

/** Rows with levels that open and close. */
export interface TreeOptions extends ValueOptions {
  /** Above it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "tree" without one. */
  id?: string;
  /** All of them, in order. */
  nodes?: TreeNode[];
  /** The ids of those that are open. While it is given it is so: what a person changes stays only if the app draws that. */
  open?: string[];
  /** What `open` is at first, for an app that leaves the rest to the component. */
  defaultOpen?: string[];
  /** The id of the one that is chosen. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: string;
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: string;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person picked another one. */
  onChange?: ((id: string, by: By) => void) | null;
  /** Called when a person opened or closed one. */
  onOpen?: ((id: string, open: boolean, by: By) => void) | null;
}

/** Two lists, and items that go from the one to the other. */
export interface TransferListOptions extends ValueOptions {
  /** What it is called to others. The lists have their own names above them. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "transfer" without one. */
  id?: string;
  /** All of them, in the order of the first list. */
  items?: TransferItem[];
  /** The ids of those in the second list, in its order. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: string[];
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: string[];
  /** Over the first list. Left out: the word for available. */
  availableLabel?: string;
  /** Over the second. Left out: the word for chosen. */
  chosenLabel?: string;
  /** How many can be chosen. 0 is all. */
  most?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person moved one, with the ids of all that are chosen. */
  onChange?: ((chosen: string[], by: By) => void) | null;
}

/** Short texts that can be added and taken away, each once. */
export interface TagFieldOptions extends FieldOptions {
  /** Drawn above them. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "tags" without one. */
  id?: string;
  /** What is there. While it is given it is so: what a person changes stays only if the app draws that. */
  tags?: string[];
  /** What `tags` is at first, for an app that leaves the rest to the component. */
  defaultTags?: string[];
  /** How many there can be. 0 is any number. */
  most?: number;
  /** How many letters one can have. 0 is 40. */
  maxLength?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person added or took away one, with all of them. */
  onChange?: ((tags: string[], by: By) => void) | null;
}

/** A select whose list gets shorter as somebody types. */
export interface ComboBoxOptions extends ValueOptions {
  /** What it is called, on the screen and to others. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What there is to choose from. */
  choices?: Choice[];
  /** The number of the one that is chosen, from 0. -1 is none. While it is given it is so: what a person changes stays only if the app draws that. */
  chosen?: number;
  /** What `chosen` is at first, for an app that leaves the rest to the component. */
  defaultChosen?: number;
  /** Shown while nothing is chosen. */
  hint?: string;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person chose another one. */
  onChange?: ((index: number, by: By) => void) | null;
}

/** A number between a minus and a plus, in a unit that can be changed. */
export interface StepperOptions extends ValueOptions {
  /** Above it. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What is in it, in the first unit. Null: nobody knows it. It shows as --, neither the plus nor the minus does anything, and its unit can still be another one. What isn't a number is null as well. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number | null;
  /** The smallest, in the first unit. */
  min?: number;
  /** The largest, in the first unit. */
  max?: number;
  /** How far a step goes, in what is shown. */
  step?: number;
  /** The first is the app's own, and has the factor 1. None: it is just a number. */
  units?: Unit[];
  /** The id of the one that is shown. Left out: the first. While it is given it is so: what a person changes stays only if the app draws that. */
  unit?: string;
  /** What `unit` is at first, for an app that leaves the rest to the component. */
  defaultUnit?: string;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person changed the value or the unit. The value is always in the first unit, and null while nobody knows it. */
  onChange?: ((value: number | null, unit: string, by: By) => void) | null;
  /** As with a slider: others get it as `takes_hold: pickup`. */
  mustReach?: boolean;
}

/** A code to get in, with tries that are counted. */
export interface PinPadOptions {
  /** Over the keys, while nothing is entered. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "pin" without one. */
  id?: string;
  /** How many it has, up to 12. */
  digits?: number;
  /** After so many wrong ones it is locked until the app unlocks it. 0 is never. */
  tries?: number;
  /** Called with the code once all digits are there. Say wrong() or right() then. */
  onDone?: ((code: string, by: By) => void) | null;
  /** Called when the last try was wrong. */
  onLocked?: (() => void) | null;
}

/** Two values at once: a point on a square that a finger drags. */
export interface PadOptions extends ValueOptions, PartsOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** To the right. While it is given it is so: what a person changes stays only if the app draws that. */
  x?: number;
  /** What `x` is at first, for an app that leaves the rest to the component. */
  defaultX?: number;
  /** Upwards. While it is given it is so: what a person changes stays only if the app draws that. */
  y?: number;
  /** What `y` is at first, for an app that leaves the rest to the component. */
  defaultY?: number;
  /** At its left edge. */
  minX?: number;
  /** At its right edge. */
  maxX?: number;
  /** At its lower edge. */
  minY?: number;
  /** At its upper edge. */
  maxY?: number;
  /** Of both. */
  step?: number;
  /** Written after both. */
  unit?: string;
  /** Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person moved it. */
  onChange?: ((x: number, y: number, by: By) => void) | null;
}

/** Items in an order that a person changes. */
export interface ReorderListOptions extends ValueOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** In their order. Give each an id of its own: on_change tells only those, and one that is made from a label changes with the language. While it is given it is so: what a person changes stays only if the app draws that. */
  items?: Choice[];
  /** What `items` is at first, for an app that leaves the rest to the component. */
  defaultItems?: Choice[];
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person moved one. */
  onChange?: ((ids: string[], by: By) => void) | null;
}

/** A question over the screen, with its answers as buttons. */
export interface DialogOptions {
  /** The question. */
  title?: string;
  /** What there is to know about it. */
  text?: string;
  /** Its id as a context. */
  id?: string;
  /** Drawn above the title, if there is room. */
  icon?: Icon | null;
  /** The colour of the icon. */
  tone?: Tone;
  /** The answers. The last one is the one to press, unless it is dangerous. */
  buttons?: DialogButton[];
  /** Whether a tap beside it or back closes it. */
  canLeave?: boolean;
  /** Called once it was closed, however that happened. */
  onClosed?: (() => void) | null;
}

/** Comes in from the bottom, with room for controls. */
export interface SheetOptions {
  /** Drawn at its top. */
  title?: string;
  /** Its id as a context. */
  id?: string;
  /** Pixels. 0 is 86% of a round screen, 76% of any other, and all of a tiny one. */
  height?: number;
  /** For a few things: in its middle, and nothing scrolls as long as they fit. */
  centered?: boolean;
  /** Called once it was closed, however that happened. */
  onClosed?: (() => void) | null;
}

/** A small card above or below the component it is about. */
export interface PopoverOptions {
  /** What it is about. */
  about: About;
  /** Pixels. 0 is 290 on a screen of 466 pixels, and as much smaller as the screen is. */
  width?: number;
  /** Called once it was closed, however that happened. */
  onClosed?: (() => void) | null;
}

/** The list that select and menu open, over the whole screen. */
export interface ChooserOptions {
  /** Its id as a context, or "chooser" without one. */
  id?: string;
  /** The id of the affordance that opened it for its own use. */
  owner?: string;
  /** What to choose from. Its id isn't used. on_pick is called once it is closed. */
  list?: ListOptions;
  /** In a circle in place of a list. */
  radial?: boolean;
  /** Called once it was closed, however that happened. */
  onClosed?: (() => void) | null;
}

/** Says something at the top, and goes away by itself. */
export interface ToastOptions {
  /** What it says, in at most two lines. */
  text?: string;
  /** While this is the same it is the same toast, also when it says something else. Made from the action if left out, and then it keeps that when it gets another one. */
  id?: string;
  /** Left out, it is one that fits the tone, or none if that is neutral. */
  icon?: Icon | null;
  /** What kind of news it is, as the colour of the icon. */
  tone?: Tone;
  /** Something to do about it, such as "Undo". */
  action?: string;
  /** Called when that was pressed. */
  onAction?: (() => void) | null;
  /** How long it stays, in milliseconds. With the focus it stays longer. */
  ms?: number;
}

/** A few words about a control, for a moment. */
export interface HintOptions {
  /** What it is about. */
  about: About;
  /** The words, in one line. */
  text: string;
  /** How long it stays, in milliseconds. */
  ms?: number;
}

/** The places of an app, from the side. */
export interface DrawerOptions {
  /** Above them. */
  title?: string;
  /** The id of its context for others. */
  id?: string;
  /** From top to bottom. */
  choices?: Choice[];
  /** The number of the one where somebody is, from 0. -1: none. */
  chosen?: number;
  /** Where it comes from. */
  side?: "left" | "right";
  /** A person went to one, also to the one where they are. It is closed already then. */
  onChange?: ((index: number, by: By) => void) | null;
  /** It was closed, whatever closed it. */
  onClosed?: (() => void) | null;
}

/** Digits to enter a code, in a grid that fits a circle. */
export interface KeypadOptions {
  /** Drawn above the keys until something was entered. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "keypad" without one. */
  id?: string;
  /** It is done after so many. 0 is any number of them up to 32, and adds a key to finish. */
  digits?: number;
  /** Dots in place of the digits. */
  secret?: boolean;
  /** Called with what was entered. Then it is cleared. */
  onDone?: ((code: string, by: By) => void) | null;
}

/** Hours and minutes on two wheels, and the seconds on a third if there are some. */
export interface TimePickerOptions extends ValueOptions, PartsOptions {
  /** What the time is for, for others. It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "time" without one. */
  id?: string;
  /** From 0 to 23. While it is given it is so: what a person changes stays only if the app draws that. */
  hour?: number;
  /** What `hour` is at first, for an app that leaves the rest to the component. */
  defaultHour?: number;
  /** From 0 to 59, moved down to a step. While it is given it is so: what a person changes stays only if the app draws that. */
  minute?: number;
  /** What `minute` is at first, for an app that leaves the rest to the component. */
  defaultMinute?: number;
  /** What a step of the minutes is. */
  step?: number;
  /** Shows 1 to 12 with AM and PM. */
  twelve?: boolean;
  /** From 0 to 59, on a third wheel. Null: the time has no seconds, there is no wheel for them, and nobody is told of any. So a time with seconds is never shown as one without: who has such a time gives them. While it is given it is so: what a person changes stays only if the app draws that. */
  second?: number | null;
  /** What `second` is at first, for an app that leaves the rest to the component. */
  defaultSecond?: number | null;
  /** Called when a person set another hour or minute. */
  onChange?: ((hour: number, minute: number, by: By) => void) | null;
  /** Called when a person set another time that has seconds: also where only those are others, and after on_change where the hour or the minute is. Without `second` it isn't called. */
  onTime?: ((hour: number, minute: number, second: number, by: By) => void) | null;
}

/** A colour by its hue and how light it is, and if wanted by its saturation and alpha, as a ring, a square or sliders. */
export interface ColorPickerOptions extends ValueOptions, PartsOptions {
  /** Drawn in the middle. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "color" without one. */
  id?: string;
  /** From 0 to 359. While it is given it is so: what a person changes stays only if the app draws that. */
  hue?: number;
  /** What `hue` is at first, for an app that leaves the rest to the component. */
  defaultHue?: number;
  /** 0 is black, 50 the pure colour, 100 white. While it is given it is so: what a person changes stays only if the app draws that. */
  light?: number;
  /** What `light` is at first, for an app that leaves the rest to the component. */
  defaultLight?: number;
  /** Pixels across. 0 is as large as the screen allows. */
  size?: number;
  /** Called when a person set another colour, with what it is made of. Hue in degrees, the others in percent, always of HSL. The colour is written in capitals, #3D9BFF, as everything of type color is. */
  onChange?: ((rgb: string, hue: number, saturation: number, light: number, alpha: number, by: By) => void) | null;
  /** 0 to 100, of HSL. -1 is 100, and then a ring doesn't ask for it. The other layouts always do. While it is given it is so: what a person changes stays only if the app draws that. */
  saturation?: number;
  /** What `saturation` is at first, for an app that leaves the rest to the component. */
  defaultSaturation?: number;
  /** Percent. -1 is opaque, and then it doesn't ask for it. While it is given it is so: what a person changes stays only if the app draws that. */
  alpha?: number;
  /** What `alpha` is at first, for an app that leaves the rest to the component. */
  defaultAlpha?: number;
  /** ring: the hue around, the others on arcs in it. square: saturation and value on a square, with a bar for the hue beside it and one for alpha. sliders: a track for each. */
  layout?: "ring" | "square" | "sliders";
  /** Nothing is written in the middle of the ring, neither its name nor what the dial changes: only the colour is there. For who writes that beside it. The other layouts have no middle. Without it a name that has no room there as a whole, in one line or two, isn't written. */
  emptyMiddle?: boolean;
  /** Called after on_change, with the alpha channel: 0xRRGGBBAA. */
  onRgba?: ((rgba: number, by: By) => void) | null;
}

/** One month, with one of its days chosen. */
export interface CalendarOptions extends ValueOptions {
  /** What the day is for, for others. It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "calendar" without one. */
  id?: string;
  /** The day that is chosen. In C++ a year, a month and a day. One that doesn't exist becomes the nearest that does. The empty text: there is none, if `allow_empty` says that there may be none. Null: nobody knows it. No day has the mark of the chosen one then. While it is given it is so: what a person changes stays only if the app draws that. */
  date?: string | "" | null;
  /** What `date` is at first, for an app that leaves the rest to the component. */
  defaultDate?: string | "" | null;
  /** There may be none: the empty text is a value like any other then. In the last row, where no day ever is, there is a place that says so at once, by a dial and by a finger, as long as there is something. */
  allowEmpty?: boolean;
  /** The first day that will do. Those before it are faint and can't be chosen, and others don't get them. Left out: 1 January of the year 1. */
  first?: string;
  /** The last day that will do. Left out: 31 December 9999. */
  last?: string;
  /** The day that a hand begins with while there is none, and whose month is seen then. The calendar doesn't know what day it is. Left out: 1 January 2000. */
  today?: string;
  /** What a week starts with: 0 is Sunday, 1 Monday. */
  firstWeekday?: number;
  /** Twelve names. English if left out. */
  months?: string[];
  /** Seven short names, from Sunday. English if left out. */
  weekdays?: string[];
  /** Asked whether a day gets a dot, for something that is on it. */
  marked?: string[] | ((day: string) => boolean) | null;
  /** Called when a person chose another day. */
  onChange?: ((day: string | "", by: By) => void) | null;
  /** Called once the focus leaves all of it and the day is another than when it came. Also when somebody else gives a whole day. Not when a day is tapped or a wheel rests, as another may follow. on_change is called as before. */
  onDone?: ((day: string | "", by: By) => void) | null;
}

/** A date in three parts: day, month and year. */
export interface DateFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "date" without one. */
  id?: string;
  /** What is in it, such as 2026-12-28. Left out it is 1 January 2000, or empty if it may be. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** How it is shown and typed: 28.12.2026, 12/28/2026 or 2026-12-28. The value is always written like the last. */
  order?: "day_month_year" | "month_day_year" | "year_month_day";
  /** The first date that will do. With `last`, years are turned from the one to the other. */
  first?: string;
  /** The last one. */
  last?: string;
  /** What an empty one begins with once somebody turns or types. The field doesn't know what day it is. Left out: `first` if there is a `last` too, or else 1 January 2000. */
  today?: string;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** Says the number of the week as well, across from the label. */
  week?: boolean;
  /** The day that weeks begin with, for that number: 0 is Sunday, 1 Monday. From Monday they are counted as ISO 8601 does; from another day the week with 1 January is the first. */
  firstWeekday?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person changed it. */
  onChange?: ((text: string, valid: boolean, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** From one date until another, both of them in it. */
export interface DateRangeOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "dates" without one. */
  id?: string;
  /** What is in it: 2026-12-24/2026-12-31. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** How it is shown and typed: 28.12.2026, 12/28/2026 or 2026-12-28. The value is always written like the last. */
  order?: "day_month_year" | "month_day_year" | "year_month_day";
  /** The first date that will do, for both. With `last`, years are turned from the one to the other. */
  first?: string;
  /** The last one, for both. */
  last?: string;
  /** What an empty one begins with once somebody turns or types. The field doesn't know what day it is. Left out: `first` if there is a `last` too, or else 1 January 2000. */
  today?: string;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person changed one of them. */
  onChange?: ((text: string, valid: boolean, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** A time of a day in parts: hours and minutes, and seconds if it has some. time_picker has the same as wheels. */
export interface TimeFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "time" without one. */
  id?: string;
  /** What is in it: 06:45, or 06:45:30, from 00:00 to 23:59:59, whatever `twelve` says. Seconds that it has stay, with a part for them. With `step` 1 one without seconds isn't a time, as nobody said that it is on the minute. Empty, or no time: none if there may be none, or else `first`, or midnight. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** In seconds. 60: whole minutes, without a part for seconds unless the value has some. 1: with one. Others aren't there: with 60 or more it is whole minutes, and otherwise seconds. */
  step?: number;
  /** The first time that will do, with or without seconds. Left out: any. One before it stays, and is `too_early`. */
  first?: string;
  /** The last that will do, of the same day. One after it is `too_late`. There is no night from 22:00 to 06:00: with `first` after `last` no time will do, and an app has two fields for that, one for each end. */
  last?: string;
  /** Hours from 1 to 12, and AM or PM as a part of its own, in the words of `am` and `pm`. An A or a P on a keyboard says it from any part, and hours that are turned go through all of the day. It is the person's, and changes nothing that the field gives back. What is pasted may be 6:45 PM then. */
  twelve?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person changed it. */
  onChange?: ((text: string, valid: boolean, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** A length of time in hours, minutes and seconds. */
export interface DurationFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "duration" without one. */
  id?: string;
  /** What is in it, in seconds. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number | "" | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number | "" | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** Has a part for days, and hours go up to 23. Without it they go up to 99. */
  days?: boolean;
  /** Has a part for seconds. Without one it goes in whole minutes. */
  seconds?: boolean;
  /** In seconds. It goes in steps of so many: 300 is every five minutes. With whole minutes there is no part for seconds, whatever `seconds` says. One of 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 and 30, or so many minutes. Any other counts as 1. A value between two steps is shown and won't do. */
  step?: number;
  /** The shortest that will do, in seconds. */
  min?: number;
  /** The longest. 0 is as long as its parts can show. */
  max?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person changed it. */
  onChange?: ((seconds: number | "", valid: boolean, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((seconds: number | "", by: By) => void) | null;
}

/** A ring that runs down, with the time that is left. */
export interface CountdownOptions {
  /** Below the time, if there is room. */
  label?: string;
  /** How long it is, in milliseconds. */
  length?: number;
  /** How much of that has gone already. */
  elapsed?: number;
  /** Whether it runs. */
  running?: boolean;
  /** Milliseconds since anything, as long as it only goes on. The app's own: the component never asks another clock, and stands still without one. */
  clock?: (() => number) | null;
  /** What that clock says now. */
  at?: number | null;
  /** Its colour. */
  tone?: Tone;
  /** How wide and high, in pixels. 0 is 200. */
  size?: number;
  /** Called once, when nothing is left. */
  onDone?: (() => void) | null;
}

/** The time that has gone, in large digits. */
export interface StopwatchOptions {
  /** Above the time. */
  label?: string;
  /** How much has gone already, in milliseconds. */
  elapsed?: number;
  /** Whether it runs. */
  running?: boolean;
  /** Milliseconds since anything, as long as it only goes on. The app's own: the component never asks another clock, and stands still without one. */
  clock?: (() => number) | null;
  /** What that clock says now. */
  at?: number | null;
  /** Shows tenths of a second. */
  tenths?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** The time of the day, with hands or as digits. */
export interface ClockOptions {
  /** What it is called. */
  label?: string;
  /** 10:09, or 10:09:30 for a second hand, from 00:00 to 23:59:59: cases/clocks.json. What isn't a time isn't known. */
  time?: string;
  /** Digits in place of hands. */
  digits?: boolean;
  /** Counts to twelve, with AM and PM. That goes for the digits, and for what is read out. */
  twelve?: boolean;
  /** Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. Digits are as large as their font. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** On which days of the week. */
export interface WeekdaysOptions extends ValueOptions, PartsOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Those that are on: monday to sunday, in every language. While it is given it is so: what a person changes stays only if the app draws that. */
  days?: string[];
  /** What `days` is at first, for an app that leaves the rest to the component. */
  defaultDays?: string[];
  /** Which one is first here. 0 is Sunday, 1 Monday. */
  firstWeekday?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person switched one. */
  onChange?: ((days: string[], by: By) => void) | null;
}

/** A date on three wheels. For who knows it already date_field is quicker, and calendar has a whole month. */
export interface DatePickerOptions extends ValueOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** 2026-12-28. The empty text, or left out: none if `allow_empty` says that there may be none, and else today, or 1 January 2000. Null: nobody knows it. The wheels show -- then. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. Below the wheels is a place that says so at once, by a dial and by a finger, as long as there is something. */
  allowEmpty?: boolean;
  /** In which order the wheels are. */
  order?: "day_month_year" | "month_day_year" | "year_month_day";
  /** The first that there is. Left out: 1 January 1900, or 200 years before `last` if that is earlier. Never by the value. */
  first?: string;
  /** The last that there is. Left out: 31 December 2099, or 200 years after `first` if that is later. Never by the value. */
  last?: string;
  /** What it begins with without a value, as the app says. */
  today?: string;
  /** How many of each wheel are in view. */
  rows?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person turned one of them. */
  onChange?: ((date: string, by: By) => void) | null;
  /** Called once the focus leaves all of it and the day is another than when it came. Also when somebody else gives a whole day. Not when a day is tapped or a wheel rests, as another may follow. on_change is called as before. */
  onDone?: ((date: string, by: By) => void) | null;
}

/** A spirit level for one axis, or a round one for two. */
export interface LevelOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** How many degrees its right side is higher. The bubble goes there. Null, or left out: it isn't known. */
  x?: number | null;
  /** The same for its upper side, away from who looks at it. Only with two_axes. Null, or left out: it isn't known. */
  y?: number | null;
  /** Whether it is a round one for both. Otherwise only x counts. */
  twoAxes?: boolean;
  /** So many degrees still count as level, in all directions. */
  within?: number;
  /** How many degrees bring the bubble to the edge, where it stays if there are more. */
  range?: number;
  /** How exact degrees are written. */
  step?: number;
  /** Pixels across. 0 is 240 on a screen of 466 pixels, and 300 with one axis. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person says that it lies flat now, whatever it says. With it there is a button for that. What was taken away is for the app to remember. */
  onZero?: (() => void) | null;
}

/** An artificial horizon: how something is pitched and rolled. */
export interface AttitudeOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** How many degrees its front is higher, from -90 to 90. Null, or left out: it isn't known. */
  pitch?: number | null;
  /** How many degrees its right side is lower, from -180 to 180. Sky, ground, the edge between them and the lines of pitch turn the other way together: rolled to the right, their right ends are higher. cases/drawn.json has it. Null, or left out: it isn't known. */
  roll?: number | null;
  /** How exact degrees are written. */
  step?: number;
  /** Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Where something points, and where it should. */
export interface CompassOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Degrees clockwise from north, from 0 to 360. Whether that is the magnetic one or the true one is for the app to say. Null, or left out: it isn't known. */
  heading?: number | null;
  /** Where it should point, in the same degrees. Null: nowhere. */
  target?: number | null;
  /** How many points of the compass have a name: 4, 8 or 16. cases/motion.json has which degrees belong to which. */
  points?: number;
  /** North stays up and a needle turns. Otherwise the rose turns, and up is where it points. */
  fixed?: boolean;
  /** Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person wants it calibrated. With it there is a button for that, which has to be held, as what it knew is gone then. */
  onCalibrate?: (() => void) | null;
}

/** Three values as bars to both sides of zero: an accelerometer, a gyroscope or a magnetometer. */
export interface AxesOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** What it is: in m/s², °/s or µT. */
  kind?: "acceleration" | "rotation" | "magnetism";
  /** In the first unit of its kind. Null, or left out: it isn't known. */
  x?: number | null;
  /** The same. */
  y?: number | null;
  /** The same. */
  z?: number | null;
  /** The id of the unit to show, from cases/measures.json: ms2 or g, dps or rads, ut or gauss. Left out: the first. */
  unit?: string;
  /** Where a bar ends, in the first unit. 0 is 20 m/s², 250 °/s or 100 µT. */
  range?: number;
  /** How exact values are written, in the unit that is shown. 0 is that of the unit. */
  step?: number;
  /** Whether it says across from its label how much it is in all, whichever way, once all three are known. */
  magnitude?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person says that it doesn't move now, whatever it says. With it there is a button for that. */
  onZero?: (() => void) | null;
}

/** A temperature, in a tube. */
export interface ThermometerOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** °C. Null, or left out: it isn't known. */
  value?: number | null;
  /** What it is written in. */
  unit?: "c" | "f" | "k";
  /** Where the tube begins, in °C. */
  min?: number;
  /** Where it ends, in °C. */
  max?: number;
  /** How exact it is written, in the unit that is shown. 0 is that of the unit, a tenth. */
  step?: number;
  /** Its colour and a word by the temperature in °C. What counts is the value as it is written, in the unit that is shown. There are none by themselves, as what is too warm depends on what it measures. */
  zones?: Zone[];
  /** How it feels, in °C, if the app says it. cases/air.json has the heat index and the wind chill. */
  feels?: number | null;
  /** Its colour if there are no zones. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** The humidity of the air, and the dew point if the temperature is known, too. */
export interface HygrometerOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Relative humidity in percent. Null, or left out: it isn't known. */
  value?: number | null;
  /** °C. With it, it says the dew point: cases/air.json. */
  temperature?: number | null;
  /** Of the dew point. */
  unit?: "c" | "f" | "k";
  /** Its colours and words. The limits follow what the U.S. Environmental Protection Agency says of mould in homes: below 60 percent, and best from 30 to 50. The words are the kit's. Elsewhere others may count. */
  zones?: Zone[];
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** The pressure of the air, and how it changes. */
export interface BarometerOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** hPa. Null, or left out: it isn't known. */
  value?: number | null;
  /** What it is written in. */
  unit?: "hpa" | "kpa" | "inhg" | "mmhg";
  /** Where its scale begins, in hPa. */
  min?: number;
  /** Where it ends, in hPa. */
  max?: number;
  /** How exact it is written, in the unit that is shown. 0 is that of the unit. */
  step?: number;
  /** What it was before, the oldest first and the last one now. If they go back three hours it says how it changed in that time: cases/measures.json. */
  samples?: Sample[];
  /** The words for that, by the change in hPa to a tenth. They are those of the marine forecasts of the British weather service, which gives no number for steady: here that is less than 0.1. Others draw the lines elsewhere: with the Irish one it is steady up to 0.4. */
  trends?: Zone[];
  /** Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** How high something is, by the pressure of the air. */
export interface AltimeterOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** hPa, where it is. Null, or left out: it isn't known. */
  pressure?: number | null;
  /** hPa at sea level now, from 870 to 1085, which are the kit's own ends. The height follows from both: cases/air.json. While it is given it is so: what a person changes stays only if the app draws that. */
  reference?: number;
  /** What `reference` is at first, for an app that leaves the rest to the component. */
  defaultReference?: number;
  /** What the height is written in. */
  unit?: "m" | "cm" | "ft" | "in";
  /** What the pressure at sea level is written in. */
  referenceUnit?: "hpa" | "kpa" | "inhg" | "mmhg";
  /** How exact the height is written, in its unit. */
  step?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person set another pressure at sea level. With it that can be set, and without it it is only written. */
  onReference?: ((reference: number, by: By) => void) | null;
}

/** How good the air is: carbon dioxide, an index of what evaporates, or particles. */
export interface AirQualityOptions extends SensorOptions {
  /** What it measures. co2: parts per million. voc: Sensirion's index from 1 to 500, where 100 is the average of the last day. particles: up to 2.5 µm, in µg/m³. */
  kind?: "co2" | "voc" | "particles";
  /** What it is called. Left out: what it measures. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** In the unit of its kind. Null, or left out: it isn't known. */
  value?: number | null;
  /** Its colours and words. Left out they are those of its kind in cases/measures.json. For co2 they follow the guide values of the German environment agency of 2008, for the air as it is at the moment. For particles they follow the guideline of the World Health Organization of 2021 and its first interim target: both are for the mean of 24 hours, so hand in that. For voc there is only its average. None is the air quality index of a country. */
  zones?: Zone[];
  /** Where its scale begins. With the same as max it is 400 to 2600, 0 to 500, or 0 to 100. */
  min?: number;
  /** Where it ends. */
  max?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person says that it is in fresh air now. With it there is a button for that, which has to be held, as what it knew is gone then. */
  onCalibrate?: (() => void) | null;
}

/** How bright it is, or how strong the sun burns. */
export interface LightLevelOptions extends SensorOptions {
  /** lux: illuminance, on a logarithmic scale from 1 to 100000. uv: the global solar UV index, from 0 to 12. */
  kind?: "lux" | "uv";
  /** What it is called. Left out: what it measures. */
  label?: string;
  /** Lux, or the index. Null, or left out: it isn't known. */
  value?: number | null;
  /** Its colours and words. Left out they are those of its kind in cases/measures.json: for lux the rough ranges that Microsoft gives for light sensors, for uv the exposure categories of the World Health Organization. The colours are the kit's. */
  zones?: Zone[];
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** How fast the wind is, and where it comes from. */
export interface WindOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** m/s, on average. Null, or left out: it isn't known. */
  speed?: number | null;
  /** Degrees clockwise from north: where it comes from, as everybody says it. The arrow goes from there to the middle. Null, or left out: it isn't known. */
  from?: number | null;
  /** m/s. Null: it isn't said. */
  gust?: number | null;
  /** What speeds are written in. */
  unit?: "ms" | "kmh" | "mph" | "kn";
  /** Its colour and a word by the speed in m/s: the Beaufort scale, as in WMO-No. 8, chapter 5, for the wind 10 m above the ground. The colours are the kit's. */
  zones?: Zone[];
  /** How many points of the compass have a name: 4, 8 or 16. */
  points?: number;
  /** Pixels across. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** How full a battery is, whether it is charging, and how long it lasts. */
export interface BatteryOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Percent. Null, or left out: it isn't known. */
  level?: number | null;
  /** Whether it is charging: a bolt, and a word. */
  charging?: boolean;
  /** Seconds until it is empty, or full while it is charging, as the app says. Null: it isn't said. */
  left?: number | null;
  /** Its colour and a word by the percentage. Nobody's standard, only a start. */
  zones?: Zone[];
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Voltage, current, power and energy. */
export interface PowerMeterOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Which of them it has, and in which order. Left out: voltage, current and power, and energy if that is known. */
  shows?: ("voltage" | "current" | "power" | "energy")[];
  /** V. Null, or left out: it isn't known. */
  voltage?: number | null;
  /** A. Less than 0 if it goes the other way. Null, or left out: it isn't known. */
  current?: number | null;
  /** W. It isn't worked out from the other two, as with alternating current it is another number. Null, or left out: it isn't known. */
  power?: number | null;
  /** Wh. Null, or left out: it isn't known. */
  energy?: number | null;
  /** What the energy is written in. */
  unit?: "wh" | "kwh" | "kj";
  /** Two beside each other, and larger. Otherwise all are in one row. */
  block?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person wants the energy to count from 0 again. With it there is a button for that, which has to be held. */
  onReset?: (() => void) | null;
}

/** Where something is, from a satellite receiver. */
export interface PositionOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** What the receiver says. unknown: nothing yet. none: it is looking for satellites. two: it knows where it is, but not how high. three: that, too. */
  fix?: "unknown" | "none" | "two" | "three";
  /** How many it uses. Null: it isn't said. */
  satellites?: number | null;
  /** Degrees, north more than 0. It counts only with a fix. */
  latitude?: number;
  /** Degrees, east more than 0. It counts only with a fix. */
  longitude?: number;
  /** How degrees are written. decimal: 52.51630°. minutes: 52° 30.978', as on charts. seconds: 52° 30' 58.7", as on maps. cases/places.json. */
  form?: "decimal" | "minutes" | "seconds";
  /** Metres. Null: it isn't said. */
  altitude?: number | null;
  /** What that is written in. */
  altitudeUnit?: "m" | "cm" | "ft" | "in";
  /** m/s over the ground. Null: it isn't said. */
  speed?: number | null;
  /** What that is written in. */
  speedUnit?: "ms" | "kmh" | "mph" | "kn";
  /** Degrees clockwise from north: where it goes, which isn't where it points. Null: it isn't said. */
  course?: number | null;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** How far something is from a sensor. */
export interface DistanceOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Metres. More than max, or less than min: out of range, which isn't the same as not known. Null, or left out: it isn't known. */
  value?: number | null;
  /** The nearest that the sensor can see, in metres. */
  min?: number;
  /** The farthest, in metres. */
  max?: number;
  /** Up to so many metres it is near: it says so, in another colour. Null: never. */
  nearAt?: number | null;
  /** What it is written in. */
  unit?: "m" | "cm" | "ft" | "in";
  /** How exact it is written, in that unit. 0 is that of the unit. */
  step?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Whether somebody is there. */
export interface PresenceOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Whether somebody is. Null, or left out: it isn't known. */
  there?: boolean | null;
  /** Since when that is so, as the app writes a time. Empty: it isn't said. */
  since?: string;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** How full a vessel is. */
export interface TankOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Percent. Null, or left out: it isn't known. */
  level?: number | null;
  /** Litres when it is full. 0: only the percentage is written. */
  capacity?: number;
  /** What the amount is written in. */
  unit?: "l" | "m3" | "gal" | "impgal";
  /** Its colour and a word by the percentage. There are none by themselves: water runs out, and waste runs over. */
  zones?: Zone[];
  /** Lines at its side. */
  marks?: TankMark[];
  /** Its colour if there are no zones. */
  tone?: Tone;
  /** Of the vessel, in pixels. 0 is 170 on a screen of 466 pixels. */
  height?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** A weight. */
export interface ScaleOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** Grams, without the tare. Null, or left out: it isn't known. */
  weight?: number | null;
  /** Whether it doesn't change any more. */
  stable?: boolean;
  /** Grams that were taken away. 0: none. */
  tare?: number;
  /** The most that it can carry, in grams and with the tare. Beyond that there is no weight, only that it is too heavy. 0: it isn't said. */
  capacity?: number;
  /** What weights are written in. */
  unit?: "g" | "kg" | "oz" | "lb";
  /** How exact it is written, in that unit. 0 is that of the unit. */
  step?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person says that what is on it now counts as nothing. With it there is a button for that. What was taken away is for the app to remember, and to say as tare. */
  onTare?: (() => void) | null;
}

/** A pulse, and the oxygen in the blood. */
export interface PulseOptions extends SensorOptions {
  /** What it is called. */
  label?: string;
  /** Whether it is on a finger or a wrist. If it isn't there is nothing to measure, which isn't the same as not known. */
  worn?: boolean;
  /** Beats per minute. Null, or left out: it is still measuring. */
  rate?: number | null;
  /** Percent. Null: it isn't known. */
  oxygen?: number | null;
  /** Whether it can measure that, too. Then there is a place for it before it is known. */
  withOxygen?: boolean;
  /** Its colour and a word by the beats. There are none by themselves: the kit has no opinion on anybody's heart. */
  zones?: Zone[];
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** An IPv4 address, in four parts of 0 to 255. */
export interface Ipv4FieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "address" without one. */
  id?: string;
  /** The address. Left out, it is empty if that is allowed, and 0.0.0.0 otherwise. One of the wrong kind stays and is marked. What isn't an address is left out. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** Which addresses are valid. host: what one device can have, so not 0.x.x.x nor 224.0.0.0 and above, and with a prefix up to 30 not its network's first and last address. private: 10.x.x.x, 172.16.x.x to 172.31.x.x and 192.168.x.x. */
  kind?: "any" | "host" | "private";
  /** For the kind host: the prefix length of the network that it is in. -1 if that isn't known. */
  prefix?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another address, also while it isn't valid for its kind. */
  onChange?: ((text: string, valid: boolean, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** An IPv6 address, in eight groups of four hex digits. */
export interface Ipv6FieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "address" without one. */
  id?: string;
  /** The address, in any valid way of writing it. What isn't one is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** Turning changes one digit of a group, from the first. A press goes on to the next, and after the fourth lets go. Switched off, turning goes through all 65536 values of a group, and the second press lets go. */
  byDigit?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another address. */
  onChange?: ((text: string, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** The length of a network's prefix, as /24, with the mask that it stands for. */
export interface PrefixFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "prefix" without one. */
  id?: string;
  /** Which addresses it is for. v4: 0 to 32. v6: 0 to 128, and without a mask. */
  family?: "v4" | "v6";
  /** The length. -1 is 24 for v4 and 64 for v6. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number | "" | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number | "" | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another length. */
  onChange?: ((prefix: number | "", by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((prefix: number | "", by: By) => void) | null;
}

/** An IPv4 subnet mask, which can only be one of the 33 valid ones. */
export interface MaskFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "mask" without one. */
  id?: string;
  /** The mask. For anything but a mask it is 255.255.255.0. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another mask. */
  onChange?: ((text: string, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** An address of either family with its prefix, as one thing. */
export interface CidrFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "network" without one. */
  id?: string;
  /** The address and prefix. The address may be any in the network, and stays as it is. What isn't one is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** Turning changes one digit of a group, from the first. A press goes on to the next, and after the fourth lets go. Switched off, turning goes through all 65536 values of a group, and the second press lets go. */
  byDigit?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another address or prefix. */
  onChange?: ((text: string, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** A port from 1 to 65535, in five digits. */
export interface PortFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "port" without one. */
  id?: string;
  /** The port. 80 if this isn't one. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number | "" | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number | "" | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** 0 is valid too. */
  allowZero?: boolean;
  /** Shows which service a well-known port is for. */
  names?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another port. */
  onChange?: ((port: number | "", by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((port: number | "", by: By) => void) | null;
}

/** A MAC address, in six bytes of two hex digits. */
export interface MacFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "mac-address" without one. */
  id?: string;
  /** The address, with colons, with hyphens, or without either. What isn't one is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** What it is shown and given with: a colon, a hyphen, or an empty text for nothing. */
  separator?: string;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another address. */
  onChange?: ((text: string, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** A host name or an address of either family, which says what it is. */
export interface HostFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "host" without one. */
  id?: string;
  /** What is in it. Capitals become small letters. One that isn't valid is kept, and it says so. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person changed it, also while it isn't valid yet. */
  onChange?: ((text: string, valid: boolean, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, the keyboard's own key for that or a press on the free place after the last letter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** How strong a connection is, in four bars. */
export interface SignalOptions {
  /** The strength: -30 is the best, and -90 is none. 0 leaves it to share. */
  dbm?: number;
  /** The strength from 0 to 1. */
  share?: number;
  /** How large it is. */
  size?: Size;
  /** For who doesn't see it. Not drawn. */
  label?: string;
  /** False: the radio hasn't said it. The bars are empty then, and it says so. */
  known?: boolean;
  /** The strength as a number beside the bars, if it was given in dBm. */
  showsDbm?: boolean;
  /** dBm where there is no bar any more. That of Wi-Fi. Other radios hear less, such as LoRa. */
  noneAt?: number;
  /** dBm where there couldn't be more bars. */
  bestAt?: number;
}

/** A Wi-Fi network in a list: its name, its strength, a lock, and whether it is in use. */
export interface NetworkRowOptions {
  /** What it is called, on the screen and to others. */
  name?: string;
  /** Its id for others. Made from the name if left out. */
  id?: string;
  /** The strength: -30 is the best, and -90 is none. 0 leaves it to share. */
  dbm?: number;
  /** The strength from 0 to 1. */
  share?: number;
  /** Shows a lock. */
  secured?: boolean;
  /** Marks it as the one in use, and says so to others in its label. */
  inUse?: boolean;
  /** Called when it is pressed. */
  onPress?: (() => void) | null;
}

/** A colour as text, with a swatch of it over chequers so that its alpha channel shows. */
export interface ColorFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "color" without one. */
  id?: string;
  /** The colour, as #rgb or #rrggbb, also without the # and in capitals. With `alpha` also #rgba and #rrggbbaa. What isn't a colour is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** It has an alpha channel: eight digits instead of six. */
  alpha?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another colour. `text` is what value() gives, in small letters: #3d9bff. `rgba` is 0xRRGGBBAA. */
  onChange?: ((text: string, rgba: number, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, rgba: number, by: By) => void) | null;
}

/** How much of a colour there is, on a track from clear to the colour over chequers. */
export interface AlphaSliderOptions extends ValueOptions {
  /** Drawn above the track, with the number across from it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "alpha" without one. */
  id?: string;
  /** The colour that the track goes to. */
  color?: string;
  /** Percent. 0 is clear, 100 opaque. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another value. */
  onChange?: ((percent: number, by: By) => void) | null;
}

/** A colour by its parts, each on a track with its number. */
export interface ChannelsOptions extends ValueOptions, PartsOptions {
  /** Drawn above the tracks, with the colour as text across from it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "color" without one. */
  id?: string;
  /** The colour, as #rgb or #rrggbb, also without the # and in capitals. With `alpha` also #rgba and #rrggbbaa. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string;
  /** Which parts. rgb: red, green and blue, 0 to 255. hsv: hue 0 to 359, saturation and value 0 to 100. hsl: hue 0 to 359, saturation and lightness 0 to 100. */
  space?: "rgb" | "hsv" | "hsl";
  /** A fourth track, 0 to 100 percent. */
  alpha?: boolean;
  /** What a step of the dial adds. 0 is 5 for red, green and blue, 4 degrees for a hue, and 2 percent for the others. */
  step?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another colour. `text` is what value() gives, in small letters: #3d9bff. `rgba` is 0xRRGGBBAA. */
  onChange?: ((text: string, rgba: number, by: By) => void) | null;
}

/** A few colours to choose from, and the last ones that were used. */
export interface SwatchesOptions extends ValueOptions {
  /** Drawn above it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "swatches" without one. */
  id?: string;
  /** The colours. What isn't one, or is there already, is left out. */
  colors?: Swatch[];
  /** The colour that is chosen. Empty is none. One that isn't among them, or no colour at all: none as well. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string;
  /** How many of the last colours given to use() are kept, in a row of their own. In memory only. */
  remember?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another colour. `text` is what value() gives, in small letters: #3d9bff. `rgba` is 0xRRGGBBAA. */
  onChange?: ((text: string, rgba: number, by: By) => void) | null;
}

/** A row of a settings page with a colour at its end, which opens a picker in a sheet. */
export interface ColorWellOptions extends ValueOptions {
  /** Drawn at the start of the row, and as the title of the sheet. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "color" without one. */
  id?: string;
  /** The colour, as #rgb or #rrggbb, also without the # and in capitals. With `alpha` also #rgba and #rrggbbaa. The empty text: there is none, if `allow_empty` says that there may be none. Null: nobody knows it. It shows an empty swatch then, with -- in it if nobody knows it. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the row is a place that says so at once, by a dial and by a finger, as long as there is something. */
  allowEmpty?: boolean;
  /** The picker also sets an alpha channel. */
  alpha?: boolean;
  /** How the picker is laid out, as for color_picker. */
  layout?: "ring" | "square" | "sliders";
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set another colour. `text` is what value() gives, in small letters: #3d9bff. `rgba` is 0xRRGGBBAA. */
  onChange?: ((text: string, rgba: number, by: By) => void) | null;
  /** Called when its picker closes, however that is, and the colour is another than when it opened. Also when somebody else gives a colour as text. on_change is called for each step before that. */
  onDone?: ((text: string, rgba: number, by: By) => void) | null;
}

/** Two to eight colours along a line, each with its place. */
export interface GradientFieldOptions extends FieldOptions {
  /** Drawn above it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "gradient" without one. */
  id?: string;
  /** What is in it: "#ff0000 0%, #0000ff 100%", in order. Without any places they are at equal distances. Left out it goes from black to white. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string;
  /** Its colours can be seen through. */
  alpha?: boolean;
  /** How the picker for a colour is laid out. */
  layout?: "ring" | "square" | "sliders";
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person moved, changed, added or took away one. */
  onChange?: ((text: string, by: By) => void) | null;
}

/** Letters, numbers and signs to type with. */
export interface KeyboardOptions {
  /** What it is for, for others. It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "keyboard" without one. */
  id?: string;
  /** text: letters, numbers and signs. email: the same with @, point and hyphen in place of the space. url: with point, hyphen and slash. number: digits, point and hyphen. hex: 0 to 9 and a to f. digits: 0 to 9. */
  layout?: "text" | "email" | "url" | "number" | "hex" | "digits";
  /** What it starts with, if its layout has pages. */
  page?: "letters" | "numbers" | "signs";
  /** Others don't get its keys. */
  secret?: boolean;
  /** How wide it is: pixels, as wide as the screen has room for (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called with one letter, or with "delete". */
  onKey?: ((key: string, by: By) => void) | null;
  /** Called when a person pressed the key for done. */
  onDone?: (() => void) | null;
}

/** One line of text. */
export interface TextFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "text" without one. */
  id?: string;
  /** What is in it. One that isn't valid is kept, and it says so. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place. */
  allowEmpty?: boolean | null;
  /** Shown while there is nothing in it. */
  placeholder?: string;
  /** How many letters there may be. A letter is one code point. 0 is 255. */
  maxLength?: number;
  /** The layout of the keyboard, and what the dial's wheel has. It doesn't say what is valid: that is for `validate`. */
  kind?: "text" | "email" | "url" | "number" | "hex" | "digits";
  /** Whether a text will do. Gives back `valid`, and if it isn't, the id of a reason and words for a person, both of which may be left out. */
  validate?: ((text: string) => Verdict) | null;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called with each letter that a person typed or took away, also while the text isn't valid yet. */
  onChange?: ((text: string, by: By) => void) | null;
  /** Called when a person says that the text is done, and only with a valid one. Not when the focus only goes elsewhere: that begins no search and sends nothing. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** A password: dots, with an eye that shows it. */
export interface SecretFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "password" without one. */
  id?: string;
  /** What is in it. One that isn't valid is kept, and it says so. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place. */
  allowEmpty?: boolean | null;
  /** Shown while there is nothing in it. */
  placeholder?: string;
  /** How many letters there may be. A letter is one code point. 0 is 255. */
  maxLength?: number;
  /** The layout of the keyboard, and what the dial's wheel has. It doesn't say what is valid: that is for `validate`. */
  kind?: "text" | "email" | "url" | "number" | "hex" | "digits";
  /** Whether a text will do. Gives back `valid`, and if it isn't, the id of a reason and words for a person, both of which may be left out. */
  validate?: ((text: string) => Verdict) | null;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called with each letter that a person typed or took away, also while the text isn't valid yet. */
  onChange?: ((text: string, by: By) => void) | null;
  /** Called when a person says that the text is done, and only with a valid one. Not when the focus only goes elsewhere: that begins no search and sends nothing. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** A text that is kept elsewhere and never comes here: it says that there is one, and takes a new one in its place. */
export interface UnseenFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "text" without one. */
  id?: string;
  /** Whether there is one, where it is kept: the box says "Entered" then. Null: nobody knows, and it shows as --. While it is given it is so: what a person changes stays only if the app draws that. */
  entered?: boolean | null;
  /** What `entered` is at first, for an app that leaves the rest to the component. */
  defaultEntered?: boolean | null;
  /** The app's mark for the one that there is: any text that is another one each time that it is set, also to the same. It is never shown, nobody else is told, and it goes back to the app as `from`. If it is another one than when somebody began to type, "There is another one by now" stands below the box until what they typed is gone. */
  mark?: string;
  /** What was typed here, and that the app hasn't taken yet. It is all of a new one and never a part of the one that is there. It stays after on_done, as the app may refuse it: the app empties it once it has it. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string;
  /** True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place. */
  allowEmpty?: boolean | null;
  /** Shown while there is none. */
  placeholder?: string;
  /** How many letters there may be. A letter is one code point. 0 is 255. */
  maxLength?: number;
  /** The layout of the keyboard, and what the dial's wheel has. It doesn't say what is valid: that is for `validate`. */
  kind?: "text" | "email" | "url" | "number" | "hex" | "digits";
  /** Whether a text will do. Gives back `valid`, and if it isn't, the id of a reason and words for a person, both of which may be left out. */
  validate?: ((text: string) => Verdict) | null;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called with each letter that a person typed or took away, with what was typed here so far. It is a new text on its way, and not the value: that is told by on_done. */
  onChange?: ((text: string, by: By) => void) | null;
  /** Called when a person gives a new one, or says that there is to be none: then the text is empty. Only with one that will do, and not when the focus only goes elsewhere. `from` is the mark of the one that was there when they began, so an app can refuse it if that isn't so any more. If they give the same again after that, it is the one that they were told of since. `entered` is whether there is one now, as far as this goes. */
  onDone?: ((text: string, from: string, entered: boolean, by: By) => void) | null;
}

/** A text that a list follows while it is typed. */
export interface SearchFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "search" without one. */
  id?: string;
  /** What is in it. The list follows it at once. One that isn't valid is kept, and it says so. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place. */
  allowEmpty?: boolean | null;
  /** Shown while there is nothing in it. */
  placeholder?: string;
  /** How many letters there may be. A letter is one code point. 0 is 255. */
  maxLength?: number;
  /** The list, which then only shows what has every word of the text in its label or detail. Words are what is between spaces, and a to z are the same in capitals. */
  list?: About;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called with each letter that a person typed or took away, also while the text isn't valid yet. */
  onChange?: ((text: string, by: By) => void) | null;
  /** Called when a person says that the text is done, and only with a valid one. Not when the focus only goes elsewhere: that begins no search and sends nothing. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** A code of so many digits, with a box for each. */
export interface CodeFieldOptions extends FieldOptions {
  /** Drawn above the boxes. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "code" without one. */
  id?: string;
  /** What is in it: a code, or half of one as entered() writes it. What can't be in its boxes, or is more than they are, is left out. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** True: there may be none, and at the end of the box is a place that says so at once, by a dial and by a finger. False: there has to be something, without the mark of `required`. Null: there may be none unless it is `required`, as before, and it has no such place. */
  allowEmpty?: boolean | null;
  /** How many boxes, from 1 to 12. */
  digits?: number;
  /** Also A to Z, always in capitals. */
  letters?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called with each box that a person filled or emptied, before on_done. `text` is what entered() gives, and `valid` whether that will do, as isValid() says: all boxes are full, or none is and there may be none. An app that keeps the value keeps this text. */
  onChange?: ((text: string, valid: boolean, by: By) => void) | null;
  /** Called when all boxes are full and a person has filled the last one. */
  onDone?: ((code: string, by: By) => void) | null;
}

/** Bytes in hex, always the same number of them. */
export interface HexFieldOptions extends FieldOptions {
  /** Drawn above the box. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "bytes" without one. */
  id?: string;
  /** How many, from 1 to 32. */
  bytes?: number;
  /** What is in it: two digits for each byte. A colon, a hyphen or a space may be between bytes, the same everywhere and at equal distances. Zeros if left out. What isn't valid is left out. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: string | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: string | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** What is written between bytes: a colon, a hyphen, a space, or nothing. In C++ a character, or 0. */
  separator?: string;
  /** How many bytes are between two separators. */
  group?: number;
  /** Turning changes one digit of a byte. A press goes on to the second, and the next one lets go. Switched off, turning goes through all 256 values, and the next press lets go. */
  byDigit?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person set other bytes. */
  onChange?: ((text: string, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, with the kit's own key for it, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((text: string, by: By) => void) | null;
}

/** A button that has to be held until its ring is full. */
export interface HoldToConfirmOptions {
  /** What it is called, on the screen and to others. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** In the middle of the ring. A check if left out. */
  icon?: Icon | null;
  /** Its colour. */
  tone?: Tone;
  /** How long it has to be held, in milliseconds. */
  ms?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called once, as soon as the ring is full. */
  onConfirm?: (() => void) | null;
}

/** A handle that has to go all the way across. Its end confirms. */
export interface SlideToConfirmOptions {
  /** What it is called, on the screen and to others. */
  label?: string;
  /** Its id for others. Made from the label if left out. */
  id?: string;
  /** On the handle. An arrow if left out. */
  icon?: Icon | null;
  /** Its colour. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when its handle reaches the end. */
  onConfirm?: (() => void) | null;
}

/** A text with a button that does nothing before the text was scrolled to its end. */
export interface ReadFirstOptions {
  /** Over the text. It stays where it is. */
  title?: string;
  /** What has to be read. */
  text?: string;
  /** Its id for others. Made from the title if left out, or else from what the button says. */
  id?: string;
  /** What the button says. It is also what the action is called. */
  button?: string;
  /** The colour of the button. */
  tone?: Tone;
  /** How high the box with the text may be, in pixels. 0 is a third of the screen. */
  height?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when the button was pressed after the text was read. */
  onConfirm?: (() => void) | null;
}

/** How a sound begins, lasts and ends, as a shape with something to take hold of at each stage. */
export interface EnvelopeOptions extends ValueOptions, PartsOptions {
  /** Above it, across from the stage that somebody is on. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "envelope" without one. */
  id?: string;
  /** From the first on. Left out: an attack of 10 ms, a decay of 200 ms, a sustain of 0.7 and a release of 300 ms. Any other row of stages will do, such as an attack and a decay, or one with a hold. While it is given it is so: what a person changes stays only if the app draws that. */
  stages?: EnvelopeStage[];
  /** What `stages` is at first, for an app that leaves the rest to the component. */
  defaultStages?: EnvelopeStage[];
  /** The shortest time that a stage can take, in ms. */
  shortest?: number;
  /** The longest one. Between the two ten times as long is as far everywhere. */
  longest?: number;
  /** How many whole steps a time has: cases/scales.json. */
  steps?: number;
  /** Times that matter, in ms. The dial stops on one. */
  marks?: Mark[];
  /** How each stage bends can be set, too. */
  curves?: boolean;
  /** Its colour. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Of the picture, in pixels. 0 is 150 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
  /** A person changed one. */
  onChange?: ((stage: string, part: string, value: number, by: By) => void) | null;
}

/** A sound, or the shape of an oscillator, with marks that can be moved. */
export interface WaveformOptions extends ValueOptions {
  /** Above it, across from the mark that somebody is on. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "waveform" without one. */
  id?: string;
  /** From -1 to 1, as many as there are. The lowest and the highest of each column are drawn, so no peak is lost. */
  samples?: number[];
  /** Or one of these, for an oscillator or an LFO. Samples come first. */
  shape?: "none" | "sine" | "triangle" | "saw" | "saw_down" | "square";
  /** How many turns of that shape show. */
  turns?: number;
  /** How long all of it is, in `unit`. Its marks go from 0 to this. */
  length?: number;
  /** How far one step moves a mark, and how exact it is written. */
  step?: number;
  /** Written after the place of a mark. */
  unit?: string;
  /** Where it begins to play. Null: it has no such mark, as with the next three. While it is given it is so: what a person changes stays only if the app draws that. */
  start?: number | null;
  /** What `start` is at first, for an app that leaves the rest to the component. */
  defaultStart?: number | null;
  /** Where it ends. While it is given it is so: what a person changes stays only if the app draws that. */
  end?: number | null;
  /** What `end` is at first, for an app that leaves the rest to the component. */
  defaultEnd?: number | null;
  /** Where what repeats begins. While it is given it is so: what a person changes stays only if the app draws that. */
  loopFrom?: number | null;
  /** What `loopFrom` is at first, for an app that leaves the rest to the component. */
  defaultLoopFrom?: number | null;
  /** Where that ends. While it is given it is so: what a person changes stays only if the app draws that. */
  loopTo?: number | null;
  /** What `loopTo` is at first, for an app that leaves the rest to the component. */
  defaultLoopTo?: number | null;
  /** Where it is now, as the app says. Null: it isn't shown. */
  playhead?: number | null;
  /** How many times closer it is than all of it. */
  zoom?: number;
  /** Where what shows begins, in `unit`. While a mark is held it stays in view. */
  view?: number;
  /** Its colour. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Of the picture, in pixels. 0 is 150 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
  /** A person moved a mark. */
  onChange?: ((mark: string, value: number, by: By) => void) | null;
}

/** What a signal looks like right now. */
export interface ScopeOptions {
  /** Above it. */
  label?: string;
  /** What there is to see. It keeps nothing of what was before. */
  samples?: number[];
  /** Below this it is at the lower edge. */
  min?: number;
  /** Above this it is at the upper edge. */
  max?: number;
  /** It begins where it first rises through this value, so that the picture stands still. Null: with the first sample. */
  trigger?: number | null;
  /** How exact values are said. */
  step?: number;
  /** Said after a value. */
  unit?: string;
  /** Its colour. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Of the picture, in pixels. 0 is 150 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
}

/** How loud each frequency is right now. */
export interface SpectrumOptions {
  /** Above it. */
  label?: string;
  /** In dB, from the lowest frequency to the highest. */
  levels?: number[];
  /** As many, held for as long as the app likes: a thin line. */
  peaks?: number[];
  /** The frequency of the first level, in Hz. */
  low?: number;
  /** That of the last one. */
  high?: number;
  /** The levels are as many Hz from each other, as a Fourier transform has them. Otherwise as many times. It is drawn the second way in any case: cases/shapes.json, `spectra`. */
  even?: boolean;
  /** The lower edge, in dB. */
  min?: number;
  /** The upper edge. */
  max?: number;
  /** How exact a level is said. */
  step?: number;
  /** Its colour. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Of the picture, in pixels. 0 is 150 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
}

/** The keys of a piano, to play with. */
export interface KeysOptions {
  /** Above them, across from the octave. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "keys" without one. */
  id?: string;
  /** The lowest, by its number in MIDI. A black one gets the white one below it. */
  from?: number;
  /** The highest. A black one gets the white one above it. */
  to?: number;
  /** By how many octaves they are moved. While it is given it is so: what a person changes stays only if the app draws that. */
  octave?: number;
  /** What `octave` is at first, for an app that leaves the rest to the component. */
  defaultOctave?: number;
  /** How far down they can be moved. */
  leastOctave?: number;
  /** How far up. If it is the same as least_octave they can't be moved. */
  mostOctave?: number;
  /** How hard a key is played, from 1 to 127. */
  velocity?: number;
  /** A finger further down on a key plays it louder, from 1 to 127. A dial always plays with `velocity`. */
  byPlace?: boolean;
  /** Notes that sound, as the app says: played somewhere else, or by a sequencer. */
  held?: number[];
  /** Notes from 0, which is C, to 11 that have a dot in every octave: those of a scale. scale_chooser gives them. */
  highlight?: number[];
  /** Which keys have their name on them. */
  names?: "none" | "c" | "all";
  /** What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation. */
  middleC?: "c3" | "c4";
  /** Db in place of C#. */
  flats?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Of the keys, in pixels. 0 is 170 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
  /** Called at once when a key goes down, and when it comes up. Each that began ends, also if the keys are deleted meanwhile. */
  onNote?: ((note: number, velocity: number, on: boolean, by: By) => void) | null;
  /** A person or another program moved them. */
  onOctave?: ((octave: number, by: By) => void) | null;
}

/** Steps of a pattern, on or off, one row for each sound. */
export interface StepSequencerOptions extends ValueOptions {
  /** Above it. While a step has the dial its name stands there. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "steps" without one. */
  id?: string;
  /** One for each sound. Left out: one row without a name. */
  rows?: Choice[];
  /** How many there are, at most 64. */
  steps?: number;
  /** How many of them are played. The others are pale. 0: all. While it is given it is so: what a person changes stays only if the app draws that. */
  length?: number;
  /** What `length` is at first, for an app that leaves the rest to the component. */
  defaultLength?: number;
  /** So many stand together. */
  group?: number;
  /** Those that are on, or keep an amount. While it is given it is so: what a person changes stays only if the app draws that. */
  on?: SequencerStep[];
  /** What `on` is at first, for an app that leaves the rest to the component. */
  defaultOn?: SequencerStep[];
  /** Each has an amount, such as how loud it is. */
  amounts?: boolean;
  /** The step that plays now, from 1, as the app says. 0: none. */
  playhead?: number;
  /** The colour of its light. */
  tone?: Tone;
  /** Pixels between two steps beside each other. -1 is 5 on a screen of 466 pixels, and as much smaller as the screen is. */
  gap?: number;
  /** Pixels from one row to the next. -1: as `gap`. */
  rowGap?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person or another program switched one. */
  onChange?: ((row: string, step: number, on: boolean, by: By) => void) | null;
  /** Its amount was changed. */
  onAmount?: ((row: string, step: number, amount: number, by: By) => void) | null;
  /** How many are played can be set, and was. */
  onLength?: ((length: number, by: By) => void) | null;
}

/** An editor for notes over time: to add, move, lengthen, split and take away, one or several at once. */
export interface PianoRollOptions extends ValueOptions {
  /** Above it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "roll" without one. */
  id?: string;
  /** In any order. While it is given it is so: what a person changes stays only if the app draws that. */
  notes?: RollNote[];
  /** What `notes` is at first, for an app that leaves the rest to the component. */
  defaultNotes?: RollNote[];
  /** The lowest note that there can be. */
  from?: number;
  /** The highest. */
  to?: number;
  /** How long all of it is, in quarters. */
  length?: number;
  /** Quarters in a bar. */
  bar?: number;
  /** The division that a hand goes by, in quarters: 0.25 for sixteenths, 0.3333333 for triplets of eighths. One step of the dial. A note that is shorter, or begins between two, stays so. */
  snap?: number;
  /** Notes from 0, which is C, to 11 whose rows are lighter: those of a scale. Left out: those of the white keys. */
  highlight?: number[];
  /** Where it plays now, in quarters, as the app says. Null: it isn't shown. */
  playhead?: number | null;
  /** Where what is played again and again begins, in quarters, as the app says. Null: it isn't shown. */
  loopFrom?: number | null;
  /** Where it ends. */
  loopTo?: number | null;
  /** How many times closer it is in time, from 1, all of it, to 16. While it is given it is so: what a person changes stays only if the app draws that. */
  zoom?: number;
  /** What `zoom` is at first, for an app that leaves the rest to the component. */
  defaultZoom?: number;
  /** Where what shows begins, in quarters. While it is given it is so: what a person changes stays only if the app draws that. */
  view?: number;
  /** What `view` is at first, for an app that leaves the rest to the component. */
  defaultView?: number;
  /** The same as zoom for how high notes are. While it is given it is so: what a person changes stays only if the app draws that. */
  zoomNotes?: number;
  /** What `zoomNotes` is at first, for an app that leaves the rest to the component. */
  defaultZoomNotes?: number;
  /** The lowest note that shows. Below `from`: that one. While it is given it is so: what a person changes stays only if the app draws that. */
  viewNotes?: number;
  /** What `viewNotes` is at first, for an app that leaves the rest to the component. */
  defaultViewNotes?: number;
  /** The ids of the notes that are changed together. While it is given it is so: what a person changes stays only if the app draws that. */
  selected?: string[];
  /** What `selected` is at first, for an app that leaves the rest to the component. */
  defaultSelected?: string[];
  /** A lane below with a bar for each note: how hard it is played. A finger pulls it, and the dial comes to it after the length. */
  velocities?: boolean;
  /** An editor for many notes: buttons below to select several, to split, to remove, and to come closer in time and in pitch. To others there are actions that name notes in place of the ranges of each. */
  tools?: boolean;
  /** What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation. */
  middleC?: "c3" | "c4";
  /** Db in place of C#. */
  flats?: boolean;
  /** The colour of the notes. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Of the notes, without the lane and the buttons, in pixels. 0 is 230 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
  /** A person or another program changed them. Also in the middle of a drag. */
  onChange?: ((notes: RollNote[], by: By) => void) | null;
  /** The same once, when the hand lets go: all that was done meanwhile, to however many notes, is one edit. To undo it an app puts back what was before, by the ids. */
  onEdit?: ((edit: RollEdit, by: By) => void) | null;
  /** A person selected others. */
  onSelect?: ((ids: string[], by: By) => void) | null;
  /** A person or another program came closer, or went elsewhere. So does the dial, to show the note that it is on. */
  onView?: ((zoom: number, view: number, zoomNotes: number, viewNotes: number, by: By) => void) | null;
}

/** Clips by track and scene, to play live. */
export interface ClipGridOptions {
  /** Above it, across from the state of the clip that somebody is on. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "clips" without one. */
  id?: string;
  /** The columns. */
  tracks?: Choice[];
  /** The rows. */
  scenes?: Choice[];
  /** What there is. A place that isn't named is empty. */
  clips?: Clip[];
  /** An empty place can be pressed, too. */
  canRecord?: boolean;
  /** The colour of clips without one of their own. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person or another program asks that one plays, or stops. What shows changes when the app says so. */
  onClip?: ((track: string, scene: string, on: boolean, by: By) => void) | null;
  /** All of a scene is to play. Adds a button for each. */
  onScene?: ((scene: string, by: By) => void) | null;
  /** All of a track is to stop. Adds a button for each. */
  onStop?: ((track: string, by: By) => void) | null;
}

/** A root and a mode, and the notes that they have. */
export interface ScaleChooserOptions extends ValueOptions {
  /** Above it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "scale" without one. */
  id?: string;
  /** From 0, which is C, to 11. While it is given it is so: what a person changes stays only if the app draws that. */
  root?: number;
  /** What `root` is at first, for an app that leaves the rest to the component. */
  defaultRoot?: number;
  /** The id of the mode: cases/music.json, `modes`. While it is given it is so: what a person changes stays only if the app draws that. */
  mode?: string;
  /** What `mode` is at first, for an app that leaves the rest to the component. */
  defaultMode?: string;
  /** The ids of those to choose from. Left out: all 14. */
  modes?: string[];
  /** Db in place of C#. */
  flats?: boolean;
  /** How many of each wheel are in view. */
  rows?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person or another program chose another one. */
  onChange?: ((root: number, mode: string, by: By) => void) | null;
  /** Called once the focus leaves all of it and the scale is another than when it came. Also when somebody else gives both at once. Not when a wheel rests, as another may follow. on_change is called as before. */
  onDone?: ((root: number, mode: string, by: By) => void) | null;
}

/** Notes that come down on the keys below, a lane for each key, as those who learn a piece see it. */
export interface NoteLanesOptions {
  /** Above it. */
  label?: string;
  /** In any order. */
  notes?: LaneNote[];
  /** The lowest, as that of the keys below. */
  from?: number;
  /** The highest, as theirs. */
  to?: number;
  /** By how many octaves they are moved, as those are. */
  octave?: number;
  /** Now, as the app says. What is played now is at the lower edge. */
  time?: number;
  /** How much time is above that. */
  shows?: number;
  /** A line for each so many. 0: none. */
  bar?: number;
  /** What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation. */
  middleC?: "c3" | "c4";
  /** Db in place of C#. */
  flats?: boolean;
  /** The colour of the notes. */
  tone?: Tone;
  /** The colour of those for the left hand. */
  leftTone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** In pixels, without the label. 0 is 230 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
}

/** One surface with the shapes of keys, on which each finger is a note that bends, slides and is pressed by itself. */
export interface MpeKeysOptions {
  /** Above it, across from the octave. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "keys" without one. */
  id?: string;
  /** The lowest, by its number in MIDI. A black one gets the white one below it. */
  from?: number;
  /** The highest. A black one gets the white one above it. */
  to?: number;
  /** By how many octaves they are moved. While it is given it is so: what a person changes stays only if the app draws that. */
  octave?: number;
  /** What `octave` is at first, for an app that leaves the rest to the component. */
  defaultOctave?: number;
  /** How far down they can be moved. */
  leastOctave?: number;
  /** How far up. If it is the same as least_octave they can't be moved. */
  mostOctave?: number;
  /** Semitones that a note bends at most, up to 96. The receiver has to have the same: `set_bend_range` in cases/music.json. */
  bendRange?: number;
  /** Where a finger comes down is the middle of its slide, wherever on the key that is. Otherwise the slide is where it is on the key. */
  relativeSlide?: boolean;
  /** How many channels the notes have, from 1 to 15. */
  members?: number;
  /** They are those of the upper zone, below channel 16. Otherwise of the lower one, above channel 1. */
  upper?: boolean;
  /** For who doesn't measure it, and for the dial. */
  velocity?: number;
  /** Notes that sound, as the app says: played somewhere else, or by a sequencer. */
  held?: number[];
  /** Notes from 0, which is C, to 11 that have a dot in every octave: those of a scale. scale_chooser gives them. */
  highlight?: number[];
  /** Which keys have their name on them. */
  names?: "none" | "c" | "all";
  /** What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation. */
  middleC?: "c3" | "c4";
  /** Db in place of C#. */
  flats?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Of the surface, in pixels. 0 is 200 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
  /** A finger came down, and is a note. */
  onStart?: ((note: MpeNote, by: By) => void) | null;
  /** Its bend, its slide or its pressure is another one. */
  onMove?: ((note: MpeNote, by: By) => void) | null;
  /** It is over. Once for each that began, whatever happens meanwhile, also if the keys are deleted. */
  onEnd?: ((note: MpeNote, by: By) => void) | null;
  /** A person or another program moved them. */
  onOctave?: ((octave: number, by: By) => void) | null;
}

/** A field with a puck that moves two things at once, and below it what those are. */
export interface XyFieldOptions extends ValueOptions, PartsOptions {
  /** Above it, across from both values. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "xy" without one. */
  id?: string;
  /** What there is to choose from, each with its value. While it is given it is so: what a person changes stays only if the app draws that. */
  targets?: XyTarget[];
  /** What `targets` is at first, for an app that leaves the rest to the component. */
  defaultTargets?: XyTarget[];
  /** The id of the one that is to the right. Left out: the first. While it is given it is so: what a person changes stays only if the app draws that. */
  x?: string;
  /** What `x` is at first, for an app that leaves the rest to the component. */
  defaultX?: string;
  /** The id of the one that is up. Left out: the first that isn't x. While it is given it is so: what a person changes stays only if the app draws that. */
  y?: string;
  /** What `y` is at first, for an app that leaves the rest to the component. */
  defaultY?: string;
  /** Two choosers below it. Off: only the app says what the axes are for. */
  canChoose?: boolean;
  /** Both go back to their defaults, or else to 0 or the lowest value, when a hand lets go. */
  sprung?: boolean;
  /** How high the field is in pixels, and how wide at most with a natural width. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** The colour of the notes. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A person or another program moved it. Once for each axis that moved. */
  onChange?: ((target: string, value: number, by: By) => void) | null;
  /** The axes are for others now. No value changed. */
  onChoose?: ((x: string, y: string, by: By) => void) | null;
}

/** A surface for several fingers that knows how hard each presses, with pads, faders, drums or nothing drawn on it. */
export interface XyzSurfaceOptions {
  /** Above it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "surface" without one. */
  id?: string;
  /** What is on it. pads: rows and columns of them, which light. faders: beside each other. drums: eight places as large as they matter. free: nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  mode?: "pads" | "faders" | "drums" | "free";
  /** What `mode` is at first, for an app that leaves the rest to the component. */
  defaultMode?: "pads" | "faders" | "drums" | "free";
  /** Those that others may choose from. Left out: only the one that it is in. */
  modes?: ("pads" | "faders" | "drums" | "free")[];
  /** Row by row, from the top. With drums those that differ from the kit's, by their ids: crash, tom_high, tom_low, ride, hat, snare, hat_open and kick. Left out: as many as there are places. */
  pads?: SurfacePad[];
  /** Of the pads. */
  columns?: number;
  /** The same. */
  rows?: number;
  /** Left out: four. While it is given it is so: what a person changes stays only if the app draws that. */
  faders?: SurfaceFader[];
  /** What `faders` is at first, for an app that leaves the rest to the component. */
  defaultFaders?: SurfaceFader[];
  /** What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation. */
  middleC?: "c3" | "c4";
  /** Db in place of C#. */
  flats?: boolean;
  /** The colour of the notes. */
  tone?: Tone;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** In pixels, without the label. 0 is 300 on a screen of 466 pixels, and as much smaller as the screen is. */
  height?: number;
  /** A finger came down. */
  onStart?: ((touch: SurfaceTouch, by: By) => void) | null;
  /** It is somewhere else, or presses harder or less. */
  onMove?: ((touch: SurfaceTouch, by: By) => void) | null;
  /** It is over. Once for each that began, whatever happens meanwhile, also if the surface is deleted. */
  onEnd?: ((touch: SurfaceTouch, by: By) => void) | null;
  /** A fader is somewhere else, by a finger, the dial or another program. */
  onFader?: ((fader: string, value: number, by: By) => void) | null;
  /** Another program chose this mode. */
  onMode?: ((mode: "pads" | "faders" | "drums" | "free", by: By) => void) | null;
}

/** One channel of a mixer: a fader, a pan, switches and a meter. Several in a row are the mixer. */
export interface MixerStripOptions extends PartsOptions {
  /** Above it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "strip" without one. */
  id?: string;
  /** In dB. Null: nobody knows it, as with the `value` of a fader. While it is given it is so: what a person changes stays only if the app draws that. */
  level?: number | null;
  /** What `level` is at first, for an app that leaves the rest to the component. */
  defaultLevel?: number | null;
  /** From when on the fader in the hand, of which controlAt() says where it stands, has the level. pickup: once it reaches the value or goes past it, and until then the way there shows. jump: as soon as a hand has moved it 0.02 of its way, and the value goes to where it is. scaled: as soon as that too, and the value goes by a share of the way that is left. While nobody knows the value it is always jump. README.md, "How a control in the hand takes hold". */
  takesHold?: "pickup" | "jump" | "scaled";
  /** The level has to be reached first, also by the controls of others, as with `must_reach` of a fader. */
  mustReach?: boolean;
  /** The lowest level. */
  min?: number;
  /** The highest. */
  max?: number;
  /** What is written after the level, and told to others, as it is given: dBFS. Empty: nothing. Null: dB. The scale and its mark at 0 are those of dB; for another one there are level_steps and level_says, and with level_steps nothing is written after it. */
  levelUnit?: string | null;
  /** The level is no dB but a place on an even way from `min` to `max`, with so many whole steps. Then it has no unit, no mark at 0 and nothing to be put back to, and without `level_says` it is written in percent. The meter beside it goes the same way, in `tone`. 0: it is in dB. */
  levelSteps?: number;
  /** From `pan_min`, all to the left, to `pan_max`. While it is given it is so: what a person changes stays only if the app draws that. */
  pan?: number;
  /** What `pan` is at first, for an app that leaves the rest to the component. */
  defaultPan?: number;
  /** All to the left. */
  panMin?: number;
  /** All to the right. */
  panMax?: number;
  /** How far one step of the pan goes, and how exact it is written: 0.30L. */
  panStep?: number;
  /** Where the middle of the pan is, kept between its ends. It is written as C, the dial stops there, what is lit begins there, and it is put back to that. */
  panMiddle?: number;
  /** It is silent. While it is given it is so: what a person changes stays only if the app draws that. */
  mute?: boolean;
  /** What `mute` is at first, for an app that leaves the rest to the component. */
  defaultMute?: boolean;
  /** Only this one, and others with solo, is heard. While it is given it is so: what a person changes stays only if the app draws that. */
  solo?: boolean;
  /** What `solo` is at first, for an app that leaves the rest to the component. */
  defaultSolo?: boolean;
  /** It is what will be recorded. While it is given it is so: what a person changes stays only if the app draws that. */
  arm?: boolean;
  /** What `arm` is at first, for an app that leaves the rest to the component. */
  defaultArm?: boolean;
  /** How loud it is now, as stereo_meter has it. Without this and `right` there is no meter. */
  left?: number | null;
  /** The same of the other side. */
  right?: number | null;
  /** The highest of late. */
  peakLeft?: number | null;
  /** The same of the other side. */
  peakRight?: number | null;
  /** It was too loud. */
  clipLeft?: boolean;
  /** The same of the other side. */
  clipRight?: boolean;
  /** The colour of its fader. */
  tone?: Tone;
  /** Of the way of its fader, in pixels. 0 is 180 on a screen of 466 pixels, and as much smaller as the screen is. */
  length?: number;
  /** A person moved the fader. */
  onLevel?: ((level: number, by: By) => void) | null;
  /** Adds the pan. */
  onPan?: ((pan: number, by: By) => void) | null;
  /** Adds the switch M. */
  onMute?: ((on: boolean, by: By) => void) | null;
  /** Adds the switch S. */
  onSolo?: ((on: boolean, by: By) => void) | null;
  /** Adds the switch R. */
  onArm?: ((on: boolean, by: By) => void) | null;
  /** Asked what to write in place of the level. Null: dB. */
  levelSays?: Says;
  /** Asked what to write in place of the pan. Null: 20L, C and 20R. */
  panSays?: Says;
}

/** How loud both sides are, in dB, with their peaks and with marks for too loud. */
export interface StereoMeterOptions {
  /** Above it, or below it if it stands. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "meter" without one. */
  id?: string;
  /** How loud it is now. Null: not known. */
  left?: number | null;
  /** The same of the other side. Null: there is one bar, if `left` is there. */
  right?: number | null;
  /** The highest of late, held for as long as the app likes: it keeps nothing. */
  peakLeft?: number | null;
  /** The same of the other side. */
  peakRight?: number | null;
  /** It was too loud: a mark, until the app says otherwise. */
  clipLeft?: boolean;
  /** The same of the other side. */
  clipRight?: boolean;
  /** Where its scale begins. */
  min?: number;
  /** Where it ends. */
  max?: number;
  /** How exact a level is written. */
  step?: number;
  /** Written after it. */
  unit?: string;
  /** Left out: with more room near 0 dB than far below, straight between -60, -30, -10, 0 and 6 dB at 0, 0.2, 0.55, 0.8 and 1, cut to min and max. */
  scale?: RangeScale | null;
  /** Its colour, by where the level is. Left out: success up to -12, warning up to -3, and danger above. */
  bands?: Band[];
  /** It goes from the highest value down: how much a compressor takes away. Its colour is `tone` then, and it has no marks for too loud. */
  hangs?: boolean;
  /** Its colour if it hangs. */
  tone?: Tone;
  /** It stands. Otherwise it lies, from the left. */
  upright?: boolean;
  /** Numbers beside it. */
  ruler?: boolean;
  /** From -1, where both sides cancel each other, to 1, where they are the same. Null: it isn't shown. */
  correlation?: number | null;
  /** How high its bars are if it stands, in pixels. 0 is 240 on a screen of 466 pixels, and as much smaller as the screen is. */
  length?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Adds a button that puts out the marks for too loud. It asks, and the app does it. */
  onClear?: (() => void) | null;
}

/** A note by its name and its octave. C#3 and 61 are the same value. */
export interface NoteFieldOptions extends FieldOptions {
  /** Drawn above the box, across from the number of the note. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "note" without one. */
  id?: string;
  /** The number of the note, from 0 to 127. The empty text: there is none, if that is allowed or it is `required`. Null: nobody knows it. It shows as --, isn't valid, and a turn does nothing. While it is given it is so: what a person changes stays only if the app draws that. */
  value?: number | "" | null;
  /** What `value` is at first, for an app that leaves the rest to the component. */
  defaultValue?: number | "" | null;
  /** There may be none: the empty text is a value like any other then. At the end of the box is a place that says so at once, by a dial and by a finger, as long as there is something. With `required` it can begin with none, and won't do. */
  allowEmpty?: boolean;
  /** The lowest that will do. */
  min?: number;
  /** The highest. */
  max?: number;
  /** What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation. */
  middleC?: "c3" | "c4";
  /** Db in place of C#. */
  flats?: boolean;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** Called when a person changed it. */
  onChange?: ((note: number | "", valid: boolean, by: By) => void) | null;
  /** Called when a person is done with it, and only with a value that will do: with Enter, or once the focus goes elsewhere and something is another than when it came. Also when somebody else gives all of it at once. Never by time, and not when a part lets go, as another may follow. on_change is called as before, also before this one. */
  onDone?: ((note: number | "", by: By) => void) | null;
}

/** What came in by MIDI, line by line: a log_view that is handed messages and not words. */
export interface MidiMonitorOptions {
  /** Above it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "log" without one. */
  id?: string;
  /** What is there already, the oldest first. */
  events?: MidiEvent[];
  /** What note 60 is called. Makers differ: c3 with Ableton Live, Logic Pro and Cubase, c4 in scientific pitch notation. */
  middleC?: "c3" | "c4";
  /** How many lines are in view. */
  rows?: number;
  /** How many it keeps. The oldest go. */
  most?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
}

/** Previous, play or pause, and next, and what a sequencer has: stop, record, loop, metronome, tempo and position. */
export interface TransportOptions extends PartsOptions {
  /** The start of its ids for others. */
  id?: string;
  /** Whether something is playing. While it is given it is so: what a person changes stays only if the app draws that. */
  playing?: boolean;
  /** What `playing` is at first, for an app that leaves the rest to the component. */
  defaultPlaying?: boolean;
  /** Adds the button for the one before. */
  onPrevious?: (() => void) | null;
  /** Adds the button for the next one. */
  onNext?: (() => void) | null;
  /** Called when a person started or stopped it, with what it is now. */
  onPlay?: ((playing: boolean, by: By) => void) | null;
  /** Adds a button to stop, which isn't the same as a pause. */
  onStop?: (() => void) | null;
  /** Whether it records. While it is given it is so: what a person changes stays only if the app draws that. */
  record?: boolean;
  /** What `record` is at first, for an app that leaves the rest to the component. */
  defaultRecord?: boolean;
  /** Whether it repeats what is between the ends of the loop. While it is given it is so: what a person changes stays only if the app draws that. */
  loop?: boolean;
  /** What `loop` is at first, for an app that leaves the rest to the component. */
  defaultLoop?: boolean;
  /** Whether one can be heard. While it is given it is so: what a person changes stays only if the app draws that. */
  metronome?: boolean;
  /** What `metronome` is at first, for an app that leaves the rest to the component. */
  defaultMetronome?: boolean;
  /** Adds the switch for it. */
  onRecord?: ((on: boolean, by: By) => void) | null;
  /** Adds the switch for it. */
  onLoop?: ((on: boolean, by: By) => void) | null;
  /** Adds the switch for it. */
  onMetronome?: ((on: boolean, by: By) => void) | null;
  /** Quarters in a minute. Null: it says none. While it is given it is so: what a person changes stays only if the app draws that. */
  tempo?: number | null;
  /** What `tempo` is at first, for an app that leaves the rest to the component. */
  defaultTempo?: number | null;
  /** The slowest tempo that can be set. Without `tempo_says` it is 1 at least, whatever is said here, as from one quarter to the next nothing comes at 0. With them the number is the app's own, and may begin anywhere. */
  slowest?: number;
  /** The fastest one. */
  fastest?: number;
  /** How far a step goes, and how exact the tempo is written. */
  tempoStep?: number;
  /** The tempo can be set. Without it it only shows. */
  onTempo?: ((tempo: number, by: By) => void) | null;
  /** What is written after the tempo, and told to others, as it is given: BPM. Empty: nothing. Null: the kit's own word, bpm. The number is quarters in a minute in any case; for another one there is tempo_says, and with that nothing is written after it. */
  tempoUnit?: string | null;
  /** Asked what to write in place of the tempo, with its unit. The number is the app's own then: it has no unit, and how long it took to come to the position isn't worked out from it. Tapping still counts in bpm, so leave `clock` out if it is something else. Null: the tempo in bpm. */
  tempoSays?: Says;
  /** Gives milliseconds from wherever it likes. With it and on_tempo there is a button to tap the tempo, and each tap has the time that this says. A platform that knows when a finger came down takes that. */
  clock?: (() => number) | null;
  /** What the clock says now, in milliseconds. */
  at?: number | null;
  /** Where it is, in ticks, as the app says each time. It is shown as bars, beats and ticks, and with a tempo as the time that takes. Before 0 it counts in. Null: it isn't shown. */
  position?: number | null;
  /** Ticks in a quarter. */
  resolution?: number;
  /** Beats in a bar: 6 for 6/8. */
  beats?: number;
  /** Which part of a whole note a beat is: 8 for 6/8. */
  beatUnit?: number;
  /** Where the loop begins, in ticks. Only with loop_to. While it is given it is so: what a person changes stays only if the app draws that. */
  loopFrom?: number | null;
  /** What `loopFrom` is at first, for an app that leaves the rest to the component. */
  defaultLoopFrom?: number | null;
  /** Where it ends. While it is given it is so: what a person changes stays only if the app draws that. */
  loopTo?: number | null;
  /** What `loopTo` is at first, for an app that leaves the rest to the component. */
  defaultLoopTo?: number | null;
  /** No loop ends after this, in ticks. 0 is 256 bars. */
  length?: number;
  /** The ends of the loop can be set, from beat to beat, and at least one beat apart. Without it they only show. */
  onLoopEnds?: ((from: number, to: number, by: By) => void) | null;
}

/** A whole screen: the picture, what is playing, the buttons, and the position around the edge. */
export interface NowPlayingOptions {
  /** What is playing. */
  title?: string;
  /** Who plays it. */
  artist?: string;
  /** Its cover. It isn't copied, so it has to stay where it is. */
  picture?: string | null;
  /** How long it is. 0 is without a position, such as for radio. */
  seconds?: number;
  /** Where it is, in seconds. Beyond the end it is the end. While it is given it is so: what a person changes stays only if the app draws that. */
  at?: number;
  /** What `at` is at first, for an app that leaves the rest to the component. */
  defaultAt?: number;
  /** Called when a person went to another position. Without it the position is only shown. */
  onSeek?: ((at: number, by: By) => void) | null;
  /** Its buttons. */
  transport?: TransportOptions;
}

/** One playing card, drawn from shapes. */
export interface PlayingCardOptions {
  /** Which one: "QH", "10S", "JOKER" or "JOKER-RED". cases/cards.json has all. Nothing that there is, or empty while it lies face up: a place for one. Empty and face down: a card that nobody was told of, with its back up. */
  card?: string;
  /** Before its name, to others: "Trump". It isn't drawn. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "card" without one. */
  id?: string;
  /** It can be seen. Otherwise nobody hears which one it is, either. */
  faceUp?: boolean;
  /** How wide a card is, in pixels. It is 7 to 5 high. 0 is 110 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** It was pressed. Only then the dial comes to it, and others are offered it. */
  onPress?: (() => void) | null;
}

/** The cards that somebody holds, as a fan or in a row, to play from or to pick. */
export interface CardHandOptions {
  /** Above them, across from the one that the dial is on. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "hand" without one. */
  id?: string;
  /** From left to right. */
  cards?: HandCard[];
  /** Each turned a little. Off: a row, over each other as far as that takes. A tiny screen always has a row. */
  fan?: boolean;
  /** A press picks a card or puts it back, and nothing is played. */
  picks?: boolean;
  /** The ids of those that are picked. They stand out. While it is given it is so: what a person changes stays only if the app draws that. */
  picked?: string[];
  /** What `picked` is at first, for an app that leaves the rest to the component. */
  defaultPicked?: string[];
  /** So many can be picked at once. With 1 one goes for the other. 0: as many as there are. */
  most?: number;
  /** How wide a card is, in pixels. It is 7 to 5 high. 0 is 110 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** How wide it is: pixels, as wide as what is in it (natural), or as wide as what it is in (fill). */
  width?: Width;
  /** A finger that comes down beside the cards isn't for it, but for what is behind, as if nothing were there. For who puts it into a scene of its own, over something else that takes fingers. What a finger began on stays with it wherever it goes. The dial, keys and others don't notice. */
  letsThrough?: boolean;
  /** This one is to be played. What becomes of it the app says, by other cards. */
  onPlay?: ((id: string, by: By) => void) | null;
  /** All that are picked now, from left to right. */
  onPick?: ((ids: string[], by: By) => void) | null;
}

/** Cards on top of each other: the one on top, and how many there are. */
export interface CardPileOptions {
  /** Below it. */
  label?: string;
  /** Its id for others. Made from the label if left out, or "pile" without one. */
  id?: string;
  /** How many there are. 0: a place for some. */
  count?: number;
  /** The one on top, as the card of playing_card. Nobody hears of it while it is face down. */
  top?: string;
  /** The one on top can be seen. */
  faceUp?: boolean;
  /** The number is written below it. Others get it anyway. */
  showsCount?: boolean;
  /** How wide a card is, in pixels. It is 7 to 5 high. 0 is 110 on a screen of 466 pixels, and as much smaller as the screen is. */
  size?: number;
  /** It was pressed: to draw one, or to lay one there. An empty one can be pressed, too. */
  onPress?: (() => void) | null;
}

/** What an app can call on every component. */
export interface Handle {
  /** The LVGL object, for LVGL's layouts. Nothing once it is gone. */
  obj(): HTMLElement | null;
  /** The stage it is on. */
  stage(): StageCore;
  /** Its id among everything on the stage. A number is added if it was taken. */
  id(): string;
  /** Its label. */
  label(): string;
  /** Changes the label. */
  setLabel(label: string): void;
  /** Says what it is called to others, for what shows no text. Nothing is drawn again. */
  name(label: string): void;
  /** Whether it can be used. */
  enabled(): boolean;
  /** Disabled, it is still offered but can't be used, the dial passes it by, if it was held it lets go, a finger on it does nothing more, and what it had opened closes. `why` is for others. */
  setEnabled(enabled: boolean, why?: string): void;
  /** What was said about why it is disabled. The nearest reason counts: its own, or else that of what it is in and is disabled with. */
  whyDisabled(): string;
  /** As the option `disabled_parts`, for the components that have it. On all others it does nothing. What is held and can't be changed any more lets go. */
  setDisabledParts(parts: DisabledPart[]): void;
  /** As the options `marked_part` and `marked_part_held`, for the components that have them. On all others it does nothing. Doesn't call back, and others can't notice it. */
  setMarkedPart(part: string, held?: boolean): void;
  /** As the option `part_names`: all of them anew. On components without that option it does nothing. Doesn't call back. */
  setPartNames(names: PartName[]): void;
  /** Hidden, it takes no room and isn't offered, if it was held it lets go, a finger on it does nothing more, and what it had opened closes. */
  setHidden(hidden: boolean): void;
  /** As the option. */
  learning(): boolean;
  /** As the option. */
  setLearning(learning: boolean): void;
  /** It has this control now, such as "CC 74", in the words of the app, and doesn't wait any more. Others see it. Empty: it has none. */
  assign(to: string): void;
  /** What it was assigned to, or nothing. */
  assigned(): string;
  /** Changes how wide it is. */
  setWidth(width: Width): void;
  /** Takes it off the screen for good. */
  remove(): void;
}

/** What an app can call on everything with a value. */
export interface ValueHandle extends Handle {
  /** As the option. */
  setChanged(changed: boolean): void;
  /** As the option. */
  setNow(now: string): void;
}

/** What an app can call on every field. */
export interface FieldHandle extends Handle {
  /** Whether it will do as it is. */
  isValid(): boolean;
  /** Why a text isn't a value for it, or without one why the field won't do as it is: the id of a reason from cases/reasons.json, and words. Nothing if all is well. */
  whyNot(text?: string): Reason | null;
  /** Why the text that was just pasted wasn't taken. Nothing if it was, and once something else happened in the field. What is in the field is as good as before, so isValid() and whyNot() don't change. */
  refused(): Reason | null;
  /** What the app says is in it, as if it had begun with this. One that won't do is in it all the same, and it says why. What it can't show at all leaves what was there, as a component can't show what it can't: one that is made with that begins as without a value. setValue() refuses both. A number is a text here as well, and the empty text is none, where there can be none. It calls nobody back. */
  holdValue(text: string): void;
  /** Somebody knows what is in it. False after setUnknown(), and with a `value` that is null. */
  known(): boolean;
  /** Nobody knows any more what is in it: `value` is null. That isn't the same as none. Doesn't call back. Nothing for tag_field and gradient_field, which have no option that says that: known() is always true there. */
  setUnknown(): void;
  /** There is none, and that is known. */
  isEmpty(): boolean;
  /** There is none from now on, if `allow_empty` or `required` lets it have none. A field for letters or a code can always have none, and tags can. Nothing for a gradient, which always has two colours. Doesn't call back. */
  clear(): void;
  /** As the option. */
  setRequired(required: boolean): void;
  /** As the option. What is in it stays. Without the option of a component it does nothing there: a gradient always has two colours, and tags go by `required`. */
  setAllowEmpty(allow: boolean | null): void;
  /** As the option. */
  setChanged(changed: boolean): void;
  /** As the option. */
  setNow(now: string): void;
}

/** What an app can call on everything that shows what a sensor says. */
export interface SensorHandle extends Handle {
  /** As the option. */
  setAge(seconds: number | null): void;
  /** As the option. */
  age(): number | null;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on every range between two ends. */
export interface RangeHandle extends Handle {
  /** The step that it is on, from 0. -1 without a scale. */
  at(): number;
  /** Goes to this step, as far as there are any. Doesn't call on_change. Without a scale it does nothing. */
  setAt(at: number): void;
  /** Another value and, at once, where the control in the hand stands, such as after others were recalled. The value is this one, and the control begins there: it didn't go past the value on its way, so it has it only if it stands on it. In C++ setValue() with two. Where an app says options, both in one go mean this. Doesn't call on_change. */
  setValueAndControl(value: number, control: number | null): void;
  /** Back to resetTo, as if a person did it: it calls on_change if that is another value. */
  reset(): void;
  /** As the option. */
  setMarks(marks: Mark[]): void;
  /** As the option. Call it as well when the function would answer something else. */
  setSays(says: ValueText[], onlySays?: boolean | null): void;
}

/** What an app can call on page. */
export interface PageHandle extends Handle {
  /** The column to put components in. */
  content(): HTMLElement | null;
  /** Changes the title. */
  setTitle(title: string): void;
  /** Scrolls until a stop of a component in it is in the middle, as far as that goes. */
  scrollTo(one: About, stop: number, animated: boolean): void;
  /** Scrolls by so many pixels. False if it was at the end. */
  scrollBy(pixels: number): boolean;
  /** Goes back to the top at once. */
  scrollToTop(): void;
}

/** What an app can call on button. */
export interface ButtonHandle extends Handle {
  /** Replaces the callback. */
  onPress(told: (() => void) | null): void;
  /** Changes the icon, or takes it away. */
  setIcon(icon: Icon | null): void;
  /** Turns, and a press does nothing. The dial stays on it, and others can't use it. */
  setLoading(loading: boolean): void;
  /** Whether it shows that it is busy. */
  loading(): boolean;
}

/** What an app can call on icon_button. */
export interface IconButtonHandle extends Handle {
  /** Replaces the callback. */
  onPress(told: (() => void) | null): void;
  /** Changes the icon. */
  setIcon(icon: Icon | null): void;
  /** Turns, and a press does nothing. The dial stays on it, and others can't use it. */
  setLoading(loading: boolean): void;
  /** Whether it shows that it is busy. */
  loading(): boolean;
}

/** What an app can call on segmented. */
export interface SegmentedHandle extends ValueHandle {
  /** The index of the chosen one, or -1 for none. */
  chosen(): number;
  /** Chooses from code; -1, or one that isn't there, chooses none. Doesn't call back. */
  choose(index: number): void;
  /** Other choices, or the same in another order. What is chosen and where the dial is stay, by their ids. If what was chosen is gone, none is chosen. If what the dial was on is gone, the dial stays at that number and the context gets another key. Doesn't call back. */
  setChoices(choices: Choice[]): void;
  /** Replaces the callback. */
  onChange(told: ((index: number) => void) | null): void;
  /** What can be chosen, with the ids that were made. */
  choices(): Required<Choice>[];
  /** To `reset_to`, as if a person did it: it calls on_change if that is another one. */
  reset(): void;
}

/** What an app can call on toggle. */
export interface ToggleHandle extends ValueHandle {
  /** Whether it is on. False as well while nobody knows it. */
  on(): boolean;
  /** Somebody knows whether it is on. */
  known(): boolean;
  /** Nobody knows any more whether it is on: `on` is null. Doesn't call on_change. */
  setUnknown(): void;
  /** Switches it from code. Doesn't call on_change. */
  setOn(on: boolean): void;
  /** Switches it over as if someone pressed it, and calls on_change. Does nothing while nobody knows how it is. */
  flip(): void;
  /** Replaces the callback. */
  onChange(told: ((on: boolean) => void) | null): void;
  /** To `reset_to`, as if a person did it: it calls on_change if that is another one. */
  reset(): void;
  /** While nobody knows the value: that. Otherwise nothing, as the platform says the value itself. */
  reads(): string;
}

/** What an app can call on checkbox. */
export interface CheckboxHandle extends ValueHandle {
  /** Whether it is on. */
  on(): boolean;
  /** Switches it from code. Doesn't call on_change. */
  setOn(on: boolean): void;
  /** Switches it over as if someone pressed it, and calls on_change. */
  flip(): void;
  /** Replaces the callback. */
  onChange(told: ((on: boolean) => void) | null): void;
  /** To `reset_to`, as if a person did it: it calls on_change if that is another one. */
  reset(): void;
}

/** What an app can call on radio. */
export interface RadioHandle extends ValueHandle {
  /** The index of the chosen one, or -1 for none. */
  chosen(): number;
  /** Chooses from code; -1, or one that isn't there, chooses none. Doesn't call back. */
  choose(index: number): void;
  /** Other choices, or the same in another order. What is chosen and where the dial is stay, by their ids. If what was chosen is gone, none is chosen. If what the dial was on is gone, the dial stays at that number and the context gets another key. Doesn't call back. */
  setChoices(choices: Choice[]): void;
  /** Replaces the callback. */
  onChange(told: ((index: number) => void) | null): void;
  /** What can be chosen, with the ids that were made. */
  choices(): Required<Choice>[];
  /** To `reset_to`, as if a person did it: it calls on_change if that is another one. */
  reset(): void;
}

/** What an app can call on chip. */
export interface ChipHandle extends ValueHandle {
  /** Whether it is on. */
  on(): boolean;
  /** Switches it from code. Doesn't call on_change. */
  setOn(on: boolean): void;
  /** Switches it over as if someone pressed it, and calls on_change. */
  flip(): void;
  /** Replaces the callback. */
  onChange(told: ((on: boolean) => void) | null): void;
  /** To `reset_to`, as if a person did it: it calls on_change if that is another one. */
  reset(): void;
}

/** What an app can call on slider. */
export interface SliderHandle extends RangeHandle, ValueHandle {
  /** The value. The lowest one while nobody knows it. */
  value(): number;
  /** Somebody knows the value. */
  known(): boolean;
  /** Nobody knows the value any more: it is null. Doesn't call on_change. */
  setUnknown(): void;
  /** The value as it is drawn now, on its way to value(). */
  shown(): number;
  /** The lowest value. */
  min(): number;
  /** The highest value. */
  max(): number;
  /** Sets the value from code, kept between min and max. It is taken as it is, also between two steps: `at` is the nearest one then, and a turn goes on from there. What isn't a number changes nothing. Doesn't call on_change. */
  setValue(value: number): void;
  /** Changes the ends and the step. The value is kept inside them. Doesn't call on_change. */
  setRange(min: number, max: number, step: number): void;
  /** Goes so many steps on and calls on_change if that is another value. It doesn't stop on marks on its way, as the dial does. */
  nudge(steps: number): void;
  /** Replaces the callback. */
  onChange(told: ((value: number) => void) | null): void;
  /** As the option. It counts from now on, and what a control in the hand has it keeps. */
  setMustReach(must: boolean): void;
  /** While nobody knows the value: that. Otherwise nothing, as the platform says the value itself. */
  reads(): string;
}

/** What an app can call on fader. */
export interface FaderHandle extends RangeHandle, ValueHandle {
  /** The value. The lowest one while nobody knows it. */
  value(): number;
  /** Somebody knows the value. */
  known(): boolean;
  /** The value as it is drawn now, on its way to value(). */
  shown(): number;
  /** The lowest value. */
  min(): number;
  /** The highest value. */
  max(): number;
  /** Sets the value from code, kept between min and max. It is taken as it is, also between two steps: `at` is the nearest one then, and a turn goes on from there. What isn't a number changes nothing. Doesn't call on_change. */
  setValue(value: number): void;
  /** Nobody knows the value any more: `value` is null. A control in the hand that has it keeps it. Doesn't call on_change. */
  setUnknown(): void;
  /** Changes the ends and the step. The value is kept inside them. Doesn't call on_change. */
  setRange(min: number, max: number, step: number): void;
  /** Goes so many steps on and calls on_change if that is another value. It doesn't stop on marks on its way, as the dial does. */
  nudge(steps: number): void;
  /** Replaces the callback. */
  onChange(told: ((value: number) => void) | null): void;
  /** As `pickup`, each time the app hears that the control in the hand was moved. Null: there is none any more. */
  controlAt(at: number | null): void;
  /** As the option. */
  takesHold(): "pickup" | "jump" | "scaled";
  /** As the option. It counts from now on, and not for what a hand did before. What it has it keeps. */
  setTakesHold(how: "pickup" | "jump" | "scaled"): void;
  /** That nobody knows the value, or while the control in the hand has to reach it, where that is and which way it has to go. Otherwise nothing. */
  reads(): string;
  /** As the option. It counts from now on, and what a control in the hand has it keeps. */
  setMustReach(must: boolean): void;
}

/** What an app can call on range_slider. */
export interface RangeSliderHandle extends ValueHandle {
  /** The lower value. */
  low(): number;
  /** The upper value. */
  high(): number;
  /** Sets both from code, kept in order and between min and max. Doesn't call on_change. */
  set(low: number, high: number): void;
  /** Other words for the lower end. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. */
  setLowSays(says: Says): void;
  /** The same for the upper one. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. */
  setHighSays(says: Says): void;
  /** What stands across from its label: "80 Hz - 3.6 kHz", or "to 3.6 kHz" while there are no words for the lower end. */
  words(): string;
}

/** What an app can call on dial. */
export interface DialHandle extends RangeHandle, ValueHandle {
  /** The value. The lowest one while nobody knows it. */
  value(): number;
  /** Somebody knows the value. */
  known(): boolean;
  /** The value as it is drawn now, on its way to value(). */
  shown(): number;
  /** The lowest value. */
  min(): number;
  /** The highest value. */
  max(): number;
  /** Sets the value from code, kept between min and max. It is taken as it is, also between two steps: `at` is the nearest one then, and a turn goes on from there. What isn't a number changes nothing. Doesn't call on_change. */
  setValue(value: number): void;
  /** Nobody knows the value any more: `value` is null. A control in the hand that has it keeps it. Doesn't call on_change. */
  setUnknown(): void;
  /** Changes the ends and the step. The value is kept inside them. Doesn't call on_change. */
  setRange(min: number, max: number, step: number): void;
  /** Goes so many steps on and calls on_change if that is another value. It doesn't stop on marks on its way, as the dial does. */
  nudge(steps: number): void;
  /** Replaces the callback. */
  onChange(told: ((value: number) => void) | null): void;
  /** How far the knob of an endless one was turned, in degrees clockwise from the top. No value that the app sets changes it. */
  place(): number;
  /** As `pickup`, each time the app hears that the control in the hand was moved. Null: there is none any more. */
  controlAt(at: number | null): void;
  /** As the option. */
  takesHold(): "pickup" | "jump" | "scaled";
  /** As the option. It counts from now on, and not for what a hand did before. What it has it keeps. */
  setTakesHold(how: "pickup" | "jump" | "scaled"): void;
  /** That nobody knows the value, or while the control in the hand has to reach it, where that is and which way it has to go. Otherwise nothing. */
  reads(): string;
  /** As the option. It counts from now on, and what a control in the hand has it keeps. */
  setMustReach(must: boolean): void;
}

/** What an app can call on number. */
export interface NumberHandle extends RangeHandle, ValueHandle {
  /** The value. The lowest one while nobody knows it. */
  value(): number;
  /** Somebody knows the value. */
  known(): boolean;
  /** Nobody knows the value any more: it is null. Doesn't call on_change. */
  setUnknown(): void;
  /** The value as it is drawn now, on its way to value(). */
  shown(): number;
  /** The lowest value. */
  min(): number;
  /** The highest value. */
  max(): number;
  /** Sets the value from code, kept between min and max. It is taken as it is, also between two steps: `at` is the nearest one then, and a turn goes on from there. What isn't a number changes nothing. Doesn't call on_change. */
  setValue(value: number): void;
  /** Changes the ends and the step. The value is kept inside them. Doesn't call on_change. */
  setRange(min: number, max: number, step: number): void;
  /** Goes so many steps on and calls on_change if that is another value. It doesn't stop on marks on its way, as the dial does. */
  nudge(steps: number): void;
  /** Replaces the callback. */
  onChange(told: ((value: number) => void) | null): void;
  /** As the option. It counts from now on, and what a control in the hand has it keeps. */
  setMustReach(must: boolean): void;
  /** While nobody knows the value: that. Otherwise nothing, as the platform says the value itself. */
  reads(): string;
}

/** What an app can call on rating. */
export interface RatingHandle extends ValueHandle {
  /** The value. */
  value(): number;
  /** The value as it is drawn now, on its way to value(). */
  shown(): number;
  /** The lowest value. */
  min(): number;
  /** The highest value. */
  max(): number;
  /** Sets the value from code, kept between min and max but not moved to a step. Doesn't call on_change. */
  setValue(value: number): void;
  /** Changes the ends and the step. The value is kept inside them. Doesn't call on_change. */
  setRange(min: number, max: number, step: number): void;
  /** Changes the value by so many steps as if someone turned, and calls on_change if it is another one. */
  nudge(steps: number): void;
  /** Replaces the callback. */
  onChange(told: ((value: number) => void) | null): void;
}

/** What an app can call on cell. */
export interface CellHandle extends ValueHandle {
  /** Whether it is on. */
  on(): boolean;
  /** How much. */
  amount(): number;
  /** Whether a hand has it, or the app says that somebody keeps it. */
  isHeld(): boolean;
  /** Both. Doesn't call back. */
  set(on: boolean, amount: number): void;
  /** As the option. */
  setHeld(held: boolean): void;
  /** A person at a dial of its own for the amount went so many steps. Calls on_amount. The focus stays where it is. */
  nudge(steps: number): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
  /** What a hand holds it for was something else, such as a fader that was moved meanwhile: letting go neither switches nor presses it then. */
  useHold(): void;
  /** To amount_reset_to, as if a person did it. */
  resetAmount(): void;
  /** Other words for the amount. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. */
  setAmountSays(says: Says): void;
}

/** What an app can call on cell_grid. */
export interface CellGridHandle extends ValueHandle {
  /** Those that are on, are kept, or have an amount or a colour. */
  cells(): Required<GridCell>[];
  /** All of them: one that isn't named is off. Doesn't call back. */
  setCells(cells: GridCell[]): void;
  /** Others, or the same in another order. Each cell stays what it is and the dial stays on its own, by the ids. If that is gone it stays at the number, and its context gets another key. */
  setNames(rows: Choice[], columns: Choice[]): void;
  /** A person at a dial of its own for the amounts went so many steps for this cell. Calls on_amount. */
  nudge(row: string, column: string, steps: number): void;
  /** The number of the place that a hand has, from 0, or -1. */
  heldByHand(): number;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
  /** As that of a cell. */
  useHold(): void;
}

/** What an app can call on progress. */
export interface ProgressHandle extends Handle {
  /** Goes to another value, kept between 0 and 1. */
  set(value: number): void;
  /** The value. */
  value(): number;
}

/** What an app can call on progress_ring. */
export interface ProgressRingHandle extends Handle {
  /** Goes to another value, kept between 0 and 1. */
  set(value: number): void;
  /** The value. */
  value(): number;
  /** Changes the words in the middle. Empty shows the percentage. */
  setText(text: string): void;
}

/** What an app can call on gauge. */
export interface GaugeHandle extends Handle {
  /** Goes to another value. */
  set(value: number): void;
}

export type SpinnerHandle = Handle;

export type SkeletonHandle = Handle;

/** What an app can call on stat. */
export interface StatHandle extends Handle {
  /** Changes the value, and what it says about the change. */
  set(value: string, change?: string, changeTone?: Tone): void;
  /** Another arrow, or none. */
  setTrend(trend: "none" | "up" | "down"): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on sparkline. */
export interface SparklineHandle extends Handle {
  /** Changes all values. */
  set(values: (number | null)[]): void;
  /** Adds a value at the end, and drops the oldest one. */
  push(value: number | null): void;
  /** Marks another value, or the last with -1. */
  mark(index: number): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on reading. */
export interface ReadingHandle extends Handle {
  /** Another number, also in place of a text, or null. */
  set(value: number | null): void;
  /** Another text, also in place of a number. An empty one is not known. */
  setText(text: string): void;
  /** Another line. Others hear nothing of that. */
  setPast(past: (number | null)[]): void;
  /** The number, or null. */
  value(): number | null;
  /** Somebody knows it, as a number or a text. */
  known(): boolean;
  /** As it is written, with its unit. */
  text(): string;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on line_chart. */
export interface LineChartHandle extends Handle {
  /** What it shows. */
  points(): Required<Point>[];
  /** Other lines and points at once, as one goes with the other. Doesn't call on_change. */
  setSeries(series: ChartSeries[], points?: Point[]): void;
  /** Other points, or the same and more. It stays on its point by the id. If that is gone it stays at the number, and its context gets another key. Doesn't call on_change. */
  setPoints(points: Point[]): void;
  /** The number of the point that it is on, or -1 without any. */
  point(): number;
  /** Goes to a point from code. Doesn't call on_change. */
  show(point: number): void;
  /** What it shows in words. To others that is also its label. */
  reads(): string;
}

/** What an app can call on bar_chart. */
export interface BarChartHandle extends Handle {
  /** What it shows. */
  points(): Required<Point>[];
  /** Other points, or the same and more. It stays on its point by the id. If that is gone it stays at the number, and its context gets another key. Doesn't call on_change. */
  setPoints(points: Point[]): void;
  /** The number of the point that it is on, or -1 without any. */
  point(): number;
  /** Goes to a point from code. Doesn't call on_change. */
  show(point: number): void;
  /** What it shows in words. To others that is also its label. */
  reads(): string;
}

/** What an app can call on level_meter. */
export interface LevelMeterHandle extends Handle {
  /** Another value, and the peak. It goes there at once. */
  set(value: number, peak?: number | null): void;
  /** The value. */
  value(): number;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on range_bar. */
export interface RangeBarHandle extends Handle {
  /** Another value. */
  set(value: number): void;
  /** The value. */
  value(): number;
  /** Whether it is from `low` to `high`, both of them included. */
  isInside(): boolean;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on donut. */
export interface DonutHandle extends Handle {
  /** Other parts. */
  setShares(shares: Share[]): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on usage_bar. */
export interface UsageBarHandle extends Handle {
  /** Other parts. */
  setShares(shares: Share[]): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on badge. */
export interface BadgeHandle extends Handle {
  /** Changes the words. Empty makes it a dot. */
  setText(text: string): void;
}

/** What an app can call on avatar. */
export interface AvatarHandle extends Handle {
  /** Changes the picture, or takes it away. It isn't copied, so it has to stay where it is. */
  setPicture(picture: string | null): void;
  /** Shows or hides the dot. */
  setDot(dot: boolean): void;
}

/** What an app can call on card. */
export interface CardHandle extends Handle {
  /** The column to put components in. It is made when it is first asked for. */
  content(): HTMLElement | null;
  /** Changes the text. */
  setText(text: string): void;
}

/** What an app can call on row. */
export interface RowHandle extends ValueHandle {
  /** Changes what is at the end. */
  setValue(value: string): void;
  /** Changes what is below the label. */
  setDetail(detail: string): void;
  /** Whether it is on. */
  on(): boolean;
  /** Switches it from code. Doesn't call on_change. */
  setOn(on: boolean): void;
}

/** What an app can call on section. */
export interface SectionHandle extends Handle {
  /** Changes what is at the other end. */
  setValue(value: string): void;
}

export type DividerHandle = Handle;

/** What an app can call on text. */
export interface TextHandle extends Handle {
  /** Changes the words. */
  setText(text: string): void;
  /** Changes how many lines it may have. */
  setMaxLines(lines: number): void;
  /** How many lines it has now. */
  lines(): number;
}

/** What an app can call on marquee. */
export interface MarqueeHandle extends Handle {
  /** Other words, from their beginning. */
  setText(text: string): void;
  /** As the option. */
  setMoves(moves: boolean): void;
  /** They are too long for their place, and nothing says that they stand still: neither `moves`, nor the system, nor the skin. */
  isMoving(): boolean;
  /** How many pixels they have gone to the left: cases/motion.json, `gone_by`. */
  gone(): number;
  /** All of the words, whatever shows of them. */
  reads(): string;
}

/** What an app can call on alert. */
export interface AlertHandle extends Handle {
  /** Says something else. One that a person closed shows again then, and not if it says the same. */
  set(title: string, text: string): void;
}

/** What an app can call on empty. */
export interface EmptyHandle extends Handle {
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on timeline. */
export interface TimelineHandle extends Handle {
  /** Changes all of it. */
  set(moments: Moment[]): void;
}

/** What an app can call on steps. */
export interface StepsHandle extends Handle {
  /** Goes to another step. */
  set(now: number): void;
  /** The index of the step one is at. */
  now(): number;
}

/** What an app can call on breadcrumb. */
export interface BreadcrumbHandle extends Handle {
  /** The index of the chosen one, or -1 for none. */
  chosen(): number;
  /** Chooses from code; -1 chooses none. Doesn't call back. */
  choose(index: number): void;
  /** Another path. The dial stays on its part, by the id. If that is gone it stays at the number, and the context gets another key. Doesn't call back. */
  setChoices(choices: Choice[]): void;
  /** Replaces the callback. */
  onChange(told: ((index: number) => void) | null): void;
  /** What can be chosen, with the ids that were made. */
  choices(): Required<Choice>[];
}

/** What an app can call on table. */
export interface TableHandle extends Handle {
  /** Changes all rows. */
  setRows(rows: string[][]): void;
}

/** What an app can call on qr_code. */
export interface QrCodeHandle extends Handle {
  /** Another one. Returns whether it fits. If it doesn't it shows that it is too long, and no code. */
  setText(text: string): boolean;
  /** The dots, row by row. */
  code(): QrDots | null;
  /** Its label, and that it is one. Never what is in it, as that may be a password. */
  reads(): string;
}

/** What an app can call on log_view. */
export interface LogViewHandle extends Handle {
  /** One more line. If the last one was in view this one is, and otherwise it counts as new. */
  add(line: string): void;
  /** Takes all lines away. */
  clear(): void;
  /** Goes to the last line, and follows again. */
  toEnd(): void;
  /** Whether the last line is in view, so that new ones will be. */
  follows(): boolean;
  /** How many arrived below since somebody scrolled up. */
  unseen(): number;
  /** How many lines there are. */
  count(): number;
}

/** What an app can call on key_values. */
export interface KeyValuesHandle extends Handle {
  /** Other rows. */
  setRows(rows: KeyValue[]): void;
  /** Another value for one row, by its id. Returns whether there is one with that. */
  setValue(id: string, value: string): boolean;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on code_block. */
export interface CodeBlockHandle extends Handle {
  /** Another text, from its beginning. */
  setText(text: string): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on badge_row. */
export interface BadgeRowHandle extends Handle {
  /** Other badges. */
  setBadges(badges: BadgeItem[]): void;
  /** All of them, also those that aren't shown. */
  reads(): string;
}

/** What an app can call on step_progress. */
export interface StepProgressHandle extends Handle {
  /** Another step, and how far along it is. */
  set(step: number, value?: number): void;
  /** The one that is being done. */
  step(): number;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on status_dot. */
export interface StatusDotHandle extends Handle {
  /** Something else. */
  set(text: string, tone: Tone, hollow?: boolean): void;
  /** The word. */
  reads(): string;
}

/** What an app can call on tabs. */
export interface TabsHandle extends Handle {
  /** The index of the chosen one, or -1 for none. */
  chosen(): number;
  /** Chooses from code; -1, or one that isn't there, chooses none. Doesn't call back. */
  choose(index: number): void;
  /** Other choices, or the same in another order. What is chosen and where the dial is stay, by their ids. If what was chosen is gone, none is chosen. If what the dial was on is gone, the dial stays at that number and the context gets another key. Doesn't call back. */
  setChoices(choices: Choice[]): void;
  /** Replaces the callback. */
  onChange(told: ((index: number) => void) | null): void;
  /** What can be chosen, with the ids that were made. */
  choices(): Required<Choice>[];
}

/** What an app can call on dots. */
export interface DotsHandle extends Handle {
  /** Goes to another page. */
  set(now: number): void;
  /** Changes how many there are. */
  setCount(count: number): void;
}

/** What an app can call on carousel. */
export interface CarouselHandle extends Handle {
  /** Adds a page at the end, and gives the column to put components in. */
  addPage(label: string): HTMLElement | null;
  /** The index of the page that shows. */
  now(): number;
  /** Goes to a page from code. Doesn't call on_change. */
  show(page: number): void;
}

/** What an app can call on list. */
export interface ListHandle extends Handle {
  /** Says how many items there are now. Call it also when items changed: the focus stays with its row. */
  setCount(count: number): void;
  /** Asks something else for its items from now on. setCount() comes after it. */
  setItem(item: ((index: number) => ListItem) | null): void;
  /** The index of the item in the window. */
  now(): number;
  /** Brings an item into the window from code. Doesn't call on_pick. */
  show(index: number): void;
  /** How many it shows. */
  count(): number;
  /** Leaves out what doesn't fit, until it is called with nothing. `fits` is asked for each item that there is, as `item` gives it, and answers whether it stays. now() and show() count what is shown, and on_pick gets the item's own index. */
  showOnly(fits: ((item: ListItem) => boolean) | null): void;
}

/** What an app can call on wheel. */
export interface WheelHandle extends ValueHandle {
  /** The index of the chosen one. */
  chosen(): number;
  /** Chooses from code. One that isn't there is the nearest end, as something is always in the middle. Doesn't call on_change. */
  choose(index: number): void;
  /** Other values, or the same in another order. It stays on its value, by the id. If that is gone it stays at the number, or at the last one, as something is always in the middle, and the context gets another key. Doesn't call on_change. */
  setItems(items: string[], ids?: string[]): void;
  /** For item: how many there are now. Call it also when item gives others. It stays on its value, by the id. If that is gone it stays at the number, or at the last one, as something is always in the middle, and the context gets another key. Doesn't call on_change. */
  setCount(count: number): void;
  /** To `reset_to`, as if a person did it: it calls on_change if that is another one. */
  reset(): void;
}

/** What an app can call on select. */
export interface SelectHandle extends ValueHandle {
  /** Opens the list, as a press does. */
  open(): void;
  /** The index of the chosen one, or -1 for none. */
  chosen(): number;
  /** Chooses from code; -1, or one that isn't there, chooses none. Doesn't call on_change. */
  choose(index: number): void;
  /** Other choices, or the same in another order. What is chosen and where the dial is stay, by their ids. If what was chosen is gone, none is chosen. If what the dial was on is gone, the dial stays at that number and the context gets another key. Doesn't call back. If its list is open that stays on its row, and it closes if nothing is left. */
  setChoices(choices: Choice[]): void;
}

/** What an app can call on menu. */
export interface MenuHandle extends Handle {
  /** Opens the list, as a press does. */
  open(): void;
}

/** What an app can call on radial. */
export interface RadialHandle extends Handle {
  /** Other items, or the same in another order. The dial stays on its item, by the id. If that is gone it stays at the number, or at the last one, and the context gets another key. */
  setItems(items: ListItem[]): void;
}

/** What an app can call on accordion. */
export interface AccordionHandle extends Handle {
  /** Whether it is on. */
  on(): boolean;
  /** Switches it from code. Doesn't call on_change. */
  setOn(on: boolean): void;
  /** Switches it over as if someone pressed it, and calls on_change. */
  flip(): void;
  /** Replaces the callback. */
  onChange(told: ((on: boolean) => void) | null): void;
  /** The column to put components in, in place of the text. They are only offered while it is open. */
  content(): HTMLElement | null;
}

/** What an app can call on pager. */
export interface PagerHandle extends Handle {
  /** From 0. */
  page(): number;
  /** Another page, or more of them. Doesn't call on_change. */
  set(page: number, count: number): void;
}

/** What an app can call on bottom_bar. */
export interface BottomBarHandle extends Handle {
  /** The index of the chosen one, or -1 for none. */
  chosen(): number;
  /** Chooses from code; -1, or one that isn't there, chooses none. Doesn't call back. */
  choose(index: number): void;
  /** Other choices, or the same in another order. What is chosen and where the dial is stay, by their ids. If what was chosen is gone, none is chosen. If what the dial was on is gone, the dial stays at that number and the context gets another key. Doesn't call back. */
  setChoices(choices: Choice[]): void;
  /** Replaces the callback. */
  onChange(told: ((index: number) => void) | null): void;
  /** What can be chosen, with the ids that were made. */
  choices(): Required<Choice>[];
}

/** What an app can call on tree. */
export interface TreeHandle extends ValueHandle {
  /** The id of the one that is chosen, or nothing. */
  chosen(): string;
  /** Chooses one from code, and opens what it is in. Doesn't call on_change. */
  choose(id: string): void;
  /** Opens or closes one from code. Doesn't call on_open. */
  setOpen(id: string, open: boolean): void;
  /** Whether it is open. */
  isOpen(id: string): boolean;
  /** Others, or the same in another order. What is open, what is chosen and where the dial is stay, by the ids. */
  setNodes(nodes: TreeNode[]): void;
}

/** What an app can call on transfer_list. */
export interface TransferListHandle extends ValueHandle {
  /** The ids of those in the second list. */
  chosen(): string[];
  /** Others from code. What isn't an item is left out. Doesn't call on_change. */
  setChosen(ids: string[]): void;
  /** Other items. Those that are chosen and still there stay chosen. */
  setItems(items: TransferItem[]): void;
  /** That no more fit: a reason from cases/reasons.json. Nothing once something else happened here. */
  refused(): Reason | null;
}

/** What an app can call on tag_field. */
export interface TagFieldHandle extends FieldHandle {
  /** All of them. */
  tags(): string[];
  /** The same as a text, with commas between them. */
  text(): string;
  /** Sets them from code. Returns whether they will do, and changes nothing if they won't. Doesn't call on_change. */
  setTags(tags: string[]): boolean;
}

/** What an app can call on combo_box. */
export interface ComboBoxHandle extends ValueHandle {
  /** The number of the one that is chosen, or -1. */
  chosen(): number;
  /** Chooses from code; -1, or one that isn't there, chooses none. Doesn't call on_change. */
  choose(index: number): void;
  /** Others, or the same in another order. What is chosen stays, by its id. */
  setChoices(choices: Choice[]): void;
}

/** What an app can call on stepper. */
export interface StepperHandle extends ValueHandle {
  /** The value in the first unit. The lowest one while nobody knows it. */
  value(): number;
  /** Somebody knows the value. */
  known(): boolean;
  /** Nobody knows the value any more: it is null. Doesn't call on_change. */
  setUnknown(): void;
  /** The value in the unit that is shown. */
  shown(): number;
  /** The id of the unit that is shown. */
  unit(): string;
  /** Sets it from code, in the first unit. Doesn't call on_change. */
  setValue(value: number): void;
  /** Shows another unit. Returns whether there is one with this id. Doesn't call on_change. */
  setUnit(id: string): boolean;
  /** As the option. It counts from now on, and what a control in the hand has it keeps. */
  setMustReach(must: boolean): void;
  /** While nobody knows the value: that. Otherwise nothing, as the platform says the value itself. */
  reads(): string;
}

/** What an app can call on pin_pad. */
export interface PinPadHandle extends Handle {
  /** The app says that the code was wrong: it starts over, and one try is gone. */
  wrong(): void;
  /** The app says that it was right. All tries are there again. */
  right(): void;
  /** The same, for when it is locked. */
  unlock(): void;
  /** Whether it is. */
  isLocked(): boolean;
  /** How many tries there are, or -1 for any number. */
  triesLeft(): number;
}

/** What an app can call on pad. */
export interface PadHandle extends ValueHandle {
  /** To the right. */
  x(): number;
  /** Upwards. */
  y(): number;
  /** Another place. Doesn't call on_change. */
  set(x: number, y: number): void;
  /** A person at two dials went so many steps with each. Calls on_change. The focus stays where it is. */
  nudge(x: number, y: number): void;
}

/** What an app can call on reorder_list. */
export interface ReorderListHandle extends ValueHandle {
  /** The ids in their order. */
  order(): string[];
  /** Others, or the same in another order. The dial stays on its item, by the id. If that is gone it stays at the number, and its context gets another key. Doesn't call on_change. */
  setItems(items: Choice[]): void;
}

/** What an app can call on dialog. */
export interface DialogHandle extends Handle {
  /** Closes it and deletes it. */
  close(): void;
  /** Sets what is called once it was closed, however that happened. */
  onClosed(told: (() => void) | null): void;
}

/** What an app can call on sheet. */
export interface SheetHandle extends Handle {
  /** The column to put components in. */
  content(): HTMLElement | null;
  /** Closes it and deletes it. */
  close(): void;
  /** Sets what is called once it was closed, however that happened. */
  onClosed(told: (() => void) | null): void;
}

/** What an app can call on popover. */
export interface PopoverHandle extends Handle {
  /** The column to put components in. */
  content(): HTMLElement | null;
  /** Closes it and deletes it. */
  close(): void;
  /** Sets what is called once it was closed, however that happened. */
  onClosed(told: (() => void) | null): void;
}

/** What an app can call on chooser. */
export interface ChooserHandle extends Handle {
  /** Closes it and deletes it. */
  close(): void;
  /** Sets what is called once it was closed, however that happened. */
  onClosed(told: (() => void) | null): void;
}

/** What an app can call on toast. */
export interface ToastHandle extends Handle {
  /** It says something else from now on, with another action or none. It is the same one: it keeps its id and the focus, and its time begins again. */
  set(options: ToastOptions): void;
}

export type HintHandle = Handle;

/** What an app can call on drawer. */
export interface DrawerHandle extends Handle {
  /** Closes it and deletes it. */
  close(): void;
  /** Sets what is called once it was closed, however that happened. */
  onClosed(told: (() => void) | null): void;
}

/** What an app can call on keypad. */
export interface KeypadHandle extends Handle {
  /** What was entered so far. */
  entered(): string;
  /** Starts over. */
  clear(): void;
  /** Replaces the callback. */
  onDone(told: ((code: string) => void) | null): void;
  /** Shakes, and starts over. */
  wrong(): void;
}

/** What an app can call on time_picker. */
export interface TimePickerHandle extends ValueHandle {
  /** The hour, from 0 to 23. */
  hour(): number;
  /** The minute. */
  minute(): number;
  /** The second, or null if the time has none. */
  second(): number | null;
  /** Sets hour and minute from code. Doesn't call on_change. */
  set(hour: number, minute: number): void;
  /** As the option: null takes the wheel away. Doesn't call back. */
  setSecond(second: number | null): void;
}

/** What an app can call on color_picker. */
export interface ColorPickerHandle extends ValueHandle {
  /** The colour. */
  color(): string;
  /** The hue. */
  hue(): number;
  /** How light it is. */
  light(): number;
  /** Sets both from code. Doesn't call on_change. */
  set(hue: number, light: number): void;
  /** The colour of a hue and how light it is. Needs no picker. */
  colorOf(hue: number, light: number): string;
  /** The colour with its alpha channel, 0xRRGGBBAA. */
  rgba(): number;
  /** Its saturation, of HSL in every layout. */
  saturation(): number;
  /** Its alpha channel in percent. */
  alpha(): number;
  /** Sets it from code. It gives back exactly this colour until a person changes it. A ring without `saturation` takes only its hue and how light it is. Doesn't call back. */
  setRgba(rgba: number): void;
}

/** What an app can call on calendar. */
export interface CalendarHandle extends ValueHandle {
  /** The chosen day. While there is none the one that a hand begins with: value() tells the two apart. */
  date(): string;
  /** The chosen day as 2026-12-28. Empty while there is none, or nobody knows it. */
  value(): string;
  /** Chooses a day from code, or none where there may be none. Null: nobody knows it. Returns whether it is one from the first to the last, and changes nothing if it isn't. Doesn't call on_change. */
  set(date: string | "" | null): boolean;
  /** Somebody knows it. False after setUnknown(), and with a value that is null. */
  known(): boolean;
  /** There is none, and that is known. */
  isEmpty(): boolean;
  /** Nobody knows it any more. That isn't the same as none. Doesn't call back. */
  setUnknown(): void;
  /** There is none from now on, if `allow_empty` says that there may be none. Doesn't call back. */
  clear(): void;
  /** As the option. If there may be none no more and there was none, it is what it begins with. */
  setAllowEmpty(allow: boolean): void;
}

/** What an app can call on date_field. */
export interface DateFieldHandle extends FieldHandle {
  /** The date as 2026-12-28, or nothing if it is empty. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** Empties it, if it may be empty. */
  clear(): void;
}

/** What an app can call on date_range. */
export interface DateRangeHandle extends FieldHandle {
  /** Both dates, as 2026-12-24/2026-12-31, or nothing if it is empty. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** Empties it, if it may be empty. */
  clear(): void;
  /** How many days it has. Both ends count, so one date until the same is 1. 0 if it is empty or ends before it begins. */
  days(): number;
}

/** What an app can call on time_field. */
export interface TimeFieldHandle extends FieldHandle {
  /** The time as 06:45 or 06:45:30. Empty if there is none, or while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether that will do, and changes nothing if it won't. One without seconds won't do where there are some, and the other way: for that there is holdValue(). Doesn't call on_change. */
  setValue(text: string): boolean;
  /** Whether it has a part for seconds now. */
  hasSeconds(): boolean;
  /** Empties it, if it may be empty. */
  clear(): void;
}

/** What an app can call on duration_field. */
export interface DurationFieldHandle extends FieldHandle {
  /** It in seconds. The empty text while there is none, and null while nobody knows it. */
  value(): number | "" | null;
  /** Sets it from code. Returns whether that will do and can be shown, and changes nothing otherwise. Doesn't call on_change. */
  setValue(seconds: number | "" | null): boolean;
}

/** What an app can call on countdown. */
export interface CountdownHandle extends Handle {
  /** The milliseconds that are left. */
  remaining(): number;
  /** Another length. What has gone stays gone. */
  setLength(ms: number): void;
  /** It goes on from where it stands. */
  start(): void;
  /** It stands still. */
  stop(): void;
  /** Nothing has gone, whether it runs or not. */
  reset(): void;
  /** Whether it runs. */
  running(): boolean;
  /** The milliseconds that have gone, without the time it stood still. */
  elapsed(): number;
  /** Looks at the clock now. It does so by itself ten times in a second. */
  tick(): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on stopwatch. */
export interface StopwatchHandle extends Handle {
  /** It goes on from where it stands. */
  start(): void;
  /** It stands still. */
  stop(): void;
  /** Nothing has gone, whether it runs or not. */
  reset(): void;
  /** Whether it runs. */
  running(): boolean;
  /** The milliseconds that have gone, without the time it stood still. */
  elapsed(): number;
  /** Looks at the clock now. It does so by itself ten times in a second. */
  tick(): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on clock. */
export interface ClockHandle extends Handle {
  /** Another time. Returns whether it is one. If it isn't the clock doesn't know it. */
  set(time: string): boolean;
  /** Whether it knows it. */
  known(): boolean;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on weekdays. */
export interface WeekdaysHandle extends ValueHandle {
  /** Those that are on, from Monday. */
  days(): string[];
  /** Others. Doesn't call on_change. */
  setDays(days: string[]): void;
}

/** What an app can call on date_picker. */
export interface DatePickerHandle extends ValueHandle {
  /** 2026-12-28. Empty while there is none, or nobody knows it. */
  value(): string;
  /** Another date. The empty text is none, where there may be none. Doesn't call on_change. Returns whether it is one from the first to the last. If it isn't nothing changed. */
  setValue(text: string): boolean;
  /** Somebody knows it. False after setUnknown(), and with a value that is null. */
  known(): boolean;
  /** There is none, and that is known. */
  isEmpty(): boolean;
  /** Nobody knows it any more. That isn't the same as none. Doesn't call back. */
  setUnknown(): void;
  /** There is none from now on, if `allow_empty` says that there may be none. Doesn't call back. */
  clear(): void;
  /** As the option. If there may be none no more and there was none, it is what it begins with. */
  setAllowEmpty(allow: boolean): void;
}

/** What an app can call on level. */
export interface LevelHandle extends SensorHandle {
  /** Other values. */
  set(x: number | null, y: number | null): void;
  /** Whether it knows all that it shows. */
  known(): boolean;
  /** Whether it is as good as level. */
  isLevel(): boolean;
}

/** What an app can call on attitude. */
export interface AttitudeHandle extends SensorHandle {
  /** Other values. */
  set(pitch: number | null, roll: number | null): void;
  /** Whether both are known. */
  known(): boolean;
}

/** What an app can call on compass. */
export interface CompassHandle extends SensorHandle {
  /** Points elsewhere. It turns the shorter way. */
  set(heading: number | null): void;
  /** Another target, or none. */
  setTarget(degrees: number | null): void;
  /** Where it points, or null. */
  heading(): number | null;
}

/** What an app can call on axes. */
export interface AxesHandle extends SensorHandle {
  /** Other values. */
  set(x: number | null, y: number | null, z: number | null): void;
  /** How much it is in all, in the first unit, or null. */
  magnitude(): number | null;
}

/** What an app can call on thermometer. */
export interface ThermometerHandle extends SensorHandle {
  /** Another value. */
  set(value: number | null, feels?: number | null): void;
}

/** What an app can call on hygrometer. */
export interface HygrometerHandle extends SensorHandle {
  /** Other values. */
  set(value: number | null, temperature?: number | null): void;
  /** °C, or null. */
  dewPoint(): number | null;
}

/** What an app can call on barometer. */
export interface BarometerHandle extends SensorHandle {
  /** Another value. */
  set(value: number | null): void;
  /** Other samples. */
  setSamples(samples: Sample[]): void;
  /** How many hPa it changed in three hours, or null. */
  change(): number | null;
}

/** What an app can call on altimeter. */
export interface AltimeterHandle extends SensorHandle {
  /** Another pressure where it is. */
  set(pressure: number | null): void;
  /** As the option. Doesn't call on_reference. */
  setReference(reference: number): void;
  /** hPa at sea level. */
  reference(): number;
  /** Metres, or null. */
  altitude(): number | null;
}

/** What an app can call on air_quality. */
export interface AirQualityHandle extends SensorHandle {
  /** Another value. */
  set(value: number | null): void;
}

/** What an app can call on light_level. */
export interface LightLevelHandle extends SensorHandle {
  /** Another value. */
  set(value: number | null): void;
}

/** What an app can call on wind. */
export interface WindHandle extends SensorHandle {
  /** Other values. */
  set(speed: number | null, from: number | null, gust?: number | null): void;
}

/** What an app can call on battery. */
export interface BatteryHandle extends SensorHandle {
  /** Other values. */
  set(level: number | null, charging?: boolean, left?: number | null): void;
}

/** What an app can call on power_meter. */
export interface PowerMeterHandle extends SensorHandle {
  /** Other values. */
  set(voltage: number | null, current: number | null, power: number | null, energy?: number | null): void;
}

/** What an app can call on position. */
export interface PositionHandle extends SensorHandle {
  /** Somewhere else. */
  set(fix: "unknown" | "none" | "two" | "three", latitude: number, longitude: number): void;
  /** As the option. */
  setSatellites(satellites: number | null): void;
  /** As the options. */
  setMoving(speed: number | null, course: number | null, altitude?: number | null): void;
  /** Whether it knows where it is. */
  known(): boolean;
}

/** What an app can call on distance. */
export interface DistanceHandle extends SensorHandle {
  /** Another distance. */
  set(value: number | null): void;
  /** Whether the sensor sees something. */
  inRange(): boolean;
  /** Whether that is near. */
  isNear(): boolean;
}

/** What an app can call on presence. */
export interface PresenceHandle extends SensorHandle {
  /** Somebody came or went. */
  set(there: boolean | null, since?: string): void;
}

/** What an app can call on tank. */
export interface TankHandle extends SensorHandle {
  /** Another level. */
  set(level: number | null): void;
}

/** What an app can call on scale. */
export interface ScaleHandle extends SensorHandle {
  /** Another weight. */
  set(weight: number | null, stable?: boolean): void;
  /** As the option. */
  setTare(tare: number): void;
  /** Whether it is more than it can carry. */
  tooHeavy(): boolean;
}

/** What an app can call on pulse. */
export interface PulseHandle extends SensorHandle {
  /** Other values. */
  set(rate: number | null, oxygen?: number | null): void;
  /** As the option. What was measured before is gone. */
  setWorn(worn: boolean): void;
}

/** What an app can call on ipv4_field. */
export interface Ipv4FieldHandle extends FieldHandle {
  /** The address, or an empty text. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** Empties it from code, also if it is required. Doesn't call back. */
  clear(): void;
}

/** What an app can call on ipv6_field. */
export interface Ipv6FieldHandle extends FieldHandle {
  /** The address, shortened as RFC 5952 says. One that starts with ::ffff: ends with an IPv4 address. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(text: string): boolean;
}

/** What an app can call on prefix_field. */
export interface PrefixFieldHandle extends FieldHandle {
  /** The length. The empty text while there is none, and null while nobody knows it. */
  value(): number | "" | null;
  /** Sets it from code. Returns whether it is valid, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(prefix: number | "" | null): boolean;
  /** The same, from a text with or without a slash. */
  setText(text: string): boolean;
}

/** What an app can call on mask_field. */
export interface MaskFieldHandle extends FieldHandle {
  /** The mask. Empty as well while nobody knows it: known(). */
  value(): string;
  /** The length of the prefix that it stands for. */
  prefix(): number;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. Only a mask is valid, not a length. Doesn't call on_change. */
  setValue(text: string): boolean;
}

/** What an app can call on cidr_field. */
export interface CidrFieldHandle extends FieldHandle {
  /** The address as it was set, shortened if it is IPv6, a slash and the prefix. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. The other family is valid too. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** The prefix's length. */
  prefix(): number;
  /** The first address of the network. */
  network(): string;
  /** The first address for a device: the one after the network's, or the network's own for /31 and /32, /127 and /128. */
  firstHost(): string;
  /** The last address for a device: the one before the broadcast address in IPv4, the last of all in IPv6 and for /31 and /32. */
  lastHost(): string;
  /** The last address of an IPv4 network, which is for all in it. Empty for /31, /32 and IPv6. */
  broadcast(): string;
  /** How many devices fit, as a text: 254 for IPv4, and for IPv6 all its addresses as a power of two, such as 2^64. */
  hosts(): string;
}

/** What an app can call on port_field. */
export interface PortFieldHandle extends FieldHandle {
  /** The port. The empty text while there is none, and null while nobody knows it. */
  value(): number | "" | null;
  /** Sets it from code. Returns whether it is valid, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(port: number | "" | null): boolean;
  /** The same, from a text. */
  setText(text: string): boolean;
}

/** What an app can call on mac_field. */
export interface MacFieldHandle extends FieldHandle {
  /** The address, in lower case and with its separator. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. Any of the three ways of writing one is valid. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** Whether a program made it up, rather than a manufacturer. */
  isLocal(): boolean;
  /** Whether it is for several devices. */
  isMulticast(): boolean;
}

/** What an app can call on host_field. */
export interface HostFieldHandle extends FieldHandle {
  /** The text. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** What it is: none, name, v4 or v6. */
  kind(): "none" | "name" | "v4" | "v6";
  /** Opens the keyboard, with the caret before the letter of this number, from 0. -1 is at the end. */
  type(caret?: number): void;
  /** Whether its keyboard is open. */
  typing(): boolean;
  /** Empties it from code, also if it is required. Doesn't call back. */
  clear(): void;
}

/** What an app can call on signal. */
export interface SignalHandle extends Handle {
  /** Changes the strength. */
  setDbm(dbm: number): void;
  /** Changes the strength, kept between 0 and 1. */
  setShare(share: number): void;
  /** The strength from 0 to 1. */
  share(): number;
  /** How many bars are lit, from 0 to 4. 0 only without any signal. */
  bars(): number;
  /** As the option. */
  setKnown(known: boolean): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on network_row. */
export interface NetworkRowHandle extends Handle {
  /** Changes the strength. */
  setDbm(dbm: number): void;
  /** Changes the strength, kept between 0 and 1. */
  setShare(share: number): void;
  /** How many bars are lit, from 0 to 4. */
  bars(): number;
  /** Whether it is the one in use. */
  inUse(): boolean;
  /** Changes whether it is the one in use. */
  setInUse(inUse: boolean): void;
}

/** What an app can call on color_field. */
export interface ColorFieldHandle extends FieldHandle {
  /** The colour as #rrggbb, or #rrggbbaa with `alpha`. Always in small letters. Empty as well while nobody knows it: known(). */
  value(): string;
  /** The colour as the number 0xRRGGBBAA. Without `alpha` it ends with FF. */
  rgba(): number;
  /** Sets it from code. Returns whether the text is a colour, and changes nothing if it isn't, or if it has an alpha channel and none is wanted. Doesn't call on_change. */
  setValue(text: string): boolean;
}

/** What an app can call on alpha_slider. */
export interface AlphaSliderHandle extends ValueHandle {
  /** The value in percent. */
  value(): number;
  /** Sets it from code, kept between 0 and 100. Doesn't call on_change. */
  setValue(percent: number): void;
  /** Sets the colour that the track goes to. */
  setColor(rgb: string): void;
  /** Why a text isn't a value for it. Nothing if it is. */
  whyNot(text: string): Reason | null;
}

/** What an app can call on channels. */
export interface ChannelsHandle extends ValueHandle {
  /** The colour as #rrggbb, or #rrggbbaa with `alpha`. Always in small letters. */
  value(): string;
  /** The colour as the number 0xRRGGBBAA. Without `alpha` it ends with FF. */
  rgba(): number;
  /** The number of a track, from 0 on. */
  channel(index: number): number;
  /** Sets it from code. Returns whether the text is a colour, and changes nothing if it isn't, or if it has an alpha channel and none is wanted. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** Why a text isn't a value for it. Nothing if it is. */
  whyNot(text: string): Reason | null;
}

/** What an app can call on swatches. */
export interface SwatchesHandle extends ValueHandle {
  /** The chosen colour as #rrggbb, or #rrggbbaa if it isn't opaque. Empty if none is. */
  value(): string;
  /** Which one is chosen, from 0. -1 is none. */
  chosen(): number;
  /** Chooses one from code, or none for an empty text. Returns whether it is there, and changes nothing if it isn't. A page that says `value` anew has none then, as one that is made with it. Doesn't call on_change. */
  choose(text: string): boolean;
  /** A colour from somewhere else, such as a picker. It is chosen, and if it isn't there it comes first among the last ones, of which the oldest goes. Returns whether it is a colour. The dial stays on its colour. Doesn't call on_change. */
  use(text: string): boolean;
  /** Other colours in place of those it was made with. What is chosen and where the dial is stay, by the colour, and so do the last ones that were used. One that was chosen and is gone isn't chosen any more. If the dial was on it, it stays at the number and the context gets another key. Doesn't call on_change. */
  setColors(colors: Swatch[]): void;
  /** The last colours, the newest first. */
  remembered(): string[];
  /** Why a text isn't a value for it. Nothing if it is. */
  whyNot(text: string): Reason | null;
}

/** What an app can call on color_well. */
export interface ColorWellHandle extends ValueHandle {
  /** The colour as #rrggbb, or #rrggbbaa with `alpha`. Always in small letters. Empty while there is none, or nobody knows it. */
  value(): string;
  /** The colour as the number 0xRRGGBBAA. Without `alpha` it ends with FF. 0 while there is none. */
  rgba(): number;
  /** Sets it from code. Returns whether the text is a colour, and changes nothing if it isn't, or if it has an alpha channel and none is wanted. The empty text is none, where there may be none. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** Opens the picker. */
  open(): void;
  /** Why a text isn't a value for it. Nothing if it is. */
  whyNot(text: string): Reason | null;
  /** Somebody knows it. False after setUnknown(), and with a value that is null. */
  known(): boolean;
  /** There is none, and that is known. */
  isEmpty(): boolean;
  /** Nobody knows it any more. That isn't the same as none. Doesn't call back. */
  setUnknown(): void;
  /** There is none from now on, if `allow_empty` says that there may be none. Doesn't call back. */
  clear(): void;
  /** As the option. If there may be none no more and there was none, it is what it begins with. */
  setAllowEmpty(allow: boolean): void;
}

/** What an app can call on gradient_field. */
export interface GradientFieldHandle extends FieldHandle {
  /** All of it as a text. Colours have an alpha channel if `alpha` says so. */
  value(): string;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** The colours and their places. */
  colors(): Required<GradientStop>[];
}

/** What an app can call on keyboard. */
export interface KeyboardHandle extends Handle {
  /** Its layout. */
  layout(): "text" | "email" | "url" | "number" | "hex" | "digits";
  /** The page that is shown. */
  page(): "letters" | "numbers" | "signs";
  /** Shows a page. */
  show(page: "letters" | "numbers" | "signs"): void;
  /** Whether the next letter is a capital. */
  shifted(): boolean;
  /** Whether all letters are capitals. */
  caps(): boolean;
  /** Makes the next letter a capital, or none. */
  setShift(on: boolean): void;
}

/** What an app can call on text_field. */
export interface TextFieldHandle extends FieldHandle {
  /** The text. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether it is valid, and changes nothing if it isn't. Doesn't call back. */
  setValue(text: string): boolean;
  /** Opens the keyboard, with the caret before the letter of this number, from 0. -1 is at the end. */
  type(caret?: number): void;
  /** Whether its keyboard is open. */
  typing(): boolean;
  /** Empties it from code, also if it is required. Doesn't call back. */
  clear(): void;
}

/** What an app can call on secret_field. */
export interface SecretFieldHandle extends FieldHandle {
  /** The text. */
  value(): string;
  /** Sets it from code. Returns whether it is valid, and changes nothing if it isn't. Doesn't call back. */
  setValue(text: string): boolean;
  /** Whether the text is shown. */
  shows(): boolean;
  /** Shows or hides it. It ends when something else is said to be in it, when its keyboard closes, when the dial goes elsewhere, and when it is disabled or hidden. */
  show(shows: boolean): void;
  /** Opens the keyboard, with the caret before the letter of this number, from 0. -1 is at the end. */
  type(caret?: number): void;
  /** Whether its keyboard is open. */
  typing(): boolean;
  /** Empties it from code, also if it is required. Doesn't call back. */
  clear(): void;
}

/** What an app can call on unseen_field. */
export interface UnseenFieldHandle extends FieldHandle {
  /** What was typed here. Never the one that there is, which nobody has here. */
  value(): string;
  /** What was typed here, from code. Returns whether it will do, and changes nothing if it won't. Doesn't call back. */
  setValue(text: string): boolean;
  /** Whether there is one. Null: nobody knows. */
  entered(): boolean | null;
  /** As the option. What was typed here stays. Doesn't call back. */
  setEntered(entered: boolean | null): void;
  /** As the option. Doesn't call back. */
  setMark(mark: string): void;
  /** The app has what was typed: `value` is empty, there is one, and this is its mark. The same as the three options at once. Doesn't call back. */
  wasTaken(mark?: string): void;
  /** Opens the keyboard, with the caret before the letter of this number, from 0. -1 is at the end. */
  type(caret?: number): void;
  /** Whether its keyboard is open. */
  typing(): boolean;
  /** There is none, and nothing is typed here. Doesn't call back. */
  clear(): void;
}

/** What an app can call on search_field. */
export interface SearchFieldHandle extends FieldHandle {
  /** The text. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether it is valid, and changes nothing if it isn't. Doesn't call back. */
  setValue(text: string): boolean;
  /** Opens the keyboard, with the caret before the letter of this number, from 0. -1 is at the end. */
  type(caret?: number): void;
  /** Whether its keyboard is open. */
  typing(): boolean;
  /** Empties it from code, also if it is required. Doesn't call back. */
  clear(): void;
}

/** What an app can call on code_field. */
export interface CodeFieldHandle extends FieldHandle {
  /** The code, or empty until all boxes are full. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Whether all boxes are full. */
  isFull(): boolean;
  /** What is in the boxes: a hyphen for an empty one that others come after, and nothing for those at the end. 12 and 1-3 are half codes. */
  entered(): string;
  /** Sets a whole code from code, or empties it. Returns whether it is one, and changes nothing if it isn't. Doesn't call on_done. */
  setValue(text: string): boolean;
  /** Starts over, and says so until something is entered. Without words it says "Not right", the reason not_right. Doesn't call back: an app that keeps the value sets it to nothing. */
  wrong(why?: string): void;
  /** Empties it from code, also if it is required. Doesn't call back. */
  clear(): void;
}

/** What an app can call on hex_field. */
export interface HexFieldHandle extends FieldHandle {
  /** The text. Empty as well while nobody knows it: known(). */
  value(): string;
  /** Sets it from code. Returns whether the text is valid, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(text: string): boolean;
  /** The bytes as numbers. */
  bytes(): number[];
}

/** What an app can call on hold_to_confirm. */
export interface HoldToConfirmHandle extends Handle {
  /** How much of its time it has been held, from 0 to 1. */
  share(): number;
  /** Why what a person just did came to nothing: a reason from cases/reasons.json. Nothing if it didn't, and once something else happened here. */
  refused(): Reason | null;
  /** Whether the button that asks is there. */
  asks(): boolean;
}

/** What an app can call on slide_to_confirm. */
export interface SlideToConfirmHandle extends Handle {
  /** Where the handle is, from 0 to 1. */
  at(): number;
  /** Why what a person just did came to nothing: a reason from cases/reasons.json. Nothing if it didn't, and once something else happened here. */
  refused(): Reason | null;
  /** Whether the button that asks is there. */
  asks(): boolean;
}

/** What an app can call on read_first. */
export interface ReadFirstHandle extends Handle {
  /** Another text. If it differs it has to be read again, and what others were shown before doesn't count: its context gets another key. */
  setText(title: string, text: string): void;
  /** Whether all of it was in view here. */
  isRead(): boolean;
  /** Why what a person just did came to nothing: a reason from cases/reasons.json. Nothing if it didn't, and once something else happened here. */
  refused(): Reason | null;
}

/** What an app can call on envelope. */
export interface EnvelopeHandle extends ValueHandle {
  /** What it has now. */
  stages(): Required<EnvelopeStage>[];
  /** Others, or the same with other values. The dial stays on its stage, by the id. Doesn't call on_change. */
  setStages(stages: EnvelopeStage[]): void;
  /** The time and the level of one. `time` is the place of a stage that says that. Null: that stays. Returns whether there is a stage with this id. Doesn't call on_change. */
  set(stage: string, time: number | null, level: number | null): boolean;
  /** Everything that has a default goes back to it, as if a person did it. A curve goes back to 0. */
  reset(): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
  /** Other words for the time of a stage, or for its place. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. */
  setTimeSays(stage: string, says: Says): void;
  /** The same for its level. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. */
  setLevelSays(stage: string, says: Says): void;
}

/** What an app can call on waveform. */
export interface WaveformHandle extends ValueHandle {
  /** As the option. */
  setSamples(samples: number[]): void;
  /** As the option. */
  setShape(shape: "none" | "sine" | "triangle" | "saw" | "saw_down" | "square"): void;
  /** As the option. */
  setPlayhead(at: number | null): void;
  /** As the options. */
  setView(zoom: number, view: number): void;
  /** Puts a mark somewhere, as far as the ones beside it. Returns whether it has this one. Doesn't call on_change. */
  setMark(mark: string, value: number): boolean;
  /** Where that mark is, or null. */
  mark(mark: string): number | null;
  /** As the option. */
  zoom(): number;
  /** Where what shows begins now. */
  view(): number;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on scope. */
export interface ScopeHandle extends Handle {
  /** What there is to see now, in place of what was there. */
  set(samples: number[]): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on spectrum. */
export interface SpectrumHandle extends Handle {
  /** Other levels, and their peaks. */
  set(levels: number[], peaks?: number[]): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on keys. */
export interface KeysHandle extends Handle {
  /** As the option. */
  setHeld(notes: number[]): void;
  /** As the option. */
  setHighlight(notes: number[]): void;
  /** As the option. */
  octave(): number;
  /** As the option. A note that sounds goes on, and ends as the one that it was. Doesn't call on_octave. */
  setOctave(octave: number): void;
  /** The note that a hand plays here, or -1. */
  sounding(): number;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on step_sequencer. */
export interface StepSequencerHandle extends ValueHandle {
  /** Those that are on, or keep an amount. */
  on(): Required<SequencerStep>[];
  /** All of them: one that isn't named is off. Doesn't call back. */
  setOn(steps: SequencerStep[]): void;
  /** As the option. */
  setPlayhead(step: number): void;
  /** How many are played. */
  length(): number;
  /** As the option. Doesn't call on_length. */
  setLength(length: number): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on piano_roll. */
export interface PianoRollHandle extends ValueHandle {
  /** What it has, from the first on. */
  notes(): Required<RollNote>[];
  /** Others. The dial stays on its note, by the id. Doesn't call on_change. In the middle of a drag it is how the edit begins, unless it only says again what on_change told. */
  setNotes(notes: RollNote[]): void;
  /** As the option. */
  setPlayhead(at: number | null): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
  /** As the options loop_from and loop_to. */
  setLoop(from: number | null, to: number | null): void;
  /** As the option. Notes that are there stay where they are, and as long as they are, also those that are shorter. */
  setSnap(snap: number): void;
  /** The ids of those that are selected. */
  selected(): string[];
  /** As the option selected. Doesn't call on_select. */
  select(ids: string[]): void;
  /** As the options. Doesn't call on_view. */
  setView(zoom: number, view: number, zoomNotes: number, viewNotes: number): void;
  /** Cuts these notes there, in quarters, or each in its middle. What is too short stays whole. The first part keeps the id. As a person does it, so it calls back. False if one of them isn't there. */
  split(ids: string[], at?: number | null): boolean;
  /** Takes them away, as a person does it. False, and nothing done, if one of them isn't there. */
  removeNotes(ids: string[]): boolean;
}

/** What an app can call on clip_grid. */
export interface ClipGridHandle extends Handle {
  /** What it has. */
  clips(): Required<Clip>[];
  /** Others. */
  setClips(clips: Clip[]): void;
  /** What one does now. Returns whether there is such a place. */
  setState(track: string, scene: string, state: "empty" | "stopped" | "queued" | "playing" | "recording"): boolean;
  /** Others, or the same in another order. Each clip stays what it is, by its ids. */
  setNames(tracks: Choice[], scenes: Choice[]): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on scale_chooser. */
export interface ScaleChooserHandle extends ValueHandle {
  /** As the option. */
  root(): number;
  /** As the option. */
  mode(): string;
  /** Another one. Returns whether it is one to choose. Doesn't call on_change. */
  set(root: number, mode: string): boolean;
  /** The notes that it has, from 0 to 11: what `highlight` of keys and piano_roll takes. */
  notes(): number[];
  /** C# harmonic_minor. The same in every language. */
  value(): string;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on note_lanes. */
export interface NoteLanesHandle extends Handle {
  /** What it has, in the order in which they were given. */
  notes(): Required<LaneNote>[];
  /** Others. */
  setNotes(notes: LaneNote[]): void;
  /** As the option. */
  setTime(time: number): void;
  /** Of one note. False if there is none with this id. */
  setState(id: string, state: "waiting" | "due" | "hit" | "missed"): boolean;
  /** As the option. Call it when that of the keys changes. */
  setOctave(octave: number): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on mpe_keys. */
export interface MpeKeysHandle extends Handle {
  /** A finger came down there. */
  fingerDown(finger: Finger): void;
  /** It is somewhere else, or presses harder or less. All of it is said anew each time. */
  fingerMove(finger: Finger): void;
  /** It is gone, or was taken away. */
  fingerUp(finger: number, speed?: number | null): void;
  /** What fingers play, the one that came first at the front. */
  sounding(): Required<MpeNote>[];
  /** As the option. */
  setHeld(notes: number[]): void;
  /** As the option. */
  setHighlight(notes: number[]): void;
  /** As the option. */
  octave(): number;
  /** As the option. What sounds goes on as it is. Doesn't call on_octave. */
  setOctave(octave: number): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on xy_field. */
export interface XyFieldHandle extends ValueHandle {
  /** What x is for: its id. */
  x(): string;
  /** What y is for. */
  y(): string;
  /** Says what both are for. False, and nothing changed, if there is none of them or they are the same. Doesn't call on_choose. */
  choose(x: string, y: string): boolean;
  /** The value of one, whether an axis is for it or not. */
  value(target: string): number;
  /** The same way: another value. False if there is no such target. Doesn't call on_change. */
  set(target: string, value: number): boolean;
  /** Others. An axis whose target is gone is for the first one that is free. */
  setTargets(targets: XyTarget[]): void;
  /** A person at two dials went so many steps with each. Calls on_change. The focus stays where it is. */
  nudge(x: number, y: number): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
  /** Other words for one of them. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. Returns whether there is a target with this id. */
  setSays(target: string, says: Says): boolean;
}

/** What an app can call on xyz_surface. */
export interface XyzSurfaceHandle extends Handle {
  /** A finger came down there. */
  fingerDown(finger: Finger): void;
  /** It is somewhere else, or presses harder or less. All of it is said anew each time. */
  fingerMove(finger: Finger): void;
  /** It is gone, or was taken away. */
  fingerUp(finger: number, speed?: number | null): void;
  /** What is on it now, the one that came first at the front. */
  touches(): Required<SurfaceTouch>[];
  /** What it is. */
  mode(): "pads" | "faders" | "drums" | "free";
  /** Another one. Every touch ends. Doesn't call on_mode. */
  setMode(mode: "pads" | "faders" | "drums" | "free"): void;
  /** Those that there are in this mode. */
  pads(): Required<SurfacePad>[];
  /** Others. A touch stays that of its pad, by the id. */
  setPads(pads: SurfacePad[]): void;
  /** One of them. False if there is none. */
  light(pad: string, lit: boolean): boolean;
  /** One of them. False if there is none. Doesn't call on_fader. */
  setFader(fader: string, value: number): boolean;
  /** Where it is. */
  fader(fader: string): number;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on mixer_strip. */
export interface MixerStripHandle extends Handle {
  /** As the option. The lowest one while nobody knows it. */
  level(): number;
  /** Somebody knows the level. */
  known(): boolean;
  /** As the option. */
  pan(): number;
  /** As the option. */
  mute(): boolean;
  /** As the option. */
  solo(): boolean;
  /** As the option. */
  arm(): boolean;
  /** As the option. Doesn't call back. */
  setLevel(level: number): void;
  /** Nobody knows the level any more. Doesn't call back. */
  setUnknown(): void;
  /** As the option. Doesn't call back. */
  setPan(pan: number): void;
  /** As the option. Doesn't call back. */
  setMute(on: boolean): void;
  /** As the option. Doesn't call back. */
  setSolo(on: boolean): void;
  /** As the option. Doesn't call back. */
  setArm(on: boolean): void;
  /** How loud it is now, and the highest of late. */
  setMeter(left: number | null, right: number | null, peakLeft?: number | null, peakRight?: number | null): void;
  /** As the options. */
  setClip(left: boolean, right: boolean): void;
  /** Where the fader in the hand stands: as `pickup` of a fader. */
  controlAt(level: number | null): void;
  /** As the option. */
  takesHold(): "pickup" | "jump" | "scaled";
  /** As the option. It counts from now on, and not for what a hand did before. What it has it keeps. */
  setTakesHold(how: "pickup" | "jump" | "scaled"): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
  /** As the option. It counts from now on, and what a control in the hand has it keeps. */
  setMustReach(must: boolean): void;
  /** Other words for the level. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. */
  setLevelSays(says: Says): void;
  /** The same for the pan. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. */
  setPanSays(says: Says): void;
}

/** What an app can call on stereo_meter. */
export interface StereoMeterHandle extends Handle {
  /** How loud it is now, and the highest of late. */
  set(left: number | null, right: number | null, peakLeft?: number | null, peakRight?: number | null): void;
  /** As the options. */
  setClip(left: boolean, right: boolean): void;
  /** As the option. */
  setCorrelation(correlation: number | null): void;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on note_field. */
export interface NoteFieldHandle extends FieldHandle {
  /** The number of the note. The empty text while there is none, and null while nobody knows it. */
  value(): number | "" | null;
  /** C#3, or Db3 with flats. The same in every language. */
  text(): string;
  /** Sets it from code. Returns whether it is one from min to max, and changes nothing if it isn't. Doesn't call on_change. */
  setValue(note: number | "" | null): boolean;
}

/** What an app can call on midi_monitor. */
export interface MidiMonitorHandle extends Handle {
  /** One more, as a line in words. */
  add(event: MidiEvent): void;
  /** Takes all lines away. */
  clear(): void;
  /** Goes to the last line, and follows again. */
  toEnd(): void;
  /** Whether the last line is in view, so that new ones will be. */
  follows(): boolean;
  /** How many arrived below since somebody scrolled up. */
  unseen(): number;
  /** How many lines there are. */
  count(): number;
}

/** What an app can call on transport. */
export interface TransportHandle extends Handle {
  /** Says from code whether something is playing. Doesn't call on_play. */
  setPlaying(playing: boolean): void;
  /** Whether something is playing. */
  playing(): boolean;
  /** As the option. */
  setRecord(on: boolean): void;
  /** As the option. */
  setLoop(on: boolean): void;
  /** As the option. */
  setMetronome(on: boolean): void;
  /** As the option. Doesn't call on_tempo. */
  setTempo(tempo: number): void;
  /** The tempo. */
  tempo(): number | null;
  /** As the option. */
  setPosition(ticks: number | null): void;
  /** As the options. */
  setLoopEnds(from: number, to: number): void;
  /** Somebody tapped the tempo at this moment, in milliseconds. From the second tap on it is what comes of them, and on_tempo is called: cases/music.json, `taps`. */
  tap(ms: number): void;
  /** Where it is, how fast, and the loop. Nothing if it has only buttons. */
  reads(): string;
  /** Other words for the tempo. Words are for the value that they name, so it doesn't matter whether they are said before it or after it. */
  setTempoSays(says: Says): void;
}

/** What an app can call on now_playing. */
export interface NowPlayingHandle extends Handle {
  /** Says what is playing now, from its start. */
  setTrack(title: string, artist: string, seconds: number, picture?: string | null): void;
  /** Says where it is now, in seconds. Doesn't call on_seek. */
  setAt(at: number): void;
  /** Says whether something is playing. Doesn't call on_play. */
  setPlaying(playing: boolean): void;
}

/** What an app can call on playing_card. */
export interface PlayingCardHandle extends Handle {
  /** Another one, or turned over. */
  setCard(card: string, faceUp: boolean): void;
  /** Which one it is. */
  card(): string;
  /** Whether it can be seen. */
  faceUp(): boolean;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on card_hand. */
export interface CardHandHandle extends Handle {
  /** What it has, from left to right. */
  cards(): Required<HandCard>[];
  /** Others. The dial stays on its card, by the id, and those that are gone aren't picked any more. */
  setCards(cards: HandCard[]): void;
  /** The ids of those that are picked. */
  picked(): string[];
  /** As the option picked. Doesn't call on_pick. */
  pick(ids: string[]): void;
  /** Why what a person just did came to nothing: `too_many`. */
  refused(): Reason | null;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

/** What an app can call on card_pile. */
export interface CardPileHandle extends Handle {
  /** All of it. */
  set(count: number, top: string, faceUp: boolean): void;
  /** How many there are. */
  count(): number;
  /** What a screen reader says of it: its words are in cases/words.json. */
  reads(): string;
}

