import { type PointerEvent, type ReactNode, type RefObject, useContext, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Control, same, Shown } from "../core/control.ts";
import { type Affordance, idsOf, makeId, type Operation, type Result } from "../core/semantics.ts";
import { invoked } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp } from "../core/text.ts";
import { columnOf, freeWidth } from "../core/theme.ts";
import type { About, CommonProps, Complete } from "../core/types.ts";
import {
  type ButtonHandle,
  type DialogHandle,
  type DialogOptions,
  type Handle,
  type HintHandle,
  type HintOptions,
  type PageHandle,
  type PopoverHandle,
  type PopoverOptions,
  type SheetHandle,
  type SheetOptions,
  type ToastHandle,
  type ToastOptions,
} from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { type ClosedProps, Cover, OverlayModel } from "../react/Overlay.tsx";
import { LayerContext } from "../react/Stage.tsx";
import { vars } from "../react/parts.tsx";
import { Button } from "./controls.tsx";
import { Avatar, Card, iconOf, Text } from "./display.tsx";
import { Page } from "./layout.tsx";

// --- Dialog ----------------------------------------------------------------------------------------------------------------------

class DialogModel extends OverlayModel<DialogOptions> implements DialogHandle {
  readonly answers: (ButtonHandle | null)[] = [];
  answer(index: number): void {
    if (!this.removed) {
      const after = this.options.buttons[index]?.onPress; // As the app drew it last
      this.close();
      after?.();
    }
  }

  constructor(stage: StageCore, options: Complete<DialogOptions>, common: CommonProps) {
    super(stage, options, common, options.id);
  }
  protected override ownName(): string {
    return this.options.title;
  }
  override canLeave(): boolean {
    return this.options.canLeave;
  }
  protected override says({ title, text }: Complete<DialogOptions>): readonly string[] {
    return [title, text];
  }
  /** Which of its buttons the dial is on, or -1. */
  on(): number {
    return this.answers.findIndex((one) => one instanceof Control && one === this.scope.focus);
  }
  /** The button that the dial was on is gone. It stays at its place, on the one that is there now. */
  settle(on: number): void {
    const one = this.answers[Math.min(on, this.options.buttons.length - 1)];
    if (on >= 0 && !this.scope.focus && one instanceof Control && this.onStage.onTop(one)) {
      this.onStage.focus(one);
      this.onStage.renew(one);
    }
  }
  /** The dial starts on the last one, or on the first if the last is dangerous. */
  override opened(): void {
    const { buttons } = this.options;
    const one = this.answers[buttons.at(-1)?.tone === "danger" ? 0 : buttons.length - 1];
    if (one instanceof Control) {
      this.onStage.focus(one);
    }
  }
}

function DialogView({ model }: ViewProps<DialogModel>): ReactNode {
  const { title, text, icon, tone, buttons, id } = model.options;
  const { scale, tiny } = model.onStage.metrics;
  const round = model.onStage.metrics.round && !tiny;
  const words = useId();
  // A button is what it is called, and not which one it is: another in its place has another id
  const ids = idsOf(buttons.length, (i) => buttons[i] ?? {});
  const on = model.on();
  useLayoutEffect(() => model.settle(on));
  const inside = (
    <>
      {icon && !tiny && <Avatar icon={icon} size="small" tone={tone} />}
      {title && <Text text={title} title maxLines={2} />}
      {text && (
        <div id={words} className="arx-shown">
          <Text text={text} muted maxLines={tiny ? 2 : 6} />
        </div>
      )}
      {buttons.length > 0 && (
        <div className="arx-dialog-buttons" data-arx-two={buttons.length === 2 || undefined}>
          {buttons.map((one, i) => {
            const leads = i === buttons.length - 1;
            const own = one.tone ?? "primary";
            return (
              <Button
                key={ids[i]}
                label={one.label}
                id={one.id}
                variant={leads ? "solid" : "soft"}
                tone={own === "primary" && !leads ? "neutral" : own}
                width="fill"
                primary={leads && own !== "danger"}
                ref={(handle) => {
                  model.answers[i] = handle;
                }}
                onPress={() => model.answer(i)}
              />
            );
          })}
        </div>
      )}
    </>
  );
  return (
    <Cover model={model} kind="dialog" label={title || text} about={title && text ? words : undefined} alarming={buttons.some((one) => one.tone === "danger")}>
      {round ? (
        // A card would lose its corners, so the dialog is as round as the screen
        <div className="arx-disc" data-arx-ground="surface">
          <div className="arx-column" tabIndex={-1}>
            {inside}
          </div>
        </div>
      ) : (
        <div className="arx-dialog-card" tabIndex={-1}>
          <Card id={`${id}-card`} gap={tiny ? 2 : 16 * scale}>
            {inside}
          </Card>
        </div>
      )}
    </Cover>
  );
}
export const Dialog = /* @__PURE__ */ define<DialogOptions, DialogHandle, DialogModel>("dialog", DialogModel, DialogView, defaults.dialog);

