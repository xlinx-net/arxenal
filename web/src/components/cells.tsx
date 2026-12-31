// Lit pads: one, a grid with names for its rows and columns, and the steps of a pattern.
import { type MouseEvent, type PointerEvent, type ReactNode, useLayoutEffect, useRef } from "react";
import { cellLook } from "../core/cells.ts";
import { Celled, type CellState, NO_CELL } from "../core/celled.ts";
import { idOr, type Said, same } from "../core/control.ts";
import type { Says } from "../core/ranges.ts";
import { type Affordance, idsOf, type Operation, type Result } from "../core/semantics.ts";
import { choicesOf, invoked } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import {
  type CellGridHandle,
  type CellGridOptions,
  type CellHandle,
  type CellOptions,
  type Choice,
  type GridCell,
  type Mark,
  type SequencerStep,
  type StepSequencerHandle,
  type StepSequencerOptions,
  type Tone,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Changed, define, rootProps, type ViewProps } from "../react/define.tsx";
import { useGround, useUnits } from "../react/ground.ts";
import { Icon } from "../react/Icon.tsx";
import { capture, NativeRange, PartMark, useScrollWheel, useSizes, vars } from "../react/parts.tsx";
import { textWide } from "./ranged.tsx";
import { Head } from "./values.tsx";

/** Where the bar of an amount is lit, in shares of its way. Less than nothing goes the other way from the middle. */
export function barOf(amount: number, twoSided: boolean): { from: number; to: number } {
  if (!twoSided) {
    return { from: 0, to: clamp(0, amount, 1) };
  }
  const end = 0.5 + clamp(-1, amount, 1) / 2;
  return { from: Math.min(0.5, end), to: Math.max(0.5, end) };
}

interface LitPadProps<O extends object> {
  model: Celled<O>;
  index: number;
  tone: Tone;
  /** What is written in it. */
  label?: string;
  twoSided?: boolean;
  /** Without an amount there is no bar, and it is as bright as it gets. */
  amounts?: boolean;
  /** It is only held: lit for as long, and without an amount. */
  momentary?: boolean;
  pale?: boolean;
}

/** One pad. It takes a finger as soon as that comes down, and several fingers take several. */
export function LitPad<O extends object>({ model, index, tone, label = "", twoSided = false, amounts = true, momentary = false, pale = false }: LitPadProps<O>): ReactNode {
  const ground = useGround();
  const { skin, metrics } = model.onStage;
  const { amount, color, ...is } = model.state(index);
  const on = is.on || (momentary && model.isHeldAt(index));
  const look = cellLook(skin, ground, tone, color, on, amounts && !momentary ? amount : 1);
  const bar = barOf(amount, twoSided);
  const shows = amounts && !momentary && (on || amount !== 0);
  const finger = (event: PointerEvent<HTMLElement>) => event.pointerId;
  return (
    <span className="arx-cell-place">
      <button
        type="button"
        className="arx-cell"
        ref={model.stopRef(index)}
        tabIndex={model.tabIndex(index)}
        disabled={!model.enabled() || !model.canUse(index)}
        aria-disabled={!model.isFree("on") || undefined}
        aria-label={momentary ? model.nameOf(index) : model.switchName(index)}
        aria-pressed={momentary ? undefined : on}
        aria-description={model.onStage.sentences(momentary ? (model.isHeldAt(index) ? model.onStage.word("held") : "") : amounts ? model.wordsAt(index) : "", model.off("on")?.why ?? "") || undefined}
        data-arx-off={!model.canUse(index) || undefined}
        data-arx-own=""
        data-arx-mark={model.dialMark(index)}
        data-arx-held={(amounts && model.isHeldAt(index)) || undefined}
        data-arx-pale={pale || undefined}
        data-arx-only-held={momentary || undefined}
        style={vars({ "--fill": look.fill, "--line": look.line, "--ink": look.ink, "--ring": look.ring })}
        onMouseDown={(event) => event.preventDefault()} // The focus goes there once it is pressed, and not when a hand takes it
        onPointerDown={(event) => {
          if (event.button === 0 && amounts) {
            capture(event.currentTarget, event.pointerId);
            model.fingerDown(finger(event), index);
          }
        }}
        onPointerUp={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const beside = box.width > 0 && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
          model.fingerUp(finger(event), !beside);
        }}
        onPointerCancel={(event) => model.fingerUp(finger(event), false)}
        onClick={(event: MouseEvent) => {
          // With an amount a finger has done it already. A screen reader's click has no place
          if ((!amounts || event.detail === 0) && model.usable()) {
            model.onStage.focus(model, index);
            model.onStage.moveDom(model.stopElement(index));
            model.activate(index);
          }
        }}
      >
        {label && !metrics.tiny && <span className="arx-cell-label">{label}</span>}
        {shows && (
          <svg className="arx-cell-bar" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
            {!skin.one_bit && <rect className="arx-cell-rest" width={100} height={10} fill={look.rest} />}
            {amount !== 0 && <rect className="arx-cell-much" x={bar.from * 100} width={Math.max(2, (bar.to - bar.from) * 100)} height={10} fill={look.bar} />}
          </svg>
        )}
        {shows && twoSided && <span className="arx-cell-middle" style={{ background: look.bar }} />}
        <PartMark model={model} part="amount" around="bar" />
      </button>
      {/* For who can't hold it down and turn meanwhile */}
      {amounts && !momentary && (
        <input
          type="range"
          className="arx-native"
          tabIndex={-1}
          aria-label={model.amountName(index)}
          aria-valuetext={model.percent(index)}
          value={amount}
          min={model.least()}
          max={1}
          step={model.step()}
          disabled={!model.enabled() || !model.isFree("amount")}
          aria-description={model.off("amount")?.why || undefined}
          onChange={(event) => model.usable() && model.putAmount(index, Number(event.currentTarget.value))}
        />
      )}
    </span>
  );
}

