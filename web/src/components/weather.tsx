// Air and weather: a thermometer, a hygrometer, a barometer, an altimeter, the quality of the air, light and wind.
import type { ReactNode } from "react";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText, unitAfter } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import type { WordId } from "../core/words.ts";
import {
  type AirQualityHandle,
  type AirQualityOptions,
  type AltimeterHandle,
  type AltimeterOptions,
  type BarometerHandle,
  type BarometerOptions,
  type HygrometerHandle,
  type HygrometerOptions,
  type LightLevelHandle,
  type LightLevelOptions,
  type Sample,
  type ThermometerHandle,
  type ThermometerOptions,
  type WindHandle,
  type WindOptions,
  type Zone,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { define, type ViewProps } from "../react/define.tsx";
import { vars } from "../react/parts.tsx";
import { altitude, change, dewPoint, known, pointOf, rounded, shown, unitOf, written, zones as given } from "../sensors.ts";
import { pointLetters, pointName } from "./orient.tsx";
import { Stepper } from "./picking.tsx";
import { Bearing, Faced, FacedView, FaceDrawing, LargeNumber, Ray, Reading, ReadingView, Sensed, SensedFrame, sentence, shareIn, sizeIn, spot, UNKNOWN, wordsOfZone, zoneAt, ZonesLine } from "./sensed.tsx";

// --- Thermometer ----------------------------------------------------------------------------------------------------------------

class ThermometerModel extends Reading<ThermometerOptions> implements ThermometerHandle {
  protected readonly what = "thermometer";

  set(value: number | null, feels: number | null = null): void {
    this.put({ value, feels });
  }
  value(): number | null {
    return known(this.options.value);
  }
  #text(value: number | null): string {
    const { unit, step } = this.options;
    return value === null ? "" : written(value, unitOf("temperature", unit), step);
  }
  zone(): Zone | null {
    return zoneAt(this.options.zones, this.value());
  }
  override valueText(): string {
    return this.#text(this.value());
  }
  override note(): string {
    const zone = this.zone();
    return zone ? wordsOfZone(this.onStage, zone) : "";
  }
  override aside(): string {
    const feels = known(this.options.feels);
    return this.value() === null || feels === null ? "" : this.onStage.word("feels_like", { value: this.#text(feels) });
  }
  protected override shows(): string {
    return this.value() === null ? "" : this.onStage.joined(this.valueText(), this.note(), this.aside());
  }
}

function ThermometerView({ model }: ViewProps<ThermometerModel>): ReactNode {
  const { min, max, tone } = model.options;
  const value = model.value();
  return (
    <ReadingView model={model} kind="thermometer">
      <span className="arx-tube" data-arx-tone={model.zone()?.tone ?? (model.zone() ? "neutral" : tone)}>
        {/* The glass, around the bulb and the tube, and then what is in it */}
        <span className="arx-tube-glass" />
        <span className="arx-tube-bulb" />
        <span className="arx-tube-in">{value !== null && <span style={vars({ "--to": shareIn(min, max)(value) })} />}</span>
        {value !== null && <span className="arx-tube-drop" />}
        <span className="arx-tube-marks">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} data-arx-long={i === 4 || undefined} style={vars({ "--i": i + 1 })} />
          ))}
        </span>
      </span>
    </ReadingView>
  );
}
export const Thermometer = /* @__PURE__ */ define<ThermometerOptions, ThermometerHandle, ThermometerModel>("thermometer", ThermometerModel, ThermometerView, defaults.thermometer);

// --- Hygrometer -----------------------------------------------------------------------------------------------------------------

class HygrometerModel extends Reading<HygrometerOptions> implements HygrometerHandle {
  protected readonly what = "hygrometer";

  set(value: number | null, temperature: number | null = null): void {
    this.put({ value, temperature });
  }
  value(): number | null {
    return known(this.options.value);
  }
  dewPoint(): number | null {
    const [value, temperature] = [this.value(), known(this.options.temperature)];
    return value === null || temperature === null ? null : dewPoint(temperature, value);
  }
  /** By what is written. */
  zone(): Zone | null {
    const value = this.value();
    return zoneAt(this.options.zones, value === null ? null : rounded(value, 1));
  }
  override valueText(): string {
    const value = this.value();
    return value === null ? "" : numberText(rounded(value, 1), 1, "%");
  }
  override note(): string {
    const zone = this.zone();
    return zone ? wordsOfZone(this.onStage, zone) : "";
  }
  override aside(): string {
    const point = this.dewPoint();
    return point === null ? "" : this.onStage.word("dew_point", { value: written(point, unitOf("temperature", this.options.unit)) });
  }
  protected override shows(): string {
    return this.value() === null ? "" : this.onStage.joined(this.valueText(), this.note(), this.aside());
  }
}