// --- Sheet ---------------------------------------------------------------------------------------------------------------------------

class SheetModel extends OverlayModel<SheetOptions> implements SheetHandle {
  page: PageHandle | null = null;

  constructor(stage: StageCore, options: Complete<SheetOptions>, common: CommonProps) {
    super(stage, options, common, options.id);
  }
  protected override ownName(): string {
    return this.options.title;
  }
  content(): HTMLElement | null {
    return this.page?.content() ?? null;
  }
}

function SheetView({ model, children }: ViewProps<SheetModel>): ReactNode {
  const { title, height, centered } = model.options;
  const { metrics } = model.onStage;
  return (
    <Cover model={model} kind="sheet" label={title}>
      <Page
        title={title}
        centered={centered}
        height={height || Math.trunc(metrics.height * (metrics.tiny ? 1 : metrics.round ? 0.86 : 0.76))}
        ref={(handle) => {
          model.page = handle;
        }}
      >
        {children}
      </Page>
    </Cover>
  );
}
export const Sheet = /* @__PURE__ */ define<SheetOptions, SheetHandle, SheetModel>("sheet", SheetModel, SheetView, defaults.sheet);

// --- Beside something --------------------------------------------------------------------------------------------------------------------

export const handleOf = (about: About): Handle | null => ("current" in about ? (about as RefObject<Handle | null>).current : about);

interface Place {
  left: number;
  top: number;
  below: boolean;
  /** Where what it is about has its middle, from the left of what is placed. */
  tip: number;
}

/** Above or below something, inside the screen. */
function besideOf(stage: StageCore, about: About, own: HTMLElement | null, gap: number): Place | null {
  const other = handleOf(about)?.obj();
  if (!stage.root || !other || !own) {
    return null;
  }
  const [root, box, size] = [stage.root.getBoundingClientRect(), other.getBoundingClientRect(), { w: own.offsetWidth, h: own.offsetHeight }];
  const m = { ...stage.metrics, width: root.width || stage.metrics.width, height: root.height || stage.metrics.height };
  const [over, under] = [box.top - root.top - gap - size.h, box.bottom - root.top + gap];
  const below = over < Math.max(m.insetTop, m.round ? stage.px(20) : 2);
  const top = clamp(0, below ? under : over, Math.max(0, m.height - size.h));
  const free = freeWidth(m, top, top + size.h);
  const edge = (m.width - free) / 2 + (m.tiny ? 0 : stage.px(8));
  const middle = box.left - root.left + box.width / 2;
  const left = free < size.w ? (m.width - size.w) / 2 : clamp(edge, middle - size.w / 2, Math.max(edge, m.width - edge - size.w));
  return { left, top, below, tip: clamp(stage.px(24), middle - left, Math.max(0, size.w - stage.px(24))) };
}