// --- Cell -----------------------------------------------------------------------------------------------------------------------------

class CellModel extends Celled<CellOptions> implements CellHandle {
  constructor(stage: StageCore, options: Complete<CellOptions>, common: CommonProps) {
    super(stage, options, common);
    this.states = [{ on: options.on, amount: this.fit(options.amount), kept: options.held, color: options.color }];
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "cell");
  }
  override suffixes(): readonly string[] {
    return this.options.momentary ? [] : [this.amountEnding()];
  }
  protected override amountMarks(): readonly Mark[] {
    return this.options.amountMarks;
  }
  protected override amountStandard(): number | null {
    return this.options.amountResetTo;
  }
  override amountEnding(): string {
    return this.options.amountEnding || "-amount";
  }
  /** As a person does it. */
  resetAmount(): void {
    const to = this.amountStandard();
    if (to !== null && !this.options.momentary) {
      this.putAmount(0, to);
    }
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override isGroup(): boolean {
    return !this.options.momentary;
  }
  override stops(): number {
    return 1;
  }
  protected override amountStep(): number {
    return this.options.step;
  }
  protected override twoSided(): boolean {
    return this.options.twoSided;
  }
  protected override endingOf(): string {
    return "";
  }
  override nameOf(): string {
    return this.label() || this.onStage.word("cell");
  }
  on(): boolean {
    return this.state(0).on;
  }
  amount(): number {
    return this.state(0).amount;
  }
  isHeld(): boolean {
    return this.isHeldAt(0);
  }
  #is(more: Partial<CellState>): void {
    const next = { ...this.state(0), ...more };
    if (!same(next, this.state(0))) {
      this.states = [next];
      this.changed();
    }
  }
  set(on: boolean, amount: number): void {
    this.#is({ on });
    this.sayAmount(0, amount);
  }
  setAmountSays(amountSays: Says): void {
    this.options.amountSays = amountSays;
    this.changed();
  }
  protected override amountSays(): Says {
    return this.options.amountSays;
  }
  /** What a function of the app said last. */
  #answered = "";
  protected override followed(): void {
    const now = typeof this.options.amountSays === "function" ? this.percent(0) : "";
    if (now !== this.#answered) {
      this.#answered = now;
      this.changed();
    }
  }
  override canUse(): boolean {
    return this.isFree("on") || (!this.options.momentary && this.isFree("amount"));
  }
  protected override hasPart(part: string): boolean {
    return part === "on" || (part === "amount" && !this.options.momentary);
  }
  protected override placeFor(part: string): number {
    return part === "on" ? 0 : -1; // The bar has one of its own
  }
  protected override partsAreOff(): void {
    if (!this.isFree("amount")) {
      this.handGone(this.stopName(0));
    }
    if (this.inHands() && !this.canUse()) {
      this.interrupted(); // Nothing is left that a hand could do there, and that was no press
    }
  }
  setHeld(held: boolean): void {
    this.#is({ kept: held });
  }
  nudge(steps: number): void {
    this.dialed(0, steps);
  }
  reads(): string {
    const value = this.options.momentary ? this.onStage.word(this.isHeld() ? "held" : "not_held") : this.wordsAt(0);
    return this.onStage.word("label_and_value", { label: this.nameOf(), value });
  }
  isMomentary(): boolean {
    return this.options.momentary;
  }
  override turnsWhileDown(): boolean {
    return !this.options.momentary && this.isFree("amount");
  }
  override activate(stop: number): void {
    if (!this.options.momentary) {
      super.activate(stop);
    } else if (stop === 0 && this.isFree("on")) {
      this.tell(this.options.onPress);
    }
  }
  protected override takes(key: keyof CellOptions, value: Complete<CellOptions>[keyof CellOptions]): boolean {
    this.options[key] = value as never;
    const { on, amount, held, color } = this.options;
    if (key === "on") {
      this.#is({ on });
    } else if (key === "amount") {
      if (this.fit(amount) !== this.amount() || this.hasFinger(this.stopName(0))) {
        this.sayAmount(0, amount);
      }
    } else if (key === "held" || key === "color") {
      this.#is({ kept: held, color });
    }
    return true;
  }
  protected override tellOn(_index: number, on: boolean): void {
    this.options.on = on;
    this.tell(this.options.onChange, on);
  }
  protected override tellAmount(_index: number, amount: number): void {
    this.options.amount = amount;
    this.tell(this.options.onAmount, amount);
  }
  protected override tellHeld(_index: number, held: boolean): void {
    this.tellHand(held, this.options.onHold, held);
  }
  override describe(): Affordance[] {
    return this.options.momentary ? [this.action({ label: this.nameOf(), ...(this.isHeld() ? { held: true } : {}), ...this.sayOff("on") })] : this.describeOne(0);
  }
  override perform(id: string, operation: Operation): Result {
    if (this.options.momentary) {
      return invoked(operation, () => this.activate(0));
    }
    return id === this.id() ? this.performOn(0, operation) : this.performAmount(0, operation);
  }
}

