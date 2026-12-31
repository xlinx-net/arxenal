// What can't be undone. None of it is done by one press, or by an `invoke` of another program.
import { type KeyboardEvent, type PointerEvent, type ReactNode, useId, useLayoutEffect, useRef } from "react";
import { type Arrow, Control, idOr, type Touch } from "../core/control.ts";
import type { Reason, ReasonId } from "../core/reasons.ts";
import { type Affordance, type Confirming, makeId, type Operation, type Result } from "../core/semantics.ts";
import { clamp, numberText } from "../core/text.ts";
import type { Complete } from "../core/types.ts";
import {
  type HoldToConfirmHandle,
  type HoldToConfirmOptions,
  type ReadFirstHandle,
  type ReadFirstOptions,
  type SlideToConfirmHandle,
  type SlideToConfirmOptions,
  type Tone,
} from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import type { Moment } from "../core/stage.ts";
import { sizes } from "../generated/metrics.ts";
import { define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { type Extent, extentOf, isTold, NativeRange, ScrollMark, scrollLines, useDrag, useSizes, vars } from "../react/parts.tsx";

/** What all of them share: another program confirms, and a person who did only half of it is told why nothing came of that. */
abstract class Confirmed<O extends { onConfirm?: (() => void) | null }> extends Control<O> {
  abstract readonly how: Confirming;
  #refused: Reason | null = null;

  refused(): Reason | null {
    return this.#refused;
  }
  protected refuse(why: ReasonId): void {
    this.#refused = this.onStage.because(why);
    this.notify();
  }
  protected forgive(): void {
    if (this.#refused) {
      this.#refused = null;
      this.notify();
    }
  }
  override left(): void {
    this.forgive();
  }
  override stopReached(_stop: number): void {
    this.forgive();
  }
  override setEnabled(enabled: boolean, why = ""): void {
    this.forgive();
    super.setEnabled(enabled, why);
  }
  /** A person meant it. */
  protected confirm(): void {
    this.forgive();
    this.tell(this.options.onConfirm);
  }
  override describe(): Affordance[] {
    return [this.action({ confirm: this.how })];
  }
  override perform(_id: string, operation: Operation): Result {
    if (operation.op !== "confirm") {
      return "unsupported";
    }
    this.confirm();
    return "done";
  }
  /** Its label, or what it says in that place. */
  shownWords(): string {
    return this.#refused?.words ?? this.labelShown();
  }
}

/**
 * What is held or slid. Who has only a click can do neither: a screen reader, a voice, a switch. It never does it, and brings a second place for the dial, a button
 * below that says what it will do and has the focus: a click or a press on that is the yes. Going elsewhere, beginning to hold or to slide, back, and whatever covers,
 * hides or disables it take the question away, and no time does. A press that was too short doesn't ask.
 */
abstract class Asking<O extends { onConfirm?: (() => void) | null }> extends Confirmed<O> {
  #asks = false;

  asks(): boolean {
    return this.#asks;
  }
  override stops(): number {
    return this.#asks ? 2 : 1;
  }
  override stopName(stop: number): string {
    return stop ? "yes" : "own";
  }
  /** Its place is gone together with the question, and the dial is on the thing itself then. */
  protected override stopAfter(): number {
    return 0;
  }
  protected onQuestion(): boolean {
    return this.onStage.stopOf(this) === 1;
  }
  override clicked(stop: number): void {
    if (stop === 1) {
      if (this.takeDial(1)) {
        this.activate(1);
      }
      return;
    }
    if (!this.takeDial(0)) {
      return;
    }
    this.#asks = true;
    this.changed();
    this.onStage.turnTo(this, 1);
  }
  takeBack(): void {
    if (this.#asks) {
      this.#asks = false;
      if (this.onQuestion()) {
        this.onStage.shift(this, 0);
      }
      this.notify();
    }
  }
  /** On the question, that is the yes. */
  override activate(stop: number): void {
    if (stop === 1 && this.#asks) {
      this.takeBack();
      this.confirm();
    }
  }
  protected override confirm(): void {
    this.takeBack();
    super.confirm();
  }
  override left(): void {
    super.left();
    this.takeBack();
  }
  override stopReached(stop: number): void {
    super.stopReached(stop);
    if (stop === 0) {
      this.takeBack();
    }
  }
  override goBack(): boolean {
    const asked = this.#asks;
    this.takeBack();
    return asked;
  }
  override shut(): void {
    this.takeBack();
  }
  override interrupted(): void {
    this.takeBack();
  }
}

/** The button that asks. It comes with the focus, so that whoever doesn't see it hears what it is. */
function Question<O extends { onConfirm?: (() => void) | null }>({ model, tone }: { model: Asking<O>; tone: Tone }): ReactNode {
  const { onStage: stage } = model;
  const asks = model.asks();
  useLayoutEffect(() => {
    if (asks) {
      stage.moveDom(model.stopElement(1));
    }
  }, [asks, stage, model]);
  return (
    asks && (
      <button
        ref={model.stopRef(1)}
        type="button"
        className="arx-button arx-look arx-confirm-yes"
        data-arx-variant="solid"
        data-arx-tone={tone}
        data-arx-size="medium"
        data-arx-mark={model.dialMark(1)}
        {...pressProps(model, () => stage.click(model, 1))}
      >
        <span className="arx-line">{stage.word("confirm_it", { label: model.label() || model.nameless("action") })}</span>
      </button>
    )
  );
}

/** What it says besides its name, for who doesn't see it: how it is done, and why nothing came of it. */
const Heard = <O extends { onConfirm?: (() => void) | null }>({ model, id, how }: { model: Confirmed<O>; id: string; how: ReasonId }): ReactNode => (
  <>
    <span id={id} hidden>
      {model.onStage.because(how).words}
    </span>
    <span className="arx-heard" role="status">
      {model.refused()?.words}
    </span>
  </>
);

// --- HoldToConfirm ---------------------------------------------------------------------------------------------------------------

/** How often its ring is drawn, in milliseconds. */
const EACH = 30;
/** More than that between two looks isn't known to have been held. */
const UNSEEN = 50;

class HoldToConfirmModel extends Asking<HoldToConfirmOptions> implements HoldToConfirmHandle {
  readonly how = "hold";
  #share = 0;
  /** When it went down, and when somebody last looked. */
  #since: Moment = { at: 0, told: false };
  #seen = 0;
  /** For how long, by the looks alone. */
  #held = 0;
  /** Ends looking at the clock. null while nobody holds it. */
  #stop: (() => void) | null = null;

  override wants(): string {
    return idOr(this.options.id, this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override heldDown(): boolean {
    return !this.onQuestion();
  }
  share(): number {
    return this.#share;
  }
  /** Where nothing is to move, the ring fills in quarters: how far it is has to be seen all the same. */
  shown(): number {
    return this.onStage.metrics.animate ? this.#share : Math.floor(this.#share * 4) / 4;
  }
  isDown(): boolean {
    return this.#stop !== null;
  }
  /** How long it was held is all that counts here. */
  override pushed(down: boolean): void {
    const now = this.onStage.moment();
    if (down && !this.#stop && this.usable()) {
      this.forgive();
      this.takeBack();
      const { clock } = this.onStage;
      this.#since = now;
      this.#seen = clock.now();
      this.#held = 0;
      this.#stop = clock.every(EACH, () => this.#look());
      this.notify();
    } else if (!down && this.#stop) {
      if (!this.usable()) {
        this.interrupted(); // Whatever ended it wasn't the hand
        return;
      }
      if (this.#share < 1) {
        this.#count(now);
      }
      const over = this.#share >= 1;
      this.interrupted();
      if (!over) {
        this.refuse("hold_longer");
      }
    }
  }
  /** A timer draws the ring. A page that was busy may have missed that the hand let go, so what nobody looked at hardly counts here. */
  #look(): void {
    if (this.usable()) {
      this.#count(null);
    } else {
      this.interrupted(); // Hidden with what it is in, without a word to the stage
    }
  }
  /** Between two moments that somebody saw, it was held for as long as lies between them, whenever the page heard of either. */
  #count(end: Moment | null): void {
    const before = this.#share;
    const now = this.onStage.clock.now();
    this.#held += clamp(0, now - this.#seen, UNSEEN);
    this.#seen = now;
    const held = end?.told && this.#since.told ? end.at - this.#since.at : this.#held;
    this.#share = clamp(before, held / Math.max(1, this.options.ms), 1);
    this.notify();
    if (this.#share >= 1 && before < 1) {
      this.confirm(); // Once. The ring stays full until it is let go of
    }
  }
  override interrupted(): void {
    this.#stop?.();
    this.#stop = null;
    this.byFinger = false;
    super.interrupted();
    if (this.#share) {
      this.#share = 0;
      this.notify();
    }
  }
  /** A press that is over at once is too short. */
  override activate(stop: number): void {
    if (stop === 0) {
      this.refuse("hold_longer");
    } else {
      super.activate(stop);
    }
  }
  /** A finger may still be on it: only a key that is held ends with that. */
  byFinger = false;
  override keysLeft(): void {
    if (!this.byFinger && this.isDown()) {
      this.interrupted();
    }
  }
}

function HoldToConfirmView({ model }: ViewProps<HoldToConfirmModel>): ReactNode {
  const { icon, tone } = model.options;
  const stage = model.onStage;
  const how = useId();
  const finger = useRef<number | null>(null);
  /** The click that comes now has a finger or a mouse to it. */
  const pointed = useRef(false);
  const end = (event: PointerEvent) => {
    if (finger.current === event.pointerId) {
      finger.current = null;
      stage.during(event.timeStamp, () => model.pushed(false));
    }
  };
  const share = model.shown();
  // Without the dial's keys the stage leaves them alone, so they are held here
  const keyed = (event: KeyboardEvent) => {
    if (!stage.keys && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (!event.repeat) {
        stage.during(event.timeStamp, () => model.pushed(event.type === "keydown"));
      }
    }
  };
  return (
    <div {...rootProps(model)} className="arx-confirm">
      <button
        type="button"
        className="arx-button arx-look arx-hold"
        data-arx-variant={stage.skin.one_bit ? "outline" : "soft"}
        data-arx-tone={tone}
        data-arx-size="medium"
        data-arx-mark={model.dialMark(0)}
        ref={model.stopRef(0)}
        disabled={!model.enabled()}
        aria-label={model.label() || undefined}
        aria-describedby={how}
        data-arx-own=""
        // A finger has said it all by coming down and going up
        onClick={() => {
          if (!pointed.current) {
            stage.click(model, 0);
          }
          pointed.current = false;
        }}
        onMouseDown={(event) => event.preventDefault()} // The focus is moved below. Safari would give it to what is around
        onKeyDown={keyed}
        onKeyUp={keyed}
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          pointed.current = !isTold(event);
          if (!pointed.current) {
            return; // A screen reader, which can hold nothing: its click comes next
          }
          // One that was on it before may have gone up elsewhere, without a word
          if (!model.isDown() && event.button <= 0 && model.usable() && stage.focus(model, 0)) {
            finger.current = event.pointerId;
            stage.moveDom(event.currentTarget); // Safari doesn't, and then the focus that goes elsewhere would end this
            stage.during(event.timeStamp, () => model.pushed(true));
            model.byFinger = true;
          }
        }}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
            end(event);
          }
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={end}
      >
        <span className="arx-hold-ring">
          <svg className="arx-drawing" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx={50} cy={50} r={46} />
            {share > 0 && <circle className="arx-hold-share" cx={50} cy={50} r={42.75} pathLength={1} strokeDasharray={`${share} 2`} />}
          </svg>
          <Icon icon={icon ?? "check"} size={24} />
        </span>
        <span className="arx-line arx-confirm-words" aria-hidden="true">
          {model.shownWords()}
        </span>
      </button>
      {share > 0 && <span className="arx-heard" role="progressbar" aria-label={model.label() || undefined} aria-valuenow={Math.round(share * 10) * 10} />}
      <Question model={model} tone={tone} />
      <Heard model={model} id={how} how="hold_longer" />
    </div>
  );
}
export const HoldToConfirm = /* @__PURE__ */ define<HoldToConfirmOptions, HoldToConfirmHandle, HoldToConfirmModel>("hold_to_confirm", HoldToConfirmModel, HoldToConfirmView, defaults.hold_to_confirm);

