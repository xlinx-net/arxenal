import { Fragment, type KeyboardEvent, type MouseEvent, type ReactNode, useId, useLayoutEffect } from "react";
import { activeFrom, isElement } from "../core/dom.ts";
import { type Arrow, Control, idOr, type Touch } from "../core/control.ts";
import { type Day, daysAfter, daysBetween, daysIn, findDay, LAST_YEAR, monthsAfter, parseDay, weekdayOf, writeDay } from "../dates.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import type { By, StageCore } from "../core/stage.ts";
import { invoked, movedTo } from "../core/shared.ts";
import { around, clamp } from "../core/text.ts";
import { type Has, There } from "../core/there.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import {
  type CalendarHandle,
  type CalendarOptions,
  type KeypadHandle,
  type KeypadOptions,
  type PinPadHandle,
  type PinPadOptions,
  type TimePickerHandle,
  type TimePickerOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { NativeRange, PartMark, useDrag, useScrollWheel, vars } from "../react/parts.tsx";
import { rowOf, Turning, WheelDrawing, wheelPitch } from "./choose.tsx";
import { type MayHaveNone, NoneRow } from "./none.tsx";

// --- Keypad ----------------------------------------------------------------------------------------------------------------------

interface DigitsOptions {
  label?: string;
  id?: string;
  digits?: number;
  onDone?: ((code: string, by: By) => void) | null;
}

/** Digits to enter a code with. */
abstract class Digits<O extends DigitsOptions> extends Control<O> {
  /** Private to the language too, so that nothing that looks through objects finds it. */
  #entered = "";
  isWrong = false;
  /** How often it was wrong, so that it shakes each time. */
  shakes = 0;

  protected override ownName(): string {
    return this.options.label ?? "";
  }
  /** How many it has. 0: any number. */
  digits(): number {
    return this.options.digits ?? 0;
  }
  /** Nothing can be entered for now. */
  locked(): boolean {
    return false;
  }
  /** What it says in place of what is entered. */
  notice(): string {
    return "";
  }
  /** How many there are, for who hears it. */
  heard(): string {
    return "";
  }
  /** What to show of the digit at this place, if anything. */
  digitAt(_place: number): string {
    return "";
  }
  /** 1 to 9, done if any number of digits will do, 0 and delete. */
  keys(): string[] {
    return ["1", "2", "3", "4", "5", "6", "7", "8", "9", ...(this.digits() ? [] : ["done"]), "0", "delete"];
  }
  override stops(): number {
    return this.digits() ? 11 : 12;
  }
  override stopName(stop: number): string {
    return this.keys()[stop] ?? "";
  }
  count(): number {
    return this.#entered.length;
  }
  protected all(): string {
    return this.#entered;
  }
  clear(): void {
    this.#entered = "";
    this.notify();
  }
  wrong(): void {
    this.isWrong = true;
    this.shakes++;
    this.clear();
  }
  onDone(told: ((code: string, by: By) => void) | null): void {
    (this.options as DigitsOptions).onDone = told;
  }
  override activate(stop: number): void {
    const key = this.keys()[stop];
    const digits = this.digits();
    this.isWrong = false;
    if (key === "delete") {
      this.#entered = this.#entered.slice(0, -1);
    } else if (key !== "done" && this.#entered.length < 32) {
      this.#entered += key;
    }
    this.notify();
    if (key === "done" || (digits > 0 && key !== "delete" && this.#entered.length >= digits)) {
      const all = this.#entered;
      this.tell(this.options.onDone, all);
      if (!this.removed && this.#entered === all) {
        this.clear();
      }
    }
  }
  /** From a real keyboard. False if it is nothing for this. */
  typed(key: string): boolean {
    const stop = /^\d$/.test(key) ? this.keys().indexOf(key) : key === "Backspace" ? this.keys().indexOf("delete") : -1;
    if (stop < 0 || !this.usable()) {
      return false;
    }
    this.activate(stop);
    const done = this.keys().indexOf("done");
    if (done >= 0 && key !== "Backspace" && this.usable()) {
      this.onStage.turnTo(this, done); // So that Enter ends it, and doesn't press the last digit that had the focus
    }
    return true;
  }
  abstract called(): string;
  nameOf(key: string): string {
    return key === "done" || key === "delete" ? this.onStage.word(key) : key;
  }
}

class KeypadModel extends Digits<KeypadOptions> implements KeypadHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.label, "keypad");
  }
  override called(): string {
    return this.label() || this.onStage.word("keypad");
  }
  entered(): string {
    return this.all();
  }
  override heard(): string {
    const [count, digits] = [this.count(), this.digits()];
    if (this.options.secret) {
      return ""; // Nobody else can count them
    }
    return digits ? `${count} / ${digits}` : String(count);
  }
  override digitAt(place: number): string {
    return this.options.secret ? "" : (this.entered()[place] ?? "");
  }
  override describe(): Affordance[] {
    const items = this.keys().map((id) => ({ id, label: this.nameOf(id) }));
    return [this.list({ items, itemsStart: 0, total: items.length, focused: this.options.secret ? -1 : this.focusedStop() }, { label: this.called() })];
  }
  override perform(_id: string, operation: Operation): Result {
    const count = this.stops();
    const now = this.focusedStop();
    if (operation.op === "move" || operation.op === "focus") {
      const to = movedTo(operation, Math.max(0, now), count);
      return typeof to === "number" ? this.lead(to) : to;
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    const at = operation.option === undefined ? (this.options.secret ? -1 : now) : this.keys().indexOf(operation.option);
    if (at < 0) {
      return "unknown_option";
    }
    this.activate(at);
    return "done";
  }
}