/** Where it belongs. Looks again whenever it, or the screen, gets another size. */
function useBeside(stage: StageCore, about: About, own: HTMLElement | null, gap: number): Place | null {
  const [place, setPlace] = useState<Place | null>(null);
  useLayoutEffect(() => {
    const look = () => {
      const next = besideOf(stage, about, own, gap);
      setPlace((now) => (now && next && now.left === next.left && now.top === next.top && now.tip === next.tip && now.below === next.below ? now : next));
    };
    look();
    if (!own || !stage.root || typeof ResizeObserver === "undefined") {
      return;
    }
    const watch = new ResizeObserver(look);
    watch.observe(own);
    watch.observe(stage.root);
    return () => watch.disconnect();
  }, [stage, about, own, gap]);
  return place;
}

class PopoverModel extends OverlayModel<PopoverOptions> implements PopoverHandle {
  readonly of: string;
  #inside: HTMLElement | null = null;

  constructor(stage: StageCore, options: Complete<PopoverOptions>, common: CommonProps) {
    const of = handleOf(options.about)?.id() ?? "";
    super(stage, options, common, `${of}-more`);
    this.of = of;
  }
  inside = (element: HTMLElement | null): void => {
    this.#inside = element;
  };
  content(): HTMLElement | null {
    return this.#inside;
  }
}

function PopoverView({ model, children }: ViewProps<PopoverModel>): ReactNode {
  const [own, setOwn] = useState<HTMLElement | null>(null);
  const stage = model.onStage;
  const place = useBeside(stage, model.options.about, own, stage.px(14));
  return (
    <Cover model={model} kind="popover" label={handleOf(model.options.about)?.label()}>
      <div
        ref={setOwn}
        className="arx-popover-card"
        style={{ width: model.options.width || undefined, left: place?.left, top: place?.top, visibility: own && !place ? "hidden" : undefined }}
      >
        <Card id={`${model.of}-card`}>
          <div className="arx-column" ref={model.inside}>
            {children}
          </div>
        </Card>
      </div>
    </Cover>
  );
}
export const Popover = /* @__PURE__ */ define<PopoverOptions, PopoverHandle, PopoverModel>("popover", PopoverModel, PopoverView, defaults.popover);

// --- Toast -----------------------------------------------------------------------------------------------------------------------------------

/** One is seen at a time. Another one waits for as long as the dial is on it, and only the last of those. */
interface ToastPlace {
  now: ToastModel | null;
  next: ToastModel | null;
}
const places = new WeakMap<StageCore, ToastPlace>();

/** What one without an id and an action is called. */
const NAMELESS = "toast";

class ToastModel extends Control<ToastOptions & ClosedProps> implements ToastHandle {
  /** It was there for as long as it can be read in. */
  due = false;
  /** Another one has the focus, and this comes after it. */
  waiting = false;
  /** How often it was made to say something else, as its time begins again with that. */
  times = 0;
  override isNotice(): boolean {
    return true;
  }
  override liesOver(): boolean {
    return true;
  }

