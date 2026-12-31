// Near and far, how full, how heavy, and a pulse.
import type { ReactNode } from "react";
import { numberText } from "../core/text.ts";
import {
  type DistanceHandle,
  type DistanceOptions,
  type PresenceHandle,
  type PresenceOptions,
  type PulseHandle,
  type PulseOptions,
  type ScaleHandle,
  type ScaleOptions,
  type TankHandle,
  type TankOptions,
  type Zone,
} from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { define, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { vars } from "../react/parts.tsx";
import { known, rounded, unitOf, written } from "../sensors.ts";
import { LargeNumber, Reading, ReadingView, Sensed, SensedFrame, sentence, shareIn, UNKNOWN, wordsOfZone, zoneAt } from "./sensed.tsx";

// --- Distance ----------------------------------------------------------------------------------------------------------------------

class DistanceModel extends Reading<DistanceOptions> implements DistanceHandle {
  protected readonly what = "distance";

  set(value: number | null): void {
    this.put({ value });
  }
  value(): number | null {
    return known(this.options.value);
  }
  inRange(): boolean {
    const { min, max } = this.options;
    const value = this.value();
    return value !== null && value >= min && value <= max;
  }
  isNear(): boolean {
    const [value, near] = [this.value(), known(this.options.nearAt)];
    return this.inRange() && value !== null && near !== null && value <= near;
  }
  #text(value: number): string {
    return written(value, unitOf("length", this.options.unit), this.options.step);
  }
  override valueText(): string {
    const { min, max } = this.options;
    const value = this.value();
    return value === null ? "" : this.inRange() ? this.#text(value) : value > max ? `> ${this.#text(max)}` : `< ${this.#text(min)}`;
  }
  override note(): string {
    return !this.inRange() ? this.onStage.word("out_of_range") : this.isNear() ? this.onStage.word("near") : "";
  }
  protected override shows(): string {
    return this.value() === null ? "" : this.inRange() ? this.onStage.joined(this.valueText(), this.note()) : this.note();
  }
}

function DistanceView({ model }: ViewProps<DistanceModel>): ReactNode {
  const { min, max } = model.options;
  const near = known(model.options.nearAt);
  const share = shareIn(min, max);
  const value = model.value();
  return (
    <ReadingView model={model} kind="distance" look={model.isNear() ? "warning" : model.inRange() ? undefined : "quiet"}>
      <span className="arx-beam" data-arx-tone={model.isNear() ? "warning" : "primary"}>
        <span className="arx-beam-eye" />
        <span className="arx-beam-way">
          {near !== null && <span className="arx-beam-near" data-arx-tone="warning" style={vars({ "--to": share(near) })} />}
          {value !== null && model.inRange() && (
            <>
              <span className="arx-beam-line" style={vars({ "--to": share(value) })} />
              <span className="arx-beam-there" style={vars({ "--at": share(value) })} />
            </>
          )}
        </span>
      </span>
    </ReadingView>
  );
}
export const Distance = /* @__PURE__ */ define<DistanceOptions, DistanceHandle, DistanceModel>("distance", DistanceModel, DistanceView, defaults.distance);

// --- Presence ------------------------------------------------------------------------------------------------------------------------------

class PresenceModel extends Sensed<PresenceOptions> implements PresenceHandle {
  protected readonly what = "presence";

  set(there: boolean | null, since = ""): void {
    this.put({ there, since });
  }
  there(): boolean | null {
    return this.options.there ?? null;
  }
  state(): string {
    const there = this.there();
    return this.onStage.word(there === null ? "not_known" : there ? "somebody" : "nobody");
  }
  note(): string {
    const { since } = this.options;
    return this.there() === null || !since ? "" : this.onStage.word("since", { time: since });
  }
  protected override shows(): string {
    return this.there() === null ? "" : this.onStage.joined(this.state(), this.note());
  }
}

function PresenceView({ model }: ViewProps<PresenceModel>): ReactNode {
  const stage = model.onStage;
  const label = model.labelShown();
  const state = sentence(stage, model.state());
  const note = model.note();
  const { tiny } = stage.metrics;
  // Beside each other, or on a tiny screen below each other, as it has no room for that
  const rest = label ? (tiny ? [state, sentence(stage, note)] : [stage.joined(state, note)]) : [sentence(stage, note)];
  return (
    <SensedFrame model={model} kind="presence">
      <span className="arx-presence-in">
        <span className="arx-presence-who" data-arx-there={model.there() || undefined} data-arx-tone="success">
          <Icon icon="person" size={sizes.icon.medium} />
        </span>
        <span className="arx-presence-words">
          <span className="arx-line">{label || state}</span>
          {rest.filter(Boolean).map((line) => (
            <span key={line} className="arx-line arx-sensed-note">
              {line}
            </span>
          ))}
        </span>
      </span>
    </SensedFrame>
  );
}
export const Presence = /* @__PURE__ */ define<PresenceOptions, PresenceHandle, PresenceModel>("presence", PresenceModel, PresenceView, defaults.presence);

