import { type ClipboardEvent, type MouseEvent, type ReactNode, useRef } from "react";
import * as colour from "../colour.ts";
import { isElement } from "../core/dom.ts";
import { Field, type Piece } from "../core/field.ts";
import type { Reason } from "../core/reasons.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText } from "../core/text.ts";
import type { Touch } from "../core/control.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import { type ColorPickerHandle, type GradientFieldHandle, type GradientFieldOptions, type GradientStop } from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import * as gradient from "../gradient.ts";
import { sizes } from "../generated/metrics.ts";
import { define, pressProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { OpenerContext, useOpenIn } from "../react/Overlay.tsx";
import { NativeRange, vars } from "../react/parts.tsx";
import { alongBand, ColorPicker } from "./colour.tsx";
import { Button } from "./controls.tsx";
import { FieldFrame, useFieldNames } from "./field.tsx";
import { InARow } from "./layout.tsx";
import { Sheet } from "./overlay.tsx";

/** One that has a name which it keeps while others come and go. */
interface Named extends gradient.Stop {
  name: number;
}
const START: Named[] = [
  { at: 0, rgba: 0x000000ff, name: 1 },
  { at: 1, rgba: 0xffffffff, name: 2 },
];

class GradientFieldModel extends Field<GradientFieldOptions> implements GradientFieldHandle {
  readonly what = "gradient";
  #stops = START;
  #next = 3;
  #grip = -1;
  /** What the app said, the last first, with the names that these had. One for each time that one came or went, and only a few. */
  #said: readonly { text: string; names: readonly number[] }[] = [];
  /** The one whose picker is open, by its name. */
  editing: number | null = null;

  constructor(stage: StageCore, options: Complete<GradientFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#hold(options.value);
  }
  stopsNow(): readonly Named[] {
    return this.#stops;
  }
  #count(): number {
    return this.#stops.length;
  }
  override suffixes(): readonly string[] {
    return ["-add", "-remove", "-colors"];
  }
  /** One for each colour, and a plus while there is room for another. */
  override parts(): number {
    return this.#count() + (this.#count() < gradient.MOST ? 1 : 0);
  }
  override stopName(stop: number): string {
    const one = this.#stops[stop];
    return one ? `color-${one.name}` : "add";
  }
  protected override stopAfter(name: string): number {
    return Array.from({ length: this.stops() }, (_, i) => this.stopName(i)).indexOf(name);
  }
  override holds(): boolean {
    return this.onStage.stopOf(this) !== this.#count();
  }
  /** Without a box around all of it. */
  override boxed(): boolean {
    return true;
  }
  override pieces(): Piece[] {
    return [];
  }
  /** It only takes what is pasted. */
  override takesLetters(): boolean {
    return false;
  }
  override partName(): string {
    return "";
  }
  written(rgba: number): string {
    return this.options.alpha ? colour.rgbaText(rgba) : colour.rgbText(colour.rgbOf(rgba));
  }
  value(): string {
    return gradient.write(this.#stops, this.options.alpha);
  }
  override said(): string {
    return this.value();
  }
  colors(): Required<GradientStop>[] {
    return this.#stops.map(({ at, rgba }) => ({ at, rgba: this.written(rgba) }));
  }
  override hasNote(): boolean {
    return true;
  }
  placeText(at: number): string {
    return numberText(Math.round(at * 100), 1, "%");
  }
  /** Where the one is that the dial is on. */
  override note(): string {
    const one = this.#stops[this.focusedStop()];
    return one ? this.placeText(one.at) : "";
  }
  #clear(rgba: number): boolean {
    return colour.alphaOf(rgba) < 255 && !this.options.alpha;
  }
  /** It always has two colours, and what it has is always known. */
  override clear(): void {}
  override setUnknown(): void {}
  protected override problemOfNone(): Reason | null {
    return this.problemOf("");
  }
  protected override hold(text: string): void {
    this.setValue(text);
  }
  protected override problemOf(text: string): Reason | null {
    const stops = gradient.parse(text);
    return this.because(!text ? "required" : !stops ? "not_a_gradient" : stops.some((one) => this.#clear(one.rgba)) ? "no_alpha_here" : null);
  }

  // --- Setting it --------------------------------------------------------------------------------------------------------------

  override shut(): void {
    this.editing = null; // Its picker, too
    this.notify();
  }
  #replace(stops: Named[]): void {
    const before = this.value();
    this.rearranged(() => {
      this.#stops = stops;
    });
    if (this.editing !== null && !stops.some((one) => one.name === this.editing)) {
      this.edited(); // Its picker goes with it
    }
    if (this.value() !== before) {
      this.changed();
    }
  }
  /** By a person. */
  #put(stops: Named[]): void {
    const before = this.value();
    this.#replace(stops);
    if (this.value() !== before) {
      this.outdated();
      this.tell(this.options.onChange, this.value());
    }
  }
  /**
   * Those at the same number stay the same ones, as nobody can say which is which. What the app said before is the one that it was, also if a person has added or taken away one since: so what
   * others meant for it still counts.
   */
  #hold(text: string, byApp = true): boolean {
    const stops = this.problemOf(text) ? null : gradient.parse(text);
    if (!stops) {
      return false;
    }
    const wanted = gradient.write(stops, true);
    const now = this.#stops.map((one) => one.name);
    if (wanted !== gradient.write(this.#stops, true)) {
      const before = this.#said.find((one) => one.text === wanted) ?? (stops.length === now.length ? null : (this.#said.find((one) => one.names.length === stops.length) ?? this.#said[0]));
      const names = (byApp && before?.names) || now;
      this.#replace(stops.map((one, i) => ({ ...one, name: names[i] ?? this.#next++ })));
    }
    if (byApp) {
      const names = this.#stops.map((one) => one.name);
      const same = names.join() === this.#said[0]?.names.join(); // Only other colours or places
      this.#said = [{ text: wanted, names }, ...this.#said.slice(same ? 1 : 0, 8)];
    }
    return true;
  }
  /** What the app says. The places are one thing, and a finger may be changing them. */
  setValue(text: string): boolean {
    return !this.problemOf(text) && (this.waitsFor("", () => void this.setValue(text)) || this.#hold(text));
  }
  protected override takes(key: keyof GradientFieldOptions, value: Complete<GradientFieldOptions>[keyof GradientFieldOptions]): boolean {
    if (key === "value") {
      this.setValue(value as string);
      return true;
    }
    if (key === "alpha") {
      this.options.alpha = value as boolean;
      this.#stops = value ? this.#stops : this.#stops.map((one) => ({ ...one, rgba: (one.rgba | 255) >>> 0 }));
      return true;
    }
    return false;
  }
  override take(text: string): boolean {
    const before = this.value();
    if (!this.#hold(text, false)) {
      return false;
    }
    if (this.value() !== before) {
      this.tell(this.options.onChange, this.value());
    }
    return true;
  }
  /** As far as its neighbours. */
  move(stop: number, at: number): void {
    const [before, after] = [this.#stops[stop - 1]?.at ?? 0, this.#stops[stop + 1]?.at ?? 1];
    this.#put(this.#stops.map((one, i) => (i === stop ? { ...one, at: clamp(before, at, after) } : one)));
  }
  recolor(name: number, rgba: number): void {
    this.#put(this.#stops.map((one) => (one.name === name ? { ...one, rgba: this.options.alpha ? rgba : (rgba | 255) >>> 0 } : one)));
  }
  #add(stop: gradient.Stop): number {
    const name = this.#next++;
    const after = this.#stops.findIndex((one) => one.at > stop.at);
    this.#put(this.#stops.toSpliced(after < 0 ? this.#count() : after, 0, { ...stop, name }));
    return name;
  }
  canTakeAway(): boolean {
    return this.#count() > gradient.LEAST;
  }
  takeAway(name: number): void {
    if (this.canTakeAway()) {
      this.#put(this.#stops.filter((one) => one.name !== name));
    }
  }

  // --- The dial and a finger --------------------------------------------------------------------------------------------------------

  /** By a percent, from one to the next. */
  protected override change(part: number, steps: number): void {
    const one = this.#stops[part];
    if (one) {
      const now = one.at * 100;
      const near = Math.round(now);
      const from = Math.abs(now - near) < 0.01 ? near : steps > 0 ? Math.floor(now) : Math.ceil(now);
      this.move(part, (from + clamp(-100, steps, 100)) / 100);
    }
  }
  override nextPart(): boolean {
    const one = this.#stops[this.dialed()];
    if (one) {
      this.edit(one.name);
    }
    return false;
  }
  /** Another one where there is most room, and the dial goes there, as it isn't where it should be yet. */
  override activate(stop: number): void {
    if (stop === this.#count()) {
      const name = this.#add(gradient.between(this.#stops));
      const at = this.#stops.findIndex((one) => one.name === name);
      if (at >= 0) {
        this.onStage.turnTo(this, at);
      }
    }
  }
  edit(name: number): void {
    if (this.editing === null) {
      this.editing = name;
      this.notify();
    }
  }
  edited(): void {
    this.editing = null;
    this.notify();
  }
  #under(x: number): number | null {
    const bar = this.element?.querySelector<HTMLElement>(".arx-gradient-way")?.getBoundingClientRect();
    return bar?.width ? clamp(0, Math.round((100 * (x - bar.left)) / bar.width) / 100, 1) : null;
  }
  /** The colour under a finger, or else one beside it. The one that is over its neighbours comes last. */
  #handleAt(x: number, y: number): number {
    const all = [...(this.element?.querySelectorAll<HTMLElement>(".arx-handle") ?? [])];
    const within = (by: number) =>
      all.flatMap((one, i) => {
        const box = one.getBoundingClientRect();
        return x >= box.left - by && x <= box.right + by && y >= box.top - by && y <= box.bottom + by ? [i] : [];
      });
    const under = within(0);
    const found = under.length ? under : within(this.onStage.px(6));
    return found.includes(this.focusedStop()) ? this.focusedStop() : (found.at(-1) ?? -1);
  }
  override touch(touch: Touch): boolean {
    if (touch.phase === "down") {
      this.#grip = this.#handleAt(touch.x, touch.y);
    } else if (touch.phase === "drag" && this.#grip >= 0 && Math.abs(touch.dx) >= Math.abs(touch.dy)) {
      const at = this.takeDial(this.#grip, true) ? this.#under(touch.x) : null;
      if (at !== null) {
        this.fingerHas();
        this.move(this.#grip, at);
      }
      return true;
    }
    return false;
  }
  /** One that is held already shows its colour. */
  pressedOn(stop: number): void {
    if (!this.usable()) {
      return;
    }
    const one = this.#stops[stop];
    if (!one) {
      const last = this.#count();
      if (this.takeDial(last) && last === this.#count()) {
        this.activate(last);
      }
    } else if (this.held() && this.focusedStop() === stop) {
      this.edit(one.name);
    } else if (this.takeDial(stop, true) && this.onStage.isQuiet()) {
      this.edit(one.name); // No dial is there that could move it, so nobody would know what a second tap is for
    }
  }

  // --- For others ----------------------------------------------------------------------------------------------------------------------

  override describe(): Affordance[] {
    const { onStage: stage } = this;
    const id = this.id();
    const part = (words: string) => stage.word("label_and_part", { label: this.called(), part: words });
    const items = this.#stops.map((one, i) => ({ id: this.stopName(i), label: gradient.write([one], this.options.alpha) }));
    return [
      ...super.describe(),
      ...this.#stops.flatMap(({ at, rgba }, i) => {
        const color = this.written(rgba);
        const [min, max] = [this.#stops[i - 1]?.at ?? 0, this.#stops[i + 1]?.at ?? 1];
        return [
          this.range(gradient.percentOf(at), gradient.percentOf(min), gradient.percentOf(max), 1, { id: `${id}-${this.stopName(i)}`, label: part(stage.word("part_place", { color })), unit: "%" }),
          this.action({ id: `${id}-${this.stopName(i)}-is`, label: part(color) }),
        ];
      }),
      ...(this.stops() > this.#count() ? [this.action({ id: `${id}-add`, label: part(stage.word("part_add")) })] : []),
      ...(this.canTakeAway() ? [this.action({ id: `${id}-remove`, label: part(stage.word("part_remove")), chooseFrom: `${id}-colors` })] : []),
      this.list({ items, itemsStart: 0, total: items.length, focused: -1 }, { id: `${id}-colors`, label: part(stage.word("part_colors")) }),
    ];
  }
  /** A colour with its place, as only that says where it goes. */
  #oneIn(text: string): gradient.Stop | null {
    const one = text.includes(",") || !text.includes("%") ? null : gradient.parse(`${text}, ${text}`)?.[0]; // One alone is no gradient
    return one && !this.#clear(one.rgba) ? one : null;
  }
  override perform(which: string, operation: Operation): Result {
    const id = this.id();
    if (which === id) {
      return super.perform(which, operation);
    }
    const rest = which.slice(id.length + 1);
    if (rest === "colors") {
      return "unsupported";
    }
    if (rest === "add" || rest === "remove") {
      if (operation.op !== "invoke") {
        return "unsupported";
      }
      if (rest === "add") {
        const one = operation.option === undefined ? gradient.between(this.#stops) : this.#oneIn(operation.option);
        if (one) {
          this.#add(one);
        }
        return one ? "done" : "bad_arguments";
      }
      if (operation.option === undefined) {
        return "bad_arguments";
      }
      const one = this.#stops.find((_, i) => this.stopName(i) === operation.option);
      if (one) {
        this.takeAway(one.name);
      }
      return one ? "done" : "unknown_option";
    }
    const at = this.#stops.findIndex((_, i) => rest === this.stopName(i) || rest === `${this.stopName(i)}-is`);
    const one = this.#stops[at];
    return !one ? "unknown" : rest.endsWith("-is") ? this.#colorBy(one, operation) : this.#placeBy(at, operation);
  }
  #placeBy(at: number, operation: Operation): Result {
    if (operation.op === "nudge") {
      return this.hasTold(() => this.change(at, operation.delta)) ? "done" : "no_effect";
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    if (operation.option || typeof operation.value !== "number") {
      return "bad_arguments";
    }
    this.move(at, operation.value / 100);
    return "done";
  }
  #colorBy(one: Named, operation: Operation): Result {
    if (operation.op !== "set" && operation.op !== "invoke") {
      return "unsupported";
    }
    if (operation.op === "invoke" && operation.option === undefined) {
      this.edit(one.name);
      return "done";
    }
    const rgba = colour.parse(operation.option ?? "")?.rgba;
    if (rgba === undefined || this.#clear(rgba)) {
      return "bad_arguments";
    }
    this.recolor(one.name, rgba);
    return "done";
  }
}