  #place(): ToastPlace {
    const place = places.get(this.onStage) ?? { now: null, next: null };
    places.set(this.onStage, place);
    return place;
  }
  /** Takes the place of the last one, or waits for it. Gives what to do when it goes. */
  enter(): () => void {
    const place = this.#place();
    const { now, next } = place;
    const waits = now !== null && now !== this && now.waits();
    if (waits) {
      place.next = this;
    } else {
      place.now = this;
      place.next = null;
    }
    this.#wait(waits);
    if (!waits && now !== this) {
      now?.go();
    }
    if (next !== this) {
      next?.go();
    }
    return () => {
      if (place.next === this) {
        place.next = null;
      }
      if (place.now === this) {
        const after = place.next;
        place.now = after;
        place.next = null;
        if (after) {
          after.#wait(false);
        }
      }
    };
  }
  #wait(waiting: boolean): void {
    if (waiting !== this.waiting) {
      this.waiting = waiting;
      this.changed();
    }
  }
  protected override says({ text, action }: Complete<ToastOptions & ClosedProps>): readonly string[] {
    return [text, action];
  }
  protected override comeBack(): void {
    this.due = false;
    super.comeBack();
  }
  /** With another action it is the same one, and keeps its id. Only one that had none until now is called after the first. */
  protected override followed(before: Complete<ToastOptions & ClosedProps>, now: Complete<ToastOptions & ClosedProps>): void {
    if (!this.over && !same(this.says(before), this.says(now))) {
      this.due = false;
      this.times++;
      this.notify();
    }
    this.#renamed(before.action);
  }
  #renamed(before: string): void {
    if (!before && this.options.action && this.wanted === NAMELESS) {
      this.onStage.rename(this);
      this.changed();
    }
  }
  /** It says something else from now on, and its time begins again. It keeps its id and the focus. */
  set(options: ToastOptions): void {
    const before = this.options;
    this.options = { ...before, ...(options as Partial<Complete<ToastOptions>>) };
    this.due = false;
    this.times++;
    this.#renamed(before.action);
    if (this.over) {
      this.over = false;
      this.comeBack();
    }
    this.changed();
  }

  /** A pointer can press it also while something is open: it lies over that. */
  override usable(): boolean {
    return this.enabled() && !this.removed && !this.waiting;
  }
  override tapped(stop: number): void {
    if (this.usable()) {
      this.onStage.focus(this, stop); // Not while a page is over the one that it came to, but it can be pressed there too
      if (this.usable()) {
        this.activate();
      }
    }
  }
  /** What can be pressed doesn't go away from under the press: it stays while the dial or a finger is on it. */
  waits(): boolean {
    return this.options.action !== "" && this.enabled() && (this.onStage.hasFocus(this) || this.onStage.underFinger(this));
  }
  goIfDue(): void {
    const place = this.#place();
    if (place.now === this && (this.due || place.next) && !this.waits()) {
      this.go();
    }
  }
  override wants(): string {
    return this.options.id || makeId(this.options.action) || NAMELESS;
  }
  protected override ownName(): string {
    return this.options.action;
  }
  override stops(): number {
    return this.options.action && !this.waiting ? 1 : 0;
  }
  go(): void {
    if (!this.removed) {
      this.over = true;
      this.remove();
      this.options.onClosed?.();
    }
  }
  override activate(): void {
    if (!this.removed) {
      const { times } = this;
      this.tellFirst(this.options.onAction);
      if (times === this.times) {
        this.go(); // Or it has something else to say by now, and has just begun
      }
    }
  }
  override describe(): Affordance[] {
    return this.options.action && !this.waiting ? [this.action()] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => this.activate());
  }
}

function ToastView({ model }: ViewProps<ToastModel>): ReactNode {
  const { text, icon, tone, action, ms } = model.options;
  const layer = useContext(LayerContext);
  useLayoutEffect(() => model.goIfDue()); // It is drawn again when the focus leaves it
  useLayoutEffect(() => model.enter(), [model]);
  const { waiting, times } = model;
  /** The finger that is on it. That it comes up there is the press: after a long one no browser says that it was a click. */
  const finger = useRef<number | null>(null);
  const pressed = useRef(false);
  const lift = (event: PointerEvent<HTMLElement>, meant: boolean) => {
    if (finger.current !== event.pointerId) {
      return;
    }
    finger.current = null;
    const box = event.currentTarget.getBoundingClientRect();
    const there = !box.width || (event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom);
    if (meant && there) {
      pressed.current = true; // The click that comes now is this one
      model.tapped(0);
    }
    model.goIfDue(); // Whatever the finger did, its time may be over
  };
  useLayoutEffect(() => {
    model.due = false;
    if (waiting) {
      return;
    }
    const timer = setTimeout(() => {
      model.due = true;
      model.goIfDue();
    }, ms); // How long it can be read
    return () => clearTimeout(timer);
  }, [model, ms, text, waiting, times]);
  if (!layer || waiting) {
    return null;
  }
  const { metrics } = model.onStage;
  const top = metrics.tiny ? metrics.insetTop : Math.max(model.onStage.px(metrics.round ? 58 : 16), metrics.insetTop + model.onStage.px(8));
  const most = Math.min(freeWidth(metrics, top + model.onStage.px(10), top + model.onStage.px(75)) - model.onStage.px(4), columnOf(metrics));
  return createPortal(
    <div
      {...rootProps(model, 0)}
      className="arx-toast"
      role="status"
      style={{ top, ...vars({ "--most": `${most}px` }) }}
      {...pressProps(model, (event) => {
        if (!action) {
          model.go();
        } else if (event.detail === 0 || !pressed.current) {
          model.tapped(0);
        }
        pressed.current = false;
      })}
      onPointerDown={(event) => {
        pressed.current = false;
        if (action && event.button <= 0 && model.usable()) {
          finger.current = event.pointerId;
        }
      }}
      onPointerUp={(event) => lift(event, true)}
      onPointerCancel={(event) => lift(event, false)}
      onContextMenu={(event) => action && event.preventDefault()}
    >
      {(icon || tone !== "neutral") && (
        <span className="arx-toast-icon" data-arx-tone={tone}>
          <Icon icon={icon ?? iconOf(tone)} size={sizes.icon.small} weight={1.2} />
        </span>
      )}
      <span className="arx-toast-text">{text}</span>
      {action && (
        <button type="button" ref={model.stopRef(0)} disabled={!model.enabled()} aria-label={model.heardName()}>
          {model.labelShown()}
        </button>
      )}
    </div>,
    layer,
  );
}
export const Toast = /* @__PURE__ */ define<ToastOptions, ToastHandle, ToastModel, ClosedProps>("toast", ToastModel, ToastView, { ...defaults.toast, onClosed: null });