// --- SlideToConfirm ------------------------------------------------------------------------------------------------------------------

/** From one end to the other. */
const STEPS = 10;

class SlideToConfirmModel extends Asking<SlideToConfirmOptions> implements SlideToConfirmHandle {
  readonly how = "slide";
  /** Of ten. A finger is between them: `shown`. */
  #step = 0;
  shown = 0;
  dragged = false;
  /** It was confirmed by the drag or the turning that is still going on. That is one yes, however far it goes. */
  #done = false;

  override wants(): string {
    return idOr(this.options.id, this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override holds(): boolean {
    return !this.onQuestion();
  }
  override arrow(arrow: Arrow): number {
    return arrow === "right" || arrow === "up" ? 1 : -1;
  }
  at(): number {
    return this.#step / STEPS;
  }
  put(at: number): void {
    this.shown = clamp(0, at, 1);
    this.#step = Math.floor(this.shown * STEPS + 0.001); // Only the end is the end
    this.notify();
  }
  override taken(): void {
    this.forgive();
    this.takeBack();
    this.#done &&= this.onStage.isAlone(this);
  }
  override turned(steps: number): void {
    this.#done &&= steps > 0;
    if (this.#done) {
      return;
    }
    this.forgive();
    this.put(clamp(0, this.#step + steps, STEPS) / STEPS);
    if (this.#step === STEPS) {
      this.#arrive();
    }
  }
  /** Its end is the yes. It lets go, unless there is nothing else for the dial. */
  #arrive(): void {
    this.#done = true;
    this.dragged = false;
    this.put(0);
    if (this.held() && !this.onStage.isAlone(this)) {
      this.onStage.letGo();
    }
    this.confirm();
  }
  /** It was let go of before its end. */
  #giveUp(): void {
    this.put(0);
    this.refuse("slide_further");
  }
  override nextPart(): boolean {
    if (!this.#done) {
      this.#giveUp();
    }
    this.#done = false;
    return false;
  }
  /** Not held any more, and without a press, such as by back() or a tap beside it: nobody said that it should be done. */
  override setPart(): void {
    if (!this.dragged && this.shown) {
      this.put(0);
    }
  }
  override interrupted(): void {
    this.dragged = false;
    this.setPart();
    super.interrupted();
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag") {
      this.#done = false;
    } else if (this.#done) {
      return true;
    }
    if (touch.phase === "drag" && (this.dragged || Math.abs(touch.dx) >= Math.abs(touch.dy))) {
      if (!this.dragged) {
        this.forgive();
        this.takeBack();
        if (!this.takeDial()) {
          return true;
        }
        this.dragged = true;
      }
      const box = this.stopElement(0)?.parentElement?.getBoundingClientRect();
      this.put(touch.dx / Math.max(1, (box?.width ?? 0) - (box?.height ?? 0)));
      if (this.#step === STEPS) {
        this.#arrive();
      }
      return true;
    }
    if (this.dragged && touch.phase !== "drag") {
      this.dragged = false;
      if (touch.phase === "up") {
        this.#giveUp();
      } else {
        this.setPart();
      }
    }
    return false;
  }
  override tapped(): void {
    if (this.usable() && this.takeDial()) {
      this.refuse("slide_further");
    }
  }
}

function SlideToConfirmView({ model }: ViewProps<SlideToConfirmModel>): ReactNode {
  const { icon, tone } = model.options;
  const stage = model.onStage;
  const how = useId();
  const drag = useDrag(model);
  const root = rootProps(model);
  /** The click that comes now is a screen reader's. */
  const told = useRef(false);
  return (
    <div {...root} className="arx-confirm" style={{ ...root.style, ...vars({ "--at": model.shown }) }}>
      <div
        className="arx-slide arx-look"
        data-arx-flat=""
        data-arx-variant={stage.skin.one_bit ? "outline" : "soft"}
        data-arx-tone={tone}
        data-arx-mark={model.dialMark(0)}
        data-arx-gliding={model.dragged ? undefined : ""}
        {...pressProps(model, (event) => (event.detail === 0 || told.current ? stage.click(model, 0) : model.tapped()))}
        {...drag}
        onPointerDownCapture={(event) => {
          told.current = isTold(event);
        }}
      >
        {/* In what is left of the way, and gone as the handle comes */}
        <span className="arx-line arx-confirm-words" aria-hidden="true" data-arx-hush={(model.shown > 0.5 && !model.refused()) || undefined}>
          {model.shownWords()}
        </span>
        <span className="arx-slide-handle arx-look" data-arx-flat="" data-arx-variant="solid" data-arx-tone={model.enabled() ? tone : "neutral"}>
          <Icon icon={icon ?? "chevron_right"} weight={1.2} />
        </span>
        <NativeRange
          model={model}
          label={model.label()}
          value={Math.round(model.at() * STEPS)}
          min={0}
          max={STEPS}
          step={1}
          text={numberText(model.at() * 100, 1, "%")}
          about={how}
          onSet={(step) => {
            if (stage.focus(model, 0, true)) {
              model.turned(step - Math.round(model.at() * STEPS));
            }
          }}
        />
      </div>
      <Question model={model} tone={tone} />
      <Heard model={model} id={how} how="slide_further" />
    </div>
  );
}
export const SlideToConfirm = /* @__PURE__ */ define<SlideToConfirmOptions, SlideToConfirmHandle, SlideToConfirmModel>("slide_to_confirm", SlideToConfirmModel, SlideToConfirmView, defaults.slide_to_confirm);

// --- ReadFirst ---------------------------------------------------------------------------------------------------------------------------

class ReadFirstModel extends Confirmed<ReadFirstOptions> implements ReadFirstHandle {
  readonly how = "read";
  /** What scrolls. */
  box: HTMLElement | null = null;
  extent: Extent | null = null;
  #read = false;
  #another = false;

