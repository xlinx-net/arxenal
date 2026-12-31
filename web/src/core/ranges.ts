// A value on its way from the lowest to the highest: where it is, where a step leads, and which values matter. Nothing in here knows a component. The rules are
// those of ../catalogue/cases/ranges.json.
import type { Mark, ValueText } from "../generated/options.ts";
import { atOf, digitsFor, type FittedScale, fitted, MOST_STEPS, nudged, type RangeScale, shareOf, stepAt, STEPS, valueAt } from "../scales.ts";
import { scaleOf } from "../series.ts";
import { clamp, numberText, precise, rounded, tidy, unitAfter, within } from "./text.ts";

/** A mark on its step. With a scale it has both. */
export interface PlacedMark {
  readonly value: number;
  readonly at?: number;
  readonly word: string;
}
export interface WayOptions {
  min: number;
  max: number;
  step: number;
  scale?: RangeScale | null;
  steps?: number;
  marks?: readonly Mark[];
}
/** Where what is lit begins. */
export type FillFrom = "zero" | "start" | "none";

/** The way of one range, with or without a scale. */
export class Way {
  readonly step: number;
  /** 0 without a scale. */
  readonly steps: number;
  readonly fitted: FittedScale;
  /** From the lowest on. Two on one step are one. */
  readonly marks: readonly PlacedMark[];

  constructor({ min, max, step, scale = null, steps = 0, marks = [] }: WayOptions) {
    this.step = step > 0 && Number.isFinite(step) ? step : 1;
    this.steps = scale === null && !(steps > 0) ? 0 : steps > 0 ? Math.max(1, Math.min(Math.trunc(steps), MOST_STEPS)) : STEPS;
    this.fitted = fitted(this.steps ? (scale ?? "even") : "even", min, max);
    const placed = marks.flatMap((one): PlacedMark[] => {
      const { value = null, at = null, word = "" } = one;
      const known = value !== null && Number.isFinite(value);
      if (this.scaled && at !== null) {
        // The ends are the ends, and the step goes before the value
        const own = known && at > 0 && at < this.steps && this.at(value) === at;
        return at >= 0 && at <= this.steps ? [{ value: own ? value : valueAt(this.fitted, this.steps, at), at, word }] : [];
      }
      if (!known || value < this.min || value > this.max) {
        return [];
      }
      if (!this.scaled) {
        return [{ value: this.fit(value), word }];
      }
      const step = this.at(value);
      return [{ value: step > 0 && step < this.steps ? value : valueAt(this.fitted, this.steps, step), at: step, word }];
    });
    placed.sort((a, b) => a.value - b.value);
    this.marks = placed.filter((one, i) => i === 0 || (this.scaled ? one.at !== placed[i - 1]?.at : one.value !== placed[i - 1]?.value));
  }