function GradientFieldView({ model }: ViewProps<GradientFieldModel>): ReactNode {
  const names = useFieldNames();
  const stage = model.onStage;
  const bit = stage.skin.one_bit;
  const stops = model.stopsNow();
  const on = model.focusedStop();
  const editing = stops.find((one) => one.name === model.editing);
  const plus = stops.length;
  const pasted = (event: ClipboardEvent) => {
    event.preventDefault();
    model.paste(event.clipboardData.getData("text"));
  };
  const press = (event: MouseEvent<HTMLElement>) => {
    const stop = isElement(event.target) ? event.target.closest<HTMLElement>("[data-stop]")?.dataset.stop : undefined;
    if (stop === undefined) {
      stage.tappedBeside();
    } else {
      model.pressedOn(Number(stop));
    }
  };
  return (
    <>
      <FieldFrame model={model} names={names} grouped press={press}>
        <span className="arx-gradient" onPaste={pasted}>
          <span
            className="arx-gradient-bar"
            data-arx-clear={model.options.alpha || undefined}
            style={bit ? undefined : vars({ "--band": `linear-gradient(to right, ${alongBand(stops, "var(--arx-size-gradient-handle-radius)")})` })}
          >
            <span className="arx-gradient-way">
              {stops.map(({ name, at, rgba }, i) => (
                <span
                  key={name}
                  className="arx-handle"
                  data-stop={i}
                  data-arx-held={(i === on && model.showsHeld()) || undefined}
                  data-arx-mark={model.dialMark(i)}
                  style={{ ...vars({ "--at": at, "--fill": colour.rgbText(colour.rgbOf(rgba)) }), zIndex: i === on ? 1 : undefined }}
                >
                  <NativeRange
                    model={model}
                    stop={i}
                    label={stage.word("label_and_part", { label: model.label() || stage.word("gradient"), part: stage.word("part_place", { color: model.written(rgba) }) })}
                    value={gradient.percentOf(at)}
                    min={0}
                    max={100}
                    step={1}
                    text={model.placeText(at)}
                    about={names.aside}
                    onSet={(percent) => model.move(i, percent / 100)}
                  />
                </span>
              ))}
            </span>
          </span>
          {plus < gradient.MOST && (
            <button
              type="button"
              className="arx-gradient-add"
              data-stop={plus}
              aria-label={stage.word("add")}
              ref={model.stopRef(plus)}
              disabled={!model.enabled()}
              data-arx-mark={model.dialMark(plus)}
              {...pressProps(model, () => model.pressedOn(plus))}
            >
              <Icon icon="plus" size={sizes.icon.small * 0.8} weight={1.2} />
            </button>
          )}
        </span>
      </FieldFrame>
      {editing && (
        <OpenerContext value={model}>
          <Sheet title={stage.metrics.tiny ? "" : model.labelShown()} id={`${model.id()}-sheet`} onClosed={() => model.edited()}>
            <StopPicker model={model} one={editing} />
          </Sheet>
        </OpenerContext>
      )}
    </>
  );
}
export const GradientField = /* @__PURE__ */ define<GradientFieldOptions, GradientFieldHandle, GradientFieldModel>("gradient_field", GradientFieldModel, GradientFieldView, defaults.gradient_field, begins.gradient_field);

function StopPicker({ model, one }: { model: GradientFieldModel; one: Named }): ReactNode {
  const { layout, alpha } = model.options;
  const stage = model.onStage;
  const id = model.id();
  const { name, rgba } = one;
  const picker = useRef<ColorPickerHandle>(null);
  const close = useOpenIn(() => picker.current?.setRgba(rgba));
  return (
    <>
      <ColorPicker
        id={`${id}-picker`}
        defaultSaturation={100}
        defaultAlpha={alpha ? 100 : -1}
        layout={layout}
        size={layout === "sliders" || stage.metrics.tiny ? 0 : stage.px(280)}
        onRgba={(now) => model.recolor(name, now)}
        ref={picker}
      />
      <InARow>
        {model.canTakeAway() && (
          <Button
            id={`${id}-take-away`}
            label={stage.word("remove")}
            size="small"
            variant="soft"
            tone="danger"
            onPress={() => {
              close();
              model.takeAway(name);
            }}
          />
        )}
        <Button id={`${id}-done`} label={stage.word("done")} size="small" onPress={close} />
      </InARow>
    </>
  );
}
