// What lit pads have in common, one or a grid of them. A press switches one, and it keeps its amount. While it is held down, by the dial, a key or a finger,
// turning changes the amount, and then letting go doesn't switch it. So what a press was for follows from what was done meanwhile, and never from how long it took.
import type { Mark } from "../generated/options.ts";
import { Control, same } from "./control.ts";
import { ownWords, type Says, Way } from "./ranges.ts";
import type { By } from "./stage.ts";
import type { Affordance, Operation, Result } from "./semantics.ts";
import { markOf, switched } from "./shared.ts";
import { clamp, numberText, tidy } from "./text.ts";

export interface CellState {
  on: boolean;
  amount: number;
  /** The app says that somebody has it. */
  kept: boolean;
  color: string | null;
}
export const NO_CELL: CellState = { on: false, amount: 0, kept: false, color: null };

/** Which hand has which one, and whether its amount was changed meanwhile. `by`: a finger, or "dial" for that and for a key. */
interface Hand {
  readonly by: number | "dial";
  readonly index: number;
  used: boolean;
}

export abstract class Celled<O extends object> extends Control<O> {
  protected states: CellState[] = [];
  /** The last one at the end. */
  #hands: Hand[] = [];
  /** The direction in which the dial came to the mark that it is on. */
  #leaving = 0;

  /** How far a step of the dial changes an amount, from 0 to 1. */
  protected abstract amountStep(): number;
  protected abstract twoSided(): boolean;
  /** Amounts that matter, and what one is put back to. */
  protected amountMarks(): readonly Mark[] {
    return [];
  }
  protected amountStandard(): number | null {
    return null;
  }
  /** What the id of an amount has behind that of its pad. */
  amountEnding(): string {
    return "-amount";
  }
  /** Its id is that of the whole with this behind it. */
  protected abstract endingOf(index: number): string;
  abstract nameOf(index: number): string;
  protected abstract tellOn(index: number, on: boolean): void;
  protected abstract tellAmount(index: number, amount: number): void;
  protected abstract tellHeld(index: number, held: boolean): void;

  /** A hand came or went. When it goes, more is to be done: the pad is switched, but not if the app has turned it off because of this. */
  protected tellHand<A extends readonly unknown[]>(came: boolean, told: ((...what: [...A, By]) => void) | null | undefined, ...what: A): void {
    if (came) {
      this.tell(told, ...what);
    } else if (this.onStage.has(this)) {
      this.tellFirst(told, ...what);
    } else {
      this.tellEnd(told, ...what); // Each that was told of ends, also if it is deleted meanwhile
    }
  }

  // --- What each has --------------------------------------------------------------------------------------------------------------------

