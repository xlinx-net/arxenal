import { memo, type MouseEvent, type ReactNode, useId, useLayoutEffect, useRef } from "react";
import * as colour from "../colour.ts";
import { isElement } from "../core/dom.ts";
import { type Arrow, Control, idOr, type Said, type Touch } from "../core/control.ts";
import type { Reason } from "../core/reasons.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import { movedTo, turnedBy } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { around, clamp, UNKNOWN } from "../core/text.ts";
import { type Has, There } from "../core/there.ts";
import type { CommonProps, Complete, Width } from "../core/types.ts";
import type { WordId } from "../core/words.ts";
import {
  type AlphaSliderHandle,
  type AlphaSliderOptions,
  type ChannelsHandle,
  type ChannelsOptions,
  type ColorPickerHandle,
  type ColorPickerOptions,
  type ColorWellHandle,
  type ColorWellOptions,
  type Swatch as SwatchOption,
  type SwatchesHandle,
  type SwatchesOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { arcPath, Icon } from "../react/Icon.tsx";
import { OpenerContext, useOpenIn } from "../react/Overlay.tsx";
import { NativeRange, PartMark, polar, useDrag, vars } from "../react/parts.tsx";
import { Button } from "./controls.tsx";
import { Sheet } from "./overlay.tsx";
import { across } from "./values.tsx";

// --- How colours are drawn -------------------------------------------------------------------------------------------------

/** The light one of the chequers behind what can be seen through. */
const CHEQUER = 0xf2f2f2;
/** What is about in the middle of both, for words on them. */
const CHEQUERS = 0xcccccc;
const HUES = [0xff0000, 0xffff00, 0x00ff00, 0x00ffff, 0x0000ff, 0xff00ff, 0xff0000].map(colour.rgbText);
const seen = (rgba: number) => colour.rgbText(colour.over(rgba, CHEQUER));

/** A colour as something to look at. With one bit it is written into it. */
export function Swatch({ rgba, bit, words = bit, share }: { rgba: number; bit: boolean; words?: boolean; share?: boolean }): ReactNode {
  return (
    <span className="arx-swatch" aria-hidden="true" data-arx-clear={colour.alphaOf(rgba) < 255 || undefined} data-arx-share={share || undefined} style={vars({ "--color": colour.rgbaText(rgba), "--much": colour.alphaOf(rgba) / 255 })}>
      {words && <span>{colour.shortText(rgba)}</span>}
    </span>
  );
}

interface BandProps {
  /** At equal distances, from the left or from below. */
  colors: readonly string[];
  /** It begins with nothing, over chequers. */
  clear?: boolean;
  hues?: boolean;
  upright?: boolean;
  /** Where its handle is, and what that is filled with. */
  at: number;
  fill: string;
  held?: boolean;
  /** It can't be changed now, while others can. */
  off?: boolean;
  part: number;
  /** A mark that somebody else gave it. */
  children?: ReactNode;
}

/** A track of colours with a handle on it. */
function Band({ colors, clear = false, hues = false, upright = false, at, fill, held = false, off = false, part, children }: BandProps): ReactNode {
  const stops = colors.map((color, i) => `${color} calc(var(--end) + (100% - 2 * var(--end)) * ${i / Math.max(1, colors.length - 1)})`);
  return (
    <span
      className="arx-band"
      data-band={part}
      data-arx-clear={clear || undefined}
      data-arx-hues={hues || undefined}
      data-arx-upright={upright || undefined}
      style={vars({ "--band": `linear-gradient(to ${upright ? "top" : "right"}, ${stops.join(", ")})`, "--at": at, "--fill": fill })}
    >
      <span className="arx-handle" data-arx-held={held || undefined} data-arx-off={off || undefined} />
      {children}
    </span>
  );
}

/** Where the colours of a gradient are along it, as CSS. `end`: how far they stay from its ends. */
export const alongBand = (stops: readonly { at: number; rgba: number }[], end: string): string => stops.map(({ at, rgba }) => `${colour.rgbaText(rgba)} calc(${end} + (100% - 2 * ${end}) * ${at})`).join(", ");

/** The share of a band that is under a finger. */
function shareOf(stage: StageCore, band: Element | null | undefined, x: number, y: number): number | null {
  const box = band?.getBoundingClientRect();
  if (!box?.width || !box.height) {
    return null;
  }
  const upright = box.height > box.width;
  const thick = Math.min(box.width, box.height) / 2;
  const end = stage.skin.control_round >= 30 ? thick : Math.min(stage.px(3), thick);
  const [along, all] = upright ? [box.bottom - y, box.height] : [x - box.left, box.width];
  return clamp(0, (along - end) / Math.max(1, all - 2 * end), 1);
}

const bandOf = (element: HTMLElement | null, part: number) => element?.querySelector(`[data-band="${part}"]`);
const partAt = (event: MouseEvent): number => {
  const row = isElement(event.target) ? event.target.closest<HTMLElement>("[data-row]") : null;
  return row ? Number(row.dataset.row) : -1;
};
/** Which of several things below each other is at this height, or -1. */
function rowAt(element: HTMLElement | null, x: number, y: number, by = 0): number {
  for (const row of element?.querySelectorAll<HTMLElement>("[data-row]") ?? []) {
    const box = row.getBoundingClientRect();
    if (x >= box.left - by && x <= box.right + by && y >= box.top - by && y <= box.bottom + by) {
      return Number(row.dataset.row);
    }
  }
  return -1;
}

const upOrRight = (arrow: Arrow): number => (arrow === "right" || arrow === "up" ? 1 : -1);

/** A text with a colour, as a component that has an alpha channel or not takes it. */
function readColour(text: string, alpha: boolean): number | null {
  const found = colour.parse(text);
  return found && (alpha || !colour.hasAlpha(found.form)) ? found.rgba : null;
}
const writeColour = (rgba: number, alpha: boolean) => (alpha ? colour.rgbaText(rgba) : colour.rgbText(colour.rgbOf(rgba)));

// --- ColorPicker -----------------------------------------------------------------------------------------------------------------

/** The colour of a hue, and how light it is: 0 is black, 50 the pure colour, 100 white. */
export const colorOf = (hue: number, light: number): string => numberOf(colour.fromHsl({ h: hue, s: 1, l: clamp(0, light, 100) / 100 }));
/** A colour as the kit's options have it: in capitals. As a text that a person reads or writes it is in small letters. */
const numberOf = (rgb: number) => colour.rgbText(rgb).toUpperCase();

/** A part of a colour, for others. Its id is always the same, whatever it is called. */
type Channel = "red" | "green" | "blue" | "hue" | "saturation" | "value" | "light" | "alpha";
/** What each is called by itself, after a label, and in one letter. */
const channelWords: Readonly<Record<Channel, readonly [alone: WordId, after: WordId, letter: WordId]>> = {
  red: ["red", "part_red", "red_letter"],
  green: ["green", "part_green", "green_letter"],
  blue: ["blue", "part_blue", "blue_letter"],
  hue: ["hue", "part_hue", "hue_letter"],
  saturation: ["saturation", "part_saturation", "saturation_letter"],
  value: ["color_value", "part_color_value", "color_value_letter"],
  light: ["lightness", "part_lightness", "lightness_letter"],
  alpha: ["alpha", "part_alpha", "alpha_letter"],
};
const letterOf = <O extends object>(model: Control<O>, channel: Channel) => model.letterFor(channel, model.onStage.word(channelWords[channel][2]));
const partOf = <O extends object>(model: Control<O>, label: string, channel: Channel) => model.onStage.word("label_and_part", { label, part: model.heardPart(channel, model.onStage.word(channelWords[channel][1])) });

/** What it asks for. `third` is how light it is, or for the square the value. */
type What = "hue" | "saturation" | "third" | "alpha";
const finite = (value: number) => (Number.isFinite(value) ? value : 0);
const percent = (value: number) => clamp(0, finite(value), 100);

interface Parts {
  hue: number;
  saturation: number;
  light: number;
  alpha: number;
}

/**
 * How far from the middle of a ring everything is, in units, for one that is so wide. The handle is wider than the ring of hues, and wider still with the line around it, and
 * all of that has room in here: beyond the component's own edges a stage or a page may cut it off.
 */
function ringOf(size: number) {
  const less = Math.min(1, size / 280); // A small one has less between its parts as well
  const middle = size / 2;
  const wide = size / 11;
  const thumb = wide * 0.62;
  const hues = middle - thumb - 8 * less - 1.5; // And half of that line
  const outer = hues + wide / 2;
  const inner = outer - wide - 28 * less;
  // How wide the arcs are doesn't get smaller, or they couldn't be taken hold of. What is in the middle begins 40 further in than they end
  const thin = 12;
  return { less, middle, wide, thumb, hues, outer, inner, thin, core: Math.max(0, inner - thin - 40 * less) };
}

class ColorPickerModel extends Control<ColorPickerOptions> implements ColorPickerHandle {
  /** The square is of HSV, all else of HSL. As fine as the app gave them. A person sets whole ones. */
  #hue = 0;
  #saturation = 100;
  #third = 50;
  /** 0 to 255 */
  #alpha = 255;
  #part = 0;
  /** What a finger has, by its number. -1 is nothing, and null not decided yet. */
  #grip: number | null = null;
  /** Of a square: black and white are the same with any saturation of HSL, so what the app said is kept beside them. */
  #kept = { saturation: -1, third: -1, was: 0 };

  constructor(stage: StageCore, options: Complete<ColorPickerOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#putHsl(options.hue, options.saturation < 0 ? 100 : options.saturation, options.light);
    this.#alpha = options.alpha < 0 ? 255 : colour.alphaAt(options.alpha);
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "color");
  }
  override suffixes(): readonly string[] {
    return ["-hue", "-saturation", "-light", "-value", "-alpha"];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return 1;
  }
  override canUse(): boolean {
    return this.parts().some((what) => this.isFree(what));
  }
  override holds(): boolean {
    return this.canUse();
  }
  /** Whether this part can be changed now, if any can. */
  isFree(what: What): boolean {
    return !this.off(this.channelOf(what));
  }
  protected override partInHand(): string {
    return this.channelOf(this.parts()[this.part()] ?? "hue");
  }
  override arrow(arrow: Arrow): number {
    return upOrRight(arrow);
  }
  isSquare(): boolean {
    return this.options.layout === "square";
  }
  /** Only a hue and how light it is, as a lamp has. */
  isLamp(): boolean {
    return this.parts().length === 2;
  }
  parts(): What[] {
    const { layout, saturation, alpha } = this.options;
    return ["hue", ...(layout !== "ring" || saturation >= 0 ? (["saturation"] as const) : []), "third", ...(alpha >= 0 ? (["alpha"] as const) : [])];
  }
  /** The next one from there on that can be changed, or -1. */
  #freeFrom(part: number): number {
    return this.parts().findIndex((what, i) => i >= part && this.isFree(what));
  }
  override part(): number {
    const at = Math.min(this.#part, this.parts().length - 1);
    const next = this.#freeFrom(at);
    return next >= 0 ? next : Math.max(0, this.#freeFrom(0));
  }
  override setPart(part: number): void {
    if (part !== this.#part) {
      this.#part = part;
      this.notify();
    }
  }
  override nextPart(): boolean {
    this.#part = Math.max(0, this.#freeFrom(this.part() + 1));
    return this.#part > 0;
  }
  channelOf(what: What): Channel {
    return what === "third" ? (this.isSquare() ? "value" : "light") : what;
  }
  /** As it is written, or nothing. */
  nameOf(what: What): string {
    const channel = this.channelOf(what);
    return this.writtenPart(channel, this.onStage.word(channelWords[channel][0]));
  }
  letterOf(what: What): string {
    return letterOf(this, this.channelOf(what));
  }
  /** Of one of its parts, for others. */
  called(what: What): string {
    const [label, channel] = [this.label(), this.channelOf(what)];
    return label ? partOf(this, label, channel) : this.heardPart(channel, this.onStage.word(channelWords[channel][0]));
  }

  #putHsl(hue: number, saturation: number, light: number): void {
    this.#hue = around(finite(hue), 360);
    this.#saturation = percent(saturation);
    this.#third = percent(light);
    if (this.isSquare()) {
      const half = this.#third / 100;
      const reach = (this.#saturation / 100) * Math.min(half, 1 - half);
      const value = half + reach;
      const wanted = this.#saturation;
      this.#saturation = value > 0 ? (200 * reach) / value : 0;
      this.#third = 100 * value;
      this.#kept = { saturation: this.#saturation, third: this.#third, was: wanted };
    }
  }
  hue(): number {
    return this.isLamp() ? this.#hue : around(Math.round(this.#hue), 360);
  }
  /** Of HSL, in every layout. */
  saturation(): number {
    if (!this.isSquare()) {
      return Math.round(this.#saturation);
    }
    if (this.#saturation === this.#kept.saturation && this.#third === this.#kept.third) {
      return Math.round(this.#kept.was);
    }
    const value = this.#third / 100;
    const light = value * (1 - this.#saturation / 200);
    const room = Math.min(light, 1 - light);
    return room > 0 ? Math.round((100 * (value - light)) / room) : 0;
  }
  light(): number {
    return this.isLamp() ? this.#third : Math.round(this.isSquare() ? this.#third * (1 - this.#saturation / 200) : this.#third);
  }
  /** In percent. */
  alpha(): number {
    return colour.percentOf(this.#alpha);
  }
  valueIn(what: What): number {
    switch (what) {
      case "hue":
        return around(Math.round(this.#hue), 360);
      case "alpha":
        return this.alpha();
      case "saturation":
        return Math.round(this.#saturation);
      case "third":
        return Math.round(this.#third);
    }
  }
  /** The colour if one of its parts were another. */
  with(what: What, value: number): number {
    const h = what === "hue" ? value : this.#hue;
    const s = (what === "saturation" ? value : this.#saturation) / 100;
    const x = (what === "third" ? value : this.#third) / 100;
    return this.isSquare() ? colour.fromHsv({ h, s, v: x }) : colour.fromHsl({ h, s, l: x });
  }
  rgba(): number {
    return colour.withAlpha(this.with("alpha", 0), this.#alpha);
  }
  color(): string {
    return numberOf(colour.rgbOf(this.rgba()));
  }
  colorOf(hue: number, light: number): string {
    return colorOf(hue, light);
  }
  set(hue: number, light: number): void {
    if (this.#held().length) {
      this.#say({ hue, light });
      return;
    }
    this.#putHsl(hue, this.saturation(), light);
    this.changed();
  }
  setRgba(rgba: number): void {
    const held = this.#held();
    for (const what of held) {
      this.waitsFor(this.channelOf(what), () => this.setRgba(rgba));
    }
    if (rgba === this.rgba()) {
      return; // It may be written with a hue that a grey doesn't have
    }
    const now = this.#read(rgba);
    if (held.length && this.#saysNothingElse(rgba, now, held)) {
      return;
    }
    this.#be(now, held);
    this.changed();
  }
  /** What the parts of this colour are. */
  #read(rgba: number): Record<What, number> {
    const rgb = colour.rgbOf(rgba);
    const alpha = this.options.alpha < 0 ? 255 : colour.alphaOf(rgba);
    if (this.isSquare()) {
      const { h, s, v } = colour.toHsv(rgb);
      return { hue: h, saturation: 100 * s, third: 100 * v, alpha };
    }
    const { h, s, l } = colour.toHsl(rgb);
    const lamp = this.options.layout === "ring" && this.options.saturation < 0;
    return lamp ? { hue: around(Math.round(h), 360), saturation: 100, third: Math.round(100 * l), alpha } : { hue: h, saturation: 100 * s, third: 100 * l, alpha };
  }
  #be(now: Record<What, number>, but: readonly What[] = []): void {
    this.#hue = but.includes("hue") ? this.#hue : now.hue;
    this.#saturation = but.includes("saturation") ? this.#saturation : now.saturation;
    this.#third = but.includes("third") ? this.#third : now.third;
    this.#alpha = but.includes("alpha") ? this.#alpha : now.alpha;
  }
  /** What a finger has. In the square that is two at once. */
  #held(): What[] {
    return this.parts().filter((what) => this.hasFinger(this.channelOf(what)));
  }
  /**
   * One colour is the value of all parts. If it is the same as now but for what a finger has, it says nothing new of the others: it may be what the app was told a moment ago,
   * and read from a colour these would come out a little different.
   */
  #saysNothingElse(rgba: number, read: Record<What, number>, held: readonly What[]): boolean {
    const rgb = colour.rgbOf(rgba);
    const [what = "hue"] = held;
    if (what === "alpha") {
      return rgb === colour.rgbOf(this.rgba());
    }
    if (this.options.alpha >= 0 && colour.alphaOf(rgba) !== this.#alpha) {
      return false;
    }
    if (held.length > 1) {
      const same = colour.fromHsv({ h: this.#hue, s: read.saturation / 100, v: read.third / 100 }); // Whether it is of this hue
      return [16, 8, 0].every((shift) => Math.abs(((same >> shift) & 255) - ((rgb >> shift) & 255)) <= 2);
    }
    return Array.from({ length: what === "hue" ? 360 : 101 }, (_, i) => i).some((i) => this.with(what, i) === rgb);
  }
  #now(): Parts {
    return { hue: this.hue(), saturation: this.saturation(), light: this.light(), alpha: this.alpha() };
  }
  /** Its parts only make a colour together, so they are taken together. */
  protected override takes(key: keyof ColorPickerOptions, value: Complete<ColorPickerOptions>[keyof ColorPickerOptions]): boolean {
    if (key === "hue" || key === "light") {
      return true;
    }
    if (key === "saturation" || key === "alpha") {
      const asks = this.parts().length;
      this.options[key] = value as number;
      if (this.parts().length !== asks) {
        this.changed();
      }
      return true;
    }
    if (key === "layout") {
      const now = this.rgba();
      this.options.layout = value as ColorPickerOptions["layout"] & string;
      this.#be(this.#read(now)); // The same colour, by other parts
      this.changed();
      return true;
    }
    return false;
  }
  protected override tookOver(next: Complete<ColorPickerOptions>, said: Said): void {
    this.#say(Object.fromEntries((["hue", "saturation", "light", "alpha"] as const).filter((one) => said[one]).map((one) => [one, next[one]])));
  }
  /** What the app says of some of them. What a finger has goes by the finger, and what this says of it waits. */
  #say(all: Partial<Parts>): void {
    const held = this.#held();
    const optionOf = (what: What) => (what === "third" ? "light" : what);
    const waiting = held.map(optionOf).filter((one) => all[one] !== undefined);
    const rest = Object.fromEntries(waiting.map((one) => [one, all[one]]));
    for (const what of held.filter((one) => waiting.includes(optionOf(one)))) {
      this.waitsFor(this.channelOf(what), () => this.#say(rest));
    }
    const next = Object.fromEntries(Object.entries(all).filter(([one]) => !waiting.includes(one as keyof Parts))) as Partial<Parts>;
    const now = this.#now();
    const { saturation = -1, alpha = -1 } = next;
    const to: Parts = {
      hue: next.hue === undefined ? now.hue : around(finite(next.hue), 360),
      saturation: saturation >= 0 ? percent(saturation) : this.options.saturation < 0 && this.options.layout === "ring" ? 100 : now.saturation,
      light: next.light === undefined ? now.light : percent(next.light),
      alpha: alpha >= 0 ? Math.round(percent(alpha)) : this.options.alpha < 0 ? 100 : now.alpha,
    };
    if (to.alpha !== now.alpha) {
      this.#alpha = colour.alphaAt(to.alpha);
      this.changed();
    }
    // What it says is a whole number, but it may be finer. So the same said again changes nothing
    const near = (a: number, b: number) => (this.isLamp() ? a === b : Math.round(a) === b);
    if (!near(to.hue, now.hue) || !near(to.saturation, now.saturation) || !near(to.light, now.light)) {
      const before = [this.#hue, this.#saturation, this.#third];
      if (held.includes("third") && this.isSquare()) {
        this.#hue = to.hue; // The rest would only be rounded by it
      } else {
        this.#putHsl(to.hue, to.saturation, to.light);
      }
      if ([this.#hue, this.#saturation, this.#third].some((one, i) => one !== before[i])) {
        this.changed(); // Black is black, whatever the app says of its saturation
      }
    }
  }
  #tell(): void {
    const [{ hue, saturation, light, alpha }, rgba] = [this.#now(), this.rgba()];
    this.tell(this.options.onChange, this.color(), hue, saturation, light, alpha);
    this.tell(this.options.onRgba, rgba); // Of the same moment, whatever the app has made of the first
  }
  /** As a person does. */
  put(all: Partial<Record<What, number>>): void {
    let differs = false;
    for (const what of ["hue", "saturation", "third", "alpha"] as const) {
      const value = all[what];
      if (value === undefined) {
        continue;
      }
      const next = what === "hue" ? around(Math.trunc(value), 360) : clamp(0, Math.trunc(value), 100);
      if (next === this.valueIn(what)) {
        continue;
      }
      differs = true;
      this.outdated(this.channelOf(what));
      if (what === "hue") {
        this.#hue = next;
      } else if (what === "saturation") {
        this.#saturation = next;
      } else if (what === "third") {
        this.#third = next;
      } else {
        this.#alpha = colour.alphaAt(next);
      }
    }
    if (differs) {
      this.changed();
      this.#tell();
    }
  }
  override turned(steps: number): void {
    const what = this.parts()[this.part()] ?? "hue";
    this.put({ [what]: this.valueIn(what) + steps * (what === "hue" ? 4 : 2) });
  }

  // The arcs of a ring are beside each other at the same distance from the middle. One of them leaves a gap at the bottom
  arc(index: number): { start: number; sweep: number } {
    const count = this.parts().length - 1;
    return count === 1 ? { start: 225, sweep: 270 } : { start: 196 + (index * 360) / count, sweep: 360 / count - 32 };
  }
  /** How wide the ring is, in units. */
  ringSize(): number {
    return across(this.onStage, this.options.size, 30);
  }
  #reachRing(x: number, y: number, first: boolean, drags: boolean): boolean {
    const box = this.element?.getBoundingClientRect();
    if (!box?.width) {
      return false;
    }
    const { angle, away } = polar(box, x, y);
    const size = this.ringSize();
    const { less, outer, wide, thin } = ringOf(size);
    const unit = box.width / size;
    const edge = (outer - wide - 10 * less) * unit;
    const arcs = this.parts().length - 1;
    if (first) {
      const on = Math.trunc(around(angle + 180, 360) / (360 / arcs));
      this.#grip = away > edge ? 0 : away > edge - (50 * less + thin) * unit ? 1 + clamp(0, on, arcs - 1) : -1;
    }
    const grip = this.#grip ?? -1;
    const what = this.parts()[grip];
    if (!what || !this.isFree(what)) {
      return false;
    }
    if (drags) {
      this.fingerHas(this.channelOf(what));
    }
    if (what === "hue") {
      this.put({ hue: Math.round(angle) });
      return true;
    }
    const { start, sweep } = this.arc(grip - 1);
    const before = arcs === 1 ? 45 : (360 - sweep) / 2; // The end that is nearer
    const from = around(angle - start + before, 360) - before;
    const value = Math.round(clamp(0, from / sweep, 1) * 100);
    if (first || Math.abs(value - this.valueIn(what)) < 50) {
      this.put({ [what]: value }); // Not across the gap
    }
    return true;
  }
  #reachArea(x: number, y: number, first: boolean, drags: boolean): boolean {
    if (first) {
      this.#grip = rowAt(this.element, x, y, this.onStage.px(8));
    }
    const grip = this.#grip ?? -1;
    const what = this.parts()[grip];
    const inSquare = this.isSquare() && (what === "saturation" || what === "third");
    const free = (inSquare ? (["saturation", "third"] as const) : what ? [what] : []).filter((one) => this.isFree(one));
    if (!what || !free.length) {
      return false;
    }
    for (const one of drags ? free : []) {
      this.fingerHas(this.channelOf(one));
    }
    if (inSquare) {
      const box = this.element?.querySelector(".arx-color-square")?.getBoundingClientRect();
      if (box?.width) {
        const [right, up] = [(100 * (x - box.left)) / box.width, (100 * (box.bottom - y)) / box.height];
        const to = { saturation: Math.round(clamp(0, right, 100)), third: Math.round(clamp(0, up, 100)) };
        this.put(Object.fromEntries(Object.entries(to).filter(([one]) => free.includes(one as What)))); // Up and down, or to the side, if only that can be changed
      }
      return true;
    }
    const share = shareOf(this.onStage, bandOf(this.element, grip), x, y);
    if (share !== null) {
      this.put({ [what]: Math.round(share * (what === "hue" ? 359 : 100)) });
    }
    return true;
  }
  /** `first`: it looks what is there. `drags`: a finger goes on with it, and otherwise it was a tap. False if there is nothing that can be changed. */
  #reach(x: number, y: number, first: boolean, drags: boolean): boolean {
    return this.options.layout === "ring" ? this.#reachRing(x, y, first, drags) : this.#reachArea(x, y, first, drags);
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag") {
      this.#grip = touch.phase === "down" ? null : this.#grip;
      return false;
    }
    if (this.#grip === -1 || (this.#grip === null && !this.#reach(touch.x - touch.dx, touch.y - touch.dy, true, true))) {
      this.#grip = -1;
      return false;
    }
    if (!this.hasDial() || !this.held()) {
      const part = this.#grip ?? 0;
      if (!this.takeDial(0, true)) {
        return true;
      }
      this.#grip = part;
    }
    this.setPart(this.#partIn(this.#grip ?? 0));
    this.#reach(touch.x, touch.y, false, true);
    return true;
  }
  pressedAt(event: MouseEvent): void {
    this.tapped(0);
    if (event.detail !== 0 && this.hasDial() && this.#reach(event.clientX, event.clientY, true, false)) {
      this.setPart(this.#partIn(this.#grip ?? 0));
    }
  }
  /** Which part a hand has that took hold there. Of the two ways on a square one may be dim, and then it is the other one. */
  #partIn(grip: number): number {
    const what = this.parts()[grip];
    const other = what === "saturation" ? "third" : "saturation";
    return this.isSquare() && (what === "saturation" || what === "third") && !this.isFree(what) ? this.parts().indexOf(other) : grip;
  }
  protected override takeUp(part: string): boolean {
    this.setPart(this.parts().findIndex((what) => this.channelOf(what) === part));
    return true;
  }
  protected override hasPart(part: string): boolean {
    return this.parts().some((what) => this.channelOf(what) === part);
  }
  protected override onlyShown(key: keyof ColorPickerOptions): boolean {
    return key === "emptyMiddle";
  }
  override describe(): Affordance[] {
    return this.parts().map((what) => {
      const hue = what === "hue";
      return this.range(this.valueIn(what), 0, hue ? 359 : 100, 1, { id: `${this.id()}-${this.channelOf(what)}`, label: this.called(what), unit: hue ? "°" : "%", ...this.sayOff(this.channelOf(what)) });
    });
  }
  override perform(which: string, operation: Operation): Result {
    const what = this.parts()[this.describe().findIndex((one) => one.id === which)] ?? "hue";
    const lamp = this.isLamp();
    const most = what === "hue" ? 359 : 100;
    if (operation.op === "set") {
      if (operation.option && !lamp) {
        // A whole colour, whichever part it is said to
        const rgba = operation.option.startsWith("#") ? readColour(operation.option, this.options.alpha >= 0) : null;
        if (rgba === null) {
          return "bad_arguments";
        }
        const to = this.#read(rgba);
        const whole = { hue: around(Math.round(to.hue), 360), saturation: Math.round(to.saturation), third: Math.round(to.third), alpha: colour.percentOf(to.alpha) };
        const changes = rgba !== this.rgba();
        if (changes && this.parts().some((one) => !this.isFree(one) && whole[one] !== this.valueIn(one))) {
          return "no_effect"; // Half of a colour would be another colour
        }
        if (changes) {
          for (const one of this.parts()) {
            this.outdated(this.channelOf(one));
          }
          this.#be(to);
          this.changed();
          this.#tell();
        }
        return "done";
      }
      const { value } = operation;
      if (operation.option || typeof value !== "number" || !Number.isFinite(value) || (!lamp && (value < 0 || value > most))) {
        return "bad_arguments";
      }
      this.put({ [what]: Math.round(clamp(0, value, most)) });
      return "done";
    }
    if (operation.op !== "nudge") {
      return "unsupported";
    }
    const before = this.valueIn(what);
    const to = before + (operation.delta % 36000);
    if ((what === "hue" ? around(to, 360) : clamp(0, to, most)) === before) {
      return "no_effect";
    }
    this.put({ [what]: to });
    return "done";
  }
}

const HueRing = memo(function HueRing({ size, bit }: { size: number; bit: boolean }): ReactNode {
  const { middle, wide, outer: radius } = ringOf(size);
  return Array.from({ length: 60 }, (_, i) => {
    const from = i * 6;
    if (!bit) {
      // A little further than its own part, so that no gap shows between two
      return <path key={from} d={arcPath(middle, middle, radius - wide / 2, from, from + 6.7)} stroke={colorOf(from + 3, 50)} strokeWidth={wide} />;
    }
    const long = i % 5 === 0;
    return (
      <line key={from} className="arx-color-mark" x1={middle} x2={middle} y1={middle - radius} y2={middle - radius + wide / (long ? 1 : 2)} strokeWidth={long ? 4 : 2} transform={`rotate(${from} ${middle} ${middle})`} />
    );
  });
});

interface RingWordsProps {
  words: string;
  /** It goes before the words where there is no room for both. */
  number?: string;
  strong?: boolean;
  /** From the largest on, for one line. */
  faces?: readonly Face[];
  /** The room that there is, in units. */
  wide: number;
  high: number;
  scale: number;
  dark: boolean;
}
type Face = "title" | "text" | "small";
const FACES: readonly Face[] = ["text", "small"];
const NUMBER: readonly Face[] = ["title", "text", "small"];

/**
 * What stands in the middle of a ring: all of it, in one line or in two, or nothing, as three dots after five letters say nothing (257). It looks how wide the page really draws it,
 * as fonts differ. Who hears it has the whole name in any case.
 */
function RingWords({ words, number = "", strong = false, faces = FACES, wide, high, scale, dark }: RingWordsProps): ReactNode {
  const box = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const around = box.current;
    const [first, second] = [...(around?.children ?? [])] as HTMLElement[];
    if (!around || !first) {
      return;
    }
    const room = { width: wide * scale + 0.5, height: high * scale + 0.5 };
    const set = (one: HTMLElement, face: Face, lines: 1 | 2) => {
      one.dataset.arxFont = face;
      one.dataset.arxLines = String(lines);
    };
    const isWhole = (one: HTMLElement, face: Face, lines: 1 | 2): boolean => {
      set(one, face, lines);
      if (lines === 1) {
        return one.scrollWidth <= room.width && (!number || one !== first || one.offsetHeight <= room.height);
      }
      // Two lines, and no word is wider than one: more would be higher than three halves of what two take
      const line = Number.parseFloat(getComputedStyle(one).lineHeight) || 0;
      return one.scrollWidth <= room.width && one.offsetHeight <= Math.min(room.height, 2.5 * line);
    };
    const look = () => {
      for (const one of [first, ...(second ? [second] : [])]) {
        one.hidden = false;
      }
      if (second) {
        const fits = (strong ? FACES : (["small"] as const)).some((face) => isWhole(second, face, 1));
        second.hidden = !fits;
        first.hidden = !fits || !isWhole(first, "small", 1);
      } else {
        const fits = faces.some((face) => isWhole(first, face, 1)) || (/\s/.test(words) && FACES.some((face) => isWhole(first, face, 2)));
        first.hidden = !fits;
      }
    };
    look();
    const { fonts } = around.ownerDocument; // Another font is there only later
    fonts?.addEventListener("loadingdone", look);
    return () => fonts?.removeEventListener("loadingdone", look);
  }, [words, number, strong, faces, wide, high, scale]);
  return (
    <span className="arx-color-words" aria-hidden="true" ref={box} style={vars({ "--wide": wide })} data-arx-dark={dark || undefined}>
      {/* Until somebody has looked it isn't there, such as in what a server sends */}
      <span data-arx-font="small" data-arx-lines={1} hidden>
        {words}
      </span>
      {number && (
        <span data-arx-font="small" data-arx-lines={1} hidden>
          {number}
        </span>
      )}
    </span>
  );
}

function RingDrawing({ model, size }: { model: ColorPickerModel; size: number }): ReactNode {
  const stage = model.onStage;
  const bit = stage.skin.one_bit;
  const parts = model.parts();
  const lamp = model.isLamp();
  const [now, held] = [model.rgba(), model.looksHeld()];
  const color = colour.rgbText(colour.rgbOf(now));
  const { less, middle, thumb, hues, inner, thin: wide, core } = ringOf(size);
  const steps = lamp ? 18 : 12;
  const [chequers, veil] = [useId(), useId()];
  // One that can't be changed is pale, or with only two colours has lines through it, as nothing of CSS can be before something in a picture
  const off = (part: number) => !model.isFree(parts[part] ?? "hue") && model.enabled();
  const handle = (angle: number, away: number, fill: string, part: number) => (
    <g key={part} transform={`rotate(${angle} ${middle} ${middle})`} data-arx-off={off(part) || undefined} mask={bit && off(part) ? `url(#${veil})` : undefined}>
      <circle cx={middle} cy={middle - away} r={thumb + 5 * less} fill={bit ? "#000" : "#101010"} />
      <circle cx={middle} cy={middle - away} r={thumb + 3 * less} fill="#fff" />
      {!bit && <circle cx={middle} cy={middle - away} r={thumb - less} fill={fill} />}
      {model.showsHeld() && model.part() === part && <circle className="arx-color-held" cx={middle} cy={middle - away} r={thumb + 8 * less} />}
    </g>
  );
  /** Around the handle of a part that somebody else marked. It isn't as pale as one that can't be changed. */
  const given = (angle: number, away: number, part: What) => {
    const mark = model.partMark(model.channelOf(part));
    return mark && <circle key={`${part} mark`} className="arx-color-held" data-arx-given={mark} cx={middle} cy={middle - away} r={thumb + 8 * less} transform={`rotate(${angle} ${middle} ${middle})`} />;
  };
  const what = parts[model.part()] ?? "hue";
  const number = `${model.valueIn(what)}${what === "hue" ? "°" : "%"}`;
  const dark = !bit && colour.inkOn(lamp ? colour.rgbOf(now) : colour.over(now, CHEQUERS)) === 0xffffff;
  return (
    <>
      <svg className="arx-drawing" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {!lamp && (
          <pattern id={chequers} width={18} height={18} patternUnits="userSpaceOnUse">
            <rect width={18} height={18} className="arx-chequer-light" />
            <path d="M0 0h9v18h9v-9H0z" className="arx-chequer-dark" />
          </pattern>
        )}
        {bit && parts.some((_, part) => off(part)) && (
          <mask id={veil} maskUnits="userSpaceOnUse" width={size} height={size}>
            <path d={Array.from({ length: Math.ceil(size / 8) }, (_, i) => `M0 ${i * 8 + 2}H${size}`).join("")} stroke="#fff" strokeWidth={4} />
          </mask>
        )}
        <HueRing size={size} bit={bit} />
        {/* The others, each from nothing to all of it. How light it is goes from black over the colour to white */}
        {parts.slice(1).flatMap((part, at) => {
          const { start, sweep } = model.arc(at);
          return Array.from({ length: steps }, (_, i) => {
            const from = start + (sweep * i) / steps;
            const share = (2 * i + 1) / (2 * steps);
            const thin = bit ? Math.max(1, (wide * (i + 1)) / steps) : wide;
            const path = arcPath(middle, middle, inner - thin / 2, from, from + sweep / steps + (i < steps - 1 && !bit ? 0.8 : 0));
            const fill = part === "alpha" ? colour.rgbaText(colour.withAlpha(colour.rgbOf(now), Math.round(255 * share))) : colour.rgbText(model.with(part, 100 * share));
            return (
              <g key={`${part}${i}`} strokeWidth={thin}>
                {part === "alpha" && !bit && <path d={path} stroke={`url(#${chequers})`} />}
                <path d={path} stroke={bit ? "#fff" : fill} />
              </g>
            );
          });
        })}
        {!bit && !lamp && core > 0 && <circle cx={middle} cy={middle} r={core} fill={`url(#${chequers})`} />}
        {!bit && core > 0 && <circle className="arx-color-core" cx={middle} cy={middle} r={core} fill={lamp ? color : colour.rgbaText(now)} />}
        {handle(model.valueIn("hue"), hues, colorOf(model.valueIn("hue"), 50), 0)}
        {parts.slice(1).map((part, at) => {
          const { start, sweep } = model.arc(at);
          return handle(start + (sweep * model.valueIn(part)) / 100, inner - wide / 2, part === "alpha" ? seen(now) : color, at + 1);
        })}
        {given(model.valueIn("hue"), hues, "hue")}
        {parts.slice(1).map((part, at) => {
          const { start, sweep } = model.arc(at);
          return given(start + (sweep * model.valueIn(part)) / 100, inner - wide / 2, part);
        })}
      </svg>
      {model.options.emptyMiddle ? null : stage.metrics.tiny ? (
        <span className="arx-color-words" aria-hidden="true" style={vars({ "--wide": core * 1.9 })}>
          {`${lamp ? "" : model.letterOf(what)}${model.valueIn(what)}`}
        </span>
      ) : lamp && bit ? (
        <RingWords words={`${model.valueIn("hue")}°`} faces={NUMBER} wide={2 * (inner - wide - 4)} high={2 * (inner - wide - 4)} scale={stage.metrics.scale} dark />
      ) : lamp ? (
        <RingWords words={model.labelShown()} wide={core * 1.6} high={core * 1.2} scale={stage.metrics.scale} dark={dark} />
      ) : (
        <RingWords words={held ? model.nameOf(what) : model.labelShown()} number={held ? number : bit ? colour.shortText(now) : ""} strong={held} wide={core * 1.8} high={60} scale={stage.metrics.scale} dark={dark || bit} />
      )}
    </>
  );
}

function AreaDrawing({ model }: { model: ColorPickerModel }): ReactNode {
  const { skin, metrics } = model.onStage;
  const bit = skin.one_bit;
  const parts = model.parts();
  const held = model.looksHeld();
  const [now, on] = [model.rgba(), parts[model.part()] ?? "hue"];
  const color = colour.rgbText(colour.rgbOf(now));
  const square = model.isSquare();
  const unit = (what: What) => (what === "hue" ? "°" : "%");
  const letter = (what: What) => model.letterOf(what);
  const band = (what: What, upright: boolean) => {
    const value = model.valueIn(what);
    const three = [0, 50, 100].map((at) => colour.rgbText(model.with(what, at)));
    return (
      <Band
        part={parts.indexOf(what)}
        upright={upright}
        hues={what === "hue"}
        clear={what === "alpha"}
        colors={what === "hue" ? HUES : what === "alpha" ? [`${color}00`, color] : three}
        at={value / (what === "hue" ? 359 : 100)}
        fill={what === "hue" ? colorOf(value, 50) : what === "alpha" ? seen(now) : color}
        held={model.showsHeld() && on === what}
        off={!model.isFree(what)}
      >
        <PartMark model={model} part={model.channelOf(what)} around="band" />
      </Band>
    );
  };
  const words = held && square ? `${metrics.tiny ? letter(on) : model.nameOf(on)} ${model.valueIn(on)}${unit(on)}`.trim() : colour.shortText(now);
  if (!square) {
    return (
      <>
        <span className="arx-color-head" aria-hidden="true">
          <span className="arx-line">{model.labelShown()}</span>
          <span>{words}</span>
          {!bit && <Swatch rgba={now} bit={bit} />}
        </span>
        {parts.map((what, i) => (
          <span key={what} className="arx-channel" data-row={i} aria-hidden="true">
            <span className="arx-channel-letter" data-arx-off={!model.isFree(what) || undefined}>
              {letter(what)}
            </span>
            {band(what, false)}
            <span className="arx-channel-number" data-arx-off={!model.isFree(what) || undefined}>
              {model.valueIn(what)}
            </span>
          </span>
        ))}
      </>
    );
  }
  const both = on === "saturation" || on === "third";
  return (
    <>
      {model.labelShown() && !metrics.tiny && (
        <span className="arx-line arx-color-title" aria-hidden="true">
          {model.labelShown()}
        </span>
      )}
      <span className="arx-color-areas" data-arx-mark={model.dialMark(0)} aria-hidden="true">
        <span
          className="arx-color-square"
          data-row={parts.indexOf(on === "third" ? "third" : "saturation")}
          style={vars({ "--hue": colour.rgbText(colour.fromHsv({ h: model.valueIn("hue"), s: 1, v: 1 })), "--x": model.valueIn("saturation") / 100, "--y": model.valueIn("third") / 100, "--fill": color, "--ink": bit ? "#fff" : colour.rgbText(colour.inkOn(colour.rgbOf(now))) })}
        >
          {held && both && <span className="arx-color-way" data-arx-upright={on === "third" || undefined} />}
          <span className="arx-handle" data-arx-held={(both && model.showsHeld()) || undefined} data-arx-off={!(model.isFree("saturation") || model.isFree("third")) || undefined} />
          <PartMark model={model} part="saturation" around="across" />
          <PartMark model={model} part="value" around="upright" />
        </span>
        <span data-row={0}>{band("hue", true)}</span>
        {parts.includes("alpha") && <span data-row={parts.indexOf("alpha")}>{band("alpha", true)}</span>}
      </span>
      <span className="arx-color-below" aria-hidden="true">
        {!bit && !metrics.tiny && <Swatch rgba={now} bit={bit} />}
        <span>{words}</span>
      </span>
    </>
  );
}

function ColorPickerView({ model }: ViewProps<ColorPickerModel>): ReactNode {
  const { layout, size } = model.options;
  const { scale } = model.onStage.metrics;
  const ring = layout === "ring";
  const wide = layout === "sliders" ? (size ? size / scale : 0) : model.ringSize();
  return (
    <div
      {...rootProps(model, layout === "square" ? undefined : 0)}
      className="arx-color"
      role="group"
      aria-label={model.label() || undefined}
      data-arx-layout={layout}
      data-arx-titled={model.labelShown() ? "" : undefined}
      style={wide ? vars({ "--size": wide }) : undefined}
      {...pressProps(model, (event) => model.pressedAt(event))}
      {...useDrag(model)}
    >
      {ring ? <RingDrawing model={model} size={wide} /> : <AreaDrawing model={model} />}
      {model.parts().map((what, i) => {
        const value = model.valueIn(what);
        return (
          <NativeRange
            key={what}
            model={model}
            part={i}
            label={model.called(what)}
            value={value}
            min={0}
            max={what === "hue" ? 359 : 100}
            step={1}
            text={`${value}${what === "hue" ? "°" : "%"}`}
            off={model.off(model.channelOf(what))}
            onSet={(to) => model.put({ [what]: to })}
          />
        );
      })}
      <Changed model={model} />
    </div>
  );
}
export const ColorPicker = /* @__PURE__ */ define<ColorPickerOptions, ColorPickerHandle, ColorPickerModel>("color_picker", ColorPickerModel, ColorPickerView, defaults.color_picker, begins.color_picker);

// --- Tracks: AlphaSlider and Channels ----------------------------------------------------------------------------------------------------

interface TracksOptions {
  label?: string;
  id?: string;
  width?: Width;
}

/** Numbers on tracks below each other. Each is a stop of its own: a press holds it, and turning changes it. */
abstract class Tracks<O extends TracksOptions> extends Control<O> {
  #grip = -1;

  /** What this track is called where only some can be changed: `disabledParts`. */
  partName(_track: number): string {
    return "";
  }
  override canUse(stop: number): boolean {
    return !this.off(this.partName(stop));
  }
  protected override placeFor(part: string): number {
    return Array.from({ length: this.stops() }, (_, i) => this.partName(i)).indexOf(part);
  }
  protected override hasPart(part: string): boolean {
    return this.placeFor(part) >= 0;
  }
  protected override partInHand(): string {
    return this.partName(this.onStage.focusedStop());
  }

  protected override ownName(): string {
    return this.options.label ?? "";
  }
  override holds(): boolean {
    return true;
  }
  override arrow(arrow: Arrow): number {
    return upOrRight(arrow);
  }
  abstract valueOn(track: number): number;
  abstract mostOf(track: number): number;
  /** It goes around, as a hue does. */
  circles(_track: number): boolean {
    return false;
  }
  protected abstract notchOf(track: number): number;
  protected abstract put(track: number, value: number): void;
  /** Drawn before a track, with its number after it. */
  letterOf(_track: number): string {
    return "";
  }
  abstract nameOn(track: number): string;
  abstract unitOf(track: number): string;
  abstract bandOf(track: number): Pick<BandProps, "colors" | "clear" | "hues" | "fill">;
  /** Across from the label. */
  abstract written(): string;

  set(track: number, value: number): void {
    this.put(track, value);
  }
  #to(track: number, by: number): number {
    const [now, most] = [this.valueOn(track), this.mostOf(track)];
    return this.circles(track) ? turnedBy(now, by, most + 1) : clamp(0, now + by, most);
  }
  override turned(steps: number): void {
    const track = clamp(0, this.onStage.stopOf(this), this.stops() - 1);
    this.put(track, this.#to(track, steps * this.notchOf(track)));
  }
  #under(track: number, x: number, y: number): void {
    const share = shareOf(this.onStage, bandOf(this.element, track), x, y);
    if (share !== null) {
      this.put(track, Math.round(share * this.mostOf(track)));
    }
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag") {
      this.#grip = touch.phase === "down" ? rowAt(this.element, touch.x, touch.y) : this.#grip;
    } else if (this.#grip >= 0 && this.canUse(this.#grip) && Math.abs(touch.dx) >= Math.abs(touch.dy)) {
      if (this.takeDial(this.#grip, true)) {
        this.fingerHas(this.partName(this.#grip));
        this.#under(this.#grip, touch.x, touch.y);
      }
      return true;
    }
    return false;
  }
  pressedAt(event: MouseEvent): void {
    const track = partAt(event);
    if (track < 0) {
      this.onStage.tappedBeside();
      return;
    }
    if (!this.canUse(track)) {
      return;
    }
    this.tapped(track);
    const band = bandOf(this.element, track)?.getBoundingClientRect();
    const by = (band?.height ?? 0) / 2;
    if (event.detail !== 0 && this.hasDial() && band?.width && event.clientX >= band.left - by && event.clientX <= band.right + by) {
      this.#under(track, event.clientX, event.clientY);
    }
  }
  protected performOn(track: number, operation: Operation): Result {
    if (operation.op === "nudge") {
      const to = this.#to(track, operation.delta);
      if (to === this.valueOn(track)) {
        return "no_effect";
      }
      this.put(track, to);
      return "done";
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    const { value } = operation;
    if (typeof value !== "number" || !(value >= 0 && value <= this.mostOf(track))) {
      return "bad_arguments";
    }
    this.put(track, Math.round(value));
    return "done";
  }
}

function TracksView<O extends TracksOptions>({ model }: { model: Tracks<O> }): ReactNode {
  const label = model.label();
  const several = model.stops() > 1;
  return (
    <div
      {...rootProps(model)}
      className="arx-tracks"
      role={several ? "group" : undefined}
      aria-label={several ? label || undefined : undefined}
      {...pressProps(model, (event) => model.pressedAt(event))}
      {...useDrag(model)}
    >
      {model.labelShown() && (
        <span className="arx-color-head" aria-hidden="true">
          <span className="arx-line">{model.labelShown()}</span>
          <span>{model.written()}</span>
        </span>
      )}
      {Array.from({ length: model.stops() }, (_, i) => {
        const [value, letter] = [model.valueOn(i), model.letterOf(i)];
        return (
          <span key={i} className="arx-channel" data-row={i} data-arx-mark={model.dialMark(i)} data-arx-off={!model.canUse(i) || undefined}>
            {letter && (
              <span className="arx-channel-letter" aria-hidden="true">
                {letter}
              </span>
            )}
            <Band part={i} at={value / model.mostOf(i)} {...model.bandOf(i)} />
            {letter && (
              <span className="arx-channel-number" aria-hidden="true">
                {value}
              </span>
            )}
            <NativeRange model={model} stop={i} off={model.off(model.partName(i))} label={model.nameOn(i)} value={value} min={0} max={model.mostOf(i)} step={1} text={`${value}${model.unitOf(i)}`} onSet={(to) => model.set(i, to)} />
          </span>
        );
      })}
      <Changed model={model} />
    </div>
  );
}

/** "40" or "40%", or null. */
const percentIn = (text: string): number | null => (/^\d+%?$/.test(text) && Number.parseInt(text, 10) <= 100 ? Number.parseInt(text, 10) : null);

class AlphaSliderModel extends Tracks<AlphaSliderOptions> implements AlphaSliderHandle {
  #value: number;

  constructor(stage: StageCore, options: Complete<AlphaSliderOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#value = Math.round(percent(options.value));
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "alpha");
  }
  override stops(): number {
    return 1;
  }
  value(): number {
    return this.#value;
  }
  setValue(value: number): void {
    if (!this.waitsFor("", () => this.setValue(value))) {
      this.#be(value);
    }
  }
  #be(value: number): void {
    const next = Math.round(percent(value));
    if (next !== this.#value) {
      this.#value = next;
      this.changed();
    }
  }
  setColor(rgb: string): void {
    this.options.color = rgb;
    this.notify();
  }
  protected override takes(key: keyof AlphaSliderOptions, value: Complete<AlphaSliderOptions>[keyof AlphaSliderOptions]): boolean {
    if (key !== "value") {
      return false;
    }
    this.setValue(value as number);
    return true;
  }
  whyNot(text: string): Reason | null {
    return percentIn(text) === null ? this.onStage.because(text ? "not_a_percentage" : "required") : null;
  }
  override valueOn(): number {
    return this.#value;
  }
  override mostOf(): number {
    return 100;
  }
  protected override notchOf(): number {
    return 2;
  }
  protected override put(_track: number, value: number): void {
    if (value !== this.#value) {
      this.#be(value);
      this.outdated();
      this.tell(this.options.onChange, value);
    }
  }
  override nameOn(): string {
    return this.label() || this.onStage.word("alpha");
  }
  override unitOf(): string {
    return "%";
  }
  override written(): string {
    return `${this.#value}%`;
  }
  override bandOf(): Pick<BandProps, "colors" | "clear" | "fill"> {
    const rgb = colour.rgbOf(colour.parse(this.options.color)?.rgba ?? 0xff);
    const color = colour.rgbText(rgb);
    return { colors: [`${color}00`, color], clear: true, fill: seen(colour.withAlpha(rgb, colour.alphaAt(this.#value))) };
  }
  override describe(): Affordance[] {
    return [this.range(this.#value, 0, 100, 1, { label: this.nameOn(), unit: "%" })];
  }
  override perform(_id: string, operation: Operation): Result {
    if (operation.op === "set" && operation.option) {
      const value = percentIn(operation.option);
      if (value === null) {
        return "bad_arguments";
      }
      this.put(0, value);
      return "done";
    }
    return this.performOn(0, operation);
  }
}
export const AlphaSlider = /* @__PURE__ */ define<AlphaSliderOptions, AlphaSliderHandle, AlphaSliderModel>("alpha_slider", AlphaSliderModel, TracksView, defaults.alpha_slider, begins.alpha_slider);

const channelNames = { rgb: ["red", "green", "blue"], hsv: ["hue", "saturation", "value"], hsl: ["hue", "saturation", "light"] } as const;

class ChannelsModel extends Tracks<ChannelsOptions> implements ChannelsHandle {
  #rgba = 0xff;
  /** As fine as the colour had them, so that one that is changed and changed back gives the same colour. */
  #parts: [number, number, number] = [0, 0, 0];

  constructor(stage: StageCore, options: Complete<ChannelsOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#rgba = readColour(options.value, options.alpha) ?? 0xff;
    this.#split();
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "color");
  }
  override suffixes(): readonly string[] {
    return ["-red", "-green", "-blue", "-hue", "-saturation", "-value", "-light", "-alpha"];
  }
  override stops(): number {
    return this.options.alpha ? 4 : 3;
  }
  #split(): void {
    const rgb = colour.rgbOf(this.#rgba);
    if (this.options.space === "hsv") {
      const { h, s, v } = colour.toHsv(rgb);
      this.#parts = [h, 100 * s, 100 * v];
    } else if (this.options.space === "hsl") {
      const { h, s, l } = colour.toHsl(rgb);
      this.#parts = [h, 100 * s, 100 * l];
    } else {
      this.#parts = [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
    }
  }
  #colorOf([a, b, c]: readonly [number, number, number]): number {
    switch (this.options.space) {
      case "hsv":
        return colour.fromHsv({ h: a, s: b / 100, v: c / 100 });
      case "hsl":
        return colour.fromHsl({ h: a, s: b / 100, l: c / 100 });
      default:
        return (Math.round(a) << 16) | (Math.round(b) << 8) | Math.round(c);
    }
  }
  value(): string {
    return writeColour(this.#rgba, this.options.alpha);
  }
  rgba(): number {
    return this.#rgba;
  }
  channel(index: number): number {
    return index >= 0 && index < this.stops() ? this.valueOn(index) : 0;
  }
  whyNot(text: string): Reason | null {
    const id = colour.whyNotColour(text, this.options.alpha);
    return id && this.onStage.because(id);
  }
  setValue(text: string): boolean {
    const rgba = readColour(text, this.options.alpha);
    if (rgba === null) {
      return false;
    }
    this.#be(rgba);
    return true;
  }
  /** What the app says it is. A track that a finger has goes by the finger, and what this says of it waits. */
  #be(rgba: number): void {
    const track = Array.from({ length: this.stops() }, (_, i) => i).findIndex((i) => this.waitsFor(this.partName(i), () => this.#be(rgba)));
    if (rgba === this.#rgba || this.#saysNothingElse(rgba, track)) {
      return; // The same one may be written by other parts, such as a hue that black doesn't have
    }
    const [part, alpha] = [this.#parts[track], colour.alphaOf(this.#rgba)];
    this.#rgba = rgba;
    this.#split();
    if (part !== undefined) {
      this.#parts[track] = part;
      this.#rgba = colour.withAlpha(this.#colorOf(this.#parts), colour.alphaOf(rgba));
    } else if (track === 3) {
      this.#rgba = colour.withAlpha(colour.rgbOf(rgba), alpha);
    }
    this.changed();
  }
  /**
   * One colour is the value of all of them. If it is the same as now but for the one that a finger has, it says nothing new of the others: it may be what the app was told a
   * moment ago, and read from a colour these would come out a little different.
   */
  #saysNothingElse(rgba: number, track: number): boolean {
    const rgb = colour.rgbOf(rgba);
    if (track < 0 || track === 3) {
      return track === 3 && rgb === colour.rgbOf(this.#rgba);
    }
    const withOne = (value: number): [number, number, number] => this.#parts.with(track, value) as [number, number, number];
    return colour.alphaOf(rgba) === colour.alphaOf(this.#rgba) && Array.from({ length: this.mostOf(track) + 1 }, (_, i) => i).some((i) => this.#colorOf(withOne(i)) === rgb);
  }
  protected override takes(key: keyof ChannelsOptions, value: Complete<ChannelsOptions>[keyof ChannelsOptions]): boolean {
    if (key === "value") {
      this.setValue(value as string);
    } else if (key === "space") {
      this.options.space = value as Complete<ChannelsOptions>["space"];
      this.#split();
    } else if (key === "alpha") {
      this.options.alpha = value as boolean;
      this.#rgba = value ? this.#rgba : colour.withAlpha(colour.rgbOf(this.#rgba), 255);
    } else {
      return false;
    }
    return true;
  }
  override circles(track: number): boolean {
    return track === 0 && this.options.space !== "rgb";
  }
  override valueOn(track: number): number {
    if (track === 3) {
      return colour.percentOf(colour.alphaOf(this.#rgba));
    }
    const value = Math.round(this.#parts[track] ?? 0);
    return this.circles(track) && value > 359 ? 0 : value;
  }
  override mostOf(track: number): number {
    return track === 3 ? 100 : this.options.space === "rgb" ? 255 : track ? 100 : 359;
  }
  protected override notchOf(track: number): number {
    const { step, space } = this.options;
    return step > 0 ? step : track === 3 ? 2 : space === "rgb" ? 5 : track ? 2 : 4;
  }
  protected override put(track: number, value: number): void {
    if (value === this.valueOn(track)) {
      return;
    }
    if (track === 3) {
      this.#rgba = colour.withAlpha(colour.rgbOf(this.#rgba), colour.alphaAt(value));
    } else {
      this.#parts[track] = value;
      this.#rgba = colour.withAlpha(this.#colorOf(this.#parts), colour.alphaOf(this.#rgba));
    }
    this.outdated(this.partName(track));
    this.changed();
    this.tell(this.options.onChange, this.value(), this.#rgba);
  }
  #channel(track: number): Channel {
    return channelNames[this.options.space][track] ?? "alpha";
  }
  override partName(track: number): string {
    return this.#channel(track);
  }
  override letterOf(track: number): string {
    return letterOf(this, this.#channel(track));
  }
  override nameOn(track: number): string {
    return partOf(this, this.label() || this.onStage.word("color"), this.#channel(track));
  }
  override unitOf(track: number): string {
    return track === 3 || (track && this.options.space !== "rgb") ? "%" : this.circles(track) ? "°" : "";
  }
  override written(): string {
    return this.value();
  }
  /** The colours that turning it would give, as the others are now. */
  override bandOf(track: number): Pick<BandProps, "colors" | "clear" | "hues" | "fill"> {
    const rgb = colour.rgbOf(this.#rgba);
    const color = colour.rgbText(rgb);
    if (track === 3) {
      return { colors: [`${color}00`, color], clear: true, fill: seen(this.#rgba) };
    }
    if (this.circles(track)) {
      return { colors: HUES, hues: true, fill: colour.rgbText(colour.fromHsv({ h: this.#parts[0], s: 1, v: 1 })) };
    }
    const at = this.options.space === "hsl" && track === 2 ? [0, 0.5, 1] : [0, 1];
    const with_ = (share: number): readonly [number, number, number] => {
      const parts: [number, number, number] = [...this.#parts];
      parts[track] = this.mostOf(track) * share;
      return parts;
    };
    return { colors: at.map((share) => colour.rgbText(this.#colorOf(with_(share)))), fill: color };
  }
  override describe(): Affordance[] {
    return Array.from({ length: this.stops() }, (_, i) =>
      this.range(this.valueOn(i), 0, this.mostOf(i), 1, { id: `${this.id()}-${this.#channel(i)}`, label: this.nameOn(i), unit: this.unitOf(i), ...this.sayOff(this.partName(i)) }),
    );
  }
  /** With a colour as text, any of them sets all. */
  override perform(which: string, operation: Operation): Result {
    if (operation.op === "set" && operation.option) {
      const rgba = operation.option.startsWith("#") ? readColour(operation.option, this.options.alpha) : null;
      if (rgba === null) {
        return "bad_arguments";
      }
      if (rgba !== this.#rgba) {
        const now = Array.from({ length: this.stops() }, (_, i) => this.valueOn(i));
        const [before, parts] = [this.#rgba, this.#parts];
        this.#rgba = rgba;
        this.#split();
        if (now.some((value, i) => !this.canUse(i) && value !== this.valueOn(i))) {
          [this.#rgba, this.#parts] = [before, parts];
          return "no_effect"; // Half of a colour would be another colour
        }
        for (let i = 0; i < now.length; i++) {
          this.outdated(this.partName(i));
        }
        this.changed();
        this.tell(this.options.onChange, this.value(), this.#rgba);
      }
      return "done";
    }
    return this.performOn(
      this.describe().findIndex((one) => one.id === which),
      operation,
    );
  }
}
export const Channels = /* @__PURE__ */ define<ChannelsOptions, ChannelsHandle, ChannelsModel>("channels", ChannelsModel, TracksView, defaults.channels, begins.channels);

// --- Swatches ------------------------------------------------------------------------------------------------------------------------

interface One {
  rgba: number;
  name: string;
}

class SwatchesModel extends Control<SwatchesOptions> implements SwatchesHandle {
  #from: Complete<SwatchesOptions>["colors"] | null = null;
  #fixed: One[] = [];
  /** The newest first. */
  #last: number[] = [];
  /** The colour itself, so that it stays when others come. null is none. */
  #chosen: number | null = null;
  /** What was said to be chosen before there were any colours. */
  #waits: number | null = null;

  constructor(stage: StageCore, options: Complete<SwatchesOptions>, common: CommonProps) {
    super(stage, options, common);
    this.choose(options.value);
  }
  called(): string {
    return this.label() || this.onStage.word("colors");
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "swatches");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  fixed(): readonly One[] {
    const { colors } = this.options;
    if (colors !== this.#from) {
      this.#from = colors;
      const found = new Map<number, One>();
      for (const { color, name = "" } of colors) {
        const rgba = colour.parse(color)?.rgba;
        if (rgba !== undefined && !found.has(rgba)) {
          found.set(rgba, { rgba, name });
        }
      }
      this.#fixed = [...found.values()];
    }
    return this.#fixed;
  }
  all(): readonly One[] {
    const fixed = this.fixed();
    const last = this.#last.filter((rgba) => !fixed.some((one) => one.rgba === rgba)).slice(0, Math.max(0, this.options.remember));
    return [...fixed, ...last.map((rgba) => ({ rgba, name: "" }))];
  }
  override stops(): number {
    return this.all().length;
  }
  override stopName(stop: number): string {
    return String(this.all()[stop]?.rgba ?? "");
  }
  #find(rgba: number | null | undefined): number {
    return this.all().findIndex((one) => one.rgba === rgba);
  }
  chosen(): number {
    return this.#find(this.#chosen);
  }
  value(): string {
    const one = this.all()[this.chosen()];
    return one ? colour.shortText(one.rgba) : "";
  }
  #set(rgba: number | null): void {
    if (rgba !== this.#chosen) {
      this.#chosen = rgba;
      this.changed();
    }
  }
  choose(text: string): boolean {
    const rgba = colour.parse(text)?.rgba;
    this.#waits = this.stops() ? null : (rgba ?? null);
    if (text && this.#find(rgba) < 0) {
      return false;
    }
    this.#set(rgba ?? null);
    return true;
  }
  setColors(colors: SwatchOption[]): void {
    this.rearranged(() => {
      this.options.colors = colors;
    });
    this.#stay();
    this.changed();
  }
  /** What is chosen is by its colour. If that is gone, none is. */
  #stay(): void {
    if (this.#waits !== null && this.stops()) {
      this.#chosen = this.#waits;
      this.#waits = null;
      this.changed();
    }
    if (this.#chosen !== null && this.#find(this.#chosen) < 0) {
      this.#set(null);
    }
  }
  protected override followed(): void {
    this.#stay();
  }
  protected override takes(key: keyof SwatchesOptions, value: Complete<SwatchesOptions>[keyof SwatchesOptions]): boolean {
    if (key !== "value") {
      return false;
    }
    if (!this.choose(value as string)) {
      this.#set(null); // The app says that it is something that isn't here
    }
    return true;
  }
  use(text: string): boolean {
    const rgba = colour.parse(text)?.rgba;
    if (rgba === undefined) {
      return false;
    }
    if (this.#find(rgba) < 0) {
      this.#last = [rgba, ...this.#last].slice(0, Math.max(0, this.options.remember));
      this.changed();
    }
    this.#set(this.#find(rgba) < 0 ? null : rgba);
    return true;
  }
  remembered(): string[] {
    return this.all()
      .slice(this.fixed().length)
      .map((one) => colour.shortText(one.rgba));
  }
  whyNot(text: string): Reason | null {
    if (!text) {
      return null;
    }
    const rgba = colour.parse(text)?.rgba;
    return rgba === undefined ? this.onStage.because("not_a_color") : this.#find(rgba) < 0 ? this.onStage.because("not_there") : null;
  }
  override activate(stop: number): void {
    const one = this.all()[stop];
    if (one && one.rgba !== this.#chosen) {
      this.#set(one.rgba);
      this.tell(this.options.onChange, colour.shortText(one.rgba), one.rgba);
    }
  }
  override describe(): Affordance[] {
    const [all, chosen, focused] = [this.all(), this.chosen(), this.focusedStop()];
    const items = all.map(({ rgba, name }, i) => ({ id: colour.shortText(rgba).slice(1), label: name || colour.shortText(rgba), chosen: i === chosen }));
    return [this.list({ items, itemsStart: 0, total: items.length, focused: focused >= 0 && focused < all.length ? focused : chosen }, { label: this.called() })];
  }
  override perform(_id: string, operation: Operation): Result {
    const count = this.stops();
    const now = this.focusedStop() >= 0 ? this.focusedStop() : this.chosen();
    if (operation.op === "move" || operation.op === "focus") {
      const to = movedTo(operation, now, count);
      return typeof to === "number" ? this.lead(to) : to;
    }
    if (operation.op !== "select") {
      return "unsupported";
    }
    if (!count) {
      return "no_effect";
    }
    const at = operation.option === undefined ? Math.min(now, count - 1) : this.#find(colour.parse(operation.option)?.rgba);
    if (at < 0) {
      return "unknown_option";
    }
    this.activate(at);
    return "done";
  }
}

function SwatchesView({ model }: ViewProps<SwatchesModel>): ReactNode {
  const all = model.all();
  const fixed = model.fixed().length;
  const chosen = model.chosen();
  const bit = model.onStage.skin.one_bit;
  const clear = bit && all.some((one) => colour.alphaOf(one.rgba) < 255);
  const one = ({ rgba, name }: One, i: number) => (
    <button
      key={rgba}
      type="button"
      role="radio"
      className="arx-swatches-one"
      aria-checked={i === chosen}
      aria-label={name || colour.shortText(rgba)}
      ref={model.stopRef(i)}
      disabled={!model.enabled()}
      tabIndex={model.tabIndex(i, chosen)}
      data-arx-mark={model.dialMark(i)}
      {...pressProps(model, () => model.tapped(i))}
    >
      <Swatch rgba={rgba} bit={bit} />
      {i === chosen && !bit && (
        <span className="arx-swatches-check" style={{ color: colour.rgbText(colour.inkOn(colour.over(rgba, CHEQUERS))) }}>
          <Icon icon="check" size={sizes.icon.small} weight={1.4} />
        </span>
      )}
    </button>
  );
  return (
    <div {...rootProps(model)} className="arx-swatches" role="radiogroup" aria-label={model.called()} data-arx-clear={clear || undefined}>
      {model.labelShown() && (
        <span className="arx-field-head" aria-hidden="true">
          <span className="arx-line">{model.labelShown()}</span>
        </span>
      )}
      {fixed > 0 && <div className="arx-swatches-row">{all.slice(0, fixed).map(one)}</div>}
      {all.length > fixed && (
        <div className="arx-swatches-row" data-arx-last={fixed > 0 || undefined}>
          {all.slice(fixed).map((last, i) => one(last, fixed + i))}
        </div>
      )}
      <Changed model={model} />
    </div>
  );
}
export const Swatches = /* @__PURE__ */ define<SwatchesOptions, SwatchesHandle, SwatchesModel>("swatches", SwatchesModel, SwatchesView, defaults.swatches, begins.swatches);

// --- ColorWell -------------------------------------------------------------------------------------------------------------------------

/** What a hand begins with where there is none, or nobody knows it. */
const BLACK = 0xff;

class ColorWellModel extends Control<ColorWellOptions> implements ColorWellHandle {
  readonly #there = new There();
  #rgba = BLACK;
  isOpen = false;
  /** What is in its sheet, while that is open. */
  picker: ColorPickerHandle | null = null;

  constructor(stage: StageCore, options: Complete<ColorWellOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#rgba = readColour(options.value ?? "", options.alpha) ?? BLACK;
    this.#there.begins(options.value, options.allowEmpty && options.value === "");
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "color");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return this.hasNonePlace() ? 2 : 1;
  }
  protected override stopAfter(_name: string, was: number): number {
    return Math.min(was, this.stops() - 1);
  }
  value(): string {
    return this.#there.has() ? writeColour(this.#rgba, this.options.alpha) : "";
  }
  /** Seen through all the way while there is none. */
  rgba(): number {
    return this.#there.has() ? this.#rgba : 0;
  }
  /** As text, so that another one is another text. */
  #whole(): string {
    return this.#there.text(this.value());
  }

  // --- None, and what nobody knows ----------------------------------------------------------------------------------------------

  override valueIs(): Has {
    return this.#there.is();
  }
  known(): boolean {
    return this.#there.known();
  }
  isEmpty(): boolean {
    return this.#there.isNone();
  }
  /** At the end of the row. Its room stays while there is none, so that nothing moves. */
  hasNonePlace(): boolean {
    return this.options.allowEmpty && !this.isEmpty();
  }
  noneName(): string {
    const { onStage: stage } = this;
    return stage.word("label_and_part", { label: this.label() || stage.word("color"), part: stage.word("none") });
  }
  #is(rgba: number, has: Has): void {
    const to = has === "value" ? rgba : BLACK;
    if (this.#there.becomes(has) || to !== this.#rgba) {
      this.#rgba = to;
      this.changed();
    }
  }
  setUnknown(): void {
    this.#is(BLACK, "unknown");
    this.picker?.setRgba(this.#rgba);
  }
  clear(): void {
    this.setValue("");
  }
  /** Where there may be none no more it is what it begins with, as one that is made so. */
  setAllowEmpty(allowEmpty: boolean): void {
    if (allowEmpty !== this.options.allowEmpty) {
      this.options.allowEmpty = allowEmpty;
      if (!allowEmpty && this.isEmpty()) {
        this.#there.becomes("value");
      }
      this.changed();
    }
  }
  /** In one go, so they are done with it as well. */
  #takesNone(): void {
    if (!this.takeDial(0)) {
      return;
    }
    const tell = () => {
      this.byHand(() => this.clear());
      this.tell(this.options.onChange, "", 0);
    };
    if (this.isKept(tell, this.options.onDone, () => this.isEmpty(), true)) {
      this.#sayDone();
    }
  }
  whyNot(text: string): Reason | null {
    if (!text && this.options.allowEmpty) {
      return null;
    }
    const id = colour.whyNotColour(text, this.options.alpha);
    return id && this.onStage.because(id);
  }
  setValue(text: string): boolean {
    const none = text === "" && this.options.allowEmpty;
    const rgba = none ? BLACK : readColour(text, this.options.alpha);
    if (rgba === null) {
      return false;
    }
    this.picker?.setRgba(rgba);
    this.#is(rgba, none ? "none" : "value");
    return true;
  }
  protected override takes(key: keyof ColorWellOptions, value: Complete<ColorWellOptions>[keyof ColorWellOptions]): boolean {
    if (key === "value") {
      if (value === null) {
        this.setUnknown();
      } else {
        this.setValue(value as string);
      }
      return true;
    }
    if (key === "allowEmpty") {
      this.setAllowEmpty(value as boolean);
      return true;
    }
    if (key === "alpha") {
      this.options.alpha = value as boolean;
      this.#rgba = value ? this.#rgba : colour.withAlpha(colour.rgbOf(this.#rgba), 255);
      return true;
    }
    return false;
  }
  override changed(): void {
    if (this.onStage.stopOf(this) >= this.stops()) {
      this.onStage.shift(this, this.stops() - 1);
    }
    super.changed();
    this.begun.is(this.#whole(), this.isByHand());
  }
  picked(rgba: number): void {
    if (rgba !== this.#rgba || !this.#there.has()) {
      this.byHand(() => this.#is(rgba, "value"));
      this.tell(this.options.onChange, this.value(), rgba);
    }
  }
  open(): void {
    if (!this.isOpen) {
      this.isOpen = true;
      this.begun.at(this.#whole());
      this.notify();
    }
  }
  /** Whoever closed it: what a person set there is what they want by then. */
  closed(): void {
    const was = this.isOpen;
    this.isOpen = false;
    this.notify();
    if (was && this.known() && this.begun.other() && this.canBeUsed()) {
      this.#sayDone();
    }
  }
  #sayDone(): void {
    this.begun.at(this.#whole());
    this.tell(this.options.onDone, this.value(), this.rgba());
  }
  override shut(): void {
    this.closed();
  }
  /** What it was opened for is held at once. */
  opened(): void {
    if (this.picker instanceof ColorPickerModel) {
      this.picker.setRgba(this.#rgba);
      this.onStage.focus(this.picker, 0, true);
    }
  }
  override activate(stop: number): void {
    if (stop) {
      this.#takesNone();
    } else {
      this.open();
    }
  }
  called(): string {
    const { onStage: stage } = this;
    return stage.word("label_and_value", { label: this.label() || stage.word("color"), value: this.value() || stage.word(this.#there.word()) });
  }
  override describe(): Affordance[] {
    return [this.action({ label: this.called() })];
  }
  override perform(_id: string, operation: Operation): Result {
    if (operation.op === "set" || (operation.op === "invoke" && operation.option !== undefined)) {
      const [before, { option }] = [this.#whole(), operation];
      if (option === undefined || !this.byHand(() => this.setValue(option))) {
        return "bad_arguments";
      }
      const tell = () => this.#whole() !== before && this.tell(this.options.onChange, this.value(), this.rgba());
      // Somebody gave all of it, unless the app has put another one there
      if (this.isKept(tell, this.options.onDone, () => this.#whole())) {
        this.#sayDone();
      }
      return "done";
    }
    if (operation.op !== "invoke") {
      return "unsupported";
    }
    this.open();
    return "done";
  }
}

function ColorWellView({ model }: ViewProps<ColorWellModel>): ReactNode {
  const { tiny } = model.onStage.metrics;
  const [id, label] = [model.isOpen ? model.id() : "", model.labelShown()];
  const sliders = model.options.layout === "sliders";
  const may = model.options.allowEmpty;
  const [bit, is] = [model.onStage.skin.one_bit, model.valueIs()];
  const well = (
    <button
      type="button"
      {...(may ? { ref: model.stopRef(0), "data-arx-mark": model.dialMark(0), "aria-describedby": model.describedBy() } : rootProps(model, 0, true))}
      className={may ? "arx-well" : "arx-row arx-well"}
      aria-haspopup="dialog"
      aria-expanded={model.isOpen}
      aria-label={model.called()}
      disabled={!model.enabled()}
      {...pressProps(model, () => model.tapped(0))}
    >
      <span className="arx-row-words">
        <span className="arx-line">{label}</span>
        <Changed model={model} />
      </span>
      {is === "value" ? (
        <Swatch rgba={model.rgba()} bit={bit} />
      ) : (
        <span className="arx-swatch arx-swatch-none" aria-hidden="true">
          {is === "unknown" && UNKNOWN}
        </span>
      )}
    </button>
  );
  return (
    <>
      {may ? (
        <div {...rootProps(model)} className="arx-row arx-well-row">
          {well}
          {model.hasNonePlace() ? (
            <button type="button" className="arx-field-none" aria-label={model.noneName()} ref={model.stopRef(1)} disabled={!model.enabled()} data-arx-mark={model.dialMark(1)} {...pressProps(model, () => model.tapped(1))}>
              <Icon icon="cross" size={sizes.icon.small} />
            </button>
          ) : (
            <span className="arx-field-none" />
          )}
        </div>
      ) : (
        well
      )}
      {model.isOpen && (
        <OpenerContext value={model}>
          <Sheet title={sliders || tiny ? "" : label} id={`${id}-sheet`} onClosed={() => model.closed()}>
            <WellPicker model={model} id={id} label={label} />
          </Sheet>
        </OpenerContext>
      )}
    </>
  );
}
export const ColorWell = /* @__PURE__ */ define<ColorWellOptions, ColorWellHandle, ColorWellModel>("color_well", ColorWellModel, ColorWellView, defaults.color_well, begins.color_well);

function WellPicker({ model, id, label }: { model: ColorWellModel; id: string; label: string }): ReactNode {
  const { layout, alpha } = model.options;
  const sliders = layout === "sliders";
  const close = useOpenIn(() => model.opened());
  return (
    <>
      <ColorPicker
        label={sliders ? label : ""}
        id={`${id}-picker`}
        defaultSaturation={100}
        defaultAlpha={alpha ? 100 : -1}
        layout={layout}
        size={sliders || model.onStage.metrics.tiny ? 0 : model.onStage.px(300)}
        onRgba={(rgba) => model.picked(rgba)}
        ref={(handle) => {
          model.picker = handle;
        }}
      />
      <Button id={`${id}-done`} label={model.onStage.word("done")} size="small" onPress={close} />
    </>
  );
}
