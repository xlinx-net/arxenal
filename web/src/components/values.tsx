import type { MouseEvent, ReactNode } from "react";
import { idOr, type Said, Shown, type Touch } from "../core/control.ts";
import { ownWords, type Says, Way } from "../core/ranges.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import { Paired } from "../core/paired.ts";
import { Ranged } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { around, clamp, numberText, tidy, unitAfter, within } from "../core/text.ts";
import { columnOf } from "../core/theme.ts";
import type { CommonProps, Complete, Width } from "../core/types.ts";
import {
  type DialHandle,
  type DialOptions,
  type GaugeHandle,
  type GaugeOptions,
  type NumberHandle,
  type NumberOptions,
  type ProgressHandle,
  type ProgressOptions,
  type ProgressRingHandle,
  type ProgressRingOptions,
  type RangeSliderHandle,
  type RangeSliderOptions,
  type RatingHandle,
  type RatingOptions,
  type SkeletonHandle,
  type SkeletonOptions,
  type SliderHandle,
  type SliderOptions,
  type SparklineHandle,
  type SparklineOptions,
  type SpinnerHandle,
  type SpinnerOptions,
  type StatHandle,
  type StatOptions,
  type Tone,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { arcPath, Icon } from "../react/Icon.tsx";
import { ArcTrack, NativeRange, PartMark, polar, Track, useDrag, vars } from "../react/parts.tsx";
import { isKnown, LEAST_STEPS, type Maybe, piecesOf, spanOf, summaryOf } from "../series.ts";
import { iconSize, SpinnerDrawing } from "./controls.tsx";
import { RangeInput, SMALL_CAP, textWide, wordsThatFit } from "./ranged.tsx";

// The arcs of dials and gauges leave a gap at the bottom
const ARC_START = 225;
const ARC_SWEEP = 270;

/** Across what is drawn as large as the screen allows, in units. `edge` is left free on each side. */
export function across(stage: StageCore, size: number, edge: number): number {
  const { width, height, scale, tiny } = stage.metrics;
  return size > 0 ? size / scale : (Math.min(width, height) - (tiny ? 4 : 0)) / scale - (tiny ? 0 : 2 * edge);
}

const arcWidth = (stage: StageCore, size: number) => stage.metrics.tiny ? 5 / stage.metrics.scale : Math.min(size / 8, stage.skin.track === "thin" ? 6 : stage.skin.track_width * 1.5);

/** Its label on the left and its value on the right. */
export const Head = ({ label, value, strong = false }: { label: string; value: string; strong?: boolean }): ReactNode => (
  <span className="arx-head" aria-hidden="true">
    <span className="arx-line">{label}</span>
    <span className="arx-head-value" data-arx-strong={strong || undefined}>
      {value}
    </span>
  </span>
);

const Thumb = ({ at, held = false, off = false }: { at: number; held?: boolean; off?: boolean }): ReactNode => (
  <span className="arx-thumb" style={vars({ "--at": at })} data-arx-held={held || undefined} data-arx-off={off || undefined} />
);

/** The value under a finger on a straight track. */
const along = (track: Element | null | undefined, x: number, min: number, max: number) => {
  const box = track?.getBoundingClientRect();
  return box?.width ? min + ((max - min) * (x - box.left)) / box.width : null;
};
const trackIn = (element: HTMLElement | null) => element?.querySelector(".arx-track");

// --- Slider --------------------------------------------------------------------------------------------------------------

class SliderModel extends Ranged<SliderOptions> implements SliderHandle {
  protected override scale() {
    return this.options;
  }
  protected override canBeUnknown(): boolean {
    return true;
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag" || (Math.abs(touch.dx) < Math.abs(touch.dy) && !this.dragsAnyWay(touch))) {
      return false;
    }
    const there = this.takeDial(0, true) ? along(trackIn(this.element), touch.x, 0, 1) : null;
    if (there !== null) {
      this.fingerHas();
      this.point(there);
    }
    return true;
  }
  pressedAt(event: MouseEvent): void {
    this.tapped(0);
    const track = trackIn(this.element)?.getBoundingClientRect();
    // A screen reader's click isn't anywhere
    if (event.detail === 0 || !track?.width || event.clientY < track.top - this.onStage.px(36) || !this.held() || !this.hasDial()) {
      return;
    }
    const there = along(trackIn(this.element), event.clientX, 0, 1);
    if (there !== null) {
      this.point(there, true);
    }
  }
}

function SliderView({ model }: ViewProps<SliderModel>): ReactNode {
  const { icon, label } = model.options;
  const { tiny } = model.onStage.metrics;
  const way = model.way();
  const on = model.mark();
  const lit = model.lit();
  const width = model.width();
  const room = (typeof width === "number" ? width : columnOf(model.onStage.metrics)) / model.onStage.metrics.scale - 36 - (icon ? 40 : 0);
  const words = tiny ? [] : wordsThatFit(way, room);
  return (
    <div {...rootProps(model, 0)} className="arx-slider" {...pressProps(model, (event) => model.pressedAt(event))} {...useDrag(model)}>
      {label && <Head label={model.labelShown()} value={model.text()} strong={model.looksHeld()} />}
      <span className="arx-rail" data-arx-icon={icon ? "" : undefined} data-arx-worded={words.length > 0 || undefined}>
        {icon && <Icon icon={icon} />}
        <span className="arx-rail-track">
          <Track from={lit.from} to={lit.to} still={model.still} />
          {way.marks.map((one) => (
            <span key={one.value} className="arx-rail-mark" data-arx-on={one === on || undefined} style={vars({ "--at": way.place(one.value) })} />
          ))}
          {model.known() && <Thumb at={model.fraction()} />}
          {!model.known() && !label && (
            <span className="arx-rail-unknown" aria-hidden="true">
              {model.text()}
            </span>
          )}
          {words.map((one) => (
            <span key={one.value} className="arx-rail-word" aria-hidden="true" data-arx-on={one === on || undefined} style={vars({ "--at": way.place(one.value) })}>
              {one.word}
            </span>
          ))}
        </span>
      </span>
      <RangeInput model={model} />
      <Changed model={model} />
    </div>
  );
}
export const Slider = /* @__PURE__ */ define<SliderOptions, SliderHandle, SliderModel>("slider", SliderModel, SliderView, defaults.slider, begins.slider);