  get min(): number {
    return this.fitted.min;
  }
  get max(): number {
    return this.fitted.max;
  }
  get scaled(): boolean {
    return this.steps > 0;
  }
  /** How many steps go all the way. */
  count(): number {
    return this.scaled ? this.steps : Math.max(1, Math.trunc(tidy((this.max - this.min) / this.step)));
  }
  /** Between its ends. What isn't a number, such as that of an empty field, is `otherwise`: the lowest, if nobody says what it was before. */
  kept(value: number, otherwise = this.min): number {
    return within(this.min, value, this.max, otherwise);
  }
  /** What somebody else says that it is: with a scale as it is, also between two steps, and without one on a step. */
  taken(value: number, otherwise = this.min): number {
    return !Number.isFinite(value) ? otherwise : this.scaled ? this.kept(value) : this.fit(value);
  }
  share(value: number): number {
    return shareOf(this.fitted, value);
  }
  /** Where that is drawn: on its step, also a value or a mark that lies between two. */
  place(value: number): number {
    return this.scaled ? this.at(value) / this.steps : this.share(value);
  }
  /** The nearest step, only with a scale, and the value of a step. */
  at(value: number): number {
    return atOf(this.fitted, this.steps, value);
  }
  value(at: number): number {
    // One with a mark has the very value of that. The ends are always the ends
    const marked = at > 0 && at < this.steps ? this.marks.find((one) => one.at === at) : undefined;
    return marked?.value ?? valueAt(this.fitted, this.steps, at);
  }
  /** Without a scale: how many steps from the lowest one, and the value there. */
  #stepsTo(value: number): number {
    return Math.round((this.kept(value) - this.min) / this.step + 1e-5);
  }
  /** Counted from 0 where 0 is on a step, and multiplied once: so it is the number that somebody would write for it. */
  #valueOn(steps: number): number {
    const below = this.min / this.step;
    const whole = Math.round(below);
    const value = Math.abs(below - whole) < 1e-6 * Math.max(1, Math.abs(below)) ? (whole + steps) * this.step : this.min + steps * this.step;
    return clamp(this.min, precise(value, 15), this.max) || 0; // Not -0
  }
  /** To a step. */
  fit(value: number): number {
    return this.scaled ? this.value(this.at(value)) : this.#valueOn(this.#stepsTo(value));
  }
  /** What a finger means there. */
  under(share: number): number {
    // On the way itself, where the steps lie evenly
    return this.scaled ? this.value(stepAt(this.steps, share)) : this.fit(this.min + (this.max - this.min) * clamp(0, share, 1));
  }
  /** So many steps on, as far as there are any. From between two, where an app or a spring may have put it, the first one goes to the nearest on that side. */
  moved(from: number, by: number): number {
    if (this.scaled) {
      return this.value(nudged(this.steps, this.at(from), by));
    }
    const near = this.fit(from);
    const first = by !== 0 && Math.abs(near - from) > this.step * 1e-3 && by > 0 === near > from ? Math.sign(by) : 0;
    return this.#valueOn(this.#stepsTo(from) + by - first);
  }
  /**
   * The same by a dial. It stops on a mark, and one more step in the same direction goes on from it: `leaving` is that direction, or 0, and is kept from one
   * turn to the next. So three steps one by one lead to where three at once do.
   */
  turned(from: number, steps: number, leaving: number): { value: number; leaving: number } {
    const by = Math.sign(steps);
    if (!this.marks.length) {
      return { value: this.moved(from, steps), leaving: 0 };
    }
    let now = from;
    let way = leaving;
    for (let left = Math.abs(steps); left > 0; left--) {
      if (way === by) {
        way = 0; // The one more that it takes
        continue;
      }
      way = 0;
      let to = this.moved(now, by);
      const before = this.markAt(now);
      for (const one of this.marks) {
        if (one !== before && (by > 0 ? one.value > now && one.value <= to : one.value < now && one.value >= to)) {
          to = one.value;
          way = by;
        }
      }
      if (to === now) {
        break; // Its end
      }
      now = to;
    }
    return { value: now, leaving: way };
  }
  /** The one that this value is on. */
  markAt(value: number): PlacedMark | null {
    return this.marks.find((one) => (this.scaled ? one.at === this.at(value) : Math.abs(one.value - value) <= this.step * 1e-3)) ?? null;
  }
  /** What is lit while the value is there, in shares of the way. `from`, a value of its own, goes before `fill`, but not before none. */
  lit(value: number, fill: FillFrom, from: number | null = null): { from: number; to: number } {
    if (fill === "none") {
      return { from: 0, to: 0 };
    }
    const begins = from !== null && Number.isFinite(from) ? this.place(from) : fill === "zero" && this.min < 0 && this.max > 0 ? this.place(0) : 0;
    const at = this.place(value);
    return { from: Math.min(at, begins), to: Math.max(at, begins) };
  }
  /** The value as it is written: with a scale as exactly as it takes to tell it from the next step, and otherwise as exact as a step is. */
  text(value: number, unit = ""): string {
    if (!this.scaled) {
      return numberText(value, this.step, unit);
    }
    const at = this.at(value);
    const digits = digitsFor(this.value(at < this.steps ? at + 1 : at - 1) - this.value(at));
    return Number(rounded(value, Number(`1e-${digits}`)).toFixed(digits)) + unitAfter(unit);
  }

  /** The numbers to write beside it: those of the points of its scale, powers of ten on a logarithmic one, or else round ones. At most so many. */
  ruled(most: number): number[] {
    const count = Math.max(2, most);
    const { scale } = this.fitted;
    if (typeof scale !== "string") {
      const every = Math.floor((scale.length + count - 1) / count);
      return scale.filter((_, i) => i % every === 0).map((one) => one.value);
    }
    if (scale === "log") {
      let all: number[] = [];
      for (const times of [[1, 2, 5], [1, 3], [1]]) {
        all = [];
        for (let power = Math.floor(Math.log10(this.min) + 1e-9); 10 ** power <= this.max; power++) {
          all.push(...times.map((time) => tidy(time * 10 ** power)).filter((value) => value >= this.min * (1 - 1e-6) && value <= this.max * (1 + 1e-6)));
        }
        if (all.length <= count) {
          break;
        }
      }
      return all;
    }
    const { low, high, step } = scaleOf([this.min, this.max], false, count);
    const lines = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, i) => rounded(low + i * step, step));
    return lines.filter((value) => value >= this.min - step * 1e-3 && value <= this.max + step * 1e-3);
  }
}

/** What to write in place of a number, or nothing. */
export function saidOf(says: readonly ValueText[] | ((value: number) => string) | null | undefined, value: number): string {
  if (typeof says === "function") {
    return says(value) || "";
  }
  return says?.find((one) => Math.abs(one.value - value) <= 1e-4 * Math.max(1, Math.abs(value)))?.text ?? "";
}

/** An app's own words for the values of one part: those of some of them, each with its value, or a function. Null or left out: the kit writes its number. */
export type Says = readonly ValueText[] | ((value: number) => string) | null;
/**
 * What a part with words of its own says, or null for one that has none, which is written as a number. Words belong to the value that they name. So as soon as a hand has
 * moved a part there are none for it, "", until the app says some for where it is now: neither those of before nor a number that may mean something else. No time is in that.
 * `kept`: what the component makes of a value that it is given.
 */