function DigitsView<O extends DigitsOptions>({ model }: { model: Digits<O> }): ReactNode {
  const [count, digits, notice] = [model.count(), model.digits(), model.notice()];
  const label = model.labelShown();
  let shown: ReactNode;
  if (notice) {
    shown = <span className="arx-keypad-notice">{notice}</span>;
  } else if (!count && label && !model.isWrong) {
    shown = <span className="arx-keypad-label">{label}</span>;
  } else {
    shown = Array.from({ length: digits || count }, (_, i) => {
      const digit = model.digitAt(i);
      return (
        <span key={i} className={digit ? "arx-keypad-digit" : "arx-keypad-dot"} data-arx-on={i < count || undefined}>
          {digit}
        </span>
      );
    });
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) {
      return;
    }
    // Held down it goes on by itself, and that is still one digit. Only taking away may go on
    if (event.repeat && event.key !== "Backspace" ? /^\d$/.test(event.key) : model.typed(event.key)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  return (
    <div {...rootProps(model)} className="arx-keypad" role="group" aria-label={model.called()} onKeyDown={onKeyDown}>
      <div key={model.shakes} className="arx-keypad-head" data-arx-wrong={model.isWrong || undefined} aria-hidden="true">
        {shown}
      </div>
      {/* How many there are, but never which. For a PIN not even that */}
      <span className="arx-heard" role="status">
        {notice || model.heard()}
      </span>
      {model.keys().map((key, i) => {
        const digit = key !== "done" && key !== "delete";
        return (
          <button
            key={key}
            type="button"
            className="arx-key arx-look"
            data-arx-flat=""
            data-arx-key={key}
            data-arx-variant={key === "done" ? "solid" : digit ? "soft" : "ghost"}
            data-arx-tone={key === "done" ? "primary" : "neutral"}
            aria-label={digit ? undefined : model.nameOf(key)}
            ref={model.stopRef(i)}
            disabled={!model.enabled()}
            aria-disabled={model.locked() || undefined}
            data-arx-mark={model.dialMark(i)}
            {...pressProps(model, () => model.tapped(i))}
          >
            {digit ? key : <Icon icon={key === "done" ? "check" : "backspace"} />}
          </button>
        );
      })}
    </div>
  );
}
export const Keypad = /* @__PURE__ */ define<KeypadOptions, KeypadHandle, KeypadModel>("keypad", KeypadModel, DigitsView, defaults.keypad);

/**
 * A code to get in, with tries that are counted. Nobody else gets anything of it: neither what is entered nor how much of that, in no
 * document, not for a screen reader and in no attribute. On the screen there is a dot for each digit, as a person has to see that.
 */
class PinPadModel extends Digits<PinPadOptions> implements PinPadHandle {
  #wrongOnes = 0;

  override wants(): string {
    return idOr(this.options.id, this.options.label, "pin");
  }
  override called(): string {
    return this.label() || this.onStage.word("pin");
  }
  override digits(): number {
    return clamp(1, Math.trunc(this.options.digits) || 1, 12);
  }
  #tries(): number {
    return Math.max(0, Math.trunc(this.options.tries) || 0);
  }
  isLocked(): boolean {
    return this.#tries() > 0 && this.#wrongOnes >= this.#tries();
  }
  override locked(): boolean {
    return this.isLocked();
  }
  triesLeft(): number {
    return this.#tries() ? Math.max(0, this.#tries() - this.#wrongOnes) : -1;
  }
  override notice(): string {
    const { onStage: stage } = this;
    return this.isLocked() ? stage.because("locked").words : this.#wrongOnes && this.#tries() && !this.count() ? stage.word("tries_left", { n: this.triesLeft() }) : "";
  }
  override activate(stop: number): void {
    if (!this.isLocked()) {
      super.activate(stop);
    }
  }
  override wrong(): void {
    if (this.isLocked()) {
      return;
    }
    this.#wrongOnes += this.#tries() ? 1 : 0;
    super.wrong();
    this.changed();
    if (this.isLocked()) {
      this.tell(this.options.onLocked);
    }
  }
  right(): void {
    this.#wrongOnes = 0;
    this.isWrong = false;
    this.clear();
    this.changed();
  }
  /** Only the app does this, and never time. */
  unlock(): void {
    this.right();
  }
  override describe(): Affordance[] {
    const locked = this.isLocked() && this.enabled() ? { enabled: false, why: this.onStage.because("locked").words } : {};
    return [this.action({ label: this.called(), ...locked })];
  }
  /** Others can lead somebody to it, and that is all. */
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => void this.lead(0));
  }
}
export const PinPad = /* @__PURE__ */ define<PinPadOptions, PinPadHandle, PinPadModel>("pin_pad", PinPadModel, DigitsView, defaults.pin_pad);

