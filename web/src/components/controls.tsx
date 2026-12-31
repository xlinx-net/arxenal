import type { ReactNode } from "react";
import { Control, idOr } from "../core/control.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import { invoked, Listed, Toggling } from "../core/shared.ts";
import { besideWords } from "../react/fits.ts";
import type { StageCore } from "../core/stage.ts";
import type { CommonProps, Complete, Icon as IconSource } from "../core/types.ts";
import {
  type ButtonHandle,
  type ButtonOptions,
  type CheckboxHandle,
  type CheckboxOptions,
  type ChipHandle,
  type ChipOptions,
  type IconButtonHandle,
  type IconButtonOptions,
  type RadioHandle,
  type RadioOptions,
  type SegmentedHandle,
  type SegmentedOptions,
  type Size,
  type ToggleHandle,
  type ToggleOptions,
  type Tone,
  type Variant,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { vars } from "../react/parts.tsx";

const iconSizes: Record<Size, number> = sizes.icon;
export const iconSize = (size: Size) => iconSizes[size];

// --- Buttons -----------------------------------------------------------------------------------------------------------

/** What icon_button has only on the web: whether it is busy, as the option of a button. */
export interface BusyProps {
  /** As set_loading(). */
  loading?: boolean;
}

/** What button and icon_button share, as a button. */
interface Face {
  words: string;
  icon: IconSource | null;
  variant: Variant;
  tone: Tone;
  size: Size;
  primary: boolean;
}

abstract class Pressing<O extends { onPress?: (() => void) | null; icon?: IconSource | null; loading?: boolean }> extends Control<O> {
  abstract face(): Face;

  loading(): boolean {
    return this.options.loading ?? false;
  }
  setLoading(loading: boolean): void {
    if (loading !== this.loading()) {
      (this.options as BusyProps).loading = loading;
      this.changed();
    }
  }
  setIcon(icon: IconSource | null): void {
    (this.options as { icon?: IconSource | null }).icon = icon;
    this.notify();
  }
  onPress(told: (() => void) | null): void {
    (this.options as { onPress?: (() => void) | null }).onPress = told;
  }
  /** For who doesn't see it, where it shows no words. */
  named(): string {
    const { onStage: stage } = this;
    const [label, part] = [this.label(), stage.word("busy")];
    return !this.loading() ? label : label ? stage.word("label_and_part", { label, part }) : part;
  }
  /** Also while it is busy: a second press on it does nothing, and never goes to something else. */
  override stops(): number {
    return 1;
  }
  override activate(): void {
    if (!this.loading()) {
      this.tell(this.options.onPress);
    }
  }
  override describe(): Affordance[] {
    return [this.action({ enabled: this.enabled() && !this.loading(), primary: this.face().primary })];
  }
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => this.activate());
  }
}

class ButtonModel extends Pressing<ButtonOptions> implements ButtonHandle {
  override wants(): string {
    return idOr(this.options.id, this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override face(): Face {
    const { icon, variant, tone, size, primary, label } = this.options;
    return { words: label ? this.labelShown() : "", icon, variant, tone, size, primary };
  }
}

class IconButtonModel extends Pressing<IconButtonOptions & BusyProps> implements IconButtonHandle {
  override wants(): string {
    return idOr("", this.options.label);
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override face(): Face {
    const { icon, variant, size } = this.options;
    return { words: "", icon, variant, tone: variant === "solid" ? "primary" : "neutral", size, primary: false };
  }
}

function ButtonView({ model }: ViewProps<ButtonModel | IconButtonModel>): ReactNode {
  const { words, icon, variant, tone, size } = model.face();
  const busy = model.loading();
  return (
    <button
      type="button"
      {...rootProps(model as Control, 0, true)}
      {...pressProps(model as Control, () => model.tapped(0))}
      className="arx-button arx-look"
      data-arx-variant={variant}
      data-arx-tone={!model.enabled() && variant === "solid" ? "neutral" : tone}
      data-arx-size={size}
      data-arx-bare={!words || undefined}
      disabled={!model.enabled()}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      aria-label={words ? model.heardName() : model.named() || model.nameless("action")}
    >
      <span className="arx-face" data-arx-hush={busy || undefined}>
        {icon && <Icon icon={icon} size={iconSizes[size]} />}
        {words && <span className="arx-line">{words}</span>}
      </span>
      {busy && <SpinnerDrawing size={iconSizes[size]} label={model.onStage.word("busy")} />}
    </button>
  );
}

/** What turns while something is being done. */
export function SpinnerDrawing({ size, label }: { size: number; label?: string }): ReactNode {
  return (
    <svg className="arx-spinner" viewBox="-12 -12 24 24" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"} style={vars({ "--size": size })}>
      <path className="arx-spinner-arc" d="M11 0A11 11 0 1 1 0 -11" pathLength={1} />
      <g className="arx-spinner-steps">
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} y1={-11} y2={-6.5} transform={`rotate(${i * 45})`} style={vars({ "--i": i })} />
        ))}
      </g>
    </svg>
  );
}

