// How something lies and where it points: a spirit level, an artificial horizon, a compass and three axes.
import { type ReactNode, useId } from "react";
import { numberText } from "../core/text.ts";
import type { WordId } from "../core/words.ts";
import type { StageCore } from "../core/stage.ts";
import {
  type AttitudeHandle,
  type AttitudeOptions,
  type AxesHandle,
  type AxesOptions,
  type CompassHandle,
  type CompassOptions,
  type LevelHandle,
  type LevelOptions,
  type Tone,
} from "../generated/options.ts";
import * as defaults from "../generated/defaults.ts";
import { define, type ViewProps } from "../react/define.tsx";
import { vars } from "../react/parts.tsx";
import { bearing, known, magnitude, pointOf, rounded, turn, unitOf, written } from "../sensors.ts";
import { Bearing, Faced, FacedView, FaceDrawing, Ray, Reading, ReadingView, sentence, sizeIn, spot, UNKNOWN } from "./sensed.tsx";

const DEGREE = "°";
/** How far it is that way, or nothing if it isn't. */
const sideOf = (stage: StageCore, value: number, step: number, more: WordId, less: WordId): string =>
  value === 0 ? "" : stage.word(value > 0 ? more : less, { angle: numberText(Math.abs(value), step, DEGREE) });
const moved = (x: number, y: number) => ({ transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` });
const turned = (degrees: number) => ({ transform: `rotate(${degrees}deg)` });

// --- Level ------------------------------------------------------------------------------------------------------------------------

class LevelModel extends Faced<LevelOptions> implements LevelHandle {
  protected readonly what = "level";

  override suffixes(): readonly string[] {
    return ["-zero"];
  }
  set(x: number | null, y: number | null): void {
    this.put({ x, y });
  }
  known(): boolean {
    const { x, y, twoAxes } = this.options;
    return known(x) !== null && (!twoAxes || known(y) !== null);
  }
  /** As it is written. */
  #at(value: number | null): number {
    return rounded(known(value) ?? 0, this.options.step);
  }
  isLevel(): boolean {
    const { x, y, twoAxes, within, step } = this.options;
    return this.known() && Math.hypot(this.#at(x), twoAxes ? this.#at(y) : 0) <= within + step / 100;
  }
  #sides(): string[] {
    const { onStage: stage } = this;
    const { x, y, twoAxes, step } = this.options;
    if (!this.known()) {
      return [];
    }
    if (this.isLevel()) {
      return [stage.word("is_level")];
    }
    return [sideOf(stage, this.#at(x), step, "higher_right", "higher_left"), twoAxes ? sideOf(stage, this.#at(y), step, "higher_top", "higher_bottom") : ""];
  }
  protected override shows(): string {
    return this.onStage.joined(...this.#sides());
  }
  override caption(): string[] {
    const sides = this.known() ? this.#sides() : [this.onStage.word("not_known")];
    return sides.filter(Boolean).map((one) => sentence(this.onStage, one));
  }
}

function LevelView({ model }: ViewProps<LevelModel>): ReactNode {
  const stage = model.onStage;
  const { tiny } = stage.metrics;
  const { x, y, twoAxes, size, onZero } = model.options;
  const range = model.options.range > 0 ? model.options.range : 10;
  const line = tiny ? 1 : stage.px(3);
  const there = model.known();
  const wide = sizeIn(stage, size, twoAxes ? "face" : "vial_width");
  const high = twoAxes ? wide : Math.min(sizeIn(stage, 0, "vial_height"), wide / 2);
  const bubble = twoAxes ? Math.max(3, wide * 0.11) : high / 2 - 2 * line;
  const mark = bubble + 2 * line;
  const radius = wide / 2 - line / 2;
  const round = Math.min(0.5, stage.skin.control_round >= 30 ? 0.5 : stage.skin.control_round / 200) * (high - line);
  // It stops at the edge, in the direction where it is
  const [dx, dy] = [(known(x) ?? 0) / range, twoAxes ? (known(y) ?? 0) / range : 0];
  const far = Math.max(1, Math.hypot(dx, dy));
  const way = twoAxes ? wide / 2 - bubble - 2 * line : wide / 2 - high / 2;
  return (
    <FacedView model={model} kind="level" tells={{ ending: "-zero", word: "set_zero", told: onZero }} look={model.isLevel() ? "success" : there ? undefined : "quiet"}>
      <FaceDrawing wide={wide} high={high}>
        <g data-arx-tone={model.isLevel() ? "success" : "primary"} data-arx-unknown={!there || undefined}>
          {twoAxes ? (
            <>
              <circle className="arx-face-fill" r={radius} />
              <circle className="arx-face-edge" r={radius} strokeWidth={line} />
              {[0, 90, 180, 270].map((angle) => (
                <Ray key={angle} angle={angle} from={mark} to={radius - line} className="arx-face-edge" width={1} />
              ))}
              {!tiny && <circle className="arx-face-edge" r={(radius + mark) / 2} strokeWidth={1} />}
              <circle className={there ? "arx-face-mark" : "arx-face-edge"} r={mark} strokeWidth={line} />
            </>
          ) : (
            <>
              <rect className="arx-face-fill" rx={round} x={-radius} y={-(high - line) / 2} width={2 * radius} height={high - line} />
              <rect className="arx-face-edge" rx={round} x={-radius} y={-(high - line) / 2} width={2 * radius} height={high - line} strokeWidth={line} />
              {[-mark, mark].map((at) => (
                <line key={at} className={there ? "arx-face-mark" : "arx-face-edge"} x1={at} x2={at} y1={line - high / 2} y2={high / 2 - line} strokeWidth={line} />
              ))}
            </>
          )}
          {there && <circle className="arx-face-value arx-moves" r={bubble} style={moved((dx / far) * way, (-dy / far) * way)} />}
        </g>
      </FaceDrawing>
    </FacedView>
  );
}
export const Level = /* @__PURE__ */ define<LevelOptions, LevelHandle, LevelModel>("level", LevelModel, LevelView, defaults.level);

// --- Attitude ------------------------------------------------------------------------------------------------------------------------

class AttitudeModel extends Faced<AttitudeOptions> implements AttitudeHandle {
  protected readonly what = "attitude";
  readonly rolled = new Bearing();

  set(pitch: number | null, roll: number | null): void {
    this.put({ pitch, roll });
  }
  known(): boolean {
    return known(this.options.pitch) !== null && known(this.options.roll) !== null;
  }
  #sides(): string[] {
    const { onStage: stage } = this;
    const { pitch, roll, step } = this.options;
    if (!this.known()) {
      return [];
    }
    const both = [sideOf(stage, rounded(pitch ?? 0, step), step, "nose_up", "nose_down"), sideOf(stage, rounded(turn(0, roll ?? 0), step), step, "rolled_right", "rolled_left")];
    return both.some(Boolean) ? both : [stage.word("is_level")];
  }
  protected override shows(): string {
    return this.onStage.joined(...this.#sides());
  }
  override caption(): string[] {
    const { onStage: stage } = this;
    const all = this.known() ? (stage.metrics.tiny ? this.#sides() : [this.shows()]) : [stage.word("not_known")];
    return all.filter(Boolean).map((one) => sentence(stage, one));
  }
}

function AttitudeView({ model }: ViewProps<AttitudeModel>): ReactNode {
  const stage = model.onStage;
  const { tiny } = stage.metrics;
  const [inside, middle] = [useId(), useId()];
  const { pitch, size } = model.options;
  const wide = sizeIn(stage, size, "face");
  const line = tiny ? 1 : stage.px(3);
  const radius = wide / 2 - line / 2;
  const there = model.known();
  const roll = model.rolled.to(there ? model.options.roll : null);
  const each = radius / 40; // Pixels for a degree
  const [wing, from] = [radius * 0.34, radius * 0.16];
  const thick = tiny ? 1 : stage.px(7);
  const ladder = Array.from({ length: tiny ? 9 : 19 }, (_, i) => (i - (tiny ? 4 : 9)) * (tiny ? 20 : 10)).filter((degree) => degree !== 0 && !(tiny && stage.skin.one_bit));
  return (
    <FacedView model={model} kind="attitude" look={there ? undefined : "quiet"}>
      <FaceDrawing wide={wide}>
        {there && roll !== null ? (
          <>
            <clipPath id={inside}>
              <circle r={radius} />
            </clipPath>
            <clipPath id={middle}>
              <circle r={radius * 0.76} />
            </clipPath>
            <circle className="arx-attitude-sky" r={radius} />
            {/* What it is on stays, and the sky and the ground move behind that */}
            <g clipPath={`url(#${inside})`}>
              <g className="arx-moves" style={turned(-roll)}>
                <g className="arx-moves" style={moved(0, Math.max(-90, Math.min(pitch ?? 0, 90)) * each)}>
                  <rect className="arx-attitude-ground" x={-2 * radius} y={0} width={4 * radius} height={6 * radius} />
                </g>
              </g>
            </g>
            <g clipPath={`url(#${middle})`}>
              <g className="arx-moves" style={turned(-roll)}>
                <g className="arx-moves" style={moved(0, Math.max(-90, Math.min(pitch ?? 0, 90)) * each)}>
                  {ladder.map((degree) => {
                    const half = radius * (degree % 20 === 0 ? 0.3 : 0.18);
                    return <line key={degree} className="arx-attitude-ladder" data-arx-below={degree < 0 || undefined} x1={-half} x2={half} y1={-degree * each} y2={-degree * each} strokeWidth={tiny ? 1 : stage.px(2)} />;
                  })}
                </g>
              </g>
            </g>
            <circle className="arx-face-edge" r={radius} strokeWidth={line} />
            {/* They have to be seen on both */}
            {stage.skin.one_bit && <rect className="arx-face-behind" x={-from - wing - 2} y={-thick / 2 - 2} width={2 * (from + wing) + 4} height={thick + 4} />}
            <g className="arx-attitude-wings">
              <path className="arx-face-mark" d={`M${-from - wing} 0H${-from}M${from} 0H${from + wing}`} strokeWidth={thick} strokeLinecap="round" />
              <circle className="arx-face-value" r={tiny ? 1 : stage.px(5)} />
              {!tiny && <Ray angle={0} from={radius - line - stage.px(10)} to={radius - line} className="arx-face-mark" width={stage.px(5)} />}
            </g>
            {!tiny && (
              <g className="arx-moves" style={turned(-roll)}>
                <Ray angle={0} from={radius - line - stage.px(16)} to={radius - line} className="arx-face-ink" width={stage.px(5)} />
              </g>
            )}
          </>
        ) : (
          <>
            <circle className="arx-face-edge" r={radius} strokeWidth={line} />
            <line className="arx-face-edge" x1={-radius / 2} x2={radius / 2} strokeWidth={line} />
          </>
        )}
      </FaceDrawing>
    </FacedView>
  );
}
export const Attitude = /* @__PURE__ */ define<AttitudeOptions, AttitudeHandle, AttitudeModel>("attitude", AttitudeModel, AttitudeView, defaults.attitude);