  override wants(): string {
    return this.options.id || makeId(this.options.title) || makeId(this.options.button);
  }
  protected override ownName(): string {
    return this.options.button;
  }
  override stops(): number {
    return 2;
  }
  override holds(): boolean {
    return this.onStage.stopOf(this) !== 1;
  }
  isRead(): boolean {
    return this.#read;
  }
  /** One that is made anew in the place of another is another thing to read as well, also with the same id. */
  override came(): void {
    this.onStage.renew(this);
  }
  setText(title: string, text: string): void {
    if (title !== this.options.title || text !== this.options.text) {
      Object.assign(this.options, { title, text });
      this.#renewed();
    }
  }
  /** Who was shown the other text agreed to that one. */
  #renewed(): void {
    this.#read = false;
    if (this.box) {
      this.box.scrollTop = 0;
    }
    this.forgive();
    this.onStage.renew(this);
    this.changed();
  }
  protected override takes(key: keyof ReadFirstOptions, value: Complete<ReadFirstOptions>[keyof ReadFirstOptions]): boolean {
    if ((key !== "title" && key !== "text") || value === this.options[key]) {
      return false;
    }
    this.options[key] = value as string;
    this.#another = true;
    return true;
  }
  protected override tookOver(): void {
    if (this.#another) {
      this.#another = false;
      this.#renewed();
    }
  }
  /** Whether its end is in view. Without a size nobody can see it yet. */
  see = (): void => {
    const { box } = this;
    if (!box?.clientHeight) {
      return;
    }
    const before = this.extent;
    this.extent = extentOf(box);
    if (!this.#read && box.scrollTop + box.clientHeight >= box.scrollHeight - 2) {
      this.#read = true;
      this.forgive();
      this.changed();
    } else if (before?.from !== this.extent?.from || before?.share !== this.extent?.share) {
      this.notify();
    }
  };
  override turned(steps: number): void {
    this.forgive();
    scrollLines(this.box, steps, this.onStage.px(sizes.text.small * 1.4));
    this.see();
  }
  override activate(stop: number): void {
    if (stop !== 1) {
      return;
    }
    if (this.#read) {
      this.confirm();
    } else {
      this.refuse("read_it_first");
    }
  }
  override tapped(stop: number): void {
    if (this.usable() && this.takeDial(stop, stop === 0)) {
      this.activate(stop);
    }
  }
  /** To others, all of the text: who confirms says that a person had it before them. */
  override describe(): Affordance[] {
    return [this.action({ confirm: this.how, readFirst: this.onStage.sentences(this.options.title, this.options.text) })];
  }
}