export const Button = /* @__PURE__ */ define<ButtonOptions, ButtonHandle, ButtonModel>("button", ButtonModel, ButtonView, defaults.button);
export const IconButton = /* @__PURE__ */ define<IconButtonOptions, IconButtonHandle, IconButtonModel, BusyProps>("icon_button", IconButtonModel, ButtonView, {
  ...defaults.icon_button,
  loading: false,
});

// --- Choosing one ------------------------------------------------------------------------------------------------------

class SegmentedModel extends Listed<SegmentedOptions> implements SegmentedHandle {}
/** Where a button is, in pixels from the corner of all of them. */
export interface ButtonPlace {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}
/** What only the web has. */
export interface RadioLook {
  /** `buttons`: a button for each, and the one that is chosen is lit. */
  look?: "list" | "buttons";
  size?: Size;
  /** Of buttons: from one to the next, in pixels. Left out, it is the skin's. */
  gap?: number | null;
  /** Of buttons: beside each other and not below. */
  across?: boolean;
  /** Of buttons: where each is, in the order of `choices`, such as over what is printed on a panel. Then neither `gap` nor `across` matter. */
  places?: readonly ButtonPlace[];
}
class RadioModel extends Listed<RadioOptions & RadioLook> implements RadioHandle {}

function SegmentedView({ model }: ViewProps<SegmentedModel>): ReactNode {
  const natural = model.width() === "natural";
  const chosen = model.chosen();
  const choices = model.choices();
  return (
    <div
      {...rootProps(model)}
      className="arx-segmented"
      role="radiogroup"
      aria-label={model.label() || model.nameless("list")}
      data-arx-size={model.options.size}
      style={{ ...rootProps(model).style, ...besideWords(model.onStage, "segmented"), ...vars({ "--count": Math.max(1, choices.length), "--at": Math.max(0, chosen) }) }}
    >
      {chosen >= 0 && <span className="arx-segment-lit" />}
      {choices.map((choice, i) => (
        <button
          key={choice.id}
          type="button"
          role="radio"
          aria-checked={i === chosen}
          aria-label={choice.label ? undefined : choice.id}
          className="arx-segment"
          ref={model.stopRef(i)}
          disabled={!model.enabled()}
          tabIndex={model.tabIndex(i, chosen)}
          data-arx-mark={model.dialMark(i)}
          {...pressProps(model, () => model.tapped(i))}
        >
          {natural && <span className="arx-segment-beside" />}
          {choice.icon && <Icon icon={choice.icon} size={sizes.icon.small} />}
          {choice.label && <span className="arx-line">{choice.label}</span>}
          {natural && <span className="arx-segment-beside" />}
        </button>
      ))}
      <Changed model={model} />
    </div>
  );
}

