import { createContext, type KeyboardEvent, type MouseEvent, type ReactNode, useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { isElement } from "../core/dom.ts";
import { Control, idOr, itemOf, type Said, Shown, type Touch } from "../core/control.ts";
import { Rows } from "../core/rows.ts";
import { type Affordance, idsOf, makeId, type Operation, type Result, windowOf } from "../core/semantics.ts";
import { chosenNow, Listed, movedTo, oneOf, Toggling } from "../core/shared.ts";
import type { By, StageCore } from "../core/stage.ts";
import { around, clamp, initials, UNKNOWN } from "../core/text.ts";
import type { Has } from "../core/there.ts";
import { columnOf, freeWidth, tinyRow } from "../core/theme.ts";
import type { CommonProps, Complete, IconName } from "../core/types.ts";
import {
  type AccordionHandle,
  type AccordionOptions,
  type CarouselHandle,
  type CarouselOptions,
  type Choice,
  type ChooserHandle,
  type ChooserOptions,
  type DotsHandle,
  type DotsOptions,
  type ListHandle,
  type ListItem,
  type ListOptions,
  type MenuHandle,
  type MenuItem,
  type MenuOptions,
  type RadialHandle,
  type RadialOptions,
  type SelectHandle,
  type SelectOptions,
  type TabsHandle,
  type TabsOptions,
  type WheelHandle,
  type WheelOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { mostItems } from "../generated/version.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { besideWords } from "../react/fits.ts";
import { Icon } from "../react/Icon.tsx";
import { Cover, OpenerContext, OverlayModel } from "../react/Overlay.tsx";
import { NativeRange, useDrag, useScrollWheel, useSizes, vars } from "../react/parts.tsx";

// --- Tabs -------------------------------------------------------------------------------------------------------------------

class TabsModel extends Listed<TabsOptions> implements TabsHandle {
  /** The one that has the focus is in the middle, as far as that goes. */
  aim(stop: number): void {
    const [list, one] = [this.element, this.stopElement(stop)];
    if (list && one && list.scrollWidth > list.clientWidth) {
      const left = one.offsetLeft + one.offsetWidth / 2 - list.clientWidth / 2;
      if (list.scrollTo && this.onStage.metrics.animate) {
        list.scrollTo({ left, behavior: "smooth" });
      } else {
        list.scrollLeft = left;
      }
    }
  }
  override stopReached(stop: number): void {
    this.aim(stop);
  }
}

function TabsView({ model }: ViewProps<TabsModel>): ReactNode {
  const root = rootProps(model);
  const chosen = model.chosen();
  const [more, setMore] = useState({ before: false, after: false });
  const look = () => {
    const { element } = model;
    if (element) {
      const before = element.scrollLeft > 0;
      const after = element.scrollWidth - element.clientWidth - element.scrollLeft > 1;
      setMore((now) => (now.before === before && now.after === after ? now : { before, after }));
    }
  };
  const settle = () => {
    // The line goes from one tab to the next, as wide as the words over it
    const one = model.stopElement(chosen);
    model.element?.style.setProperty("--left", `${one?.offsetLeft ?? 0}px`);
    model.element?.style.setProperty("--wide", `${one?.offsetWidth ?? 0}px`);
    look();
  };
  useLayoutEffect(settle);
  useSizes(settle, () => [model.element, ...(model.element?.children ?? [])], model.choices());
  useLayoutEffect(() => model.aim(chosen), [model, chosen]);
  return (
    <div
      {...root}
      className="arx-tabs"
      style={{ ...root.style, ...besideWords(model.onStage, "tabs") }}
      role="tablist"
      tabIndex={-1} // As it scrolls. The tabs are the stops
      aria-label={model.label() || model.nameless("list")}
      data-arx-before={more.before || undefined}
      data-arx-after={more.after || undefined}
      onScroll={look}
    >
      {model.choices().map((choice, i) => (
        <button
          key={choice.id}
          type="button"
          role="tab"
          className="arx-tab"
          aria-selected={i === chosen}
          aria-label={choice.label ? undefined : choice.id}
          ref={model.stopRef(i)}
          disabled={!model.enabled()}
          tabIndex={model.tabIndex(i, chosen)}
          data-arx-mark={model.dialMark(i)}
          {...pressProps(model, () => model.tapped(i))}
        >
          {choice.icon && <Icon icon={choice.icon} size={sizes.icon.small} />}
          {choice.label && <span>{choice.label}</span>}
        </button>
      ))}
      {chosen >= 0 && <span className="arx-tab-line" />}
    </div>
  );
}
export const Tabs = /* @__PURE__ */ define<TabsOptions, TabsHandle, TabsModel>("tabs", TabsModel, TabsView, defaults.tabs, begins.tabs);

// --- Dots ---------------------------------------------------------------------------------------------------------------------

class DotsModel extends Shown<DotsOptions> implements DotsHandle {
  override wants(): string {
    return "dots";
  }
  count(): number {
    return Number.isFinite(this.options.count) ? Math.max(0, Math.trunc(this.options.count)) : 0;
  }
  set(now: number): void {
    this.options.now = now;
    this.notify();
  }
  setCount(count: number): void {
    this.options.count = count;
    this.notify();
  }
  now(): number {
    return clamp(0, this.options.now || 0, Math.max(0, this.count() - 1));
  }
}

/** At most nine, around the one that is on. */
function DotsDrawing({ count, now, onPick }: { count: number; now: number; onPick?: (page: number) => void }): ReactNode {
  const shown = Math.min(count, 9);
  const first = Math.trunc(clamp(0, now - Math.trunc((shown - 1) / 2), count - shown));
  return Array.from({ length: shown }, (_, i) => {
    const page = first + i;
    return <span key={page} className="arx-dot" data-arx-on={page === now || undefined} data-arx-own={onPick && ""} onClick={onPick && (() => onPick(page))} />;
  });
}
const DotsView = ({ model }: ViewProps<DotsModel>): ReactNode => (
  <div {...rootProps(model)} className="arx-dots" role="img" aria-label={`${model.label()} ${model.now() + 1} / ${model.count()}`.trim()}>
    <DotsDrawing count={model.count()} now={model.now()} />
  </div>
);
export const Dots = /* @__PURE__ */ define<DotsOptions, DotsHandle, DotsModel>("dots", DotsModel, DotsView, defaults.dots);

// --- Carousel -------------------------------------------------------------------------------------------------------------------

interface Leaf {
  label: string;
  element: HTMLElement | null;
  /** Made by add_page(), for an app that puts something in it itself. */
  box?: HTMLElement;
}

/** What a page is, however often it is drawn and whatever it is called. */
const selfOf = (leaf: Leaf | undefined): HTMLElement | null => leaf?.box ?? leaf?.element ?? null;

class CarouselModel extends Control<CarouselOptions> implements CarouselHandle {
  #now = 0;
  /** The page that it is on, wherever that is among the others. */
  #here: HTMLElement | null = null;
  /** For pages without a label: which one it was, in the order they came. */
  readonly #numbers = new WeakMap<HTMLElement, number>();
  #count = 0;
  /** Where it was sent, until it is there: the pages that it passes on its way aren't chosen. */
  #sent: number | null = null;
  readonly #declared = new Set<Leaf>();
  readonly #added: Leaf[] = [];
  track: HTMLElement | null = null;

  constructor(stage: StageCore, options: Complete<CarouselOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#now = Math.max(0, oneOf(options.chosen, Number.POSITIVE_INFINITY)); // Its pages come later
  }
  protected override takes(key: keyof CarouselOptions, value: Complete<CarouselOptions>[keyof CarouselOptions]): boolean {
    if (key !== "chosen") {
      return false;
    }
    this.show(Math.max(0, oneOf(value as number, Number.POSITIVE_INFINITY)));
    return true;
  }

  override wants(): string {
    return idOr(this.options.id, this.options.label);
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
  #number(leaf: Leaf): number {
    const self = selfOf(leaf);
    const known = self && this.#numbers.get(self);
    if (known || !self) {
      return known ?? 0;
    }
    this.#numbers.set(self, ++this.#count);
    return this.#count;
  }
  declare(leaf: Leaf): () => void {
    this.#declared.add(leaf);
    this.#number(leaf);
    this.changed();
    return () => {
      this.#declared.delete(leaf);
      this.changed();
    };
  }
  added(): readonly Leaf[] {
    return this.#added;
  }
  addPage(label: string): HTMLElement | null {
    const box = document.createElement("div");
    box.className = "arx-column";
    const leaf = { label, element: null, box };
    this.#added.push(leaf);
    this.#number(leaf);
    this.changed();
    return box;
  }
  pages(): Leaf[] {
    const inOrder = [...this.#declared].sort((a, b) =>
      a.element && b.element && a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    return [...inOrder, ...this.#added];
  }
  /** By their labels, so that whoever chooses one gets that one, wherever it is by now. */
  ids(): string[] {
    const pages = this.pages();
    return idsOf(pages.length, (i) => {
      const leaf = pages[i];
      return leaf ? { id: makeId(leaf.label) || `page-${this.#number(leaf)}` } : {};
    });
  }
  now(): number {
    const pages = this.pages();
    const here = this.#here ? pages.findIndex((one) => selfOf(one) === this.#here) : -1;
    return here >= 0 ? here : clamp(0, this.#now, Math.max(0, pages.length - 1)); // It may have gone since
  }
  /** After pages came or went: it stays on the one that it was on, without passing the others. */
  settle(): void {
    const pages = this.pages();
    if (!pages.length) {
      return;
    }
    const now = this.now();
    const moved = now !== this.#now || (this.#here === null && now > 0);
    this.#now = now;
    this.#here = selfOf(pages[now]);
    const { track } = this;
    if (moved && track?.clientWidth) {
      this.#sent = null;
      const left = now * track.clientWidth;
      if (track.scrollTo) {
        track.scrollTo({ left, behavior: "instant" });
      } else {
        track.scrollLeft = left;
      }
    }
  }
  show(page: number): void {
    const pages = this.pages();
    const to = clamp(0, page, pages.length - 1);
    if (to === this.now() || !(to >= 0)) {
      return;
    }
    this.#now = to;
    this.#here = selfOf(pages[to]);
    const { track } = this;
    if (track?.clientWidth) {
      this.#sent = to;
      const animated = this.onStage.metrics.animate && track.scrollTo;
      if (animated) {
        track.scrollTo({ left: to * track.clientWidth, behavior: "smooth" });
      } else {
        track.scrollLeft = to * track.clientWidth;
      }
    }
    this.changed();
  }
  /** A finger has it, so it goes where that wants. */
  letFinger = (): void => {
    this.#sent = null;
  };
  scrolled = (): void => {
    const { track } = this;
    if (!track?.clientWidth || !this.enabled()) {
      return;
    }
    const at = track.scrollLeft / track.clientWidth;
    if (this.#sent !== null) {
      if (Math.abs(at - this.#sent) < 0.02) {
        this.#sent = null;
      }
      return;
    }
    const page = Math.round(at);
    const pages = this.pages();
    if (page !== this.now() && page >= 0 && page < pages.length) {
      this.#now = page;
      this.#here = selfOf(pages[page]);
      this.changed();
      this.tell(this.options.onChange, page);
    }
  };
  go(page: number): void {
    const before = this.now();
    this.show(page);
    if (this.now() !== before) {
      this.tell(this.options.onChange, this.now());
    }
  }
  override turned(steps: number): void {
    this.go(this.now() + steps);
  }
  override bringIntoView(element: Element): boolean {
    const page = this.pages().findIndex((one) => one.element?.contains(element));
    if (page >= 0) {
      this.go(page);
    }
    return false;
  }
  override describe(): Affordance[] {
    const pages = this.pages();
    const [ids, now] = [this.ids(), this.now()];
    const item = (i: number) => ({ id: ids[i] ?? "", label: pages[i]?.label ?? "", chosen: i === now });
    return [this.list(windowOf(pages.length, now, item))];
  }
  override perform(_id: string, operation: Operation): Result {
    const count = this.pages().length;
    switch (operation.op) {
      case "move":
      case "focus": {
        const to = movedTo(operation, this.now(), count);
        if (typeof to !== "number") {
          return to;
        }
        this.go(to);
        return "done";
      }
      case "select": {
        if (operation.option === undefined) {
          return count > 0 ? "done" : "unknown_option";
        }
        const page = this.ids().indexOf(operation.option);
        if (page < 0) {
          return "unknown_option";
        }
        this.go(page);
        return "done";
      }
      default:
        return "unsupported";
    }
  }
}

const CarouselContext = /* @__PURE__ */ createContext<CarouselModel | null>(null);

/** One page of a carousel, and what is on it. */
export function CarouselPage({ label = "", children }: { label?: string; children?: ReactNode }): ReactNode {
  const carousel = useContext(CarouselContext);
  if (!carousel) {
    throw new Error("A <CarouselPage> has to be in a <Carousel>");
  }
  const element = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => carousel.declare({ label, element: element.current }), [carousel, label]);
  return (
    <div className="arx-column arx-carousel-page" ref={element}>
      {children}
    </div>
  );
}

function CarouselView({ model, children }: ViewProps<CarouselModel>): ReactNode {
  const pages = model.pages();
  const { height } = model.options;
  const root = rootProps(model, 0);
  const now = model.now();
  useLayoutEffect(() => model.settle());
  return (
    <section
      {...root}
      className="arx-carousel"
      aria-roledescription="carousel"
      aria-label={model.label() || undefined}
      style={{ ...root.style, ...(height ? { height } : {}) }}
    >
      {/* Before its pages, as the dial comes to it before it comes to what is in them */}
      <NativeRange
        model={model}
        label={model.label()}
        value={now}
        min={0}
        max={Math.max(0, pages.length - 1)}
        step={1}
        text={pages[now]?.label || `${now + 1} / ${pages.length}`}
        onSet={(page) => model.go(page)}
      />
      <div
        className="arx-carousel-track"
        tabIndex={-1} // What scrolls is no stop of its own
        ref={(element) => {
          model.track = element;
        }}
        onScroll={model.scrolled}
        onPointerDown={model.letFinger}
        onWheel={model.letFinger}
      >
        <CarouselContext value={model}>{children}</CarouselContext>
        {model.added().map((leaf, i) => (
          <div
            key={i}
            className="arx-carousel-page"
            ref={(element) => {
              leaf.element = element;
              if (leaf.box) {
                element?.append(leaf.box);
              }
            }}
          />
        ))}
      </div>
      <div className="arx-dots" {...pressProps(model, () => model.tapped(0))}>
        <DotsDrawing count={pages.length} now={now} onPick={(page) => model.usable() && model.go(page)} />
      </div>
    </section>
  );
}
export const Carousel = /* @__PURE__ */ define<CarouselOptions, CarouselHandle, CarouselModel>("carousel", CarouselModel, CarouselView, defaults.carousel, begins.carousel);

// --- List -----------------------------------------------------------------------------------------------------------------------------

/** Beyond an end it only gives a little. */
const soft = (at: number, count: number) => (at < 0 ? at * 0.35 : at > count - 1 ? count - 1 + (at - count + 1) * 0.35 : at);

export class ListModel extends Control<ListOptions> implements ListHandle {
  /** What is in the window, also between two while a finger moves it. */
  at: number;
  still = false;
  #start = 0;
  /** Where it was when a finger came. */
  #began = 0;
  #dragging = false;
  /** The app said where to go in this drawing, so that is where it is. */
  #sent = false;
  readonly #rows = new Rows<ListItem>(
    (i) => this.#read(i),
    (one) => one,
  );
  /** Leaves out what doesn't fit, and which ones are left then. */
  #fits: ((one: ListItem) => boolean) | null = null;
  #shown: number[] | null = null;
  /** The row that it is on, among all of them, and its id once other rows came. -1 before there are any. */
  #row = -1;
  #rowId: string | null = null;

  constructor(stage: StageCore, options: Complete<ListOptions>, common: CommonProps) {
    super(stage, options, common);
    this.at = Math.max(0, Math.round(options.focused) || 0);
    if (this.total() > 0) {
      this.at = Math.min(this.at, this.total() - 1); // The rows may come later
      this.#row = this.at;
    }
  }
  override wants(): string {
    return idOr(this.options.id, this.options.title);
  }
  protected override ownName(): string {
    return this.options.title;
  }
  override stops(): number {
    return this.count() > 0 ? 1 : 0;
  }
  override holds(): boolean {
    return true;
  }
  override keepsDial(): boolean {
    return true;
  }
  #read(index: number): ListItem {
    return (this.options.items ? this.options.items[index] : this.options.item?.(index)) ?? {};
  }
  /** All that there are. */
  total(): number {
    return this.options.items ? this.options.items.length : Math.max(0, this.options.count || 0);
  }
  /** How many it shows. */
  count(): number {
    return this.#shown ? this.#shown.length : this.total();
  }
  /** Its number among all. */
  #own(index: number): number {
    return this.#shown ? (this.#shown[index] ?? -1) : index;
  }
  #ids(): string[] {
    return this.#rows.ids(this.total());
  }
  /** How it is drawn, which needs no id. */
  row(index: number): Required<ListItem> {
    return itemOf(this.#rows.at(this.#own(index)), "");
  }
  item(index: number): Required<ListItem> {
    return itemOf(this.#rows.at(this.#own(index)), this.#ids()[this.#own(index)] ?? "");
  }
  protected override followed(before: Complete<ListOptions>): void {
    this.#stay(before.item !== this.options.item || before.items !== this.options.items);
    this.#sent = false;
  }
  #sift(): void {
    const fits = this.#fits;
    this.#shown = fits && Array.from({ length: this.total() }, (_, i) => i).filter((i) => fits(this.#read(i)));
  }
  /**
   * On the row that it was on, wherever that is now. If that is gone it stays at the number, and nothing meant for it counts. If it
   * only isn't shown, it goes back to it when it is.
   */
  #stay(other: boolean, sifted = false): void {
    const before = this.#rows.follow(this.total(), other);
    if (this.#fits && (before || sifted || other)) {
      this.#sift();
    } else if (!this.#fits) {
      this.#shown = null;
    }
    const count = this.count();
    if ((before || sifted) && !this.#sent) {
      const was = this.now();
      const ids = this.#ids();
      const wanted = this.#rowId ?? (before?.length ? before : ids)[this.#row] ?? "";
      const own = wanted ? ids.indexOf(wanted) : -1;
      const to = own < 0 ? -1 : this.#shown ? this.#shown.indexOf(own) : own;
      const gone = to < 0 && this.#row >= 0;
      if (to >= 0 && to !== Math.round(this.at)) {
        const by = to - Math.round(this.at);
        this.at += by;
        this.#start += by; // A finger that has it goes on
        this.still = true; // It is where it was on the screen
      }
      if (count > 0 && (!gone || before)) {
        this.#row = this.#own(clamp(0, to >= 0 ? to : was, count - 1));
        this.#rowId = null;
      } else {
        this.#rowId = wanted || null;
      }
      if (gone && before?.length) {
        this.onStage.renew(this);
      }
    }
    if (count > 0 && this.at > count - 1 && !this.#dragging) {
      this.at = count - 1; // While there are none it is still where it is to be once they come
    }
    if (before || sifted) {
      this.changed();
    }
  }
  setCount(count: number): void {
    this.options.count = count;
    this.#stay(false);
    this.changed();
  }
  setItem(item: ((index: number) => ListItem) | null): void {
    this.options.item = item;
    this.#stay(true);
  }
  /** Leaves out what doesn't fit, until it is called with nothing. */
  showOnly(fits: ((one: ListItem) => boolean) | null): void {
    if (fits || this.#fits) {
      this.#fits = fits;
      this.#stay(false, true);
    }
  }
  protected override takes(key: keyof ListOptions, value: Complete<ListOptions>[keyof ListOptions]): boolean {
    if (key === "count") {
      this.options.count = value as number; // The rows come with it, so where it is by now is seen after all of it
    } else if (key === "focused") {
      this.options.focused = value as number;
      this.show(value as number);
      this.#sent = true;
    } else {
      return false;
    }
    return true;
  }
  now(): number {
    return clamp(0, Math.round(this.at), Math.max(0, this.count() - 1));
  }
  show(index: number): void {
    const to = clamp(0, Number.isNaN(index) ? 0 : index, Math.max(0, this.count() - 1));
    this.still = false;
    this.#arrived(to);
    if (to !== this.at) {
      this.at = to;
      this.changed();
    }
  }
  #arrived(index: number): void {
    if (this.count() > 0 && this.#own(index) !== this.#row) {
      this.#row = this.#own(index);
      this.#rowId = null;
    }
  }
  /** A person moved it, and didn't pick. */
  #go(index: number): void {
    const before = this.now();
    this.show(index);
    if (this.now() !== before && this.count() > 0) {
      this.tell(this.options.onFocus, this.#own(this.now()));
    }
  }
  /** In units. */
  pitch(): number {
    const { metrics, skin } = this.onStage;
    if (metrics.tiny) {
      return (tinyRow(metrics) * (skin.density / 100) + 1) / metrics.scale;
    }
    return 64 * (skin.density / 100) + (this.count() > 0 && this.row(0).detail ? 24 : 8);
  }
  override touch(touch: Touch): boolean {
    const count = this.count();
    this.#dragging = touch.phase === "drag" && count > 0;
    if (count <= 0) {
      return false;
    }
    if (touch.phase === "down") {
      this.#start = this.at;
      this.#began = this.now();
      return false;
    }
    if (touch.phase === "drag") {
      this.still = true;
      this.at = soft(this.#start - touch.dy / this.onStage.px(this.pitch()), count);
      this.#arrived(this.now());
      this.notify();
      return true;
    }
    const counts = touch.phase === "up" && this.usable();
    // The nearest row, however fast the finger was. What was interrupted goes back to where it was
    this.show(counts || touch.phase === "up" ? this.now() : this.#began);
    this.changed(); // Also if the finger left it exactly on a row
    if (!this.usable() || !this.takeDial(0, true)) {
      return false;
    }
    if (counts && this.now() !== this.#began) {
      this.tell(this.options.onFocus, this.#own(this.now()));
    }
    return false;
  }
  press(index: number): void {
    if (this.usable() && index >= 0 && index < this.count() && this.takeDial(0, true) && index < this.count()) {
      this.show(index);
      this.#pick(index);
    }
  }
  #pick(index: number): void {
    this.tell(this.options.onPick, this.#own(index));
  }
  override turned(steps: number): void {
    this.#go(this.now() + steps);
  }
  /** A press picks what is in the window, and it never lets go. */
  override nextPart(): boolean {
    if (this.count() > 0) {
      this.#pick(this.now());
    }
    return true;
  }
  override describe(): Affordance[] {
    return [
      this.list(
        windowOf(this.count(), this.now(), (i) => {
          const { id, label, chosen } = this.item(i);
          return { id, label, chosen };
        }),
      ),
    ];
  }
  override perform(_id: string, operation: Operation): Result {
    const count = this.count();
    switch (operation.op) {
      case "move":
      case "focus": {
        const to = movedTo(operation, this.now(), count);
        if (typeof to !== "number") {
          return to;
        }
        this.#go(to);
        return "done";
      }
      case "select": {
        if (count <= 0) {
          return "no_effect";
        }
        const own = operation.option === undefined ? -1 : this.#ids().indexOf(operation.option);
        const at = operation.option === undefined ? this.now() : own >= 0 && this.#shown ? this.#shown.indexOf(own) : own;
        if (at < 0) {
          return "unknown_option";
        }
        this.show(at);
        this.#pick(at);
        return "done";
      }
      default:
        return "unsupported";
    }
  }
}

function ListView({ model }: ViewProps<ListModel>): ReactNode {
  const { metrics } = model.onStage;
  const { title } = model.options;
  const count = model.count();
  const name = useId();
  const pitch = model.pitch();
  const px = model.onStage.px(pitch);
  const middle = metrics.height / 2;
  const column = columnOf(metrics) + (metrics.tiny ? 6 : model.onStage.px(16));
  const reach = Math.ceil(middle / px) + 1;
  const now = model.now();
  const from = Math.max(-1, Math.floor(model.at) - reach);
  const to = Math.min(count - 1, Math.ceil(model.at) + reach);
  useScrollWheel(model, px, () => true);
  const rows: ReactNode[] = [];
  for (let i = from; i <= to; i++) {
    const away = i - model.at;
    const y = middle + away * px;
    const half = model.onStage.px(18);
    // Rows get narrower where a round screen does
    const free = Math.min(freeWidth(metrics, y - half, y + half) - (metrics.round ? model.onStage.px(30) : 0), column);
    const seen = free >= model.onStage.px(90);
    const place = vars({ "--i": i, "--wide": `${Math.max(0, free)}px`, "--seen": seen ? clamp(0.62, 1.15 - ((Math.abs(away) * px) / middle) * 0.7, 1) : 0 });
    if (i < 0) {
      rows.push(
        title && (
          <span key="title" className="arx-list-title arx-line" style={place} aria-hidden="true">
            {title}
          </span>
        ),
      );
      continue;
    }
    const one = model.row(i);
    rows.push(
      <span
        key={i}
        id={`${name}-${i}`}
        role="option"
        aria-selected={i === now}
        aria-checked={one.chosen || undefined}
        aria-posinset={i + 1}
        aria-setsize={count}
        className="arx-list-row"
        data-index={i}
        data-arx-inside={Math.abs(away) < 0.5 || undefined}
        data-arx-tone={one.tone}
        style={place}
      >
        {one.icon && <Icon icon={one.icon} />}
        <span className="arx-list-words">
          <span className="arx-line">{one.label}</span>
          {one.detail && !metrics.tiny && <span className="arx-line arx-list-detail">{one.detail}</span>}
        </span>
        {one.chosen && <Icon icon="check" size={sizes.icon.small} weight={1.4} />}
      </span>,
    );
  }
  // Without the dial's keys the stage leaves them alone, and a list has to be used all the same
  const keyed = (event: KeyboardEvent) => {
    const to = { ArrowDown: now + 1, ArrowUp: now - 1, Home: 0, End: count - 1, PageDown: now + 5, PageUp: now - 5 }[event.key];
    const picks = event.key === "Enter" || event.key === " ";
    if (model.onStage.keys || event.target !== event.currentTarget || !model.usable() || (to === undefined && !picks) || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    event.preventDefault();
    if (to !== undefined) {
      model.turned(to - now);
    } else if (!event.repeat) {
      model.press(now);
    }
  };
  const press = (event: MouseEvent) => {
    const row = isElement(event.target) ? event.target.closest<HTMLElement>("[data-index]") : null;
    if (row) {
      model.press(Number(row.dataset.index));
    }
  };
  return (
    <div
      {...rootProps(model, undefined, true)}
      className="arx-list"
      role="listbox"
      tabIndex={model.enabled() ? 0 : -1}
      aria-label={model.label() || model.nameless("list")}
      aria-activedescendant={count > 0 ? `${name}-${now}` : undefined}
      style={vars({ "--pitch": pitch, "--at": model.at, "--column": `${column}px` })}
      {...pressProps(model, press)}
      {...useDrag(model)}
      onKeyDown={keyed}
    >
      {count > 0 && <span className="arx-list-window" />}
      <span className="arx-list-rows" data-arx-gliding={model.still ? undefined : ""}>
        {rows}
      </span>
    </div>
  );
}
export const List = /* @__PURE__ */ define<ListOptions, ListHandle, ListModel>("list", ListModel, ListView, defaults.list);

// --- Wheel ------------------------------------------------------------------------------------------------------------------------------

/** From one row of a wheel to the next, in units. */
export const WHEEL_PITCH = 56;
const TINY_WHEEL = 13; // Pixels
export const wheelPitch = ({ metrics }: StageCore) => (metrics.tiny ? TINY_WHEEL : WHEEL_PITCH * metrics.scale);

/** Where a wheel is: a number that goes on beyond the last one if it loops, so that it turns on and not back. */
export class Turning {
  at: number;
  still = false;
  #start = 0;

  constructor(at: number) {
    this.at = at;
  }
  jump(at: number): void {
    this.at = at;
    this.still = true;
  }
  go(at: number): void {
    this.at = at;
    this.still = false;
  }
  down(): void {
    this.#start = this.at;
  }
  /** What it was on is this one now. A finger that has it goes on from there. */
  move(to: number): void {
    const by = to - Math.round(this.at);
    this.at += by;
    this.#start += by;
    this.still = true;
  }
  /** The finger was taken away from it: back to where it came down. */
  cancel(): boolean {
    const moved = this.still && this.at !== this.#start;
    if (moved) {
      this.go(this.#start);
    }
    return moved;
  }
  /** To this one, the shortest way if there are several. */
  near(index: number, count: number, loops: boolean): number {
    const now = Math.round(this.at);
    const by = around(index - now, count);
    return loops ? now + (by > count / 2 ? by - count : by) : index;
  }
  drag(dy: number, pitch: number, count: number, loops: boolean): void {
    const at = this.#start - dy / pitch;
    this.jump(loops ? at : soft(at, count));
  }
  /** The nearest one that is there. */
  nearest(count: number, loops: boolean): number {
    const at = Math.round(this.at);
    return loops ? at : clamp(0, at, count - 1);
  }
}

interface WheelDrawingProps {
  turning: Turning;
  /** What stands in the middle in place of its rows. */
  instead?: string;
  count: number;
  loops: boolean;
  rows: number;
  item: (index: number) => string;
  held?: boolean;
}

/** The rows of a wheel behind its window. */
export function WheelDrawing({ turning, count, loops, rows, item, held = false, instead = "" }: WheelDrawingProps): ReactNode {
  const { at, still } = turning;
  const half = rows / 2;
  const all: ReactNode[] = [];
  for (let i = Math.floor(at - half - 1); i <= Math.ceil(at + half + 1) && count > 0; i++) {
    if (!loops && (i < 0 || i >= count)) {
      continue;
    }
    const away = Math.abs(i - at);
    // Paler to its edge, as a skin says for every tenth of the way
    const beside = away < 0.5 ? undefined : `var(--arx-wheel-${Math.min(10, Math.round((away / half) * 10))})`;
    all.push(
      <span key={i} className="arx-wheel-row" data-row={i} data-arx-inside={away < 0.5 || undefined} style={vars({ "--i": i, "--beside": beside })}>
        {item(loops ? around(i, count) : i)}
      </span>,
    );
  }
  return (
    <>
      <span className="arx-wheel-window" data-arx-held={held || undefined} />
      <span className="arx-wheel-seen">
        {instead ? (
          <span className="arx-wheel-row" style={vars({ "--i": 0 })}>
            {instead}
          </span>
        ) : (
          <span className="arx-wheel-rows" data-arx-gliding={still ? undefined : ""} style={vars({ "--at": at })}>
            {all}
          </span>
        )}
      </span>
    </>
  );
}

class WheelModel extends Control<WheelOptions> implements WheelHandle {
  readonly turning: Turning;
  #chosen: number;
  /** The id of what is in the middle. null before there is anything. */
  #id: string | null = null;
  /** A finger pulls its rows, so they are there to be seen. */
  #rolls = false;
  readonly #rows = new Rows<string>(
    (i) => this.item(i),
    (label, i) => ({ id: this.options.ids[i], label }),
  );

  constructor(stage: StageCore, options: Complete<WheelOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#chosen = Math.max(0, oneOf(options.chosen, Number.POSITIVE_INFINITY)); // What there is to choose from may come later
    this.turning = new Turning(this.count() > 0 ? this.chosen() : this.#chosen);
    this.#arrived();
  }
  /**
   * As a part of a picker that has no value: it shows hyphens, and none of its items is chosen. Where there is none a hand begins with the one that it is on, and where nobody knows a step
   * does nothing, but who says which one sets it (320).
   */
  override valueIs(): Has {
    return this.partOf?.whole.valueIs() ?? "value";
  }
  instead(): string {
    return this.valueIs() === "value" || this.#rolls ? "" : UNKNOWN;
  }
  /** For who hears it. */
  said(): string {
    const has = this.valueIs();
    return has !== "value" ? this.onStage.word(has === "none" ? "not_set" : "not_known") : this.count() > 0 ? this.item(this.chosen()) : "";
  }
  #arrived(): void {
    const count = this.count();
    this.#id = count > 0 ? (this.#rows.ids(count)[this.chosen()] ?? null) : this.#id;
  }
  /** One that is shown. */
  row(index: number): string {
    return this.#rows.at(index);
  }
  protected override followed(before: Complete<WheelOptions>, _now: Complete<WheelOptions>, said: Said): void {
    const { item, items, ids } = this.options;
    this.#follow(before.item !== item || before.items !== items || before.ids !== ids, said.chosen ?? false);
  }
  setItems(items: string[], ids: string[] = []): void {
    this.options.items = items;
    this.options.ids = ids;
    this.options.item = null;
    this.#follow(true, false);
  }
  setCount(count: number): void {
    this.options.count = count;
    this.#follow(true, false);
  }
  /**
   * There may be others. It stays on its value, and if that is gone at its number, as something is always in the middle. What was meant
   * for the one before doesn't count then. `said`: the app says which one is chosen now.
   */
  #follow(other: boolean, said: boolean): void {
    const count = this.count();
    if (!this.#rows.follow(count, other)) {
      this.#arrived();
      return;
    }
    const to = this.#id === null ? null : this.#rows.ids(count).indexOf(this.#id);
    if (count > 0 && !said) {
      this.#chosen = to !== null && to >= 0 ? to : this.chosen();
    }
    if (count > 0 && to === -1) {
      this.onStage.renew(this);
    }
    this.#arrived();
    const at = Math.round(this.turning.at);
    if (count > 0 && (this.options.loops ? around(at, count) : at) !== this.chosen()) {
      this.turning.move(this.chosen());
    }
    this.changed();
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label);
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
  count(): number {
    return this.options.item ? this.options.count : this.options.items.length;
  }
  item(index: number): string {
    return (this.options.item ? this.options.item(index) : this.options.items[index]) ?? "";
  }
  chosen(): number {
    return clamp(0, this.#chosen, Math.max(0, this.count() - 1));
  }
  choose(index: number): void {
    this.#say(index);
    this.#arrived();
  }
  /** What there is to choose from may come later. One that isn't there is the nearest end, as something is always in the middle. */
  #say(wanted: number): void {
    if (this.waitsFor("", () => this.#say(wanted))) {
      return;
    }
    const count = this.count();
    const index = clamp(0, Number.isInteger(wanted) ? wanted : 0, count > 0 ? count - 1 : Number.POSITIVE_INFINITY);
    if (index === this.#chosen) {
      return;
    }
    this.#chosen = index;
    if (count > 0) {
      this.turning.go(this.turning.near(index, count, this.options.loops));
      this.changed();
    } else {
      this.turning.jump(index);
    }
  }
  protected override takes(key: keyof WheelOptions, value: Complete<WheelOptions>[keyof WheelOptions]): boolean {
    if (key === "chosen") {
      this.#say(value as number);
      return true;
    }
    return false;
  }
  #standard(): number {
    const { resetTo } = this.options;
    return resetTo ? this.#rows.ids(this.count()).indexOf(resetTo) : -1;
  }
  /** As a person does it: it is told, unless it is so already. */
  reset(): void {
    const to = this.#standard();
    if (to >= 0 && to !== this.chosen()) {
      this.put(this.turning.near(to, this.count(), this.options.loops));
    }
  }
  put(at: number): void {
    this.turning.go(at);
    const index = around(Math.round(at), this.count());
    if (index !== this.#chosen || this.valueIs() !== "value") {
      this.#chosen = index;
      this.outdated();
      this.#arrived();
      this.changed();
      this.tell(this.options.onChange, index);
    } else {
      this.notify();
    }
  }
  override turned(steps: number): void {
    const count = this.count();
    if (count > 0 && this.valueIs() !== "unknown") {
      const to = Math.round(this.turning.at) + steps;
      this.put(this.options.loops ? to : clamp(0, to, count - 1));
    }
  }
  override touch(touch: Touch): boolean {
    const count = this.count();
    if (count <= 0 || this.valueIs() === "unknown") {
      return false;
    }
    if (touch.phase !== "drag") {
      this.#rolls = false;
    }
    if (touch.phase === "down") {
      this.turning.down();
    } else if (touch.phase === "drag" && (Math.abs(touch.dy) >= Math.abs(touch.dx) || this.dragsAnyWay(touch))) {
      if (!this.takeDial(0, true)) {
        return true;
      }
      this.fingerHas();
      this.#rolls = true;
      this.turning.drag(touch.dy, wheelPitch(this.onStage), count, this.options.loops);
      this.notify();
      return true;
    } else if (touch.phase === "up") {
      this.put(this.turning.nearest(count, this.options.loops));
    } else if (touch.phase === "cancel" && this.turning.cancel()) {
      this.notify();
    }
    return false;
  }
  override describe(): Affordance[] {
    const [count, now] = [this.count(), this.chosen()];
    const ids = this.#rows.ids(count);
    const has = this.valueIs() === "value";
    return [this.list({ ...windowOf(count, now, (i) => ({ id: ids[i] ?? "", label: this.row(i), chosen: has && i === now }), true), ...(has ? {} : { focused: -1 }), sets: true, ...(this.#standard() >= 0 ? { default: this.options.resetTo } : {}) })];
  }
  override perform(_id: string, operation: Operation): Result {
    const count = this.count();
    switch (operation.op) {
      case "move":
        this.turned(operation.delta);
        return count > 0 && this.valueIs() !== "unknown" ? "done" : "no_effect";
      case "focus": {
        const index = movedTo(operation, this.chosen(), count);
        if (typeof index !== "number") {
          return index;
        }
        this.put(this.turning.near(index, count, this.options.loops));
        return "done";
      }
      case "select": {
        if (count <= 0) {
          return "no_effect";
        }
        if (operation.option === undefined) {
          return this.valueIs() === "value" ? "done" : "unknown_option"; // What is in the middle is chosen already
        }
        const index = this.#rows.ids(count).indexOf(operation.option);
        if (index < 0) {
          return "unknown_option";
        }
        this.put(this.turning.near(index, count, this.options.loops));
        return "done";
      }
      default:
        return "unsupported";
    }
  }
}

/** Which row of a wheel was clicked. */
export const rowOf = (event: MouseEvent): number | null => {
  const row = isElement(event.target) ? event.target.closest<HTMLElement>("[data-row]") : null;
  return row ? Number(row.dataset.row) : null;
};

function WheelView({ model }: ViewProps<WheelModel>): ReactNode {
  const { rows, loops } = model.options;
  const count = model.count();
  const root = rootProps(model, 0);
  useScrollWheel(model, wheelPitch(model.onStage), () => model.held());
  const press = (event: MouseEvent) => {
    model.tapped(0);
    const row = rowOf(event);
    if (row !== null && row !== Math.round(model.turning.at) && model.held()) {
      model.put(row);
    }
  };
  return (
    <div {...root} className="arx-wheel" style={{ ...root.style, ...vars({ "--rows": rows }) }} {...pressProps(model, press)} {...useDrag(model)}>
      {/* As wide as the widest */}
      {model.width() === "natural" && (
        <span className="arx-wheel-widest" aria-hidden="true">
          {Array.from({ length: Math.min(count, 200) }, (_, i) => (
            <span key={i}>{model.item(i)}</span>
          ))}
        </span>
      )}
      <WheelDrawing turning={model.turning} count={count} loops={loops} rows={rows} item={(i) => model.row(i)} instead={model.instead()} />
      <NativeRange
        model={model}
        label={model.label() || model.nameless("list")}
        value={model.chosen()}
        min={0}
        max={Math.max(0, count - 1)}
        step={1}
        text={model.said()}
        onSet={(index) => model.valueIs() !== "unknown" && model.put(model.turning.near(index, count, loops))} // It only knows steps, from what isn't so
      />
      <Changed model={model} />
    </div>
  );
}
export const Wheel = /* @__PURE__ */ define<WheelOptions, WheelHandle, WheelModel>("wheel", WheelModel, WheelView, defaults.wheel, begins.wheel);

// --- Radial ---------------------------------------------------------------------------------------------------------------------------------

class RadialModel extends Control<RadialOptions> implements RadialHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  items(): Required<ListItem>[] {
    const items = this.options.items.slice(0, mostItems.radial);
    const ids = idsOf(items.length, (i) => items[i] ?? {});
    return items.map((one, i) => itemOf(one, ids[i] ?? ""));
  }
  setItems(items: ListItem[]): void {
    this.rearranged(() => {
      this.options.items = items;
    });
    this.changed();
  }
  override stopName(stop: number): string {
    return this.items()[stop]?.id ?? "";
  }
  protected override onlyShown(key: keyof RadialOptions): boolean {
    return key === "letsThrough";
  }
  override stops(): number {
    return Math.min(mostItems.radial, this.options.items.length);
  }
  override activate(stop: number): void {
    this.tell(this.options.onPick, stop);
  }
  override describe(): Affordance[] {
    const items = this.items();
    const item = (i: number) => ({ id: items[i]?.id ?? "", label: items[i]?.label ?? "", chosen: items[i]?.chosen });
    return [this.list(windowOf(items.length, Math.max(0, this.focusedStop()), item))];
  }
  override perform(_id: string, operation: Operation): Result {
    const count = this.stops();
    const now = Math.max(0, this.focusedStop());
    if (operation.op === "move" || operation.op === "focus") {
      const to = movedTo(operation, now, count);
      return typeof to === "number" ? this.lead(to) : to;
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    if (count <= 0) {
      return "no_effect";
    }
    const at = operation.option !== undefined ? this.items().findIndex((one) => one.id === operation.option) : now;
    if (at < 0) {
      return "unknown_option";
    }
    this.activate(at);
    return "done";
  }
}

function RadialView({ model }: ViewProps<RadialModel>): ReactNode {
  const { metrics, skin } = model.onStage;
  const items = model.items();
  const side = model.options.size ? model.options.size / metrics.scale : Math.min(metrics.width, metrics.height) / metrics.scale;
  const size = metrics.tiny
    ? ((tinyRow(metrics) - 2) * (skin.density / 100)) / metrics.scale
    : ((items.length > 6 ? 64 : 84) * (skin.density / 100) * Math.min(100, (side * 100) / 400)) / 100;
  const edge = metrics.tiny ? 1 / metrics.scale : model.options.size ? (skin.states.focus === "glow" ? 18 : 10) : Math.max(34, metrics.insetTop / metrics.scale);
  const now = model.markedStop();
  return (
    <div {...rootProps(model)} className="arx-radial" data-arx-through={model.options.letsThrough || undefined} role="group" aria-label={model.label() || undefined} style={vars({ "--size": side, "--button": size, "--away": side / 2 - size / 2 - edge })}>
      {items.map((one, i) => {
        const lit = i === now || one.chosen;
        return (
          <button
            key={one.id}
            type="button"
            className="arx-radial-one arx-look"
            data-arx-flat=""
            data-arx-variant={lit ? "solid" : "soft"}
            data-arx-tone={lit ? "primary" : one.tone}
            aria-label={one.label}
            aria-pressed={one.chosen || undefined}
            ref={model.stopRef(i)}
            disabled={!model.enabled()}
            tabIndex={model.tabIndex(i)}
            data-arx-mark={model.dialMark(i)}
            style={vars({ "--angle": `${(360 * i) / items.length}deg` })}
            {...pressProps(model, () => model.tapped(i))}
          >
            {one.icon ? <Icon icon={one.icon} size={size * 0.48} /> : initials(one.label)}
          </button>
        );
      })}
      <span className="arx-radial-words" aria-hidden="true" data-arx-some={now >= 0 || undefined}>
        {now >= 0 ? items[now]?.label : model.labelShown()}
      </span>
    </div>
  );
}
export const Radial = /* @__PURE__ */ define<RadialOptions, RadialHandle, RadialModel>("radial", RadialModel, RadialView, defaults.radial);

// --- Chooser ----------------------------------------------------------------------------------------------------------------------------------

export class ChooserModel extends OverlayModel<ChooserOptions> implements ChooserHandle {
  /** What is in it, once that is there. */
  inner: ListHandle | null = null;

  constructor(stage: StageCore, options: Complete<ChooserOptions>, common: CommonProps) {
    super(stage, options, common, options.id || "chooser", options.owner);
  }
  override opened(): void {
    if (this.inner instanceof ListModel) {
      this.onStage.focus(this.inner, 0, true);
    }
  }
  /** The app may answer other rows now, or have others to pick from. */
  protected override followed(before: Complete<ChooserOptions>): void {
    if (before.list.item !== this.options.list.item || before.list.items !== this.options.list.items) {
      this.notify();
    }
  }
  pick = (index: number, by: By): void => {
    if (this.removed) {
      return;
    }
    const after = this.options.list.onPick;
    this.close();
    after?.(index, by);
  };
}

/** For what stands over the list and narrows it. */
export const ChooserContext = /* @__PURE__ */ createContext<ChooserModel | null>(null);

function ChooserView({ model, children }: ViewProps<ChooserModel>): ReactNode {
  const { list, radial } = model.options;
  const { id } = model.scope;
  const items = radial ? (list.items ?? Array.from({ length: list.count ?? 0 }, (_, i) => list.item?.(i) ?? {})) : [];
  return (
    <Cover model={model} kind="chooser" label={list.title} opaque>
      {radial ? (
        <Radial label={list.title} id={`${id}-ring`} items={items} onPick={model.pick} />
      ) : (
        <List
          {...list}
          id={`${id}-list`}
          onPick={model.pick}
          ref={(handle) => {
            model.inner = handle;
          }}
        />
      )}
      {/* After the list, as the dial goes on to it from there, and drawn over it */}
      {children && <ChooserContext value={model}>{children}</ChooserContext>}
      {/* On the web there may be neither a dial nor Escape */}
      <button type="button" className="arx-chooser-leave" aria-label={model.onStage.word("back")} tabIndex={model.onStage.keys ? -1 : 0} data-arx-own="" onClick={() => model.close()}>
        <Icon icon="cross" size={sizes.icon.small} />
      </button>
    </Cover>
  );
}
export const Chooser = /* @__PURE__ */ define<ChooserOptions, ChooserHandle, ChooserModel>("chooser", ChooserModel, ChooserView, defaults.chooser);

// --- Select and Menu ------------------------------------------------------------------------------------------------------------------------------

/** Opens a list to choose from. */
abstract class Opener<O extends object> extends Control<O> {
  isOpen = false;
  /** Where its list started. It goes its own way from there, also if what is chosen changes meanwhile. */
  #start = 0;
  #from: readonly unknown[] | null = null;
  #ids: string[] = [];

  /** What there is to choose from, as the app gave it. */
  protected abstract given(): readonly { id?: string; label?: string }[];
  protected abstract option(index: number): ListItem;
  protected count(): number {
    return this.given().length;
  }
  protected idOf(index: number): string {
    const from = this.given();
    if (from !== this.#from) {
      this.#from = from;
      this.#ids = idsOf(from.length, (i) => from[i] ?? {});
    }
    return this.#ids[index] ?? "";
  }
  override suffixes(): readonly string[] {
    return ["-options"];
  }
  /** There are other things to choose from. With nothing left it closes. */
  protected renewed(): void {
    if (this.count() === 0) {
      this.#close();
    }
  }
  /** What can't be used isn't open either. */
  #close(): void {
    if (this.isOpen) {
      this.isOpen = false;
      this.notify();
    }
  }
  override shut(): void {
    this.#close();
  }
  protected abstract picked(index: number): void;
  protected chosenOption(): number {
    return -1;
  }
  protected inRing(): boolean {
    return false;
  }
  override stops(): number {
    return 1;
  }
  override activate(): void {
    this.open();
  }
  open(): void {
    if (this.count() > 0 && !this.isOpen) {
      this.isOpen = true;
      this.#start = Math.max(0, this.chosenOption());
      this.notify();
    }
  }
  /** What stands over its list. */
  protected finder(): ReactNode {
    return null;
  }
  chooser(): ReactNode {
    if (!this.isOpen) {
      return null;
    }
    const id = `${this.id()}-options`;
    // As they are now, all of them: its list is drawn once more before it gets the next ones, and must not see half of those
    const rows = Array.from({ length: this.count() }, (_, i) => ({ ...this.option(i), chosen: i === this.chosenOption() }));
    return (
      <OpenerContext value={this}>
        <Chooser
          id={id}
          owner={this.id()}
          radial={this.inRing()}
          list={{
            title: this.label(),
            id,
            count: rows.length,
            focused: this.#start,
            item: (i) => rows[i] ?? {},
            onPick: (i) => this.picked(i),
          }}
          onClosed={() => {
            this.isOpen = false;
            this.notify();
          }}
        >
          {this.finder()}
        </Chooser>
      </OpenerContext>
    );
  }
  override describe(): Affordance[] {
    const chosen = this.chosenOption();
    const [label, value] = [this.label(), chosen < 0 ? "" : (this.option(chosen).label ?? "")];
    const list = windowOf(this.count(), Math.max(0, chosen), (i) => {
      const one = this.option(i);
      return { id: one.id ?? "", label: one.label ?? "", chosen: i === chosen };
    });
    // Whoever chooses keeps to themselves where they are. What wasn't sent yet, the action says
    const options = this.quiet(this.list({ ...list, focused: -1 }, { id: `${this.id()}-options` }));
    return [
      this.action({
        chooseFrom: `${this.id()}-options`,
        label: chosen < 0 ? label : label ? this.onStage.word("label_and_value", { label, value }) : value,
      }),
      options,
    ];
  }
  override perform(which: string, operation: Operation): Result {
    if (operation.op !== "invoke" || which !== this.id()) {
      return "unsupported"; // Its list is only there to be read: picking from it is for the action
    }
    if (operation.option === undefined) {
      this.open();
      return this.isOpen ? "done" : "no_effect";
    }
    for (let i = 0; i < this.count(); i++) {
      if (this.idOf(i) === operation.option) {
        this.picked(i);
        return "done";
      }
    }
    return "unknown_option";
  }
}

export class SelectModel extends Opener<SelectOptions> implements SelectHandle {
  #chosen: number;
  /** The ones that `#chosen` is a number of. */
  #among: readonly Choice[];

  constructor(stage: StageCore, options: Complete<SelectOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#chosen = options.chosen; // The choices may come later
    this.#among = options.choices;
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  protected override given(): readonly Choice[] {
    return this.options.choices;
  }
  protected override option(index: number): Required<Choice> {
    return { label: "", icon: null, ...this.options.choices[index], id: this.idOf(index) };
  }
  protected override chosenOption(): number {
    return this.chosen();
  }
  chosen(): number {
    return oneOf(this.#chosen, this.count());
  }
  /** With a name that isn't drawn: that, and what is chosen. */
  spoken(): string | undefined {
    const [name, one] = [this.heardName(), this.choice()];
    return name && one ? this.onStage.word("label_and_value", { label: name, value: one.label }) : name;
  }
  choice(): Required<Choice> | null {
    return this.chosen() >= 0 ? this.option(this.chosen()) : null;
  }
  /** One that isn't there is none. */
  choose(index: number): void {
    const count = this.count();
    const to = count ? oneOf(index, count) : index;
    if (to !== this.#chosen) {
      this.#chosen = to;
      this.changed();
    }
  }
  setChoices(choices: Choice[]): void {
    this.options.choices = choices;
    this.#stay(false);
    this.changed();
  }
  /** `said`: the app says which one is chosen now. */
  #stay(said: boolean): void {
    const [before, now] = [this.#among, this.options.choices];
    this.#among = now;
    if (!said) {
      this.choose(chosenNow(before, now, this.#chosen));
    }
    this.renewed();
  }
  protected override takes(key: keyof SelectOptions, value: Complete<SelectOptions>[keyof SelectOptions]): boolean {
    if (key === "chosen") {
      const count = this.count();
      this.choose(count ? oneOf(value as number, count) : (value as number));
      return true;
    }
    return false;
  }
  protected override followed(_before: Complete<SelectOptions>, _now: Complete<SelectOptions>, said: Said): void {
    this.#stay(said.chosen ?? false);
  }
  protected override picked(index: number): void {
    if (index !== this.chosen() && index >= 0 && index < this.count()) {
      this.choose(index);
      this.tell(this.options.onChange, index);
    }
  }
}

export function SelectView({ model, icon = "chevron_down" }: ViewProps<SelectModel> & { icon?: IconName }): ReactNode {
  const one = model.choice();
  const { label, hint } = model.options;
  return (
    <>
      <button
        type="button"
        {...rootProps(model, 0, true)}
        className="arx-select arx-look"
        data-arx-flat=""
        data-arx-tone="neutral"
        data-arx-variant={model.onStage.skin.surface === "paper" ? "outline" : "soft"}
        data-arx-labelled={label ? "" : undefined}
        aria-haspopup="listbox"
        aria-expanded={model.isOpen}
        aria-label={model.spoken()}
        disabled={!model.enabled()}
        {...pressProps(model, () => model.tapped(0))}
      >
        {one?.icon && <Icon icon={one.icon} />}
        <span className="arx-select-words">
          <Changed model={model} />
          {label && <span className="arx-line arx-label">{model.labelShown()}</span>}
          <span className="arx-line arx-select-value" data-arx-none={!one || undefined}>
            {one ? one.label : hint === defaults.select.hint ? model.onStage.word("choose") : hint}
          </span>
        </span>
        <Icon icon={icon} size={sizes.icon.small} />
      </button>
      {model.chooser()}
    </>
  );
}
export const Select = /* @__PURE__ */ define<SelectOptions, SelectHandle, SelectModel>("select", SelectModel, SelectView, defaults.select, begins.select);

class MenuModel extends Opener<MenuOptions> implements MenuHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.label, "more");
  }
  protected override ownName(): string {
    return this.options.label || this.onStage.word("more");
  }
  protected override given(): readonly MenuItem[] {
    return this.options.items;
  }
  protected override followed(): void {
    this.renewed();
  }
  protected override inRing(): boolean {
    return this.options.radial;
  }
  protected override option(index: number): ListItem {
    const { label, icon, tone }: MenuItem = this.options.items[index] ?? {};
    return itemOf({ label: label ?? "", icon: icon ?? null, tone: tone ?? "neutral" }, this.idOf(index));
  }
  protected override picked(index: number): void {
    this.tell(this.options.items[index]?.onPress);
  }
}

function MenuView({ model }: ViewProps<MenuModel>): ReactNode {
  const { label, icon, variant, showsLabel } = model.options;
  const words = Boolean(label) && showsLabel;
  return (
    <>
      <button
        type="button"
        {...rootProps(model, 0, true)}
        className="arx-button arx-look arx-menu"
        data-arx-size="medium"
        data-arx-variant={variant}
        data-arx-tone="neutral"
        data-arx-bare={!words || undefined}
        aria-label={words ? model.heardName() : model.label()}
        aria-haspopup="listbox"
        aria-expanded={model.isOpen}
        disabled={!model.enabled()}
        {...pressProps(model, () => model.tapped(0))}
      >
        <span className="arx-face">
          {(icon || !words) && <Icon icon={icon ?? "more"} size={words ? sizes.icon.small : sizes.icon.medium} />}
          {words && <span className="arx-line">{model.labelShown()}</span>}
          {words && <Icon icon="chevron_down" size={21} />}
        </span>
      </button>
      {model.chooser()}
    </>
  );
}
export const Menu = /* @__PURE__ */ define<MenuOptions, MenuHandle, MenuModel>("menu", MenuModel, MenuView, defaults.menu);

// --- Accordion ----------------------------------------------------------------------------------------------------------------------------------------

class AccordionModel extends Toggling<AccordionOptions> implements AccordionHandle {
  #content: HTMLElement | null = null;

  constructor(stage: StageCore, options: Complete<AccordionOptions>, common: CommonProps) {
    super(stage, options, common, options.open);
  }
  protected override takes(key: keyof AccordionOptions, value: Complete<AccordionOptions>[keyof AccordionOptions]): boolean {
    if (key === "open") {
      this.setOn(value as boolean);
      return true;
    }
    return false;
  }
  inside = (element: HTMLElement | null): void => {
    this.#content = element;
  };
  content(): HTMLElement | null {
    return this.#content;
  }
  override activate(): void {
    if (!this.on() && this.options.alone) {
      for (const other of this.onStage.beside(this)) {
        if (other instanceof AccordionModel && other.options.alone) {
          other.setOn(false);
        }
      }
    }
    this.flip();
  }
}

function AccordionView({ model, children }: ViewProps<AccordionModel>): ReactNode {
  const { icon, text } = model.options;
  const below = useId();
  const open = model.on();
  return (
    <div {...rootProps(model)} className="arx-accordion" data-arx-open={open || undefined}>
      <button
        type="button"
        className="arx-accordion-head"
        aria-label={model.heardName()}
        aria-expanded={open}
        aria-controls={below}
        ref={model.stopRef(0)}
        disabled={!model.enabled()}
        data-arx-mark={model.dialMark(0)}
        {...pressProps(model, () => model.tapped(0))}
      >
        {icon && <Icon icon={icon} />}
        <span className="arx-line">{model.labelShown()}</span>
        <Icon icon="chevron_down" size={sizes.icon.small} />
      </button>
      <div id={below} className="arx-accordion-below" hidden={!open}>
        <div className="arx-column" ref={model.inside}>
          {children ?? (text && <p>{text}</p>)}
        </div>
      </div>
    </div>
  );
}
export const Accordion = /* @__PURE__ */ define<AccordionOptions, AccordionHandle, AccordionModel>("accordion", AccordionModel, AccordionView, defaults.accordion, begins.accordion);
