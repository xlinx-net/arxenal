// Dates and lengths of time. None of it knows what day or time it is: the app says so.
import { type ReactNode, useEffect } from "react";
import { idOr, Shown } from "../core/control.ts";
import { type AnyFieldOptions, Field, type PartNumber, type Piece, type Typed } from "../core/field.ts";
import * as letters from "../letters.ts";
import { hourOfTwelve, parseTime, type Time } from "../sensors.ts";
import type { Reason, ReasonId } from "../core/reasons.ts";
import { turnedBy } from "../core/shared.ts";
import type { By, StageCore } from "../core/stage.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import type { WordId } from "../core/words.ts";
import * as dates from "../dates.ts";
import {
  type CountdownHandle,
  type CountdownOptions,
  type DateFieldHandle,
  type DateFieldOptions,
  type DateRangeHandle,
  type DateRangeOptions,
  type DurationFieldHandle,
  type DurationFieldOptions,
  type StopwatchHandle,
  type StopwatchOptions,
  type TimeFieldHandle,
  type TimeFieldOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { parts } from "../generated/parts.ts";
import { define, type NumberField, rootProps, type ViewProps } from "../react/define.tsx";
import { ArcTrack, vars } from "../react/parts.tsx";
import { FieldView } from "./field.tsx";
import { MONTHS } from "./pickers.tsx";

// --- What a date and a range of dates share ----------------------------------------------------------------------------------------

interface DaysOptions extends AnyFieldOptions {
  value?: string | null;
  order?: dates.DateOrder;
  first?: string;
  last?: string;
  today?: string;
  onChange?: ((text: string, valid: boolean, by: By) => void) | null;
  onDone?: ((text: string, by: By) => void) | null;
}

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;

/** Days, months and years as parts, in one order. */
abstract class DaysField<O extends DaysOptions> extends Field<O> {
  /** One for a date, two for a range. */
  protected abstract readonly count: 1 | 2;
  #days: readonly dates.Setting[] = [];

  /** For the constructors, once `count` is there. */
  protected begin(): void {
    this.beginAgain();
    const value = this.options.value as string | null;
    const days = this.#parse(value ?? "");
    this.begins(value, !days);
    if (days) {
      this.#days = this.#days.map((one, i) => one.to(days[i] ?? one.day));
    }
  }
  protected override beginAgain(): void {
    const [first, last] = [this.#limit("first"), this.#limit("last")];
    // Turning a year goes through those that can be right, if both ends are known
    const known = first && last && first.year <= last.year;
    const start = new dates.Setting(known ? { year: first.year, month: 1, day: 1 } : { year: 2000, month: 1, day: 1 }, known ? [first.year, last.year] : undefined);
    this.#days = Array<dates.Setting>(this.count).fill(start);
  }
  #limit(which: "first" | "last"): dates.Day | null {
    return dates.parseDay(this.options[which] as string, this.order());
  }
  order(): dates.DateOrder {
    return this.options.order ?? "day_month_year";
  }
  protected which(part: number): dates.DatePart {
    return dates.partsOf(this.order())[part % 3] ?? "day";
  }
  #setting(part: number): dates.Setting {
    return this.#days[Math.trunc(part / 3)] as dates.Setting;
  }
  protected day(which: 0 | 1): dates.Day {
    return (this.#days[which] as dates.Setting).day;
  }
  override parts(): number {
    return 3 * this.count;
  }
  override suffixes(): readonly string[] {
    const three = ["-day", "-month", "-year"];
    return this.count === 1 ? three : ["-from", "-until"].flatMap((end) => three.map((part) => end + part));
  }
  override hasNote(): boolean {
    return true;
  }
  value(): string {
    return this.hasValue() ? this.#days.map((one) => dates.writeDay(one.day)).join("/") : "";
  }
  override said(): string {
    return this.value();
  }

  // --- What will do ---------------------------------------------------------------------------------------------------------

  #parse(text: string): readonly dates.Day[] | null {
    if (this.count === 2) {
      return dates.parseDays(text, this.order());
    }
    const day = dates.parseDay(text, this.order());
    return day && [day];
  }
  #wrongWith(days: readonly dates.Day[]): ReasonId | null {
    const [first, last] = [this.#limit("first"), this.#limit("last")];
    for (const day of days) {
      if (first && dates.daysBetween(first, day) < 0) {
        return "too_early";
      }
      if (last && dates.daysBetween(day, last) < 0) {
        return "too_late";
      }
    }
    const [from, until] = days;
    return from && until && dates.daysBetween(from, until) < 0 ? "ends_before_it_begins" : null;
  }
  protected override problem(): Reason | null {
    return this.because(this.#wrongWith(this.#days.map((one) => one.day)));
  }
  protected override problemOf(text: string): Reason | null {
    const days = this.#parse(text);
    return this.because(days ? this.#wrongWith(days) : this.count === 1 ? "not_a_date" : "not_a_range");
  }

  // --- Setting it -------------------------------------------------------------------------------------------------------------

  /** Valid or not. What it already is stays as a person set it: the day that was wanted, too. */
  protected override hold(text: string): void {
    const days = this.#parse(text);
    if (days && days.map(dates.writeDay).join("/") !== this.value()) {
      this.#days = this.#days.map((one, i) => one.to(days[i] ?? one.day));
      this.nowHas(true);
    }
  }
  setValue(text: string): boolean {
    return this.setText(text);
  }
  protected override takes(key: keyof O, value: Complete<O>[keyof O]): boolean {
    if (key === "first" || key === "last" || key === "order") {
      this.options[key] = value;
      const [first, last] = [this.#limit("first"), this.#limit("last")];
      const years = first && last && first.year <= last.year ? ([first.year, last.year] as const) : undefined;
      if (this.hasValue()) {
        this.#days = this.#days.map((one) => new dates.Setting(one.day, years));
      } else {
        this.beginAgain();
      }
      return true;
    }
    return super.takes(key, value);
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value(), this.isValid());
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value());
  }
  #tell(before: string): void {
    if (this.value() !== before) {
      this.changed();
      this.tellIt();
    }
  }
  /** One that is empty begins with today, which only the app knows. */
  #beginWithToday(): void {
    const today = !this.hasValue() && dates.parseDay(this.options.today as string, this.order());
    if (today) {
      this.#days = this.#days.map((one) => one.to(today));
    }
    this.cameToHave();
  }
  #with(part: number, setting: dates.Setting): void {
    this.#days = this.#days.with(Math.trunc(part / 3), setting);
  }
  protected override change(part: number, steps: number): void {
    const before = this.value();
    this.#beginWithToday();
    this.#with(part, this.#setting(part).turned(this.which(part), steps));
    this.#tell(before);
  }
  protected override enter(part: number, run: string): Typed {
    const before = this.value();
    const which = this.which(part);
    const came = this.#setting(part).typed(which, run);
    if (!came) {
      return "refused";
    }
    if (which !== "year" || came.full) {
      this.#beginWithToday(); // A year isn't one before it has all its digits
      this.#with(part, this.#setting(part).typed(which, run)?.setting ?? came.setting);
    }
    this.#tell(before);
    this.notify(); // What was typed shows, also if it isn't a year yet
    return came.full ? "full" : "more";
  }
  /** A day and a month start again at 1. A year stays, as none is the least. */
  protected override empty(part: number): void {
    const which = this.which(part);
    if (which !== "year" && this.hasValue()) {
      this.change(part, 1 - this.#setting(part).day[which]);
    }
    this.notify();
  }
  /** A year that hasn't all its digits yet. */
  protected override halfTyped(): boolean {
    return this.which(this.dialed()) === "year" && this.run() !== "" && this.run().length < 4;
  }
  protected override goesTo(letter: string, part: number): number {
    return "./- ".includes(letter) ? part + 1 : -1;
  }

  // --- How it looks, and what others get ---------------------------------------------------------------------------------------------

  #digits(part: number): string {
    const which = this.which(part);
    return String(this.#setting(part).day[which]).padStart(which === "year" ? 4 : 2, "0");
  }
  #typing(part: number): boolean {
    return this.held() && part === this.dialed() && this.run() !== "";
  }
  override pieces(): Piece[] {
    return Array.from({ length: this.parts() }, (_, part) => {
      const digits = this.which(part) === "year" ? 4 : 2;
      const text = this.#typing(part) ? this.run() : !this.hasValue() ? "-".repeat(digits) : this.#digits(part);
      const between = part % 3 ? { text: dates.separatorOf(this.order()), first: part, count: 0 } : { text: "-", first: part, count: 0, pad: 8 };
      return [...(part ? [between] : []), { text, first: part, count: 1, digits }];
    }).flat();
  }
  override partText(part: number): string {
    return this.#typing(part) ? this.run() : !this.hasValue() ? "" : this.#digits(part);
  }
  override spoken(part: number): string {
    const month = !this.hasValue() || this.which(part) !== "month" ? undefined : MONTHS[this.#setting(part).day.month - 1];
    return month ? this.onStage.word(month) : this.partText(part);
  }
  override partName(part: number): string {
    const all = this.count === 1 ? parts.date_field : parts.date_range;
    return this.partIn(all.find((one) => one.when.order === this.order())?.words ?? [], part);
  }
  /** That very day, month or year. While there is no date the others are those of the day that a hand would begin with (314). */
  protected override setPartTo(part: number, to: number): boolean {
    const before = this.value();
    this.#beginWithToday();
    this.#with(part, this.#setting(part).at(this.which(part), to));
    this.#tell(before);
    return true;
  }
  override numberOf(part: number): PartNumber {
    const which = this.which(part);
    const setting = this.#setting(part);
    return { value: setting.day[which], min: setting.least(which), max: setting.most(which), suffix: `${this.count === 1 ? "" : part < 3 ? "-from" : "-until"}-${which}` };
  }
}