  cellCount(): number {
    return this.states.length;
  }
  state(index: number): CellState {
    return this.states[index] ?? NO_CELL;
  }
  step(): number {
    const step = this.amountStep();
    return step > 0 && step <= 1 ? step : 0.05;
  }
  least(): number {
    return this.twoSided() ? -1 : 0;
  }
  way(): Way {
    return new Way({ min: this.least(), max: 1, step: this.step(), marks: this.amountMarks() });
  }
  fit(amount: number): number {
    return Number.isFinite(amount) ? clamp(this.least(), amount, 1) : 0;
  }
  isHeldAt(index: number): boolean {
    return this.state(index).kept || this.#hands.some((one) => one.index === index);
  }
  /** Whether any hand has one of them. */
  protected inHands(): boolean {
    return this.#hands.length > 0;
  }
  /** Whether it can be switched, and whether its amount can be changed, if all of it can. */
  isFree(part: "on" | "amount"): boolean {
    return !this.off(part);
  }
  override canUse(_stop: number): boolean {
    return this.isFree("on") || this.isFree("amount");
  }
  /** What the app says of one. The amount of one that a hand has and changed goes by the hand until it lets go, as the app may not know it yet. */
  protected sayAmount(index: number, amount: number): void {
    const name = this.stopName(index);
    if (index >= 0 && !this.waitsFor(name, () => this.sayAmount(this.states.findIndex((_, i) => this.stopName(i) === name), amount))) {
      this.states = this.states.with(index, { ...this.state(index), amount: this.fit(amount) });
      this.changed();
    }
  }
  /** The same of all. */
  protected sayAll(all: readonly CellState[]): void {
    const held = all.map((_, i) => this.hasFinger(this.stopName(i)));
    const next = all.map((one, i) => (held[i] ? { ...one, amount: this.state(i).amount } : one));
    if (!same(next, this.states)) {
      this.states = next;
      this.changed();
    }
    for (const [i, one] of all.entries()) {
      if (held[i]) {
        this.sayAmount(i, one.amount);
      }
    }
  }
  /** The one that a hand has, or -1. */
  heldByHand(): number {
    return this.#hands.at(-1)?.index ?? -1;
  }
  /** The one to name beside the label, or -1. */
  inView(): number {
    const hand = this.heldByHand();
    return hand >= 0 ? hand : this.markedStop();
  }
  /** What an amount of 1 is to others and as it is written, and in which unit. Null: percent. */
  protected amountIn(): { most: number; unit: string } | null {
    return null;
  }
  /** The app's own words for amounts, if it has any. */
  protected amountSays(): Says {
    return null;
  }
  #own(index: number): string | null {
    return ownWords(this.amountSays(), this.state(index).amount, (one) => this.fit(one));
  }
  percent(index: number): string {
    const own = this.#own(index);
    if (own !== null) {
      return own || this.onStage.word("not_known");
    }
    const { most, unit } = this.amountIn() ?? { most: 100, unit: "%" };
    return numberText(this.state(index).amount * most, this.step() * most, unit);
  }
  /** "on, 40%", or "off, 40% kept". */
  protected stateWords(index: number): string {
    const { onStage: stage } = this;
    const { on, amount } = this.state(index);
    const is = on || amount !== 0 ? stage.word(on ? "cell_on" : "cell_kept", { amount: this.percent(index) }) : stage.word("cell_off");
    return stage.joined(is, this.isHeldAt(index) ? stage.word("held") : "");
  }
  wordsAt(index: number): string {
    return this.stateWords(index);
  }

  // --- What is done with them -------------------------------------------------------------------------------------------------------------

  #switch(index: number): void {
    const one = this.states[index];
    if (one && this.isFree("on")) {
      one.on = !one.on;
      this.switchedOn(one);
      this.changed();
      this.tellOn(index, one.on);
    }
  }
  /** Before anybody hears of it. */
  protected switchedOn(_one: CellState): void {}
  putAmount(index: number, wanted: number): boolean {
    const one = this.states[index];
    const amount = this.fit(wanted);
    if (!one || one.amount === amount) {
      return false;
    }
    one.amount = amount;
    this.outdated(this.stopName(index));
    this.changed();
    this.tellAmount(index, amount);
    return true;
  }
  /** Whoever changes the amount of one that a hand has did what that is held for, wherever the turning came from. Then letting go doesn't switch it. */
  #turnedWhileHeld(index: number): void {
    for (const hand of this.#hands.filter((one) => one.index === index)) {
      hand.used = true;
      this.fingerHas(this.stopName(index));
    }
  }
  protected nudgeAt(index: number, steps: number): boolean {
    if (steps !== 0) {
      this.#turnedWhileHeld(index);
    }
    this.#leaving = 0;
    return steps !== 0 && this.putAmount(index, this.way().moved(this.state(index).amount, steps));
  }
  /** By a person at a dial, who stops on a mark. */
  protected dialed(index: number, steps: number): void {
    if (steps !== 0 && index >= 0 && index < this.states.length) {
      this.#turnedWhileHeld(index);
      const { value, leaving } = this.way().turned(this.state(index).amount, steps, this.#leaving);
      this.#leaving = leaving;
      this.putAmount(index, value);
    }
  }
  /** What a hand holds one for was something else, such as a fader that was moved meanwhile: letting go neither switches nor presses it then. */
  useHold(): void {
    for (const hand of this.#hands) {
      hand.used = true;
    }
  }
  /** Both ends of a press at once, as a screen reader's click has it. */
  override activate(stop: number): void {
    if (stop >= 0 && stop < this.states.length) {
      this.#switch(stop);
    }
  }

  // --- Hands ----------------------------------------------------------------------------------------------------------------------------------

  override heldDown(): boolean {
    return true;
  }
  override turnsWhileDown(): boolean {
    return true;
  }
  #take(by: Hand["by"], index: number): void {
    this.#let(by);
    this.#leaving = 0;
    this.#hands.push({ by, index, used: false });
    this.changed();
    this.tellHeld(index, true);
  }
  /** The amount of what no hand turned, or not any more, is what the app says from now on. */
  #amountsLeft(): void {
    const turned = new Set(this.#hands.filter((one) => one.used).map((one) => this.stopName(one.index)));
    for (const name of this.inFingers().filter((one) => !turned.has(one))) {
      this.handGone(name);
    }
  }
  /** It isn't held any more. Gives the hand that had it. */
  #let(by: Hand["by"]): Hand | null {
    const hand = this.#hands.find((one) => one.by === by);
    if (!hand) {
      return null;
    }
    this.#hands = this.#hands.filter((one) => one !== hand);
    if (typeof by === "number" && !this.#hands.some((one) => one.by !== "dial")) {
      this.onStage.keepDown(this, false);
    }
    this.#amountsLeft();
    this.changed();
    this.tellHeld(hand.index, false); // What comes of that is so before anything is switched
    return hand;
  }
  override pushed(down: boolean): void {
    if (down) {
      this.#take("dial", this.onStage.focusedStop());
      return;
    }
    const hand = this.#let("dial");
    // Not if it lets go because it can't be used any more
    if (hand && !hand.used && this.usable()) {
      this.activate(hand.index);
    }
  }
  fingerDown(finger: number, index: number): void {
    if (this.usable() && this.canUse(index)) {
      this.onStage.keepDown(this, true);
      this.#take(finger, index);
    }
  }
  /** `meant`: it went up there, and wasn't taken away by the page. Then it switches the pad, unless its amount was changed. */
  fingerUp(finger: number, meant: boolean): void {
    const hand = this.#let(finger);
    if (hand && !hand.used && meant && this.usable()) {
      this.onStage.focus(this, hand.index);
      this.onStage.moveDom(this.stopElement(hand.index));
      this.activate(hand.index);
    }
  }
  override interrupted(): void {
    for (const { by } of [...this.#hands]) {
      this.#let(by);
    }
  }
  override keysLeft(): void {
    this.#let("dial"); // A finger may still be on another one
  }
  override arrow(arrow: "left" | "right" | "up" | "down"): number {
    const goes = this.#hands.length ? arrow === "right" || arrow === "up" : arrow === "right" || arrow === "down";
    return goes ? 1 : -1;
  }
  override turned(steps: number): void {
    const hand = this.#hands.at(-1);
    if (hand) {
      hand.used = true;
      this.dialed(hand.index, steps);
    }
  }
  /** After others came or went before them: where each is now, or -1 if it is gone. */
  protected handsMoved(to: (index: number) => number): void {
    this.#hands = this.#hands.map((one) => ({ ...one, index: to(one.index) })).filter((one) => one.index >= 0);
    this.#amountsLeft();
  }

  // --- For others ---------------------------------------------------------------------------------------------------------------------------

  /** What its switch is called. The kit has no word for that, as it is what the whole does, and only the app may. */
  switchName(index: number): string {
    const [label, part] = [this.nameOf(index), this.heardPart("on", "")];
    return part ? this.onStage.word("label_and_part", { label, part }) : label;
  }
  amountName(index: number): string {
    return this.onStage.word("label_and_part", { label: this.nameOf(index), part: this.heardPart("amount", this.onStage.word("part_amount")) });
  }
  protected describeOne(index: number, withAmount = true): Affordance[] {
    const { on, amount } = this.state(index);
    const says = this.#own(index);
    const id = this.id() + this.endingOf(index);
    const { most, unit } = this.amountIn() ?? { most: 1, unit: "" };
    const standard = this.amountStandard();
    const { marks } = this.way();
    const more = {
      ...(unit ? { unit } : {}),
      ...(marks.length ? { marks: marks.map(({ value, word }) => markOf({ value: tidy(value * most), word })), markValues: marks.map(({ value }) => tidy(value * most)) } : {}),
      ...(standard === null ? {} : { default: tidy(this.fit(standard) * most) }),
    };
    return [
      this.toggle(on, { id, label: this.switchName(index), ...(this.isHeldAt(index) ? { held: true } : {}), ...this.sayOff("on") }),
      ...(withAmount
        ? [this.range(tidy(amount * most), this.least() * most, most, tidy(this.step() * most), { ...more, id: id + this.amountEnding(), label: this.amountName(index), ...(says === null ? {} : { says }), ...this.sayOff("amount") })]
        : []),
    ];
  }
  protected performOn(index: number, operation: Operation): Result {
    return switched(operation, this.state(index).on, () => this.#switch(index));
  }
  protected performAmount(index: number, operation: Operation): Result {
    if (operation.op === "nudge") {
      return this.nudgeAt(index, operation.delta) ? "done" : "no_effect";
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    if (operation.option || operation.at !== undefined || typeof operation.value !== "number" || !Number.isFinite(operation.value)) {
      return "bad_arguments";
    }
    this.#turnedWhileHeld(index);
    this.#leaving = 0;
    this.putAmount(index, this.way().fit(operation.value / (this.amountIn()?.most ?? 1)));
    return "done";
  }
}