const CellView = ({ model }: ViewProps<CellModel>): ReactNode => {
  const { size, height, tone, twoSided } = model.options;
  const root = rootProps(model);
  return (
    <div
      {...root}
      data-arx-width={root["data-arx-width"] === "natural" ? undefined : root["data-arx-width"]}
      className="arx-cell-one"
      style={{ ...root.style, ...(height > 0 ? { height } : {}), ...(size > 0 ? vars({ "--side": `${size}px` }) : {}) }}
    >
      <LitPad model={model} index={0} tone={tone} label={model.labelShown()} twoSided={twoSided} momentary={model.isMomentary()} />
      <Changed model={model} />
    </div>
  );
};
export const Cell = /* @__PURE__ */ define<CellOptions, CellHandle, CellModel>("cell", CellModel, CellView, defaults.cell, begins.cell);

// --- CellGrid ---------------------------------------------------------------------------------------------------------------------------

/** What only the web has. */
export interface CellGridExtras {
  /** From one cell to the next, in pixels: one number, or across and down. Left out, it is the skin's. */
  gap?: number | { readonly column: number; readonly row: number } | null;
  /** The id of a cell for others, all of it, by the ids of its row and its column. Its amount has `amountEnding` behind that. Left out, it is made of the grid's id and those two. */
  cellId?: ((row: string, column: string) => string) | null;
  /** Whether the names of rows and columns are drawn. Others get them either way. */
  showsNames?: boolean;
  /** What an amount of 1 is to others and as it is written, and in which unit: 100 and "ct" for a detune. Left out, others get 0 to 1, and percent is written. */
  most?: number;
  unit?: string;
}
type GridOptions = CellGridOptions & CellGridExtras;

class CellGridModel extends Celled<GridOptions> implements CellGridHandle {
  #rows: Required<Choice>[];
  #columns: Required<Choice>[];
  #endings: string[] = [];