function RadioButtons({ model }: { model: RadioModel }): ReactNode {
  const chosen = model.chosen();
  const { size, gap, across, places } = model.options;
  const root = rootProps(model);
  const placed = places.length > 0;
  const reach = placed ? { width: Math.max(...places.map((one) => one.left + one.width)), height: Math.max(...places.map((one) => one.top + one.height)) } : {};
  return (
    <div
      {...root}
      className="arx-radio-buttons"
      role="radiogroup"
      aria-label={model.label() || model.nameless("list")}
      data-arx-across={across || undefined}
      data-arx-placed={placed || undefined}
      style={{ ...root.style, ...reach, ...vars({ "--gap": gap === null ? undefined : `${gap}px` }) }}
    >
      {model.choices().map((choice, i) => (
        <button
          key={choice.id}
          type="button"
          role="radio"
          aria-checked={i === chosen}
          aria-label={choice.label ? undefined : choice.id}
          className="arx-button arx-look"
          data-arx-flat=""
          data-arx-size={size}
          data-arx-variant={i === chosen ? "solid" : "soft"}
          data-arx-tone={i === chosen && model.enabled() ? "primary" : "neutral"}
          ref={model.stopRef(i)}
          disabled={!model.enabled()}
          tabIndex={model.tabIndex(i, chosen)}
          data-arx-mark={model.dialMark(i)}
          style={placed ? { ...places[i], position: "absolute" } : undefined}
          {...pressProps(model, () => model.tapped(i))}
        >
          <span className="arx-face">
            {choice.icon && <Icon icon={choice.icon} size={iconSizes[size]} />}
            {choice.label && <span className="arx-line">{choice.label}</span>}
          </span>
        </button>
      ))}
      <Changed model={model} />
    </div>
  );
}

function RadioView({ model }: ViewProps<RadioModel>): ReactNode {
  const chosen = model.chosen();
  if (model.options.look === "buttons") {
    return <RadioButtons model={model} />;
  }
  const root = rootProps(model);
  return (
    <div {...root} className="arx-radio" role="radiogroup" aria-label={model.label() || model.nameless("list")} style={{ ...root.style, ...besideWords(model.onStage, "radio") }}>
      {model.choices().map((choice, i) => (
        <button
          key={choice.id}
          type="button"
          role="radio"
          aria-checked={i === chosen}
          className="arx-radio-one"
          ref={model.stopRef(i)}
          disabled={!model.enabled()}
          tabIndex={model.tabIndex(i, chosen)}
          data-arx-mark={model.dialMark(i)}
          {...pressProps(model, () => model.tapped(i))}
        >
          <span className="arx-radio-mark" />
          <span className="arx-line">{choice.label}</span>
        </button>
      ))}
      <Changed model={model} />
    </div>
  );
}

export const Segmented = /* @__PURE__ */ define<SegmentedOptions, SegmentedHandle, SegmentedModel>("segmented", SegmentedModel, SegmentedView, defaults.segmented, begins.segmented);
export const Radio = /* @__PURE__ */ define<RadioOptions, RadioHandle, RadioModel, RadioLook>("radio", RadioModel, RadioView, { ...defaults.radio, look: "list", size: "small", gap: null, across: false, places: [] }, begins.radio);

// --- On and off -----------------------------------------------------------------------------------------------------------

abstract class OnOff<O extends ToggleOptions | CheckboxOptions | ChipOptions> extends Toggling<O> {
  constructor(stage: StageCore, options: Complete<O>, common: CommonProps) {
    super(stage, options, common, options.on as boolean | null);
  }
  protected override takes(key: keyof O, value: Complete<O>[keyof O]): boolean {
    if (key === "on") {
      if (value === null) {
        this.forget();
      } else {
        this.setOn(value as boolean);
      }
      return true;
    }
    return false;
  }
}

