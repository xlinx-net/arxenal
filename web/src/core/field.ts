import type { FieldHandle, FieldOptions } from "../generated/options.ts";
import { type Arrow, Control, idOr, type Touch } from "./control.ts";
import { isWrong, type Reason } from "./reasons.ts";
import type { Affordance, Operation, Result } from "./semantics.ts";
import { clamp, UNKNOWN } from "./text.ts";
import { There } from "./there.ts";
import type { Complete, Width } from "./types.ts";
import type { WordId } from "./words.ts";

/** A part of how a value is written. */
export interface Piece {
  text: string;
  /** The parts it stands for. None: it only separates. */
  first: number;
  count: number;
  /** Room for so many digits, so that nothing moves while it is turned. */
  digits?: number;
  /** There is nothing yet, or it isn't said, so it is drawn weakly. */
  faint?: boolean;
  /** Beside it, in units. Left out: as much as usual. */
  pad?: number;
}
/** A part as others get it: a number, and what its id has after the field's. */
export interface PartNumber {
  value: number;
  min: number;
  max: number;
  /** How far one step goes. Left out: 1. */
  step?: number;
  suffix: string;
  /** What is said in place of the number. */
  says?: string;
}
/** A part as src/generated/parts.ts names it: the word, and what goes into that, which may be another word. */
export type PartWord = readonly [WordId, Readonly<Record<string, string | { readonly word: WordId }>>];

/** What the place for none is called among those of the dial. */
const NONE = "none";

/** What came of a letter that was typed into a part: there may be more, it is full, or it is nothing for this part. */
export type Typed = "more" | "full" | "refused";

export interface AnyFieldOptions extends FieldOptions {
  label?: string;
  id?: string;
  width?: Width;
  /** Whether there may be none. Null, or without the option: that goes by the kind of field. */
  allowEmpty?: boolean | null;
}
/** The places for the dial: those in the value, those beside it such as an eye, and the one for none. */
interface Places {
  value: number;
  beside: number;
  none: boolean;
}

/**
 * What fields share: a label, and a box with parts in it. Turning goes from part to part and on to the next component. A press holds a
 * part, and turning then changes it: what is past its end starts over. The next press, a tap beside it or back() lets go, and time
 * doesn't. Typing goes through the parts by itself.
 */
export abstract class Field<O extends AnyFieldOptions> extends Control<O> implements FieldHandle {
  /** What it is for others if it has no label, as a word. Its id is made of that word's id, which no translation changes. */
  abstract readonly what: WordId;
  /** The digit that turning changes, where a part has several places. */
  #place = 0;
  /** What was typed into this part since it was reached. */
  #run = "";
  /** All that was typed since it was reached, whatever the parts made of it. */
  #all = "";
  #dragged = 0;
  /** There is nothing in this part to take away any more. */
  #cleared = false;
  /** The dial came to this part because the one before was full. */
  #filled = false;
  /** Why the last thing that was pasted isn't in it. */
  #refused: Reason | null = null;
  readonly #there = new There();
  /** How many places there were when the dial was put on one of them. */
  #places: Places = { value: 0, beside: 0, none: false };

