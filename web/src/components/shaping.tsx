// How a sound begins, lasts and ends, what it looks like, and how loud each frequency is.
import type { MouseEvent, ReactNode } from "react";
import { idOr, type Said, same, Shown, type Touch } from "../core/control.ts";
import { type ControlPiece, Parted } from "../core/parted.ts";
import { Pickup, type Says, Way } from "../core/ranges.ts";
import { type Affordance, idsOf } from "../core/semantics.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import type { WordId } from "../core/words.ts";
import {
  type EnvelopeHandle,
  type EnvelopeOptions,
  type EnvelopeStage,
  type Mark,
  type ScopeHandle,
  type ScopeOptions,
  type SpectrumHandle,
  type SpectrumOptions,
  type WaveformHandle,
  type WaveformOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { words } from "../generated/words.ts";
import { STEPS } from "../scales.ts";
import { shareOf, summaryOf } from "../series.ts";
import { bend, columnsOf, firstRise, hzOf, hzText, lasts, levelOf, pictureOf, samplesOf, type StageSpan, spectrumOf, timeShare, timeText } from "../waves.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { useUnits } from "../react/ground.ts";
import { useDrag, vars } from "../react/parts.tsx";
import { PieceInputs, thin } from "./pieces.tsx";
import { SMALL_CAP, textWide } from "./ranged.tsx";
import { Head } from "./values.tsx";

/** How high a picture is, in units. */
const heightOf = (stage: StageCore, height: number): number => (height > 0 ? height / stage.metrics.scale : stage.metrics.tiny ? sizes.tiny.parts.chart.picture / stage.metrics.scale : sizes.parts.chart.picture);
const round = (value: number) => +value.toFixed(2);

// --- Envelope -------------------------------------------------------------------------------------------------------------------------------

type Part = "time" | "place" | "level" | "curve";
/** Left out: an attack of 10 ms, a decay of 200 ms, a sustain of 0.7 and a release of 300 ms. */
const ADSR: readonly EnvelopeStage[] = [
  { id: "attack", time: 10, level: 1, fixed: true },
  { id: "decay", time: 200 },
  { id: "sustain", level: 0.7 },
  { id: "release", time: 300, level: 0, fixed: true },
];
const NEAR = 44;
/** As exact as it takes to see each of its steps. */
const placeText = (place: number, steps: number): string => numberText(place * 100, 100 / (steps > 0 ? steps : STEPS) < 1 ? 0.1 : 1, "%");

type Stage = Required<EnvelopeStage>;

/** What only the web has. */
export interface EnvelopeExtras {
  /** For a stage with other times than `shortest` to `longest`, by its id: an attack is shorter than a release. */
  ranges?: Readonly<Record<string, { readonly shortest?: number; readonly longest?: number; readonly steps?: number; readonly marks?: readonly Mark[] }>>;
  /**
   * Where controls in the hand stand that can't be moved for the values, as with `pickup` of a fader: by the id of a stage for its time, or its level if it has no
   * time, and with "-level" or "-curve" behind it for those. A value stays until its control reaches it.
   */
  pickup?: Readonly<Record<string, number>> | null;
  /** Only to look at: nothing of it can be changed, and others aren't offered anything. */
  picture?: boolean;
}
type EnvelopeAll = EnvelopeOptions & EnvelopeExtras;

class EnvelopeModel extends Parted<EnvelopeAll> implements EnvelopeHandle {
  readonly #hands = new Map<string, Pickup>();
  #stages: Stage[] = [];
  #meant: { stage: number; part: Part }[] = [];
  #grabbed = -1;

  constructor(stage: StageCore, options: Complete<EnvelopeAll>, common: CommonProps) {
    super(stage, options, common);
    this.#build();
    this.#standAt(options.pickup ?? {}, false);
  }
  protected override takes(key: keyof EnvelopeAll): boolean {
    return key === "stages"; // Once all is known that they go by
  }
  /** The stages first, and then where the controls stand beside them. */
  protected override tookOver(next: Complete<EnvelopeAll>, said: Said): void {
    const before = this.stages();
    if (said.stages) {
      this.#hear(next.stages); // They may be the same, but with other functions in them
    } else {
      this.#build();
    }
    if (!same(before, this.#stages)) {
      this.changed();
    }
    const { pickup } = this.options;
    if (!same(pickup, this.#stood)) {
      if (!same(before, this.#stages)) {
        this.#hands.clear(); // Other values came with it, so nothing went past them: the controls stand there
      }
      this.#standAt(pickup ?? {}, true);
    }
  }
  /** What the app said last of its controls. */
  #stood: Readonly<Record<string, number>> | null = null;
  #standAt(all: Readonly<Record<string, number>>, tells: boolean): void {
    this.#stood = this.options.pickup;
    for (const [part, at] of Object.entries(all)) {
      if (tells) {
        this.controlAt(part, at);
      } else {
        const one = this.piece(this.indexOf(`-${part}`));
        if (one?.kind === "range") {
          this.#handOf(part).moved(one.way, at, one.value);
        }
      }
    }
    for (const part of [...this.#hands.keys()].filter((one) => !(one in all))) {
      this.controlAt(part, null);
    }
  }
  #handOf(part: string): Pickup {
    const hand = this.#hands.get(part) ?? new Pickup();
    this.#hands.set(part, hand);
    return hand;
  }
  /** Where the control for this part stands now. It changes nothing until it has the value. */
  controlAt(part: string, at: number | null): void {
    const index = this.indexOf(`-${part}`);
    const one = this.piece(index);
    if (one?.kind !== "range" || at === null || !Number.isFinite(at)) {
      this.#hands.delete(part);
    } else if (!this.canFollow()) {
      this.#handOf(part).lies(one.way, at, one.value);
    } else if (this.#handOf(part).moved(one.way, at, one.value)) {
      this.put(index, one.way.fit(at));
    }
    this.changed();
  }
  protected override lost(): void {
    for (const hand of this.#hands.values()) {
      hand.letGo();
    }
    this.#valuesAre();
  }
  override covered(): void {
    if (this.#hands.size) {
      this.lost();
      this.notify();
    }
  }
  /** Those that stand somewhere else than their value: where, and which way they have to go. */
  waiting(): { index: number; at: number; way: 1 | -1 }[] {
    return this.pieces().flatMap((one, index) => {
      const hand = this.#hands.get(one.ending.slice(1));
      const at = hand?.at() ?? null;
      const way = one.kind === "range" && hand ? hand.way(one.way, one.value) : 0;
      return one.kind !== "range" || at === null || way === 0 ? [] : [{ index, at: one.way.fit(at), way }];
    });
  }
  protected override alsoHeard(): readonly string[] {
    return this.waiting().map(({ index, at, way }) => {
      const value = this.textOf(index, at) || this.onStage.word("not_known");
      return this.onStage.word("name_and_value", { name: this.pieceName(index), value: this.onStage.word(way > 0 ? "control_up" : "control_down", { value }) });
    });
  }
  protected override describePiece(index: number): Affordance {
    const one = super.describePiece(index);
    const hand = this.waiting().find((other) => other.index === index);
    return hand && one.kind === "range" ? { ...one, control: hand.at } : one;
  }
  override describe(): Affordance[] {
    return this.options.picture ? [] : super.describe();
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "envelope");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  /** Of a stage that says a place and no time. */
  #placesOf(id: string, steps: number): Way {
    const { ranges } = this.options;
    return new Way({ min: 0, max: 1, step: 0.001, scale: "even", steps, marks: Object.hasOwn(ranges, id) ? (ranges[id]?.marks ?? []) : [] });
  }
  /** The way of a time, or of a place. */
  #longWay(stage: number): Way {
    const { id = "", place = null, steps = 0 } = this.#stages[stage] ?? {};
    return place === null ? this.times(id) : this.#placesOf(id, steps);
  }
  /** Of all stages, or of this one. */
  times(id = ""): Way {
    const { shortest, longest, steps, marks, ranges } = this.options;
    const own = Object.hasOwn(ranges, id) ? ranges[id] : undefined;
    return new Way({ min: own?.shortest ?? shortest, max: own?.longest ?? longest, step: 1, scale: "log", steps: own?.steps ?? steps, marks: own?.marks ?? marks });
  }
  #build(): void {
    const given: readonly EnvelopeStage[] = this.options.stages.length ? this.options.stages : ADSR;
    const ids = idsOf(given.length, (i) => given[i] ?? {});
    const pieces: ControlPiece[] = [];
    const places: number[][] = [];
    this.#meant = [];
    this.#stages = given.map((one, stage) => {
      const { label = "", fixed = false, steps = 0, levelSteps = 0, timeSays = null, levelSays = null } = one;
      // What isn't a number is the lowest one, but only where the stage has one
      const some = (value: number | null | undefined, least: number) => (value === null || value === undefined ? null : Number.isFinite(value) ? value : least);
      const [time, level, curve] = [some(one.time, this.times(ids[stage]).min), some(one.level, 0), some(one.curve, 0) ?? 0];
      const place = some(one.place, 0);
      const [defaultTime, defaultLevel, defaultPlace] = [one.defaultTime, one.defaultLevel, one.defaultPlace].map((value) => (Number.isFinite(value) ? (value ?? null) : null)) as [number | null, number | null, number | null];
      const lasts = time === null && place === null;
      const id = ids[stage] ?? "";
      const parts: number[] = [];
      const add = (part: Part, ending: string, way: Way, value: number, standard: number | null): number => {
        const kept = way.kept(value); // As it is, also between two steps
        parts.push(pieces.length);
        pieces.push({ kind: "range", ending: `-${id}${ending}`, way, value: kept, standard, unit: part === "time" ? "ms" : "" });
        this.#meant.push({ stage, part });
        return kept;
      };
      const is = {
        id,
        label,
        time: time === null || place !== null ? null : add("time", "", this.times(id), time, defaultTime),
        place: place === null ? null : add("place", "", this.#placesOf(id, steps), place, defaultPlace),
        steps,
        level: level === null || fixed ? level : add("level", lasts ? "" : "-level", levelSteps > 0 ? new Way({ min: 0, max: 1, step: 0.001, scale: "even", steps: levelSteps }) : new Way({ min: 0, max: 1, step: 0.01 }), level, defaultLevel),
        levelSteps,
        curve: !lasts && this.options.curves ? add("curve", "-curve", new Way({ min: -1, max: 1, step: 0.05, marks: [{ value: 0 }] }), curve, 0) : curve,
        fixed,
        defaultTime,
        defaultPlace,
        defaultLevel,
        timeSays,
        levelSays,
      };
      if (parts.length) {
        places.push(parts);
      }
      return is;
    });
    this.setPieces(pieces, this.options.picture ? [] : places);
    this.#valuesAre();
  }
  /** A control has its value only while it stands there. */
  #valuesAre(): void {
    for (const [part, hand] of this.#hands) {
      const one = this.piece(this.indexOf(`-${part}`));
      if (one?.kind === "range") {
        hand.valueIs(one.way, one.value);
      }
    }
  }
  stages(): Stage[] {
    return this.#stages.map((one) => ({ ...one }));
  }
  setStages(stages: EnvelopeStage[]): void {
    this.rearranged(() => this.#hear(stages));
    this.changed();
  }
  /** What the app says that they are. What a finger has stays where that is, and what these say of it waits. */
  #hear(stages: EnvelopeStage[]): void {
    const held = this.pieces().flatMap((one, i) => (one.kind === "range" && this.hasFinger(this.partName(i)) ? [{ ending: one.ending, value: one.value, part: this.#meant[i]?.part }] : []));
    this.options.stages = stages;
    this.#build();
    for (const { ending, value, part } of held) {
      const index = this.indexOf(ending);
      const one = this.piece(index);
      if (one?.kind === "range" && this.#meant[index]?.part === part) {
        const said = one.value;
        one.value = value;
        this.#keep(index);
        this.waitsFor(this.partName(index), () => this.#is(this.indexOf(ending), said));
      }
    }
  }
  /** From code, without a word to the app. */
  #is(index: number, value: number): void {
    this.setPiece(index, value);
    this.#keep(index);
  }
  /** What this one is belongs to its stage. */
  #keep(index: number): void {
    const one = this.piece(index);
    const { stage, part } = this.#meant[index] ?? { stage: -1, part: "time" };
    const is = this.#stages[stage];
    if (one?.kind === "range" && is) {
      is[part] = one.value;
      this.#valuesAre();
      this.options.stages = this.stages();
    }
  }
  setTimeSays(stage: string, timeSays: Says): void {
    this.#say(stage, { timeSays });
  }
  setLevelSays(stage: string, levelSays: Says): void {
    this.#say(stage, { levelSays });
  }
  #say(stage: string, words: Partial<Stage>): void {
    if (this.#stages.some((one) => one.id === stage)) {
      this.options.stages = this.stages().map((one) => (one.id === stage ? { ...one, ...words } : one));
      this.#build();
      this.changed();
    }
  }
  set(stage: string, time: number | null, level: number | null): boolean {
    const at = this.#stages.findIndex((one) => one.id === stage);
    if (at < 0) {
      return false;
    }
    for (const [index, to] of [[this.#longPart(at), time], [this.#partOf(at, "level"), level]] as const) {
      if (index >= 0 && to !== null && !this.waitsFor(this.partName(index), () => this.#is(index, to))) {
        this.#is(index, to);
      }
    }
    return true;
  }
  reset(): void {
    this.pieces().forEach((one, i) => {
      if (one.kind === "range" && typeof one.standard === "number") {
        this.put(i, one.way.taken(one.standard, one.value));
      }
    });
  }
  /** By the kit's word, or by what its `label` says. */
  nameOf(stage: number): string {
    const { id, label } = this.#stages[stage] ?? { id: "", label: "" };
    const known = `stage_${id}`;
    return label || (Object.hasOwn(words, known) ? this.onStage.word(known as WordId) : id);
  }
  heardOf(stage: number): string {
    return this.heardPart(this.#stages[stage]?.id ?? "", this.nameOf(stage));
  }
  writtenOf(stage: number): string {
    return this.writtenPart(this.#stages[stage]?.id ?? "", this.nameOf(stage));
  }
  /** For all of them where one name has no room: A D S R. */
  letterOf(stage: number): string {
    return this.letterFor(this.#stages[stage]?.id ?? "", [...this.nameOf(stage)][0] ?? "");
  }
  override pieceName(index: number): string {
    const { onStage: stage } = this;
    const { stage: at, part } = this.#meant[index] ?? { stage: 0, part: "time" };
    const label = stage.word("label_and_part", { label: this.label() || stage.word("envelope"), part: this.heardOf(at) });
    const more = part === "curve" ? "curve" : part === "level" && !this.lasts(at) ? "level" : null;
    return more ? stage.word("label_and_part", { label, part: this.heardPart(`${this.#stages[at]?.id}-${more}`, stage.word(`part_${more}`)) }) : label;
  }
  /** It is as long as the note is held. */
  lasts(stage: number): boolean {
    const one = this.#stages[stage];
    return one !== undefined && lasts(one);
  }
  protected override saysPiece(index: number, value: number): string {
    const { stage, part } = this.#meant[index] ?? {};
    return part === "time" ? timeText(value) : part === "place" ? placeText(value, this.#stages[stage ?? 0]?.steps ?? 0) : part === "level" ? placeText(value, Math.max(100, this.#stages[stage ?? 0]?.levelSteps ?? 0)) : numberText(value * 100, 5);
  }
  protected override saysOf(index: number): Says {
    const { stage = 0, part } = this.#meant[index] ?? {};
    const { timeSays = null, levelSays = null } = this.#stages[stage] ?? {};
    return part === "level" ? levelSays : part === "curve" ? null : timeSays;
  }
  protected override pieceChanged(index: number): void {
    const { stage, part } = this.#meant[index] ?? { stage: 0, part: "time" };
    const one = this.piece(index);
    this.#keep(index);
    if (one?.kind === "range") {
      this.tell(this.options.onChange, this.#stages[stage]?.id ?? "", part, one.value);
    }
  }
  #partOf(stage: number, part: Part): number {
    return this.#meant.findIndex((one) => one.stage === stage && one.part === part);
  }
  /** Its time, or its place. */
  #longPart(stage: number): number {
    return this.#meant.findIndex((one) => one.stage === stage && (one.part === "time" || one.part === "place"));
  }
  /** Whether anything of this stage can be changed now. One that can't be changed at all isn't dim for that. */
  isFreeStage(stage: number): boolean {
    const own = this.#meant.flatMap((one, i) => (one.stage === stage ? [i] : []));
    return !own.length || own.some((index) => this.isFree(index));
  }
  /** What stands across from its label. */
  aside(): string {
    const at = this.inView();
    const meant = this.#meant[at];
    if (!meant) {
      return "";
    }
    const name = meant.part === "curve" ? this.writtenPart(`${this.#stages[meant.stage]?.id}-curve`, this.onStage.word("part_curve")) : this.writtenOf(meant.stage);
    const value = this.written(at);
    return value && name ? this.onStage.word("name_and_value", { name, value }) : value || name;
  }
  /** Which stage the dial is on, or a hand has. */
  stageInView(): number {
    return this.#meant[this.inView()]?.stage ?? -1;
  }
  reads(): string {
    const { onStage: stage } = this;
    const all = this.#stages.map((_, i) => {
      const [long, level] = [this.#longPart(i), this.#partOf(i, "level")];
      // Words go with what the stage has itself, and not with a level that comes from the next one
      const says = stage.joined(long < 0 ? "" : this.heard(long), level >= 0 ? this.heard(level) : this.lasts(i) ? numberText(levelOf(this.#stages, i) * 100, 1, "%") : "");
      return stage.word("name_and_value", { name: this.heardOf(i), value: says });
    });
    return stage.word("label_and_value", { label: this.label() || stage.word("envelope"), value: stage.joined(...all) });
  }

  spans(stages: readonly Stage[] = this.#stages): StageSpan[] {
    const ways = this.#stages.map((_, i) => this.#longWay(i));
    return pictureOf(stages, (ms, stage) => ways[stage]?.share(ms) ?? 0);
  }
  /** Where the controls in the hand stand, in shares of the picture. */
  hands(): { ending: string; x: number; y: number }[] {
    return this.waiting().flatMap(({ index, at }) => {
      const { stage, part } = this.#meant[index] ?? { stage: 0, part: "curve" };
      const span = part === "curve" ? undefined : this.spans(this.#stages.map((one, i) => (i === stage ? { ...one, [part]: at } : one)))[stage];
      return span ? [{ ending: this.piece(index)?.ending ?? "", x: this.lasts(stage) ? (span.fromX + span.toX) / 2 : span.toX, y: span.toY }] : [];
    });
  }
  stageAt(place: number): number {
    return this.#meant[this.firstIn(place)]?.stage ?? -1;
  }
  /** Where there is something to take hold of, in shares of the picture. */
  grip(place: number): { x: number; y: number } {
    const at = this.stageAt(place);
    const span = this.spans()[at] ?? { fromX: 0, toX: 0, toY: 0 };
    return { x: this.lasts(at) ? (span.fromX + span.toX) / 2 : span.toX, y: span.toY };
  }
  #picture(): DOMRect | null {
    const box = this.element?.querySelector(".arx-envelope-in")?.getBoundingClientRect();
    return box?.width && box.height ? box : null;
  }
  #nearest(x: number, y: number): number {
    const box = this.#picture();
    let [found, best] = [-1, this.onStage.px(NEAR)];
    for (let i = 0; box && i < this.stops(); i++) {
      const at = this.grip(i);
      const away = Math.hypot(box.left + at.x * box.width - x, box.bottom - at.y * box.height - y);
      if (away < best) {
        [found, best] = [i, away];
      }
    }
    return found;
  }
  /** The part that a finger going up and down changes: its own level, or that of the one that it goes to. */
  #levelFor(stage: number): number {
    const at = this.#stages.findIndex((one, i) => i >= stage && one.level !== null);
    return this.#meant.findIndex((one) => one.stage === at && one.part === "level");
  }
  override touch(touch: Touch): boolean {
    if (touch.phase === "down") {
      this.#grabbed = this.#nearest(touch.x, touch.y);
      return false;
    }
    const box = this.#picture();
    if (touch.phase !== "drag" || this.#grabbed < 0 || this.#grabbed >= this.stops() || !box) {
      return false;
    }
    const stage = this.stageAt(this.#grabbed);
    if ((this.inHand() < 0 || this.placeOf(this.inHand()) !== this.#grabbed) && !this.takePlace(this.#grabbed)) {
      return true;
    }
    const time = this.#longPart(stage);
    const level = this.#levelFor(stage);
    if (time >= 0 && this.isFree(time)) {
      this.fingerHas(this.partName(time));
      const wide = (touch.x - box.left) / box.width - (this.spans()[stage]?.fromX ?? 0);
      this.put(time, this.#longWay(stage).under(timeShare(wide, this.#stages)));
    }
    const one = this.piece(level);
    if (one?.kind === "range" && this.hasDial() && this.isFree(level)) {
      this.fingerHas(this.partName(level));
      this.put(level, one.way.fit((box.bottom - touch.y) / box.height));
    }
    return true;
  }
  pressedAt(event: MouseEvent): void {
    const place = this.options.picture ? -1 : this.#nearest(event.clientX, event.clientY);
    if (place < 0) {
      this.onStage.tappedBeside();
    } else {
      this.takePlace(place);
    }
  }
}

/** Points along one stage. Straight ones have two, as many short lines are rough. */
function alongStage(span: StageSpan, curve: number): [number, number][] {
  const count = curve === 0 ? 1 : 24;
  return Array.from({ length: count + 1 }, (_, i) => {
    const share = i / count;
    return [span.fromX + (span.toX - span.fromX) * share, span.fromY + (span.toY - span.fromY) * bend(share, curve)];
  });
}

function EnvelopeView({ model }: ViewProps<EnvelopeModel>): ReactNode {
  const { tone, height } = model.options;
  const stage = model.onStage;
  const { tiny, scale } = stage.metrics;
  const [side, top] = [thin(tiny, scale, 2, 16), thin(tiny, scale, 2, 12)];
  const width = Math.max(20, useUnits(model) - 2 * side);
  const high = Math.max(10, heightOf(stage, height) - top - thin(tiny, scale, 2, 2));
  const [spans, stages] = [model.spans(), model.stages()];
  const points = spans.flatMap((span, i) => alongStage(span, model.lasts(i) ? 0 : (stages[i]?.curve ?? 0)));
  const at = ([x, y]: readonly [number, number]) => `${round(x * width)} ${round((1 - y) * high)}`;
  const line = `M${points.map(at).join("L")}`;
  const end = spans.at(-1)?.toX ?? 0;
  const here = model.stageInView();
  // One name that has no room, and all are letters: A D S R
  const whole = spans.every((span, i) => textWide(model.writtenOf(i)) + 8 <= (span.toX - span.fromX) * width);
  const thick = thin(tiny, scale, 1, 5);
  return (
    <div {...rootProps(model)} className="arx-envelope" data-arx-tone={tone} role={model.options.picture ? "img" : "group"} aria-label={model.reads()} {...pressProps(model, (event) => model.pressedAt(event))} {...useDrag(model)}>
      <Head label={model.labelShown()} value={model.aside()} strong={model.handSeen() >= 0} />
      <span className="arx-envelope-in" style={vars({ "--high": `${high}`, "--side": side, "--top": top })}>
        <svg className="arx-drawing" viewBox={`0 0 ${round(width)} ${round(high)}`} preserveAspectRatio="none" aria-hidden="true">
          <path className="arx-picture-line" d={`M0 ${round(high)}H${round(width)}`} strokeWidth={thin(tiny, scale, 1, 2)} />
          {!stage.skin.one_bit && <path className="arx-picture-area" d={`${line}L${at([end, 0])}L${at([0, 0])}Z`} />}
          {!tiny && spans.slice(0, -1).map((span) => <path key={span.toX} className="arx-picture-line" d={`M${round(span.toX * width)} 0V${round(high)}`} strokeDasharray="5 7" strokeWidth={1} />)}
          <path className="arx-picture-drawn" d={line} strokeWidth={thick} />
        </svg>
        {model.places().map((_, i) => {
          const grip = model.grip(i);
          const held = model.placeOf(model.handSeen()) === i;
          return <span key={model.stopName(i)} className="arx-grip" data-arx-mark={model.dialMark(i)} data-arx-full={held || undefined} data-arx-off={!model.canUse(i) || undefined} style={vars({ "--x": grip.x, "--y": grip.y })} />;
        })}
        {model.hands().map(({ ending, x, y }) => (
          <span key={ending} className="arx-grip arx-grip-hand" style={vars({ "--x": x, "--y": y })} />
        ))}
        {!tiny &&
          spans.map((span, i) => (
            <span key={stages[i]?.id} className="arx-envelope-name" aria-hidden="true" data-arx-here={i === here || undefined} data-arx-off={!model.isFreeStage(i) || undefined} style={vars({ "--x": (span.fromX + span.toX) / 2 })}>
              {whole ? model.writtenOf(i) : model.letterOf(i)}
            </span>
          ))}
      </span>
      <PieceInputs model={model} />
      <Changed model={model} />
    </div>
  );
}
/** What an app can call on an envelope: what the catalogue has, and what goes with `pickup`. */
export type EnvelopeControl = EnvelopeHandle & Pick<EnvelopeModel, "controlAt">;
export const Envelope = /* @__PURE__ */ define<EnvelopeOptions, EnvelopeControl, EnvelopeModel, EnvelopeExtras>("envelope", EnvelopeModel, EnvelopeView, { ...defaults.envelope, ranges: {}, pickup: null, picture: false }, begins.envelope);

// --- Waveform -----------------------------------------------------------------------------------------------------------------------------------

const marks = ["start", "loop_from", "loop_to", "end"] as const;
type MarkName = (typeof marks)[number];
const optionOf = { start: "start", loop_from: "loopFrom", loop_to: "loopTo", end: "end" } as const satisfies Record<MarkName, keyof WaveformOptions>;
const endingOf = (mark: MarkName) => `-${mark.replace("_", "-")}`;

class WaveformModel extends Parted<WaveformOptions> implements WaveformHandle {
  #marks: MarkName[] = [];
  #grabbed = -1;

  constructor(stage: StageCore, options: Complete<WaveformOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#build();
  }
  protected override takes(key: keyof WaveformOptions, value: Complete<WaveformOptions>[keyof WaveformOptions]): boolean {
    const mark = marks.find((one) => optionOf[one] === key);
    return mark !== undefined && typeof value === "number" && this.waitsFor(endingOf(mark).slice(1), () => void this.setMark(mark, value));
  }
  protected override tookOver(): void {
    this.#build();
  }
  length(): number {
    return this.options.length > 0 ? this.options.length : 100;
  }
  #build(): void {
    this.#marks = marks.filter((mark) => this.options[optionOf[mark]] !== null);
    const way = new Way({ min: 0, max: this.length(), step: this.options.step });
    let before = 0;
    this.setPieces(
      this.#marks.map((mark): ControlPiece => {
        before = clamp(before, this.options[optionOf[mark]] ?? 0, this.length()); // None begins before the one that it comes after
        return { kind: "range", ending: endingOf(mark), way, value: before, unit: this.options.unit };
      }),
    );
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "waveform");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override suffixes(): readonly string[] {
    return marks.map(endingOf);
  }
  marks(): readonly MarkName[] {
    return this.#marks;
  }
  nameOf(mark: MarkName): string {
    return this.onStage.word(`mark_${mark}`);
  }
  override pieceName(index: number): string {
    const { onStage: stage } = this;
    return stage.word("label_and_part", { label: this.label() || stage.word("waveform"), part: this.nameOf(this.#marks[index] ?? "start") });
  }
  protected override kept(index: number, value: number): number {
    const neighbour = (at: number, end: number) => {
      const one = this.piece(at);
      return one?.kind === "range" ? one.value : end;
    };
    return clamp(neighbour(index - 1, 0), value, neighbour(index + 1, this.length()));
  }
  protected override pieceChanged(index: number): void {
    const mark = this.#marks[index];
    const one = this.piece(index);
    if (mark && one?.kind === "range") {
      this.options[optionOf[mark]] = one.value;
      this.#build(); // One that was pushed goes back as far as there is room by now
      this.tell(this.options.onChange, mark, one.value);
    }
  }
  setMark(mark: string, value: number): boolean {
    const index = this.#marks.indexOf(mark as MarkName);
    if (index < 0 || !Number.isFinite(value)) {
      return false;
    }
    if (this.waitsFor(this.partName(index), () => void this.setMark(mark, value))) {
      return true;
    }
    this.options[optionOf[mark as MarkName]] = value; // As far as the one before lets it, now and once that is elsewhere: so it doesn't matter which is said first
    this.#build();
    this.changed();
    return true;
  }
  mark(mark: string): number | null {
    return this.valueAt(endingOf(mark as MarkName));
  }
  setSamples(samples: number[]): void {
    this.options.samples = samples;
    this.notify();
  }
  setShape(shape: Complete<WaveformOptions>["shape"]): void {
    this.options.shape = shape;
    this.notify();
  }
  setPlayhead(at: number | null): void {
    this.options.playhead = at;
    this.notify();
  }
  setView(zoom: number, view: number): void {
    Object.assign(this.options, { zoom, view });
    this.notify();
  }
  zoom(): number {
    return Number.isFinite(this.options.zoom) ? Math.max(1, this.options.zoom) : 1;
  }
  /** What a hand holds is in view, with a little of what is beside it. */
  view(): number {
    const zoom = this.zoom();
    const wide = this.length() / zoom;
    const most = this.length() - wide;
    const from = clamp(0, Number.isFinite(this.options.view) ? this.options.view : 0, most);
    const one = this.piece(this.inHand());
    if (one?.kind !== "range" || zoom <= 1) {
      return from;
    }
    const to = one.value < from + wide * 0.1 ? one.value - wide * 0.1 : one.value > from + wide * 0.9 ? one.value - wide * 0.9 : from;
    return clamp(0, to, most);
  }
  /** Where a place of the sound is, in shares of the picture. */
  shareOf(value: number): number {
    return ((value - this.view()) / this.length()) * this.zoom();
  }
  aside(): string {
    const at = this.inView();
    const mark = this.#marks[at];
    return mark ? this.onStage.word("name_and_value", { name: this.nameOf(mark), value: this.written(at) }) : "";
  }
  reads(): string {
    const { onStage: stage } = this;
    const { samples, shape } = this.options;
    return stage.word("label_and_value", {
      label: this.label() || stage.word("waveform"),
      value: stage.joined(
        samples.length ? "" : shape === "none" ? stage.word("no_points") : stage.word(`wave_${shape}`),
        ...this.#marks.map((mark, i) => stage.word("name_and_value", { name: this.nameOf(mark), value: this.written(i) })),
      ),
    });
  }
  /** What it is drawn of. */
  drawn(): readonly number[] {
    const { samples, shape, turns } = this.options;
    return samples.length || shape === "none" ? samples : samplesOf(shape, 512, clamp(0.1, turns, 64));
  }
  #picture(): DOMRect | null {
    const box = this.element?.querySelector(".arx-wave")?.getBoundingClientRect();
    return box?.width ? box : null;
  }
  #nearest(x: number, y: number): number {
    const box = this.#picture();
    let [found, best] = [-1, this.onStage.px(30)];
    this.pieces().forEach((one, i) => {
      const away = box && y >= box.top && one.kind === "range" ? Math.abs(box.left + this.shareOf(one.value) * box.width - x) : best;
      if (away < best) {
        [found, best] = [i, away];
      }
    });
    return found;
  }
  override touch(touch: Touch): boolean {
    if (touch.phase === "down") {
      this.#grabbed = this.#nearest(touch.x, touch.y);
      return false;
    }
    const box = this.#picture();
    const taken = this.inHand() === this.#grabbed;
    if (touch.phase !== "drag" || this.#grabbed < 0 || !box || (!(taken && this.dragsAnyWay(touch)) && Math.abs(touch.dy) > Math.abs(touch.dx))) {
      return false;
    }
    if (!taken) {
      this.take(this.#grabbed);
    }
    const one = this.piece(this.#grabbed);
    if (one?.kind === "range") {
      this.fingerHas(this.partName(this.#grabbed));
      this.put(this.#grabbed, one.way.fit(this.view() + (((touch.x - box.left) / box.width) * this.length()) / this.zoom()));
    }
    return true;
  }
  pressedAt(event: MouseEvent): void {
    const index = this.#nearest(event.clientX, event.clientY);
    if (index < 0) {
      this.onStage.tappedBeside();
    } else {
      this.take(index);
    }
  }
}

/** Upright lines beside each other, one for each column of a picture. */
const columnPath = (columns: readonly { x: number; top: number; low: number }[]): string => columns.map(({ x, top, low }) => `M${round(x)} ${round(top)}V${round(low)}`).join("");

function WaveformView({ model }: ViewProps<WaveformModel>): ReactNode {
  const { label, tone, height, playhead } = model.options;
  const stage = model.onStage;
  const { tiny, scale } = stage.metrics;
  const bit = stage.skin.one_bit;
  const side = thin(tiny, scale, 2, 10);
  const width = Math.max(20, useUnits(model) - 2 * side);
  const high = heightOf(stage, height);
  const [each, line, thick] = [thin(tiny, scale, 1, 2), thin(tiny, scale, 1, 3), thin(tiny, scale, 1, 3)];
  const half = (high - line) / 2 - (tiny ? 0 : 4);
  const samples = model.drawn();
  const from = model.view() / model.length();
  const y = (value: number) => high / 2 - clamp(-1, value, 1) * half;
  const [start, end] = [model.mark("start"), model.mark("end")];
  const columns = columnsOf(samples, from, from + 1 / model.zoom(), Math.trunc(width / each)).map(({ low, high: up }, i) => {
    const place = (from + (i * each) / width / model.zoom()) * model.length();
    return { x: (i + 0.5) * each, top: y(up) - line / 2, low: y(low) + line / 2, played: (start === null || place >= start) && (end === null || place < end) };
  });
  const [loopFrom, loopTo] = [model.mark("loop_from"), model.mark("loop_to")];
  const inside = (value: number) => clamp(0, model.shareOf(value), 1) * width;
  const head = playhead === null ? -1 : model.shareOf(clamp(0, playhead, model.length()));
  const flag = thin(tiny, scale, 2, 11);
  return (
    <div {...rootProps(model)} className="arx-waveform" data-arx-tone={tone} role="group" aria-label={model.reads()} {...pressProps(model, (event) => model.pressedAt(event))} {...useDrag(model)}>
      {(label || model.stops() > 0) && <Head label={model.labelShown()} value={model.aside()} strong={model.inHand() >= 0} />}
      <span className="arx-wave" style={vars({ "--high": high, "--side": side })}>
        <svg className="arx-drawing" viewBox={`0 0 ${round(width)} ${round(high)}`} preserveAspectRatio="none" aria-hidden="true">
          {loopFrom !== null && loopTo !== null && !bit && <rect className="arx-wave-loop" x={inside(loopFrom)} width={Math.max(0, inside(loopTo) - inside(loopFrom))} height={high} />}
          <path className="arx-picture-line" d={`M0 ${high / 2}H${round(width)}`} strokeWidth={1} />
          <path className="arx-wave-dim" d={columnPath(columns.filter((one, i) => !one.played && (!bit || i % 2 === 0)))} strokeWidth={each} />
          <path className="arx-wave-drawn" d={columnPath(columns.filter((one) => one.played))} strokeWidth={each} />
          {model.marks().map((mark, i) => {
            const one = model.piece(i);
            const at = one?.kind === "range" ? model.shareOf(one.value) : -1;
            const [loop, opens] = [mark.startsWith("loop"), mark === "start" || mark === "loop_from"];
            const x = at * width;
            const to = opens ? x + flag : x - flag;
            return (
              at >= -0.01 &&
              at <= 1.01 && (
                <g key={mark} className="arx-wave-mark" data-arx-loop={loop || undefined} data-arx-on={i === model.inHand() || undefined}>
                  <path d={`M${round(x)} 0V${round(high)}`} strokeWidth={thick} />
                  {/* It shows to which side it opens */}
                  <path className="arx-wave-flag" d={loop ? `M${round(x)} ${round(high - flag)}V${round(high)}H${round(to)}Z` : `M${round(x)} ${flag}V0H${round(to)}Z`} />
                </g>
              )
            );
          })}
          {head >= 0 && head <= 1 && <path className="arx-playhead" d={`M${round(head * width)} 0V${round(high)}`} strokeWidth={thick} />}
        </svg>
        {samples.length === 0 && <span className="arx-picture-none">{stage.word("no_points")}</span>}
        {model.marks().map((mark, i) => {
          const one = model.piece(i);
          return <span key={mark} className="arx-wave-grip" data-arx-mark={model.dialMark(i)} style={vars({ "--x": one?.kind === "range" ? clamp(0, model.shareOf(one.value), 1) : 0 })} />;
        })}
      </span>
      <PieceInputs model={model} />
      <Changed model={model} />
    </div>
  );
}
export const Waveform = /* @__PURE__ */ define<WaveformOptions, WaveformHandle, WaveformModel>("waveform", WaveformModel, WaveformView, defaults.waveform, begins.waveform);

// --- Scope --------------------------------------------------------------------------------------------------------------------------------------------

class ScopeModel extends Shown<ScopeOptions> implements ScopeHandle {
  override wants(): string {
    return idOr("", this.options.label, "scope");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  set(samples: number[]): void {
    this.options.samples = samples;
    this.notify();
  }
  reads(): string {
    const { onStage: stage } = this;
    const { samples, step, unit } = this.options;
    const { count, low, high } = summaryOf(samples);
    return stage.word("label_and_value", {
      label: this.label() || stage.word("scope"),
      value: count ? stage.word("swing", { low: numberText(low, step), high: numberText(high, step, unit) }) : stage.word("no_points"),
    });
  }
}

function ScopeView({ model }: ViewProps<ScopeModel>): ReactNode {
  const { samples, trigger, min, max, tone, label, height } = model.options;
  const stage = model.onStage;
  const { tiny, scale } = stage.metrics;
  const width = Math.max(20, useUnits(model));
  const high = heightOf(stage, height);
  const [each, line] = [thin(tiny, scale, 1, 2), thin(tiny, scale, 1, 4)];
  const room = high - line - 2;
  const y = (value: number) => high - 1 - line / 2 - shareOf(value, min, max) * room;
  const from = trigger === null ? 0 : firstRise(samples, trigger);
  const columns = columnsOf(samples.slice(from), 0, 1, Math.trunc(width / each)).map((one, i) => ({ x: (i + 0.5) * each, top: y(one.high) - line / 2, low: y(one.low) + line / 2 }));
  const plain = tiny || stage.skin.one_bit;
  const lines = (count: number, long: number) => Array.from({ length: count + 1 }, (_, i) => round(((long - 1) * i) / count + 0.5));
  return (
    <div {...rootProps(model)} className="arx-scope" data-arx-tone={tone} role="img" aria-label={model.reads()}>
      {label && <Head label={model.labelShown()} value="" />}
      <span className="arx-wave" style={vars({ "--high": high, "--side": 0 })}>
        <svg className="arx-drawing" viewBox={`0 0 ${round(width)} ${round(high)}`} preserveAspectRatio="none" aria-hidden="true">
          <path
            className="arx-picture-line"
            d={plain ? `M1 1H${round(width - 1)}V${round(high - 1)}H1Z` : [...lines(8, width).map((x) => `M${x} 0V${round(high)}`), ...lines(4, high).map((down) => `M0 ${down}H${round(width)}`)].join("")}
            strokeWidth={thin(tiny, scale, 1, 1)}
          />
          <path className="arx-wave-drawn" d={columnPath(columns)} strokeWidth={each} />
        </svg>
        {samples.length === 0 && <span className="arx-picture-none">{stage.word("no_points")}</span>}
      </span>
    </div>
  );
}
export const Scope = /* @__PURE__ */ define<ScopeOptions, ScopeHandle, ScopeModel>("scope", ScopeModel, ScopeView, defaults.scope);

// --- Spectrum -------------------------------------------------------------------------------------------------------------------------------------------

class SpectrumModel extends Shown<SpectrumOptions> implements SpectrumHandle {
  override wants(): string {
    return idOr("", this.options.label, "spectrum");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  set(levels: number[], peaks: number[] = []): void {
    Object.assign(this.options, { levels, peaks });
    this.notify();
  }
  ends(): { low: number; high: number } {
    const low = this.options.low > 0 ? this.options.low : 20;
    return { low, high: this.options.high > low ? this.options.high : low * 1000 };
  }
  reads(): string {
    const { onStage: stage } = this;
    const { levels, even, step } = this.options;
    const { low, high } = this.ends();
    const highest = Math.max(...levels.filter(Number.isFinite));
    return stage.word("label_and_value", {
      label: this.label() || stage.word("spectrum"),
      value: Number.isFinite(highest) ? stage.word("highest_at", { value: numberText(highest, step, "dB"), at: hzText(hzOf(levels.indexOf(highest), levels.length, even, low, high)) }) : stage.word("no_points"),
    });
  }
}

function SpectrumView({ model }: ViewProps<SpectrumModel>): ReactNode {
  const { levels, peaks, even, min, max, tone, label, height } = model.options;
  const stage = model.onStage;
  const { tiny, scale } = stage.metrics;
  const bit = stage.skin.one_bit;
  const width = Math.max(20, useUnits(model));
  const high = heightOf(stage, height);
  const { low, high: most } = model.ends();
  const [each, line] = [thin(tiny, scale, 1, 3), thin(tiny, scale, 1, 3)];
  const y = (value: number) => high - 1 - shareOf(value, min, max) * (high - line - 1);
  const count = Math.trunc(width / each);
  const drawn = (of: readonly number[]) => spectrumOf(of, even, low, most, count).map((one, i) => `${round((i + 0.5) * each)} ${round(y(one.high))}`);
  const [top, held] = [drawn(levels), drawn(peaks)];
  const way = new Way({ min: low, max: most, step: 1, scale: "log" });
  let end = -10;
  const tens = Array.from({ length: 12 }, (_, i) => 10 ** (i + 1)).filter((hz) => hz >= low * 0.999 && hz <= most * 1.001);
  return (
    <div {...rootProps(model)} className="arx-spectrum" data-arx-tone={tone} role="img" aria-label={model.reads()}>
      {label && <Head label={model.labelShown()} value="" />}
      <span className="arx-wave" style={vars({ "--high": high, "--side": 0 })}>
        <svg className="arx-drawing" viewBox={`0 0 ${round(width)} ${round(high)}`} preserveAspectRatio="none" aria-hidden="true">
          <path className="arx-picture-line" d={`${tens.map((hz) => `M${round(way.share(hz) * (width - 1) + 0.5)} 0V${round(high)}`).join("")}M0 ${round(high - 1)}H${round(width)}`} strokeWidth={thin(tiny, scale, 1, 1)} />
          {top.length > 0 && !bit && <path className="arx-picture-area" d={`M${round(each / 2)} ${round(high)}L${top.join("L")}V${round(high)}Z`} />}
          {top.length > 0 && <path className="arx-picture-drawn" d={`M${top.join("L")}`} strokeWidth={line} />}
          {held.length > 0 && <path className="arx-spectrum-peaks" d={`M${held.join("L")}`} strokeWidth={line / 2} strokeDasharray={bit ? "2 4" : undefined} />}
        </svg>
        {levels.length === 0 && <span className="arx-picture-none">{stage.word("no_points")}</span>}
        {!tiny &&
          tens.map((hz) => {
            const says = hz < 1000 ? numberText(hz, 1) : `${numberText(hz / 1000, 1)}k`;
            const wide = textWide(says);
            const left = clamp(0, way.share(hz) * width - wide / 2, width - wide);
            if (left <= end + 8) {
              return null;
            }
            end = left + wide;
            return (
              <span key={hz} className="arx-spectrum-hz" aria-hidden="true" style={vars({ "--x": (left + wide / 2) / width })}>
                {says}
              </span>
            );
          })}
      </span>
      {!tiny && <span className="arx-spectrum-below" style={{ height: `calc(${SMALL_CAP + 9} * var(--arx-u))` }} />}
    </div>
  );
}
export const Spectrum = /* @__PURE__ */ define<SpectrumOptions, SpectrumHandle, SpectrumModel>("spectrum", SpectrumModel, SpectrumView, defaults.spectrum);
