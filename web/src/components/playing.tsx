// Clips by track and scene, and a root with a mode.
import type { ReactNode } from "react";
import { Control, idOr, type Said } from "../core/control.ts";
import { hasNote, pitchWord } from "../core/notes.ts";
import { type Affordance, idsOf, type Operation, type Result } from "../core/semantics.ts";
import { choicesOf, invoked, switched } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp } from "../core/text.ts";
import type { CommonProps, Complete, IconName } from "../core/types.ts";
import {
  type Choice,
  type Clip,
  type ClipGridHandle,
  type ClipGridOptions,
  type ScaleChooserHandle,
  type ScaleChooserOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { inOctave, inScale, isBlack, letterOf, type ModeId, modeIds, notesOf, parseNote } from "../music.ts";
import { cellLook } from "../core/cells.ts";
import { Changed, define, PartContext, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { useGround, useUnits } from "../react/ground.ts";
import { Icon } from "../react/Icon.tsx";
import { vars } from "../react/parts.tsx";
import { Wheel } from "./choose.tsx";
import { textWide } from "./ranged.tsx";
import { partOf } from "./sensed.tsx";
import { Head } from "./values.tsx";

// --- ClipGrid ------------------------------------------------------------------------------------------------------------------------------------

type ClipState = Required<Clip>["state"];
/** A clip, the button of a scene, or that of a track. */
interface ClipPlace {
  track: string | null;
  scene: string | null;
}
const signs: Record<ClipState, IconName | null> = { empty: null, stopped: "stop", queued: "clock", playing: "play", recording: "record" };
const runs = (state: ClipState): boolean => state === "playing" || state === "queued" || state === "recording";

class ClipGridModel extends Control<ClipGridOptions> implements ClipGridHandle {
  #tracks: Required<Choice>[] = [];
  #scenes: Required<Choice>[] = [];
  #places: (ClipPlace & { ending: string })[] = [];

  constructor(stage: StageCore, options: Complete<ClipGridOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#build();
  }
  protected override tookOver(_next: Complete<ClipGridOptions>, _said: Said): void {
    this.#build();
  }
  /** Row by row, each with the button of its scene after it, and then those that stop a track. */
  #build(): void {
    const { tracks, scenes, onScene, onStop } = this.options;
    this.#tracks = choicesOf(tracks);
    this.#scenes = choicesOf(scenes);
    const all: ClipPlace[] = [
      ...this.#scenes.flatMap((scene) => [...this.#tracks.map((track) => ({ track: track.id, scene: scene.id })), ...(onScene ? [{ track: null, scene: scene.id }] : [])]),
      ...(onStop ? this.#tracks.map((track) => ({ track: track.id, scene: null })) : []),
    ];
    const names = all.map(({ track, scene }) => (track === null ? `-scene-${scene}` : scene === null ? `-stop-${track}` : `-${track}-${scene}`));
    const ids = idsOf(names.length, (i) => ({ id: names[i] }));
    this.#places = all.map((place, i) => ({ ...place, ending: ids[i] ?? "" }));
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "clips");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override isGroup(): boolean {
    return true;
  }
  override suffixes(): readonly string[] {
    return this.#places.map((one) => one.ending);
  }
  tracks(): readonly Required<Choice>[] {
    return this.#tracks;
  }
  scenes(): readonly Required<Choice>[] {
    return this.#scenes;
  }
  placeOf(track: string | null, scene: string | null): number {
    return this.#places.findIndex((one) => one.track === track && one.scene === scene);
  }
  override stops(): number {
    return this.#places.length;
  }
  override stopName(stop: number): string {
    return this.#places[stop]?.ending ?? "";
  }
  clipAt(track: string, scene: string): Required<Clip> | null {
    const one = this.options.clips.find((clip) => clip.track === track && clip.scene === scene);
    return one ? { track, scene, name: one.name ?? "", state: one.state ?? "stopped", color: one.color ?? null } : null;
  }
  clips(): Required<Clip>[] {
    return this.options.clips.map(({ track = "", scene = "", name = "", state = "stopped", color = null }) => ({ track, scene, name, state, color }));
  }
  setClips(clips: Clip[]): void {
    this.options.clips = clips;
    this.changed();
  }
  setState(track: string, scene: string, state: ClipState): boolean {
    if (this.placeOf(track, scene) < 0) {
      return false;
    }
    const clips = this.clips();
    this.setClips(this.clipAt(track, scene) ? clips.map((one) => (one.track === track && one.scene === scene ? { ...one, state } : one)) : [...clips, { track, scene, state }]);
    return true;
  }
  setNames(tracks: Choice[], scenes: Choice[]): void {
    Object.assign(this.options, { tracks, scenes });
    this.rearranged(() => this.#build());
    this.changed();
  }
  /** What is empty has nothing to play or to stop, but it may be recorded into. */
  #canUse({ track, scene }: ClipPlace): boolean {
    return track === null || scene === null || this.options.canRecord || this.stateAt(track, scene) !== "empty";
  }
  stateAt(track: string, scene: string): ClipState {
    return this.clipAt(track, scene)?.state ?? "empty";
  }
  /** It only asks. What shows changes when the app says so. */
  override activate(stop: number): void {
    const place = this.#places[stop];
    if (!place) {
      return;
    }
    const { track, scene } = place;
    if (track === null) {
      this.tell(this.options.onScene, scene ?? "");
    } else if (scene === null) {
      this.tell(this.options.onStop, track);
    } else if (this.#canUse(place)) {
      this.tell(this.options.onClip, track, scene, !runs(this.stateAt(track, scene)));
    }
  }
  static called(all: readonly Required<Choice>[], id: string | null): string {
    return all.find((one) => one.id === id)?.label || (id ?? "");
  }
  stateWord(state: ClipState): string {
    return this.onStage.word(`clip_${state}`);
  }
  #named({ track, scene }: ClipPlace): string {
    const { onStage: stage } = this;
    const [trackName, sceneName] = [ClipGridModel.called(this.#tracks, track), ClipGridModel.called(this.#scenes, scene)];
    return track === null ? stage.word("scene_named", { scene: sceneName }) : scene === null ? stage.word("stop_named", { track: trackName }) : stage.word("label_and_part", { label: trackName, part: sceneName });
  }
  /** With what is in it, and what that does. */
  nameAt(stop: number): string {
    const place = this.#places[stop] ?? { track: null, scene: null };
    const { track, scene } = place;
    const name = this.#named(place);
    return track === null || scene === null
      ? name
      : this.onStage.word("label_and_value", { label: name, value: this.onStage.joined(this.clipAt(track, scene)?.name ?? "", this.stateWord(this.stateAt(track, scene))) });
  }
  aside(): string {
    const { track, scene } = this.#places[this.focusedStop()] ?? { track: null, scene: null };
    return track === null || scene === null ? "" : this.stateWord(this.stateAt(track, scene));
  }
  override describe(): Affordance[] {
    return this.#places.flatMap((place, i) => {
      if (!this.#canUse(place)) {
        return [];
      }
      const about = { id: this.id() + place.ending, label: this.nameAt(i) };
      const { track, scene } = place;
      return [track === null || scene === null ? this.action(about) : this.toggle(runs(this.stateAt(track, scene)), about)];
    });
  }
  override perform(id: string, operation: Operation): Result {
    const stop = this.#places.findIndex((one) => id === this.id() + one.ending);
    const { track, scene } = this.#places[stop] ?? { track: null, scene: null };
    return track === null || scene === null ? invoked(operation, () => this.activate(stop)) : switched(operation, runs(this.stateAt(track, scene)), () => this.activate(stop));
  }
  reads(): string {
    const { onStage: stage } = this;
    const all = this.#places.flatMap(({ track, scene }, i) => (track !== null && scene !== null && runs(this.stateAt(track, scene)) ? [this.nameAt(i)] : []));
    return stage.word("label_and_value", { label: this.label() || stage.word("clips"), value: all.length ? stage.joined(...all) : stage.word("nothing_plays") });
  }
}

function ClipGridView({ model }: ViewProps<ClipGridModel>): ReactNode {
  const { label, tone, onScene, onStop, canRecord } = model.options;
  const { onStage: stage } = model;
  const { tiny } = stage.metrics;
  const ground = useGround();
  const width = useUnits(model);
  const [tracks, scenes] = [model.tracks(), model.scenes()];
  const beside = (width * 2) / (3 * tracks.length + 2);
  const button = (track: string | null, scene: string | null, icon: IconName, words: string) => {
    const stop = model.placeOf(track, scene);
    return (
      <button
        key={`${track} ${scene}`}
        type="button"
        className="arx-clip arx-look"
        data-arx-flat=""
        data-arx-variant="soft"
        data-arx-tone="neutral"
        data-arx-low={scene === null || undefined}
        aria-label={model.nameAt(stop)}
        ref={model.stopRef(stop)}
        tabIndex={model.tabIndex(stop)}
        disabled={!model.enabled()}
        data-arx-mark={model.dialMark(stop)}
        {...pressProps(model, () => model.tapped(stop))}
      >
        <Icon icon={icon} size={21} filled />
        {!tiny && words && textWide(words) + 34 <= beside && <span className="arx-line">{words}</span>}
      </button>
    );
  };
  const clip = (track: string, scene: string) => {
    const stop = model.placeOf(track, scene);
    const one = model.clipAt(track, scene);
    const state = one?.state ?? "empty";
    const lit = state === "playing" || state === "recording";
    const own = state === "recording" ? "danger" : tone;
    const look = cellLook(stage.skin, ground, own, state === "recording" ? null : (one?.color ?? null), true, 1);
    const off = stage.skin.derived[ground];
    const sign = signs[state] ?? (canRecord ? "record" : null);
    return (
      <button
        key={`${track} ${scene}`}
        type="button"
        className="arx-clip"
        data-arx-state={state}
        aria-label={model.nameAt(stop)}
        aria-pressed={runs(state)}
        ref={model.stopRef(stop)}
        tabIndex={model.tabIndex(stop)}
        disabled={!model.enabled()}
        data-arx-mark={model.dialMark(stop)}
        style={state === "empty" ? vars({ "--line": off.dividing_line }) : vars({ "--fill": lit ? look.fill : off.cell.off.fill, "--line": look.line, "--ink": lit ? look.ink : off.text })}
        {...pressProps(model, () => model.tapped(stop))}
      >
        {sign && <Icon icon={sign} size={21} filled={sign !== "clock"} />}
        {!tiny && one?.name && <span className="arx-line">{one.name}</span>}
      </button>
    );
  };
  return (
    <div {...rootProps(model)} className="arx-clips" role="group" aria-label={model.label() || stage.word("clips")}>
      {label && <Head label={model.labelShown()} value={model.aside()} />}
      {model.stops() === 0 && <span className="arx-cells-none">{stage.word("none")}</span>}
      {model.stops() > 0 && (
        <span className="arx-clips-in" style={vars({ "--columns": `repeat(${Math.max(1, tracks.length)}, minmax(0, 3fr))${onScene ? (tiny ? " max-content" : " minmax(0, 2fr)") : ""}` })}>
          {!tiny && tracks.length > 0 && scenes.length > 0 && (
            <span className="arx-clips-row arx-clips-above" aria-hidden="true">
              {tracks.map((one) => (
                <span key={one.id} className="arx-line">
                  {one.label || one.id}
                </span>
              ))}
            </span>
          )}
          {scenes.map((scene) => (
            <span key={scene.id} className="arx-clips-row">
              {tracks.map((track) => clip(track.id, scene.id))}
              {onScene && button(null, scene.id, "play", scene.label || scene.id)}
            </span>
          ))}
          {onStop && <span className="arx-clips-row">{tracks.map((track) => button(track.id, null, "stop", ""))}</span>}
        </span>
      )}
    </div>
  );
}
export const ClipGrid = /* @__PURE__ */ define<ClipGridOptions, ClipGridHandle, ClipGridModel>("clip_grid", ClipGridModel, ClipGridView, defaults.clip_grid);

// --- ScaleChooser ------------------------------------------------------------------------------------------------------------------------------------

/** The same in every language, and with flats. */
const ROOTS = Array.from({ length: 12 }, (_, note) => letterOf(note).toLowerCase().replace("#", "-sharp"));

class ScaleChooserModel extends Control<ScaleChooserOptions> implements ScaleChooserHandle {
  constructor(stage: StageCore, options: Complete<ScaleChooserOptions>, common: CommonProps) {
    super(stage, options, common);
    this.options.root = this.#rootOf(options.root);
    this.options.mode = this.modes().find((one) => one === options.mode) ?? this.modes()[0] ?? "major";
  }
  /** Beyond its ends it is one of these. */
  #rootOf(wanted: number): number {
    return clamp(0, Math.round(wanted), 11);
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "scale");
  }
  override isGroup(): boolean {
    return true;
  }
  override suffixes(): readonly string[] {
    return ["-root", "-mode"];
  }
  protected override ownName(): string {
    return this.options.label;
  }
  /** Those to choose from, in the order in which there are. */
  modes(): readonly ModeId[] {
    const wanted = modeIds.filter((one) => !this.options.modes.length || this.options.modes.includes(one));
    return wanted.length ? wanted : ["major"];
  }
  root(): number {
    return this.options.root;
  }
  mode(): string {
    return this.options.mode;
  }
  modeAt(): number {
    return Math.max(0, this.modes().indexOf(this.options.mode as ModeId));
  }
  set(root: number, mode: string): boolean {
    if (!(root >= 0 && root <= 11 && Number.isInteger(root)) || !this.modes().some((one) => one === mode)) {
      return false;
    }
    if (root !== this.options.root || mode !== this.options.mode) {
      Object.assign(this.options, { root, mode });
      this.changed();
    }
    return true;
  }
  /** As a person does, or another program: it is told if it is another one. */
  put(root: number, mode: string): boolean {
    const before = this.value();
    const done = this.set(root, mode);
    if (done && this.value() !== before) {
      this.tell(this.options.onChange, this.root(), this.mode());
    }
    return done;
  }
  /** By a person, on one of its wheels. */
  turnedTo(root: number, mode: string): void {
    this.byHand(() => this.put(root, mode));
  }
  override changed(): void {
    super.changed();
    this.begun.is(this.value(), this.isByHand());
  }
  /** To any of its wheels. From one to the other is not elsewhere. */
  override comeTo(): void {
    this.begun.at(this.value());
  }
  override goneFrom(): void {
    if (this.begun.other() && this.canBeUsed()) {
      this.#sayDone();
    }
  }
  #sayDone(): void {
    this.begun.at(this.value());
    this.tellFirst(this.options.onDone, this.root(), this.mode());
  }
  protected override takes(key: keyof ScaleChooserOptions, value: Complete<ScaleChooserOptions>[keyof ScaleChooserOptions]): boolean {
    if (key === "root") {
      this.set(this.#rootOf(value as number), this.options.mode);
      return true;
    }
    if (key === "mode") {
      this.set(this.options.root, value as string);
      return true;
    }
    return false;
  }
  notes(): number[] {
    return notesOf(this.root(), this.mode() as ModeId);
  }
  value(): string {
    return `${letterOf(this.root(), this.options.flats)} ${this.mode()}`;
  }
  named(part?: "part_root" | "part_mode"): string {
    const label = this.label() || this.onStage.word("scale_chooser");
    return part ? this.onStage.word("label_and_part", { label, part: this.onStage.word(part) }) : label;
  }
  reads(): string {
    const { onStage: stage } = this;
    const { flats } = this.options;
    const [root, mode] = [this.root(), this.mode() as ModeId];
    const from = Array.from({ length: 12 }, (_, i) => root + i).filter((note) => inScale(note, root, mode));
    const is = stage.word("name_and_value", { name: pitchWord(stage, root, flats), value: stage.word(`mode_${mode}`) });
    return stage.word("label_and_value", { label: this.named(), value: stage.joined(is, stage.joined(...from.map((note) => pitchWord(stage, note, flats)))) });
  }
  override describe(): Affordance[] {
    return [this.action({ label: this.onStage.word("label_and_value", { label: this.named(), value: this.value() }) })];
  }
  override perform(_id: string, operation: Operation): Result {
    if (operation.op !== "set" && operation.op !== "invoke") {
      return "unsupported";
    }
    if (operation.op === "invoke" && operation.option === undefined) {
      const [first] = this.onStage.partsOf(this);
      if (first) {
        this.onStage.turnTo(first, 0);
      }
      return "done";
    }
    const [, root = "", mode = ""] = /^([A-Ga-g]\S?) (.+)$/u.exec(operation.option ?? "") ?? [];
    const note = root ? parseNote(`${root}3`) : null;
    let taken = false;
    const take = () => {
      taken = note !== null && this.byHand(() => this.put(inOctave(note), mode));
    };
    // Somebody gave both, unless the app has put something else there
    const kept = this.isKept(take, this.options.onDone, () => `${this.root()} ${this.mode()}`, `${note === null ? "" : inOctave(note)} ${mode}`);
    if (taken && kept) {
      this.#sayDone();
    }
    return taken ? "done" : "bad_arguments";
  }
}