export function ownWords(says: Says | undefined, value: number, kept: (value: number) => number = (one) => one): string | null {
  if (!says) {
    return null;
  }
  if (typeof says === "function") {
    return says(value) || "";
  }
  return says.find((one) => Math.abs(kept(one.value) - value) <= 1e-6 * Math.max(1, Math.abs(value)))?.text ?? "";
}

/**
 * From when on a control with a place of its own has the value. `pickup`: from where it reaches it or goes past it on. `jump`: as soon as a hand moves it, and the value
 * goes to where it is. `scaled`: as soon as that too, and the value goes by a share of the way that is left. While nobody knows the value it is always at once.
 */
export type TakesHold = "pickup" | "jump" | "scaled";
/** Of its way: so far a hand has to move it. One at rest trembles, and hardware says by itself where it stands when it is plugged in. */
export const TOUCH = 0.02;

/**
 * A fader or a dial in the hand that can't be moved for the value, such as one without a motor after other values were recalled. Where it stands and what the
 * value is are two things then. The rules are those of `hands` in ../catalogue/cases/ranges.json, and no time is in them. A value that is null is one that nobody knows.
 */
export class Pickup {
  #at: number | null = null;
  /** Where it was when it last held nothing. */
  #rest: number | null = null;
  /** Where it was taken, and where the value was then, in shares of the way. Without it the two are together. */
  #bend: { at: number; value: number } | null = null;
  /** What the value was to be last. */
  #goal = 0;
  #has = false;

  at(): number | null {
    return this.#at;
  }
  /** The value follows it. */
  has(): boolean {
    return this.#has;
  }
  /** Where it has to go: 1 for up, -1 for down, and 0 if it has the value, isn't there, or has to go nowhere for it. */
  way(way: Way, value: number | null, how: TakesHold = "pickup"): -1 | 0 | 1 {
    return this.#at === null || this.#has || value === null || how !== "pickup" ? 0 : way.fit(this.#at) < way.fit(value) ? 1 : -1;
  }
  /** What the value is while it has it. */
  target(way: Way): number {
    const at = this.#at ?? way.min;
    if (!this.#bend) {
      return way.fit(at);
    }
    const share = way.share(at);
    const { at: from, value } = this.#bend;
    return way.under(share > from ? value + ((1 - value) * (share - from)) / (1 - from) : share < from ? (value * share) / from : value);
  }
  /** It is there now. True: the value is to be `target()`. A value between two steps counts as its nearest one: a control that comes to that has the value, and leaves it as it is. */
  moved(way: Way, to: number, value: number | null, how: TakesHold = "pickup"): boolean {
    if (!Number.isFinite(to)) {
      return false;
    }
    const before = this.#at;
    this.#at = to;
    const share = way.share(to);
    if (!this.#has) {
      const there = value === null ? 0 : way.share(value);
      const reached = value !== null && (way.fit(to) === way.fit(value) || (before !== null && (way.share(before) - there) * (share - there) <= 0));
      if (!reached) {
        // It may be what the hardware says by itself, or a hand that moved it while it had to reach the value
        if (this.#rest === null || (how === "pickup" && value !== null)) {
          this.#rest = to;
        }
        const rest = way.share(this.#rest);
        if (Math.abs(share - rest) < TOUCH - 1e-5) {
          return false; // 0.52 less 0.5 isn't quite 0.02
        }
        if (how === "scaled" && value !== null) {
          this.#bend = { at: rest, value: there };
        }
      }
      this.#has = true;
      this.#goal = value === null ? Number.NaN : way.fit(value); // It is there already. What nobody knows isn't anywhere
    }
    if (this.#bend && (share <= 0 || share >= 1) && share !== this.#bend.at) {
      this.#bend = null; // Both are at an end, and go together from there
    }
    const goal = this.target(way);
    const other = goal !== this.#goal;
    this.#goal = goal;
    return other; // It trembles, and steps are all that counts
  }
  /** By somebody else. It keeps it only where that is what it leads to. That nobody knows it is no reason to let go. */
  valueIs(way: Way, value: number | null): void {
    if (value === null || (this.#has && way.fit(value) === this.#goal)) {
      return;
    }
    if (this.#has) {
      this.letGo();
    }
    if (this.#at !== null && way.fit(this.#at) === way.fit(value)) {
      this.#has = true;
      this.#goal = way.fit(value);
    }
  }
  /** It is there now, and there is nothing that it may change: only to remember. Where the value is it has that. */
  lies(way: Way, at: number, value: number | null): void {
    if (Number.isFinite(at)) {
      this.#at = at;
      this.letGo();
      this.valueIs(way, value);
    }
  }
  /** It has to be moved again. */
  letGo(): void {
    this.#has = false;
    this.#rest = this.#at;
    this.#bend = null;
  }
  forget(): void {
    this.#at = null;
    this.letGo();
  }
}
