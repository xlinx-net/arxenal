// A field with a puck that moves two things at once, and below it what those are. The value is the truth: with another thing on an axis the puck goes to where that one is,
// and nothing is changed by it.
import type { MouseEvent, ReactNode } from "react";
import { type Arrow, idOr, type Said, type Touch } from "../core/control.ts";
import { Parted, type RangePiece } from "../core/parted.ts";
import { type Says, Way } from "../core/ranges.ts";
import { idsOf } from "../core/semantics.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import { type XyFieldHandle, type XyFieldOptions, type XyTarget } from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { Changed, define, PartContext, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { NativeRange, PartMark, useDrag, vars } from "../react/parts.tsx";
import { Select } from "./choose.tsx";
import { partOf } from "./sensed.tsx";
import { Head } from "./values.tsx";

type Target = Required<XyTarget>;
type Axis = "x" | "y";
const axes = ["x", "y"] as const;

export class XyFieldModel extends Parted<XyFieldOptions> implements XyFieldHandle {
  #targets: Target[] = [];
  #dragged = false;
  still = false;
  /** What a finger goes on. */
  surface: HTMLElement | null = null;

  constructor(stage: StageCore, options: Complete<XyFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#targets = this.#from(options.targets);
    this.#build();
  }
  #from(targets: readonly XyTarget[]): Target[] {
    const ids = idsOf(targets.length, (i) => targets[i] ?? {});
    return targets.map((one, i) => {
      const all = { label: "", value: 0, min: 0, max: 100, step: 1, unit: "", marks: [], scale: null, steps: 0, resetTo: null, says: null, ...one, id: ids[i] ?? "" };
      return { ...all, value: new Way(all).kept(all.value) };
    });
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "xy");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override suffixes(): readonly string[] {
    return ["-x", "-y"];
  }
  override reserves(): readonly string[] {
    return [...this.suffixes(), ...(this.options.canChoose ? axes.flatMap((axis) => [`-${axis}-target`, `-${axis}-target-options`]) : [])];
  }
  named(): string {
    return this.label() || this.onStage.word("xy_field");
  }

  // --- What the axes are for ------------------------------------------------------------------------------------------------------------------------

  targets(): readonly Target[] {
    return this.#targets;
  }
  #target(id: string): Target | undefined {
    return this.#targets.find((one) => one.id === id);
  }
  #for(axis: Axis): Target | undefined {
    return this.#target(this.options[axis]);
  }
  x(): string {
    return this.options.x;
  }
  y(): string {
    return this.options.y;
  }
  /** One whose target is gone is for the first one that is free. */
  #settleAxes(): void {
    const first = (not: string) => this.#targets.find((one) => one.id !== not)?.id ?? "";
    const x = this.#target(this.options.x) ? this.options.x : first(this.#target(this.options.y) ? this.options.y : "");
    const y = this.#target(this.options.y) && this.options.y !== x ? this.options.y : first(x);
    Object.assign(this.options, { x, y });
  }
  /** Its two ranges are always there, also without anything to be for: a place that comes and goes would move what is after it. */
  #build(): void {
    this.#settleAxes();
    const { sprung } = this.options;
    const pieces = axes.map((axis): RangePiece => {
      const one = this.#for(axis);
      const way = new Way(one ?? { min: 0, max: 100, step: 1 });
      return { kind: "range", ending: `-${axis}`, enabled: one !== undefined, way, value: one?.value ?? 0, unit: one?.unit ?? "", sprung, standard: one?.resetTo ?? (sprung ? way.kept(0) : null) };
    });
    this.setPieces(pieces, [[0, 1]]);
  }
  /** False, and nothing changed, if there is none of them or they are the same. The puck is where these values are. */
  choose(x: string, y: string): boolean {
    if (!this.#target(x) || !this.#target(y) || x === y) {
      return false;
    }
    if (x !== this.options.x || y !== this.options.y) {
      Object.assign(this.options, { x, y });
      this.still = false;
      this.#build();
      this.changed();
    }
    return true;
  }
  /** A person chose it for one axis. What the other one has swaps them. */
  picked(axis: Axis, id: string): void {
    const { x, y } = this.options;
    const [mine, other] = axis === "x" ? [x, y] : [y, x];
    if (id !== mine && this.#target(id)) {
      const theirs = other === id ? mine : other;
      if (this.choose(axis === "x" ? id : theirs, axis === "x" ? theirs : id)) {
        this.tell(this.options.onChoose, this.options.x, this.options.y);
      }
    }
  }
  setTargets(targets: XyTarget[]): void {
    this.options.targets = targets;
    this.#hear(targets);
    this.#build();
    this.changed();
  }
  /** What the app says that they are. What a finger has stays where that is, and what these say of it waits. */
  #hear(targets: readonly XyTarget[]): void {
    const before = this.#targets;
    this.#targets = this.#from(targets).map((one) => {
      const was = before.find((other) => other.id === one.id);
      return was && this.waitsFor(one.id, () => void this.set(one.id, one.value)) ? { ...one, value: new Way(one).kept(was.value) } : one;
    });
  }
  setSays(target: string, says: Says): boolean {
    const one = this.#target(target);
    if (one) {
      this.#targets = this.#targets.map((other) => (other === one ? { ...one, says } : other));
      this.#build();
      this.changed();
    }
    return one !== undefined;
  }
  protected override takes(key: keyof XyFieldOptions, value: Complete<XyFieldOptions>[keyof XyFieldOptions]): boolean {
    if (key === "targets") {
      const before = JSON.stringify(this.#targets);
      this.#hear(value as XyTarget[]); // Also if only functions in them are others
      if (JSON.stringify(this.#targets) !== before) {
        this.changed();
      }
      return true;
    }
    return key === "x" || key === "y"; // Both together, once their targets are known
  }
  protected override tookOver(next: Complete<XyFieldOptions>, said: Said): void {
    const before = `${this.options.x} ${this.options.y}`;
    // Swapped, neither of them is another one than the other has meanwhile
    Object.assign(this.options, { ...(said.x ? { x: next.x } : {}), ...(said.y ? { y: next.y } : {}) });
    this.#build();
    if (before !== `${this.options.x} ${this.options.y}`) {
      this.changed();
    }
  }

  // --- Their values -----------------------------------------------------------------------------------------------------------------------------------

  /** Whether an axis is for it or not. */
  value(target: string): number {
    return this.#target(target)?.value ?? Number.NaN;
  }
  set(target: string, value: number): boolean {
    const one = this.#target(target);
    if (one && !this.waitsFor(target, () => void this.set(target, value))) {
      this.#is(one, new Way(one).kept(value, one.value));
      this.still = false;
      this.#build();
      this.changed();
    }
    return one !== undefined;
  }
  #is(one: Target, value: number): void {
    this.#targets = this.#targets.map((other) => (other === one ? { ...one, value } : other));
  }
  protected override pieceChanged(index: number): void {
    const piece = this.piece(index);
    const one = this.#for(index ? "y" : "x");
    if (one && piece?.kind === "range") {
      this.#is(one, piece.value);
      this.tell(this.options.onChange, one.id, piece.value);
    }
  }
  /** One that can't be changed now is a target, on whichever axis it is. */
  override partName(index: number): string {
    return this.#for(axes[index] ?? "x")?.id ?? "";
  }
  protected override placeFor(): number {
    return -1; // One place is for two, so each has a mark of its own
  }
  protected override saysOf(index: number): Says | undefined {
    return this.#for(axes[index] ?? "x")?.says;
  }
  override pieceName(index: number): string {
    return this.onStage.word("label_and_part", { label: this.named(), part: this.axisName(axes[index] ?? "x") });
  }
  axisName(axis: Axis): string {
    const one = this.#for(axis);
    return one ? this.targetName(one) : this.onStage.word(axis === "x" ? "part_x" : "part_y");
  }
  /** What others hear for one of them, and what a person chooses it by. */
  targetName(one: Target): string {
    return this.heardPart(one.id, one.label || one.id);
  }
  /** Of one that can be changed. */
  #way(index: number): { piece: RangePiece; way: Way } | null {
    const piece = this.piece(index);
    return piece?.kind === "range" && this.isFree(index) ? { piece, way: piece.way } : null;
  }
  /** Where the puck is, in shares. */
  share(index: number): number {
    const piece = this.piece(index);
    return piece?.kind === "range" ? piece.way.place(piece.value) : 0;
  }
  /** Where a spring goes, in shares. */
  restShare(index: number): number {
    const piece = this.piece(index);
    return piece?.kind === "range" && piece.enabled !== false ? piece.way.place(piece.way.kept(piece.standard ?? 0)) : 0;
  }
  /** A person at two dials went so many steps with each. */
  nudge(x: number, y: number): void {
    this.still = false;
    for (const [index, steps] of [x, y].entries()) {
      const at = this.#way(index);
      if (at && steps) {
        this.put(index, at.way.moved(at.piece.value, steps));
      }
    }
  }
  override turned(steps: number): void {
    this.still = false;
    super.turned(steps);
  }
  override released(): void {
    super.released();
    if (this.options.sprung) {
      this.still = false;
      for (const index of [0, 1]) {
        const at = this.#way(index);
        if (at) {
          this.put(index, at.way.kept(at.piece.standard ?? 0));
        }
      }
    }
  }
  /** The arrows of a keyboard go where they point, so they say themselves which of the two is meant. */
  override arrow(arrow: Arrow): number {
    if (this.held()) {
      const part = arrow === "up" || arrow === "down" ? 1 : 0;
      if (!this.isFree(part)) {
        return 0; // And it never moves the other one
      }
      if (part !== this.part()) {
        this.setPart(part);
        this.onStage.goOn(this, 0);
      }
      return arrow === "right" || arrow === "up" ? 1 : -1;
    }
    return arrow === "right" || arrow === "down" ? 1 : -1;
  }

  // --- A finger ----------------------------------------------------------------------------------------------------------------------------------------

  /** `drags`: a finger goes on with it, and otherwise it was a tap. */
  #goTo(clientX: number, clientY: number, drags: boolean): void {
    const box = this.surface?.getBoundingClientRect();
    if (!box?.width || !box.height) {
      return;
    }
    const inset = this.onStage.metrics.tiny ? 4 : this.onStage.px(20);
    const along = (at: number, from: number, room: number) => clamp(0, (at - from - inset) / Math.max(1, room - 2 * inset), 1);
    this.still = drags;
    for (const [index, share] of [along(clientX, box.left, box.width), 1 - along(clientY, box.top, box.height)].entries()) {
      const at = this.hasDial() ? this.#way(index) : null; // The app may have taken it away as it heard of the first
      if (at) {
        if (drags) {
          this.fingerHas(this.partName(index));
        }
        this.put(index, at.way.under(share));
      }
    }
  }
  override touch(touch: Touch): boolean {
    if (touch.phase !== "drag") {
      const was = this.#dragged;
      this.#dragged = false;
      if (was && touch.phase !== "down" && this.options.sprung && this.held()) {
        this.onStage.letGo();
      }
      return false;
    }
    if (!this.canUse(0)) {
      return false;
    }
    if (this.held() || this.takeDial(0, true)) {
      this.#dragged = true;
      this.#goTo(touch.x, touch.y, true);
    }
    return true;
  }
  /** A tap holds nothing for long enough to move a spring. */
  pressed(event: MouseEvent): void {
    if (this.takeDial(0, true) && !this.options.sprung && event.detail > 0) {
      this.#goTo(event.clientX, event.clientY, false);
    }
  }
  /** Both values, across from its label. If one of them has no words now, it says which one the other is. */
  aside(): string {
    const { onStage: stage } = this;
    const both = axes.map((axis, i) => ({ name: this.writtenPart(this.options[axis], this.axisName(axis)), value: this.written(i) }));
    const [only, ...more] = both.filter(({ value }) => value);
    return only?.name && !more.length ? stage.word("name_and_value", only) : stage.joined(...both.map(({ value }) => value));
  }
  reads(): string {
    const { onStage: stage } = this;
    const all = axes.map((axis, i) => stage.word("name_and_value", { name: this.axisName(axis), value: this.#for(axis) ? this.heard(i) : stage.word("not_set") }));
    return stage.word("label_and_value", { label: this.named(), value: stage.joined(...all) });
  }
}

function XyFieldView({ model }: ViewProps<XyFieldModel>): ReactNode {
  const { onStage: stage } = model;
  const { size, tone, canChoose, sprung } = model.options;
  const { tiny } = stage.metrics;
  const hand = model.inHand();
  const turns = model.showsHeld() ? hand : -1;
  const root = rootProps(model);
  const targets = model.targets();
  const [x, y] = [model.share(0), model.share(1)];
  const off = (index: number) => model.off(model.partName(index)) !== undefined;
  const [restX, restY] = [model.restShare(0), model.restShare(1)];
  return (
    <div {...root} className="arx-xy" role="group" aria-label={model.reads()} style={{ ...root.style, ...(size > 0 ? vars({ "--side": `${size}px` }) : {}) }}>
      <Head label={model.labelShown()} value={model.aside()} strong={model.handSeen() >= 0} />
      <div
        className="arx-xy-surface arx-look"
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
        <span className="arx-xy-in" aria-hidden="true" data-arx-gliding={model.still ? undefined : ""} style={vars({ "--x": x, "--y": y })}>
          {/* The marks of each go across the field, with their words at the edge */}
          {[0, 1].flatMap((index) => {
            const piece = model.piece(index);
            const on = piece?.kind === "range" ? piece.way.markAt(piece.value) : null;
            return piece?.kind !== "range"
              ? []
              : piece.way.marks.map((mark) => (
                  <span key={`${index} ${mark.value}`} className="arx-xy-mark" data-arx-axis={axes[index]} data-arx-on={mark === on || undefined} data-arx-tone={mark === on ? tone : undefined} style={vars({ "--at": piece.way.place(mark.value) })}>
                    {!tiny && mark.word && <span data-arx-late={piece.way.place(mark.value) > 0.8 || undefined}>{mark.word}</span>}
                  </span>
                ));
          })}
          {/* Along what the dial moves */}
          {turns !== 1 && <span className="arx-xy-across" data-arx-held={turns === 0 || undefined} data-arx-off={off(0) || undefined} />}
          {turns !== 0 && <span className="arx-xy-upright" data-arx-held={turns === 1 || undefined} data-arx-off={off(1) || undefined} />}
          {sprung && (restX !== x || restY !== y) && <span className="arx-xy-rest" style={vars({ "--x": restX, "--y": restY })} />}
          <span className="arx-xy-puck" data-arx-tone={tone} data-arx-off={!model.canUse(0) || undefined} />
          <PartMark model={model} part={model.partName(0)} around="across" />
          <PartMark model={model} part={model.partName(1)} around="upright" />
        </span>
        {axes.map((axis, index) => {
          const piece = model.piece(index);
          if (piece?.kind !== "range") {
            return null;
          }
          const { way, value } = piece;
          const at = way.scaled ? { value: way.at(value), min: 0, max: way.steps, step: 1 } : { value, min: way.min, max: way.max, step: way.step };
          return (
            <NativeRange key={axis} model={model} part={index} label={model.pieceName(index)} {...at} text={model.heard(index)} off={model.off(model.partName(index))} upright={index === 1} onSet={(to) => piece.enabled !== false && model.put(index, way.scaled ? way.value(to) : way.fit(to))} />
          );
        })}
      </div>
      {canChoose && (
        <span className="arx-xy-choosers">
          {axes.map((axis) => {
            const part = stage.word(axis === "x" ? "part_x" : "part_y");
            return (
              <PartContext key={axis} value={partOf(model, `-${axis}-target`)}>
                <Select
                  label={part}
                  aria-label={model.label() ? stage.word("label_and_part", { label: model.label(), part }) : undefined}
                  choices={targets.map((one) => ({ id: one.id, label: model.targetName(one) }))}
                  chosen={targets.findIndex((one) => one.id === model.options[axis])}
                  width="fill"
                  disabled={!model.enabled()}
                  whyDisabled={model.whyDisabled()}
                  onChange={(index) => model.picked(axis, targets[index]?.id ?? "")}
                />
              </PartContext>
            );
          })}
        </span>
      )}
      <Changed model={model} />
    </div>
  );
}
export const XyField = /* @__PURE__ */ define<XyFieldOptions, XyFieldHandle, XyFieldModel>("xy_field", XyFieldModel, XyFieldView, defaults.xy_field, begins.xy_field);