// --- RangeSlider -----------------------------------------------------------------------------------------------------------

class RangeSliderModel extends Paired<RangeSliderOptions> implements RangeSliderHandle {
  #way: Way;
  still = false;

  constructor(stage: StageCore, options: Complete<RangeSliderOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#way = new Way(this.options);
    const { min, max } = this.#way;
    Object.assign(this.options, this.#kept(options.low, options.high, min, max));
  }
  /** Between the ends, and the lower one first. What isn't a number is what it was. */
  #kept(low: number, high: number, wasLow = this.options.low, wasHigh = this.options.high): { low: number; high: number } {
    const { min, max } = this.#way;
    const from = within(min, low, max, wasLow);
    return { low: from, high: within(from, high, max, Math.max(from, wasHigh)) };
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label);
  }
  override suffixes(): readonly string[] {
    return ["-low", "-high"];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  protected override halves() {
    return ["low", "high"] as const;
  }
  low(): number {
    return this.options.low;
  }
  high(): number {
    return this.options.high;
  }
  set(low: number, high: number): void {
    this.#be(low, high);
  }
  /** What the app says of them, or null of one that it says nothing of. One that a finger has goes by the finger, and the other one is held on its side of that. */
  #be(low: number | null, high: number | null): void {
    const { low: wasLow, high: wasHigh } = this.options;
    const { min, max } = this.#way;
    if (this.hasFinger("low")) {
      if (low !== null) {
        this.waitsFor("low", () => this.#be(low, null));
      }
      this.#is({ low: within(min, wasLow, max, min), high: within(wasLow, high ?? wasHigh, max, wasHigh) });
    } else if (this.hasFinger("high")) {
      if (high !== null) {
        this.waitsFor("high", () => this.#be(null, high));
      }
      this.#is({ low: within(min, low ?? wasLow, wasHigh, wasLow), high: within(min, wasHigh, max, max) });
    } else {
      this.#is(this.#kept(low ?? wasLow, high ?? wasHigh));
    }
  }
  #is(next: { low: number; high: number }): void {
    if (next.low !== this.options.low || next.high !== this.options.high) {
      Object.assign(this.options, next);
      this.still = false;
      this.changed();
    }
  }
  step(): number {
    return this.#way.step;
  }
  min(): number {
    return this.#way.min;
  }
  max(): number {
    return this.#way.max;
  }
  fit(value: number): number {
    return this.#way.fit(value);
  }
  put(second: boolean, value: number, glide = true): void {
    const { low, high } = this.options;
    if (value === (second ? high : low) || !Number.isFinite(value)) {
      return; // It may be between two steps, and stays there
    }
    const to = this.#way.kept(value);
    const next = second ? Math.max(low, to) : Math.min(to, high);
    if (next !== (second ? high : low)) {
      this.options[second ? "high" : "low"] = next;
      this.outdated(second ? "high" : "low");
      this.still = !glide;
      this.changed();
      this.tell(this.options.onChange, this.options.low, this.options.high);
    }
  }
  fraction(value: number): number {
    return this.#way.share(value);
  }
  override arrow(arrow: "left" | "right" | "up" | "down"): number {
    return arrow === "right" || arrow === "up" ? 1 : -1;
  }
  override turned(steps: number): void {
    this.put(this.second(), this.#way.moved(this.options[this.second() ? "high" : "low"], steps));
  }
  nameOf(end: number): string {
    const [label, part] = [this.label() || this.onStage.word("value"), this.heardPart(end ? "high" : "low", "")];
    return part ? this.onStage.word("label_and_part", { label, part }) : this.onStage.word(end ? "to" : "from", { label });
  }
  /** The one that can be changed, or else the one that is nearer. */
  #nearer(value: number): boolean {
    const { low, high } = this.options;
    return !this.can(false) || (this.can(true) && (Math.abs(value - high) < Math.abs(value - low) || value > high));
  }
  override touch(touch: Touch): boolean {
    const { min, max } = this.#way;
    const track = trackIn(this.element);
    const there = along(track, touch.x, min, max);
    if (there === null || !this.canUse()) {
      return false;
    }
    if (touch.phase === "down" && this.held()) {
      this.setPart(this.#nearer(there) ? 1 : 0);
    }
    if (touch.phase !== "drag" || (Math.abs(touch.dx) < Math.abs(touch.dy) && !this.dragsAnyWay(touch))) {
      return false;
    }
    if (!this.held()) {
      const part = this.#nearer(along(track, touch.x - touch.dx, min, max) ?? there) ? 1 : 0;
      if (!this.takeDial(0, true)) {
        return true;
      }
      this.setPart(part);
    }
    this.fingerHas(this.second() ? "high" : "low");
    this.put(this.second(), this.#way.fit(there), false);
    return true;
  }
  protected override takes(key: keyof RangeSliderOptions, value: Complete<RangeSliderOptions>[keyof RangeSliderOptions]): boolean {
    if (key === "min" || key === "max" || key === "step") {
      this.options[key] = value as number;
    } else if (key !== "low" && key !== "high") {
      return false; // Both ends together, once its way is known
    }
    return true;
  }
  protected override tookOver(next: Complete<RangeSliderOptions>, said: Said): void {
    this.#way = new Way(this.options);
    this.#be(said.low ? next.low : null, said.high ? next.high : null);
  }
  setLowSays(lowSays: Says): void {
    this.options.lowSays = lowSays;
    this.changed();
  }
  setHighSays(highSays: Says): void {
    this.options.highSays = highSays;
    this.changed();
  }
  /** What is written for one end: the app's words, or else the number. */
  written(end: number, unit = this.options.unit): string {
    return this.#own(end) ?? numberText(this.options[end ? "high" : "low"], this.options.step, unit);
  }
  #own(end: number): string | null {
    const { low, high, lowSays, highSays } = this.options;
    return end ? ownWords(highSays, high, (one) => this.#way.kept(one)) : ownWords(lowSays, low, (one) => this.#way.kept(one));
  }
  heard(end: number): string {
    return this.written(end) || this.onStage.word("not_known");
  }
  /** Both, across from its label. If one has no words now, it says which one the other is. */
  words(): string {
    const { onStage: stage } = this;
    const { unit, lowSays, highSays } = this.options;
    const [low, high] = [this.written(0, lowSays || highSays ? unit : ""), this.written(1)]; // Beside words of the app's the unit isn't said for both
    return low && high ? stage.word("low_to_high", { low, high }) : low || high ? stage.word(low ? "only_from" : "only_to", { value: low || high }) : "";
  }
  /** What functions of the app said last. */
  #answered = "";
  protected override followed(): void {
    const { lowSays, highSays } = this.options;
    const now = [lowSays, highSays].map((says, end) => (typeof says === "function" ? this.written(end) : "")).join("\n");
    if (now !== this.#answered) {
      this.#answered = now;
      this.changed();
    }
  }
  override describe(): Affordance[] {
    const { low, high, unit } = this.options;
    const [lowSays, highSays] = [this.#own(0), this.#own(1)];
    const { min, max } = this.#way;
    const id = this.id();
    return [
      this.range(low, min, high, this.step(), { id: `${id}-low`, label: this.nameOf(0), unit, ...(lowSays === null ? {} : { says: lowSays }), ...this.sayOff("low") }),
      this.range(high, low, max, this.step(), { id: `${id}-high`, label: this.nameOf(1), unit, ...(highSays === null ? {} : { says: highSays }), ...this.sayOff("high") }),
    ];
  }
  override perform(which: string, operation: Operation): Result {
    const second = which === `${this.id()}-high`;
    if (operation.op === "set") {
      if (operation.option || typeof operation.value !== "number" || !Number.isFinite(operation.value)) {
        return "bad_arguments";
      }
      if (operation.value !== tidy(this.options[second ? "high" : "low"])) {
        this.put(second, this.#way.fit(operation.value)); // What it is already may be between two steps, and stays
      }
    } else if (operation.op === "nudge") {
      const end = second ? "high" : "low";
      return this.hasTold(() => this.put(second, this.#way.moved(this.options[end], operation.delta))) ? "done" : "no_effect";
    } else {
      return "unsupported";
    }
    return "done";
  }
}

function RangeSliderView({ model }: ViewProps<RangeSliderModel>): ReactNode {
  const { label, low, high } = model.options;
  const [min, max] = [model.min(), model.max()];
  const name = model.label();
  const ends = [low, high] as const;
  return (
    <div {...rootProps(model, 0)} className="arx-slider" role="group" aria-label={name || undefined} {...pressProps(model, () => model.tapped(0))} {...useDrag(model)}>
      {label && <Head label={model.labelShown()} value={model.words()} strong={model.looksHeld()} />}
      <span className="arx-rail">
        <span className="arx-rail-track">
          <Track from={model.fraction(low)} to={model.fraction(high)} still={model.still} />
          {ends.map((value, i) => (
            <Thumb key={i ? "high" : "low"} at={model.fraction(value)} held={model.showsHeld() && model.part() === i} off={!model.can(i === 1)} />
          ))}
          {ends.map((value, i) => (
            <PartMark key={i ? "high" : "low"} model={model} part={i ? "high" : "low"} around="thumb" style={vars({ "--at": model.fraction(value) })} />
          ))}
        </span>
      </span>
      {ends.map((value, i) => (
        <NativeRange
          key={i ? "high" : "low"}
          model={model}
          part={i}
          label={model.nameOf(i)}
          value={value}
          min={min}
          max={max}
          step={model.step()}
          text={model.heard(i)}
          off={model.off(i ? "high" : "low")}
          onSet={(next) => model.put(i === 1, model.fit(next))}
        />
      ))}
      <Changed model={model} />
    </div>
  );
}
export const RangeSlider = /* @__PURE__ */ define<RangeSliderOptions, RangeSliderHandle, RangeSliderModel>("range_slider", RangeSliderModel, RangeSliderView, defaults.range_slider, begins.range_slider);

// --- Dial --------------------------------------------------------------------------------------------------------------------

const RADIAN = Math.PI / 180;

export class DialModel extends Ranged<DialOptions> implements DialHandle {
  /** How far the knob of an endless one was turned. */
  #place = 0;
  /** Where the finger was that turns it, how far that brought it on its way, and the value that came of it. */
  #finger: { angle: number; share: number; value: number } | null = null;
  #dragged = false;

  protected override scale() {
    return this.options;
  }
  place(): number {
    return this.#place;
  }
  protected override canBeUnknown(): boolean {
    return true;
  }
  /** For each step as far as the ring goes for one, also where there is no further, or a mark holds it: that is what the hand did. */
  override turned(steps: number): void {
    if (this.options.endless) {
      this.#place = around(this.#place + (steps * ARC_SWEEP) / this.way().count(), 360);
      this.notify();
    }
    super.turned(steps);
  }
  protected override onlyShown(key: keyof DialOptions): boolean {
    return key === "letsThrough";
  }
  /** The share of the way at a point, or null in the middle, which may be a scroll. */
  under(x: number, y: number): number | null {
    const box = this.element?.getBoundingClientRect();
    if (!box?.width) {
      return null;
    }
    const { angle, away, middle } = polar(box, x, y);
    if (away < middle * 0.68 || away > middle * 1.12) {
      return null;
    }
    let from = angle - ARC_START;
    while (from < -45) {
      from += 360;
    }
    return clamp(0, from / ARC_SWEEP, 1);
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag") {
      const was = this.#dragged;
      this.#dragged = false;
      this.#finger = null;
      if (was && this.sprung() && touch.phase !== "down") {
        this.onStage.letGo();
      }
      return false;
    }
    const taken = this.options.endless ? this.#follow(touch) : this.#point(touch);
    this.#dragged = this.#dragged || taken;
    return taken;
  }
  #point(touch: Touch): boolean {
    if (this.under(touch.x - touch.dx, touch.y - touch.dy) === null) {
      return false;
    }
    const now = this.takeDial(0, true) ? this.under(touch.x, touch.y) : null;
    // Not across the gap from one end to the other
    if (now !== null && (!this.known() || Math.abs(now - this.fraction()) < 0.5)) {
      this.fingerHas();
      this.point(now);
    }
    return true;
  }
  /** It turns with the finger, from wherever the value is, so nothing jumps. */
  #follow(touch: Touch): boolean {
    const box = this.element?.getBoundingClientRect();
    if (!box?.width) {
      return false;
    }
    let from = this.#finger;
    if (!from) {
      const { angle, away, middle } = polar(box, touch.x - touch.dx, touch.y - touch.dy);
      if (away < middle / 4 || away > middle * 1.12) {
        return false; // Too near to its middle to turn it, or beside it
      }
      if (!this.takeDial(0, true)) {
        return true;
      }
      from = { angle, share: this.fraction(), value: this.value() };
    }
    const { angle } = polar(box, touch.x, touch.y);
    const by = around(angle - from.angle + 180, 360) - 180; // The shorter way
    this.#place = around(this.#place + by, 360);
    // The app may have said another one meanwhile
    const share = clamp(0, (from.value === this.value() ? from.share : this.fraction()) + by / ARC_SWEEP, 1);
    this.#finger = { angle, share, value: from.value };
    this.notify();
    if (!this.known()) {
      return true; // As with turns: there is nothing to go on from
    }
    this.fingerHas();
    this.point(share);
    this.#finger = { angle, share, value: this.value() };
    return true;
  }
  pressedAt(event: MouseEvent): void {
    this.tapped(0);
    const there = event.detail === 0 || this.options.endless || this.sprung() || !this.hasDial() ? null : this.under(event.clientX, event.clientY);
    if (there !== null) {
      this.point(there, true);
    }
  }
}

/** The handle at the top of an arc. Turned to where it belongs by what it is in. */
export function ArcThumb({ stage, cx, y, width }: { stage: StageCore; cx: number; y: number; width: number }): ReactNode {
  const { thumb, surface, one_bit } = stage.skin;
  if (thumb === "bar" || thumb === "square") {
    return <line className="arx-arc-bar" x1={cx} x2={cx} y1={y - width / 2 - 7} y2={y + width / 2 + 7} strokeWidth={one_bit ? 18 : 10} />;
  }
  return (
    <>
      {thumb === "round" && <circle className="arx-arc-shade" cx={cx} cy={y + 1} r={18} />}
      <circle className={thumb === "round" ? "arx-arc-knob" : "arx-arc-dot"} cx={cx} cy={y} r={18} />
      {thumb === "ring" && <circle className="arx-arc-hole" cx={cx} cy={y} r={13} />}
      {surface === "chunky" && <circle className="arx-arc-dot" cx={cx} cy={y} r={6} />}
    </>
  );
}

/** Where a point is, so far away from the middle at so many degrees. */
const onArc = (middle: number, away: number, angle: number) => ({ x: middle + away * Math.sin(angle * RADIAN), y: middle - away * Math.cos(angle * RADIAN) });

function DialView({ model }: ViewProps<DialModel>): ReactNode {
  const { icon, label, tone, size: wanted, endless, showsLabel, says, letsThrough } = model.options;
  const all = endless || letsThrough; // Where it is open belongs to its ring, for who lets all else through
  const stage = model.onStage;
  const { tiny, scale } = stage.metrics;
  const unit = tiny ? 1 / scale : 1; // Of a tiny one everything goes by pixels
  const size = across(stage, wanted, 38);
  const width = endless ? Math.min(arcWidth(stage, size), Math.max(3 * unit, 12)) : arcWidth(stage, size);
  const middle = size / 2;
  const radius = middle - (tiny || endless ? 0 : Math.max(0, (36 - width) / 2)) - 1;
  const at = model.fraction();
  const lit = model.lit();
  const large = size >= 230;
  const way = model.way();
  const on = model.mark();
  const angleOf = (value: number) => ARC_START + ARC_SWEEP * way.place(value);
  const name = label && showsLabel ? model.labelShown() : "";
  const inner = radius - width;

  // Half of how wide the knob in the ring is. The marks and their words are around it
  let room = way.marks.length ? (tiny ? 3 * unit : 12) : 0;
  for (const one of large && !tiny ? way.marks : []) {
    const turned = angleOf(one.value) * RADIAN;
    const wide = Math.abs(Math.sin(turned)) * textWide(one.word) + Math.abs(Math.cos(turned)) * SMALL_CAP;
    room = Math.max(room, one.word ? 22 + Math.min(wide, inner / 3) : 0);
  }
  const whole = inner - (tiny ? 2 * unit : 8) - room;
  const knob = Math.max(2, name && !tiny ? Math.min(whole, middle - SMALL_CAP - 7) : whole);
  const [outer, short] = [inner - (tiny ? unit : 5), tiny ? 2 * unit : 10];

  const free = endless ? 2 * (knob - (tiny ? 5 * unit : 20)) : 1.6 * inner;
  const text = model.text();
  const fits = (font: "display" | "title" | "text" | "small") => textWide(text, tiny ? 10 / scale : sizes.text[font]) * (endless ? 1.12 : 1) <= free; // The notch goes all around, and fonts differ
  const usual = large ? "display" : "title";
  const font = tiny || !(endless || says || way.scaled) || fits(usual) ? usual : fits("title") ? "title" : fits("text") ? "text" : "small";
  // No room on such a small knob, but some between the ends of its ring
  const below = endless && !name && !tiny && !fits(font);
  const hand = model.pickup();
  const ring = radius - width / 2;
  const dot = tiny ? 2 * unit : Math.max(9, width / 2 + 4);
  return (
    <div
      {...rootProps(model, 0)}
      className="arx-dial"
      data-arx-through={model.options.letsThrough || undefined}
      data-arx-tone={tone}
      data-arx-large={large || undefined}
      data-arx-endless={endless || undefined}
      style={vars({ "--size": size })}
      {...pressProps(model, (event) => model.pressedAt(event))}
      {...useDrag(model)}
    >
      <svg className="arx-drawing" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <ArcTrack cx={middle} cy={middle} radius={radius} width={width} start={ARC_START} sweep={ARC_SWEEP} from={lit.from} to={lit.to} kind={stage.skin.track} still={model.still} />
        <path
          className="arx-arc-reach"
          d={`${endless && letsThrough ? arcPath(middle, middle, middle / 2, 0, 360) : arcPath(middle, middle, middle * (endless ? 0.6 : 0.84), all ? 0 : ARC_START, all ? 360 : ARC_START + ARC_SWEEP)}${all ? "Z" : ""}`} // Closed, or a finger exactly where both ends meet goes between them
          strokeWidth={middle * (endless ? (letsThrough ? 1 : 0.8) : 0.32)}
        />
        {way.marks.map((one) => {
          const angle = angleOf(one.value);
          const [from, to] = [onArc(middle, outer, angle), onArc(middle, outer - short, angle)];
          const wide = Math.min(textWide(one.word), outer * 0.6);
          const word = onArc(middle, outer - short - 6 - (Math.abs(Math.sin(angle * RADIAN)) * wide + Math.abs(Math.cos(angle * RADIAN)) * SMALL_CAP) / 2, angle);
          return (
            <g key={one.value} className="arx-arc-mark" data-arx-on={one === on || undefined}>
              <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeWidth={tiny ? unit : 4} />
              {large && !tiny && one.word && (
                <text x={word.x} y={word.y}>
                  {one.word}
                </text>
              )}
            </g>
          );
        })}
        {hand && (
          <g className="arx-arc-hand" transform={`rotate(${angleOf(hand.at)} ${middle} ${middle})`} strokeWidth={tiny ? unit : 3}>
            <circle cx={middle} cy={middle - ring} r={dot} />
            <path d={`M${middle + hand.way * dot * 1.9} ${middle - ring - dot * 0.8}L${middle + hand.way * dot * 2.8} ${middle - ring}L${middle + hand.way * dot * 1.9} ${middle - ring + dot * 0.8}`} />
          </g>
        )}
        {endless ? (
          <g className="arx-knob" transform={`rotate(${model.place()} ${middle} ${middle})`}>
            <circle cx={middle} cy={middle} r={knob - unit} strokeWidth={2 * unit} />
            <line x1={middle} x2={middle} y1={middle - knob + (tiny ? 2 * unit : 4)} y2={middle - knob + (tiny ? 4 * unit : 12)} strokeWidth={tiny ? unit : 5} />
          </g>
        ) : (
          <g className="arx-arc-thumb" data-arx-gliding={model.still ? undefined : ""} style={{ transform: `rotate(${ARC_START + ARC_SWEEP * at}deg)` }}>
            {!tiny && model.known() && <ArcThumb stage={stage} cx={middle} y={middle - radius + width / 2} width={width} />}
          </g>
        )}
      </svg>
      <span className="arx-dial-words" aria-hidden="true">
        {icon && large && !tiny && (!endless || knob > sizes.text[font] / 2 + 73) && <Icon icon={icon} size={46} />}
        {!below && (!endless || fits("small")) && (
          <span className="arx-dial-value" data-arx-font={font}>
            {text}
          </span>
        )}
        {name && !endless && <span className="arx-dial-label">{name}</span>}
      </span>
      {endless && (name || below) && (
        <span className="arx-dial-below" aria-hidden="true" data-arx-plain={below || undefined}>
          {name || text}
        </span>
      )}
      <RangeInput model={model} />
      <Changed model={model} />
    </div>
  );
}
export const Dial = /* @__PURE__ */ define<DialOptions, DialHandle, DialModel>("dial", DialModel, DialView, defaults.dial, begins.dial);

// --- Number ------------------------------------------------------------------------------------------------------------------

class NumberModel extends Ranged<NumberOptions> implements NumberHandle {
  protected override scale() {
    return this.options;
  }
  protected override canBeUnknown(): boolean {
    return true;
  }
  step1(steps: number): void {
    this.tapped(0);
    if (this.hasDial()) {
      this.nudge(steps);
    }
  }
}

function NumberView({ model }: ViewProps<NumberModel>): ReactNode {
  const words = model.options.label ? model.labelShown() : "";
  const { marks } = model.way();
  const on = model.mark();
  const { tiny } = model.onStage.metrics;
  const side = (more: boolean) => (
    <button
      type="button"
      tabIndex={-1}
      className="arx-number-side"
      aria-label={`${model.label() || model.nameless("range")} ${more ? "+" : "-"}${model.way().scaled ? 1 : numberText(model.step(), model.step())}`.trim()}
      disabled={!model.enabled() || !model.known() || (more ? model.value() >= model.max() : model.value() <= model.min())}
      {...pressProps(model, () => model.step1(more ? 1 : -1))}
    >
      <Icon icon={more ? "plus" : "minus"} size={sizes.icon.small} weight={1.4} />
    </button>
  );
  return (
    <div {...rootProps(model, 0)} className="arx-number" {...pressProps(model, () => model.tapped(0))}>
      {words && (
        <span className="arx-line" aria-hidden="true">
          {words}
        </span>
      )}
      <span className="arx-number-box">
        {side(false)}
        <span
          role="spinbutton"
          tabIndex={model.enabled() ? 0 : -1}
          ref={model.stopRef(0)}
          className="arx-number-value"
          aria-label={model.label() || model.nameless("range")}
          aria-valuenow={model.known() ? model.value() : undefined}
          aria-valuemin={model.min()}
          aria-valuemax={model.max()}
          aria-valuetext={model.heard()}
          aria-disabled={!model.enabled() || undefined}
        >
          <span aria-hidden="true" className="arx-number-widest">
            {model.widest()}
          </span>
          {!tiny &&
            marks.map((one) => (
              <span key={one.value} aria-hidden="true" className="arx-number-widest arx-number-mark">
                {one.word}
              </span>
            ))}
          <span className={marks.length ? "arx-number-marked" : undefined}>{model.text()}</span>
          {on && (
            <span aria-hidden="true" className="arx-number-mark" data-arx-line={tiny || !on.word || undefined}>
              {tiny ? "" : on.word}
            </span>
          )}
        </span>
        {side(true)}
      </span>
      <Changed model={model} />
    </div>
  );
}
const NumberField = /* @__PURE__ */ define<NumberOptions, NumberHandle, NumberModel>("number", NumberModel, NumberView, defaults.number, begins.number);
export { NumberField as Number };

// --- Rating --------------------------------------------------------------------------------------------------------------------

class RatingModel extends Ranged<RatingOptions> implements RatingHandle {
  protected override scale() {
    return { value: this.options.value, min: 0, max: this.options.max, step: 1, unit: "" };
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "rating");
  }
  protected override ownName(): string {
    return super.ownName() || this.onStage.word("rating");
  }
  give(star: number): void {
    this.tapped(0);
    if (this.hasDial()) {
      this.put(star === this.value() ? star - 1 : star, false); // The same star again takes it away
    }
  }
}

function RatingView({ model }: ViewProps<RatingModel>): ReactNode {
  const icon = model.options.icon ?? "star";
  return (
    <div {...rootProps(model, 0)} className="arx-rating" {...pressProps(model, () => model.tapped(0))}>
      {Array.from({ length: model.max() }, (_, i) => {
        const lit = i < model.value();
        return (
          <span key={i} className="arx-star" data-arx-own="" data-arx-lit={lit || undefined} onClick={() => model.usable() && model.give(i + 1)}>
            <Icon icon={icon} size={45} weight={1.2} filled={lit} />
          </span>
        );
      })}
      <NativeRange
        model={model}
        label={model.label()}
        value={model.value()}
        min={0}
        max={model.max()}
        step={1}
        text={`${model.value()} / ${model.max()}`}
        onSet={(value) => model.put(value)}
      />
      <Changed model={model} />
    </div>
  );
}
export const Rating = /* @__PURE__ */ define<RatingOptions, RatingHandle, RatingModel>("rating", RatingModel, RatingView, defaults.rating, begins.rating);

// --- Progress --------------------------------------------------------------------------------------------------------------------

const percent = (value: number) => numberText(Math.round(value * 100), 1, "%");

/** What is shown between nothing and all of it. */
abstract class Showing<O extends { value?: number }> extends Shown<O> {
  value(): number {
    return clamp(0, this.options.value || 0, 1); // Also for what isn't a number
  }
  set(value: number): void {
    const next = within(0, value, 1, this.value()); // What isn't a number changes nothing
    if (next !== this.options.value) {
      (this.options as { value?: number }).value = next;
      this.notify();
    }
  }
}

/** Its name, or that it is a progress, and how far that is. */
const readsProgress = (stage: StageCore, label: string, value: string): string => stage.word("label_and_value", { label: label || stage.word("progress"), value });

class ProgressModel extends Showing<ProgressOptions> implements ProgressHandle {
  reads(): string {
    return readsProgress(this.onStage, this.label(), percent(this.value()));
  }
  override wants(): string {
    return idOr("", this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
}

function ProgressView({ model }: ViewProps<ProgressModel>): ReactNode {
  return (
    <div
      {...rootProps(model)}
      className="arx-progress"
      role="progressbar"
      data-arx-tone={model.options.tone}
      aria-label={model.label() || model.onStage.word("progress")}
      aria-valuenow={Math.round(model.value() * 100)}
    >
      {model.options.label && <Head label={model.labelShown()} value={percent(model.value())} />}
      <Track to={model.value()} />
    </div>
  );
}
export const Progress = /* @__PURE__ */ define<ProgressOptions, ProgressHandle, ProgressModel>("progress", ProgressModel, ProgressView, defaults.progress);

class ProgressRingModel extends Showing<ProgressRingOptions> implements ProgressRingHandle {
  text(): string {
    return this.options.text || percent(this.value());
  }
  reads(): string {
    return readsProgress(this.onStage, this.label(), this.text());
  }
  override wants(): string {
    return "";
  }
  setText(text: string): void {
    this.options.text = text;
    this.notify();
  }
}

function ProgressRingView({ model }: ViewProps<ProgressRingModel>): ReactNode {
  const stage = model.onStage;
  const size = model.options.size ? model.options.size / stage.metrics.scale : stage.metrics.tiny ? 40 / stage.metrics.scale : 140;
  const width = arcWidth(stage, size);
  const words = model.text();
  return (
    <div
      {...rootProps(model)}
      className="arx-ring"
      role="progressbar"
      data-arx-tone={model.options.tone}
      aria-label={model.label() || stage.word("progress")}
      aria-valuenow={Math.round(model.value() * 100)}
      aria-valuetext={words}
      style={vars({ "--size": size })}
    >
      <svg className="arx-drawing" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <ArcTrack cx={size / 2} cy={size / 2} radius={size / 2 - 1} width={width} start={0} sweep={360} to={model.value()} kind={stage.skin.track} />
      </svg>
      <span className="arx-line" data-arx-long={words.length > 5 || undefined}>
        {words}
      </span>
    </div>
  );
}
export const ProgressRing = /* @__PURE__ */ define<ProgressRingOptions, ProgressRingHandle, ProgressRingModel>("progress_ring", ProgressRingModel, ProgressRingView, defaults.progress_ring);

// --- Gauge -------------------------------------------------------------------------------------------------------------------------

class GaugeModel extends Shown<GaugeOptions> implements GaugeHandle {
  override wants(): string {
    return idOr("", this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  set(value: number): void {
    this.options.value = value;
    this.notify();
  }
  isKnown(): boolean {
    return Number.isFinite(this.options.value);
  }
  text(): string {
    return numberText(this.options.value, this.options.step, this.options.unit);
  }
  reads(): string {
    const { onStage: stage } = this;
    const value = this.isKnown() ? this.text() : stage.word("not_known");
    return this.label() ? stage.word("label_and_value", { label: this.label(), value }) : value;
  }
}

function GaugeView({ model }: ViewProps<GaugeModel>): ReactNode {
  const { min, max, value, bands, label } = model.options;
  const stage = model.onStage;
  const bit = stage.skin.one_bit;
  const { tiny, scale } = stage.metrics;
  const unit = 1 / scale; // A pixel
  const size = model.options.size ? model.options.size / scale : tiny ? 60 * unit : 300;
  const middle = size / 2;
  const radius = middle - 1;
  const width = Math.max(2, (arcWidth(stage, size) * 2) / 3);
  const angle = (at: number) => ARC_START + ARC_SWEEP * clamp(0, (at - min) / Math.max(max - min, 0.0001), 1);
  const plain = bit ? Math.max(1, width / 3) : width;
  return (
    <div
      {...rootProps(model)}
      className="arx-gauge"
      role="meter"
      aria-label={model.label() || undefined}
      aria-valuenow={model.isKnown() ? clamp(min, value, max) : undefined}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={model.isKnown() ? model.text() : stage.word("not_known")}
      style={vars({ "--size": size })}
    >
      <svg className="arx-drawing" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {(bands.length === 0 || bit) && <path className="arx-gauge-scale" d={arcPath(middle, middle, radius - plain / 2, ARC_START, ARC_START + ARC_SWEEP)} strokeWidth={plain} />}
        {!bit &&
          bands.map((band, i) => {
            const from = angle(bands[i - 1]?.to ?? min) + (i ? 2 : 0);
            const to = angle(band.to);
            return to > from && <path key={band.to} className="arx-gauge-band" data-arx-tone={band.tone} d={arcPath(middle, middle, radius - width / 2, from, to)} strokeWidth={width} />;
          })}
        {Array.from({ length: tiny ? 7 : 11 }, (_, i) => {
          const top = middle - radius + width + (tiny ? unit : 6);
          return (
            <line
              key={i}
              className="arx-gauge-mark"
              x1={middle}
              x2={middle}
              y1={top}
              y2={top + (i % 5 ? 8 : 16)}
              strokeWidth={tiny ? unit : i % 5 ? 2 : 4}
              transform={`rotate(${ARC_START + (ARC_SWEEP * i) / (tiny ? 6 : 10)} ${middle} ${middle})`}
            />
          );
        })}
        {model.isKnown() && (
          <g className="arx-gauge-needle" style={{ transform: `rotate(${angle(value)}deg)` }}>
            <line x1={middle} x2={middle} y1={middle + 21.6} y2={middle - radius + width + 14} />
          </g>
        )}
        <circle className="arx-gauge-hub" cx={middle} cy={middle} r={tiny ? 3 * unit : 12} />
        {!tiny && <circle className="arx-gauge-hole" cx={middle} cy={middle} r={6} />}
      </svg>
      <span className="arx-gauge-words" aria-hidden="true">
        <span className="arx-line">{model.text()}</span>
        {label && !tiny && <span className="arx-line arx-label">{model.labelShown()}</span>}
      </span>
    </div>
  );
}
export const Gauge = /* @__PURE__ */ define<GaugeOptions, GaugeHandle, GaugeModel>("gauge", GaugeModel, GaugeView, defaults.gauge);

// --- Spinner and Skeleton ------------------------------------------------------------------------------------------------------------

class SpinnerModel extends Shown<SpinnerOptions> implements SpinnerHandle {
  override wants(): string {
    return "";
  }
}

const SpinnerView = ({ model }: ViewProps<SpinnerModel>): ReactNode => (
  <span {...rootProps(model)} className="arx-spinner-box" role="progressbar" aria-label={model.label() || model.onStage.word("loading")}>
    <SpinnerDrawing size={iconSize(model.options.size) * 1.25} />
  </span>
);
export const Spinner = /* @__PURE__ */ define<SpinnerOptions, SpinnerHandle, SpinnerModel>("spinner", SpinnerModel, SpinnerView, defaults.spinner);

class SkeletonModel extends Shown<SkeletonOptions> implements SkeletonHandle {
  override wants(): string {
    return "";
  }
}

function SkeletonView({ model }: ViewProps<SkeletonModel>): ReactNode {
  const { shape, height } = model.options;
  const root = rootProps(model);
  return (
    <span
      {...root}
      className="arx-skeleton"
      role="img"
      aria-label={model.onStage.word("loading")}
      data-arx-form={shape}
      data-arx-width={shape === "circle" ? "natural" : root["data-arx-width"]}
      style={{ ...(shape === "circle" ? {} : root.style), ...vars({ "--height": height ? `${height}px` : undefined }) }}
    />
  );
}
export const Skeleton = /* @__PURE__ */ define<SkeletonOptions, SkeletonHandle, SkeletonModel>("skeleton", SkeletonModel, SkeletonView, defaults.skeleton);

// --- Stat --------------------------------------------------------------------------------------------------------------------------------

class StatModel extends Shown<StatOptions> implements StatHandle {
  override wants(): string {
    return idOr("", this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  set(value: string, change = "", changeTone: Tone = "success"): void {
    Object.assign(this.options, { value, change, changeTone });
    this.notify();
  }
  setTrend(trend: Complete<StatOptions>["trend"]): void {
    this.options.trend = trend;
    this.notify();
  }
  reads(): string {
    const { onStage: stage } = this;
    const { value, unit, change, trend } = this.options;
    return stage.joined(this.label(), value && value + unitAfter(unit), !change || trend === "none" ? change : stage.word(trend === "up" ? "up_by" : "down_by", { change }));
  }
}

function StatView({ model }: ViewProps<StatModel>): ReactNode {
  const { icon, value, unit, change, changeTone, trend } = model.options;
  return (
    <div {...rootProps(model)} className="arx-stat" role="img" aria-label={model.reads() || undefined}>
      <span className="arx-stat-name">
        {icon && <Icon icon={icon} size={sizes.icon.small} />}
        <span className="arx-line arx-label">{model.labelShown()}</span>
      </span>
      <span className="arx-stat-value">
        <span className="arx-line">{value}</span>
        {unit && <span className="arx-stat-unit">{unit}</span>}
      </span>
      {change && (
        <span className="arx-stat-change" data-arx-tone={changeTone}>
          {trend !== "none" && <Icon icon={trend === "up" ? "chevron_up" : "chevron_down"} size={sizes.icon.small * 0.9} weight={1.3} />}
          <span className="arx-line">{change}</span>
        </span>
      )}
    </div>
  );
}
export const Stat = /* @__PURE__ */ define<StatOptions, StatHandle, StatModel>("stat", StatModel, StatView, defaults.stat);

// --- Sparkline ------------------------------------------------------------------------------------------------------------------------------

/** What values say in words: how many there are, from the lowest to the highest, the last one, and how many nobody knew. The last that somebody knew isn't said as if it were now. */
export function saidOfAll(stage: StageCore, values: readonly Maybe[], text: (value: number) => string): string {
  const { count, low, high, last, holes, endsInAHole } = summaryOf(values);
  if (!count) {
    return stage.word(holes ? "not_known" : "no_points");
  }
  const points = stage.word("points", { n: count, low: text(low), high: text(high), last: endsInAHole && count > 1 ? stage.word("not_known") : text(last) });
  return stage.joined(points, holes ? stage.word("points_unknown", { n: holes }) : "");
}
export const withLabel = (stage: StageCore, label: string, value: string): string => (label ? stage.word("label_and_value", { label, value }) : value);

/** Values as a line from one side to the other. Nothing is drawn where nobody knew one, and one alone between two holes is a dot. */
export function LineDrawing({ values, leastStep, marked }: { values: readonly Maybe[]; leastStep: number | null; marked: number }): ReactNode {
  const { low, high } = spanOf(values, leastStep);
  const at = (value: Maybe) => (isKnown(value) ? (value - low) / Math.max(high - low, 0.0001) : 0);
  const across = (i: number) => (values.length < 2 ? 0.5 : i / (values.length - 1));
  const pieces = piecesOf(values);
  return (
    <span className="arx-spark-in">
      <svg className="arx-drawing" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {pieces.filter((one) => one.to > one.from).map(({ from, to }) => (
          <polyline key={from} points={values.slice(from, to + 1).map((value, i) => `${+(100 * across(from + i)).toFixed(3)},${+(100 - 100 * at(value)).toFixed(3)}`).join(" ")} />
        ))}
      </svg>
      {pieces.filter((one) => one.to === one.from).map(({ from }) => (
        <span key={from} className="arx-spark-alone" style={vars({ "--at": at(values[from]), "--x": across(from) })} />
      ))}
      {isKnown(values[marked]) && <span className="arx-spark-dot" style={vars({ "--at": at(values[marked]), "--x": across(marked) })} />}
    </span>
  );
}

class SparklineModel extends Shown<SparklineOptions> implements SparklineHandle {
  override wants(): string {
    return idOr("", this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  mark(index: number): void {
    this.options.marked = index;
    this.notify();
  }
  marked(): number {
    const { marked, values } = this.options;
    return marked >= 0 && marked < values.length ? marked : values.length - 1;
  }
  reads(): string {
    const { values, step, unit } = this.options;
    return withLabel(this.onStage, this.label(), saidOfAll(this.onStage, values, (value) => numberText(value, step, unit)));
  }
  set(values: (number | null)[]): void {
    this.options.values = values;
    this.notify();
  }
  push(value: number | null): void {
    this.set([...this.options.values.slice(1), value]);
  }
}

function SparklineView({ model }: ViewProps<SparklineModel>): ReactNode {
  const { values, bars, tone, height, leastStep } = model.options;
  const root = rootProps(model);
  const width: Width | null = model.width();
  const all = summaryOf(values);
  // They stand on 0, so with a smallest step it is their upper end that goes further
  const low = Math.min(0, all.low);
  const span = Math.max(all.high - low, (leastStep ?? 0) * LEAST_STEPS, 0.0001);
  const marked = model.marked();
  return (
    <div
      {...root}
      className="arx-spark"
      data-arx-tone={tone}
      data-arx-bars={bars || undefined}
      role="img"
      aria-label={model.reads()}
      style={{ ...root.style, ...(width === "natural" ? vars({ "--spark": 160 }) : {}), ...(height ? { height } : {}) }}
    >
      {bars && all.count > 0 && values.map((value, i) => <span key={i} className="arx-spark-bar" data-arx-none={!isKnown(value) || undefined} data-arx-on={i === marked || undefined} style={vars({ "--at": isKnown(value) ? (value - low) / span : 0 })} />)}
      {!bars && <LineDrawing values={values} leastStep={leastStep} marked={marked} />}
    </div>
  );
}
export const Sparkline = /* @__PURE__ */ define<SparklineOptions, SparklineHandle, SparklineModel>("sparkline", SparklineModel, SparklineView, defaults.sparkline);
