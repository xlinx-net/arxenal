// More to look at: a QR code, a log, names and values, code, badges and steps.
import { type MouseEvent, type PointerEvent, type ReactNode, useLayoutEffect, useMemo } from "react";
import { isElement } from "../core/dom.ts";
import { Control, idOr, same, Shown, type Touch } from "../core/control.ts";
import { type Affordance, idsOf, type Operation, type Result, windowOf } from "../core/semantics.ts";
import { movedTo } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import {
  type BadgeItem,
  type BadgeRowHandle,
  type BadgeRowOptions,
  type CodeBlockHandle,
  type CodeBlockOptions,
  type KeyValue,
  type KeyValuesHandle,
  type KeyValuesOptions,
  type LogViewHandle,
  type LogViewOptions,
  type QrCodeHandle,
  type QrCodeOptions,
  type QrDots,
  type StepProgressHandle,
  type StepProgressOptions,
} from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { type Code, encode } from "../qr.ts";
import { define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { type Extent, extentOf, ScrollMark, scrollLines, Track, useDrag, useScrollWheel, useSizes, vars } from "../react/parts.tsx";
import { afterSigns, BadgeDrawing } from "./display.tsx";

// --- QrCode ------------------------------------------------------------------------------------------------------------------------

/** Light dots around it that have to stay empty. */
const QUIET = 4;

class QrCodeModel extends Shown<QrCodeOptions> implements QrCodeHandle {
  #made: { text: string; level: string; code: Code | null } | null = null;

  override wants(): string {
    return idOr("", this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  /** Made once for each text. */
  drawn(): Code | null {
    const { text, level } = this.options;
    if (this.#made?.text !== text || this.#made.level !== level) {
      this.#made = { text, level, code: encode(text, level) };
    }
    return this.#made.code;
  }
  setText(text: string): boolean {
    this.options.text = text;
    this.notify();
    return this.fits();
  }
  fits(): boolean {
    return this.drawn() !== null;
  }
  code(): QrDots | null {
    const code = this.drawn();
    return code && { ...code, dots: [...code.dots] };
  }
  /** Never what is in it, as that may be a password. */
  reads(): string {
    return this.onStage.joined(this.label(), this.fits() ? this.onStage.word("qr_code") : this.onStage.because("too_long").words);
  }
}

/** The dark dots as one path, each row in as few pieces as there are. */
function pathOf({ size, dots }: Code): string {
  let path = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let run = 0;
      while (x + run < size && dots[y * size + x + run]) {
        run++;
      }
      if (run) {
        path += `M${x} ${y}h${run}v1h-${run}z`;
        x += run;
      }
    }
  }
  return path;
}

function QrCodeView({ model }: ViewProps<QrCodeModel>): ReactNode {
  const { metrics, skin } = model.onStage;
  const side = Math.round(model.options.size || (metrics.tiny ? Math.min(62, metrics.height - 2) : model.onStage.px(240)));
  const code = model.drawn();
  const path = useMemo(() => code && pathOf(code), [code]);
  // Whole pixels, or the edges blur
  const each = code ? Math.max(1, Math.floor(side / (code.size + 2 * QUIET))) : 1;
  const from = code ? Math.floor((side - each * code.size) / 2) : 0;
  return (
    <figure {...rootProps(model)} className="arx-qr" role="img" aria-label={model.reads()}>
      <svg className="arx-drawing" width={side} height={side} viewBox={`0 0 ${side} ${side}`} shapeRendering="crispEdges" aria-hidden="true" style={{ width: side, height: side, borderRadius: metrics.tiny ? 0 : Math.min(model.onStage.px(skin.card_radius), side / 16) }}>
        <rect width={side} height={side} fill="#fff" />
        {path && <path d={path} fill="#000" transform={`translate(${from} ${from}) scale(${each})`} />}
      </svg>
      {!code && (
        <span className="arx-qr-none" aria-hidden="true">
          {model.onStage.because("too_long").words}
        </span>
      )}
      {model.labelShown() && !metrics.tiny && (
        <figcaption className="arx-line" aria-hidden="true">
          {model.labelShown()}
        </figcaption>
      )}
    </figure>
  );
}
export const QrCode = /* @__PURE__ */ define<QrCodeOptions, QrCodeHandle, QrCodeModel>("qr_code", QrCodeModel, QrCodeView, defaults.qr_code);

// --- LogView --------------------------------------------------------------------------------------------------------------------------

/** How many of the last ones there already the new ones begin with, so that only the rest is new. */
function overlap(before: readonly string[], now: readonly string[]): number {
  for (let count = Math.min(before.length, now.length); count > 0; count--) {
    if (now.slice(0, count).every((line, i) => line === before[before.length - count + i])) {
      return count;
    }
  }
  return 0;
}

interface LoggedOptions {
  label?: string;
  id?: string;
  rows?: number;
  most?: number;
}
/** Lines in the order in which they come: words, or what is made to words. */
export abstract class Logged<O extends LoggedOptions> extends Control<O> {
  #lines: string[] = [];
  /** How many of the oldest went. */
  #gone = 0;
  /** The last one in view, while somebody scrolled up. */
  #last = 0;
  /** What arrived below since then. null: it follows. */
  #new: number | null = null;
  /** What the app gave last. */
  #from: readonly string[];
  /** It has added one by itself since, or taken all away, so it isn't what it gave any more. */
  #others = false;
  #dragged = 0;
  /** How many there were at first: only what came after those is read out as it comes. */
  #known = 0;

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps) {
    super(stage, options, common);
    this.#from = this.linesOf(options);
    this.#lines = [...this.#from];
    this.#trim();
    this.#known = this.#gone + this.count();
  }
  /** The last ones that came since it is there, for who hears them. What only came into view again by scrolling isn't among them. */
  arrived(): number[] {
    const count = this.count();
    const from = Math.max(0, count - this.rows(), this.#known - this.#gone);
    return Array.from({ length: Math.max(0, count - from) }, (_, i) => from + i);
  }
  /** What the app has given, as lines. */
  protected abstract linesOf(options: Complete<O>): readonly string[];
  override wants(): string {
    return idOr(this.options.id ?? "", this.ownName(), "log");
  }
  protected override ownName(): string {
    return this.options.label ?? "";
  }
  override stops(): number {
    return 1;
  }
  override holds(): boolean {
    return true;
  }
  rows(): number {
    return Math.max(1, Math.trunc(this.options.rows ?? 1) || 1);
  }
  #trim(): void {
    const over = this.count() - Math.max(this.rows(), this.options.most ?? 0);
    if (over > 0) {
      this.#lines = this.#lines.slice(over);
      this.#gone += over;
      this.#last = Math.max(Math.min(this.rows(), this.count()) - 1, this.#last - over); // What is in view stays, until it is what goes
    }
  }
  #add(lines: readonly string[]): void {
    this.#lines.push(...lines);
    this.#new = this.#new === null ? null : this.#new + lines.length;
    this.#trim();
    this.changed();
  }
  protected append(line: string): void {
    this.#others = true;
    this.#add([line]);
  }
  clear(): void {
    this.#others = true;
    this.#gone += this.count();
    this.#lines = [];
    this.toEnd();
  }
  toEnd(): void {
    this.#new = null;
    this.changed();
  }
  follows(): boolean {
    return this.#new === null;
  }
  unseen(): number {
    return this.#new ?? 0;
  }
  count(): number {
    return this.#lines.length;
  }
  /** The last one in view. */
  last(): number {
    return this.follows() ? this.count() - 1 : this.#last;
  }
  line(index: number): string {
    return this.#lines[index] ?? "";
  }
  /** Numbered as they came, so that one keeps its name when the oldest go. */
  idOf(index: number): string {
    return `line-${this.#gone + index + 1}`;
  }
  /** The app draws what it has: more at the end, and maybe fewer at the beginning. If nothing of it was there it is another log. */
  protected override tookOver(next: Complete<O>): void {
    const lines = this.linesOf(next);
    if (!same(lines, this.#from)) {
      this.#follow(lines);
    }
    this.#regain();
    this.#trim();
  }
  /** Of what the app still draws the oldest are there again where there is room for them by now. */
  #regain(): void {
    const count = this.#others ? 0 : Math.min(this.#from.length, Math.max(this.rows(), this.options.most ?? 0)) - this.count();
    if (count > 0) {
      this.#lines = this.#from.slice(-count - this.count());
      this.#gone -= count;
      this.#last += count;
      this.changed();
    }
  }
  #follow(lines: readonly string[]): void {
    const known = overlap(this.#from, lines);
    if (!known && this.#from.length) {
      this.clear();
      this.#others = false;
    }
    this.#from = lines;
    this.#add(lines.slice(known));
  }
  show(wanted: number): void {
    const last = clamp(Math.min(this.rows(), this.count()) - 1, wanted, this.count() - 1);
    if (last === this.last()) {
      return;
    }
    if (last >= this.count() - 1) {
      this.toEnd();
      return;
    }
    this.#new = Math.min(this.#new ?? 0, this.count() - 1 - last); // Those that came into view aren't new any more
    this.#last = last;
    this.changed();
  }
  override turned(steps: number): void {
    this.show(this.last() + steps);
  }
  /** How high a line is, in pixels. */
  pitch(): number {
    const { tiny } = this.onStage.metrics;
    return tiny ? sizes.tiny.icon.small : this.onStage.px(sizes.text.small * 1.4);
  }
  override touch(touch: Touch): boolean {
    if (touch.phase === "down") {
      this.#dragged = this.last();
    } else if (touch.phase === "drag" && Math.abs(touch.dy) >= Math.abs(touch.dx)) {
      const before = this.last();
      this.show(this.#dragged - Math.trunc(touch.dy / this.pitch()));
      return this.last() !== before || this.last() !== this.#dragged; // At its end the page under it goes on
    }
    return false;
  }
  called(): string {
    return this.label() || this.onStage.word("log");
  }
  newWords(): string {
    return this.unseen() ? this.onStage.word("n_new", { n: this.unseen() }) : "";
  }
  override describe(): Affordance[] {
    const { onStage: stage } = this;
    const label = this.unseen() ? stage.word("label_and_value", { label: this.called(), value: this.newWords() }) : this.called();
    const list = windowOf(this.count(), Math.max(0, this.last()), (i) => ({ id: this.idOf(i), label: this.line(i) }));
    return [this.list(list, { label })];
  }
  override perform(_id: string, operation: Operation): Result {
    const count = this.count();
    if (operation.op === "move" || operation.op === "focus") {
      const to = movedTo(operation, this.last(), count);
      if (typeof to !== "number") {
        return to;
      }
      this.show(to);
      return "done";
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    if (!count) {
      return "no_effect";
    }
    const at = operation.option === undefined ? this.last() : Array.from({ length: count }, (_, i) => this.idOf(i)).indexOf(operation.option);
    if (at < 0) {
      return "unknown_option";
    }
    this.show(at);
    return "done";
  }
}

export function LogDrawing<O extends LoggedOptions>({ model }: { model: Logged<O> }): ReactNode {
  const stage = model.onStage;
  const [rows, count, last] = [model.rows(), model.count(), model.last()];
  const first = Math.max(0, last - rows + 1);
  useScrollWheel(model, model.pitch(), () => model.held());
  const drag = useDrag(model);
  return (
    <div {...rootProps(model)} className="arx-log" style={{ ...rootProps(model).style, ...vars({ "--rows": rows }) }}>
      {model.labelShown() && <span className="arx-block-head arx-line">{model.labelShown()}</span>}
      <div
        className="arx-card arx-log-card"
        data-arx-ground="surface"
        role="log"
        aria-live="off" // Or what is scrolled to would be read as if it were new
        aria-label={model.called()}
        tabIndex={model.enabled() ? 0 : -1}
        ref={model.stopRef(0)}
        data-arx-mark={model.dialMark(0)}
        {...pressProps(model, () => model.tapped(0))}
        {...drag}
        // With a mouse one marks words in it, and scrolls with the wheel
        onPointerDown={(event: PointerEvent<HTMLElement>) => event.pointerType !== "mouse" && drag.onPointerDown(event)}
      >
        {count === 0 ? (
          <span className="arx-log-none">{stage.word("no_points")}</span>
        ) : (
          Array.from({ length: last - first + 1 }, (_, i) => first + i).map((i) => (
            <span key={model.idOf(i)} className="arx-line arx-log-line" data-arx-on={i === count - 1 || undefined}>
              {model.line(i)}
            </span>
          ))
        )}
      </div>
      <span className="arx-heard" aria-live="polite" aria-relevant="additions">
        {model.arrived().map((i) => (
          <span key={model.idOf(i)}>{model.line(i)}</span>
        ))}
      </span>
      {model.unseen() > 0 && (
        <button type="button" tabIndex={-1} className="arx-log-new arx-look" data-arx-flat="" data-arx-variant="solid" data-arx-tone="primary" disabled={!model.enabled()} {...pressProps(model, () => model.toEnd())}>
          <Icon icon="chevron_down" size={sizes.icon.small * 0.8} weight={1.3} />
          {model.newWords()}
        </button>
      )}
    </div>
  );
}
class LogViewModel extends Logged<LogViewOptions> implements LogViewHandle {
  protected override linesOf({ lines }: Complete<LogViewOptions>): readonly string[] {
    return lines;
  }
  add(line: string): void {
    this.append(line);
  }
}
const LogViewView = ({ model }: ViewProps<LogViewModel>): ReactNode => <LogDrawing model={model} />;
export const LogView = /* @__PURE__ */ define<LogViewOptions, LogViewHandle, LogViewModel>("log_view", LogViewModel, LogViewView, defaults.log_view);

// --- KeyValues ---------------------------------------------------------------------------------------------------------------------------

class KeyValuesModel extends Shown<KeyValuesOptions> implements KeyValuesHandle {
  override wants(): string {
    return idOr("", this.options.title);
  }
  protected override ownName(): string {
    return this.options.title;
  }
  rows(): Required<KeyValue>[] {
    const { rows } = this.options;
    const ids = idsOf(rows.length, (i) => rows[i] ?? {});
    return rows.map(({ label = "", value = "" }, i) => ({ label, value, id: ids[i] ?? "" }));
  }
  setRows(rows: KeyValue[]): void {
    this.options.rows = rows;
    this.notify();
  }
  setValue(id: string, value: string): boolean {
    const rows = this.rows();
    const at = rows.findIndex((one) => one.id === id);
    if (at < 0) {
      return false;
    }
    this.setRows(rows.map((one, i) => (i === at ? { ...one, value } : one)));
    return true;
  }
  reads(): string {
    const { onStage: stage } = this;
    return stage.sentences(this.label(), ...this.rows().map(({ label, value }) => (label ? stage.word("label_and_value", { label, value: value || stage.word("not_set") }) : value)));
  }
}

const KeyValuesView = ({ model }: ViewProps<KeyValuesModel>): ReactNode => (
  <div {...rootProps(model)} className="arx-values">
    {model.labelShown() && <span className="arx-line arx-values-title">{model.labelShown()}</span>}
    <dl aria-label={model.label() || undefined}>
      {model.rows().map(({ id, label, value }) => (
        <div key={id}>
          <dt className="arx-line">{label}</dt>
          <dd>{value ? afterSigns(value) : <span className="arx-heard">{model.onStage.word("not_set")}</span>}</dd>
        </div>
      ))}
    </dl>
  </div>
);
export const KeyValues = /* @__PURE__ */ define<KeyValuesOptions, KeyValuesHandle, KeyValuesModel>("key_values", KeyValuesModel, KeyValuesView, defaults.key_values);

// --- CodeBlock ------------------------------------------------------------------------------------------------------------------------------

class CodeBlockModel extends Control<CodeBlockOptions> implements CodeBlockHandle {
  /** What scrolls. */
  box: HTMLElement | null = null;
  extent: Extent | null = null;

  override wants(): string {
    return idOr(this.options.id, this.options.label, "code");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return this.options.rows > 0 ? 1 : 0;
  }
  override holds(): boolean {
    return true;
  }
  protected override takes(key: keyof CodeBlockOptions, value: Complete<CodeBlockOptions>[keyof CodeBlockOptions]): boolean {
    if (key !== "text") {
      return false;
    }
    this.setText(value as string);
    return true;
  }
  /** Another one begins at its beginning. */
  setText(text: string): void {
    if (text !== this.options.text) {
      this.options.text = text;
      if (this.box) {
        this.box.scrollTop = 0;
      }
      this.notify();
    }
  }
  see = (): void => {
    const before = this.extent;
    this.extent = extentOf(this.box);
    if (before?.from !== this.extent?.from || before?.share !== this.extent?.share) {
      this.notify();
    }
  };
  override turned(steps: number): void {
    scrollLines(this.box, steps, this.onStage.px(sizes.text.small * 1.4));
    this.see();
  }
  reads(): string {
    return this.onStage.sentences(this.label(), this.options.text);
  }
}

function CodeBlockView({ model }: ViewProps<CodeBlockModel>): ReactNode {
  const { text, rows, numbers } = model.options;
  const lines = text.split("\n");
  const scrolls = model.stops() > 0;
  useLayoutEffect(model.see);
  useSizes(model.see, () => [model.box]);
  return (
    <div {...rootProps(model)} className="arx-code" style={{ ...rootProps(model).style, ...vars({ "--rows": rows || undefined, "--digits": numbers ? String(lines.length).length : undefined }) }}>
      {model.labelShown() && <span className="arx-block-head arx-line">{model.labelShown()}</span>}
      <div className="arx-card arx-code-card" data-arx-ground="surface" data-arx-mark={scrolls ? model.dialMark(0) : undefined} {...(scrolls ? pressProps(model, (event: MouseEvent) => !hasMarked(event) && model.tapped(0)) : {})}>
        <pre
          role={scrolls ? "region" : undefined}
          aria-label={scrolls ? model.label() || model.onStage.word("code") : undefined}
          tabIndex={scrolls && model.enabled() ? 0 : undefined}
          data-arx-scrolls={scrolls || undefined}
          ref={(element) => {
            const leave = scrolls ? model.stopRef(0)(element) : undefined;
            model.box = element;
            return () => {
              model.box = null;
              leave?.();
            };
          }}
          onScroll={model.see}
        >
          <code>
            {lines.map((line, i) => (
              <span key={i} className="arx-code-line" data-arx-number={numbers ? i + 1 : undefined}>
                {line || "\n"}
              </span>
            ))}
          </code>
        </pre>
        <ScrollMark extent={model.extent} />
      </div>
    </div>
  );
}
/** Whoever marked some of the text to copy it didn't press anything. */
const hasMarked = (event: MouseEvent): boolean => event.detail !== 0 && String((isElement(event.target) ? event.target.ownerDocument.defaultView : window)?.getSelection?.() ?? "") !== "";
export const CodeBlock = /* @__PURE__ */ define<CodeBlockOptions, CodeBlockHandle, CodeBlockModel>("code_block", CodeBlockModel, CodeBlockView, defaults.code_block);

// --- BadgeRow --------------------------------------------------------------------------------------------------------------------------------

class BadgeRowModel extends Shown<BadgeRowOptions> implements BadgeRowHandle {
  override wants(): string {
    return idOr("", this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  setBadges(badges: BadgeItem[]): void {
    this.options.badges = badges;
    this.notify();
  }
  /** All of them, also those that aren't shown. */
  reads(): string {
    const { onStage: stage } = this;
    const [label, value] = [this.label(), stage.joined(...this.options.badges.map((one) => one.text ?? ""))];
    return label && value ? stage.word("label_and_value", { label, value }) : value;
  }
  shown(): BadgeItem[] {
    const { badges, most } = this.options;
    const more = most > 0 ? badges.length - most : 0;
    return more > 0 ? [...badges.slice(0, most), { text: this.onStage.word("n_more", { n: more }), tone: "neutral", variant: "soft" }] : badges;
  }
}
const BadgeRowView = ({ model }: ViewProps<BadgeRowModel>): ReactNode => (
  <div {...rootProps(model)} className="arx-badges" data-arx-align={model.options.align} role="img" aria-label={model.reads() || undefined}>
    {model.shown().map((one, i) => (
      <BadgeDrawing key={i} {...one} />
    ))}
  </div>
);
export const BadgeRow = /* @__PURE__ */ define<BadgeRowOptions, BadgeRowHandle, BadgeRowModel>("badge_row", BadgeRowModel, BadgeRowView, defaults.badge_row);

// --- StepProgress --------------------------------------------------------------------------------------------------------------------------------

class StepProgressModel extends Shown<StepProgressOptions> implements StepProgressHandle {
  override wants(): string {
    return "step-progress";
  }
  set(step: number, value = 0): void {
    Object.assign(this.options, { step, value });
    this.notify();
  }
  count(): number {
    return this.options.steps.length;
  }
  step(): number {
    return clamp(0, Math.trunc(this.options.step) || 0, this.count());
  }
  value(): number {
    return this.step() < this.count() ? clamp(0, this.options.value || 0, 1) : 0;
  }
  isOver(): boolean {
    return this.step() >= this.count();
  }
  stepWords(): string {
    return this.onStage.word("step_of", { n: this.step() + 1, all: this.count() });
  }
  nameNow(): string {
    return this.isOver() ? this.onStage.word("all_done") : (this.options.steps[this.step()] ?? "");
  }
  reads(): string {
    if (!this.count()) {
      return "";
    }
    return this.isOver() ? this.nameNow() : this.onStage.joined(this.stepWords(), this.nameNow(), this.value() > 0 ? numberText(this.value() * 100, 1, "%") : "");
  }
}

function StepProgressView({ model }: ViewProps<StepProgressModel>): ReactNode {
  const count = model.count();
  const [over, at] = [model.isOver(), model.step() + model.value()];
  return (
    <div
      {...rootProps(model)}
      className="arx-step-progress"
      role="progressbar"
      aria-label={model.label() || undefined}
      aria-valuenow={count ? Math.round((at / count) * 100) : 0}
      aria-valuetext={model.reads() || undefined}
      data-arx-tone={over ? "success" : model.options.tone}
    >
      {count > 0 && (
        <>
          <span className="arx-head" aria-hidden="true">
            <span className="arx-line">{model.nameNow()}</span>
            {!over && <span className="arx-step-progress-at">{model.onStage.metrics.tiny ? `${model.step() + 1}/${count}` : model.stepWords()}</span>}
          </span>
          <span className="arx-step-progress-in">
            {Array.from({ length: count }, (_, i) => (
              <Track key={i} to={clamp(0, at - i, 1)} />
            ))}
          </span>
        </>
      )}
    </div>
  );
}
export const StepProgress = /* @__PURE__ */ define<StepProgressOptions, StepProgressHandle, StepProgressModel>("step_progress", StepProgressModel, StepProgressView, defaults.step_progress);
