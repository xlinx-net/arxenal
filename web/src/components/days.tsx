// The time of the day, days of the week, and a date on wheels. None of it knows what time or day it is: the app says so.
import type { ReactNode } from "react";
import { Control, idOr } from "../core/control.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import { switched } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { around } from "../core/text.ts";
import { type Has, There } from "../core/there.ts";
import { columnOf } from "../core/theme.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import * as dates from "../dates.ts";
import {
  type ClockHandle,
  type ClockOptions,
  type DatePickerHandle,
  type DatePickerOptions,
  type WeekdaysHandle,
  type WeekdaysOptions,
  type WheelHandle,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Changed, define, PartContext, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { vars } from "../react/parts.tsx";
import { handsOf, hourOfTwelve, parseTime, type Time } from "../sensors.ts";
import { Wheel } from "./choose.tsx";
import { type MayHaveNone, NoneRow } from "./none.tsx";
import { MONTHS } from "./pickers.tsx";
import { Faced, FacedView, FaceDrawing, LargeNumber, partOf, Ray, sentence, sizeIn } from "./sensed.tsx";

// --- Clock -------------------------------------------------------------------------------------------------------------------------

const two = (value: number) => String(value).padStart(2, "0");

class ClockModel extends Faced<ClockOptions> implements ClockHandle {
  protected readonly what = "clock";

  time(): Time | null {
    return parseTime(this.options.time);
  }
  set(time: string): boolean {
    this.put({ time });
    return this.known();
  }
  known(): boolean {
    return this.time() !== null;
  }
  /** The digits, and which half of the day that is if it counts to twelve. */
  digits(): readonly [string, string] {
    const time = this.time();
    if (!time) {
      return ["", ""];
    }
    const { twelve } = this.options;
    const rest = [time.minute, ...(time.second === null ? [] : [time.second])].map((one) => `:${two(one)}`).join("");
    return [(twelve ? hourOfTwelve(time.hour) : two(time.hour)) + rest, twelve ? this.onStage.word(time.hour < 12 ? "am" : "pm") : ""];
  }
  protected override shows(): string {
    return this.digits().filter(Boolean).join(" ");
  }
  override caption(): string[] {
    return this.known() ? [] : [sentence(this.onStage, this.onStage.word("not_known"))];
  }
}

function ClockView({ model }: ViewProps<ClockModel>): ReactNode {
  const stage = model.onStage;
  const { tiny } = stage.metrics;
  const { digits, size } = model.options;
  const time = model.time();
  if (digits) {
    const [text, half] = model.digits();
    return (
      <FacedView model={model} kind="clock" look="quiet">
        <LargeNumber text={text || "--:--"} unit={half} quiet={!text} />
      </FacedView>
    );
  }
  const wide = sizeIn(stage, size, "face");
  const line = tiny ? 1 : stage.px(3);
  const radius = wide / 2 - line / 2;
  const out = radius - (tiny ? 2 : stage.px(8));
  const each = tiny ? 15 : wide < stage.px(150) ? 5 : 1;
  const hands = time && handsOf(time);
  return (
    <FacedView model={model} kind="clock" look="quiet">
      <FaceDrawing wide={wide}>
        <circle className="arx-face-edge" r={radius} strokeWidth={line} />
        {Array.from({ length: 60 / each }, (_, i) => i * each).map((minute) => {
          const hour = minute % 5 === 0;
          return (
            <Ray
              key={minute}
              angle={minute * 6}
              from={out - (tiny ? 2 : stage.px(minute % 15 === 0 ? 18 : hour ? 12 : 5))}
              to={out}
              className={hour ? "arx-face-quiet" : "arx-face-edge"}
              width={tiny ? 1 : stage.px(hour ? 4 : 2)}
            />
          );
        })}
        {hands && (
          <>
            {/* They stand where they are until the app says another time, and don't run back to it */}
            <Ray angle={hands.hour} from={0} to={out * 0.52} className="arx-face-ink arx-face-round" width={tiny ? 3 : Math.max(3, wide * 0.04)} />
            <Ray angle={hands.minute} from={0} to={out * 0.8} className="arx-face-ink arx-face-round" width={tiny ? 1 : Math.max(2, wide * 0.025)} />
            <g data-arx-tone="primary">
              {hands.second !== null && <Ray angle={hands.second} from={-out * 0.16} to={out * 0.88} className="arx-face-mark arx-face-round" width={tiny ? 1 : Math.max(1, wide / 100)} />}
              <circle className="arx-face-value" r={tiny ? 2 : Math.max(3, wide * 0.03)} />
            </g>
          </>
        )}
      </FaceDrawing>
    </FacedView>
  );
}
export const Clock = /* @__PURE__ */ define<ClockOptions, ClockHandle, ClockModel>("clock", ClockModel, ClockView, defaults.clock);

// --- Weekdays ------------------------------------------------------------------------------------------------------------------------

/** By their numbers. They are known by these in every language. */
const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
type DayId = (typeof DAYS)[number];
const FROM_MONDAY: readonly DayId[] = [...DAYS.slice(1), "sunday"];

class WeekdaysModel extends Control<WeekdaysOptions> implements WeekdaysHandle {
  #on: ReadonlySet<string>;

  constructor(stage: StageCore, options: Complete<WeekdaysOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#on = new Set(options.days);
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "weekdays");
  }
  override suffixes(): readonly string[] {
    return FROM_MONDAY.map((day) => `-${day}`);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return 7;
  }
  override stopName(stop: number): string {
    return this.at(stop);
  }
  override canUse(stop: number): boolean {
    return !this.off(this.at(stop));
  }
  protected override placeFor(part: string): number {
    return Array.from({ length: 7 }, (_, stop) => this.at(stop)).indexOf(part as DayId);
  }
  protected override hasPart(part: string): boolean {
    return this.placeFor(part) >= 0;
  }
  /** The one at this place on the screen. */
  at(stop: number): DayId {
    return DAYS[around(Math.trunc(this.options.firstWeekday) + stop, 7)] ?? "monday";
  }
  isOn(day: DayId): boolean {
    return this.#on.has(day);
  }
  days(): string[] {
    return FROM_MONDAY.filter((day) => this.#on.has(day));
  }
  setDays(days: string[]): void {
    const before = this.days();
    this.#on = new Set(days);
    if (this.days().join() !== before.join()) {
      this.changed();
    }
  }
  protected override takes(key: keyof WeekdaysOptions, value: Complete<WeekdaysOptions>[keyof WeekdaysOptions]): boolean {
    if (key === "days") {
      this.setDays(value as string[]);
      return true;
    }
    return false;
  }
  #flip(day: DayId): void {
    this.setDays(this.isOn(day) ? this.days().filter((one) => one !== day) : [...this.days(), day]);
    this.tell(this.options.onChange, this.days());
  }
  override activate(stop: number): void {
    this.#flip(this.at(stop));
  }
  named(day: DayId): string {
    const { onStage: stage } = this;
    const label = this.label();
    const part = this.heardPart(day, stage.word(day));
    return label ? stage.word("label_and_part", { label, part }) : part;
  }
  /** Each of them is a part of the value, so each says what is new about it. */
  override describe(): Affordance[] {
    return Array.from({ length: 7 }, (_, stop) => this.at(stop)).map((day) => this.toggle(this.isOn(day), { id: `${this.id()}-${day}`, label: this.named(day), ...this.sayOff(day) }));
  }
  override perform(which: string, operation: Operation): Result {
    const day = DAYS.find((one) => which === `${this.id()}-${one}`);
    return day ? switched(operation, this.isOn(day), () => this.#flip(day)) : "unknown";
  }
}

function WeekdaysView({ model }: ViewProps<WeekdaysModel>): ReactNode {
  const stage = model.onStage;
  return (
    <div {...rootProps(model)} className="arx-weekdays" role="group" aria-label={model.label() || undefined}>
      {model.labelShown() && (
        <span className="arx-block-head arx-line" aria-hidden="true">
          {model.labelShown()}
        </span>
      )}
      <span className="arx-weekdays-row">
        {Array.from({ length: 7 }, (_, stop) => {
          const day = model.at(stop);
          const on = model.isOn(day);
          return (
            <button
              key={day}
              type="button"
              className="arx-weekday arx-look"
              data-arx-flat=""
              data-arx-variant={on ? "solid" : stage.skin.one_bit ? "outline" : "soft"}
              data-arx-tone={on ? "primary" : "neutral"}
              aria-pressed={on}
              aria-label={model.heardPart(day, stage.word(day))}
              ref={model.stopRef(stop)}
              disabled={!model.enabled() || !model.canUse(stop)}
              aria-description={model.off(day)?.why || undefined}
              data-arx-off={!model.canUse(stop) || undefined}
              tabIndex={model.tabIndex(stop)}
              data-arx-mark={model.dialMark(stop)}
              {...pressProps(model, () => model.tapped(stop))}
            >
              <span aria-hidden="true">{model.letterFor(day, stage.word(`${day}_letter`))}</span>
            </button>
          );
        })}
      </span>
      <Changed model={model} />
    </div>
  );
}
export const Weekdays = /* @__PURE__ */ define<WeekdaysOptions, WeekdaysHandle, WeekdaysModel>("weekdays", WeekdaysModel, WeekdaysView, defaults.weekdays, begins.weekdays);

// --- DatePicker -------------------------------------------------------------------------------------------------------------------------

/** How much of the width each wheel has. */
const SHARES = { day: 17, month: 57, year: 26 } as const;

/** The years where nobody says others. They never go by the value, so one that is made anew has the same ones (321). */
const [FIRST_YEAR, LAST_YEAR] = [1900, 2099];

class DatePickerModel extends Control<DatePickerOptions> implements DatePickerHandle, MayHaveNone {
  readonly #there = new There();
  #setting: dates.Setting;
  #first: dates.Day;
  #last: dates.Day;
  /** The wheel of the days, which has to go back before there are fewer. */
  days: WheelHandle | null = null;

  constructor(stage: StageCore, options: Complete<DatePickerOptions>, common: CommonProps) {
    super(stage, options, common);
    [this.#first, this.#last] = this.#ends();
    const day = this.#parse(options.value ?? "");
    this.#setting = day ? this.#settingAt(this.#between(day)) : this.#beginning();
    this.#there.begins(options.value, options.allowEmpty && !day);
  }
  #parse(text: string): dates.Day | null {
    return dates.parseDay(text, this.options.order);
  }
  /** What the app says, or those of all years that there are without. An end that lies outside of these has 200 years of its own. */
  #ends(): readonly [dates.Day, dates.Day] {
    const [from, until] = [this.#parse(this.options.first), this.#parse(this.options.last)];
    const first = from ?? { year: until && until.year < FIRST_YEAR ? Math.max(1, until.year - 199) : FIRST_YEAR, month: 1, day: 1 };
    const last = until ?? { year: first.year > LAST_YEAR ? Math.min(dates.LAST_YEAR, first.year + 199) : LAST_YEAR, month: 12, day: 31 };
    return [first, dates.daysBetween(first, last) < 0 ? first : last];
  }
  /** Where a hand begins while there is none, or nobody knows it. */
  #beginning(): dates.Setting {
    return this.#settingAt(this.#between(this.#parse(this.options.today) ?? { year: 2000, month: 1, day: 1 }));
  }
  #between(day: dates.Day): dates.Day {
    return dates.daysBetween(this.#first, day) < 0 ? this.#first : dates.daysBetween(day, this.#last) < 0 ? this.#last : day;
  }
  #settingAt(day: dates.Day): dates.Setting {
    return new dates.Setting(day, [this.#first.year, this.#last.year]);
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "date");
  }
  override suffixes(): readonly string[] {
    return ["-day", "-month", "-year"];
  }
  /** The whole date, as with a field: only this says what is new, and takes all of a date at once. */
  override describe(): Affordance[] {
    const { onStage: stage } = this;
    return [this.action({ label: stage.word("label_and_value", { label: this.label() || sentence(stage, stage.word("date")), value: this.value() || stage.word(this.#there.word()) }) })];
  }
  override perform(_id: string, operation: Operation): Result {
    if (operation.op !== "invoke" && operation.op !== "set") {
      return "unsupported";
    }
    if (operation.op === "invoke" && operation.option === undefined) {
      const [first] = this.onStage.partsOf(this);
      if (first) {
        this.onStage.turnTo(first, 0);
      }
      return "done";
    }
    const before = this.#whole();
    const { option } = operation;
    if (option === undefined || !this.byHand(() => this.setValue(option))) {
      return "bad_arguments";
    }
    const tell = () => this.#whole() !== before && this.tell(this.options.onChange, this.value());
    // Somebody gave a whole day, or none, unless the app has put something else there
    if (this.isKept(tell, this.options.onDone, () => this.#whole())) {
      this.#sayDone();
    }
    return "done";
  }
  override changed(): void {
    super.changed();
    this.begun.is(this.#whole(), this.isByHand());
  }
  /** To any of its wheels. From one to the next is not elsewhere. */
  override comeTo(): void {
    this.begun.at(this.#whole());
  }
  override goneFrom(): void {
    if (this.known() && this.begun.other() && this.canBeUsed()) {
      this.#sayDone();
    }
  }
  #sayDone(): void {
    this.begun.at(this.#whole());
    this.tellFirst(this.options.onDone, this.value());
  }
  protected override ownName(): string {
    return this.options.label;
  }
  value(): string {
    return this.#there.has() ? dates.writeDay(this.#setting.day) : "";
  }
  /** As text, so that another one is another text. */
  #whole(): string {
    return this.#there.text(this.value());
  }
  setValue(text: string): boolean {
    if (text === "" && this.options.allowEmpty) {
      this.#hasNo("none");
      return true;
    }
    const day = this.#parse(text);
    if (!day || dates.daysBetween(day, this.#between(day)) !== 0) {
      return false;
    }
    // The same again changes nothing, not even which day was wanted
    if (this.#there.becomes("value") || dates.writeDay(day) !== this.value()) {
      this.#show(this.#settingAt(day));
    }
    return true;
  }

  // --- None, and what nobody knows ----------------------------------------------------------------------------------------------

  override valueIs(): Has {
    return this.#there.is();
  }
  known(): boolean {
    return this.#there.known();
  }
  isEmpty(): boolean {
    return this.#there.isNone();
  }
  #hasNo(has: "none" | "unknown"): void {
    if (this.#there.becomes(has)) {
      this.#show(this.#beginning());
    }
  }
  setUnknown(): void {
    this.#hasNo("unknown");
  }
  clear(): void {
    this.setValue("");
  }
  allowsNone(): boolean {
    return this.options.allowEmpty;
  }
  /** Where there may be none no more it is what it begins with, as one that is made so. */
  setAllowEmpty(allowEmpty: boolean): void {
    if (allowEmpty !== this.options.allowEmpty) {
      this.options.allowEmpty = allowEmpty;
      if (!allowEmpty && this.isEmpty()) {
        this.#there.becomes("value");
      }
      this.changed();
    }
  }
  takesNone(): void {
    const [first] = this.onStage.partsOf(this);
    if (!first || !this.onStage.focus(first) || !this.canBeUsed()) {
      return;
    }
    const tell = () => {
      this.byHand(() => this.clear());
      this.tell(this.options.onChange, "");
    };
    if (this.isKept(tell, this.options.onDone, () => this.isEmpty(), true)) {
      this.#sayDone();
    }
  }
  /** Across from the label, as in a field. */
  aside(): string {
    return this.#there.has() ? "" : this.known() ? this.onStage.word("none") : this.onStage.because("not_known").words;
  }
  protected override takes(key: keyof DatePickerOptions, value: Complete<DatePickerOptions>[keyof DatePickerOptions]): boolean {
    if (key === "value") {
      if (value === null) {
        this.setUnknown();
      } else {
        this.setValue(value as string);
      }
      return true;
    }
    if (key === "allowEmpty") {
      this.setAllowEmpty(value as boolean);
      return true;
    }
    if (key === "first" || key === "last" || key === "today") {
      this.options[key] = value as string;
      [this.#first, this.#last] = this.#ends();
      this.#show(this.#there.has() ? this.#settingAt(this.#between(this.#setting.day)) : this.#beginning());
      return true;
    }
    return false;
  }
  /** First the day goes back, so that it is still there when there are fewer. */
  #show(setting: dates.Setting): void {
    this.#setting = setting;
    this.days?.choose(setting.day.day - 1);
    this.changed();
  }
  least(part: dates.DatePart): number {
    return this.#setting.least(part);
  }
  count(part: dates.DatePart): number {
    return this.#setting.most(part) - this.#setting.least(part) + 1;
  }
  at(part: dates.DatePart): number {
    return this.#setting.day[part] - this.least(part);
  }
  /** Names of months, if there is room for all of them. Otherwise their numbers. */
  names(): boolean {
    const { metrics } = this.onStage;
    const width = this.width();
    const room = ((typeof width === "number" ? width : columnOf(metrics)) * SHARES.month) / 100;
    const longest = Math.max(...MONTHS.map((month) => [...this.onStage.word(month)].length));
    return !metrics.tiny && longest * this.onStage.px(sizes.text.title) * 0.6 <= room;
  }
  readonly items: Readonly<Record<dates.DatePart, (index: number) => string>> = {
    day: (i) => String(i + 1),
    month: (i) => (this.names() ? this.onStage.word(MONTHS[i] ?? "january") : String(i + 1)),
    year: (i) => String(this.least("year") + i),
  };
  readonly turnedTo: Readonly<Record<dates.DatePart, (index: number) => void>> = {
    day: (i) => this.#turn("day", i),
    month: (i) => this.#turn("month", i),
    year: (i) => this.#turn("year", i),
  };
  #turn(part: dates.DatePart, index: number): void {
    const before = this.value();
    const next = this.#setting.turned(part, index - this.at(part));
    const there = this.#between(next.day);
    this.#there.becomes("value");
    // Beyond an end it stays on that, without forgetting the day that was wanted
    this.byHand(() => this.#show(dates.daysBetween(next.day, there) === 0 ? next : part === "day" ? this.#settingAt(there) : next.stoppedAt(there)));
    if (this.value() !== before) {
      this.tell(this.options.onChange, this.value());
    }
  }
  named(part: dates.DatePart): string {
    const { onStage: stage } = this;
    const [label, word] = [this.label(), stage.word(`part_${part}`)];
    return label ? stage.word("label_and_part", { label, part: word }) : sentence(stage, word);
  }
}

const NUMBERS = Array.from({ length: 12 }, (_, i) => String(i + 1));

function DatePickerView({ model }: ViewProps<DatePickerModel>): ReactNode {
  const { rows, order } = model.options;
  const { tiny } = model.onStage.metrics;
  const all = dates.partsOf(order);
  return (
    <div {...rootProps(model)} className="arx-date-picker" role="group" aria-label={model.label() || undefined}>
      {model.labelShown() && (
        <span className="arx-block-head arx-date-head" aria-hidden="true">
          <span className="arx-line">{model.labelShown()}</span>
          {model.aside() && <span>{model.aside()}</span>}
        </span>
      )}
      <span className="arx-date-wheels" style={vars({ "--parts": all.map((part) => `minmax(0, ${tiny ? 1 : SHARES[part]}fr)`).join(" ") })}>
        {all.map((part) => (
          <PartContext key={part} value={partOf(model, `-${part}`)}>
            <Wheel
              label={model.named(part)}
              count={model.count(part)}
              item={model.items[part]}
              ids={part === "month" ? NUMBERS : undefined} // Not from its name, as that is another one in each language
              chosen={model.at(part)}
              rows={rows}
              loops={part !== "year"}
              width="fill"
              disabled={!model.enabled()}
              whyDisabled={model.whyDisabled()}
              onChange={model.turnedTo[part]}
              ref={
                part === "day"
                  ? (handle) => {
                      model.days = handle;
                    }
                  : undefined
              }
            />
          </PartContext>
        ))}
      </span>
      <NoneRow model={model} says={!model.labelShown()} />
      <Changed model={model} />
    </div>
  );
}
export const DatePicker = /* @__PURE__ */ define<DatePickerOptions, DatePickerHandle, DatePickerModel>("date_picker", DatePickerModel, DatePickerView, defaults.date_picker, begins.date_picker);