function ScaleChooserView({ model }: ViewProps<ScaleChooserModel>): ReactNode {
  const { label, rows, flats } = model.options;
  const { onStage: stage } = model;
  const modes = model.modes();
  const notes = model.notes();
  return (
    <div {...rootProps(model)} className="arx-scale-chooser" role="group" aria-label={model.reads()}>
      {label && <Head label={model.labelShown()} value="" />}
      <span className="arx-date-wheels" style={vars({ "--parts": "minmax(0, 28fr) minmax(0, 72fr)" })}>
        <PartContext value={partOf(model, "-root")}>
          <Wheel
            label={model.named("part_root")}
            items={ROOTS.map((_, note) => pitchWord(stage, note, flats))}
            ids={ROOTS}
            chosen={model.root()}
            rows={rows}
            loops
            width="fill"
            disabled={!model.enabled()}
            whyDisabled={model.whyDisabled()}
            onChange={(root) => model.turnedTo(root, model.mode())}
          />
        </PartContext>
        <PartContext value={partOf(model, "-mode")}>
          <Wheel
            label={model.named("part_mode")}
            items={modes.map((mode) => stage.word(`mode_${mode}`))}
            ids={modes.map((mode) => mode.replaceAll("_", "-"))}
            chosen={model.modeAt()}
            rows={rows}
            width="fill"
            disabled={!model.enabled()}
            whyDisabled={model.whyDisabled()}
            onChange={(index) => model.turnedTo(model.root(), modes[index] ?? "major")}
          />
        </PartContext>
      </span>
      {/* Twelve beside each other, as black ones would be too narrow */}
      <span className="arx-scale-keys" aria-hidden="true">
        {ROOTS.map((id, note) => (
          <span key={id} data-arx-black={isBlack(note) || undefined} data-arx-in={hasNote(notes, note) || undefined} data-arx-root={note === model.root() || undefined} />
        ))}
      </span>
      <Changed model={model} />
    </div>
  );
}
export const ScaleChooser = /* @__PURE__ */ define<ScaleChooserOptions, ScaleChooserHandle, ScaleChooserModel>("scale_chooser", ScaleChooserModel, ScaleChooserView, defaults.scale_chooser, begins.scale_chooser);