// --- Tank ----------------------------------------------------------------------------------------------------------------------------------------

class TankModel extends Sensed<TankOptions> implements TankHandle {
  protected readonly what = "tank";

  set(level: number | null): void {
    this.put({ level });
  }
  level(): number | null {
    return known(this.options.level);
  }
  zone(): Zone | null {
    const level = this.level();
    return zoneAt(this.options.zones, level === null ? null : rounded(level, 1));
  }
  /** Of the percentage, without its sign. */
  number(): string {
    const level = this.level();
    return level === null ? "" : numberText(rounded(level, 1), 1);
  }
  counts(): string {
    const zone = this.zone();
    return zone ? wordsOfZone(this.onStage, zone) : "";
  }
  amount(): string {
    const { capacity, unit } = this.options;
    const level = this.level();
    const own = unitOf("volume", unit);
    return level === null || !(capacity > 0) ? "" : this.onStage.word("amount_of", { amount: written((level / 100) * capacity, own, 0, false), all: written(capacity, own) });
  }
  protected override shows(): string {
    const number = this.number();
    return number && this.onStage.joined(`${number}%`, this.counts(), this.amount());
  }
}

function TankView({ model }: ViewProps<TankModel>): ReactNode {
  const stage = model.onStage;
  const { marks, tone, height } = model.options;
  const level = model.level();
  const zone = model.zone();
  const note = level === null ? stage.word("not_known") : model.counts();
  const amount = model.amount();
  const label = model.labelShown();
  const share = shareIn(0, 100);
  return (
    <SensedFrame model={model} kind="tank">
      <span className="arx-tank-in" style={height > 0 ? vars({ "--high": `${height}px` }) : undefined}>
        <span className="arx-vessel" data-arx-tone={zone ? (zone.tone ?? "neutral") : tone}>
          <span className="arx-vessel-in">{level !== null && level > 0 && <span style={vars({ "--to": share(level) })} />}</span>
        </span>
        {marks.length > 0 && (
          <span className="arx-tank-marks">
            {marks.map(({ at, label: own }) => (
              <span key={`${at} ${own}`} style={vars({ "--at": share(at) })}>
                {own}
              </span>
            ))}
            {/* As wide as the widest */}
            {marks.map(({ at, label: own }) => (
              <span key={`${at} ${own} wide`} className="arx-tank-widest">
                {own}
              </span>
            ))}
          </span>
        )}
        <span className="arx-tank-words">
          {label && <span className="arx-label arx-line arx-sensed-note">{label}</span>}
          <LargeNumber text={model.number() || UNKNOWN} unit={level === null ? "" : "%"} quiet={level === null} />
          {note && <span className="arx-sensed-note">{sentence(stage, note)}</span>}
          {amount && <span className="arx-sensed-note">{amount}</span>}
        </span>
      </span>
    </SensedFrame>
  );
}
export const Tank = /* @__PURE__ */ define<TankOptions, TankHandle, TankModel>("tank", TankModel, TankView, defaults.tank);

// --- Scale -----------------------------------------------------------------------------------------------------------------------------------------

class ScaleModel extends Sensed<ScaleOptions> implements ScaleHandle {
  protected readonly what = "scale";

  override suffixes(): readonly string[] {
    return ["-tare"];
  }
  set(weight: number | null, stable = true): void {
    this.put({ weight, stable });
  }
  setTare(tare: number): void {
    this.put({ tare });
  }
  weight(): number | null {
    return known(this.options.weight);
  }
  tooHeavy(): boolean {
    const { capacity, tare } = this.options;
    const weight = this.weight();
    return weight !== null && capacity > 0 && weight + tare > capacity;
  }
  unit() {
    return unitOf("mass", this.options.unit);
  }
  text(weight: number, withUnit: boolean): string {
    return written(weight, this.unit(), this.options.step, withUnit);
  }
  /** Without the unit. Empty if there is none to say. */
  number(): string {
    const weight = this.weight();
    return weight === null || this.tooHeavy() ? "" : this.text(weight, false);
  }
  note(): string {
    const { onStage: stage } = this;
    const { stable, tare } = this.options;
    if (this.weight() === null) {
      return stage.word("not_known");
    }
    return stage.joined(stage.word(this.tooHeavy() ? "too_heavy" : stable ? "stable" : "settling"), tare > 0 ? stage.word("tare_of", { value: this.text(tare, true) }) : "");
  }
  protected override shows(): string {
    const weight = this.weight();
    return weight === null ? "" : this.tooHeavy() ? this.note() : this.onStage.joined(this.text(weight, true), this.note());
  }
}