class DateFieldModel extends DaysField<DateFieldOptions> implements DateFieldHandle {
  readonly what = "date";
  protected readonly count = 1;

  constructor(stage: StageCore, options: Complete<DateFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.begin();
  }
  /** Its weekday, and the number of the week. */
  override note(): string {
    if (!this.hasValue()) {
      return "";
    }
    const { onStage: stage } = this;
    const weekday = stage.word(WEEKDAYS[dates.weekdayOf(this.day(0))] ?? "sunday");
    return this.options.week ? stage.word("weekday_and_week", { weekday, week: dates.weekOf(this.day(0), this.options.firstWeekday).week }) : weekday;
  }
}
export const DateField = /* @__PURE__ */ define<DateFieldOptions, DateFieldHandle, DateFieldModel>("date_field", DateFieldModel, FieldView, defaults.date_field, begins.date_field);

class DateRangeModel extends DaysField<DateRangeOptions> implements DateRangeHandle {
  readonly what = "dates";
  protected readonly count = 2;

  constructor(stage: StageCore, options: Complete<DateRangeOptions>, common: CommonProps) {
    super(stage, options, common);
    this.begin();
  }
  /** Both ends count. */
  days(): number {
    return !this.hasValue() ? 0 : Math.max(0, dates.daysBetween(this.day(0), this.day(1)) + 1);
  }
  override note(): string {
    return !this.hasValue() ? "" : this.onStage.word("days_long", { n: this.days() });
  }
  override breaks(): boolean {
    return true;
  }
  override keepsRows(): boolean {
    return true;
  }
  override rowOf(part: number, rows: number): number {
    return Math.trunc((part * rows) / 6);
  }
}
export const DateRange = /* @__PURE__ */ define<DateRangeOptions, DateRangeHandle, DateRangeModel>("date_range", DateRangeModel, FieldView, defaults.date_range, begins.date_range);