// --- Hint -----------------------------------------------------------------------------------------------------------------------------------------

class HintModel extends Shown<HintOptions & ClosedProps> implements HintHandle {
  override isNotice(): boolean {
    return true;
  }
  override liesOver(): boolean {
    return true;
  }
  override wants(): string {
    return "hint";
  }
  protected override ownName(): string {
    return this.options.text;
  }
  protected override says({ text }: Complete<HintOptions & ClosedProps>): readonly string[] {
    return [text];
  }
  go(): void {
    if (!this.removed) {
      this.over = true;
      this.remove();
      this.options.onClosed?.();
    }
  }
}

function HintView({ model }: ViewProps<HintModel>): ReactNode {
  const { about, ms, text } = model.options;
  const layer = useContext(LayerContext);
  const [own, setOwn] = useState<HTMLElement | null>(null);
  const place = useBeside(model.onStage, about, own, model.onStage.metrics.tiny ? 3 : model.onStage.px(16));
  const name = useId();
  useLayoutEffect(() => {
    // Or a screen reader never says it: what it is about has to name it
    const other = handleOf(about);
    const reached = (other instanceof Control ? other.stopElement(0) : null) ?? other?.obj();
    const all = () => (reached?.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((one) => one && one !== name);
    reached?.setAttribute("aria-describedby", [...all(), name].join(" "));
    return () => {
      const rest = all(); // What came meanwhile stays
      if (rest.length) {
        reached?.setAttribute("aria-describedby", rest.join(" "));
      } else {
        reached?.removeAttribute("aria-describedby");
      }
    };
  }, [about, name]);
  useLayoutEffect(() => {
    const timer = setTimeout(() => model.go(), ms); // How long it can be read
    return () => clearTimeout(timer);
  }, [model, ms, text]);
  if (!layer) {
    return null;
  }
  const root = rootProps(model);
  return createPortal(
    <div
      {...root}
      ref={(element) => {
        const leave = root.ref(element);
        setOwn(element);
        return leave;
      }}
      id={name}
      className="arx-hint"
      role="tooltip"
      data-arx-under={place?.below || undefined}
      style={{ left: place?.left, top: place?.top, visibility: own && !place ? "hidden" : undefined, ...vars({ "--tip": place ? `${place.tip}px` : "50%" }) }}
    >
      <span className="arx-line">{model.labelShown()}</span>
    </div>,
    layer,
  );
}
export const Hint = /* @__PURE__ */ define<HintOptions, HintHandle, HintModel, ClosedProps>("hint", HintModel, HintView, { ...defaults.hint, onClosed: null });
