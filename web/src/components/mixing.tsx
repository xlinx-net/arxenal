// How loud both sides are, and one channel of a mixer.
import type { ReactNode } from "react";
import { Control, idOr } from "../core/control.ts";
import { ownWords, type Says, type TakesHold, Way } from "../core/ranges.ts";
import type { Affordance, Operation, Result } from "../core/semantics.ts";
import { invoked, Toggling } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText, within } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import {
  type Band,
  type MixerStripHandle,
  type MixerStripOptions,
  type StereoMeterHandle,
  type StereoMeterOptions,
  type Tone,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { levelScale } from "../scales.ts";
import { define, PartContext, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { useUnits } from "../react/ground.ts";
import { Track, vars } from "../react/parts.tsx";
import { Fader, type FaderModel, SMALL_CAP, textWide } from "./ranged.tsx";
import { partOf } from "./sensed.tsx";
import { Dial, type DialModel, Head } from "./values.tsx";

const LEVELS: readonly Band[] = [
  { to: -12, tone: "success" },
  { to: -3, tone: "warning" },
  { to: 1000, tone: "danger" },
];

// --- StereoMeter ------------------------------------------------------------------------------------------------------------------------------

/** What one of its bars shows. */
interface Side {
  word: "side_left" | "side_right";
  now: number | null;
  /** Null if it says nothing beside that. */
  peak: number | null;
  clip: boolean;
}
const known = (value: number | null) => (value !== null && Number.isFinite(value) ? value : null);

/** What only the web has. */
export interface ClipLamps {
  /** The app knows whether a side was too loud, so there is a lamp for each. Left out, one is drawn only while the app says that it is on. */
  clip?: boolean;
}

class StereoMeterModel extends Control<StereoMeterOptions & ClipLamps> implements StereoMeterHandle {
  hasLamps(): boolean {
    const { clip, clipLeft, clipRight, hangs } = this.options;
    return clipLeft || clipRight || (clip && !hangs);
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "meter");
  }
  override suffixes(): readonly string[] {
    return ["-clear"];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override stops(): number {
    return this.options.onClear ? 1 : 0;
  }
  set(left: number | null, right: number | null, peakLeft: number | null = null, peakRight: number | null = null): void {
    Object.assign(this.options, { left, right, peakLeft, peakRight });
    this.notify();
  }
  setClip(clipLeft: boolean, clipRight: boolean): void {
    Object.assign(this.options, { clipLeft, clipRight });
    this.notify();
  }
  setCorrelation(correlation: number | null): void {
    this.options.correlation = correlation;
    this.notify();
  }
  way(): Way {
    const { min, max, step, scale } = this.options;
    return new Way({ min, max, step, scale: scale ?? levelScale(min, max) });
  }
  /** One if only the left one is known. */
  sides(): Side[] {
    const { left, right, peakLeft, peakRight, clipLeft, clipRight, hangs } = this.options;
    const side = (word: Side["word"], level: number | null, highest: number | null, clip: boolean): Side => {
      const [now, peak] = [known(level), known(highest)];
      return { word, now, peak: now !== null && peak !== null && (hangs ? peak < now : peak > now) ? peak : null, clip };
    };
    const first = side("side_left", left, peakLeft, clipLeft);
    return known(right) === null && known(left) !== null ? [first] : [first, side("side_right", right, peakRight, clipRight)];
  }
  toneAt(value: number): Tone {
    const { hangs, tone, bands } = this.options;
    const all = bands.length ? bands : LEVELS;
    return hangs ? tone : ((all.find((one) => value <= one.to) ?? all.at(-1))?.tone ?? tone);
  }
  text(value: number | null): string {
    return value === null ? this.onStage.word("not_known") : numberText(value, this.options.step, this.options.unit);
  }
  /** Across from its label: the one that matters more. */
  loudest(): string {
    const all = this.sides().flatMap(({ now }) => (now === null ? [] : [now]));
    return all.length ? this.text(this.options.hangs ? Math.min(...all) : Math.max(...all)) : "--";
  }
  correlation(): number | null {
    const is = known(this.options.correlation);
    return is === null ? null : clamp(-1, is, 1);
  }
  reads(): string {
    const { onStage: stage } = this;
    const sides = this.sides();
    const correlation = this.correlation();
    const all = sides.map(({ word, now, peak, clip }) => {
      const is = this.text(now);
      return stage.joined(
        sides.length === 1 ? is : stage.word("name_and_value", { name: stage.word(word), value: is }),
        // To hear it, only what is louder than now is one
        peak !== null && now !== null && peak > now ? stage.word("peak", { peak: this.text(peak) }) : "",
        clip ? stage.word("clipped") : "",
      );
    });
    return stage.word("label_and_value", {
      label: this.label() || stage.word("meter"),
      value: stage.joined(...all, correlation === null ? "" : stage.word("name_and_value", { name: stage.word("correlation"), value: numberText(correlation, 0.1) })),
    });
  }
  clearName(): string {
    return this.onStage.word("label_and_part", { label: this.label() || this.onStage.word("meter"), part: this.onStage.word("part_clear") });
  }
  /** It asks, and the app does it. */
  override activate(): void {
    this.tell(this.options.onClear);
  }
  override describe(): Affordance[] {
    return this.options.onClear ? [this.action({ id: `${this.id()}-clear`, label: this.clearName() })] : [];
  }
  override perform(_id: string, operation: Operation): Result {
    return invoked(operation, () => this.activate());
  }
}

/** The numbers beside a meter, without those that would run into the one before. */
function rulerOf(way: Way, step: number, length: number, upright: boolean): { value: number; says: string }[] {
  let end = Number.NEGATIVE_INFINITY;
  const most = Math.max(2, Math.trunc(upright ? length / (2 * SMALL_CAP + 8) : length / 52));
  return way.ruled(most).flatMap((value) => {
    const says = numberText(value, step);
    const long = upright ? SMALL_CAP : textWide(says);
    const at = way.share(value) * length - long / 2;
    if (at < end + 6) {
      return [];
    }
    end = at + long;
    return [{ value, says }];
  });
}

function StereoMeterView({ model }: ViewProps<StereoMeterModel>): ReactNode {
  const { label, hangs, upright, ruler, length, step, min, onClear } = model.options;
  const { metrics } = model.onStage;
  const { tiny, scale } = metrics;
  const width = useUnits(model);
  const way = model.way();
  const sides = model.sides();
  const correlation = model.correlation();
  const long = upright ? (length > 0 ? length / scale : sizes.parts.fader.length) : width - (model.hasLamps() ? 26 : 0);
  const lines = ruler && !tiny ? rulerOf(way, step, long, upright) : [];
  const across = model.width();
  return (
    <div
      {...rootProps(model)}
      className="arx-stereo"
      data-arx-width={upright ? "natural" : typeof across === "string" ? across : undefined}
      data-arx-upright={upright || undefined}
      style={{ ...(upright ? {} : rootProps(model).style), ...(length > 0 ? vars({ "--length": `${length}px` }) : {}) }}
    >
      <span className="arx-stereo-shows" role="img" aria-label={model.reads()}>
        {label && !upright && <Head label={model.labelShown()} value={model.loudest()} />}
        <span className="arx-stereo-bars" data-arx-ruled={lines.length > 0 || undefined}>
          {sides.map(({ word, now, peak, clip }) => {
            const is = now === null ? (hangs ? 1 : 0) : way.share(now);
            return (
              <span key={word} className="arx-stereo-side">
                <span className="arx-stereo-bar" data-arx-tone={model.toneAt(now ?? min)}>
                  <Track from={hangs ? is : 0} to={hangs ? 1 : is} upright={upright} still />
                  {peak !== null && <span className="arx-stereo-peak" data-arx-tone={model.toneAt(peak)} style={vars({ "--at": way.share(peak) })} />}
                </span>
                {model.hasLamps() && <span className="arx-stereo-lamp" data-arx-on={clip || undefined} />}
              </span>
            );
          })}
          {lines.map(({ value, says }) => (
            <span key={value} className="arx-stereo-line" data-arx-first={(!upright && way.share(value) * long < textWide(says) / 2) || undefined} style={vars({ "--at": way.share(value) })}>
              {says}
            </span>
          ))}
        </span>
        {correlation !== null && (
          // Its middle is 0. To the right of that both sides are alike
          <span className="arx-stereo-alike" data-arx-tone={correlation < 0 ? "danger" : "success"} style={vars({ "--at": (correlation + 1) / 2 })}>
            <span />
          </span>
        )}
        {label && upright && !tiny && <span className="arx-line arx-stereo-label">{model.labelShown()}</span>}
      </span>
      {onClear && (
        <button
          type="button"
          className="arx-stereo-clear"
          aria-label={model.clearName()}
          ref={model.stopRef(0)}
          disabled={!model.enabled()}
          data-arx-headed={(label && !upright) || undefined}
          data-arx-sides={sides.length}
          data-arx-mark={model.dialMark(0)}
          {...pressProps(model, () => model.tapped(0))}
        />
      )}
    </div>
  );
}
export const StereoMeter = /* @__PURE__ */ define<StereoMeterOptions, StereoMeterHandle, StereoMeterModel, ClipLamps>("stereo_meter", StereoMeterModel, StereoMeterView, { ...defaults.stereo_meter, clip: false });

// --- MixerStrip ---------------------------------------------------------------------------------------------------------------------------------

interface LetterOptions {
  label: string;
  letter: string;
  tone: Tone;
  on: boolean;
  onChange: (on: boolean) => void;
}
/** A small switch with a letter on it, as a mixer has them. */
class LetterModel extends Toggling<LetterOptions> {
  constructor(stage: StageCore, options: Complete<LetterOptions>, common: CommonProps) {
    super(stage, options, common, options.on);
  }
  protected override takes(key: keyof LetterOptions, value: Complete<LetterOptions>[keyof LetterOptions]): boolean {
    this.options[key] = value as never;
    if (key === "on") {
      this.setOn(this.options.on);
    }
    return true;
  }
}
const LetterView = ({ model }: ViewProps<LetterModel>): ReactNode => (
  <button
    type="button"
    {...rootProps(model, 0, true)}
    className="arx-letter arx-look"
    data-arx-flat=""
    data-arx-variant={model.on() ? "solid" : "soft"}
    data-arx-tone={model.on() ? model.options.tone : "neutral"}
    aria-label={model.label()}
    aria-pressed={model.on()}
    disabled={!model.enabled()}
    {...pressProps(model, () => model.tapped(0))}
  >
    {model.options.letter}
  </button>
);
const Letter = /* @__PURE__ */ define<LetterOptions, LetterModel, LetterModel>("letter", LetterModel, LetterView, {}, { on: "defaultOn" });

const switches = [
  { part: "mute", told: "onMute", tone: "warning" },
  { part: "solo", told: "onSolo", tone: "primary" },
  { part: "arm", told: "onArm", tone: "danger" },
] as const;
type SwitchPart = (typeof switches)[number]["part"];

class MixerStripModel extends Control<MixerStripOptions> implements MixerStripHandle {
  /** Where the fader in the hand stands. */
  hand: number | null = null;
  /** The parts that a finger drags. While it does, the strip says what they are, and not what the app says meanwhile. */
  fader: FaderModel | null = null;
  dial: DialModel | null = null;

  override wants(): string {
    return idOr(this.options.id, this.options.label, "strip");
  }
  override suffixes(): readonly string[] {
    return ["-pan", "-mute", "-solo", "-arm", "-level", "-meter"];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override isGroup(): boolean {
    return true;
  }
  protected override hasPart(part: string): boolean {
    return part === "level" || (part === "pan" && this.options.onPan !== null) || switches.some((one) => one.part === part && this.options[one.told] !== null);
  }
  /** What others hear for one of its parts. */
  nameOf(part: "pan" | "level" | SwitchPart): string {
    return this.heardPart(part, this.onStage.word(`part_${part}`));
  }
  named(part: "pan" | "level" | SwitchPart): string {
    return this.onStage.word("label_and_part", { label: this.label() || this.onStage.word("strip"), part: this.nameOf(part) });
  }
  level(): number {
    if (this.fader?.hasFinger()) {
      return this.fader.value();
    }
    const { min, level, max } = this.options;
    return within(min, level ?? min, max, min);
  }
  known(): boolean {
    return this.fader?.hasFinger() || Number.isFinite(this.options.level);
  }
  panWay(): Way {
    const { panMin, panMax, panStep } = this.options;
    return new Way({ min: panMin, max: panMax, step: panStep });
  }
  panMiddle(): number {
    return this.panWay().kept(this.options.panMiddle);
  }
  pan(): number {
    return this.dial?.hasFinger() ? this.dial.value() : this.panWay().kept(this.options.pan, this.panMiddle());
  }
  mute(): boolean {
    return this.options.mute;
  }
  solo(): boolean {
    return this.options.solo;
  }
  arm(): boolean {
    return this.options.arm;
  }
  protected override takes(key: keyof MixerStripOptions, value: unknown): boolean {
    return key === "level" && typeof value === "number" && !Number.isFinite(value); // It changes nothing
  }
  /** What it is now. Its parts are drawn again with that. */
  is(more: Partial<Complete<MixerStripOptions>>): void {
    Object.assign(this.options, more);
    this.notify();
  }
  setLevel(level: number): void {
    if (Number.isFinite(level)) {
      this.is({ level }); // What isn't a number changes nothing
    }
  }
  setUnknown(): void {
    this.is({ level: null });
  }
  takesHold(): TakesHold {
    return this.options.takesHold;
  }
  setTakesHold(takesHold: TakesHold): void {
    this.is({ takesHold });
  }
  setMustReach(mustReach: boolean): void {
    this.is({ mustReach });
  }
  setPan(pan: number): void {
    if (Number.isFinite(pan)) {
      this.is({ pan });
    }
  }
  setLevelSays(levelSays: Says): void {
    this.is({ levelSays });
  }
  setPanSays(panSays: Says): void {
    this.is({ panSays });
  }
  setMute(mute: boolean): void {
    this.is({ mute });
  }
  setSolo(solo: boolean): void {
    this.is({ solo });
  }
  setArm(arm: boolean): void {
    this.is({ arm });
  }
  setMeter(left: number | null, right: number | null, peakLeft: number | null = null, peakRight: number | null = null): void {
    this.is({ left, right, peakLeft, peakRight });
  }
  setClip(clipLeft: boolean, clipRight: boolean): void {
    this.is({ clipLeft, clipRight });
  }
  controlAt(level: number | null): void {
    this.hand = level;
    this.notify();
  }
  /** In the kit's words. */
  readonly panText = (value: number): string => {
    const away = value - this.panMiddle();
    const by = numberText(Math.abs(away), this.panWay().step);
    return Number(by) ? this.onStage.word(away < 0 ? "pan_left" : "pan_right", { n: by }) : this.onStage.word("pan_middle");
  };
  panWords(): string {
    const { panSays } = this.options;
    return ownWords(panSays, this.pan(), (one) => this.panWay().kept(one)) ?? this.panText(this.pan());
  }
  /** A level that is a place says no dB. */
  readonly placeText = (level: number): string => {
    const { min, max, levelSteps } = this.options;
    return numberText(new Way({ min, max, step: 1 }).share(level) * 100, levelSteps > 100 ? 0.1 : 1, "%");
  };
  /** As the app gives it. */
  levelUnit(): string {
    return this.options.levelUnit ?? "dB";
  }
  isPlace(): boolean {
    return this.options.levelSteps > 0;
  }
  /** Nothing if the app has words for it, but none for this one. */
  levelText(): string {
    const { min, max, levelSays } = this.options;
    if (!this.known()) {
      return "--";
    }
    const level = this.level();
    return ownWords(levelSays, level, (one) => within(min, one, max, min)) ?? (this.isPlace() ? this.placeText(level) : new Way({ min, max, step: 0.1, scale: levelScale(min, max) }).text(level, this.levelUnit()));
  }
  /** What functions of the app said last. */
  #answered = "";
  protected override followed(): void {
    const { levelSays, panSays } = this.options;
    const now = `${typeof levelSays === "function" ? this.levelText() : ""}\n${typeof panSays === "function" ? this.panWords() : ""}`;
    if (now !== this.#answered) {
      this.#answered = now;
      this.notify();
    }
  }
  readonly levelMoved = (level: number): void => {
    this.is({ level });
    this.tell(this.options.onLevel, level);
  };
  readonly panMoved = (pan: number): void => {
    this.is({ pan });
    this.tell(this.options.onPan, pan);
  };
  switched(part: SwitchPart, on: boolean): void {
    this.is({ [part]: on });
    this.tell(this.options[switches.find((one) => one.part === part)?.told ?? "onMute"], on);
  }
  reads(): string {
    const { onStage: stage } = this;
    const { onPan } = this.options;
    return stage.word("label_and_value", {
      label: this.label() || stage.word("strip"),
      value: stage.joined(
        (this.known() && this.levelText()) || stage.word("not_known"),
        onPan ? stage.word("name_and_value", { name: this.nameOf("pan"), value: this.panWords() || stage.word("not_known") }) : "",
        ...switches.map(({ part, told }) => (this.options[told] && this.options[part] ? this.nameOf(part) : "")),
      ),
    });
  }
}

const MIDDLE = [{ value: 0 }];
function MixerStripView({ model }: ViewProps<MixerStripModel>): ReactNode {
  const { options, onStage: stage } = model;
  const { min, max, left, right, peakLeft, peakRight, clipLeft, clipRight, tone, onPan } = options;
  const { tiny, scale } = stage.metrics;
  const place = model.isPlace();
  const panWay = model.panWay();
  const length = options.length > 0 ? options.length : tiny ? 26 : Math.round(180 * scale);
  const common = (part: string) => {
    const off = model.off(part);
    return { disabled: !model.enabled() || off !== undefined, whyDisabled: off?.why || model.whyDisabled() };
  };
  const some = switches.filter(({ told }) => options[told]);
  return (
    <div {...rootProps(model)} className="arx-strip" role="group" aria-label={model.reads()}>
      {model.labelShown() && (
        <span className="arx-line arx-strip-label" aria-hidden="true">
          {model.labelShown()}
        </span>
      )}
      {onPan && (
        <PartContext value={partOf(model, "-pan")}>
          <Dial
            label={model.named("pan")}
            showsLabel={false}
            endless
            size={tiny ? sizes.tiny.parts.mixer_strip.pan : Math.round(sizes.parts.mixer_strip.pan * scale)}
            min={panWay.min}
            max={panWay.max}
            step={panWay.step}
            value={model.pan()}
            marks={[{ value: model.panMiddle() }]}
            fillFrom={model.panMiddle()}
            resetTo={model.panMiddle()}
            says={options.panSays ?? model.panText}
            onlySays={options.panSays !== null}
            onChange={model.panMoved}
            ref={(dial) => {
              model.dial = dial as DialModel | null;
            }}
            {...common("pan")}
          />
        </PartContext>
      )}
      {some.length > 0 && (
        <span className="arx-strip-switches">
          {some.map(({ part, tone: own }) => (
            <PartContext key={part} value={partOf(model, `-${part}`)}>
              <Letter label={model.named(part)} letter={model.letterFor(part, stage.word(`${part}_letter`))} tone={own} on={options[part]} onChange={(on) => model.switched(part, on)} {...common(part)} />
            </PartContext>
          ))}
        </span>
      )}
      <span className="arx-strip-level">
        <PartContext value={partOf(model, "-level")}>
          <Fader
            label={model.named("level")}
            showsLabel={false}
            showsValue={false}
            value={model.known() ? model.level() : null}
            min={min}
            max={max}
            unit={place ? "" : model.levelUnit()}
            step={0.1}
            scale={place ? "even" : levelScale(min, max)}
            steps={place ? options.levelSteps : 0}
            marks={place ? [] : MIDDLE}
            resetTo={place ? null : 0}
            says={options.levelSays ?? (place ? model.placeText : null)}
            onlySays={options.levelSays !== null}
            length={length}
            tone={tone}
            pickup={model.hand}
            takesHold={options.takesHold}
            mustReach={options.mustReach}
            onChange={model.levelMoved}
            ref={(fader) => {
              model.fader = fader as FaderModel | null;
            }}
            {...common("level")}
          />
        </PartContext>
        {(left !== null || right !== null) && (
          <PartContext value={partOf(model, "-meter")}>
            <StereoMeter
              left={left}
              right={right}
              peakLeft={peakLeft}
              peakRight={peakRight}
              clip
              clipLeft={clipLeft}
              clipRight={clipRight}
              min={min}
              max={max}
              unit={model.levelUnit()}
              scale={place ? "even" : null}
              bands={place ? [{ to: max, tone }] : []}
              length={length}
              upright
              ruler={false}
            />
          </PartContext>
        )}
      </span>
      {!tiny && (
        <span className="arx-strip-value" aria-hidden="true">
          {model.levelText() || "\u00a0" /* Its line stays, so that nothing jumps */}
        </span>
      )}
    </div>
  );
}
export const MixerStrip = /* @__PURE__ */ define<MixerStripOptions, MixerStripHandle, MixerStripModel>(
  "mixer_strip",
  MixerStripModel,
  MixerStripView,
  defaults.mixer_strip,
  begins.mixer_strip,
);