function ReadFirstView({ model }: ViewProps<ReadFirstModel>): ReactNode {
  const { title, text, tone, height } = model.options;
  const stage = model.onStage;
  const [how, name] = [useId(), useId()];
  const read = model.isRead();
  useLayoutEffect(model.see);
  useSizes(model.see, () => [model.box, model.box?.firstElementChild ?? null]);
  return (
    <div {...rootProps(model)} className="arx-confirm arx-read" style={{ ...rootProps(model).style, ...vars({ "--most": `${height || Math.trunc(stage.metrics.height / 3)}px` }) }}>
      <div className="arx-read-card arx-card" data-arx-ground="surface" data-arx-mark={model.dialMark(0)} {...pressProps(model, () => model.tapped(0))}>
        {title && (
          <span id={name} className="arx-line">
            {title}
          </span>
        )}
        <div className="arx-read-in">
        <div
          className="arx-read-text"
          role="region"
          aria-labelledby={title ? name : undefined}
          aria-label={title ? undefined : model.label()}
          tabIndex={model.enabled() ? 0 : -1}
          ref={(element) => {
            const leave = model.stopRef(0)(element);
            model.box = element;
            return () => {
              model.box = null;
              leave();
            };
          }}
          onScroll={model.see}
        >
          <p>{text}</p>
        </div>
        <ScrollMark extent={model.extent} />
        </div>
      </div>
      <button
        type="button"
        className="arx-button arx-look"
        data-arx-size="medium"
        data-arx-variant={read ? "solid" : "outline"}
        data-arx-tone={tone}
        data-arx-quiet={!read || undefined}
        data-arx-mark={model.dialMark(1)}
        ref={model.stopRef(1)}
        disabled={!model.enabled()}
        aria-disabled={!read || undefined}
        aria-label={model.label() || undefined}
        aria-describedby={read ? undefined : how}
        {...pressProps(model, () => model.tapped(1))}
      >
        <span className="arx-line arx-confirm-words">{model.shownWords()}</span>
      </button>
      <Heard model={model} id={how} how="read_it_first" />
    </div>
  );
}
export const ReadFirst = /* @__PURE__ */ define<ReadFirstOptions, ReadFirstHandle, ReadFirstModel>("read_first", ReadFirstModel, ReadFirstView, defaults.read_first);