// --- TimePicker ---------------------------------------------------------------------------------------------------------------------

const two = (value: number) => String(value).padStart(2, "0");
const whole = (value: number) => (Number.isFinite(value) ? Math.trunc(value) : 0);

const TIME = ["hour", "minute", "second"] as const;
/** One of its wheels: the hours, the minutes, or the seconds if the time has some. */
type TimePart = 0 | 1 | 2;
const [HOUR, MINUTE, SECOND] = [0, 1, 2] as const;
/** What a wheel is called alone, and beside the label of the picker. */
const timeWords = [["hours", "part_hours"], ["minutes", "part_minutes"], ["seconds", "part_seconds"]] as const;

/** A press holds the first that can be changed, each more goes on to the next one, and the last lets go. */
class TimePickerModel extends Control<TimePickerOptions> implements TimePickerHandle {
  readonly #wheels: readonly [Turning, Turning, Turning];
  /** What it is. The minute may be between two rows: a person can only set those, but the app any. Without a second there is no wheel for it. */
  readonly #is: [number, number, number | null];
  /** What a press came to. */
  #at: number = HOUR;

  constructor(stage: StageCore, options: Complete<TimePickerOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#is = [around(whole(options.hour), 24), around(whole(options.minute), 60), secondOf(options.second)];
    this.#wheels = [new Turning(this.#is[HOUR]), new Turning(this.#rowOf(MINUTE)), new Turning(this.#rowOf(SECOND))];
  }
  wheel(part: TimePart): Turning {
    return this.#wheels[part];
  }
  /** Those that there are, from the left. */
  parts(): readonly TimePart[] {
    return this.#is[SECOND] === null ? [HOUR, MINUTE] : [HOUR, MINUTE, SECOND];
  }
  nameOf(part: TimePart): string {
    return TIME[part];
  }
  value(part: TimePart): number {
    return this.#is[part] ?? 0;
  }
  /** The row of what it is. For a minute the last that isn't after it: with steps of 7 there is none for 56 to 59. */
  #rowOf(part: TimePart): number {
    const value = this.value(part);
    return part === MINUTE ? Math.min(Math.trunc(value / this.step()), this.count(part) - 1) : value;
  }
  /** What the row in the window says. */
  shown(part: TimePart): number {
    return part === MINUTE ? this.#rowOf(part) * this.step() : this.value(part);
  }
  override suffixes(): readonly string[] {
    return ["-hour", "-minute", "-second"];
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "time");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override arrow(arrow: Arrow): number {
    return arrow === "right" || arrow === "down" ? 1 : -1;
  }
  step(part: TimePart = MINUTE): number {
    return part === MINUTE ? clamp(1, whole(this.options.step), 30) : 1;
  }
  count(part: TimePart): number {
    return part === HOUR ? 24 : Math.trunc(60 / this.step(part));
  }
  hour(): number {
    return this.#is[HOUR];
  }
  minute(): number {
    return this.#is[MINUTE];
  }
  second(): number | null {
    return this.#is[SECOND];
  }

  // --- The one that the dial changes ---------------------------------------------------------------------------------------------------

  #partOf(name: string): TimePart | undefined {
    return this.parts().find((part) => TIME[part] === name);
  }
  can(part: TimePart): boolean {
    return !this.off(TIME[part]);
  }
  protected override hasPart(name: string): boolean {
    return this.#partOf(name) !== undefined;
  }
  protected override takeUp(name: string): boolean {
    this.setPart(this.#partOf(name) ?? HOUR);
    return true;
  }
  override stops(): number {
    return 1;
  }
  override canUse(): boolean {
    return this.parts().some((part) => this.can(part));
  }
  override holds(): boolean {
    return this.canUse();
  }
  /** What it came to, or the next that can be changed. */
  override part(): TimePart {
    const all = this.parts();
    return all.find((part) => part >= this.#at && this.can(part)) ?? all.find((part) => this.can(part)) ?? HOUR;
  }
  override setPart(part: number): void {
    const before = this.part();
    this.#at = part;
    if (this.part() !== before) {
      this.notify();
    }
  }
  protected override partInHand(): string {
    return TIME[this.part()];
  }
  override nextPart(): boolean {
    const next = this.parts().find((part) => part > this.part() && this.can(part));
    this.#at = next ?? HOUR;
    return next !== undefined;
  }

  // --- What the app says --------------------------------------------------------------------------------------------------------------------

  set(hour: number, minute: number): void {
    this.#be([hour, minute]);
  }
  setSecond(second: number | null): void {
    this.options.second = second;
    const [before, now] = [this.#is[SECOND], secondOf(second)];
    if (before !== null && now !== null) {
      this.#be([null, null, now]);
    } else if (before !== now) {
      const hand = this.held() ? this.part() : HOUR;
      this.#is[SECOND] = now;
      this.#wheels[SECOND].jump(now ?? 0);
      if (now === null && (hand === SECOND || this.hasFinger("second"))) {
        this.dragLost?.(); // Its wheel is gone from under whoever had it
        this.handGone("second");
        this.onStage.letGo();
      }
      this.changed();
    }
  }
  /** Null of one that it says nothing of. A wheel under a finger stays there, and what this says of it waits. */
  #be(all: readonly [number | null, number | null, (number | null)?]): void {
    let other = false;
    for (const part of this.parts()) {
      const said = all[part] ?? null;
      if (said === null || this.waitsFor(TIME[part], () => this.#be([part === HOUR ? said : null, part === MINUTE ? said : null, part === SECOND ? said : null]))) {
        continue;
      }
      const next = around(whole(said), part === HOUR ? 24 : 60);
      if (next !== this.#is[part]) {
        other = true;
        this.#is[part] = next;
        this.#wheels[part].jump(this.#rowOf(part));
        this.#wheels[part].down(); // A finger that is on it and hasn't moved yet goes on from there
      }
    }
    if (other) {
      this.changed();
    }
  }
  protected override takes(key: keyof TimePickerOptions, value: Complete<TimePickerOptions>[keyof TimePickerOptions]): boolean {
    if (key === "hour") {
      this.#be([value as number, null]);
    } else if (key === "minute") {
      this.#be([null, value as number]);
    } else if (key === "second") {
      this.setSecond(value as number | null);
    } else if (key === "step") {
      this.options.step = value as number;
      this.#wheels[MINUTE].jump(this.#rowOf(MINUTE));
    } else {
      return false;
    }
    return true;
  }

  // --- What a person does -----------------------------------------------------------------------------------------------------------------

  /**
   * To a row. The one that is in the window already changes nothing, unless it was `named`: between two rows, a press on the one
   * that shows isn't about it.
   */
  put(part: TimePart, at: number, named = false): void {
    this.#wheels[part].go(at);
    const value = around(Math.round(at), this.count(part)) * this.step(part);
    if (value === (named ? this.value(part) : this.shown(part))) {
      this.notify();
      return;
    }
    this.#is[part] = value;
    this.outdated(TIME[part]);
    this.changed();
    const [hour, minute, second] = [this.hour(), this.minute(), this.second()];
    if (part !== SECOND) {
      this.tell(this.options.onChange, hour, minute);
    }
    if (second !== null) {
      this.tell(this.options.onTime, hour, minute, second); // Of the same moment, whatever the app has made of the first
    }
  }
  override turned(steps: number): void {
    this.#nudge(this.part(), steps);
  }
  #nudge(part: TimePart, steps: number): void {
    // Between two rows the window has the one before, so the first step down is to that
    const between = steps < 0 && this.shown(part) !== this.value(part);
    this.put(part, Math.round(this.#wheels[part].at) + steps + (between ? 1 : 0), true);
  }
  #under(x: number): TimePart {
    return (
      this.parts().findLast((part) => {
        const box = part === HOUR ? undefined : this.element?.querySelector(`[data-part="${part}"]`)?.getBoundingClientRect();
        return box !== undefined && box.width > 0 && x >= box.left - this.onStage.px(9);
      }) ?? HOUR
    );
  }
  override touch(touch: Touch): boolean {
    const part = this.#under(touch.x - touch.dx);
    const wheel = this.#wheels[part];
    if (!this.can(part)) {
      if (touch.phase !== "drag" && wheel.still) {
        wheel.go(this.#rowOf(part)); // It can't be changed since the finger took it
        this.notify();
      }
      return false;
    }
    if (touch.phase === "down") {
      wheel.down();
    } else if (touch.phase === "drag" && (this.dragsAnyWay(touch) || Math.abs(touch.dy) >= Math.abs(touch.dx))) {
      if (!this.takeDial(0, true)) {
        return true;
      }
      this.setPart(part);
      this.fingerHas(TIME[part]);
      wheel.drag(touch.dy, wheelPitch(this.onStage), this.count(part), true);
      this.notify();
      return true;
    } else if (touch.phase === "up") {
      this.put(part, wheel.nearest(this.count(part), true));
    } else if (touch.phase === "cancel") {
      wheel.cancel();
      this.notify();
    }
    return false;
  }
  pressedAt(event: MouseEvent): void {
    const on = isElement(event.target) ? event.target.closest<HTMLElement>("[data-part]")?.dataset.part : undefined;
    const part = this.parts().find((one) => String(one) === on);
    if (part !== undefined) {
      if (!this.can(part)) {
        return;
      }
      this.setPart(part);
    }
    this.tapped(0);
    const row = rowOf(event);
    if (row !== null && this.hasDial()) {
      this.put(this.part(), row);
    }
  }

  // --- For others -----------------------------------------------------------------------------------------------------------------------------

  called(part: TimePart): string {
    const [label, stage, name] = [this.label(), this.onStage, TIME[part]];
    const [alone, beside] = timeWords[part];
    return label ? stage.word("label_and_part", { label, part: this.heardPart(name, stage.word(beside)) }) : this.heardPart(name, stage.word(alone));
  }
  override describe(): Affordance[] {
    return this.parts().map((part) => {
      const [value, step] = [this.value(part), this.step(part)];
      return this.range(value, 0, Math.max(part === MINUTE ? value : 0, (this.count(part) - 1) * step), step, { id: `${this.id()}-${TIME[part]}`, label: this.called(part), ...this.sayOff(TIME[part]) });
    });
  }
  override perform(which: string, operation: Operation): Result {
    const part = this.#partOf(which.slice(this.id().length + 1));
    if (part === undefined) {
      return "unknown";
    }
    if (operation.op === "nudge") {
      return this.hasTold(() => this.#nudge(part, operation.delta)) ? "done" : "no_effect"; // That is all the way around
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    const { value } = operation;
    if (operation.option || typeof value !== "number" || !(value >= 0 && value < (part === HOUR ? 24 : 60))) {
      return "bad_arguments";
    }
    this.put(part, Math.min(Math.trunc(value / this.step(part)), this.count(part) - 1), true);
    return "done";
  }
}
const secondOf = (second: number | null): number | null => (second === null ? null : around(whole(second), 60));

function TimePickerView({ model }: ViewProps<TimePickerModel>): ReactNode {
  const { twelve } = model.options;
  useScrollWheel(model, wheelPitch(model.onStage), () => model.held());
  const text = (part: TimePart, value: number) => (part === HOUR && twelve ? String(around(value + 11, 12) + 1) : two(value));
  const half = twelve ? model.onStage.word(model.hour() < 12 ? "am" : "pm") : "";
  const parts = model.parts();
  return (
    <div {...rootProps(model, 0)} className="arx-time" role="group" aria-label={model.label() || undefined} data-arx-parts={parts.length} {...pressProps(model, (event) => model.pressedAt(event))} {...useDrag(model)}>
      {parts.map((part) => (
        <Fragment key={part}>
          {part > HOUR && <span className="arx-time-colon" aria-hidden="true" />}
          <span className="arx-wheel" data-part={part} data-arx-off={!model.can(part) || undefined} style={vars({ "--rows": 3 })}>
            <WheelDrawing turning={model.wheel(part)} count={model.count(part)} loops rows={3} item={(i) => text(part, i * model.step(part))} held={model.looksHeld() && model.part() === part} />
            <PartMark model={model} part={model.nameOf(part)} around="row" />
          </span>
        </Fragment>
      ))}
      {half && <span className="arx-time-half">{half}</span>}
      {parts.map((part) => {
        const [step, shown] = [model.step(part), model.shown(part)];
        const said = text(part, shown);
        return <NativeRange key={part} model={model} part={part} off={model.off(model.nameOf(part))} label={model.called(part)} value={shown} min={0} max={(model.count(part) - 1) * step} step={step} text={part === HOUR && half ? `${said} ${half}` : said} onSet={(value) => model.put(part, value / step, true)} />;
      })}
      <Changed model={model} />
    </div>
  );
}
export const TimePicker = /* @__PURE__ */ define<TimePickerOptions, TimePickerHandle, TimePickerModel>("time_picker", TimePickerModel, TimePickerView, defaults.time_picker, begins.time_picker);

// --- Calendar ---------------------------------------------------------------------------------------------------------------------------------

export const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"] as const;
const WEEKDAYS = ["sunday_letter", "monday_letter", "tuesday_letter", "wednesday_letter", "thursday_letter", "friday_letter", "saturday_letter"] as const;

class CalendarModel extends Control<CalendarOptions> implements CalendarHandle, MayHaveNone {
  readonly #there = new There();
  /** The one that is chosen, or if none is, the one that a hand begins with. */
  #day: Day;
  #first: Day = { year: 1, month: 1, day: 1 };
  #last: Day = { year: LAST_YEAR, month: 12, day: 31 };
  /** The days that were drawn with a mark. */
  #marks = "";

  constructor(stage: StageCore, options: Complete<CalendarOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#ends();
    const day = findDay(options.date ?? "");
    this.#day = day ? this.#between(day) : this.#beginning();
    this.#there.begins(options.date, options.allowEmpty && !day);
  }
  /** The first and the last day that will do (322). */
  #ends(): void {
    const [first, last] = [this.options.first, this.options.last].map((text) => parseDay(text, "year_month_day"));
    this.#first = first ?? { year: 1, month: 1, day: 1 };
    this.#last = last ?? { year: LAST_YEAR, month: 12, day: 31 };
    this.#last = daysBetween(this.#first, this.#last) < 0 ? this.#first : this.#last;
  }
  #between(day: Day): Day {
    return daysBetween(this.#first, day) < 0 ? this.#first : daysBetween(day, this.#last) < 0 ? this.#last : day;
  }
  willDo(day: Day): boolean {
    return daysBetween(this.#first, day) >= 0 && daysBetween(day, this.#last) >= 0;
  }
  #beginning(): Day {
    return this.#between(parseDay(this.options.today, "year_month_day") ?? { year: 2000, month: 1, day: 1 });
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "calendar");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return 1;
  }
  override holds(): boolean {
    return true;
  }
  /** Up and down go by weeks, as a month looks. */
  override arrow(arrow: Arrow): number {
    return { left: -1, right: 1, up: -7, down: 7 }[arrow];
  }
  day(): Day {
    return this.#day;
  }
  /** The day of this month that is chosen, or 0. */
  chosen(): number {
    return this.#there.has() ? this.#day.day : 0;
  }
  date(): string {
    return writeDay(this.#day);
  }
  value(): string {
    return this.#there.has() ? this.date() : "";
  }
  /** As text, so that another one is another text. */
  #whole(): string {
    return this.#there.text(this.value());
  }
  set(date: string | null): boolean {
    const day = date ? findDay(date) : null;
    if (date === "" ? !this.options.allowEmpty : date !== null && !(day && this.willDo(day))) {
      return false;
    }
    const before = this.date();
    this.#day = day ?? this.#beginning();
    if (this.#there.becomes(day ? "value" : date === null ? "unknown" : "none") || this.date() !== before) {
      this.changed();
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
  setUnknown(): void {
    this.set(null);
  }
  clear(): void {
    this.set("");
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
  /** Tells it, and that somebody is done with it, unless the app has put something else there. */
  #saysNone(): void {
    const tell = () => {
      if (!this.isEmpty()) {
        this.byHand(() => this.clear());
        this.tell(this.options.onChange, "");
      }
    };
    if (this.isKept(tell, this.options.onDone, () => this.isEmpty(), true)) {
      this.#sayDone();
    }
  }
  takesNone(): void {
    if (this.takeDial(0)) {
      this.#saysNone();
    }
  }
  /** What the app says about each day of this month. */
  marks(): boolean[] {
    const all = this.#marked();
    this.#marks = all.join();
    return all;
  }
  #marked(): boolean[] {
    const { marked } = this.options;
    const has = Array.isArray(marked) ? (day: string) => marked.includes(day) : marked;
    return Array.from({ length: this.count() }, (_, i) => has?.(writeDay(this.of(i + 1))) ?? false);
  }
  protected override followed(): void {
    if (this.#marked().join() !== this.#marks) {
      this.notify(); // Another function, or the same one, says something else
    }
  }
  protected override takes(key: keyof CalendarOptions, value: Complete<CalendarOptions>[keyof CalendarOptions]): boolean {
    if (key === "date") {
      this.set(value as string | null);
      return true;
    }
    if (key === "allowEmpty") {
      this.setAllowEmpty(value as boolean);
      return true;
    }
    if (key === "first" || key === "last" || key === "today") {
      this.options[key] = value as string;
      this.#ends();
      this.#day = this.#there.has() ? this.#between(this.#day) : this.#beginning();
      this.changed();
      return true;
    }
    return false;
  }
  override changed(): void {
    super.changed();
    this.begun.is(this.#whole(), this.isByHand());
  }
  override comeTo(): void {
    this.begun.at(this.#whole());
  }
  /** A person went elsewhere, and it is another day than when they came. */
  override goneFrom(): void {
    if (this.known() && this.begun.other() && this.canBeUsed()) {
      this.#sayDone();
    }
  }
  #sayDone(): void {
    this.begun.at(this.#whole());
    this.tellFirst(this.options.onDone, this.value());
  }
  /** By a hand, or by others: no further than the first and the last. */
  put(day: Day): void {
    const next = writeDay(this.#between(day));
    if (next !== this.value()) {
      this.byHand(() => this.set(next));
      this.tell(this.options.onChange, next);
    }
  }
  override turned(steps: number): void {
    if (this.known()) { // Else nobody knows what one day more would be
      const most = daysBetween(this.#day, steps < 0 ? this.#first : this.#last);
      this.put(daysAfter(this.#day, steps < 0 ? Math.max(steps, most) : Math.min(steps, most)));
    }
  }
  /** Whether there is a day before this month, or after it. */
  goes(by: number): boolean {
    return this.known() && this.willDo(daysAfter(this.of(by < 0 ? 1 : this.count()), by));
  }
  month(by: number): void {
    this.tapped(0);
    const there = monthsAfter(this.#day, by);
    if (this.known() && there.year >= 1) {
      this.put(there); // As far as there is one
    }
  }
  monthName(): string {
    const { months } = this.options;
    const at = this.#day.month - 1;
    return (months.length === 12 ? months[at] : undefined) ?? this.onStage.word(MONTHS[at] ?? "january");
  }
  weekdayName(index: number): string {
    const { weekdays, firstWeekday } = this.options;
    const at = around(index + firstWeekday, 7);
    return (weekdays.length === 7 ? weekdays[at] : undefined) ?? this.onStage.word(WEEKDAYS[at] ?? "sunday_letter");
  }
  dayName(day: number): string {
    return this.onStage.word("day_and_month", { day, month: this.monthName() });
  }
  count(): number {
    return daysIn(this.#day.year, this.#day.month);
  }
  of(day: number): Day {
    return { ...this.#day, day };
  }
  override touch(touch: Touch): boolean {
    if (touch.phase === "drag") {
      return Math.abs(touch.dx) > Math.abs(touch.dy);
    }
    if (touch.phase === "up" && Math.abs(touch.dx) > this.onStage.px(40)) {
      this.month(touch.dx < 0 ? 1 : -1);
    }
    return false;
  }
  override describe(): Affordance[] {
    const items = this.#offered().map((day) => ({ id: writeDay(this.of(day)), label: this.dayName(day), chosen: day === this.chosen() }));
    return [this.list({ items, itemsStart: 0, total: items.length, focused: items.findIndex((one) => one.chosen) }, { label: this.heard(this.label() || this.onStage.word("day")) })];
  }
  /** With what there is in place of a day, as no day says that. */
  heard(label: string): string {
    const { onStage: stage } = this;
    return this.#there.has() ? label : stage.word("label_and_value", { label, value: stage.word(this.#there.word()) });
  }
  /** Those of this month that will do. */
  #offered(): number[] {
    return Array.from({ length: this.count() }, (_, i) => i + 1).filter((day) => this.willDo(this.of(day)));
  }
  override perform(_id: string, operation: Operation): Result {
    switch (operation.op) {
      case "move": {
        return this.hasTold(() => this.turned(operation.delta)) ? "done" : "no_effect";
      }
      case "focus": {
        const day = this.#offered()[operation.index ?? -1];
        if (!day) {
          return "bad_arguments";
        }
        this.put(this.of(day));
        return "done";
      }
      case "set": {
        if (operation.option !== "" || !this.options.allowEmpty) {
          return "unsupported"; // None is no day of the list, so it is said as to a field, and nothing else is
        }
        this.#saysNone();
        return "done";
      }
      case "select": {
        if (operation.option === undefined) {
          return this.#there.has() ? "done" : "unknown_option";
        }
        for (const day of this.#offered()) {
          const chosen = this.of(day);
          if (writeDay(chosen) === operation.option) {
            // Somebody gave a whole day, unless the app has put another one there
            if (this.isKept(() => this.put(chosen), this.options.onDone, () => this.value(), operation.option)) {
              this.#sayDone();
            }
            return "done";
          }
        }
        return "unknown_option";
      }
      default:
        return "unsupported";
    }
  }
}

function CalendarView({ model }: ViewProps<CalendarModel>): ReactNode {
  const { firstWeekday } = model.options;
  const marks = model.marks();
  const { year, day: here } = model.day(); // Where a keyboard gets to
  const chosen = model.chosen();
  const before = around(weekdayOf(model.of(1)) - firstWeekday, 7);
  const title = useId();
  // The page's own focus goes along with the day, also when the one that had it isn't in the next month
  const inside = model.element?.contains(activeFrom(model.element)) && activeFrom(model.element) !== model.element;
  useLayoutEffect(() => {
    const there = activeFrom(model.element);
    const chosenDay = model.stopElement(0);
    if (inside && chosenDay && there !== chosenDay && (!there || there.classList.contains("arx-day"))) {
      model.onStage.moveDom(chosenDay);
    }
  });
  const weeks = Array.from({ length: Math.ceil((before + model.count()) / 7) }, (_, week) => Array.from({ length: 7 }, (_, i) => week * 7 + i - before + 1));
  const lost = !model.known();
  const { tiny } = model.onStage.metrics;
  const [notKnown, bit] = [lost ? model.onStage.because("not_known").words : "", model.onStage.skin.one_bit];
  const go = (by: number) => !model.goes(by) ? <span className="arx-calendar-go" /> : (
    <button type="button" tabIndex={-1} className="arx-calendar-go" aria-label={model.onStage.word(by < 0 ? "previous_month" : "next_month")} disabled={!model.enabled()} {...pressProps(model, () => model.month(by))}>
      <Icon icon={by < 0 ? "chevron_left" : "chevron_right"} size={sizes.icon.small} />
    </button>
  );
  return (
    <div {...rootProps(model, 0)} className="arx-calendar" role="group" aria-label={model.valueIs() === "value" ? model.label() || undefined : model.heard(model.label() || model.onStage.word("day"))} data-arx-none={model.allowsNone() || undefined} {...pressProps(model, () => model.tapped(0))} {...useDrag(model)}>
      <div className="arx-calendar-head">
        {go(-1)}
        <span id={title} aria-live="polite">
          {(tiny && notKnown) || model.onStage.word("month_and_year", { month: model.monthName(), year })}
        </span>
        {go(1)}
      </div>
      <table role="grid" aria-labelledby={title}>
        <thead>
          <tr>
            {/* In the room of the weekdays, so that nothing moves once somebody knows it */}
            {lost ? <th colSpan={7}>{notKnown}</th> : Array.from({ length: 7 }, (_, i) => (
              <th key={i} scope="col">
                {model.weekdayName(i)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]}>
              {week.map((day) => (
                <td key={day} aria-selected={day === chosen || undefined}>
                  {/* One bit has nothing fainter for those that won't do */}
                  {day >= 1 && day <= model.count() && (!bit || model.willDo(model.of(day))) && (
                    <button
                      type="button"
                      tabIndex={day === here ? 0 : -1}
                      ref={day === here ? model.stopRef(0) : undefined}
                      className="arx-day"
                      disabled={!model.enabled() || !model.willDo(model.of(day))}
                      data-arx-beyond={!model.willDo(model.of(day)) || undefined}
                      aria-label={model.dayName(day)}
                      data-arx-on={day === chosen || undefined}
                      {...pressProps(model, () => {
                        model.tapped(0);
                        model.put(model.of(day));
                      })}
                    >
                      {day}
                      {marks[day - 1] && <span className="arx-day-mark" />}
                    </button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <NoneRow model={model} says />
      <Changed model={model} />
    </div>
  );
}
export const Calendar = /* @__PURE__ */ define<CalendarOptions, CalendarHandle, CalendarModel>("calendar", CalendarModel, CalendarView, defaults.calendar, begins.calendar);