  constructor(stage: StageCore, options: Complete<GridOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#rows = choicesOf(options.rows);
    this.#columns = choicesOf(options.columns);
    this.#name();
    this.states = this.#from(options.cells);
  }
  rows(): readonly Required<Choice>[] {
    return this.#rows;
  }
  columns(): readonly Required<Choice>[] {
    return this.#columns;
  }
  #count(): number {
    return this.#rows.length * this.#columns.length;
  }
  #place(index: number): { row: string; column: string } {
    const across = this.#columns.length;
    return { row: this.#rows[Math.floor(index / across)]?.id ?? "", column: this.#columns[index % across]?.id ?? "" };
  }
  /** -1 if there is none. */
  #find(row: string, column: string): number {
    const [y, x] = [this.#rows.findIndex((one) => one.id === row), this.#columns.findIndex((one) => one.id === column)];
    return y < 0 || x < 0 ? -1 : y * this.#columns.length + x;
  }
  /** A row "a" with a column "b-c" isn't a row "a-b" with a column "c", so two that would have the same id get a number. */
  #name(): void {
    const names = ["", this.amountEnding()].flatMap((amount) =>
      Array.from({ length: this.#count() }, (_, i) => {
        const { row, column } = this.#place(i);
        return { id: `-${row}-${column}${amount}` };
      }),
    );
    this.#endings = idsOf(names.length, (i) => names[i] ?? {});
  }
  protected override amountMarks(): readonly Mark[] {
    return this.options.amountMarks;
  }
  protected override amountStandard(): number | null {
    return this.options.amountResetTo;
  }
  override amountEnding(): string {
    return this.options.amountEnding || "-amount";
  }
  /** As the app names it, or null. */
  #ownId(index: number): string | null {
    const { row, column } = this.#place(index);
    return this.options.cellId?.(row, column) || null;
  }
  protected override amountIn(): { most: number; unit: string } | null {
    const { most, unit } = this.options;
    return unit || most !== 1 ? { most: most > 0 && Number.isFinite(most) ? most : 1, unit } : null;
  }
  #from(cells: readonly GridCell[]): CellState[] {
    const all = Array.from({ length: this.#count() }, () => ({ ...NO_CELL }));
    // From behind: one that is named twice is what is said of it first, as everywhere, and what a person changes is kept there too
    for (const { row, column, on = false, amount = 0, held = false, color = null } of cells.toReversed()) {
      const at = this.#find(row, column);
      if (at >= 0) {
        all[at] = { on, amount: this.fit(amount), kept: held, color };
      }
    }
    return all;
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "grid");
  }
  override suffixes(): readonly string[] {
    return this.#endings;
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override isGroup(): boolean {
    return true;
  }
  override stops(): number {
    return this.#count();
  }
  override stopName(stop: number): string {
    const { row, column } = this.#place(stop);
    return JSON.stringify([row, column]);
  }
  protected override amountStep(): number {
    return this.options.step;
  }
  protected override twoSided(): boolean {
    return this.options.twoSided;
  }
  protected override endingOf(index: number): string {
    return this.#endings[index] ?? "";
  }
  override nameOf(index: number): string {
    const { row, column } = this.#place(index);
    const called = (all: readonly Required<Choice>[], id: string) => all.find((one) => one.id === id)?.label || id;
    return this.onStage.word("label_and_part", { label: called(this.#rows, row), part: called(this.#columns, column) });
  }
  /** Those that are on, are kept, or have an amount or a colour. */
  cells(): Required<GridCell>[] {
    return this.states.flatMap(({ on, amount, kept, color }, i) => (on || amount !== 0 || kept || color ? [{ ...this.#place(i), on, amount, color, held: kept }] : []));
  }
  setCells(cells: GridCell[]): void {
    this.sayAll(this.#from(cells));
  }
  setNames(rows: Choice[], columns: Choice[]): void {
    Object.assign(this.options, { rows, columns });
    this.rearranged(() => this.#rename());
    this.changed();
  }
  /** Each cell stays what it is, by its ids. */
  #rename(): void {
    const before = this.states.map((state, i) => ({ state, ...this.#place(i) }));
    this.#rows = choicesOf(this.options.rows);
    this.#columns = choicesOf(this.options.columns);
    this.#name();
    this.states = Array.from({ length: this.#count() }, () => ({ ...NO_CELL }));
    for (const { state, row, column } of before) {
      const at = this.#find(row, column);
      if (at >= 0) {
        this.states[at] = state;
      }
    }
    this.handsMoved((index) => {
      const was = before[index];
      return was ? this.#find(was.row, was.column) : -1; // What a hand holds stays held, or is gone
    });
  }
  protected override takes(key: keyof GridOptions, value: Complete<GridOptions>[keyof GridOptions]): boolean {
    this.options[key] = value as never;
    if (key === "rows" || key === "columns" || key === "amountEnding") {
      this.#rename();
    } else if (key === "cells") {
      this.setCells(value as GridCell[]);
    }
    return true;
  }
  protected override tookOver(next: Complete<GridOptions>, said: Said): void {
    if (said.cells) {
      this.setCells(next.cells); // Their rows and columns may be here only now
    }
  }
  nudge(row: string, column: string, steps: number): void {
    this.dialed(this.#find(row, column), steps);
  }
  protected override tellOn(index: number, on: boolean): void {
    const { row, column } = this.#place(index);
    this.tell(this.options.onChange, row, column, on);
  }
  protected override tellAmount(index: number, amount: number): void {
    const { row, column } = this.#place(index);
    this.tell(this.options.onAmount, row, column, amount);
  }
  protected override tellHeld(index: number, held: boolean): void {
    const { row, column } = this.#place(index);
    this.tellHand(held, this.options.onHold, row, column, held);
  }
  override describe(): Affordance[] {
    return this.states.flatMap((_, i) => {
      const own = this.#ownId(i);
      return this.describeOne(i).map((one, part) => (own === null ? one : { ...one, id: part ? own + this.amountEnding() : own }));
    });
  }
  override perform(id: string, operation: Operation): Result {
    const own = this.options.cellId ? this.states.findIndex((_, i) => [this.#ownId(i), this.#ownId(i) + this.amountEnding()].includes(id)) : -1;
    if (own >= 0) {
      return id === this.#ownId(own) ? this.performOn(own, operation) : this.performAmount(own, operation);
    }
    const at = this.#endings.indexOf(id.slice(this.id().length));
    const count = this.#count();
    return at < 0 ? "unknown" : at < count ? this.performOn(at, operation) : this.performAmount(at - count, operation);
  }
  /** Only those that have something to say, as there may be many. */
  reads(): string {
    const { onStage: stage } = this;
    const all = this.states.flatMap(({ on, amount }, i) => (on || amount !== 0 || this.isHeldAt(i) ? [stage.word("label_and_value", { label: this.nameOf(i), value: this.wordsAt(i) })] : []));
    const value = all.length ? stage.joined(...all) : stage.word("all_off");
    return this.label() ? stage.word("label_and_value", { label: this.label(), value }) : value;
  }
}

/** The name of a row or a column. */
const Named = ({ one, here }: { one: Required<Choice>; here: boolean }): ReactNode => (
  <span className="arx-line" data-arx-here={here || undefined}>
    {one.icon ? <Icon icon={one.icon} size={sizes.icon.small} /> : one.label}
  </span>
);

function CellGridView({ model }: ViewProps<CellGridModel>): ReactNode {
  const { tone, twoSided, size, label, gap, showsNames } = model.options;
  const { tiny } = model.onStage.metrics;
  // A mouse has no second hand: while a pad is held, its wheel turns that
  useScrollWheel(model, model.onStage.px(40), () => model.heldByHand() >= 0, true);
  const [rows, columns] = [model.rows(), model.columns()];
  const at = model.inView();
  const there = at >= 0 && at < model.stops();
  const { on, amount } = model.state(at);
  const named = (all: readonly Required<Choice>[]) => !tiny && showsNames && all.some((one) => one.label || one.icon);
  const says = there ? (on || amount !== 0 ? model.percent(at) : model.onStage.word("cell_off")) : "";
  return (
    <div {...rootProps(model)} className="arx-cells" role="group" aria-label={model.label() || undefined}>
      {label && <Head label={there ? model.nameOf(at) : model.labelShown()} value={says} />}
      {model.stops() > 0 ? (
        <div
          className="arx-cells-in"
          style={vars({ "--columns": `${named(rows) ? "minmax(0, max-content) " : ""}repeat(${columns.length}, minmax(0, calc(1.5 * var(--most))))`, "--most": size > 0 ? `${size}px` : undefined, "--gap": gap === null ? undefined : typeof gap === "number" ? `${gap}px` : `${gap.row}px ${gap.column}px` })}
        >
          {named(columns) && (
            <span className="arx-cells-above" aria-hidden="true">
              {named(rows) && <span />}
              {columns.map((one, x) => (
                <Named key={one.id} one={one} here={there && at % columns.length === x} />
              ))}
            </span>
          )}
          {rows.map((row, y) => (
            <span key={row.id} className="arx-cells-row">
              {named(rows) && (
                <span className="arx-cells-beside" aria-hidden="true">
                  <Named one={row} here={there && Math.floor(at / columns.length) === y} />
                </span>
              )}
              {columns.map((column, x) => (
                <LitPad key={column.id} model={model} index={y * columns.length + x} tone={tone} twoSided={twoSided} />
              ))}
            </span>
          ))}
        </div>
      ) : (
        <span className="arx-cells-none">{model.onStage.word("none")}</span>
      )}
      <Changed model={model} />
    </div>
  );
}
export const CellGrid = /* @__PURE__ */ define<CellGridOptions, CellGridHandle, CellGridModel, CellGridExtras>("cell_grid", CellGridModel, CellGridView, { ...defaults.cell_grid, gap: null, cellId: null, showsNames: true, most: 1, unit: "" }, begins.cell_grid);

// --- StepSequencer ------------------------------------------------------------------------------------------------------------------------

const MOST_STEPS = 64;

/** What only the web has. */
export interface StepSize {
  /** How large a step is, in pixels: one number for a square, or both. They get smaller where there is no room. Left out, they are as wide as fits. */
  size?: number | { readonly width: number; readonly height: number };
}
type SequencerOptions = StepSequencerOptions & StepSize;

class StepSequencerModel extends Celled<SequencerOptions> implements StepSequencerHandle {
  /** How wide the names of the rows are, once somebody could measure that. */
  names = 0;
  #rows: Required<Choice>[] = [];
  #steps = 1;

  constructor(stage: StageCore, options: Complete<SequencerOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#build(options.on);
  }
  #build(on: readonly SequencerStep[]): void {
    const { rows, steps } = this.options;
    this.#rows = rows.length ? choicesOf(rows) : choicesOf([{ id: "row" }]);
    this.#steps = clamp(1, Math.trunc(steps) || 1, MOST_STEPS);
    this.states = this.#from(on);
  }
  #from(on: readonly SequencerStep[]): CellState[] {
    const all = Array.from({ length: this.#rows.length * this.#steps }, () => ({ ...NO_CELL }));
    for (const { row = "", step = 1, on: is = true, amount = 1 } of on.toReversed()) {
      const y = row === "" && this.#rows.length === 1 ? 0 : this.#rows.findIndex((one) => one.id === row);
      if (y >= 0 && step >= 1 && step <= this.#steps) {
        all[y * this.#steps + step - 1] = { ...NO_CELL, on: is, amount: this.options.amounts ? this.fit(amount) : 0 };
      }
    }
    return all;
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "steps");
  }
  override suffixes(): readonly string[] {
    const endings = this.states.map((_, i) => this.endingOf(i));
    return [...endings, ...(this.options.amounts ? endings.map((one) => `${one}-amount`) : []), ...(this.options.onLength ? ["-length"] : [])];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override isGroup(): boolean {
    return true;
  }
  rows(): readonly Required<Choice>[] {
    return this.#rows;
  }
  steps(): number {
    return this.#steps;
  }
  row(index: number): Required<Choice> | undefined {
    return this.#rows[Math.floor(index / this.#steps)];
  }
  /** From 1. */
  stepOf(index: number): number {
    return (index % this.#steps) + 1;
  }
  protected override amountStep(): number {
    return 0.05;
  }
  protected override twoSided(): boolean {
    return false;
  }
  protected override endingOf(index: number): string {
    const row = this.row(index);
    return this.#rows.length === 1 && !row?.label ? `-${this.stepOf(index)}` : `-${row?.id}-${this.stepOf(index)}`;
  }
  override nameOf(index: number): string {
    return this.onStage.word("name_and_value", { name: this.row(index)?.label || this.onStage.word("step"), value: this.stepOf(index) });
  }
  override stops(): number {
    return this.states.length + (this.options.onLength ? 1 : 0);
  }
  override stopName(stop: number): string {
    return stop < this.states.length ? this.endingOf(stop) : "-length";
  }
  #onStep(): boolean {
    return this.onStage.stopOf(this) < this.states.length;
  }
  /** Only how many are played is a value that the dial holds. */
  override holds(): boolean {
    return this.options.onLength !== null && this.onStage.stopOf(this) === this.states.length;
  }
  override heldDown(): boolean {
    return this.options.amounts && this.#onStep();
  }
  override turnsWhileDown(): boolean {
    return this.options.amounts && (this.inHands() || this.#onStep());
  }
  override arrow(arrow: "left" | "right" | "up" | "down"): number {
    return this.held() ? (arrow === "right" || arrow === "up" ? 1 : -1) : super.arrow(arrow);
  }
  override turned(steps: number): void {
    if (this.inHands()) {
      super.turned(steps);
    } else if (this.held()) {
      this.putLength(this.length() + steps);
    }
  }
  protected override switchedOn(one: CellState): void {
    if (this.options.amounts && one.on && one.amount === 0) {
      one.amount = 1; // A step without any would be on and not be heard
    }
  }
  on(): Required<SequencerStep>[] {
    return this.states.flatMap(({ on, amount }, i) => (on || amount !== 0 ? [{ row: this.row(i)?.id ?? "", step: this.stepOf(i), on, amount: this.options.amounts ? amount : 1 }] : []));
  }
  setOn(steps: SequencerStep[]): void {
    this.sayAll(this.#from(steps));
  }
  setPlayhead(step: number): void {
    this.options.playhead = step;
    this.notify();
  }
  length(): number {
    const { length } = this.options;
    return length > 0 ? Math.min(Math.round(length), this.#steps) : this.#steps;
  }
  setLength(length: number): void {
    const next = clamp(1, Math.round(length), this.#steps);
    if (next !== this.length()) {
      this.options.length = next;
      this.changed();
    }
  }
  putLength(length: number): boolean {
    const before = this.length();
    this.setLength(length);
    if (this.length() === before) {
      return false;
    }
    this.tell(this.options.onLength, this.length());
    return true;
  }
  protected override takes(key: keyof SequencerOptions, value: Complete<SequencerOptions>[keyof SequencerOptions]): boolean {
    if (key === "on") {
      return true; // Once its rows and steps are known
    }
    if (key === "rows" || key === "steps" || key === "amounts") {
      const on = this.on();
      this.options[key] = value as never;
      this.#build(on); // Each stays what it is, by its row and its number
      return true;
    }
    return false;
  }
  protected override tookOver(next: Complete<SequencerOptions>, said: Said): void {
    if (said.on) {
      this.setOn(next.on);
    }
  }
  protected override tellOn(index: number, on: boolean): void {
    this.tell(this.options.onChange, this.row(index)?.id ?? "", this.stepOf(index), on);
  }
  protected override tellAmount(index: number, amount: number): void {
    this.tell(this.options.onAmount, this.row(index)?.id ?? "", this.stepOf(index), amount);
  }
  protected override tellHeld(): void {}
  lengthName(): string {
    return this.onStage.word("label_and_part", { label: this.label() || this.onStage.word("steps"), part: this.onStage.word("part_length") });
  }
  override describe(): Affordance[] {
    return [
      ...this.states.flatMap((_, i) => this.describeOne(i, this.options.amounts)),
      ...(this.options.onLength ? [this.range(this.length(), 1, this.#steps, 1, { id: `${this.id()}-length`, label: this.lengthName() })] : []),
    ];
  }
  override perform(id: string, operation: Operation): Result {
    const ending = id.slice(this.id().length);
    if (ending === "-length" && this.options.onLength) {
      if (operation.op === "nudge") {
        return this.putLength(this.length() + operation.delta) ? "done" : "no_effect";
      }
      if (operation.op !== "set") {
        return "unsupported";
      }
      if (operation.option || operation.at !== undefined || typeof operation.value !== "number") {
        return "bad_arguments";
      }
      this.putLength(operation.value);
      return "done";
    }
    const at = this.states.findIndex((_, i) => ending === this.endingOf(i) || ending === `${this.endingOf(i)}-amount`);
    return at < 0 ? "unknown" : ending.endsWith("-amount") ? this.performAmount(at, operation) : this.performOn(at, operation);
  }
  reads(): string {
    const { onStage: stage } = this;
    const all = this.#rows.map((row, y) => {
      const steps = Array.from({ length: this.#steps }, (_, x) => x + 1).filter((step) => this.state(y * this.#steps + step - 1).on).join(" ");
      return steps && row.label ? stage.word("name_and_value", { name: row.label, value: steps }) : steps;
    });
    return stage.word("label_and_value", { label: this.label() || stage.word("steps"), value: stage.joined(...all) || stage.word("all_off") });
  }
  /** Between two steps, in units. Null: as the skin has it. */
  gap(): number | null {
    const { gap } = this.options;
    return gap >= 0 ? gap / this.onStage.metrics.scale : null;
  }
  /** How many are beside each other: half as many, until each has room for a finger. All in units. */
  shape(width: number): { side: number; line: number; wide: number; high: number | null } {
    const { tiny, scale } = this.onStage.metrics;
    const unit = tiny ? 1 / scale : 1;
    const longest = tiny ? 0 : this.names || Math.max(...this.#rows.map((one) => (one.icon ? sizes.icon.small : 1.25 * textWide(one.label))));
    const { size } = this.options;
    const wanted = typeof size === "number" ? { width: size, height: size } : size;
    const side = longest ? Math.min(longest, width * 0.3) + 10 : 0;
    const group = Math.max(1, this.options.group);
    const [gap, apart, least] = [this.gap() ?? (tiny ? unit : 5), tiny ? unit : 8, tiny ? 5 * unit : 26];
    for (let line = this.#steps; ; line = Math.ceil(line / 2)) {
      const wide = (width - side - (line - 1) * gap - Math.floor((line - 1) / group) * apart) / line;
      if (wide >= least || line <= Math.max(4, group)) {
        return { side, line, wide: clamp(2, wide, wanted.width > 0 ? wanted.width / scale : sizes.parts.cell.in_a_grid), high: wanted.height > 0 ? wanted.height / scale : null };
      }
    }
  }
}

function StepSequencerView({ model }: ViewProps<StepSequencerModel>): ReactNode {
  const { tone, amounts, playhead, onLength, label } = model.options;
  const { onStage: stage } = model;
  const { side, line, wide, high } = model.shape(useUnits(model));
  // Fonts differ, so what was reckoned is only for as long as nobody can measure
  const names = useRef<HTMLDivElement>(null);
  const measure = () => {
    const all = [...(names.current?.querySelectorAll<HTMLElement>(".arx-steps-name") ?? [])].map((one) => one.getBoundingClientRect().width);
    const widest = Math.ceil((10 * Math.max(0, ...all)) / stage.metrics.scale) / 10;
    if (widest > 0 && Math.abs(widest - model.names) > 0.2) {
      model.names = widest;
      model.notify();
    }
  };
  useLayoutEffect(measure);
  useSizes(measure, () => [model.element]);
  const [steps, rows, length] = [model.steps(), model.rows(), model.length()];
  const group = Math.max(1, model.options.group);
  const at = model.inView();
  const there = at >= 0 && at < model.cellCount();
  const state = model.state(at);
  const says = there ? (amounts ? stage.word("label_and_value", { label: model.nameOf(at), value: state.on || state.amount !== 0 ? model.percent(at) : stage.word("cell_off") }) : model.nameOf(at)) : model.labelShown();
  const last = model.cellCount();
  const written = stage.word("digits_of", { n: length, all: steps });
  return (
    <div {...rootProps(model)} className="arx-steps-of" role="group" aria-label={model.label() || stage.word("steps")}>
      {side > 0 && (
        <div className="arx-steps-names" ref={names} aria-hidden="true">
          {rows.map((row) => (
            <span key={row.id} className="arx-steps-name">
              {row.icon ? <Icon icon={row.icon} size={sizes.icon.small} /> : row.label}
            </span>
          ))}
        </div>
      )}
      {(label || onLength) && (
        <span className="arx-head">
          <span className="arx-line" aria-hidden="true">
            {says}
          </span>
          {onLength && (
            <span className="arx-head-hold" data-arx-mark={model.dialMark(last)} data-arx-own="" onClick={(event) => event.target === event.currentTarget && model.tapped(last)}>
              {written}
              <NativeRange model={model} stop={last} label={model.lengthName()} value={length} min={1} max={steps} step={1} text={written} onSet={(value) => model.putLength(value)} />
            </span>
          )}
        </span>
      )}
      {Array.from({ length: Math.ceil(steps / line) }, (_, block) => (
        <span key={block} className="arx-steps-block" style={vars({ "--wide": `calc(${wide} * var(--arx-u))`, "--step-high": high === null ? undefined : `calc(${high} * var(--arx-u))`, "--apart": model.options.gap >= 0 ? `${model.options.gap}px` : undefined, "--rows-apart": model.options.rowGap >= 0 ? `${model.options.rowGap}px` : undefined })}>
          {rows.map((row, y) => (
            <span key={row.id} className="arx-steps-row">
              {side > 0 && (
                <span className="arx-cells-beside" aria-hidden="true" style={{ width: `calc(${side - 10} * var(--arx-u))` }}>
                  <Named one={row} here={there && Math.floor(at / steps) === y} />
                </span>
              )}
              {Array.from({ length: Math.min(line, steps - block * line) }, (_, x) => {
                const step = block * line + x;
                const plays = playhead === step + 1;
                return (
                  <span
                    key={step}
                    className="arx-step-place"
                    data-arx-apart={(x > 0 && x % group === 0) || undefined}
                    data-arx-plays-above={(plays && y === 0) || undefined}
                    data-arx-plays-below={(plays && y === rows.length - 1) || undefined}
                  >
                    <LitPad model={model} index={y * steps + step} tone={tone} amounts={amounts} pale={step >= length} />
                  </span>
                );
              })}
            </span>
          ))}
        </span>
      ))}
      <Changed model={model} />
    </div>
  );
}
export const StepSequencer = /* @__PURE__ */ define<StepSequencerOptions, StepSequencerHandle, StepSequencerModel, StepSize>("step_sequencer", StepSequencerModel, StepSequencerView, { ...defaults.step_sequencer, size: 0 }, begins.step_sequencer);