function HygrometerView({ model }: ViewProps<HygrometerModel>): ReactNode {
  const value = model.value();
  const share = shareIn(0, 100);
  const zone = model.zone();
  return (
    <ReadingView model={model} kind="hygrometer">
      <ZonesLine zones={model.options.zones} share={share} at={value === null ? null : share(value)} tone={zone ? (zone.tone ?? "neutral") : "primary"} />
    </ReadingView>
  );
}
export const Hygrometer = /* @__PURE__ */ define<HygrometerOptions, HygrometerHandle, HygrometerModel>("hygrometer", HygrometerModel, HygrometerView, defaults.hygrometer);

// --- Barometer ---------------------------------------------------------------------------------------------------------------------

/** What is asked how it changed, as weather services do. */
const HOURS = 3;
const ARC_START = 225;
const ARC_SWEEP = 270;

class BarometerModel extends Faced<BarometerOptions> implements BarometerHandle {
  protected readonly what = "barometer";

  set(value: number | null): void {
    this.put({ value });
  }
  setSamples(samples: Sample[]): void {
    this.put({ samples });
  }
  value(): number | null {
    return known(this.options.value);
  }
  change(): number | null {
    return change(this.options.samples, HOURS * 3600);
  }
  /** To a tenth, and what that counts as. */
  goes(): { by: number; zone: Zone | null } | null {
    const by = this.change();
    return by === null ? null : { by: rounded(by, 0.1), zone: zoneAt(this.options.trends, rounded(by, 0.1)) };
  }
  valueText(): string {
    const value = this.value();
    return value === null ? "" : written(value, unitOf("pressure", this.options.unit), this.options.step);
  }
  #trend(): string {
    const { onStage: stage } = this;
    const goes = this.goes();
    if (!goes) {
      return "";
    }
    const unit = unitOf("pressure", this.options.unit);
    const { by, zone } = goes;
    return stage.joined(zone ? wordsOfZone(stage, zone) : "", by === 0 ? "" : stage.word("in_hours", { change: written(Math.abs(by), unit, unit.step / 10), n: HOURS }));
  }
  protected override shows(): string {
    return this.value() === null ? "" : this.onStage.joined(this.valueText(), this.#trend());
  }
  override caption(): string[] {
    return [sentence(this.onStage, this.value() === null ? this.onStage.word("not_known") : this.#trend())];
  }
}

function BarometerView({ model }: ViewProps<BarometerModel>): ReactNode {
  const stage = model.onStage;
  const { tiny } = stage.metrics;
  const { min, max, size } = model.options;
  const wide = sizeIn(stage, size, "face");
  const line = tiny ? 1 : stage.px(3);
  const radius = wide / 2 - line / 2;
  const angle = (value: number) => ARC_START + ARC_SWEEP * shareIn(min, max)(value);
  const marks = tiny ? 5 : 20;
  const outer = radius - line - (tiny ? 1 : stage.px(6));
  const far = radius - line - (tiny ? 3 : stage.px(18));
  const value = model.value();
  const goes = model.goes();
  const text = model.valueText();
  const hub = tiny ? 2 : stage.px(9);
  // The unit has no room on a tiny one
  const shows = tiny ? (text.split(" ")[0] ?? "") : text;
  const large = !tiny && shows.length * stage.px(19) < wide * 0.6;
  const low = radius * (tiny ? 0.62 : 0.55);
  return (
    <FacedView model={model} kind="barometer" look={value === null ? "quiet" : undefined}>
      <FaceDrawing wide={wide}>
        <circle className="arx-face-edge" r={radius} strokeWidth={line} />
        {Array.from({ length: marks + 1 }, (_, i) => (
          <Ray key={i} angle={ARC_START + (ARC_SWEEP * i) / marks} from={outer - (tiny ? 2 : stage.px(i % 5 ? 7 : 15))} to={outer} className="arx-face-quiet" width={tiny ? 1 : stage.px(i % 5 ? 2 : 4)} />
        ))}
        {value !== null && (
          <>
            {/* Where the needle was three hours ago */}
            {goes && !tiny && <Ray angle={angle(value - (model.change() ?? 0))} from={far * 0.55} to={far} className="arx-face-edge" width={stage.px(3)} />}
            <g className="arx-moves" data-arx-slow="" data-arx-tone="primary" style={{ transform: `rotate(${angle(value)}deg)` }}>
              <Ray angle={0} from={-far * 0.16} to={far} className="arx-face-mark arx-face-round" width={tiny ? 1 : stage.px(5)} />
              <circle className="arx-face-value" r={hub} />
              <circle className="arx-face-behind" r={hub / 2} />
            </g>
          </>
        )}
        {tiny && <rect className="arx-face-behind" x={-wide * 0.43} y={low - 5} width={wide * 0.86} height={9} />}
        <text className="arx-face-number" data-arx-size={tiny ? "small" : large ? "title" : "text"} data-arx-quiet={value === null || undefined} y={low}>
          {shows || UNKNOWN}
        </text>
        {!tiny && goes && value !== null && (
          <g className="arx-face-trend" data-arx-tone={goes.zone?.tone ?? "neutral"} transform={`translate(0 ${low + stage.px(30)})`}>
            <path d={goes.by > 0 ? "M-8 4L0 -4L8 4" : goes.by < 0 ? "M-8 -4L0 4L8 -4" : "M-8 0H8"} style={{ scale: stage.metrics.scale }} />
          </g>
        )}
      </FaceDrawing>
    </FacedView>
  );
}
export const Barometer = /* @__PURE__ */ define<BarometerOptions, BarometerHandle, BarometerModel>("barometer", BarometerModel, BarometerView, defaults.barometer);

// --- Altimeter -----------------------------------------------------------------------------------------------------------------------

/** What was ever measured at sea level lies between these. */
const LEAST = 870;
const MOST = 1085;

class AltimeterModel extends Sensed<AltimeterOptions> implements AltimeterHandle {
  protected readonly what = "altimeter";
  #reference: number;

  constructor(stage: StageCore, options: Complete<AltimeterOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#reference = this.#kept(options.reference);
  }
  #kept(reference: number): number {
    return Number.isNaN(reference) ? this.#reference : clamp(LEAST, reference, MOST);
  }
  override suffixes(): readonly string[] {
    return ["-reference"];
  }
  set(pressure: number | null): void {
    this.put({ pressure });
  }
  reference(): number {
    return this.#reference;
  }
  setReference(reference: number): void {
    const next = this.#kept(reference);
    if (next !== this.#reference) {
      this.#reference = next;
      this.notify();
    }
  }
  protected override takes(key: keyof AltimeterOptions, value: Complete<AltimeterOptions>[keyof AltimeterOptions]): boolean {
    if (key === "reference") {
      this.setReference(value as number);
      return true;
    }
    return false;
  }
  /** A person set it. */
  setBy(reference: number): void {
    this.setReference(reference);
    this.tell(this.options.onReference, reference);
  }
  altitude(): number | null {
    const pressure = known(this.options.pressure);
    return pressure === null ? null : altitude(pressure, this.#reference);
  }
  unit() {
    return unitOf("length", this.options.unit);
  }
  number(): string {
    const high = this.altitude();
    const { step } = this.options;
    return high === null ? "" : numberText(rounded(shown(high, this.unit()), step), step);
  }
  referenceWords(): string {
    return this.onStage.word("reference_is", { value: written(this.#reference, unitOf("pressure", this.options.referenceUnit)) });
  }
  protected override shows(): string {
    const high = this.number();
    return high && this.onStage.joined(high + unitAfter(this.unit().label), this.referenceWords());
  }
}

function AltimeterView({ model }: ViewProps<AltimeterModel>): ReactNode {
  const { referenceUnit, onReference } = model.options;
  const number = model.number();
  const unit = unitOf("pressure", referenceUnit);
  return (
    <SensedFrame
      model={model}
      kind="altimeter"
      middle
      part={
        onReference
          ? {
              ending: "-reference",
              is: (
                <Stepper
                  label={model.onStage.word("reference")}
                  value={model.reference()}
                  min={LEAST}
                  max={MOST}
                  units={[{ ...unit }]}
                  disabled={!model.enabled()}
                  whyDisabled={model.whyDisabled()}
                  onChange={(reference) => reference !== null && model.setBy(reference)}
                />
              ),
            }
          : undefined
      }
    >
      {model.labelShown() && <span className="arx-sensed-label arx-label arx-line">{model.labelShown()}</span>}
      <LargeNumber text={number || UNKNOWN} unit={number && model.unit().label} quiet={!number} />
      {!onReference && <span className="arx-sensed-note">{model.referenceWords()}</span>}
    </SensedFrame>
  );
}
export const Altimeter = /* @__PURE__ */ define<AltimeterOptions, AltimeterHandle, AltimeterModel>("altimeter", AltimeterModel, AltimeterView, defaults.altimeter, begins.altimeter);

// --- AirQuality ---------------------------------------------------------------------------------------------------------------------------

const AIR = {
  co2: { name: "co2", unit: " ppm", ends: [400, 2600] },
  voc: { name: "voc_index", unit: "", ends: [0, 500] },
  particles: { name: "particles", unit: " µg/m³", ends: [0, 100] },
} as const satisfies Record<string, { name: WordId; unit: string; ends: readonly [number, number] }>;

class AirQualityModel extends Reading<AirQualityOptions> implements AirQualityHandle {
  protected readonly what = "air-quality";

  override suffixes(): readonly string[] {
    return ["-calibrate"];
  }
  set(value: number | null): void {
    this.put({ value });
  }
  value(): number | null {
    return known(this.options.value);
  }
  override title(): string {
    return this.label() || this.onStage.word(AIR[this.options.kind].name);
  }
  zones(): readonly Zone[] {
    const { zones, kind } = this.options;
    return zones.length ? zones : given[`air_quality ${kind}`];
  }
  share(value: number): number {
    const { min, max, kind } = this.options;
    const [low, high] = max > min ? [min, max] : AIR[kind].ends;
    return shareIn(low, high)(value);
  }
  zone(): Zone | null {
    const value = this.value();
    return zoneAt(this.zones(), value === null ? null : rounded(value, 1));
  }
  override valueText(): string {
    const value = this.value();
    return value === null ? "" : numberText(rounded(value, 1), 1) + AIR[this.options.kind].unit;
  }
  override note(): string {
    const zone = this.zone();
    return zone ? wordsOfZone(this.onStage, zone) : "";
  }
  protected override shows(): string {
    return this.value() === null ? "" : this.onStage.joined(this.valueText(), this.note());
  }
}

function AirQualityView({ model }: ViewProps<AirQualityModel>): ReactNode {
  const value = model.value();
  const zone = model.zone();
  return (
    <ReadingView model={model} kind="air-quality" tells={{ ending: "-calibrate", word: "calibrate", forGood: true, told: model.options.onCalibrate }}>
      <ZonesLine zones={model.zones()} share={(at) => model.share(at)} at={value === null ? null : model.share(value)} tone={zone ? (zone.tone ?? "neutral") : "primary"} />
    </ReadingView>
  );
}
export const AirQuality = /* @__PURE__ */ define<AirQualityOptions, AirQualityHandle, AirQualityModel>("air_quality", AirQualityModel, AirQualityView, defaults.air_quality);

// --- LightLevel ------------------------------------------------------------------------------------------------------------------------------

class LightLevelModel extends Reading<LightLevelOptions> implements LightLevelHandle {
  protected readonly what = "light-level";

  set(value: number | null): void {
    this.put({ value });
  }
  value(): number | null {
    return known(this.options.value);
  }
  override title(): string {
    return this.label() || this.onStage.word(this.options.kind === "uv" ? "uv_index" : "light");
  }
  zones(): readonly Zone[] {
    const { zones, kind } = this.options;
    return zones.length ? zones : given[`light_level ${kind}`];
  }
  /** Lux from 1 to 100000 by its logarithm, the index from 0 to 12. */
  share(value: number): number {
    return this.options.kind === "uv" ? shareIn(0, 12)(value) : value <= 1 ? 0 : shareIn(0, 5)(Math.log10(value));
  }
  zone(): Zone | null {
    const value = this.value();
    return zoneAt(this.zones(), value === null ? null : rounded(value, 1));
  }
  override valueText(): string {
    const value = this.value();
    return value === null ? "" : numberText(rounded(value, 1), 1, this.options.kind === "uv" ? "" : "lx");
  }
  override note(): string {
    const zone = this.zone();
    return zone ? wordsOfZone(this.onStage, zone) : "";
  }
  protected override shows(): string {
    return this.value() === null ? "" : this.onStage.joined(this.valueText(), this.note());
  }
}

function LightLevelView({ model }: ViewProps<LightLevelModel>): ReactNode {
  const value = model.value();
  const zone = model.zone();
  return (
    <ReadingView model={model} kind="light-level">
      <ZonesLine zones={model.zones()} share={(at) => model.share(at)} at={value === null ? null : model.share(value)} tone={zone ? (zone.tone ?? "neutral") : "primary"} />
    </ReadingView>
  );
}
export const LightLevel = /* @__PURE__ */ define<LightLevelOptions, LightLevelHandle, LightLevelModel>("light_level", LightLevelModel, LightLevelView, defaults.light_level);

// --- Wind ---------------------------------------------------------------------------------------------------------------------------------------

class WindModel extends Faced<WindOptions> implements WindHandle {
  protected readonly what = "wind";
  readonly comes = new Bearing();

  set(speed: number | null, from: number | null, gust: number | null = null): void {
    this.put({ speed, from, gust });
  }
  speed(): number | null {
    return known(this.options.speed);
  }
  from(): number | null {
    return known(this.options.from);
  }
  unit() {
    return unitOf("speed", this.options.unit);
  }
  number(): string {
    const speed = this.speed();
    return speed === null ? "" : written(speed, this.unit(), 0, false);
  }
  zone(): Zone | null {
    const speed = this.speed();
    return zoneAt(this.options.zones, speed === null ? null : rounded(speed, 0.1));
  }
  #about(): string {
    const { onStage: stage } = this;
    const [zone, from, gust] = [this.zone(), this.from(), known(this.options.gust)];
    return stage.joined(
      zone ? wordsOfZone(stage, zone) : "",
      from === null ? "" : stage.word("from_the", { point: pointName(stage, pointOf(from, this.options.points)) }),
      gust === null ? "" : stage.word("gusts", { value: written(gust, this.unit()) }),
    );
  }
  protected override shows(): string {
    const { onStage: stage } = this;
    const speed = this.speed();
    return speed !== null ? stage.joined(written(speed, this.unit()), this.#about()) : this.from() !== null ? stage.joined(stage.word("not_known"), this.#about()) : "";
  }
  override caption(): string[] {
    const { onStage: stage } = this;
    const speed = this.speed();
    if (speed === null) {
      return [sentence(stage, stage.word("not_known"))];
    }
    return [stage.metrics.tiny ? written(speed, this.unit()) : "", sentence(stage, this.#about())]; // There it has no room in the middle
  }
}

function WindView({ model }: ViewProps<WindModel>): ReactNode {
  const stage = model.onStage;
  const { tiny } = stage.metrics;
  const wide = sizeIn(stage, model.options.size, "face");
  const radius = wide / 2 - 1;
  const small = tiny || wide < stage.px(180);
  const high = tiny ? 7 : stage.px(small ? 14 : 19); // Of a capital
  const ring = radius - (tiny ? 4 : high / 2);
  const line = tiny ? 1 : stage.px(3);
  // The letters stand in the ring, which has a gap for each
  const gap = (Math.asin(Math.min(0.9, (tiny ? 6 : high) / ring)) * 180) / Math.PI + (tiny ? 2 : 4);
  const from = model.comes.to(model.from());
  const zone = model.zone();
  const [out, into, half] = [ring + (tiny ? 2 : stage.px(10)), ring * 0.62, tiny ? 3 : stage.px(15)];
  const number = model.number();
  const large = !small && number.length < 4;
  return (
    <FacedView model={model} kind="wind" look={model.speed() === null ? "quiet" : undefined}>
      <FaceDrawing wide={wide}>
        {[0, 90, 180, 270].map((at) => {
          const [a, b, letter] = [spot(ring, at + gap), spot(ring, at + 90 - gap), spot(ring, at)];
          return (
            <g key={at}>
              <path className="arx-face-edge" d={`M${a.x} ${a.y}A${ring} ${ring} 0 0 1 ${b.x} ${b.y}`} strokeWidth={line} />
              <text className="arx-face-letter" data-arx-size={small ? "small" : undefined} data-arx-quiet="" x={letter.x} y={letter.y}>
                {pointLetters(stage, (at / 90) * 4)}
              </text>
            </g>
          );
        })}
        {from !== null && (
          // In the ring, from where it comes and to the middle
          <g className="arx-moves" style={{ transform: `rotate(${from}deg)` }} data-arx-tone={zone?.tone && zone.tone !== "success" ? zone.tone : "primary"}>
            <circle className="arx-face-behind" cy={-(out + into) / 2} r={(out - into) / 2 + (tiny ? 1 : stage.px(8))} />
            <path className="arx-face-value" d={`M0 ${-into}L${half} ${-out}L0 ${-out + half * 0.4}L${-half} ${-out}Z`} />
          </g>
        )}
        {!tiny && (
          <>
            <text className="arx-face-number" data-arx-size={large ? "display" : "title"} data-arx-quiet={!number || undefined} y={number ? stage.px(large ? -12 : -9) : 0}>
              {number || UNKNOWN}
            </text>
            {number && (
              <text className="arx-face-unit" y={stage.px(large ? 32 : 22)}>
                {model.unit().label}
              </text>
            )}
          </>
        )}
      </FaceDrawing>
    </FacedView>
  );
}
export const Wind = /* @__PURE__ */ define<WindOptions, WindHandle, WindModel>("wind", WindModel, WindView, defaults.wind);