// --- Compass --------------------------------------------------------------------------------------------------------------------------

const POINTS = [
  "north", "north_northeast", "northeast", "east_northeast", "east", "east_southeast", "southeast", "south_southeast",
  "south", "south_southwest", "southwest", "west_southwest", "west", "west_northwest", "northwest", "north_northwest",
] as const;
/** By their numbers among the 16: "west", and "W". */
export const pointName = (stage: StageCore, point: number): string => stage.word(POINTS[point & 15] ?? "north");
export const pointLetters = (stage: StageCore, point: number): string => stage.word(`${POINTS[point & 15] ?? "north"}_short`);

class CompassModel extends Faced<CompassOptions> implements CompassHandle {
  protected readonly what = "compass";
  readonly up = new Bearing();
  readonly there = new Bearing();

  override suffixes(): readonly string[] {
    return ["-calibrate"];
  }
  set(heading: number | null): void {
    this.put({ heading });
  }
  setTarget(degrees: number | null): void {
    this.put({ target: degrees });
  }
  heading(): number | null {
    return known(this.options.heading);
  }
  target(): number | null {
    return known(this.options.target);
  }
  /** In whole ones, as it is written. */
  degrees(): number {
    return bearing(rounded(this.heading() ?? 0, 1));
  }
  /** "271°" */
  number(): string {
    return numberText(this.degrees(), 1, DEGREE);
  }
  point(): number {
    return pointOf(this.degrees(), this.options.points);
  }
  #turnWords(target: number): string {
    const by = Math.round(turn(this.degrees(), rounded(target, 1)));
    return sideOf(this.onStage, by, 1, "to_the_right", "to_the_left") || this.onStage.word("straight_on");
  }
  protected override shows(): string {
    const { onStage: stage } = this;
    if (this.heading() === null) {
      return "";
    }
    const target = this.target();
    const heading = stage.word("heading", { n: this.degrees(), point: pointName(stage, this.point()) });
    return target === null ? heading : stage.joined(heading, stage.word("target_at", { n: bearing(rounded(target, 1)) }), this.#turnWords(target));
  }
  override caption(): string[] {
    const { onStage: stage } = this;
    if (this.heading() === null) {
      return [sentence(stage, stage.word("not_known"))];
    }
    const target = this.target();
    // On a tiny one there is no room for the number in the middle
    return [stage.metrics.tiny ? `${this.number()} ${pointLetters(stage, this.point())}` : "", target === null ? "" : sentence(stage, this.#turnWords(target))];
  }
}

function CompassView({ model }: ViewProps<CompassModel>): ReactNode {
  const stage = model.onStage;
  const { tiny } = stage.metrics;
  const { fixed, size, onCalibrate } = model.options;
  const wide = sizeIn(stage, size, "face");
  const line = tiny ? 1 : stage.px(3);
  const radius = wide / 2 - line / 2;
  const heading = model.up.to(model.heading());
  const target = model.there.to(model.target());
  const there = heading !== null;
  // Up is where it points, or north. Without a heading nothing says where north is
  const zero = there && !fixed ? -heading : 0;
  const out = radius - (tiny ? 2 : stage.px(8));
  const small = tiny || wide < stage.px(180);
  const high = tiny ? 7 : stage.px(small ? 14 : 19); // Of a capital
  const far = out - (tiny ? 4 : high / 2 + stage.px(2));
  const middle = far - high / 2 - (tiny ? 2 : stage.px(6)); // What the letters leave
  const [base, half] = tiny ? [-0.6 * middle, 0.5 * middle] : fixed ? [0.72 * middle, 0.15 * middle] : [0.8 * middle, 0.12 * middle];
  const dot = tiny ? 2 : stage.px(9);
  const place = spot(radius - dot / 2, 0);
  const number = wide < stage.px(150) ? "small" : fixed && wide < stage.px(210) ? "text" : "title";
  return (
    <FacedView model={model} kind="compass" tells={{ ending: "-calibrate", word: "calibrate", forGood: true, told: onCalibrate }} look="quiet">
      <FaceDrawing wide={wide}>
        <circle className="arx-face-edge" r={radius} strokeWidth={line} />
        <g className="arx-moves" style={turned(zero)}>
          {Array.from({ length: tiny ? 8 : 24 }, (_, i) => i * (tiny ? 45 : 15)).map(
            (degree) => degree % 90 !== 0 && <Ray key={degree} angle={degree} from={out - (tiny ? 2 : stage.px(degree % 45 ? 7 : 12))} to={out} className="arx-face-edge" width={tiny ? 1 : stage.px(2)} />,
          )}
          {[0, 4, 8, 12].map((point) => {
            const at = spot(far, point * 22.5);
            return (
              <g key={point} transform={`translate(${at.x} ${at.y})`}>
                <text className="arx-face-letter arx-moves" data-arx-size={small ? "small" : undefined} data-arx-north={(there && point === 0) || undefined} data-arx-quiet={!there || undefined} style={turned(-zero)}>
                  {pointLetters(stage, point)}
                </text>
              </g>
            );
          })}
          {target !== null && (there || fixed) && (
            <g className="arx-moves" style={turned(target)} data-arx-tone="success">
              <circle className="arx-face-behind" cx={place.x} cy={place.y} r={dot + (tiny ? 1 : stage.px(3))} />
              <circle className="arx-face-value" cx={place.x} cy={place.y} r={dot} />
            </g>
          )}
        </g>
        {there && (
          <g className="arx-moves" style={turned(fixed ? heading : 0)} data-arx-tone="primary">
            <path className="arx-face-value" d={`M0 ${-middle}L${half} ${-base}L${-half} ${-base}Z`} />
          </g>
        )}
        {!tiny && (
          <>
            <text className="arx-face-number" data-arx-size={number} data-arx-quiet={!there || undefined} y={there ? stage.px(-6) : 0}>
              {there ? model.number() : UNKNOWN}
            </text>
            {there && (
              <text className="arx-face-unit" y={stage.px(number === "title" ? 24 : 18)}>
                {pointLetters(stage, model.point())}
              </text>
            )}
          </>
        )}
      </FaceDrawing>
    </FacedView>
  );
}
export const Compass = /* @__PURE__ */ define<CompassOptions, CompassHandle, CompassModel>("compass", CompassModel, CompassView, defaults.compass);

// --- Axes ------------------------------------------------------------------------------------------------------------------------------

const RANGES = { acceleration: 20, rotation: 250, magnetism: 100 } as const;
const AXES: readonly (readonly ["x" | "y" | "z", Tone])[] = [
  ["x", "danger"],
  ["y", "success"],
  ["z", "primary"],
];

class AxesModel extends Reading<AxesOptions> implements AxesHandle {
  protected readonly what = "axes";

  override suffixes(): readonly string[] {
    return ["-zero"];
  }
  set(x: number | null, y: number | null, z: number | null): void {
    this.put({ x, y, z });
  }
  magnitude(): number | null {
    const [x, y, z] = [known(this.options.x), known(this.options.y), known(this.options.z)];
    return this.options.magnitude && x !== null && y !== null && z !== null ? magnitude([x, y, z]) : null;
  }
  text(value: number | null, withUnit = true): string {
    const { kind, unit, step } = this.options;
    return value === null ? "" : written(value, unitOf(kind, unit), step, withUnit);
  }
  protected override shows(): string {
    const { onStage: stage } = this;
    const all = AXES.map(([name]) => ({ name, value: known(this.options[name]) }));
    if (all.every((one) => one.value === null)) {
      return "";
    }
    const whole = this.magnitude();
    return stage.joined(...all.map(({ name, value }) => stage.word("name_and_value", { name, value: this.text(value) || stage.word("not_known") })), whole === null ? "" : stage.word("in_all", { value: this.text(whole) }));
  }
  override valueText(): string {
    return this.text(this.magnitude());
  }
}

function AxesView({ model }: ViewProps<AxesModel>): ReactNode {
  const { kind, onZero } = model.options;
  const { tiny } = model.onStage.metrics;
  const end = model.options.range > 0 ? model.options.range : RANGES[kind];
  const widest = `-${model.text(end, !tiny)}`;
  return (
    <ReadingView model={model} kind="axes" tells={{ ending: "-zero", word: "set_zero", told: onZero }} notes={false}>
      <span className="arx-axes-rows">
        {AXES.map(([name, tone]) => {
          const value = known(model.options[name]);
          const share = Math.max(-1, Math.min((value ?? 0) / end, 1)) / 2 + 0.5;
          return (
            <span key={name} className="arx-axis" data-arx-tone={tone}>
              <span>{name}</span>
              <span className="arx-axis-bar">{value !== null && <span style={vars({ "--from": Math.min(0.5, share), "--to": Math.max(0.5, share) })} />}</span>
              <span className="arx-axis-value" data-arx-quiet={value === null || undefined} data-arx-widest={widest}>
                {model.text(value, !tiny) || UNKNOWN}
              </span>
            </span>
          );
        })}
      </span>
    </ReadingView>
  );
}
export const Axes = /* @__PURE__ */ define<AxesOptions, AxesHandle, AxesModel>("axes", AxesModel, AxesView, defaults.axes);