// --- DurationField -----------------------------------------------------------------------------------------------------------------------

const LENGTHS = ["days", "hours", "minutes", "seconds"] as const;
const EACH = { days: 86400, hours: 3600, minutes: 60, seconds: 1 } as const;

class DurationFieldModel extends Field<DurationFieldOptions> implements DurationFieldHandle {
  readonly what = "duration";
  #seconds = 0;

  constructor(stage: StageCore, options: Complete<DurationFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#seconds = this.#parse(String(options.value ?? "")) ?? 0;
    this.begins(options.value);
  }
  protected override inIt(): string {
    return String(this.value());
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value() ?? "");
  }
  /** How far it goes in one step, in seconds. In whole minutes at least where it has no part for seconds. */
  #step(): number {
    const { step, seconds } = this.options;
    return Math.max(dates.isStep(step) ? step : 1, seconds ? 1 : 60);
  }
  #hasSeconds(): boolean {
    return this.#step() < 60;
  }
  /** How far a step of this part goes: the last one has the steps, and the others go by one. */
  #each(part: number): number {
    return part + 1 < this.parts() ? 1 : this.#step() / (this.#hasSeconds() ? 1 : 60);
  }
  #parse(text: string): number | null {
    return dates.parseLength(text, this.options.days, this.#hasSeconds());
  }
  override suffixes(): readonly string[] {
    return LENGTHS.map((one) => `-${one}`);
  }
  override parts(): number {
    return 2 + (this.options.days ? 1 : 0) + (this.#hasSeconds() ? 1 : 0);
  }
  #which(part: number): (typeof LENGTHS)[number] {
    return LENGTHS[part + (this.options.days ? 0 : 1)] ?? "seconds";
  }
  #most(part: number): number {
    const which = this.#which(part);
    return which === "days" ? dates.MOST_DAYS : which === "hours" ? (this.options.days ? 23 : dates.MOST_HOURS) : 59;
  }
  #of(part: number): number {
    return dates.splitLength(this.#seconds, this.options.days)[this.#which(part)];
  }
  /** It in seconds. */
  value(): number | "" | null {
    return !this.known() ? null : this.isEmpty() ? "" : this.#seconds;
  }
  override said(): string {
    return this.hasValue() ? dates.lengthText(this.#seconds, this.options.days, this.#hasSeconds()) : "";
  }
  #limits(seconds: number): Reason | null {
    const { min, max } = this.options;
    return this.because(seconds < min ? "too_short" : max && seconds > max ? "too_long" : seconds % this.#step() ? "between_steps" : null);
  }
  protected override problem(): Reason | null {
    return this.#limits(this.#seconds);
  }
  protected override problemOf(text: string): Reason | null {
    const seconds = this.#parse(text);
    return seconds === null ? this.because("not_a_duration") : this.#limits(seconds);
  }
  protected override beginAgain(): void {
    this.#seconds = 0;
  }
  #set(seconds: number): boolean {
    const differs = seconds !== this.#seconds;
    this.#seconds = seconds;
    return this.nowHas(differs);
  }
  protected override hold(text: string): void {
    const seconds = this.#parse(text);
    if (seconds !== null) {
      this.#set(seconds);
    }
  }
  setValue(seconds: number | "" | null): boolean {
    return this.setNumber(seconds);
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value() ?? "", this.isValid());
  }
  #put(seconds: number): void {
    if (this.#set(seconds)) {
      this.tellIt();
    }
  }
  #turnTo(part: number, to: number): void {
    this.#put(this.#seconds + (to - this.#of(part)) * EACH[this.#which(part)]);
  }
  /** From between two steps to the next one that way. */
  protected override change(part: number, steps: number): void {
    const [each, now] = [this.#each(part), this.#of(part)];
    const from = Math.trunc(now / each) + (steps < 0 && now % each ? 1 : 0);
    this.#turnTo(part, turnedBy(from, steps, (this.#most(part) + 1) / each) * each);
  }
  protected override setPartTo(part: number, to: number): boolean {
    if (to % this.#each(part)) {
      return false;
    }
    this.#turnTo(part, to);
    return true;
  }
  protected override enter(part: number, run: string): Typed {
    const most = this.#most(part);
    const typed = /^\d{1,2}$/.test(run) ? Number(run) : Number.NaN;
    if (!(typed <= most)) {
      return "refused";
    }
    this.#turnTo(part, typed);
    return run.length === 2 || typed * 10 > most ? "full" : "more";
  }
  protected override goesTo(letter: string, part: number): number {
    return ":. ".includes(letter) ? part + 1 : -1;
  }
  override hasNote(): boolean {
    return true;
  }
  /** What the dial is on. */
  override note(): string {
    return this.focusedStop() < 0 ? "" : this.onStage.word(this.#which(this.dialed()));
  }
  override pieces(): Piece[] {
    return Array.from({ length: this.parts() }, (_, part): Piece[] => [
      ...(part ? [{ text: ":", first: part, count: 0 }] : []),
      { text: this.hasValue() ? String(this.#of(part)).padStart(2, "0") : "--", first: part, count: 1, digits: 2 },
    ]).flat();
  }
  override partName(part: number): string {
    const { days } = this.options;
    return this.partIn(parts.duration_field.find((one) => one.when.days === days && one.when.seconds === this.#hasSeconds())?.words ?? [], part);
  }
  override numberOf(part: number): PartNumber {
    const [value, step] = [this.#of(part), this.#each(part)];
    return { value, min: 0, max: Math.max(value, this.#most(part) + 1 - step), step, suffix: `-${this.#which(part)}` };
  }
}
export const DurationField = /* @__PURE__ */ define<DurationFieldOptions, DurationFieldHandle, DurationFieldModel>("duration_field", DurationFieldModel, FieldView, defaults.duration_field, begins.duration_field) as NumberField<DurationFieldOptions, DurationFieldHandle>;

// --- TimeField -----------------------------------------------------------------------------------------------------------------------------

const TIME_PARTS = ["hour", "minute", "second"] as const;
type TimePart = (typeof TIME_PARTS)[number] | "half";
const TIME_WORDS = { hour: "hours", minute: "minutes", second: "seconds" } as const;
const two = (number: number): string => String(number).padStart(2, "0");
const timeText = ({ hour, minute, second }: Time): string => [hour, minute, ...(second === null ? [] : [second])].map(two).join(":");
const inSeconds = ({ hour, minute, second }: Time): number => hour * 3600 + minute * 60 + (second ?? 0);

/** A time of a day, in parts. Seconds never come or go by themselves: 06:45 and 06:45:00 are two values (295). */
class TimeFieldModel extends Field<TimeFieldOptions> implements TimeFieldHandle {
  readonly what = "time";
  #time: Time = { hour: 0, minute: 0, second: null };

  constructor(stage: StageCore, options: Complete<TimeFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.beginAgain();
    const time = this.#shown(options.value ?? "");
    this.#time = time ?? this.#time;
    this.begins(options.value, !time);
  }
  /** It has to say its seconds, as nobody else knows that it is on the minute. */
  #asksSeconds(): boolean {
    return this.options.step < 60;
  }
  protected override beginAgain(): void {
    const first = parseTime(this.options.first) ?? { hour: 0, minute: 0, second: null };
    this.#time = { ...first, second: this.#asksSeconds() ? (first.second ?? 0) : null };
  }
  /** With twelve also "6:45 PM", in the kit's words or in those letters. */
  #parse(text: string): Time | null {
    const plain = parseTime(text);
    if (plain || !this.options.twelve) {
      return plain;
    }
    for (const [half, id] of (["am", "pm"] as const).entries()) {
      for (const word of [this.onStage.word(id), id]) {
        const at = text.length - word.length;
        const time = word && at > 0 && letters.upper(text.slice(at)) === letters.upper(word) ? parseTime(text.slice(0, at).trim()) : null;
        if (time && time.hour >= 1 && time.hour <= 12) {
          return { ...time, hour: (time.hour % 12) + 12 * half };
        }
      }
    }
    return null;
  }
  /** One that it can show, whether or not it will do. */
  #shown(text: string): Time | null {
    const time = this.#parse(text);
    return time && time.second === null && this.#asksSeconds() ? null : time;
  }
  hasSeconds(): boolean {
    return this.#time.second !== null;
  }
  override parts(): number {
    return 2 + (this.hasSeconds() ? 1 : 0) + (this.options.twelve ? 1 : 0);
  }
  #which(part: number): TimePart {
    return (part === 2 && !this.hasSeconds() ? null : TIME_PARTS[part]) ?? "half";
  }
  override suffixes(): readonly string[] {
    return TIME_PARTS.map((one) => `-${one}`);
  }
  value(): string {
    return this.hasValue() ? timeText(this.#time) : "";
  }
  override said(): string {
    return this.value();
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value(), this.isValid());
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value());
  }

  // --- What will do ----------------------------------------------------------------------------------------------------------

  /** Both ends are of one day: with the first after the last none will do (296). */
  #limits(time: Time): Reason | null {
    const [first, last] = [parseTime(this.options.first), parseTime(this.options.last)];
    return this.because(first && inSeconds(time) < inSeconds(first) ? "too_early" : last && inSeconds(time) > inSeconds(last) ? "too_late" : null);
  }
  protected override problem(): Reason | null {
    return this.#limits(this.#time);
  }
  protected override problemOf(text: string): Reason | null {
    const time = this.#parse(text);
    return time && (time.second !== null) === this.hasSeconds() ? this.#limits(time) : this.because("not_a_time");
  }

  // --- Setting it --------------------------------------------------------------------------------------------------------------

  #set(time: Time): boolean {
    const differs = timeText(time) !== timeText(this.#time);
    this.#time = time;
    return this.nowHas(differs);
  }
  protected override hold(text: string): void {
    const time = this.#shown(text);
    if (time) {
      this.#set(time);
    }
  }
  setValue(text: string): boolean {
    return this.setText(text);
  }
  protected override takes(key: keyof TimeFieldOptions, value: Complete<TimeFieldOptions>[keyof TimeFieldOptions]): boolean {
    if (key === "step" || key === "first") {
      Object.assign(this.options, { [key]: value });
      if (!this.hasValue()) {
        this.beginAgain(); // A time that is there keeps its seconds, or that it has none
      }
      return true;
    }
    return super.takes(key, value);
  }
  #put(time: Partial<Time>): void {
    if (this.#set({ ...this.#time, ...time })) {
      this.tellIt();
    }
  }
  protected override change(part: number, steps: number): void {
    const { hour, minute, second } = this.#time;
    switch (this.#which(part)) {
      case "hour":
        return this.#put({ hour: turnedBy(hour, steps, 24) });
      case "minute":
        return this.#put({ minute: turnedBy(minute, steps, 60) });
      case "second":
        return this.#put({ second: turnedBy(second ?? 0, steps, 60) });
      case "half":
        return this.#put({ hour: turnedBy(hour, (steps % 2) * 12, 24) });
    }
  }
  protected override enter(part: number, run: string): Typed {
    const which = this.#which(part);
    if (which === "half" || !/^\d{1,2}$/.test(run)) {
      return "refused";
    }
    const ofTwelve = which === "hour" && this.options.twelve;
    const typed = Number(run);
    const most = which !== "hour" ? 59 : ofTwelve ? 12 : 23;
    if (typed > most || (ofTwelve && typed === 0 && run.length === 2)) {
      return "refused";
    }
    if (ofTwelve && typed === 0) {
      return "more"; // 0, and then a digit
    }
    this.#put({ [which]: ofTwelve ? (typed % 12) + (this.#time.hour >= 12 ? 12 : 0) : typed });
    return run.length === 2 || typed * 10 > most ? "full" : "more";
  }
  /** An A or a P says which half of the day it is, wherever the dial is, and so does what begins only one of the two words. */
  #halfBy(letter: string): 0 | 1 | null {
    const big = letters.upper(letter);
    if (!this.options.twelve || !big || /^\d/.test(big)) {
      return null;
    }
    const [am, pm] = (["am", "pm"] as const).map((id) => letters.upper(this.onStage.word(id)).startsWith(big));
    const isAm = big === "A" || (am && !pm);
    const isPm = big === "P" || (pm && !am);
    return isAm === isPm ? null : isPm ? 1 : 0;
  }
  protected override typedInto(letter: string): void {
    const half = this.#halfBy(letter);
    if (half === null) {
      super.typedInto(letter);
      return;
    }
    this.#put({ hour: (this.#time.hour % 12) + 12 * half });
    this.goTo(this.parts() - 1);
  }
  /** Zero, or twelve where there is no zero. Which half of the day it is stays. */
  protected override empty(part: number): void {
    const which = this.#which(part);
    if (which !== "half") {
      this.#put({ [which]: which === "hour" && this.options.twelve && this.#time.hour >= 12 ? 12 : 0 });
    }
  }
  protected override goesTo(letter: string, part: number): number {
    return ":. ".includes(letter) ? part + 1 : -1;
  }

  // --- How it looks, and what others get -----------------------------------------------------------------------------------------

  #written(which: TimePart): string {
    const { hour, minute, second } = this.#time;
    if (!this.hasValue()) {
      return "--";
    }
    switch (which) {
      case "hour":
        return this.options.twelve ? String(hourOfTwelve(hour)) : two(hour);
      case "minute":
        return two(minute);
      case "second":
        return two(second ?? 0);
      case "half":
        return this.onStage.word(hour < 12 ? "am" : "pm");
    }
  }
  override pieces(): Piece[] {
    return Array.from({ length: this.parts() }, (_, part): Piece[] => {
      const which = this.#which(part);
      const text = this.#written(which);
      return which === "half" ? [{ text, first: part, count: 1, pad: 8 }] : [...(part ? [{ text: ":", first: part, count: 0 }] : []), { text, first: part, count: 1, digits: 2 }];
    }).flat();
  }
  override hasNote(): boolean {
    return true;
  }
  /** What the dial is on. */
  override note(): string {
    const which = this.#which(this.dialed());
    return this.focusedStop() < 0 || which === "half" ? "" : this.onStage.word(TIME_WORDS[which]);
  }
  override partName(part: number): string {
    return this.#which(part) === "half" ? this.onStage.word("part_half") : this.partIn(parts.time_field[1].words, part);
  }
  override keysFor(part: number): "text" | "decimal" {
    return this.options.twelve || this.#which(part) === "half" ? "text" : "decimal"; // With an A and a P
  }
  /** The hours of all of the day, also with twelve: which half it is follows from that. */
  override numberOf(part: number): PartNumber | null {
    const which = this.#which(part);
    return which === "half" ? null : { value: this.#time[which] ?? 0, min: 0, max: which === "hour" ? 23 : 59, suffix: `-${which}` };
  }
}
export const TimeField = /* @__PURE__ */ define<TimeFieldOptions, TimeFieldHandle, TimeFieldModel>("time_field", TimeFieldModel, FieldView, defaults.time_field, begins.time_field);