function ScaleView({ model }: ViewProps<ScaleModel>): ReactNode {
  const { stable, onTare } = model.options;
  const number = model.number();
  return (
    <SensedFrame model={model} kind="scale" middle tells={{ ending: "-tare", word: "tare", told: onTare }}>
      {model.labelShown() && <span className="arx-sensed-label arx-label arx-line">{model.labelShown()}</span>}
      <LargeNumber text={number || UNKNOWN} unit={number && model.unit().label} quiet={!number || !stable} />
      <span className="arx-sensed-note" data-arx-tone="danger" data-arx-look={model.tooHeavy() ? "tone" : undefined}>
        {sentence(model.onStage, model.note())}
      </span>
    </SensedFrame>
  );
}
export const Scale = /* @__PURE__ */ define<ScaleOptions, ScaleHandle, ScaleModel>("scale", ScaleModel, ScaleView, defaults.scale);

// --- Pulse ------------------------------------------------------------------------------------------------------------------------------------------

/** What a sensor says, and nothing that follows from it. It isn't for a diagnosis. */
class PulseModel extends Sensed<PulseOptions> implements PulseHandle {
  protected readonly what = "pulse";

  set(rate: number | null, oxygen: number | null = null): void {
    this.put({ rate, oxygen });
  }
  /** What was measured before is gone. */
  setWorn(worn: boolean): void {
    if (worn !== this.options.worn) {
      this.put({ worn, rate: null, oxygen: null });
    }
  }
  rate(): number | null {
    return this.options.worn ? known(this.options.rate) : null;
  }
  oxygen(): number | null {
    return this.options.worn ? known(this.options.oxygen) : null;
  }
  zone(): Zone | null {
    const rate = this.rate();
    return zoneAt(this.options.zones, rate === null ? null : rounded(rate, 1));
  }
  #counts(): string {
    const zone = this.zone();
    return zone ? wordsOfZone(this.onStage, zone) : "";
  }
  note(): string {
    return !this.options.worn ? this.onStage.word("not_worn") : this.rate() === null ? this.onStage.word("measuring") : this.#counts();
  }
  protected override shows(): string {
    const { onStage: stage } = this;
    const [rate, oxygen] = [this.rate(), this.oxygen()];
    if (!this.options.worn) {
      return stage.word("not_worn");
    }
    return stage.joined(rate === null ? "" : stage.word("beats", { n: rounded(rate, 1) }), this.#counts(), oxygen === null ? "" : stage.word("oxygen_is", { value: numberText(rounded(oxygen, 1), 1, "%") }));
  }
}

function PulseView({ model }: ViewProps<PulseModel>): ReactNode {
  const stage = model.onStage;
  const [rate, oxygen] = [model.rate(), model.oxygen()];
  const zone = model.zone();
  const withOxygen = model.options.withOxygen || known(model.options.oxygen) !== null;
  const note = model.note();
  return (
    <SensedFrame model={model} kind="pulse">
      {model.labelShown() && <span className="arx-sensed-label arx-label arx-line">{model.labelShown()}</span>}
      <span className="arx-pulse-in" data-arx-two={withOxygen || undefined}>
        <span className="arx-pulse-heart" data-arx-tone={zone ? (zone.tone ?? "neutral") : "danger"} data-arx-quiet={rate === null || undefined}>
          <Icon icon="heart" size={sizes.icon.large} weight={rate === null ? 1 : 1.5} />
        </span>
        <LargeNumber text={rate === null ? UNKNOWN : numberText(rounded(rate, 1), 1)} unit={rate === null ? "" : stage.word("bpm")} quiet={rate === null} />
        {withOxygen && <LargeNumber text={oxygen === null ? UNKNOWN : numberText(rounded(oxygen, 1), 1)} unit={oxygen === null ? "" : "%"} quiet={oxygen === null} />}
        <span className="arx-sensed-note arx-pulse-note">{note && sentence(stage, note)}</span>
        {withOxygen && <span className="arx-sensed-note arx-pulse-oxygen">{sentence(stage, stage.word("oxygen"))}</span>}
      </span>
    </SensedFrame>
  );
}
export const Pulse = /* @__PURE__ */ define<PulseOptions, PulseHandle, PulseModel>("pulse", PulseModel, PulseView, defaults.pulse);
