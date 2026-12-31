// What all displays of what a sensor says share. None of them asks a sensor, a clock or a radio: an app hands in what it knows, and what it doesn't
// know it leaves out. That is drawn as two hyphens and said in words, and never as 0.
import type { ReactNode } from "react";
import { Control, idOr } from "../core/control.ts";
import type { StageCore } from "../core/stage.ts";
import type { Complete } from "../core/types.ts";
import type { WordId } from "../core/words.ts";
import type { SensorHandle, Tone, Zone } from "../generated/options.ts";
import { sizes } from "../generated/metrics.ts";
import { words } from "../generated/words.ts";
import { PartContext, type PartOf, rootProps } from "../react/define.tsx";
import { vars } from "../react/parts.tsx";
import { ageOf, among, known, turn } from "../sensors.ts";
import { shareOf } from "../series.ts";
import { Button } from "./controls.tsx";
import { HoldToConfirm } from "./confirm.tsx";

/** In place of a number that isn't known. */
export const UNKNOWN = "--";

/** Its own word by its id, or the app's own words if there is none with that id. */
export const wordsOfZone = (stage: StageCore, { word = "" }: Zone): string => (Object.hasOwn(words, word) ? stage.word(word as WordId) : word);

export const zoneAt = (zones: readonly Zone[], value: number | null): Zone | null => (value === null ? null : (zones[among(zones, value)] ?? null));

/** With a capital, for what stands alone. */
export const sentence = (stage: StageCore, text: string): string => text.charAt(0).toLocaleUpperCase(stage.language) + text.slice(1);

const AGES = { days: "n_days", hours: "n_hours", minutes: "n_minutes", seconds: "n_seconds" } as const;
export function ageWords(stage: StageCore, seconds: number): string {
  const age = ageOf(seconds);
  return age ? stage.word("ago", { time: stage.word(AGES[age.unit], { n: age.n }) }) : stage.word("just_now");
}

/** Degrees that go on beyond 360, so that what follows them always turns the shorter way. */
export class Bearing {
  #at: number | null = null;
  to(degrees: number | null): number | null {
    this.#at = degrees === null ? null : this.#at === null ? degrees : this.#at + turn(this.#at, degrees);
    return this.#at;
  }
}

export interface SensedOptions {
  label?: string;
  id?: string;
  age?: number | null;
}

export abstract class Sensed<O extends SensedOptions> extends Control<O> implements SensorHandle {
  /** Its id if neither an id nor a label gives one. */
  protected abstract readonly what: string;
  /** What it shows, in words and without its label. Empty: it isn't known. */
  protected abstract shows(): string;

  override wants(): string {
    return idOr(this.options.id ?? "", this.options.label ?? "", this.what);
  }
  protected override ownName(): string {
    return this.options.label ?? "";
  }
  age(): number | null {
    return known(this.options.age);
  }
  setAge(seconds: number | null): void {
    this.put({ age: seconds } as Partial<Complete<O>>);
  }
  /** What the app says now. Nothing of it is offered to others, so only the drawing changes. */
  protected put(more: Partial<Complete<O>>): void {
    Object.assign(this.options, more);
    this.notify();
  }
  /** What it is called where there is no label. */
  title(): string {
    return this.label();
  }
  reads(): string {
    const { onStage: stage } = this;
    const [label, value, age] = [this.title(), this.shows() || stage.word("not_known"), this.age()];
    return stage.joined(label ? stage.word("label_and_value", { label, value }) : value, age === null ? "" : ageWords(stage, age));
  }
  isKnown(): boolean {
    return this.shows() !== "";
  }
}

// --- What is drawn around all of them ------------------------------------------------------------------------------------------------

/** What the sensor can be told, as a component of its own with an id that begins with that of the whole. */
interface Telling {
  ending: string;
  word: "set_zero" | "tare" | "calibrate" | "reset";
  /** What it knew is gone then, so it has to be held. */
  forGood?: boolean;
  told: (() => void) | null;
}

