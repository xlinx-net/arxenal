// A value that somebody else says. Nobody can do anything with it: the dial passes it by, and to who doesn't see it it is a text.
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { idOr, Shown } from "../core/control.ts";
import type { Affordance } from "../core/semantics.ts";
import { numberText, rounded, UNKNOWN, unitAfter } from "../core/text.ts";
import { columnOf } from "../core/theme.ts";
import type { ReadingHandle, ReadingOptions } from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import { define, rootProps, type ViewProps } from "../react/define.tsx";
import { useSizes } from "../react/parts.tsx";
import { isKnown, type Maybe, newest, summaryOf } from "../series.ts";
import { LineDrawing, withLabel } from "./values.tsx";

/** How long the line beside it is, and how much of that each value has: in units, and in pixels on a tiny screen. */
const LINE = { long: 110, each: 3 };
const TINY = { long: 24, each: 1 };

class ReadingModel extends Shown<ReadingOptions> implements ReadingHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.label, "reading");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  /** Others get its value and its unit. An engine keeps its past itself, and how it is drawn is nobody's business. */
  protected override onlyShown(key: keyof ReadingOptions): boolean {
    return key === "past" || key === "leastStep" || key === "tone" || key === "width";
  }
  value(): number | null {
    return isKnown(this.options.value) ? this.options.value : null;
  }
  known(): boolean {
    return this.options.text !== "" || this.value() !== null;
  }
  text(): string {
    const { text, step, unit } = this.options;
    return !this.known() ? UNKNOWN : text ? text + unitAfter(unit) : numberText(rounded(this.value() ?? Number.NaN, step), step, unit); // What is written is what others are told
  }
  set(value: number | null): void {
    const next = isKnown(value) ? value : null;
    if (next !== this.value() || this.options.text) {
      Object.assign(this.options, { value: next, text: "" });
      this.changed();
    }
  }
  setText(text: string): void {
    if (text !== this.options.text || this.value() !== null) {
      Object.assign(this.options, { value: null, text });
      this.changed();
    }
  }
  setPast(past: Maybe[]): void {
    this.options.past = past.map((one) => one ?? null);
    this.notify();
  }
  reads(): string {
    const { onStage: stage } = this;
    const { past, step, unit } = this.options;
    const { count, low, high } = summaryOf(past);
    return stage.joined(withLabel(stage, this.label(), this.known() ? this.text() : stage.word("not_known")), count ? stage.word("lately", { low: numberText(rounded(low, step), step), high: numberText(rounded(high, step), step, unit) }) : "");
  }
  override describe(): Affordance[] {
    const { text, step, unit } = this.options;
    const { why: _, ...about } = this.about();
    // It is as true in something that is disabled, and there is nothing about it to disable
    return [{ ...about, enabled: true, kind: "reading", value: text || (this.value() === null ? null : rounded(this.value() ?? 0, step)), unit }];
  }
}

function ReadingView({ model }: ViewProps<ReadingModel>): ReactNode {
  const { past, leastStep, tone } = model.options;
  const { metrics } = model.onStage;
  const [label, value] = [useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null)];
  /** How wide the line is where it has no room beside the words, in pixels, or null while it has. */
  const [below, setBelow] = useState<number | null>(null);
  const { long, each } = metrics.tiny ? { long: TINY.long / metrics.scale, each: TINY.each / metrics.scale } : LINE;
  const look = () => {
    const width = model.element?.clientWidth ?? 0;
    if (!width) {
      return;
    }
    const most = model.width() === "natural" ? columnOf(metrics) : width; // It is only as wide as what is in it, and that may get more
    const words = [label, value].reduce((all, { current }) => all + (current?.getBoundingClientRect().width ?? 0), 0);
    const gaps = 2 * (metrics.tiny ? 4 : model.onStage.px(12));
    setBelow(past.length > 0 && words + model.onStage.px(long) + gaps > most ? width : null);
  };
  useLayoutEffect(look);
  useSizes(look, () => [model.element, value.current]);
  const shown = past.slice(newest(past.length, below === null ? long : below / metrics.scale, each));
  const root = rootProps(model);
  return (
    <div {...root} className="arx-readout" data-arx-below={below !== null || undefined}>
      <span className="arx-heard">{model.reads()}</span>
      <span className="arx-line arx-readout-label" aria-hidden="true">
        <span ref={label}>{model.labelShown()}</span>
      </span>
      {past.length > 0 && (
        <span className="arx-spark arx-readout-past" data-arx-tone={tone} aria-hidden="true">
          <LineDrawing values={shown} leastStep={leastStep} marked={shown.length - 1} />
        </span>
      )}
      <span className="arx-line arx-readout-value" aria-hidden="true" data-arx-unknown={!model.known() || undefined} ref={value}>
        {model.text()}
      </span>
    </div>
  );
}
export const Reading = /* @__PURE__ */ define<ReadingOptions, ReadingHandle, ReadingModel>("reading", ReadingModel, ReadingView, defaults.reading);