// --- What counts time ------------------------------------------------------------------------------------------------------------------------

/** "1 hour, 3 minutes, 20 seconds", for who hears it. */
function spokenLength(stage: StageCore, seconds: number): string {
  const all = Math.max(0, Math.trunc(seconds));
  const length = dates.splitLength(all, all >= EACH.days);
  const count: Record<(typeof LENGTHS)[number], WordId> = { days: "n_days", hours: "n_hours", minutes: "n_minutes", seconds: "n_seconds" };
  return stage.joined(...LENGTHS.filter((one) => length[one]).map((one) => stage.word(count[one], { n: length[one] }))) || stage.word("n_seconds", { n: 0 });
}

interface CountingOptions {
  label?: string;
  elapsed?: number;
  running?: boolean;
  clock?: (() => number) | null;
  at?: number | null;
}
/** How often it looks at the clock, in milliseconds. */
const LOOKS = 100;

/** It asks the clock that it was given, or takes what the app says that one shows (`at`), and stands still without. */
abstract class Counting<O extends CountingOptions> extends Shown<O> {
  /** Before it was started last, and when that was. */
  #gone: number;
  #since = 0;
  #running: boolean;
  #next: { elapsed?: number; running?: boolean } = {};
  #drawn = "";

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps) {
    super(stage, options, common);
    this.#gone = Math.max(0, options.elapsed as number);
    this.#running = options.running as boolean;
    this.#since = this.#clock();
  }
  /** As it is drawn. */
  abstract time(): string;
  abstract reads(): string;
  protected ticked(): void {}

  override wants(): string {
    return idOr("", this.ownName());
  }
  protected override ownName(): string {
    return this.options.label ?? "";
  }
  #clock(): number {
    const now = this.options.at ?? this.options.clock?.() ?? 0;
    return Number.isFinite(now) ? now : this.#since || 0; // One that doesn't know stands still
  }
  elapsed(): number {
    return this.#gone + (this.#running ? Math.max(0, this.#clock() - this.#since) : 0);
  }
  running(): boolean {
    return this.#running;
  }
  start(): void {
    if (!this.#running) {
      this.#running = true;
      this.#since = this.#clock();
      this.notify();
    }
  }
  stop(): void {
    this.#gone = this.elapsed();
    this.#running = false;
    this.notify();
  }
  reset(): void {
    this.#gone = 0;
    this.#since = this.#clock();
    this.tick();
  }
  tick(): void {
    const now = this.time();
    if (now !== this.#drawn || (this.#running && this.onStage.metrics.animate)) {
      this.#drawn = now;
      this.notify();
    }
    this.ticked();
  }
  /** Those go by the clock, which may say something else in the same drawing. */
  protected override takes(key: keyof O, value: Complete<O>[keyof O]): boolean {
    if (key !== "elapsed" && key !== "running") {
      return false;
    }
    Object.assign(this.#next, { [key]: value });
    this.options[key] = value;
    return true;
  }
  protected override tookOver(): void {
    const { elapsed, running } = this.#next;
    this.#next = {};
    if (elapsed !== undefined) {
      this.#gone = Math.max(0, elapsed);
      this.#since = this.#clock();
    }
    if (running !== undefined && running !== this.#running) {
      (running ? () => this.start() : () => this.stop())();
    }
  }
  protected override followed(before: Complete<O>, now: Complete<O>): void {
    if (before.at !== now.at || before.elapsed !== now.elapsed) {
      this.tick();
    }
  }
}