interface FrameProps<O extends SensedOptions> {
  model: Sensed<O>;
  kind: string;
  /** What is below stands in the middle. */
  middle?: boolean;
  tells?: Telling;
  /** Another part than a button. */
  part?: { ending: string; is: ReactNode };
  children: ReactNode;
}

/** The picture is one for who doesn't see it, and says its words. What can be used stands beside that, as nothing in a picture can be. */
export function SensedFrame<O extends SensedOptions>({ model, kind, middle = false, tells, part, children }: FrameProps<O>): ReactNode {
  const stage = model.onStage;
  const age = model.age();
  const common = { disabled: !model.enabled(), whyDisabled: model.whyDisabled() };
  const telling = tells?.told && tells;
  const label = tells && stage.word(tells.word);
  const below = telling
    ? { ending: telling.ending, is: telling.forGood ? <HoldToConfirm label={label} {...common} onConfirm={telling.told} /> : <Button label={label} variant="soft" tone="neutral" size="small" {...common} onPress={telling.told} /> }
    : part;
  return (
    <div {...rootProps(model)} className={`arx-sensed arx-${kind}`} data-arx-middle={middle || undefined}>
      <div className="arx-sensed-shows" role="img" aria-label={model.reads()}>
        {children}
        {age !== null && <span className="arx-sensed-age arx-line">{sentence(stage, ageWords(stage, age))}</span>}
      </div>
      {below && <PartContext value={partOf(model, below.ending)}>{below.is}</PartContext>}
    </div>
  );
}
const parts = new WeakMap<Control, Map<string, PartOf>>();
/** The same one each time, so that nothing is drawn again for it. */
export function partOf<O extends object>(of: Control<O>, ending: string): PartOf {
  const whole = of as unknown as Control;
  const all = parts.get(whole) ?? new Map<string, PartOf>();
  const one = all.get(ending) ?? { whole, ending };
  parts.set(whole, all.set(ending, one));
  return one;
}

/** A number as large as fits, with a smaller unit after it. */
export function LargeNumber({ text, unit = "", quiet = false }: { text: string; unit?: string; quiet?: boolean }): ReactNode {
  return (
    <span className="arx-large" data-arx-quiet={quiet || undefined} style={vars({ "--letters": text.length + unit.length * 0.5 + (unit ? 0.4 : 0) })}>
      <span>{text}</span>
      {unit && <small data-arx-close={unit.startsWith("%") || unit.startsWith("°") || undefined}>{unit}</small>}
    </span>
  );
}

// --- A label with its value across from it, a picture, and up to two notes ---------------------------------------------------------------

export abstract class Reading<O extends SensedOptions> extends Sensed<O> {
  /** Empty: it isn't known. */
  abstract valueText(): string;
  note(): string {
    return "";
  }
  aside(): string {
    return "";
  }
}

interface ReadingProps<O extends SensedOptions> {
  model: Reading<O>;
  kind: string;
  tells?: Telling;
  /** How the value is written, if it isn't as all text. */
  look?: "quiet" | Tone;
  /** False where the picture says it all, also what isn't known. */
  notes?: boolean;
  children: ReactNode;
}
export function ReadingView<O extends SensedOptions>({ model, kind, tells, look, notes = true, children }: ReadingProps<O>): ReactNode {
  const stage = model.onStage;
  const value = model.valueText();
  const left = value ? model.note() : stage.word("not_known");
  const right = value ? model.aside() : "";
  return (
    <SensedFrame model={model} kind={kind} tells={tells}>
      <span className="arx-reading-head">
        <span className="arx-line">{model.title()}</span>
        <span className="arx-reading-value" data-arx-look={value ? look && (look === "quiet" ? look : "tone") : "quiet"} data-arx-tone={look === "quiet" ? undefined : look}>
          {value || (notes ? UNKNOWN : "")}
        </span>
      </span>
      {children}
      {notes && (
        <span className="arx-reading-notes">
          {left && <span className="arx-line">{sentence(stage, left)}</span>}
          {right && <span className="arx-line arx-reading-aside">{sentence(stage, right)}</span>}
        </span>
      )}
    </SensedFrame>
  );
}

