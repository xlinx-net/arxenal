// Power and place: a battery, what electricity does, and where something is.
import type { ReactNode } from "react";
import { clamp, numberText, unitAfter } from "../core/text.ts";
import type { StageCore } from "../core/stage.ts";
import {
  type BatteryHandle,
  type BatteryOptions,
  type PositionHandle,
  type PositionOptions,
  type PowerMeterHandle,
  type PowerMeterOptions,
  type Tone,
  type Zone,
} from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { define, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { vars } from "../react/parts.tsx";
import { bearing, isPlace, known, placeText, pointOf, rounded, shown, unitOf, written } from "../sensors.ts";
import { pointLetters } from "./orient.tsx";
import { Reading, ReadingView, Sensed, SensedFrame, sentence, UNKNOWN, wordsOfZone, zoneAt } from "./sensed.tsx";

// --- Battery ---------------------------------------------------------------------------------------------------------------------

/** Hours and minutes, or minutes, or seconds. */
function lengthWords(stage: StageCore, seconds: number): string {
  if (seconds < 60) {
    return stage.word("n_seconds", { n: Math.max(0, Math.trunc(seconds)) });
  }
  const all = Math.trunc((seconds + 30) / 60);
  const [hours, minutes] = [Math.trunc(all / 60), all % 60];
  return stage.joined(hours ? stage.word("n_hours", { n: hours }) : "", minutes ? stage.word("n_minutes", { n: minutes }) : "");
}

class BatteryModel extends Reading<BatteryOptions> implements BatteryHandle {
  protected readonly what = "battery";

  set(level: number | null, charging = false, left: number | null = null): void {
    this.put({ level, charging, left });
  }
  level(): number | null {
    const level = known(this.options.level);
    return level === null ? null : clamp(0, level, 100);
  }
  zone(): Zone | null {
    const level = this.level();
    return zoneAt(this.options.zones, level === null ? null : rounded(level, 1));
  }
  override valueText(): string {
    const level = this.level();
    return level === null ? "" : numberText(rounded(level, 1), 1, "%");
  }
  #counts(): string {
    const zone = this.zone();
    return zone ? wordsOfZone(this.onStage, zone) : "";
  }
  #charging(): string {
    return this.options.charging ? this.onStage.word("charging") : "";
  }
  override note(): string {
    return this.onStage.joined(this.#counts(), this.#charging());
  }
  override aside(): string {
    const left = known(this.options.left);
    return left === null ? "" : this.onStage.word(this.options.charging ? "time_to_full" : "time_left", { time: lengthWords(this.onStage, left) });
  }
  protected override shows(): string {
    const { onStage: stage } = this;
    const rest = stage.joined(this.#charging(), this.aside());
    if (this.level() === null) {
      return rest && stage.joined(stage.word("not_known"), rest);
    }
    return stage.joined(this.valueText(), this.#counts(), rest);
  }
}

function BatteryView({ model }: ViewProps<BatteryModel>): ReactNode {
  const { charging } = model.options;
  const level = model.level();
  const zone = model.zone();
  return (
    <ReadingView model={model} kind="battery">
      <span className="arx-can" data-arx-tone={charging || !zone ? "primary" : (zone.tone ?? "neutral")}>
        <span className="arx-can-body">
          <span className="arx-can-in">{level !== null && level > 0 && <span style={vars({ "--to": level / 100 })} />}</span>
          {/* It has to be seen on both, whatever it covers */}
          {charging && (
            <span className="arx-can-bolt">
              <Icon icon="bolt" size={sizes.icon.medium} weight={1.2} />
            </span>
          )}
        </span>
        <span className="arx-can-pole" />
      </span>
    </ReadingView>
  );
}
export const Battery = /* @__PURE__ */ define<BatteryOptions, BatteryHandle, BatteryModel>("battery", BatteryModel, BatteryView, defaults.battery);

// --- PowerMeter -------------------------------------------------------------------------------------------------------------------------

interface Cell {
  name: "voltage" | "current" | "power" | "energy";
  /** Empty: it isn't known. */
  number: string;
  unit: string;
}
const SHOWN = { voltage: { unit: "V", step: 0.01 }, current: { unit: "A", step: 0.01 }, power: { unit: "W", step: 0.1 } } as const;

class PowerMeterModel extends Sensed<PowerMeterOptions> implements PowerMeterHandle {
  protected readonly what = "power-meter";

  override suffixes(): readonly string[] {
    return ["-reset"];
  }
  set(voltage: number | null, current: number | null, power: number | null, energy: number | null = null): void {
    this.put({ voltage, current, power, energy });
  }
  /** Each is known or not, whatever the others are. */
  cells(): Cell[] {
    const { shows, unit } = this.options;
    const wanted = shows.length ? shows : (["voltage", "current", "power", ...(known(this.options.energy) === null ? [] : ["energy" as const])] as const);
    return wanted.map((name) => {
      const value = known(this.options[name]);
      if (name === "energy") {
        const own = unitOf("energy", unit);
        return { name, number: value === null ? "" : written(value, own, 0, false), unit: own.label };
      }
      const { unit: label, step } = SHOWN[name];
      return { name, number: value === null ? "" : numberText(rounded(value, step), step), unit: label };
    });
  }
  protected override shows(): string {
    const { onStage: stage } = this;
    const all = this.cells();
    return all.some((one) => one.number) ? stage.joined(...all.map(({ name, number, unit }) => stage.word("name_and_value", { name: stage.word(name), value: number ? number + unitAfter(unit) : stage.word("not_known") }))) : "";
  }
}

function PowerMeterView({ model }: ViewProps<PowerMeterModel>): ReactNode {
  const stage = model.onStage;
  const { block, onReset } = model.options;
  const cells = model.cells();
  const across = block || stage.metrics.tiny ? Math.min(2, cells.length) : cells.length;
  return (
    <SensedFrame model={model} kind="power" tells={{ ending: "-reset", word: "reset", forGood: true, told: onReset }}>
      {model.labelShown() && (
        <span className="arx-reading-head">
          <span className="arx-line">{model.labelShown()}</span>
        </span>
      )}
      <span className="arx-power-cells" data-arx-block={block || undefined} style={vars({ "--across": across })}>
        {cells.map(({ name, number, unit }, i) => (
          <span key={name} className="arx-power-cell" data-arx-first={i % across === 0 || undefined}>
            <span className="arx-power-name arx-line">{sentence(stage, stage.word(name))}</span>
            <span className="arx-power-number" data-arx-quiet={!number || undefined}>
              {number || UNKNOWN}
              {number && <small>{unit}</small>}
            </span>
          </span>
        ))}
      </span>
    </SensedFrame>
  );
}
export const PowerMeter = /* @__PURE__ */ define<PowerMeterOptions, PowerMeterHandle, PowerMeterModel>("power_meter", PowerMeterModel, PowerMeterView, defaults.power_meter);

// --- Position -----------------------------------------------------------------------------------------------------------------------------

const FIXES = { unknown: "not_known", none: "no_fix", two: "fix_2d", three: "fix_3d" } as const;

class PositionModel extends Sensed<PositionOptions> implements PositionHandle {
  protected readonly what = "position";

  set(fix: Complete["fix"], latitude: number, longitude: number): void {
    this.put({ fix, latitude, longitude });
  }
  setSatellites(satellites: number | null): void {
    this.put({ satellites });
  }
  setMoving(speed: number | null, course: number | null, altitude: number | null = null): void {
    this.put({ speed, course, altitude });
  }
  known(): boolean {
    const { fix, latitude, longitude } = this.options;
    return (fix === "two" || fix === "three") && isPlace(latitude, longitude);
  }
  fixWords(): string {
    const { onStage: stage } = this;
    const satellites = known(this.options.satellites);
    return stage.joined(stage.word(FIXES[this.options.fix]), satellites === null ? "" : stage.word("satellites", { n: satellites }));
  }
  /** Empty: it isn't known. */
  place(north: boolean): string {
    const { onStage: stage } = this;
    const { latitude, longitude, form } = this.options;
    const place = this.known() ? placeText(north ? latitude : longitude, form) : null;
    return place ? stage.word("place", { degrees: place.text, point: pointLetters(stage, north ? (place.negative ? 8 : 0) : place.negative ? 12 : 4) }) : "";
  }
  moving(): string {
    if (!this.known()) {
      return "";
    }
    const { onStage: stage } = this;
    const { speedUnit, altitudeUnit } = this.options;
    const [speed, course, altitude] = [known(this.options.speed), known(this.options.course), known(this.options.altitude)];
    const high = unitOf("length", altitudeUnit);
    return stage.joined(
      speed === null ? "" : written(speed, unitOf("speed", speedUnit)),
      course === null ? "" : stage.word("course", { degrees: numberText(bearing(rounded(course, 1)), 1, "°"), point: pointLetters(stage, pointOf(course, 8)) }),
      altitude === null ? "" : stage.word("high", { value: numberText(rounded(shown(altitude, high), 1), 1, high.label) }), // Nobody knows it to a centimetre
    );
  }
  protected override shows(): string {
    return this.options.fix === "unknown" ? "" : this.onStage.joined(this.fixWords(), this.place(true), this.place(false), this.moving());
  }
}
type Complete = Required<PositionOptions>;

function PositionView({ model }: ViewProps<PositionModel>): ReactNode {
  const stage = model.onStage;
  const { fix } = model.options;
  const tone: Tone = fix === "unknown" ? "neutral" : fix === "none" ? "warning" : "success";
  const moving = model.moving();
  return (
    <SensedFrame model={model} kind="position">
      <span className="arx-reading-head">
        <span className="arx-line">{model.labelShown() || stage.word("position")}</span>
      </span>
      {/* A dot in its colour, and the words, so that it isn't only a colour */}
      <span className="arx-position-fix" data-arx-tone={tone}>
        <span className="arx-status-mark" data-arx-hollow={fix === "unknown" || fix === "none" || undefined} />
        <span>{sentence(stage, model.fixWords())}</span>
      </span>
      {[true, false].map((north) => (
        <span key={String(north)} className="arx-position-place arx-line" data-arx-quiet={!model.known() || undefined}>
          {model.place(north) || UNKNOWN}
        </span>
      ))}
      {moving && <span className="arx-position-moving">{moving}</span>}
    </SensedFrame>
  );
}
export const Position = /* @__PURE__ */ define<PositionOptions, PositionHandle, PositionModel>("position", PositionModel, PositionView, defaults.position);