class ToggleModel extends OnOff<ToggleOptions> implements ToggleHandle {
  setUnknown(): void {
    this.forget();
  }
  /** That nobody knows it. Otherwise nothing, as the browser says how it is. */
  reads(): string {
    const { onStage: stage } = this;
    const [label, value] = [this.label(), stage.word("not_known")];
    return this.known() ? "" : label ? stage.word("label_and_value", { label, value }) : value;
  }
}
class CheckboxModel extends OnOff<CheckboxOptions> implements CheckboxHandle {}
/** What only the web has. */
export interface ChipSize {
  size?: Size;
}
class ChipModel extends OnOff<ChipOptions & ChipSize> implements ChipHandle {}

/** The switch itself, also for rows. */
export const SwitchDrawing = ({ on }: { on: boolean }): ReactNode => <span className="arx-switch" data-arx-on={on || undefined} />;

function ToggleView({ model }: ViewProps<ToggleModel>): ReactNode {
  const words = model.options.showsLabel ? model.labelShown() : "";
  const root = rootProps(model, 0, true);
  return (
    <button
      type="button"
      // A switch without a state is off to a browser, and one that is mixed is something else. So it is none while nobody knows it, and its name says that
      role={model.known() ? "switch" : undefined}
      aria-checked={model.known() ? model.on() : undefined}
      aria-label={model.reads() || (words ? model.heardName() : model.label() || model.nameless("toggle"))}
      {...root}
      data-arx-width={words ? root["data-arx-width"] : "natural"}
      className="arx-toggle"
      data-arx-bare={!words || undefined}
      disabled={!model.enabled()}
      {...pressProps(model, () => model.tapped(0))}
    >
      {words && <span className="arx-line">{words}</span>}
      {model.known() ? (
        <SwitchDrawing on={model.on()} />
      ) : (
        <span className="arx-switch-unknown" aria-hidden="true">
          --
        </span>
      )}
      <Changed model={model} />
    </button>
  );
}

function CheckboxView({ model }: ViewProps<CheckboxModel>): ReactNode {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={model.on()}
      aria-label={model.labelShown() ? model.heardName() : model.label() || model.nameless("toggle")}
      {...rootProps(model, 0, true)}
      className="arx-checkbox"
      disabled={!model.enabled()}
      {...pressProps(model, () => model.tapped(0))}
    >
      <span className="arx-checkbox-box" data-arx-on={model.on() || undefined}>
        {model.on() && <Icon icon="check" size={24} weight={1.4} />}
      </span>
      {model.labelShown() && <span className="arx-line">{model.labelShown()}</span>}
      <Changed model={model} />
    </button>
  );
}

function ChipView({ model }: ViewProps<ChipModel>): ReactNode {
  const { icon, size } = model.options;
  return (
    <button
      type="button"
      aria-pressed={model.on()}
      aria-label={model.labelShown() ? model.heardName() : model.label() || model.nameless("toggle")}
      {...rootProps(model, 0, true)}
      className="arx-button arx-look arx-chip"
      data-arx-size={size}
      data-arx-variant={model.on() ? "solid" : "soft"}
      data-arx-tone={model.on() && model.enabled() ? "primary" : "neutral"}
      disabled={!model.enabled()}
      {...pressProps(model, () => model.tapped(0))}
    >
      <span className="arx-face">
        {icon && <Icon icon={icon} size={iconSizes[size]} />}
        <span className="arx-line">{model.labelShown()}</span>
      </span>
      <Changed model={model} />
    </button>
  );
}

export const Toggle = /* @__PURE__ */ define<ToggleOptions, ToggleHandle, ToggleModel>("toggle", ToggleModel, ToggleView, defaults.toggle, begins.toggle);
export const Checkbox = /* @__PURE__ */ define<CheckboxOptions, CheckboxHandle, CheckboxModel>("checkbox", CheckboxModel, CheckboxView, defaults.checkbox, begins.checkbox);
export const Chip = /* @__PURE__ */ define<ChipOptions, ChipHandle, ChipModel, ChipSize>("chip", ChipModel, ChipView, { ...defaults.chip, size: "small" }, begins.chip);