/** The zones along a line with where the value is, or a track if there are none. `share` says where a value is, from 0 to 1. */
export function ZonesLine({ zones, share, at, tone }: { zones: readonly Zone[]; share: (value: number) => number; at: number | null; tone: Tone }): ReactNode {
  const lowest = Math.min(...zones.map((one) => one.from ?? 0));
  const highest = Math.max(...zones.map((one) => one.to ?? 0));
  return (
    <span className="arx-zones" data-arx-tone={tone} data-arx-unknown={at === null || undefined}>
      <span className="arx-zones-line" data-arx-track={!zones.length || undefined}>
        {zones.map(({ from = 0, to = 0, tone: own = "neutral" }, i) => {
          const [low, high] = [from === lowest ? 0 : share(from), to === highest ? 1 : share(to)];
          return high > low && <span key={i} className="arx-zone" data-arx-tone={own} data-arx-last={high >= 1 || undefined} style={vars({ "--from": low, "--to": high })} />;
        })}
        {!zones.length && at !== null && <span className="arx-zone" data-arx-tone={tone} data-arx-last="" style={vars({ "--from": 0, "--to": at })} />}
        {at !== null && zones.length > 0 && <span className="arx-zones-value" style={vars({ "--at": at })} />}
      </span>
    </span>
  );
}
export const shareIn = (min: number, max: number) => (value: number) => shareOf(value, min, max);

// --- Something round or wide, with its label and a line of words under it. On a tiny screen they are beside it --------------------------------

export abstract class Faced<O extends SensedOptions> extends Sensed<O> {
  /** What stands below it, line by line. */
  abstract caption(): string[];
}

/** In pixels: what the app says, or what the catalogue has for this screen. */
export function sizeIn(stage: StageCore, own: number, part: keyof typeof sizes.parts.sensors): number {
  return own > 0 ? own : stage.metrics.tiny ? sizes.tiny.parts.sensors[part] : stage.px(sizes.parts.sensors[part]);
}
/** Where something is around the middle, in degrees clockwise from the top. */
export const spot = (away: number, degrees: number): { x: number; y: number } => {
  const angle = (degrees * Math.PI) / 180;
  return { x: Number((Math.sin(angle) * away).toFixed(2)), y: Number((-Math.cos(angle) * away).toFixed(2)) };
};
/** A line on a ray from the middle. */
export function Ray({ angle, from, to, className, width }: { angle: number; from: number; to: number; className: string; width: number }): ReactNode {
  const [a, b] = [spot(from, angle), spot(to, angle)];
  return <line className={className} x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth={width} />;
}

/** A drawing in pixels around its middle, so that what turns in it turns around 0. It gets smaller where there is no room for it. */
export const FaceDrawing = ({ wide, high = wide, children }: { wide: number; high?: number; children: ReactNode }): ReactNode => (
  <svg className="arx-face-drawing" viewBox={`${-wide / 2} ${-high / 2} ${wide} ${high}`} width={wide} height={high} style={{ width: wide }} aria-hidden="true">
    {children}
  </svg>
);

interface FacedProps<O extends SensedOptions> {
  model: Faced<O>;
  kind: string;
  tells?: Telling;
  look?: "quiet" | Tone;
  children: ReactNode;
}
export function FacedView<O extends SensedOptions>({ model, kind, tells, look, children }: FacedProps<O>): ReactNode {
  const lines = model.caption().filter(Boolean);
  const label = model.title();
  return (
    <SensedFrame model={model} kind={kind} middle tells={tells}>
      <span className="arx-faced">
        {children}
        {(label || lines.length > 0) && (
          <span className="arx-faced-words">
            {label && <span className="arx-label arx-line">{label}</span>}
            {lines.map((line) => (
              <span key={line} className="arx-faced-caption" data-arx-look={look && (look === "quiet" ? look : "tone")} data-arx-tone={look === "quiet" ? undefined : look}>
                {line}
              </span>
            ))}
          </span>
        )}
      </span>
    </SensedFrame>
  );
}
