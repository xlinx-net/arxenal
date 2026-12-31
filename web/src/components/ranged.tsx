// What a slider, a fader, a dial and a number have together: their marks, what a keyboard and a screen reader get of them, and the fader itself.
import type { MouseEvent, ReactNode } from "react";
import type { Touch } from "../core/control.ts";
import type { PlacedMark, Way } from "../core/ranges.ts";
import { Ranged } from "../core/shared.ts";
import { clamp, numberText } from "../core/text.ts";
import { type FaderHandle, type FaderOptions } from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { NativeRange, Track, useDrag, vars } from "../react/parts.tsx";

/** How high the capitals of small text are, and about how wide text is, both in units. For what has to fit where nobody can measure it: a server draws it too. */
export const SMALL_CAP = 14;
export const textWide = (text: string, size: number = sizes.text.small): number => [...text].length * size * 0.56;

/**
 * While nobody knows a value the browser goes on from the lowest one. A step of an arrow or a page from there is a turn, and that means nothing then. Further is somebody who says
 * which value.
 */
export const saysWhereTo = (value: number, { min, max, step }: { min: number; max: number; step: number }): boolean => value - min > Math.max(step, (max - min) / 10) * 1.001;

/** With a scale the browser's own range goes by the steps, as those lie evenly. */
export function RangeInput<O extends object>({ model, upright = false }: { model: Ranged<O>; upright?: boolean }): ReactNode {
  const way = model.way();
  const at = way.scaled ? { value: model.at(), min: 0, max: way.steps, step: 1 } : { value: model.value(), min: way.min, max: way.max, step: way.step };
  const set = (value: number) => (model.known() || saysWhereTo(value, at)) && model.put(way.scaled ? way.value(value) : value);
  return <NativeRange model={model} label={model.label() || model.nameless("range")} {...at} text={model.heard()} upright={upright} onSet={set} />;
}

/** The words of marks beside each other, without those that would run into the one before. `width` in units. */
export function wordsThatFit(way: Way, width: number): PlacedMark[] {
  let end = Number.NEGATIVE_INFINITY;
  return way.marks.filter((one) => {
    const wide = Math.min(textWide(one.word), width);
    const left = clamp(0, way.place(one.value) * width - wide / 2, width - wide);
    if (!one.word || left < end + 10) {
      return false;
    }
    end = left + wide;
    return true;
  });
}

// --- Fader ------------------------------------------------------------------------------------------------------------------------------

/** A line beside its way, and what is written there. */
interface Line {
  value: number;
  text: string;
  mark: boolean;
}

/** What only the web has. */
export interface FaderWords {
  /** Whether what its marks are called, and the numbers of its ruler, stand beside it. The lines are there either way, and others get the words. */
  showsWords?: boolean;
}

export class FaderModel extends Ranged<FaderOptions & FaderWords> implements FaderHandle {
  /** A finger moves it now. */
  #dragged = false;