  /** Open: with all its parts, as while one is held. */
  abstract pieces(open: boolean): Piece[];
  /** By a person. `place`: a digit of the part, or -1 for all of it. */
  protected abstract change(part: number, steps: number, place: number): void;
  /** Places for the dial in its value, and beside it. */
  abstract parts(): number;
  /** So many of the last of these are none of its value, such as the eye of a secret. */
  protected beside(): number {
    return 0;
  }
  /** Puts in what this text says, also if that won't do: then it says so. What it can't show at all leaves what was there (305). Without a word to the app. */
  protected abstract hold(text: string): void;
  /** Tells the app what is in it now. */
  protected tellIt(): void {}
  /** Why a value that is there won't do. */
  protected problem(): Reason | null {
    return null;
  }
  /** Why this isn't a value for it. Not asked for the empty text. */
  protected abstract problemOf(text: string): Reason | null;
  override takesLetters(_stop: number): boolean {
    return true;
  }
  /** What is drawn. One that nobody knows is one place, until something is typed. */
  drawn(open: boolean): Piece[] {
    return this.known() || this.#run !== "" ? this.pieces(open) : [{ text: UNKNOWN, first: 0, count: 1, faint: true, ...(this.boxed() ? { pad: 15 } : {}) }];
  }
  /** All of it, for others. Empty: it isn't set. */
  said(): string {
    return "";
  }
  /** Across from the label. */
  note(): string {
    return "";
  }
  hasNote(): boolean {
    return false;
  }
  /** Digits of this part that a press goes through. 0: turning changes all of it. */
  places(_part: number): number {
    return 0;
  }
  numberOf(_part: number): PartNumber | null {
    return null;
  }
  /** It may go into more than one row, and in which of them a part is then. */
  breaks(): boolean {
    return false;
  }
  /** Its parts stay in those rows also while none is held. */
  keepsRows(): boolean {
    return false;
  }
  rowOf(part: number, rows: number): number {
    return Math.trunc((part * rows) / 8);
  }
  /** Each part has a box of its own. */
  boxed(): boolean {
    return false;
  }
  /** A part as a number, for a screen reader that turns it. */
  spins(part: number): { value: number; min: number; max: number } | null {
    return this.numberOf(part);
  }
  /** Which of the platform's keyboards it is typed with. */
  keysFor(part: number): "text" | "decimal" | "numeric" {
    return this.numberOf(part) ? "decimal" : "text"; // With a point, to go on to the next part
  }
  /** What a part is called for a screen reader, and what it says. Empty: it is all there is, so it has the field's name. */
  abstract partName(part: number): string;
  /** By what the catalogue calls it. */
  protected partIn(names: readonly PartWord[], part: number): string {
    const [word, values = {}] = names[part] ?? [];
    const filled = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, typeof value === "string" ? value : this.onStage.word(value.word)]));
    return word ? this.onStage.word(word, filled) : "";
  }
  /** A part as it is said, if that is something else than how it is written. */
  spoken(part: number): string {
    return this.partText(part);
  }
  partText(part: number): string {
    return !this.hasValue() ? "" : this.pieces(true).find((one) => part >= one.first && part < one.first + one.count)?.text ?? "";
  }

  override wants(): string {
    return idOr(this.options.id ?? "", this.ownName(), this.what.replaceAll("_", "-"));
  }
  protected override ownName(): string {
    return this.options.label ?? "";
  }
  override holds(): boolean {
    return !this.onNone();
  }
  override arrow(arrow: Arrow): number {
    return arrow === "right" || arrow === "up" ? 1 : -1;
  }
  protected override stopAfter(name: string, was: number): number {
    return name === NONE && this.hasNonePlace() ? this.partsThere() : clamp(0, was, this.partsThere() - 1);
  }
  override stopName(stop: number): string {
    return stop === this.partsThere() && this.hasNonePlace() ? NONE : String(stop);
  }

  // --- A value, none, and what nobody knows ----------------------------------------------------------------------------------

  /** Somebody knows what is in it. */
  known(): boolean {
    return this.#there.known();
  }
  /** There is none, and that is known. */
  isEmpty(): boolean {
    return this.#there.isNone();
  }
  hasValue(): boolean {
    return this.known() && !this.isEmpty();
  }
  /** For the end of a constructor: what the option says. `none`: it says no value. */
  protected begins(value: unknown, none = value === ""): void {
    this.#there.begins(value, none && this.canHaveNone());
  }
  /** There is a value, or letters, from now on. True if that wasn't so. For who says itself that it changed. */
  protected cameToHave(): boolean {
    return this.#there.becomes("value");
  }
  /** A value was put in, and `differs` from the one before. True if anything is another now. */
  protected nowHas(differs: boolean): boolean {
    const other = this.cameToHave() || differs;
    if (other) {
      this.changed();
    }
    return other;
  }
  #nowHasNo(has: "none" | "unknown"): void {
    if (this.#there.becomes(has)) {
      this.beginAgain();
      this.changed();
    }
  }
  /** To what it has where it was given nothing: what a hand goes on from then. */
  protected beginAgain(): void {}
  /** Whether there may be none where nobody says anything about it. */
  protected emptyByItself(): boolean {
    return false;
  }
  #allows(): boolean {
    return this.options.allowEmpty ?? this.emptyByItself();
  }
  /** None is a value like any other. */
  mayBeEmpty(): boolean {
    return !this.required() && this.#allows();
  }
  /** It can show that there is none, also if it won't do then. */
  protected canHaveNone(): boolean {
    return this.required() || this.#allows();
  }
  /** Why there can't be none. */
  protected noValue(): Reason | null {
    return this.mayBeEmpty() ? null : this.because("required");
  }
  /** The same of the empty text, for one that has more to say about that. */
  protected problemOfNone(): Reason | null {
    return this.noValue();
  }
  clear(): void {
    if (this.canHaveNone()) {
      this.#nowHasNo("none");
    }
  }
  /** Nothing where no option can say it: tags and a gradient are always known (312). */
  setUnknown(): void {
    if ("allowEmpty" in this.options) {
      this.#nowHasNo("unknown");
    }
  }
  /** Nothing where the component hasn't got that option. */
  setAllowEmpty(allowEmpty: boolean | null): void {
    if ("allowEmpty" in this.options && allowEmpty !== this.options.allowEmpty) {
      Object.assign(this.options, { allowEmpty });
      this.changed();
    }
  }
  /** What the app says is in it, as if it had begun with this. */
  holdValue(text: string): void {
    this.rearranged(() => (text === "" ? this.clear() : this.hold(text)));
  }
  /** The same by the option: a text, a number, or null. */
  protected appSays(value: unknown): void {
    if (value === null) {
      this.setUnknown();
    } else {
      this.holdValue(String(value));
    }
  }
  protected override takes(key: keyof O, value: Complete<O>[keyof O]): boolean {
    if (key !== "value") {
      return false;
    }
    this.appSays(value);
    return true;
  }
  /** False, and nothing changed, if it won't do. */
  setText(text: string): boolean {
    if (this.whyNot(text)) {
      return false;
    }
    this.holdValue(text);
    return true;
  }
  /** The same with a number, with the empty text for none, or with null for one that nobody knows. */
  protected setNumber(value: number | "" | null): boolean {
    if (value === null) {
      this.setUnknown();
      return true;
    }
    return this.setText(String(value));
  }
  /** By a person, all at once. False if that isn't a value, and then nothing changed. */
  take(text: string): boolean {
    const before = this.#whole();
    if (!this.setText(text)) {
      return false;
    }
    if (this.#whole() !== before) {
      this.tellIt();
    }
    return true;
  }

  /** Where the dial can be in its value now. Of one that nobody knows it is one place. */
  partsThere(): number {
    return this.known() ? this.parts() : 1;
  }
  /** There is room for a place that says none, also while there is none, so that nothing moves (291). */
  hasNoneRoom(): boolean {
    return this.options.allowEmpty === true && !this.required();
  }
  hasNonePlace(): boolean {
    return this.hasNoneRoom() && !this.isEmpty();
  }
  override stops(): number {
    return this.partsThere() + (this.hasNonePlace() ? 1 : 0);
  }
  /** The dial is on that place. */
  onNone(): boolean {
    return this.hasNonePlace() && this.onStage.stopOf(this) === this.partsThere();
  }
  /** What that place is called for who doesn't see it. */
  noneName(): string {
    return this.onStage.word("label_and_part", { label: this.called(), part: this.onStage.word("none") });
  }
  /** A person says that there is none, in one go: they are done with it, too (292). */
  override activate(stop: number): void {
    if (stop === this.partsThere() && this.hasNonePlace() && this.takeDial(0)) {
      this.takesNone();
    }
  }
  protected takesNone(): void {
    this.byHand(() => this.takeWhole(""));
  }
  /** Somebody tapped there. The input that has the focus after that is one that nobody wants to type into now, so no keyboard comes up for it. */
  #still = false;
  isStill(): boolean {
    return this.#still;
  }
  tappedNone(): void {
    if (this.usable()) {
      this.#still = true;
      this.takeDial(this.partsThere());
      this.activate(this.partsThere());
      this.notify();
    }
  }
  override left(): void {
    this.#still = false;
  }
  /** A finger is on it again. */
  wantsKeys(): void {
    if (this.#still) {
      this.#still = false;
      this.notify();
    }
  }

  // --- What it says ------------------------------------------------------------------------------------------------------

  isValid(): boolean {
    return this.whyNot() === null;
  }
  whyNot(text?: string): Reason | null {
    if (text !== undefined) {
      return text === "" ? this.problemOfNone() : this.problemOf(text);
    }
    return !this.known() ? this.because("not_known") : this.#there.isNone() ? this.noValue() : this.problem();
  }
  protected because(id: string | null): Reason | null {
    return id === null ? null : this.onStage.because(id);
  }
  required(): boolean {
    return this.options.required ?? false;
  }
  setRequired(required: boolean): void {
    Object.assign(this.options, { required });
    this.changed();
  }
  /** Why what was pasted isn't in it. What is in it is as good as before. Gone with whatever happens next in the field. */
  refused(): Reason | null {
    return this.#refused;
  }
  protected refuse(why: Reason): void {
    this.#refused = why;
    this.notify();
  }
  protected forgive(): void {
    if (this.#refused) {
      this.#refused = null;
      this.notify();
    }
  }
  /** All of it, as somebody gave it at once, until the app has answered that. */
  #given: string | null = null;
  /** One that nobody knows is another thing than none. */
  #whole(): string {
    return this.known() ? this.inIt() : "\0";
  }
  #placesNow(): Places {
    const beside = this.known() ? this.beside() : 0;
    return { value: this.partsThere() - beside, beside, none: this.hasNonePlace() };
  }
  /**
   * Who is on a part of the value stays on it, or on the last one if there are fewer now. They never come to an eye or to the place for none by that: the next press would show or take away what
   * nobody meant. Who is on one of these stays on that, wherever it is now, and is on the last part if it is gone (310). After each change of how many there are.
   */
  protected stayIn(): void {
    const [was, now, stop] = [this.#places, this.#placesNow(), this.onStage.stopOf(this)];
    this.#places = now;
    if (stop < 0) {
      return;
    }
    const past = stop - was.value;
    const onNone = was.none && past === was.beside;
    const isThere = past >= 0 && (onNone ? now.none : past < now.beside);
    const to = isThere ? now.value + (onNone ? now.beside : past) : Math.min(stop, now.value - 1);
    if (to !== stop) {
      this.onStage.shift(this, to);
    }
  }
  override changed(): void {
    this.#refused = null;
    this.stayIn();
    super.changed();
    if (this.#given !== null && this.isByHand()) {
      this.#given = this.#whole();
    }
    this.begun.is(this.#whole(), this.isByHand());
  }
  override saysItself(): boolean {
    return true;
  }
  /** Only the field itself says it, and not its parts. */
  protected override form(): { changed?: true; now?: string } {
    return {};
  }
  /** Across from the label: what was just refused, then what is wrong, what it is elsewhere by now, and what is only missing last. */
  aside(): { words: string; wrong: boolean } {
    const why = this.whyNot();
    if (this.#refused) {
      return { words: this.#refused.words, wrong: true };
    }
    if (this.saysNow() && !isWrong(why)) {
      return { words: this.nowWords(), wrong: false };
    }
    if (this.focusedStop() >= 0 && this.onNone()) {
      return { words: this.onStage.word("none"), wrong: false };
    }
    if (!why && this.options.allowEmpty && this.isEmpty()) {
      return { words: this.onStage.word("none"), wrong: false };
    }
    return { words: why?.words ?? this.note(), wrong: isWrong(why) };
  }
  /** That it is something else elsewhere by now, and what. */
  nowWords(): string {
    return this.onStage.wordsNow(this.saysNow());
  }
  protected knows(): Pick<Affordance, "required" | "changed" | "whyNot" | "now"> {
    const { required, changed, now } = this.options;
    const why = this.whyNot();
    return { ...(required ? { required } : {}), ...(changed ? { changed } : {}), ...(why ? { whyNot: why } : {}), ...(now ? { now } : {}) };
  }

  // --- When a person is done with it ------------------------------------------------------------------------------------------

  /** What is in it, as text, so that another one is another text. */
  protected inIt(): string {
    return this.said();
  }
  /** It says when somebody is done with it. */
  protected ends(): boolean {
    return false;
  }
  protected tellDone(): void {}
  protected sayDone(): void {
    if (this.ends()) {
      this.begun.at(this.#whole());
      this.tellDone();
    }
  }
  override comeTo(): void {
    this.begun.at(this.#whole());
    this.#places = this.#placesNow();
  }
  /** Done with, if a person changed it and it will do. What was disabled or hidden under them they didn't leave. */
  override goneFrom(): void {
    if (this.ends() && this.begun.other() && this.canBeUsed() && this.isValid()) {
      this.sayDone();
    }
  }
  /** What is typed is shown and is no value yet, so it still has the one from before: that is given to nobody (328). */
  protected halfTyped(): boolean {
    return false;
  }
  /** Enter while a part is held. `anyway`: where nothing can be held, as there is no dial by keys. */
  override enterKey(anyway = false): boolean {
    if (!this.ends() || !(anyway || this.held())) {
      return false;
    }
    const why = this.halfTyped() ? this.because("incomplete") : null;
    // Or it says why not, and somebody goes on with it
    if (why) {
      this.refuse(why);
    } else if (this.isValid()) {
      this.sayDone();
      if (this.held()) {
        this.onStage.letGo();
      }
    }
    return true;
  }
  /** Whether the app hears of it. */
  tellsDone(): boolean {
    return this.ends() && Boolean((this.options as { onDone?: unknown }).onDone);
  }

  // --- The dial ------------------------------------------------------------------------------------------------------------

  /** The part that the dial is on. */
  dialed(): number {
    return this.onNone() ? 0 : clamp(0, this.onStage.stopOf(this), Math.max(0, this.partsThere() - 1));
  }
  override part(): number {
    return this.#place;
  }
  override setPart(part: number): void {
    this.#run = this.#all = "";
    this.forgive();
    if (part !== this.#place) {
      this.#place = part;
      this.notify();
    }
  }
  override turned(steps: number): void {
    this.#run = this.#all = "";
    this.forgive();
    if (!this.known()) {
      return; // Nobody knows what one step more would be
    }
    const part = this.dialed();
    this.byHand(() => this.change(part, steps, this.places(part) ? this.#place : -1));
  }
  override nextPart(): boolean {
    this.#run = "";
    this.forgive();
    if (this.#place + 1 >= this.places(this.dialed())) {
      return false;
    }
    this.#place++;
    return true;
  }
  override stopReached(_stop: number): void {
    this.#run = this.#all = ""; // What is typed on goes to another part too, but it says so itself
    this.#filled = false;
    this.#cleared = false;
    this.forgive();
    this.#places = this.#placesNow();
  }

  /** Like a wheel, once it is held: before that, the finger may want to scroll the page. */
  override touch(touch: Touch): boolean {
    if (touch.phase === "down") {
      this.#dragged = 0;
    } else if (touch.phase === "drag" && this.held() && (this.#dragged || Math.abs(touch.dy) >= Math.abs(touch.dx))) {
      const steps = Math.trunc(-touch.dy / Math.max(1, this.onStage.px(20))) - this.#dragged;
      this.#dragged += steps;
      if (steps) {
        this.turned(steps);
      }
      return true;
    }
    return false;
  }
  /** A tap on a part, `at` from 0 to 1 across it. */
  tappedPart(part: number, at: number): void {
    this.tapped(part);
    const places = this.places(part);
    if (places && this.held()) {
      this.setPart(clamp(0, Math.trunc(at * places), places - 1));
    }
  }

  // --- What is typed ---------------------------------------------------------------------------------------------------------

  /** Sets a part from what was typed into it so far. */
  protected enter(_part: number, _run: string): Typed {
    return "refused";
  }
  /** Which part a separator goes on to, or -1 if this isn't one. */
  protected goesTo(_letter: string, _part: number): number {
    return -1;
  }
  /** The last part is full. */
  protected ended(): void {}

  /** What was typed into the part that the dial is on. */
  protected run(): string {
    return this.#run;
  }
  /** Whether all that was typed is a value by itself now, though it doesn't go through the parts one by one, such as "fe80::1". */
  protected whole(_text: string): boolean {
    return false;
  }
  /** A space goes on to the next part while somebody types. Otherwise it is a press, as everywhere. */
  spaces(): boolean {
    return (this.#run !== "" || this.#filled) && this.goesTo(" ", this.dialed()) >= 0;
  }
  /** One letter from a keyboard. */
  typed(letter: string): void {
    if (this.#takenByTyping()) {
      this.byHand(() => this.#type(letter));
    }
  }
  /** What is typed into is held, so that Enter says that it is done and doesn't take hold of it. Without the keys of a dial there is nothing to hold it for. */
  #takenByTyping(): boolean {
    return this.held() || !this.onStage.keys || this.takeDial(this.dialed(), true);
  }
  #type(letter: string): void {
    this.forgive();
    const all = this.#all + letter;
    if (this.whole(all)) {
      this.goTo(this.partsThere() - 1);
    } else {
      this.typedInto(letter);
    }
    this.#all = all;
  }
  protected typedInto(letter: string): void {
    const part = this.dialed();
    const to = this.goesTo(letter, part);
    if (to >= 0) {
      // Right after a part that filled up by itself, its separator is behind already
      if (this.#run !== "" || to !== part + 1) {
        this.goTo(to);
      }
      return;
    }
    const run = this.#run + letter;
    const came = this.enter(part, run);
    if (came !== "refused") {
      this.#run = run;
      this.#cleared = false;
      if (came === "full" && part + 1 < this.partsThere()) {
        this.goTo(part + 1);
        this.#filled = true;
      } else if (came === "full") {
        this.ended();
      }
    } else if (this.#run !== "" && part + 1 < this.partsThere()) {
      this.goTo(part + 1); // It is for the next one
      this.typedInto(letter);
    }
  }
  /** Backspace: the last letter that was typed here, or all of the part, or else it goes to the part before. */
  erase(): void {
    if (this.#takenByTyping()) {
      this.byHand(() => this.#erase());
    }
  }
  #erase(): void {
    this.forgive();
    this.#all = "";
    const part = this.dialed();
    if (this.#run.length > 1) {
      const run = this.#run.slice(0, -1);
      this.enter(part, run);
      this.#run = run;
    } else if (!this.#there.has()) {
      this.#run = "";
      this.goTo(part - 1); // There is nothing to take away
    } else if (part > 0 && this.isBlank(part)) {
      this.goTo(part - 1);
      this.empty(part - 1);
      this.#cleared = true;
    } else if (!this.#cleared) {
      this.empty(part);
      this.#run = "";
      this.#cleared = true;
    } else if (part > 0) {
      this.goTo(part - 1);
    }
  }
  /** There can be nothing in a part, and that is so now. */
  protected isBlank(_part: number): boolean {
    return false;
  }
  protected empty(part: number): void {
    this.enter(part, "0");
  }
  /** Goes on to another part, which is held then. */
  goTo(part: number): void {
    this.onStage.goOn(this, clamp(0, part, this.partsThere() - 1));
    this.#run = "";
    this.#cleared = false;
  }
  /**
   * What was pasted, or came from somewhere else at once: it is taken whole or not at all, without the spaces around it, and the dial
   * stays. If it isn't a value nothing changes, and refused() says why.
   */
  paste(text: string): void {
    const all = text.trim();
    if (!all || !this.usable()) {
      return; // Nothing was pasted
    }
    if (this.byHand(() => this.take(all))) {
      this.#run = this.#all = "";
      this.forgive();
    } else {
      this.refuse(this.whyNot(all) ?? this.onStage.because("not_valid"));
    }
  }

  // --- For others --------------------------------------------------------------------------------------------------------------

  protected called(): string {
    return this.label() || this.onStage.word(this.what);
  }
  /** Its name, and what is in it. */
  protected told(value: string): string {
    return this.onStage.word("label_and_value", { label: this.called(), value });
  }
  override describe(): Affordance[] {
    const { onStage: stage } = this;
    const known = this.known();
    const parts = Array.from({ length: this.parts() }, (_, i) => this.numberOf(i));
    return [
      this.action({ label: this.told(this.inWords(this.isEmpty() ? "" : this.said())), ...this.knows() }),
      ...parts.flatMap((one, i) =>
        one ? [this.range(known ? one.value : null, one.min, one.max, one.step ?? 1, { id: this.id() + one.suffix, label: stage.word("label_and_part", { label: this.called(), part: this.partName(i) }), ...(one.says && known ? { says: one.says } : {}) })] : [],
      ),
    ];
  }
  /** What others hear in place of a value: that there is none, or that nobody knows. */
  protected inWords(value: string): string {
    return !this.known() ? this.onStage.word("not_known") : value || this.onStage.word("not_set");
  }
  /** Another program does it in place of a person. */
  override operate(id: string, operation: Operation): Result {
    return this.byHand(() => super.operate(id, operation));
  }
  /** Somebody gave all of it at once, so they are done with it, unless the app has put something else there: that is its own. */
  protected takeWhole(text: string): Result {
    this.#given = this.#whole();
    let taken = false;
    const take = () => {
      taken = this.take(text);
    };
    if ((this.options as { onDone?: unknown }).onDone) {
      this.onStage.heed(take); // What it says by drawing is so by then
    } else {
      take();
    }
    const kept = this.#whole() === this.#given;
    this.#given = null;
    if (taken && kept) {
      this.sayDone();
    }
    return taken ? "done" : "bad_arguments";
  }
  override perform(which: string, operation: Operation): Result {
    const id = this.id();
    if (which === id) {
      if ((operation.op === "set" || operation.op === "invoke") && operation.option !== undefined) {
        return this.takeWhole(operation.option);
      }
      if (operation.op === "set") {
        return "bad_arguments"; // Nothing was said, and that isn't none (293)
      }
      return operation.op === "invoke" ? this.lead(this.dialed()) : "unsupported";
    }
    for (let i = 0; i < this.parts(); i++) {
      const one = this.numberOf(i);
      if (!one || id + one.suffix !== which) {
        continue;
      }
      if (operation.op === "nudge") {
        return this.known() && this.hasTold(() => this.change(i, operation.delta, -1)) ? "done" : "no_effect"; // That is all the way around
      }
      if (operation.op !== "set") {
        return "unsupported";
      }
      const { value, option } = operation;
      if (option || typeof value !== "number" || !(value >= one.min && value <= one.max)) {
        return "bad_arguments";
      }
      return this.setPartTo(i, Math.round(value), one.value) ? "done" : "bad_arguments";
    }
    return "unknown";
  }

  /** Others say what a part is to be, which has `was`. The rest stays, or is what a hand begins with. False if it can't be that. */
  protected setPartTo(part: number, to: number, was: number): boolean {
    this.change(part, to - was, -1);
    return true;
  }

  /** One number and nothing else: it is a range itself. Without one, whether there is none or nobody knows is in its words. */
  protected describeNumber(value: number, min: number, max: number, now = ""): Affordance[] {
    const has = this.hasValue();
    return [this.range(has ? value : null, min, max, 1, { label: now && has ? this.told(now) : this.called(), ...(this.isEmpty() ? { says: this.onStage.word("not_set") } : {}), ...this.knows() })];
  }
  /** `write`: the text of a number. */
  protected performNumber(operation: Operation, value: number, min: number, max: number, write: (value: number) => string = String): Result {
    if (operation.op === "nudge") {
      // To its end and no further, as others see a number and not a wheel
      const to = clamp(min, value + operation.delta, max);
      return this.hasValue() && to !== value && this.take(write(to)) ? "done" : "no_effect";
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    if (operation.option !== undefined) {
      return this.takeWhole(operation.option);
    }
    const to = operation.value;
    return typeof to === "number" && to >= min && to <= max ? this.takeWhole(write(Math.round(to))) : "bad_arguments";
  }
}