/** Looks at the app's clock for as long as it runs. */
function useTicking(model: CountdownModel | StopwatchModel): void {
  const runs = model.running() && model.options.clock !== null && model.options.at === null;
  const { clock } = model.onStage;
  useEffect(() => (runs ? clock.every(LOOKS, () => model.tick()) : undefined), [model, runs, clock]);
}

class CountdownModel extends Counting<CountdownOptions> implements CountdownHandle {
  #done: boolean;

  constructor(stage: StageCore, options: Complete<CountdownOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#done = options.elapsed >= options.length;
  }
  length(): number {
    return Math.max(0, this.options.length);
  }
  remaining(): number {
    return Math.max(0, this.length() - this.elapsed());
  }
  setLength(ms: number): void {
    this.options.length = ms;
    this.tick();
  }
  override time(): string {
    return dates.clockText(this.remaining(), false, true);
  }
  protected override followed(before: Complete<CountdownOptions>, now: Complete<CountdownOptions>): void {
    super.followed(before, now);
    if (before.length !== now.length) {
      this.tick();
    }
  }
  protected override ticked(): void {
    const over = this.remaining() <= 0;
    const now = over && !this.#done;
    this.#done = over;
    if (now) {
      this.notify();
      this.tell(this.options.onDone);
    }
  }
  override reads(): string {
    const { onStage: stage } = this;
    const left = this.remaining();
    return stage.joined(this.label(), left ? stage.word("time_left", { time: spokenLength(stage, Math.ceil(left / 1000)) }) : stage.word("time_over"), this.running() || !left ? "" : stage.word("paused"));
  }
}

