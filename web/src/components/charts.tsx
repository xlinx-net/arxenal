import { type MouseEvent, type ReactNode, type RefObject, useLayoutEffect, useRef } from "react";
import { type Arrow, Control, idOr, Shown, type Touch } from "../core/control.ts";
import { type Affordance, idsOf, type Operation, type Result, windowOf } from "../core/semantics.ts";
import { movedTo } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import {
  type BarChartHandle,
  type BarChartOptions,
  type ChartSeries,
  type LevelMeterHandle,
  type LevelMeterOptions,
  type LineChartHandle,
  type LineChartOptions,
  type Point,
  type RangeBarHandle,
  type RangeBarOptions,
  type Tone,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { NativeRange, Track, useDrag, useSizes, vars } from "../react/parts.tsx";
import { isKnown, type Maybe, nearest, piecesOf, type Scale, scaleOf, shareOf, spanOf, strokeOf, summaryOf } from "../series.ts";
import { COLOURS } from "./shares.tsx";
import { Head, saidOfAll, withLabel } from "./values.tsx";

// --- What a line and bars share ------------------------------------------------------------------------------------------------

type ChartOptions = BarChartOptions & Partial<Pick<LineChartOptions, "series" | "ownScales" | "leastStep">>;

/** With all filled in, and an id for each. There are as many as the longest of several lines has values. */
function pointsOf(given: readonly Point[], series: readonly ChartSeries[]): Required<Point>[] {
  const points = Array.from({ length: Math.max(given.length, ...series.map(({ values = [] }) => values.length)) }, (_, i): Point => given[i] ?? {});
  const ids = idsOf(points.length, (i) => points[i] ?? {});
  return points.map(({ label = "", value = 0 }, i) => ({ label, value, id: ids[i] ?? "" }));
}

/** Values with one that the dial is on. It is on the last until somebody goes elsewhere, and then stays on that by its id. */
abstract class Chart<O extends ChartOptions> extends Control<O> {
  abstract readonly bars: boolean;
  #points: Required<Point>[];
  #at: number;
  #moved: boolean;
  /** Other points or lines came, and aren't taken over yet: both may come, and the one means nothing without the other. */
  #others = false;

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps) {
    super(stage, options, common);
    this.#points = pointsOf(options.points as readonly Point[], this.series());
    const point = options.point as number;
    this.#moved = point >= 0 && point < this.#last();
    this.#at = this.#moved ? Math.trunc(point) : this.#last();
  }
  #last(): number {
    return this.#points.length - 1;
  }
  override wants(): string {
    return idOr(this.options.id ?? "", this.ownName());
  }
  protected override ownName(): string {
    return this.options.label ?? "";
  }
  override stops(): number {
    return this.#points.length ? 1 : 0;
  }
  /** Without points it is no place for the dial for now, and once there are some it is where it was. */
  protected override stopAfter(): number {
    return 0;
  }
  override holds(): boolean {
    return true;
  }
  override arrow(arrow: Arrow): number {
    return arrow === "right" || arrow === "up" ? 1 : -1;
  }
  points(): Required<Point>[] {
    return this.#points;
  }
  point(): number {
    return this.#at;
  }
  /** Several lines, or none: then the points have the values. */
  series(): readonly ChartSeries[] {
    return this.options.series ?? [];
  }
  setPoints(points: Point[]): void {
    (this.options as ChartOptions).points = points;
    this.rearranged(() => this.#replace());
    this.changed();
  }
  #replace(): void {
    const id = this.#points[this.#at]?.id;
    this.#points = pointsOf(this.options.points ?? [], this.series());
    const last = this.#last();
    const same = this.#points.findIndex((one) => one.id === id);
    if (this.#moved && same < 0 && last >= 0) {
      this.onStage.renew(this); // What was meant for that one doesn't count for the one in its place
    }
    this.#at = !this.#moved ? last : same >= 0 ? same : Math.min(this.#at, last);
    this.#moved &&= this.#at < last;
    if (last < 0) {
      this.onStage.drop(this);
    }
  }
  show(point: number): void {
    if (!this.waitsFor("", () => this.show(point))) {
      this.#place(point);
    }
  }
  /** One that isn't there is the last, as in one that is made with that. */
  #place(point: number): void {
    const to = point >= 0 && point <= this.#last() ? Math.trunc(point) : this.#last();
    this.#moved = to < this.#last();
    if (to !== this.#at) {
      this.#at = to;
      this.changed();
    }
  }
  protected override takes(key: keyof O, value: Complete<O>[keyof O]): boolean {
    if (key === "points" || key === "series") {
      this.options[key] = value;
      this.#others = true;
      return true;
    }
    if (key === "point") {
      this.#takeOthers(); // It is one of the new ones
      const point = value as number;
      this.show(point >= 0 && point <= this.#last() ? point : this.#last());
      return true;
    }
    return false;
  }
  #takeOthers(): void {
    if (this.#others) {
      this.#others = false;
      this.#replace();
    }
  }
  protected override tookOver(): void {
    this.#takeOthers();
  }
  /** As a person does. */
  go(point: number): void {
    if (point !== this.#at) {
      this.#place(point);
      this.outdated();
      this.tell(this.options.onChange, point);
    }
  }
  override turned(steps: number): void {
    if (this.#points.length) {
      this.go(clamp(0, this.#at + steps, this.#last()));
    }
  }
  /** How many lines there are. One, if the points have the values. */
  lines(): number {
    return Math.max(1, this.series().length);
  }
  /** Of this line, as many as there are points. */
  values(line = 0): Maybe[] {
    const own = this.series()[line];
    return this.#points.map((one, i) => (own ? own.values?.[i] : one.value));
  }
  lineName(line: number): string {
    return this.series()[line]?.label || this.onStage.word("line_n", { n: line + 1 });
  }
  /** As it is written, or for who hears it. */
  text(value: Maybe, line = 0, heard = false): string {
    const { step = 0, unit } = this.series()[line] ?? {};
    return heard && !isKnown(value) ? this.onStage.word("not_known") : numberText(value ?? Number.NaN, step > 0 ? step : (this.options.step ?? 1), unit || this.options.unit);
  }
  pointName(point: number): string {
    return this.#points[point]?.label || this.onStage.word("point_n", { n: point + 1 });
  }
  wordsOf(point: number, heard: boolean): string {
    const { onStage: stage } = this;
    const each = Array.from({ length: this.lines() }, (_, line) => {
      const value = this.text(this.values(line)[point], line, heard);
      return this.series().length ? stage.word("name_and_value", { name: this.lineName(line), value }) : value;
    });
    return stage.word("label_and_value", { label: this.pointName(point), value: stage.joined(...each) });
  }
  reads(): string {
    const { onStage: stage } = this;
    const each = Array.from({ length: this.lines() }, (_, line) => saidOfAll(stage, this.values(line), (value) => this.text(value, line)));
    return withLabel(stage, this.label(), this.series().length ? stage.sentences(...each.map((value, line) => stage.word("label_and_value", { label: this.lineName(line), value }))) : (each[0] ?? ""));
  }
  /** Each of several lines has a scale of its own, so no numbers stand beside them. */
  apart(): boolean {
    return (this.options.ownScales ?? false) && this.series().length > 1;
  }
  /** Of all lines, or of this one if each has its own. */
  scale(line = 0): Scale {
    const { min = 0, max = 0, leastStep = null } = this.options;
    if (max > min) {
      return { low: min, high: max, step: (max - min) / 2 };
    }
    const some = this.apart() ? [line] : Array.from({ length: this.lines() }, (_, i) => i);
    const all = some.flatMap((one) => this.values(one));
    // Of several on one scale the largest step counts
    const span = spanOf(all, Math.max(0, ...some.map((one) => this.series()[one]?.leastStep ?? leastStep ?? 0)));
    return scaleOf(summaryOf(all).count ? [...all, span.low, span.high] : [], this.bars, 3);
  }
  /** Where a point is across the picture, from 0 to 1. */
  across(point: number): number {
    const count = this.#points.length;
    return this.bars ? (point + 0.5) / Math.max(1, count) : count < 2 ? 0.5 : point / (count - 1);
  }
  #under(x: number): void {
    const box = this.element?.querySelector(".arx-chart-in")?.getBoundingClientRect();
    const count = this.#points.length;
    if (box?.width && count) {
      const [first, last] = [this.across(0), this.across(count - 1)];
      this.go(nearest(((x - box.left) / box.width - first) / Math.max(last - first, 1e-6), count));
    }
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag" || !this.#points.length || Math.abs(touch.dx) < Math.abs(touch.dy)) {
      return false;
    }
    if (this.takeDial(0, true)) {
      this.fingerHas();
      this.#under(touch.x);
    }
    return true;
  }
  pressedAt(event: MouseEvent): void {
    this.tapped(0);
    if (event.detail !== 0 && this.hasDial()) {
      this.#under(event.clientX);
    }
  }
  override describe(): Affordance[] {
    const list = windowOf(this.#points.length, this.#at, (i) => ({ id: this.#points[i]?.id ?? "", label: this.wordsOf(i, true) }));
    return [this.list(list, { label: this.reads() })];
  }
  override perform(_id: string, operation: Operation): Result {
    const count = this.#points.length;
    if (operation.op === "move" || operation.op === "focus") {
      const to = movedTo(operation, this.#at, count);
      if (typeof to !== "number") {
        return to;
      }
      this.go(to);
      return "done";
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    if (!count) {
      return "no_effect";
    }
    const at = operation.option === undefined ? this.#at : this.#points.findIndex((one) => one.id === operation.option);
    if (at < 0) {
      return "unknown_option";
    }
    this.go(at);
    return "done";
  }
}

/** Puts words below what they are about, inside of `box`, and leaves out those that would touch one before them. In the order of what matters. */
function setBelow(box: HTMLElement, all: readonly { element: HTMLElement | null; middle: number }[], gap: number): number {
  const taken: { from: number; to: number }[] = [];
  for (const { element, middle } of all) {
    if (!element) {
      continue;
    }
    const wide = element.offsetWidth;
    const from = clamp(0, middle - wide / 2, Math.max(0, box.clientWidth - wide));
    const free = taken.every((one) => from >= one.to + gap || from + wide <= one.from - gap);
    element.style.left = `${from}px`;
    element.style.visibility = free ? "" : "hidden";
    if (free) {
      taken.push({ from, to: from + wide });
    }
  }
  return taken.length;
}

function ChartView<O extends ChartOptions>({ model, filled, children }: { model: Chart<O>; filled: boolean; children: (y: (value: number, line?: number) => number) => ReactNode }): ReactNode {
  const { height, tone } = model.options;
  const stage = model.onStage;
  const { tiny } = stage.metrics;
  const points = model.points();
  const at = model.point();
  const now = points[at];
  const { low, high, step } = model.scale();
  const own = Array.from({ length: model.apart() ? model.lines() : 1 }, (_, line) => model.scale(line));
  const y = (value: number, line = 0) => {
    const { low, high } = own[line] ?? own[0] ?? { low: 0, high: 1 };
    return shareOf(value, low, high);
  };
  const apart = model.apart();
  const several = model.series().length > 0;
  const lines = step > 0 ? Math.min(10, Math.round((high - low) / step)) : 0;
  const names = useRef<HTMLDivElement>(null);
  const shown = [...new Set([at, 0, points.length - 1])].filter((i) => points[i]?.label);
  const place = () => {
    const [box, plot] = [names.current, model.element?.querySelector<HTMLElement>(".arx-chart-in")];
    if (box && plot) {
      const left = plot.getBoundingClientRect().left - box.getBoundingClientRect().left;
      setBelow(box, shown.map((i, n) => ({ element: box.children[n] as HTMLElement, middle: left + plot.clientWidth * model.across(i) })), stage.px(10));
    }
  };
  useLayoutEffect(place);
  useSizes(place, () => [names.current], points.length > 0);
  return (
    <div
      {...rootProps(model, 0)}
      className="arx-chart"
      data-arx-tone={tone}
      data-arx-chart={model.bars ? "bars" : "line"}
      data-arx-filled={(filled && !stage.skin.one_bit) || undefined}
      {...pressProps(model, (event) => model.pressedAt(event))}
      {...useDrag(model)}
    >
      <Head label={model.labelShown()} value={!now ? stage.word("no_points") : several ? model.pointName(at) : now.label && !tiny ? model.wordsOf(at, false) : model.text(now.value)} strong={model.looksHeld()} />
      {now && (
        <>
          <div className="arx-chart-picture" aria-hidden="true" style={vars({ "--picture": height ? `${height}px` : undefined })}>
            {!tiny && !apart && (
              <span className="arx-chart-scale">
                {/* As wide as the longest of them */}
                {Array.from({ length: lines + 1 }, (_, i) => low + step * i).map((value, i) => (
                  <span key={i} style={vars({ "--y": y(value) })}>
                    {numberText(value, step)}
                  </span>
                ))}
              </span>
            )}
            <div className="arx-chart-plot">
              {/* With a scale for each line only where all of them end */}
              {!tiny && Array.from({ length: lines + 1 }, (_, i) => (!apart || i === 0 || i === lines) && <span key={i} className="arx-chart-line" style={vars({ "--y": lines ? i / lines : 0 })} />)}
              <div className="arx-chart-in">{children(y)}</div>
            </div>
          </div>
          {shown.length > 0 && !tiny && (
            <div className="arx-chart-names" aria-hidden="true" ref={names}>
              {shown.map((i) => (
                <span key={i} data-arx-on={i === at || undefined}>
                  {points[i]?.label}
                </span>
              ))}
            </div>
          )}
          {several && <Legend model={model} />}
        </>
      )}
      <NativeRange model={model} label={model.reads()} value={Math.max(0, at)} min={0} max={Math.max(0, points.length - 1)} step={1} text={now ? model.wordsOf(at, true) : ""} onSet={(point) => model.go(point)} />
    </div>
  );
}

/** What an element of this line needs to have its colour, its breaks and the shape of its dots. Each differs in all three, as many people can't go by colour. */
function drawnAs<O extends ChartOptions>(model: Chart<O>, line: number, more: Record<`--${string}`, string | number> = {}) {
  const own = model.series()[line];
  if (!own) {
    return { style: vars(more) };
  }
  const { lengths, tiny, dot } = strokeOf(line);
  const small = model.onStage.metrics.tiny;
  const dashes = small ? tiny.map((one) => `${one}px`) : lengths.map((one) => `calc(${one} * var(--arx-u))`);
  return {
    "data-arx-tone": own.tone ?? undefined,
    "data-arx-line": dot,
    style: { ...vars({ ...more, ...(own.tone ? {} : { "--own": `var(--arx-share-${line % COLOURS})` }) }), ...(dashes.length ? { strokeDasharray: dashes.join(" ") } : {}) },
  };
}

/** What each line is, how it is drawn, and its value at the point that the chart is on. */
const Legend = <O extends ChartOptions>({ model }: { model: Chart<O> }): ReactNode => (
  <div className="arx-chart-legend" aria-hidden="true">
    {model.series().map((_, line) => (
      <span key={line} className="arx-chart-named">
        <span className="arx-chart-sample">
          <svg className="arx-drawing" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path className="arx-chart-values" {...drawnAs(model, line)} d="M0 50L100 50" />
          </svg>
          <span className="arx-chart-spot" {...drawnAs(model, line, { "--x": 0.5, "--y": 0.5 })} />
        </span>
        <span className="arx-line">{model.lineName(line)}</span>
        <span className="arx-chart-value">{model.text(model.values(line)[model.point()], line)}</span>
      </span>
    ))}
  </div>
);

// --- LineChart ---------------------------------------------------------------------------------------------------------------------

class LineChartModel extends Chart<LineChartOptions> implements LineChartHandle {
  readonly bars = false;
  /** Both at once, as one goes with the other. */
  setSeries(series: ChartSeries[], points: Point[] = []): void {
    this.options.series = series;
    this.setPoints(points);
  }
}

function LineChartView({ model }: ViewProps<LineChartModel>): ReactNode {
  const at = model.point();
  const several = model.series().length > 0;
  return (
    <ChartView model={model} filled={model.options.filled && !several}>
      {(y) => {
        const place = (line: number, i: number, value: Maybe) => ({ "--x": model.across(i), "--y": isKnown(value) ? y(value, line) : 0 });
        // From one hole to the next, and never through one. What stands alone between two is a dot
        const all = Array.from({ length: model.lines() }, (_, line) => {
          const values = model.values(line);
          const spot = (i: number) => `${+(100 * model.across(i)).toFixed(3)} ${+(100 - 100 * y(values[i] ?? 0, line)).toFixed(3)}`;
          const pieces = piecesOf(values).map(({ from, to }) => ({ from, to, path: Array.from({ length: to - from + 1 }, (_, i) => spot(from + i)).join("L") }));
          return { line, values, long: pieces.filter(({ from, to }) => to > from), alone: pieces.filter(({ from, to }) => to === from) };
        });
        const edge = (i: number) => +(100 * model.across(i)).toFixed(3);
        return (
          <>
            <svg className="arx-drawing" viewBox="0 0 100 100" preserveAspectRatio="none">
              {!several && all[0]?.long.map(({ from, to, path }) => <path key={from} className="arx-chart-area" d={`M${edge(from)} 100L${path}L${edge(to)} 100Z`} />)}
              {all.flatMap(({ line, long }) => long.map(({ from, path }) => <path key={`${line} ${from}`} className="arx-chart-values" {...drawnAs(model, line)} d={`M${path}`} />))}
            </svg>
            {all.flatMap(({ line, values, alone }) => alone.map(({ from }) => <span key={`${line} ${from}`} className="arx-chart-spot arx-chart-alone" {...drawnAs(model, line, place(line, from, values[from]))} />))}
            <span className="arx-chart-at" data-arx-held={model.showsHeld() || undefined} style={vars({ "--x": model.across(at) })} />
            {all.map(({ line, values }) => isKnown(values[at]) && <span key={line} className="arx-chart-spot arx-chart-dot" {...drawnAs(model, line, place(line, at, values[at]))} />)}
          </>
        );
      }}
    </ChartView>
  );
}
export const LineChart = /* @__PURE__ */ define<LineChartOptions, LineChartHandle, LineChartModel>("line_chart", LineChartModel, LineChartView, defaults.line_chart, begins.line_chart);

// --- BarChart --------------------------------------------------------------------------------------------------------------------------

class BarChartModel extends Chart<BarChartOptions> implements BarChartHandle {
  readonly bars = true;
}

function BarChartView({ model }: ViewProps<BarChartModel>): ReactNode {
  const points = model.points();
  return (
    <ChartView model={model} filled={false}>
      {(y) =>
        points.map(
          ({ id, value }, i) =>
            isKnown(value) && (
              <span
                key={id}
                className="arx-chart-bar"
                data-arx-on={i === model.point() || undefined}
                data-arx-below={value < 0 || undefined}
                style={vars({ "--i": i, "--n": points.length, "--from": Math.min(y(0), y(value)), "--to": Math.max(y(0), y(value)) })}
              />
            ),
        )
      }
    </ChartView>
  );
}
export const BarChart = /* @__PURE__ */ define<BarChartOptions, BarChartHandle, BarChartModel>("bar_chart", BarChartModel, BarChartView, defaults.bar_chart, begins.bar_chart);

// --- LevelMeter ----------------------------------------------------------------------------------------------------------------------------

class LevelMeterModel extends Shown<LevelMeterOptions> implements LevelMeterHandle {
  override wants(): string {
    return idOr("", this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  set(value: number, peak: number | null = null): void {
    Object.assign(this.options, { value, peak });
    this.notify();
  }
  value(): number {
    return this.options.value;
  }
  /** Null if nobody said it, and if it isn't more than the value. */
  peak(): number | null {
    const { peak, value } = this.options;
    return peak !== null && Number.isFinite(peak) && peak > value ? peak : null;
  }
  text(value = this.options.value): string {
    return numberText(value, this.options.step, this.options.unit);
  }
  share(value: number): number {
    return shareOf(value, this.options.min, this.options.max);
  }
  toneAt(value: number): Tone {
    const { bands, tone } = this.options;
    return (bands.find((band) => value <= band.to) ?? bands.at(-1))?.tone ?? tone;
  }
  peakWords(): string {
    const peak = this.peak();
    return peak === null ? "" : this.onStage.word("peak", { peak: this.text(peak) });
  }
  reads(): string {
    const { onStage: stage } = this;
    const [label, value] = [this.label(), this.text()];
    return stage.joined(label ? stage.word("label_and_value", { label, value }) : value, this.peakWords());
  }
}

function LevelMeterView({ model }: ViewProps<LevelMeterModel>): ReactNode {
  const { value, min, max } = model.options;
  const peak = model.peak();
  return (
    <div
      {...rootProps(model)}
      className="arx-meter"
      role="meter"
      aria-label={model.label() || undefined}
      aria-valuenow={Number.isFinite(value) ? clamp(min, value, max) : undefined}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={Number.isFinite(value) ? model.onStage.joined(model.text(), model.peakWords()) : model.onStage.word("not_known")}
      data-arx-tone={model.toneAt(value)}
    >
      <Head label={model.labelShown()} value={model.text()} />
      <span className="arx-meter-in">
        <Track to={model.share(value)} />
        {peak !== null && <span className="arx-meter-peak" data-arx-tone={model.toneAt(peak)} style={vars({ "--at": model.share(peak) })} />}
      </span>
    </div>
  );
}
export const LevelMeter = /* @__PURE__ */ define<LevelMeterOptions, LevelMeterHandle, LevelMeterModel>("level_meter", LevelMeterModel, LevelMeterView, defaults.level_meter);

// --- RangeBar ---------------------------------------------------------------------------------------------------------------------------------

class RangeBarModel extends Shown<RangeBarOptions> implements RangeBarHandle {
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
  value(): number {
    return this.options.value;
  }
  isInside(): boolean {
    const { value, low, high } = this.options;
    return !Number.isFinite(value) || (value >= low && value <= high);
  }
  text(value = this.options.value): string {
    return numberText(value, this.options.step, this.options.unit);
  }
  /** The value, and where it lies. */
  where(): string {
    const { value, low, high } = this.options;
    if (!Number.isFinite(value)) {
      return this.onStage.word("not_known");
    }
    return this.onStage.word(this.isInside() ? "between" : value < low ? "below" : "above", { value: this.text(), low: this.text(low), high: this.text(high) });
  }
  reads(): string {
    const label = this.label();
    return label ? this.onStage.word("label_and_value", { label, value: this.where() }) : this.where();
  }
}

/** The two ends of what is usual below them, or as one if they are too near to each other. */
function useEnds(box: RefObject<HTMLDivElement | null>, low: number, high: number, gap: number): void {
  const place = () => {
    const names = box.current;
    const track = names?.parentElement?.querySelector<HTMLElement>(".arx-range-track");
    if (!names || !track) {
      return;
    }
    const [from, until, both] = [...names.children] as HTMLElement[];
    const left = track.getBoundingClientRect().left - names.getBoundingClientRect().left;
    const middle = (share: number) => left + track.clientWidth * share;
    const near = setBelow(names, [{ element: from ?? null, middle: middle(low) }, { element: until ?? null, middle: middle(high) }], gap) < 2;
    setBelow(names, [{ element: both ?? null, middle: middle((low + high) / 2) }], 0);
    names.toggleAttribute("data-arx-near", near);
  };
  useLayoutEffect(place);
  useSizes(place, () => [box.current]);
}

function RangeBarView({ model }: ViewProps<RangeBarModel>): ReactNode {
  const { value, low, high, min, max, step, tone, outside } = model.options;
  const stage = model.onStage;
  const inside = model.isInside();
  const [from, to] = [shareOf(low, min, max), shareOf(high, min, max)];
  const ends = useRef<HTMLDivElement>(null);
  useEnds(ends, from, to, stage.px(8));
  const [lowText, highText] = [numberText(low, step), numberText(high, step)];
  return (
    <div
      {...rootProps(model)}
      className="arx-range"
      role="meter"
      aria-label={model.label() || undefined}
      aria-valuenow={Number.isFinite(value) ? clamp(min, value, max) : undefined}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={model.where()}
      data-arx-tone={inside ? tone : outside}
      data-arx-outside={!inside || undefined}
    >
      <Head label={model.labelShown()} value={model.text()} />
      <span className="arx-range-track" aria-hidden="true">
        <span className="arx-range-usual" data-arx-tone={tone} style={vars({ "--from": from, "--to": to })} />
        {Number.isFinite(value) && <span className="arx-range-value" style={vars({ "--at": shareOf(value, min, max) })} />}
      </span>
      {!stage.metrics.tiny && (
        <div className="arx-range-ends" aria-hidden="true" ref={ends}>
          <span>{lowText}</span>
          <span>{highText}</span>
          <span>{stage.word("low_to_high", { low: lowText, high: highText })}</span>
        </div>
      )}
    </div>
  );
}
export const RangeBar = /* @__PURE__ */ define<RangeBarOptions, RangeBarHandle, RangeBarModel>("range_bar", RangeBarModel, RangeBarView, defaults.range_bar);