  protected override scale() {
    return this.options;
  }
  /** Of its way, in units, or 0 for that of the skin's sizes. */
  length(): number {
    return this.options.length > 0 ? this.options.length / this.onStage.metrics.scale : 0;
  }
  protected override canBeUnknown(): boolean {
    return true;
  }
  lines(): Line[] {
    const way = this.way();
    const { ruler } = this.options;
    if (this.onStage.metrics.tiny || !this.options.showsWords) {
      return way.marks.map(({ value }) => ({ value, text: "", mark: true }));
    }
    const length = this.length() || sizes.parts.fader.length;
    const apart = (SMALL_CAP + 8) / length;
    const all: Line[] = [];
    const free = (value: number) => all.every((one) => !one.text || Math.abs(this.fraction(one.value) - this.fraction(value)) >= apart);
    const number = (value: number) => this.saying(value) || (way.scaled ? way.text(value) : numberText(value, way.step));
    for (const { value, word } of way.marks) {
      all.push({ value, text: free(value) ? word || (ruler ? number(value) : "") : "", mark: true }); // They come first
    }
    for (const value of ruler ? way.ruled(Math.trunc(length / (2 * SMALL_CAP + 8))) : []) {
      if (free(value)) {
        all.push({ value, text: number(value), mark: false });
      }
    }
    return all;
  }
  /** Where a finger is on its way, or null beside its cap: that is for the page. */
  #under(x: number, y: number): number | null {
    const box = this.element?.querySelector(".arx-track")?.getBoundingClientRect();
    if (!box?.height || (!(this.held() && (this.#dragged || !this.onStage.isQuiet())) && Math.abs(x - box.left - box.width / 2) > this.onStage.px(Math.max(sizes.parts.fader.cap_width, 60)) / 2)) {
      return null;
    }
    return (box.bottom - y) / box.height;
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag") {
      const was = this.#dragged;
      this.#dragged = false;
      const hand = was && touch.phase !== "down" && this.draggedControl() ? this.pickup() : null;
      if (hand) {
        this.tellFirst(this.options.onControl, hand.at); // It has the hollow cap somewhere else than the value
      }
      if (was && this.sprung() && touch.phase !== "down") {
        this.onStage.letGo();
      }
      return false;
    }
    if (!this.#dragged && (Math.abs(touch.dy) < Math.abs(touch.dx) || this.#under(touch.x - touch.dx, touch.y - touch.dy) === null)) {
      return false;
    }
    const first = !this.#dragged;
    if (!this.takeDial(0, true)) {
      return true;
    }
    this.#dragged = true;
    if (first) {
      this.beginsAt(this.#under(touch.x - touch.dx, touch.y - touch.dy));
    }
    const share = this.#under(touch.x, touch.y);
    if (share !== null) {
      this.drag(share);
    }
    return true;
  }
  pressedAt(event: MouseEvent): void {
    const there = event.detail === 0 ? null : this.#under(event.clientX, event.clientY); // A screen reader's click isn't anywhere
    this.tapped(0);
    if (there !== null && !this.sprung() && this.hasDial()) {
      this.point(there, true); // A tap holds nothing for long enough to move a spring
    }
  }
}

/** A mark or a line of the ruler, at its height. */
const FaderLine = ({ model, line, on }: { model: FaderModel; line: Line; on: boolean }): ReactNode => (
  <span className="arx-fader-line" data-arx-marked={line.mark || undefined} data-arx-on={on || undefined} style={vars({ "--at": model.fraction(line.value) })} />
);

export function FaderView({ model }: ViewProps<FaderModel>): ReactNode {
  const { showsValue, showsLabel, label, tone } = model.options;
  const { tiny, scale } = model.onStage.metrics;
  const lit = model.lit();
  const lines = model.lines();
  const on = model.mark();
  const hand = model.pickup();
  const isOn = (line: Line) => line.mark && line.value === on?.value;
  const widest = lines.reduce((longest, one) => (one.text.length > longest.length ? one.text : longest), "");
  const length = model.length();
  const name = showsLabel && label ? model.labelShown() : "";
  return (
    <div {...rootProps(model)} className="arx-fader" {...pressProps(model, (event) => model.pressedAt(event))} {...useDrag(model)}>
      <span
        className="arx-fader-in"
        data-arx-tone={tone}
        style={length ? vars({ "--length": tiny ? `${Math.round(length * scale)}px` : `calc(${length} * var(--arx-u))` }) : undefined}
      >
        {showsValue && (
          <span className="arx-fader-value" aria-hidden="true" data-arx-strong={model.looksHeld() || undefined}>
            {model.text()}
          </span>
        )}
        <span className="arx-fader-lane" data-arx-mark={model.dialMark(0)}>
          <span className="arx-fader-way">
            <Track from={lit.from} to={lit.to} still={model.still} upright />
            {lines.map((line) => (
              <FaderLine key={`${line.mark} ${line.value}`} model={model} line={line} on={isOn(line)} />
            ))}
            {hand && (
              <span className="arx-fader-hand" style={vars({ "--at": model.fraction(hand.at) })}>
                <Icon icon={hand.way > 0 ? "chevron_up" : "chevron_down"} size={24} weight={1.3} />
              </span>
            )}
            {model.known() && <span className="arx-fader-cap" style={vars({ "--at": model.fraction() })} />}
          </span>
        </span>
        {name && (
          <span className="arx-line arx-label arx-fader-label" aria-hidden="true">
            {name}
          </span>
        )}
        {widest && (
          <span className="arx-fader-texts" aria-hidden="true">
            <span className="arx-fader-widest">{widest}</span>
            {lines
              .filter((line) => line.text)
              .map((line) => (
                <span key={line.value} data-arx-on={isOn(line) || undefined} style={vars({ "--at": model.fraction(line.value) })}>
                  {line.text}
                </span>
              ))}
          </span>
        )}
      </span>
      <RangeInput model={model} upright />
      <Changed model={model} />
    </div>
  );
}
export const Fader = /* @__PURE__ */ define<FaderOptions, FaderHandle, FaderModel, FaderWords>("fader", FaderModel, FaderView, { ...defaults.fader, showsWords: true }, begins.fader);