function CountdownView({ model }: ViewProps<CountdownModel>): ReactNode {
  useTicking(model);
  const { tone, size: wanted } = model.options;
  const stage = model.onStage;
  const { tiny, scale } = stage.metrics;
  const size = wanted ? wanted / scale : tiny ? 50 / scale : 200;
  const width = tiny ? 3 / scale : Math.max(4 / scale, size * 0.07);
  const share = model.length() > 0 ? model.remaining() / model.length() : 0;
  const words = model.time();
  return (
    <div
      {...rootProps(model)}
      className="arx-ring arx-countdown"
      role="timer"
      aria-label={model.reads()}
      data-arx-tone={model.running() ? tone : "neutral"}
      data-arx-paused={!model.running() || undefined}
      style={vars({ "--size": size, "--letters": words.length })}
    >
      <svg className="arx-drawing" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <ArcTrack cx={size / 2} cy={size / 2} radius={size / 2 - 1} width={width} start={0} sweep={360} to={share} kind={stage.skin.track} still />
      </svg>
      <span className="arx-countdown-words" aria-hidden="true">
        <span className="arx-countdown-time">{words}</span>
        {model.labelShown() && !tiny && size >= 150 && <span className="arx-line arx-label">{model.labelShown()}</span>}
      </span>
    </div>
  );
}
export const Countdown = /* @__PURE__ */ define<CountdownOptions, CountdownHandle, CountdownModel>("countdown", CountdownModel, CountdownView, defaults.countdown);

