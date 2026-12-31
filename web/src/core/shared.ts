import type { Choice, Mark, RangeOptions } from "../generated/options.ts";
import { valueOf } from "../scales.ts";
import { Control, idOr, type Said } from "./control.ts";
import { type FillFrom, Pickup, type PlacedMark, ownWords, type Says, saidOf, type TakesHold, Way, type WayOptions } from "./ranges.ts";
import { type Affordance, idsOf, type Operation, type RangeAffordance, type RangeMark, type Result } from "./semantics.ts";
import type { By, StageCore } from "./stage.ts";
import { around, clamp, tidy } from "./text.ts";
import type { CommonProps, Complete } from "./types.ts";

interface TogglingOptions {
  label?: string;
  id?: string;
  resetTo?: boolean | null;
  passing?: boolean;
  onChange?: ((on: boolean, by: By) => void) | null;
}

/** Something that is on or off. */
export abstract class Toggling<O extends TogglingOptions> extends Control<O> {
  /** Null: nobody knows it. */
  #on: boolean | null;

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps, on: boolean | null) {
    super(stage, options, common);
    this.#on = on;
  }
  override wants(): string {
    return idOr(this.options.id ?? "", this.ownName());
  }
  protected override ownName(): string {
    return this.options.label ?? "";
  }
  override stops(): number {
    return 1;
  }
  /** False as well while nobody knows it. */
  on(): boolean {
    return this.#on ?? false;
  }
  known(): boolean {
    return this.#on !== null;
  }
  setOn(on: boolean): void {
    if (on !== this.#on) {
      this.#on = on;
      this.changed();
    }
  }
  /** Nobody knows it any more, until somebody says it. For those that have a picture for that. */
  protected forget(): void {
    if (this.#on !== null) {
      this.#on = null;
      this.changed();
    }
  }
  /** A person, or somebody who asked for it, says which, and it is told unless it is so already. */
  #land(on: boolean): void {
    if (on !== this.#on) {
      this.setOn(on);
      this.tell(this.options.onChange, on);
    }
  }
  /** As a press does it. While nobody knows how it is that does nothing, as nothing says what the other way is. */
  flip(): void {
    if (this.#on !== null) {
      this.#land(!this.#on);
    }
  }
  onChange(told: ((on: boolean, by: By) => void) | null): void {
    (this.options as TogglingOptions).onChange = told;
  }
  /** As a person does it: it is told, unless it is so already. */
  reset(): void {
    const { resetTo = null } = this.options as TogglingOptions;
    if (resetTo !== null) {
      this.#land(resetTo);
    }
  }
  override activate(_stop: number): void {
    this.flip();
  }
  override describe(): Affordance[] {
    const { resetTo = null, passing = false } = this.options as TogglingOptions;
    return [this.toggle(this.#on, { ...(resetTo === null ? {} : { default: resetTo }), ...(passing ? { passing: true } : {}) })];
  }
  override perform(_id: string, operation: Operation): Result {
    return switched(operation, this.#on, (on) => this.#land(on));
  }
}

/**
 * Something that is on or off, as others switch it. They say what it should be, so one that is so already stays as it is. 1 and
 * 0 are on and off too, but no other number is. `on` is null while nobody knows it: who says which way sets it all the same. `flip` is told which.
 */
export function switched(operation: Operation, on: boolean | null, flip: (on: boolean) => void): Result {
  if (operation.op !== "flip" && operation.op !== "set") {
    return "unsupported";
  }
  const value = operation.op === "set" ? (operation.option ? undefined : operation.value) : operation.on;
  if (value !== true && value !== false && value !== 1 && value !== 0) {
    return "bad_arguments";
  }
  if (Boolean(value) !== on) {
    flip(Boolean(value));
  }
  return "done";
}

/** Around a wheel of so many, by any number of steps. */
export const turnedBy = (value: number, steps: number, count: number): number => around(value + (steps % count), count);

/** What pressing it does is all that it offers. It takes no option. */
export function invoked(operation: Operation, press: () => void): Result {
  if (operation.op !== "invoke") {
    return "unsupported";
  }
  if (operation.option !== undefined) {
    return "bad_arguments";
  }
  press();
  return "done";
}

/** With an id for each. */
export const choicesOf = (choices: readonly Choice[]): Required<Choice>[] => {
  const ids = idsOf(choices.length, (i) => choices[i] ?? {});
  return choices.map((one, i) => ({ label: "", icon: null, ...one, id: ids[i] ?? "" }));
};

/** The index of one that is there, or -1. */
export const oneOf = (index: number, count: number): number => (Number.isInteger(index) && index >= 0 && index < count ? index : -1);

/**
 * Which one is chosen when there are other choices, for those that keep it themselves: the same, by its id, or none if that is gone. What
 * is at the same number now is something that nobody chose. What was said before there were any counts once there are.
 */
export function chosenNow(before: readonly Choice[], now: readonly Choice[], chosen: number): number {
  if (!before.length && !now.length) {
    return chosen;
  }
  if (before === now || !before.length) {
    return oneOf(chosen, now.length);
  }
  const id = idsOf(before.length, (i) => before[i] ?? {})[chosen];
  return id === undefined ? -1 : idsOf(now.length, (i) => now[i] ?? {}).indexOf(id);
}

/** Where others move the dial among so many, or what is wrong with that. `now` may be -1 for none. */
export function movedTo(operation: { op: "move"; delta: number } | { op: "focus"; index?: number }, now: number, count: number): number | Result {
  if (operation.op === "focus") {
    return oneOf(operation.index ?? -1, count) >= 0 ? (operation.index ?? -1) : "bad_arguments";
  }
  return count > 0 ? clamp(0, now + operation.delta, count - 1) : "no_effect";
}

/** One of a few, all of them visible. Each can have the focus, and a press chooses it. */
export abstract class Choosing<O extends object> extends Control<O> {
  #chosen: number;
  #from: readonly Choice[] | null = null;
  #choices: Required<Choice>[] = [];
  /** The ones that `#chosen` is a number of. */
  #among: readonly Choice[];

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps, chosen: number) {
    super(stage, options, common);
    this.#chosen = chosen; // The choices may come later
    this.#among = this.given();
  }
  protected abstract given(): readonly Choice[];
  protected abstract give(choices: Choice[]): void;

  choices(): Required<Choice>[] {
    const from = this.given();
    if (from !== this.#from) {
      this.#from = from;
      this.#choices = choicesOf(from);
    }
    return this.#choices;
  }
  chosen(): number {
    return oneOf(this.#chosen, this.choices().length);
  }
  /** One that isn't there is none, as in one that is made with that. While there is nothing to choose from it counts once there is. */
  choose(index: number): void {
    const count = this.choices().length;
    const to = count ? oneOf(index, count) : index;
    if (to !== this.#chosen) {
      this.#chosen = to;
      this.changed();
    }
  }
  setChoices(choices: Choice[]): void {
    this.rearranged(() => this.give(choices));
    this.#stay(false);
    this.changed();
  }
  /** `said`: the app says which one is chosen now. */
  #stay(said: boolean): void {
    const now = this.given();
    if (!said) {
      const chosen = chosenNow(this.#among, now, this.#chosen);
      this.#among = now;
      this.choose(chosen);
    }
    this.#among = now;
  }
  /** A person chose. */
  protected abstract told(index: number): void;
  protected override followed(_before: Complete<O>, _now: Complete<O>, said: Said): void {
    this.#stay(said.chosen ?? false);
  }
  /** The id of the one that it is put back to, or nothing. */
  protected standard(): string {
    return "";
  }
  /** As a person does it: it is told, unless it is so already. */
  reset(): void {
    const at = this.standard() ? this.choices().findIndex((one) => one.id === this.standard()) : -1;
    if (at >= 0 && at !== this.chosen()) {
      this.choose(at);
      this.told(at);
    }
  }
  /** Which one is chosen is a value, and not only where somebody is, as with a breadcrumb. */
  protected setsOne(): boolean {
    return true;
  }
  override stops(): number {
    return this.choices().length;
  }
  override stopName(stop: number): string {
    return this.choices()[stop]?.id ?? "";
  }
  override activate(stop: number): void {
    if (stop >= 0 && stop < this.stops()) {
      this.choose(stop);
      this.told(stop);
    }
  }
  override describe(): Affordance[] {
    const items = this.choices().map(({ id, label }, i) => ({ id, label, chosen: i === this.chosen() }));
    return [this.list({ items, itemsStart: 0, total: items.length, focused: this.#now(), ...(this.setsOne() ? { sets: true } : {}), ...(this.standard() ? { default: this.standard() } : {}) })];
  }
  #now(): number {
    const focused = this.focusedStop();
    return oneOf(focused >= 0 ? focused : this.chosen(), this.choices().length);
  }
  override perform(_id: string, operation: Operation): Result {
    const count = this.stops();
    switch (operation.op) {
      case "move":
      case "focus": {
        const to = movedTo(operation, this.#now(), this.choices().length);
        // The end of a breadcrumb is in the list, and not for the dial
        return typeof to !== "number" ? to : to < count ? this.lead(to) : "no_effect";
      }
      case "select": {
        if (!this.choices().length) {
          return "no_effect";
        }
        const at = operation.option === undefined ? this.#now() : this.choices().findIndex((one) => one.id === operation.option);
        if (at < 0) {
          return "unknown_option";
        }
        if (at >= count) {
          return "done"; // The end of a breadcrumb is here already
        }
        this.activate(at);
        return "done";
      }
      default:
        return "unsupported";
    }
  }
}

interface RangedOptions extends RangeOptions {
  label?: string;
  id?: string;
  fill?: FillFrom;
  fillFrom?: number | null;
  sprung?: boolean;
  pickup?: number | null;
  takesHold?: TakesHold;
  mustReach?: boolean;
  onChange?: ((value: number, by: By) => void) | null;
}
interface Scale extends WayOptions {
  value: number | null;
  unit: string;
}
const ways = new Set(["min", "max", "step", "scale", "steps", "marks"]);

/** Without what is empty, and by its step where there are any. */
export const markOf = ({ value, at, word }: PlacedMark): RangeMark => ({ ...(at === undefined ? { value } : { at }), ...(word ? { word } : {}) });
/** What a range says to others about its way. */
export const saysOfWay = (way: Way, value: number | null): Partial<RangeAffordance> => ({
  ...(way.marks.length ? { marks: way.marks.map(markOf), markValues: way.marks.map((one) => one.value) } : {}),
  ...(way.scaled ? { scale: way.fitted.scale, steps: way.steps, at: value === null ? null : way.at(value) } : {}),
});

/**
 * The value that a `set` asks for, or null if it makes no sense: words aren't a number, and it is either a value or a step. A value that is sent is taken as it
 * is, also if it lies between two steps of a scale: only turns and fingers go by steps.
 */
export function askedOf(operation: Extract<Operation, { op: "set" }>, way: Way): number | null {
  const { value, at, option } = operation;
  if (option || (typeof value === "number") === (at !== undefined) || (value !== undefined && !Number.isFinite(value))) {
    return null;
  }
  if (at !== undefined) {
    return way.scaled ? way.value(at) : null;
  }
  return way.scaled ? way.kept(value as number) : (value as number);
}

/** A number between two others. */
export abstract class Ranged<O extends RangedOptions> extends Control<O> {
  /** The lowest one while nobody knows it. */
  #value: number;
  #known: boolean;
  #way: Way;
  /** Where what is drawn started, and when, for shown(). */
  #from: number;
  #since = 0;
  #lasts = 0;
  /** The direction in which the dial came to the mark that it is on: one more step that way leaves it. */
  #leaving = 0;
  readonly #pickup = new Pickup();
  /** The finger that drags has the control in the hand, and not the value. */
  #byCap = false;
  /** It follows a finger, so nothing glides. */
  still = false;

  /** What the app says otherwise in this drawing, until all of it is known. */
  #others = new Set<string>();

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps) {
    super(stage, options, common);
    const scale = this.scale();
    this.#way = new Way(scale);
    this.#known = Number.isFinite(scale.value) || !this.canBeUnknown();
    this.#value = this.#from = this.#way.kept(scale.value ?? this.#way.min);
    const { pickup } = this.options as RangedOptions;
    if (typeof pickup === "number") {
      this.#pickup.moved(this.#way, pickup, this.#knownValue(), this.#holdWay());
      if (common.disabled || common.hidden) {
        this.lost();
      }
    }
  }
  protected abstract scale(): Scale;
  /** Whether null is a value that nobody knows, and not only one that wasn't given. */
  protected canBeUnknown(): boolean {
    return false;
  }

  override wants(): string {
    return idOr(this.options.id ?? "", this.ownName());
  }
  protected override ownName(): string {
    return this.options.label ?? "";
  }
  override stops(): number {
    return 1;
  }
  override holds(): boolean {
    return true;
  }
  way(): Way {
    return this.#way;
  }
  value(): number {
    return this.#value;
  }
  known(): boolean {
    return this.#known;
  }
  #knownValue(): number | null {
    return this.#known ? this.#value : null;
  }
  /** The mark that the value is on. */
  mark(): PlacedMark | null {
    return this.#known ? this.#way.markAt(this.#value) : null;
  }
  min(): number {
    return this.#way.min;
  }
  max(): number {
    return this.#way.max;
  }
  step(): number {
    return this.#way.step;
  }
  /** The step that it is on, or -1 without a scale. If the value lies between two it is the nearest one. */
  at(): number {
    return this.#way.scaled ? this.#way.at(this.#value) : -1;
  }
  shown(): number {
    const past = this.#lasts ? Math.min(1, (performance.now() - this.#since) / this.#lasts) : 1;
    const [from, to] = [this.fraction(this.#from), this.fraction()];
    return past >= 1 ? this.#value : valueOf(this.#way.fitted, from + (to - from) * (1 - (1 - past) ** 2));
  }
  fraction(value = this.#value): number {
    return this.#way.place(value);
  }
  /** What is lit, in shares of the way. */
  lit(): { from: number; to: number } {
    const { fill = "zero", fillFrom = null } = this.options as RangedOptions;
    return !this.#known ? { from: 0, to: 0 } : this.#way.lit(this.#value, fill, fillFrom);
  }
  /** What is written in place of the number and its unit, or nothing. */
  saying(value = this.#value): string {
    const { says, onlySays } = this.options as RangedOptions;
    return onlySays ? (ownWords(says ?? [], value, (one) => this.#way.kept(one)) ?? "") : saidOf(says, value);
  }
  /** What a function of the app said last, where that is all that is written: another one may answer something else. */
  #answered = "";
  protected override followed(): void {
    const { says, onlySays } = this.options as RangedOptions;
    const now = onlySays && typeof says === "function" ? this.saying() : "";
    if (now !== this.#answered) {
      this.#answered = now;
      this.changed();
    }
  }
  /** The value as it is written. */
  text(value = this.#knownValue()): string {
    return value === null ? "--" : this.saying(value) || ((this.options as RangedOptions).onlySays ? "" : this.#way.text(value, this.scale().unit));
  }
  /** The same for who can't see it. */
  heard(): string {
    return (this.#known && this.text()) || this.onStage.word("not_known");
  }
  /** The longest that can be written here. */
  widest(): string {
    const { says } = this.options as RangedOptions;
    const some: string[] = Array.isArray(says) ? says.map((one) => one.text) : says ? Array.from({ length: 11 }, (_, i) => this.text(this.#way.under(i / 10))) : [];
    if ((this.options as RangedOptions).onlySays) {
      some.push(this.#way.text(this.min(), this.scale().unit), this.#way.text(this.max(), this.scale().unit)); // So that nothing moves while there are no words
    }
    const between = this.#way.scaled ? [this.text(this.#way.value(1)), this.text(this.#way.value(this.#way.steps - 1))] : [];
    return [this.text(this.max()), this.text(this.min()), ...some, ...between].reduce((a, b) => (b.length > a.length ? b : a));
  }
  #go(value: number, motion: "quick" | "normal" | null): void {
    this.#from = this.shown();
    this.#since = performance.now();
    this.#lasts = motion && this.onStage.metrics.animate ? this.onStage.skin.motion[motion] : 0;
    this.#value = value;
    this.still = !motion;
    this.#pickup.valueIs(this.#way, this.#knownValue());
    this.changed();
  }
  setValue(value: number): void {
    if (!Number.isFinite(value) || this.waitsFor("", () => this.setValue(value))) {
      return; // What isn't a number changes nothing
    }
    const next = this.#way.kept(value, this.#value);
    if (next !== this.#value || !this.#known) {
      this.#leaving = 0;
      this.#known = true;
      this.#go(next, "normal");
    }
  }
  /** Nobody knows it any more, until somebody sets it. A control in the hand that has it keeps it. */
  setUnknown(): void {
    if (this.canBeUnknown() && this.waitsFor("", () => this.setUnknown())) {
      return;
    }
    if (this.#known && this.canBeUnknown()) {
      this.#known = false;
      this.#leaving = 0;
      this.#go(this.#way.min, null);
    }
  }
  setAt(at: number): void {
    if (this.#way.scaled && Number.isFinite(at)) {
      this.setValue(this.#way.value(Math.round(at)));
    }
  }
  /** The options that say the way are others, and the value stays inside. */
  #newWay(): void {
    this.#way = new Way(this.scale());
    this.#leaving = 0;
    this.#pickup.letGo(); // It is another way
    this.#go(this.#known ? this.#way.kept(this.#value) : this.#way.min, null);
  }
  setRange(min: number, max: number, step: number): void {
    Object.assign(this.options, { min, max, step });
    this.#newWay();
  }
  setMarks(marks: Mark[]): void {
    (this.options as RangedOptions).marks = marks;
    this.#newWay();
  }
  setSays(says: Says, onlySays: boolean | null = null): void {
    Object.assign(this.options, { says, ...(onlySays === null ? {} : { onlySays }) });
    this.changed();
  }
  /** A person, or somebody who asked for it, set it to exactly this, and it is told. `first`: whoever called goes on after that. */
  #land(value: number, glide: boolean, leaving = 0, first = false): void {
    this.#leaving = leaving;
    if ((value !== this.#value || !this.#known) && Number.isFinite(value)) {
      this.outdated();
      this.#known = true; // Also if that is what stood for a value that nobody knew
      this.#go(value, glide ? "quick" : null);
      if (first) {
        this.tellFirst(this.options.onChange, value);
      } else {
        this.tell(this.options.onChange, value);
      }
    }
  }
  /** As a person does: on a step, and it is told. */
  put(value: number, glide = true): void {
    this.#land(this.fit(value), glide);
  }
  /** What a finger means at this share of the way. */
  point(share: number, glide = false): void {
    this.#land(this.#way.under(share), glide);
  }
  /**
   * The same for a finger that drags. Where the control in the hand has to reach the value the finger moves that, and the value only from where it reaches it on. Which of
   * the two it has is settled by beginsAt(). A tap means that very place, so it isn't asked.
   */
  drag(share: number): void {
    this.#byCap &&= this.#pickup.at() !== null && this.#known;
    if (!this.#byCap || this.#pickup.has()) {
      this.fingerHas(); // Only the hollow cap is no value yet
    }
    if (this.#byCap) {
      this.controlAt(this.#way.under(share));
    } else {
      this.point(share);
    }
  }
  /**
   * A finger begins there, and has the control in the hand if there is one that has to reach the value. That jumps to the finger, which isn't going past the value. While there is
   * none, or nobody knows the value, the finger has the value until it lifts, whatever is known meanwhile.
   */
  beginsAt(share: number | null): void {
    this.#byCap = this.#pickup.at() !== null && this.#known && this.#holdWay() === "pickup";
    if (share !== null && this.#byCap) {
      this.#pickup.forget();
      this.controlAt(this.#way.under(share));
    }
  }
  /** The finger that dragged last had the control in the hand. */
  protected draggedControl(): boolean {
    return this.#byCap;
  }
  fit(value: number): number {
    return this.#way.fit(value);
  }
  nudge(steps: number): void {
    if (this.#known) {
      this.#land(this.#way.moved(this.#value, steps), true); // Otherwise nothing says what one step more would be
    }
  }
  /** What it is put back to, or null if nobody said that. */
  #standard(): number | null {
    const { resetTo = null } = this.options as RangedOptions;
    return resetTo === null || !Number.isFinite(resetTo) ? null : this.sprung() ? this.#way.kept(resetTo) : this.#way.taken(resetTo);
  }
  /** Where a spring goes: exactly there, also if no step is. */
  #rest(): number {
    return this.#standard() ?? this.#way.kept(0);
  }
  reset(): void {
    const to = this.#standard();
    if (to !== null) {
      this.#land(to, true);
    }
  }
  sprung(): boolean {
    return (this.options as RangedOptions).sprung ?? false;
  }
  override released(): void {
    this.#leaving = 0;
    if (this.sprung() && this.#known) {
      this.#land(this.#rest(), true, 0, true);
    }
  }
  /** Both at once, such as after others were recalled: the control begins there, and didn't go past the value on its way. */
  setValueAndControl(value: number, control: number | null): void {
    if (this.waitsFor("", () => this.setValueAndControl(value, control))) {
      return;
    }
    this.setValue(value);
    this.#pickup.forget();
    this.controlAt(control);
  }
  /** Where the control in the hand stands now. From when on it has the value `takesHold` and `mustReach` say, and until then it changes nothing. */
  controlAt(at: number | null): void {
    if (at === null || !Number.isFinite(at)) {
      this.#pickup.forget();
    } else if (!this.canFollow()) {
      this.#pickup.lies(this.#way, at, this.#knownValue());
    } else if (this.#pickup.moved(this.#way, at, this.#knownValue(), this.#holdWay())) {
      this.#land(this.#pickup.target(this.#way), false);
    }
    this.changed();
  }
  protected override lost(): void {
    this.#pickup.letGo();
    this.#pickup.valueIs(this.#way, this.#knownValue());
  }
  /** What a finger can't reach a control in the hand can't either. */
  override covered(): void {
    const had = this.#pickup.has();
    this.lost();
    if (had !== this.#pickup.has()) {
      this.notify();
    }
  }
  /** What it goes by: the app can ask for more care than `takesHold`, and never for less. */
  #holdWay(): TakesHold {
    return (this.options as RangedOptions).mustReach ? "pickup" : this.takesHold();
  }
  /** It counts from now on. What a control in the hand has it keeps. */
  setMustReach(must: boolean): void {
    if (must !== ((this.options as RangedOptions).mustReach ?? false)) {
      (this.options as RangedOptions).mustReach = must;
      this.changed();
    }
  }
  takesHold(): TakesHold {
    return (this.options as RangedOptions).takesHold ?? "pickup";
  }
  /** It counts from now on, and not for what a hand did before. What it has it keeps. */
  setTakesHold(how: TakesHold): void {
    if (how !== this.takesHold()) {
      (this.options as RangedOptions).takesHold = how;
      this.changed();
    }
  }
  /** Where it stands and which way it has to go, or null while it has the value, has to go nowhere for it, or there is none. */
  pickup(): { at: number; way: 1 | -1 } | null {
    const way = this.#pickup.way(this.#way, this.#knownValue(), this.#holdWay());
    const at = this.#pickup.at();
    return way === 0 || at === null ? null : { at: this.fit(at), way };
  }
  protected controlWords(): string {
    const hand = this.pickup();
    return hand ? this.onStage.word(hand.way > 0 ? "control_up" : "control_down", { value: this.text(hand.at) || this.onStage.word("not_known") }) : "";
  }
  /** That nobody knows the value or its words, or where the control in the hand has to go. Otherwise nothing. */
  reads(): string {
    const words = this.controlWords();
    const says = !this.#known || !this.text() ? this.onStage.joined(this.heard(), words) : words && this.onStage.joined(this.text(), words);
    return says && this.label() ? this.onStage.word("label_and_value", { label: this.label(), value: says }) : says;
  }
  protected override alsoHeard(): readonly string[] {
    return [this.controlWords()];
  }
  onChange(told: ((value: number, by: By) => void) | null): void {
    (this.options as RangedOptions).onChange = told;
  }
  override arrow(arrow: "left" | "right" | "up" | "down"): number {
    return arrow === "right" || arrow === "up" ? 1 : -1;
  }
  override turned(steps: number): void {
    if (!this.#known) {
      return;
    }
    const { value, leaving } = this.#way.turned(this.#value, steps, this.#leaving);
    this.#land(value, true, leaving);
  }
  protected override takes(key: keyof O, value: Complete<O>[keyof O]): boolean {
    this.options[key] = value;
    this.#others.add(key as string);
    return true;
  }
  /** Its way first, then the value on that, and then where the control in the hand stands beside that value. One by one they would mean something else in between. */
  protected override tookOver(): void {
    const others = this.#others;
    this.#others = new Set();
    if ([...others].some((key) => ways.has(key))) {
      this.#newWay();
    }
    const before = this.#knownValue();
    if (others.has("value")) {
      const { value } = this.scale();
      if (value === null && this.canBeUnknown()) {
        this.setUnknown();
      } else {
        this.setValue(value ?? Number.NaN);
      }
    }
    if (others.has("pickup")) {
      if (others.has("value") && this.#knownValue() !== before) {
        this.#pickup.forget(); // Another value came with it, and not the one that the control had led to. So it stands there, and didn't go past this one
      }
      this.controlAt((this.options as RangedOptions).pickup ?? null);
    }
  }
  override describe(): Affordance[] {
    const standard = this.#standard() ?? (this.sprung() ? this.#rest() : null);
    const says = this.#known ? this.saying() || ((this.options as RangedOptions).onlySays ? "" : undefined) : undefined;
    const hand = this.pickup();
    return [
      this.range(this.#knownValue(), this.min(), this.max(), this.step(), {
        unit: this.scale().unit,
        ...saysOfWay(this.#way, this.#knownValue()),
        ...(says === undefined ? {} : { says }),
        ...(standard === null ? {} : { default: standard, ...(this.#way.scaled ? { defaultAt: this.#way.at(standard) } : {}) }),
        ...(this.sprung() ? { sprung: true } : {}),
        ...(this.sprung() || (this.options as RangedOptions).passing ? { passing: true } : {}),
        ...((this.options as RangedOptions).mustReach ? { mustReach: true } : {}),
        ...(hand ? { control: hand.at } : {}),
      }),
    ];
  }
  override perform(_id: string, operation: Operation): Result {
    if (operation.op === "set") {
      const asked = askedOf(operation, this.#way);
      if (asked === null) {
        return "bad_arguments";
      }
      if (this.#way.scaled) {
        this.#land(asked, true);
      } else if (!this.#known || asked !== tidy(this.#value)) {
        this.put(asked); // What it is already may be between two steps, and stays
      }
      return "done";
    }
    if (operation.op === "nudge") {
      if (!this.#known || this.#way.moved(this.#value, operation.delta) === this.#value) {
        return "no_effect";
      }
      this.nudge(operation.delta);
      return "done";
    }
    return "unsupported";
  }
}

interface ListedOptions {
  label?: string;
  id?: string;
  choices?: Choice[];
  chosen?: number;
  resetTo?: string;
  onChange?: ((index: number, by: By) => void) | null;
}

/** Those that have choices, one that is chosen, and a callback. */
export abstract class Listed<O extends ListedOptions> extends Choosing<O> {
  constructor(stage: StageCore, options: Complete<O>, common: CommonProps) {
    super(stage, options, common, options.chosen as number);
  }
  protected override given(): readonly Choice[] {
    return this.options.choices ?? [];
  }
  protected override give(choices: Choice[]): void {
    (this.options as ListedOptions).choices = choices;
  }
  protected override told(index: number): void {
    this.tell(this.options.onChange, index);
  }
  protected override standard(): string {
    return (this.options as ListedOptions).resetTo ?? "";
  }
  onChange(told: ((index: number, by: By) => void) | null): void {
    (this.options as ListedOptions).onChange = told;
  }
  override wants(): string {
    return idOr(this.options.id ?? "", this.ownName());
  }
  protected override ownName(): string {
    return this.options.label ?? "";
  }
  protected override takes(key: keyof O, value: Complete<O>[keyof O]): boolean {
    if (key === "chosen") {
      this.choose(value as number);
      return true;
    }
    return false;
  }
}
