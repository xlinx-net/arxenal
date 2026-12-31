// What a person moves: a point on a square, items in an order, pages, and the places of an app at the bottom or from the side.
import type { MouseEvent, ReactNode } from "react";
import { type Arrow, Control, idOr, type Said, type Touch } from "../core/control.ts";
import { Way as Travel } from "../core/ranges.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import { Paired } from "../core/paired.ts";
import { choicesOf, Listed, movedTo } from "../core/shared.ts";
import type { By, StageCore } from "../core/stage.ts";
import { clamp, numberText, tidy } from "../core/text.ts";
import type { CommonProps, Complete, Width } from "../core/types.ts";
import {
  type BottomBarHandle,
  type BottomBarOptions,
  type Choice,
  type DrawerHandle,
  type DrawerOptions,
  type Handle,
  type PadHandle,
  type PadOptions,
  type PagerHandle,
  type PagerOptions,
  type ReorderListHandle,
  type ReorderListOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { besideWords } from "../react/fits.ts";
import { Icon } from "../react/Icon.tsx";
import { type ClosedProps, Cover, OverlayModel } from "../react/Overlay.tsx";
import { NativeRange, PartMark, useDrag, vars } from "../react/parts.tsx";
import { shareOf } from "../series.ts";
import { Head } from "./values.tsx";

// --- Pad ---------------------------------------------------------------------------------------------------------------------------

type Way = "x" | "y";

/** Two ranges that are one value. One dial sets x and then y, and a finger both at once. */
class PadModel extends Paired<PadOptions> implements PadHandle {
  still = false;
  /** What a finger goes on. */
  surface: HTMLElement | null = null;

  constructor(stage: StageCore, options: Complete<PadOptions>, common: CommonProps) {
    super(stage, options, common);
    Object.assign(this.options, { x: this.#wayOf("x").kept(options.x), y: this.#wayOf("y").kept(options.y) });
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "pad");
  }
  override suffixes(): readonly string[] {
    return ["-x", "-y"];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  protected override halves() {
    return ["x", "y"] as const;
  }
  ends(way: Way): readonly [number, number] {
    const { minX, maxX, minY, maxY } = this.options;
    return way === "x" ? [minX, Math.max(minX, maxX)] : [minY, Math.max(minY, maxY)];
  }
  #wayOf(way: Way): Travel {
    const [min, max] = this.ends(way);
    return new Travel({ min, max, step: this.options.step });
  }
  step(): number {
    return this.#wayOf("x").step;
  }
  x(): number {
    return this.options.x;
  }
  y(): number {
    return this.options.y;
  }
  share(way: Way): number {
    return shareOf(this.options[way], ...this.ends(way));
  }
  text(way: Way): string {
    return numberText(this.options[way], this.step(), this.options.unit);
  }
  set(x: number, y: number): void {
    this.#be(x, y);
  }
  /** What the app says of them, or null of one that it says nothing of. What a finger has goes by the finger. */
  #be(x: number | null, y: number | null): void {
    const [now, stays] = [this.options, (way: Way, to: number | null) => to === null || this.waitsFor(way, () => this.#be(way === "x" ? to : null, way === "y" ? to : null))];
    // What isn't a number changes nothing
    const next = { x: this.#wayOf("x").kept(stays("x", x) ? now.x : (x ?? now.x), now.x), y: this.#wayOf("y").kept(stays("y", y) ? now.y : (y ?? now.y), now.y) };
    if (next.x !== this.options.x || next.y !== this.options.y) {
      Object.assign(this.options, next);
      this.still = false;
      this.changed();
    }
  }
  /** One of them goes to a step. The one that nobody touched stays as the app gave it. */
  putOne(way: Way, value: number): boolean {
    const to = value === tidy(this.options[way]) ? this.options[way] : this.#wayOf(way).fit(value);
    return way === "x" ? this.put(to, this.options.y) : this.put(this.options.x, to);
  }
  /** As a person does. False if it is there already. */
  put(x: number, y: number, glide = true): boolean {
    const next = { x: this.#wayOf("x").kept(x, this.options.x), y: this.#wayOf("y").kept(y, this.options.y) };
    if (next.x === this.options.x && next.y === this.options.y) {
      return false;
    }
    for (const way of (["x", "y"] as const).filter((one) => next[one] !== this.options[one])) {
      this.outdated(way);
    }
    Object.assign(this.options, next);
    this.still = !glide;
    this.changed();
    this.tell(this.options.onChange, next.x, next.y);
    return true;
  }
  /** From between two steps the first one goes to the nearest on that side, as everywhere. */
  #nudged(way: Way, steps: number): number {
    const [now, on] = [this.options[way], this.#wayOf(way)];
    const near = on.fit(now);
    const first = Math.sign(near - now) === Math.sign(steps) && near !== now ? Math.sign(steps) : 0;
    return steps ? on.moved(near, steps - first) : now;
  }
  #step(x: number, y: number): boolean {
    return this.put(this.#nudged("x", this.can(false) ? x : 0), this.#nudged("y", this.can(true) ? y : 0));
  }
  nudge(x: number, y: number): void {
    this.#step(x, y);
  }
  override turned(steps: number): void {
    this.nudge(this.second() ? 0 : steps, this.second() ? steps : 0);
  }
  /** The arrows of a keyboard go where they point, so they say themselves which of the two is meant. */
  override arrow(arrow: Arrow): number {
    const part = arrow === "up" || arrow === "down" ? 1 : 0;
    if (!this.can(part === 1)) {
      return 0; // And it never moves the other one
    }
    if (part !== this.part()) {
      this.setPart(part);
      this.onStage.goOn(this, 0);
    }
    return arrow === "right" || arrow === "up" ? 1 : -1;
  }
  protected override takes(key: keyof PadOptions, value: Complete<PadOptions>[keyof PadOptions]): boolean {
    if (key === "minX" || key === "maxX" || key === "minY" || key === "maxY") {
      this.options[key] = value as number;
      return true;
    }
    return key === "x" || key === "y"; // Both together, once their ends are known
  }
  protected override tookOver(next: Complete<PadOptions>, said: Said): void {
    this.#be(said.x ? next.x : null, said.y ? next.y : null);
  }
  /** `drags`: a finger goes on with it, and otherwise it was a tap. */
  #goTo(clientX: number, clientY: number, drags: boolean): void {
    const box = this.surface?.getBoundingClientRect();
    if (!box) {
      return;
    }
    const inset = this.onStage.metrics.tiny ? 5 : this.onStage.px(20);
    const along = (at: number, from: number, room: number) => clamp(0, (at - from - inset) / Math.max(1, room - 2 * inset), 1);
    const [goesX, goesY] = [this.can(false), this.can(true)];
    for (const way of [...(goesX && drags ? ["x"] : []), ...(goesY && drags ? ["y"] : [])]) {
      this.fingerHas(way);
    }
    this.put(goesX ? this.#wayOf("x").under(along(clientX, box.left, box.width)) : this.options.x, goesY ? this.#wayOf("y").under(1 - along(clientY, box.top, box.height)) : this.options.y, !drags);
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag" || !this.canUse()) {
      return false;
    }
    if (this.held() || this.takeDial(0, true)) {
      this.#goTo(touch.x, touch.y, true);
    }
    return true;
  }
  pressed(event: MouseEvent): void {
    this.tapped(0);
    if (event.detail > 0 && this.hasDial()) {
      this.#goTo(event.clientX, event.clientY, false);
    }
  }
  named(way: Way): string {
    const { onStage: stage } = this;
    const [label, part] = [this.label(), this.heardPart(way, stage.word(way === "x" ? "part_x" : "part_y"))];
    return label ? stage.word("label_and_part", { label, part }) : part;
  }
  override describe(): Affordance[] {
    return (["x", "y"] as const).map((way) => this.range(this.options[way], ...this.ends(way), this.step(), { id: `${this.id()}-${way}`, label: this.named(way), unit: this.options.unit, ...this.sayOff(way) }));
  }
  override perform(which: string, operation: Operation): Result {
    const second = which === `${this.id()}-y`;
    if (operation.op === "nudge") {
      return this.#step(second ? 0 : operation.delta, second ? operation.delta : 0) ? "done" : "no_effect";
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    if (operation.option || typeof operation.value !== "number" || !Number.isFinite(operation.value)) {
      return "bad_arguments";
    }
    this.putOne(second ? "y" : "x", operation.value);
    return "done";
  }
}

function PadView({ model }: ViewProps<PadModel>): ReactNode {
  const stage = model.onStage;
  const { size } = model.options;
  const held = model.showsHeld();
  const across = size > 0 ? `${size}px` : undefined;
  return (
    <div {...rootProps(model)} className="arx-pad" role="group" aria-label={model.label() || undefined} style={{ ...rootProps(model).style, ...(across ? vars({ "--side": across }) : {}) }}>
      <Head label={model.labelShown()} value={stage.joined(model.text("x"), model.text("y"))} strong={model.looksHeld()} />
      <div
        className="arx-pad-surface arx-look"
        data-arx-flat=""
        data-arx-variant={stage.skin.one_bit ? "outline" : "soft"}
        data-arx-tone="neutral"
        data-arx-mark={model.dialMark(0)}
        ref={(element) => {
          model.surface = element;
          return () => {
            model.surface = null;
          };
        }}
        {...pressProps(model, (event) => model.pressed(event))}
        {...useDrag(model)}
      >
        <span className="arx-pad-in" data-arx-gliding={model.still ? undefined : ""} style={vars({ "--x": model.share("x"), "--y": model.share("y") })}>
          <span className="arx-pad-middle" />
          {/* A line through the point along what the dial moves: across for x, upright for y */}
          {(!held || model.part() === 0) && <span className="arx-pad-across" data-arx-held={held || undefined} data-arx-off={!model.can(false) || undefined} />}
          {(!held || model.part() === 1) && <span className="arx-pad-upright" data-arx-held={held || undefined} data-arx-off={!model.can(true) || undefined} />}
          <span className="arx-pad-point" data-arx-tone="primary" data-arx-off={!model.canUse() || undefined} />
          <PartMark model={model} part="x" around="across" />
          <PartMark model={model} part="y" around="upright" />
        </span>
        {(["x", "y"] as const).map((way, part) => {
          const [min, max] = model.ends(way);
          return (
            <NativeRange
              key={way}
              model={model}
              part={part}
              label={model.named(way)}
              value={model.options[way]}
              min={min}
              max={max}
              step={model.step()}
              text={model.text(way)}
              off={model.off(way)}
              onSet={(value) => model.putOne(part ? "y" : "x", value)}
            />
          );
        })}
      </div>
      <Changed model={model} />
    </div>
  );
}
export const Pad = /* @__PURE__ */ define<PadOptions, PadHandle, PadModel>("pad", PadModel, PadView, defaults.pad, begins.pad);

// --- ReorderList -------------------------------------------------------------------------------------------------------------------------

/** A press takes an item, turning moves it, and the next press leaves it there. The dial goes with it. */
class ReorderListModel extends Control<ReorderListOptions> implements ReorderListHandle {
  /** With the ids that were made, which stay with them wherever they go. */
  #items: Required<Choice>[];
  /** The one that a finger has. */
  #dragged = "";

  constructor(stage: StageCore, options: Complete<ReorderListOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#items = choicesOf(options.items);
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "order");
  }
  override suffixes(): readonly string[] {
    return ["-up", "-down"];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  items(): readonly Required<Choice>[] {
    return this.#items;
  }
  order(): string[] {
    return this.#items.map((one) => one.id);
  }
  override stops(): number {
    return this.#items.length;
  }
  override stopName(stop: number): string {
    return this.#items[stop]?.id ?? "";
  }
  override holds(): boolean {
    return true;
  }
  /** The arrows go from item to item first. Only what somebody took moves. */
  override heldByTab(): boolean {
    return false;
  }
  setItems(items: Choice[]): void {
    if (this.waitsFor("", () => this.setItems(items))) {
      return; // The order is one thing, and a finger is changing it
    }
    this.rearranged(() => {
      this.#items = choicesOf(items);
    });
    this.changed();
  }
  protected override takes(key: keyof ReorderListOptions, value: Complete<ReorderListOptions>[keyof ReorderListOptions]): boolean {
    if (key !== "items") {
      return false;
    }
    if (this.waitsFor("", () => this.setItems(value as Choice[]))) {
      return true;
    }
    const next = choicesOf(value as Choice[]);
    if (next.length !== this.#items.length || next.some(({ id, label, icon }, i) => id !== this.#items[i]?.id || label !== this.#items[i]?.label || icon !== this.#items[i]?.icon)) {
      this.#items = next; // Whoever calls this looks where the dial is then
      this.changed();
    }
    return true;
  }
  #move(from: number, to: number): boolean {
    const there = clamp(0, to, this.stops() - 1);
    const one = this.#items[from];
    if (!one || there === from) {
      return false;
    }
    this.rearranged(() => {
      this.#items = this.#items.toSpliced(from, 1).toSpliced(there, 0, one);
    });
    this.outdated();
    this.changed();
    this.tell(this.options.onChange, this.order());
    return true;
  }
  override turned(steps: number): void {
    const at = this.onStage.stopOf(this);
    this.#move(at, at + steps);
  }
  /** Which one somebody has now, by the dial or a finger. */
  inHand(): string {
    return this.#dragged || (this.looksHeld() ? this.stopName(this.onStage.focusedStop()) : "");
  }
  /** Another tap on what was taken leaves it there. */
  override tapped(stop: number): void {
    if (this.usable() && this.held() && this.onStage.focusedStop() === stop) {
      this.onStage.letGo();
    } else {
      super.tapped(stop);
    }
  }
  #rowAt(y: number): number {
    return Array.from({ length: this.stops() }, (_, i) => this.stopElement(i)?.getBoundingClientRect()).findIndex((box) => box !== undefined && y < box.bottom);
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag") {
      this.interrupted();
      return false;
    }
    if (!this.#dragged) {
      const from = this.#rowAt(touch.y - touch.dy);
      const box = this.stopElement(from)?.getBoundingClientRect();
      // Only by its handle, as a drag elsewhere is for the page
      if (!box || touch.x - touch.dx < box.right - (this.onStage.metrics.tiny ? 20 : this.onStage.px(70))) {
        return false;
      }
      const name = this.stopName(from);
      if (!this.takeDial(from)) {
        return true;
      }
      this.#dragged = name;
      this.notify();
    }
    this.fingerHas();
    const to = this.#rowAt(touch.y);
    this.#move(this.order().indexOf(this.#dragged), to < 0 ? this.stops() - 1 : to);
    return true;
  }
  override interrupted(): void {
    if (this.#dragged) {
      this.#dragged = "";
      this.notify();
    }
  }
  #named(part: "part_up" | "part_down"): string {
    const { onStage: stage } = this;
    const label = this.label();
    return label ? stage.word("label_and_part", { label, part: stage.word(part) }) : stage.word(part);
  }
  override describe(): Affordance[] {
    const id = this.id();
    const items = this.#items.map((one) => ({ id: one.id, label: one.label }));
    return [
      this.list({ items, itemsStart: 0, total: items.length, focused: this.focusedStop() }),
      ...(items.length > 1 ? (["up", "down"] as const).map((way) => this.quiet(this.action({ id: `${id}-${way}`, label: this.#named(`part_${way}`), chooseFrom: id }))) : []),
    ];
  }
  /** By the id of the one that was meant, wherever it is by now. */
  override perform(which: string, operation: Operation): Result {
    if (which === this.id()) {
      if (operation.op !== "move" && operation.op !== "focus") {
        return "unsupported"; // Selecting one does nothing here: nobody could say what it should do
      }
      const to = movedTo(operation, this.focusedStop(), this.stops());
      return typeof to === "number" ? this.lead(to) : to;
    }
    if (operation.op !== "invoke") {
      return "unsupported";
    }
    if (!operation.option) {
      return "bad_arguments";
    }
    const at = this.order().indexOf(operation.option);
    if (at < 0) {
      return "unknown_option";
    }
    return this.#move(at, at + (which === `${this.id()}-down` ? 1 : -1)) ? "done" : "no_effect";
  }
}

function ReorderListView({ model }: ViewProps<ReorderListModel>): ReactNode {
  const stage = model.onStage;
  const items = model.items();
  const taken = model.inHand();
  const at = items.findIndex((one) => one.id === taken);
  return (
    <div {...rootProps(model)} className="arx-picking arx-order" role="group" aria-label={model.label() || undefined} {...useDrag(model)}>
      {model.labelShown() && (
        <span className="arx-block-head arx-line" aria-hidden="true">
          {model.labelShown()}
        </span>
      )}
      {items.length === 0 && <span className="arx-picking-row arx-picking-none">{stage.word("none")}</span>}
      {items.map(({ id, label, icon }, i) => (
        <button
          key={id}
          type="button"
          className="arx-picking-row arx-order-row"
          ref={model.stopRef(i)}
          aria-pressed={id === taken}
          disabled={!model.enabled()}
          tabIndex={0} // Each is a place of its own, and Tab takes none of them
          data-arx-mark={model.dialMark(i)}
          data-arx-taken={id === taken || undefined}
          {...pressProps(model, () => model.tapped(i))}
        >
          {icon && <Icon icon={icon} size={sizes.icon.small} />}
          <span className="arx-line arx-picking-label">{label}</span>
          <span className="arx-order-grip" aria-hidden="true" />
        </button>
      ))}
      {/* Where it is by now, for who doesn't see it */}
      <span className="arx-heard" role="status">
        {at >= 0 && stage.joined(items[at]?.label ?? "", stage.word("digits_of", { n: at + 1, all: items.length }))}
      </span>
      <Changed model={model} />
    </div>
  );
}
export const ReorderList = /* @__PURE__ */ define<ReorderListOptions, ReorderListHandle, ReorderListModel>("reorder_list", ReorderListModel, ReorderListView, defaults.reorder_list, begins.reorder_list);

// --- Pager -----------------------------------------------------------------------------------------------------------------------------------

class PagerModel extends Control<PagerOptions> implements PagerHandle {
  constructor(stage: StageCore, options: Complete<PagerOptions>, common: CommonProps) {
    super(stage, options, common);
    this.options.page = this.#kept(options.page);
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "pager");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  count(): number {
    return Math.max(0, Math.trunc(this.options.count) || 0);
  }
  #kept(page: number): number {
    return clamp(0, Math.trunc(page) || 0, Math.max(0, this.count() - 1));
  }
  page(): number {
    return this.#kept(this.options.page);
  }
  override stops(): number {
    return this.count() > 1 ? 1 : 0;
  }
  override holds(): boolean {
    return true;
  }
  set(page: number, count: number): void {
    this.options.count = count;
    this.options.page = this.#kept(page);
    this.changed();
  }
  protected override takes(key: keyof PagerOptions, value: Complete<PagerOptions>[keyof PagerOptions]): boolean {
    if (key !== "page") {
      return false;
    }
    if (value !== this.options.page) {
      this.options.page = Number.isNaN(value) ? 0 : (value as number); // How many there are may come with it, or later
      this.changed();
    }
    return true;
  }
  put(page: number): boolean {
    const to = this.#kept(page);
    if (to === this.page()) {
      return false;
    }
    this.options.page = to;
    this.changed();
    this.tell(this.options.onChange, to);
    return true;
  }
  override turned(steps: number): void {
    this.put(this.page() + steps);
  }
  pressed(by: -1 | 1): void {
    this.tapped(0);
    if (this.hasDial()) {
      this.put(this.page() + by);
    }
  }
  named(): string {
    return this.label() || this.onStage.word("page");
  }
  text(): string {
    return this.count() ? this.onStage.word("digits_of", { n: this.page() + 1, all: this.count() }) : this.onStage.word("none");
  }
  /** From 1, as it is written. */
  override describe(): Affordance[] {
    return this.stops() ? [this.range(this.page() + 1, 1, this.count(), 1, { label: this.named() })] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    if (operation.op === "nudge") {
      return this.put(this.page() + operation.delta) ? "done" : "no_effect";
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    if (operation.option || typeof operation.value !== "number") {
      return "bad_arguments";
    }
    this.put(Math.round(operation.value) - 1);
    return "done";
  }
}

function PagerView({ model }: ViewProps<PagerModel>): ReactNode {
  const [page, count] = [model.page(), model.count()];
  const side = (by: -1 | 1) => (
    <button
      type="button"
      tabIndex={-1}
      className="arx-pager-side"
      aria-hidden="true"
      disabled={!model.enabled() || (by > 0 ? page + 1 >= count : page <= 0)}
      {...pressProps(model, () => model.pressed(by))}
    >
      <Icon icon={by > 0 ? "chevron_right" : "chevron_left"} weight={1.2} />
    </button>
  );
  return (
    <div {...rootProps(model, 0)} className="arx-pager" role="group" aria-label={model.named()} {...pressProps(model, () => model.tapped(0))}>
      {side(-1)}
      <span className="arx-pager-text" data-arx-held={model.looksHeld() || undefined}>
        {model.text()}
      </span>
      {side(1)}
      {count > 1 && <NativeRange model={model} label={model.named()} value={page + 1} min={1} max={count} step={1} text={model.text()} onSet={(to) => model.put(to - 1)} />}
    </div>
  );
}
export const Pager = /* @__PURE__ */ define<PagerOptions, PagerHandle, PagerModel>("pager", PagerModel, PagerView, defaults.pager, begins.pager);

// --- BottomBar ---------------------------------------------------------------------------------------------------------------------------------

class BottomBarModel extends Listed<BottomBarOptions> implements BottomBarHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.label, "bottom-bar");
  }
}

function BottomBarView({ model }: ViewProps<BottomBarModel>): ReactNode {
  const root = rootProps(model);
  const chosen = model.chosen();
  return (
    <div role="navigation" {...root} className="arx-bottom-bar" aria-label={model.label() || undefined} style={{ ...root.style, ...besideWords(model.onStage, "bottom_bar") }}>
      {model.choices().map(({ id, label, icon }, i) => (
        <button
          key={id}
          type="button"
          className="arx-bottom-one"
          aria-current={i === chosen ? "page" : undefined}
          aria-label={label || id}
          ref={model.stopRef(i)}
          disabled={!model.enabled()}
          tabIndex={model.tabIndex(i, chosen)}
          data-arx-mark={model.dialMark(i)}
          data-arx-icon={icon ? "" : undefined}
          {...pressProps(model, () => model.tapped(i))}
        >
          {icon && <Icon icon={icon} weight={i === chosen ? 1.4 : 1} />}
          {label && <span className="arx-line">{label}</span>}
        </button>
      ))}
    </div>
  );
}
export const BottomBar = /* @__PURE__ */ define<BottomBarOptions, BottomBarHandle, BottomBarModel>("bottom_bar", BottomBarModel, BottomBarView, defaults.bottom_bar, begins.bottom_bar);

// --- Drawer ---------------------------------------------------------------------------------------------------------------------------------------

interface PlacesOptions {
  label?: string;
  id?: string;
  choices?: Choice[];
  chosen?: number;
  width?: Width;
  onChange?: ((index: number, by: By) => void) | null;
}
/** What is in a drawer, below each other. */
class PlacesModel extends Listed<PlacesOptions> {
  /** What scrolls is around it, and not a page. */
  override stopReached(stop: number): void {
    this.stopElement(stop)?.scrollIntoView?.({ block: "nearest" });
  }
}
function PlacesView({ model }: ViewProps<PlacesModel>): ReactNode {
  const chosen = model.chosen();
  const bit = model.onStage.skin.one_bit;
  return (
    <div role="navigation" {...rootProps(model)} className="arx-places" aria-label={model.label() || undefined}>
      {model.labelShown() && (
        <span className="arx-places-title arx-line" aria-hidden="true">
          {model.labelShown()}
        </span>
      )}
      {model.choices().map(({ id, label, icon }, i) => (
        <button
          key={id}
          type="button"
          className="arx-place arx-look"
          data-arx-flat=""
          data-arx-variant={i === chosen ? (bit ? "outline" : "soft") : "ghost"}
          data-arx-tone={i === chosen ? "primary" : "neutral"}
          aria-current={i === chosen ? "page" : undefined}
          ref={model.stopRef(i)}
          disabled={!model.enabled()}
          tabIndex={model.tabIndex(i, chosen)}
          data-arx-mark={model.dialMark(i)}
          {...pressProps(model, () => model.tapped(i))}
        >
          {icon && <Icon icon={icon} size={sizes.icon.small} />}
          <span className="arx-line">{label || id}</span>
        </button>
      ))}
    </div>
  );
}
const Places = /* @__PURE__ */ define<PlacesOptions, Handle, PlacesModel>("places", PlacesModel, PlacesView, { label: "", id: "", choices: [], chosen: -1, width: "fill", onChange: null });

class DrawerModel extends OverlayModel<DrawerOptions & ClosedProps> implements DrawerHandle {
  places: Handle | null = null;

  constructor(stage: StageCore, options: Complete<DrawerOptions & ClosedProps>, common: CommonProps) {
    super(stage, options, common, options.id || "drawer");
  }
  protected override ownName(): string {
    return this.options.title;
  }
  /** On the place where somebody is. */
  override opened(): void {
    if (this.places instanceof PlacesModel && this.places.stops() > 0) {
      this.onStage.focus(this.places, Math.max(0, this.places.chosen()));
    }
  }
  /** It closes first, so that what is told can open something else. */
  goTo = (index: number, by: By): void => {
    if (!this.removed) {
      const told = this.options.onChange;
      this.close();
      told?.(index, by);
    }
  };
}

function DrawerView({ model }: ViewProps<DrawerModel>): ReactNode {
  const { title, choices, chosen, side } = model.options;
  const { round, tiny } = model.onStage.metrics;
  return (
    <Cover model={model} kind="drawer" label={title} opaque={round || tiny}>
      <div className="arx-drawer-panel" tabIndex={-1} data-arx-side={side}>
        <Places
          label={title}
          id={`${model.scope.id}-list`}
          choices={choices}
          chosen={chosen}
          onChange={model.goTo}
          ref={(handle) => {
            model.places = handle;
          }}
        />
      </div>
      {/* On the web there may be neither a dial nor Escape, and on a round screen nothing is beside it */}
      <button type="button" className="arx-chooser-leave" aria-label={model.onStage.word("back")} tabIndex={model.onStage.keys ? -1 : 0} data-arx-own="" onClick={() => model.close()}>
        <Icon icon="cross" size={sizes.icon.small} />
      </button>
    </Cover>
  );
}
export const Drawer = /* @__PURE__ */ define<DrawerOptions, DrawerHandle, DrawerModel>("drawer", DrawerModel, DrawerView, defaults.drawer);
