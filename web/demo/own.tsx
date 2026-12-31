// Two components that aren't the kit's own: steps of a pattern, and a lamp whose light is a number. The dial reaches them, others see them, and they look like the
// rest. Everything that they are made of is exported by @xlinx/arxenal, so an app can do the same: README.md, "A component of your own".
import { type ReactNode, useState } from "react";
import {
  type Affordance, Button, type By, type CommonProps, type Complete, Control, define, idOr, Page, pressProps, RangeInput, Ranged, type Operation, type Result, rootProps, type StageCore, switched, Text, type Touch, useDrag, type ViewProps,
} from "../src/index.ts";

// --- Steps: several toggles in one component ----------------------------------------------------------------------------------------------

export interface PatternOptions {
  label?: string;
  id?: string;
  count?: number;
  /** Those that are on, from 1: what the app says, or where it starts. */
  defaultOn?: readonly number[];
  on?: readonly number[];
  onChange?: ((on: readonly number[], by: By) => void) | null;
}
export class PatternModel extends Control<PatternOptions> {
  // 1. What it wants to be called, and what it adds to that for each thing that it offers
  override wants(): string {
    return idOr(this.options.id, this.options.label, "pattern");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override suffixes(): readonly string[] {
    return Array.from({ length: this.options.count }, (_, i) => `-${i + 1}`);
  }
  // 2. Where the dial stops on it, and what a press does there. A finger comes here as well
  override stops(): number {
    return this.options.count;
  }
  override activate(stop: number): void {
    this.put(stop + 1, !this.isOn(stop + 1));
  }
  // 3. What it is to others, and what they can do
  override describe(): Affordance[] {
    return this.suffixes().map((ending, i) => this.toggle(this.isOn(i + 1), { id: this.id() + ending, label: `${this.label()} ${i + 1}` }));
  }
  override perform(id: string, operation: Operation): Result {
    const step = Number(id.slice(this.id().length + 1));
    return switched(operation, this.isOn(step), () => this.put(step, !this.isOn(step)));
  }
  // 4. One place where a value changes: it is drawn and told to others by changed(), and the app hears of it last, by tell(), with who did it
  isOn(step: number): boolean {
    return this.options.on.includes(step);
  }
  put(step: number, on: boolean): void {
    this.options.on = on ? [...this.options.on, step].sort((a, b) => a - b) : this.options.on.filter((one) => one !== step);
    this.changed();
    this.tell(this.options.onChange, this.options.on);
  }
}
// 5. How it is drawn, in the colours of the skin. `rootProps` has what the stage and the skin need, `stopRef` is where a keyboard gets to
const PatternView = ({ model }: ViewProps<PatternModel>): ReactNode => (
  <div {...rootProps(model)} role="group" aria-label={model.label()} style={{ display: "flex", gap: 6, width: "100%" }}>
    {model.suffixes().map((ending, i) => (
      <button
        key={ending}
        type="button"
        ref={model.stopRef(i)}
        tabIndex={model.tabIndex(i)}
        aria-label={`${model.label()} ${i + 1}`}
        aria-pressed={model.isOn(i + 1)}
        disabled={!model.enabled()}
        data-arx-mark={model.dialMark(i)}
        style={{ flex: 1, height: 44, borderRadius: 8, background: model.isOn(i + 1) ? "var(--arx-primary-solid)" : "var(--arx-neutral-soft)", boxShadow: "inset 0 0 0 1px var(--arx-neutral-soft-line)" }}
        {...pressProps(model, () => model.tapped(i))}
      />
    ))}
  </div>
);
export const Pattern = define<PatternOptions, PatternModel, PatternModel>("pattern", PatternModel, PatternView, { label: "", id: "", count: 8, on: [], onChange: null }, { on: "defaultOn" });

// --- A lamp: one number, with everything that the kit's own ranges have ----------------------------------------------------------------------

export interface GlowOptions {
  label?: string;
  id?: string;
  value?: number;
  defaultValue?: number;
  onChange?: ((value: number) => void) | null;
}
class GlowModel extends Ranged<GlowOptions> {
  constructor(stage: StageCore, options: Complete<GlowOptions>, common: CommonProps) {
    super(stage, options, common);
  }
  /** Ends, steps, a scale and marks: a slider takes the same. */
  protected override scale() {
    return { value: this.options.value, min: 1, max: 1000, step: 1, unit: "lm", scale: "log" as const, steps: 60, marks: [{ value: 100 }] };
  }
  override touch(touch: Touch): boolean {
    const box = this.element?.getBoundingClientRect();
    if (touch.phase !== "drag" || !box?.height) {
      return false;
    }
    this.onStage.focus(this, 0, true);
    this.point((box.bottom - touch.y) / box.height);
    return true;
  }
}
const GlowView = ({ model }: ViewProps<GlowModel>): ReactNode => (
  <div {...rootProps(model, 0)} style={{ position: "relative", borderRadius: "50%", touchAction: "none", cursor: "pointer" }} {...pressProps(model, () => model.tapped(0))} {...useDrag(model)}>
    <svg width={140} height={140} viewBox="-70 -70 140 140" aria-hidden="true">
      <circle r={66} fill="var(--arx-neutral-soft)" />
      <circle r={12 + 50 * model.fraction()} fill="var(--arx-warning-solid)" />
      <text textAnchor="middle" dominantBaseline="central" fontSize={20} fill="var(--arx-warning-solid-ink)">
        {model.text()}
      </text>
    </svg>
    <RangeInput model={model} upright />
  </div>
);
export const Glow = define<GlowOptions, GlowModel, GlowModel>("glow", GlowModel, GlowView, { label: "", id: "", value: 1, onChange: null }, { value: "defaultValue" });

export function Own(): ReactNode {
  const [on, setOn] = useState<readonly number[]>([1, 5]);
  return (
    <Page title="Our own">
      <Pattern label="Kick" on={on} onChange={setOn} />
      <Text text={`Steps ${on.join(" ")}`} align="center" />
      <Glow label="Glow" defaultValue={100} />
      <Button label="Clear" variant="soft" tone="neutral" onPress={() => setOn([])} />
    </Page>
  );
}