class StopwatchModel extends Counting<StopwatchOptions> implements StopwatchHandle {
  override time(): string {
    return dates.clockText(this.elapsed(), this.options.tenths);
  }
  override reads(): string {
    const { onStage: stage } = this;
    return stage.joined(this.label(), spokenLength(stage, this.elapsed() / 1000), this.running() ? "" : stage.word("paused"));
  }
}

function StopwatchView({ model }: ViewProps<StopwatchModel>): ReactNode {
  useTicking(model);
  return (
    <div {...rootProps(model)} className="arx-stopwatch" role="timer" aria-label={model.reads()} data-arx-paused={!model.running() || undefined}>
      {model.labelShown() && (
        <span className="arx-line arx-label" aria-hidden="true">
          {model.labelShown()}
        </span>
      )}
      {/* As wide as with hours, so that nothing moves when they come */}
      <span className="arx-stopwatch-time" aria-hidden="true" data-arx-widest={model.options.tenths ? "0:00:00.0" : "0:00:00"}>
        <span>{model.time()}</span>
      </span>
    </div>
  );
}
export const Stopwatch = /* @__PURE__ */ define<StopwatchOptions, StopwatchHandle, StopwatchModel>("stopwatch", StopwatchModel, StopwatchView, defaults.stopwatch);
