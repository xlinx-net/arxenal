// Words that go by while they are too long for their place. Where they are follows from a clock, and nothing follows from where they are.
import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { Shown } from "../core/control.ts";
import type { MarqueeHandle, MarqueeOptions } from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import { define, rootProps, type ViewProps } from "../react/define.tsx";
import { useSizes } from "../react/parts.tsx";

/** How long they rest where they begin, in milliseconds. */
const REST = 2000;
/** How often they are drawn somewhere else, in milliseconds. Not how fast they are: a page that is busy draws them less often, and where they are by then. */
const LOOKS = 16;

/**
 * How many pixels words have gone to the left, so many milliseconds after they began: `gone_by` in ../catalogue/cases/motion.json. They rest, go until the next copy of them, which is
 * `gap` behind, is where they were, and begin again. `each`: pixels in a second.
 */
export function goneBy(after: number, words: number, gap: number, each: number): number {
  const way = words + gap;
  if (!(after > 0) || !(way > 0) || !(each > 0)) {
    return 0;
  }
  const now = (after % (REST + Math.ceil((way * 1000) / each))) - REST;
  return now <= 0 ? 0 : Math.floor((now * each) / 1000);
}

class MarqueeModel extends Shown<MarqueeOptions> implements MarqueeHandle {
  /** When they began, by the clock. Null while they stand still. */
  #since: number | null = null;
  #gone = 0;
  #text = this.options.text;
  /** How wide the words and their place are, in pixels. */
  #words = 0;
  #room = 0;
  /** Moves what is drawn, without all of it being drawn again. */
  move: ((gone: number) => void) | null = null;

  override wants(): string {
    return "marquee";
  }
  /** Others get nothing of it. */
  protected override onlyShown(): boolean {
    return true;
  }
  protected override tookOver(): void {
    if (this.options.text !== this.#text) {
      this.#begin();
    }
  }
  protected override followed(): void {
    this.step();
  }
  #begin(): void {
    this.#text = this.options.text;
    this.#since = null;
    this.#go(0);
  }
  #go(gone: number): void {
    if (gone !== this.#gone) {
      this.#gone = gone;
      this.move?.(gone);
    }
  }
  reads(): string {
    return this.options.text;
  }
  setText(text: string): void {
    if (text !== this.options.text) {
      this.options.text = text;
      this.#begin();
      this.notify();
    }
  }
  setMoves(moves: boolean): void {
    this.options.moves = moves;
    this.step();
    this.notify();
  }
  /** From the page, once it has drawn them. */
  measured(words: number, room: number): void {
    if (words !== this.#words || room !== this.#room) {
      [this.#words, this.#room] = [words, room];
      this.notify();
    }
  }
  wide(): number {
    return this.#words;
  }
  isMoving(): boolean {
    const { skin, metrics } = this.onStage;
    return this.options.moves && metrics.animate && skin.motion.normal > 0 && this.#room > 0 && this.#words > this.#room;
  }
  gone(): number {
    return this.#gone;
  }
  /** Between the end of the words and their next beginning. */
  gap(): number {
    return this.onStage.metrics.tiny ? 12 : Math.round(this.onStage.px(60));
  }
  #speed(): number {
    return this.options.speed > 0 ? this.options.speed : this.onStage.metrics.tiny ? 20 : Math.max(1, Math.round(this.onStage.px(60)));
  }
  /** Looks at the clock, and puts them where they are by then. */
  step(): void {
    const { at, clock } = this.options;
    const now = at ?? clock?.() ?? this.onStage.clock.now();
    if (!this.isMoving() || !Number.isFinite(now)) {
      this.#since = null;
      this.#go(0);
    } else if (this.#since === null || now < this.#since) {
      this.#since = now; // Another clock, or one that began again
      this.#go(0);
    } else {
      this.#go(goneBy(now - this.#since, this.#words, this.gap(), this.#speed()));
    }
  }
}

const to = (gone: number) => `translateX(${-gone}px)`;

function MarqueeView({ model }: ViewProps<MarqueeModel>): ReactNode {
  const { text, muted, title, align, at } = model.options;
  const [all, way] = [useRef<HTMLSpanElement>(null), useRef<HTMLSpanElement>(null)];
  const moving = model.isMoving();
  const { clock } = model.onStage;
  const look = () => model.measured(all.current?.offsetWidth ?? 0, model.element?.clientWidth ?? 0);
  useLayoutEffect(() => {
    look();
    model.move = (gone) => {
      if (way.current) {
        way.current.style.transform = to(gone);
      }
    };
    model.step();
  });
  useSizes(look, () => [model.element, all.current]);
  const looks = moving && at === null;
  useEffect(() => (looks ? clock.every(LOOKS, () => model.step()) : undefined), [model, looks, clock]);
  const root = rootProps(model);
  return (
    <div {...root} className="arx-marquee" data-arx-title={title || undefined} data-arx-muted={muted || undefined} style={{ ...root.style, textAlign: align }}>
      {/* All of them, once, for who doesn't see them. By this it is known how long they are, too */}
      <span className="arx-heard arx-marquee-all" ref={all}>
        {text}
      </span>
      {moving ? (
        <span className="arx-marquee-way" aria-hidden="true" ref={way} style={{ transform: to(model.gone()) }}>
          <span>{text}</span>
          <span style={{ left: model.wide() + model.gap() }}>{text}</span>
        </span>
      ) : (
        <span className="arx-line arx-marquee-still" aria-hidden="true">
          {text}
        </span>
      )}
    </div>
  );
}
export const Marquee = /* @__PURE__ */ define<MarqueeOptions, MarqueeHandle, MarqueeModel>("marquee", MarqueeModel, MarqueeView, defaults.marquee);
