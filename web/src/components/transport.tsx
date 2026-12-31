// What starts, stops and records, and what a sequencer has besides: a loop, a metronome, a tempo and a position. It keeps no time of its own.
import type { MouseEvent, PointerEvent, ReactNode } from "react";
import { type ActionPiece, type ControlPiece, Parted, type RangePiece, type TogglePiece } from "../core/parted.ts";
import { ownWords, type Says, Way } from "../core/ranges.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, clockText, numberText } from "../core/text.ts";
import type { CommonProps, Complete, IconName } from "../core/types.ts";
import { type TransportHandle, type TransportOptions } from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { msOfTicks, placeOf, placeText, Taps, ticksInBeat } from "../music.ts";
import { define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { Icon } from "../react/Icon.tsx";
import { NativeRange } from "../react/parts.tsx";

const switches = ["record", "loop", "metronome"] as const;
type Switch = (typeof switches)[number];
type Role = "previous" | "play" | "next" | "stop" | Switch | "tempo" | "tap" | "loop-from" | "loop-to";
/** Where each is: the buttons, what is switched, the tempo, and the ends of the loop. */
const rows: readonly (readonly Role[])[] = [
  ["previous", "play", "next"],
  ["stop", "record", "loop", "metronome"],
  ["tempo", "tap"],
  ["loop-from", "loop-to"],
];
const icons: Partial<Record<Role, IconName>> = { previous: "previous", next: "next", stop: "stop", record: "record", loop: "repeat", metronome: "metronome" };

export class TransportModel extends Parted<TransportOptions> implements TransportHandle {
  readonly #taps = new Taps();

  /** The tempo that the app says in this drawing, until its ends are known. */
  #said: { readonly tempo: number | null } | null = null;

  constructor(stage: StageCore, options: Complete<TransportOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#build();
  }
  protected override takes(key: keyof TransportOptions, value: Complete<TransportOptions>[keyof TransportOptions]): boolean {
    if (key === "tempo") {
      this.#said = { tempo: value as number | null };
      return true;
    }
    return false;
  }
  protected override tookOver(): void {
    const before = this.options.tempo;
    Object.assign(this.options, this.#said ?? {});
    this.#said = null;
    this.#build();
    if (this.options.tempo !== before) {
      this.changed();
    }
  }
  override wants(): string {
    return this.options.id;
  }
  protected override ownName(): string {
    return "";
  }
  override suffixes(): readonly string[] {
    return [...new Set(["-previous", "-play", "-next", ...super.suffixes()])];
  }
  beat(): number {
    return ticksInBeat({ beats: this.options.beats, unit: this.options.beatUnit }, this.options.resolution);
  }
  /** Its ends, in ticks and at least one beat apart, or null without a loop. */
  loopEnds(): { from: number; to: number; most: number } | null {
    const { loopFrom, loopTo, length, beats } = this.options;
    if (loopFrom === null || loopTo === null) {
      return null;
    }
    const beat = this.beat();
    const most = Math.max(2 * beat, length > 0 ? length : 256 * Math.max(1, beats) * beat);
    const from = clamp(0, loopFrom, most - beat);
    return { from, to: clamp(from + beat, loopTo, most), most };
  }
  /** Quarters in a minute are 1 at least, as nothing comes from one to the next at 0. With the app's words the number is its own, and may begin anywhere. */
  #slowest(): number {
    const { slowest, tempoSays } = this.options;
    return Number.isFinite(slowest) && (tempoSays || slowest >= 1) ? slowest : 1;
  }
  #tempoWay(): Way {
    const { fastest, tempoStep } = this.options;
    const min = this.#slowest();
    return new Way({ min, max: Math.max(min, fastest), step: tempoStep });
  }
  /** As the app gives it, or else the kit's own word. None where the app has words, as it is in those. */
  #tempoUnit(): string {
    return this.options.tempoSays ? "" : (this.options.tempoUnit ?? this.onStage.word("bpm"));
  }
  tempo(): number | null {
    const { tempo } = this.options;
    const { min, max } = this.#tempoWay();
    return tempo === null || !Number.isFinite(tempo) ? null : clamp(min, tempo, max);
  }
  /** Only what is given is there, but for play. */
  #build(): void {
    const { options } = this;
    const ends = this.loopEnds();
    const tempo = this.tempo();
    if (tempo !== null) {
      options.tempo = tempo; // Between its ends, and nobody is told: one of 0 is 1 again once the words for it are gone
    }
    const press = (role: Role, there: unknown, hidden = false): ActionPiece[] => (there ? [{ kind: "action", ending: `-${role}`, ...(hidden ? { hidden } : {}) }] : []);
    const flip = (role: Switch, there: unknown): TogglePiece[] => (there ? [{ kind: "toggle", ending: `-${role}`, on: options[role] }] : []);
    const beats = (way: { max: number }) => new Way({ min: 0, max: way.max, step: this.beat() });
    const range = (role: Role, piece: Omit<RangePiece, "kind" | "ending">): RangePiece[] => [{ kind: "range", ending: `-${role}`, ...piece }];
    this.setPieces([
      ...press("previous", options.onPrevious),
      { kind: "toggle", ending: "-play", on: options.playing, primary: true },
      ...press("next", options.onNext),
      ...press("stop", options.onStop),
      ...flip("record", options.onRecord),
      ...flip("loop", options.onLoop),
      ...flip("metronome", options.onMetronome),
      ...(tempo !== null && options.onTempo
        ? [
            ...range("tempo", { way: this.#tempoWay(), value: tempo, unit: this.#tempoUnit() }),
            // By the time a tap is here from somewhere else it is another moment
            ...press("tap", options.clock || options.at !== null, true),
          ]
        : []),
      ...(ends && options.onLoopEnds
        ? [...range("loop-from", { way: beats({ max: ends.most }), value: ends.from }), ...range("loop-to", { way: beats({ max: ends.most }), value: ends.to })]
        : []),
    ]);
  }
  /** Nothing comes of tapping a tempo that can't be changed. */
  override canUse(stop: number): boolean {
    return super.canUse(stop) && !(this.roleOf(this.firstIn(stop)) === "tap" && this.off("tempo"));
  }
  /** "Tap" has no name of its own, as it is another way to set the tempo. */
  override partName(index: number): string {
    return this.roleOf(index) === "tap" ? "" : super.partName(index);
  }
  roleOf(index: number): Role {
    return (this.piece(index)?.ending.slice(1) ?? "play") as Role;
  }
  playing(): boolean {
    return this.options.playing;
  }
  /** Whether it has more than the buttons of a player. */
  isLarge(): boolean {
    return this.options.position !== null || this.tempo() !== null || this.loopEnds() !== null || this.pieces().some((_, i) => !rows[0]?.includes(this.roleOf(i)));
  }
  /** Others get "Play", which is on or off, as they may come too late. */
  override pieceName(index: number): string {
    const role = this.roleOf(index);
    return this.heardPart(role, this.onStage.word(role.replace("-", "_") as "play"));
  }
  /** On its button: what a press does now. */
  nameOf(index: number): string {
    return this.roleOf(index) === "play" && this.playing() ? this.heardPart("play", this.onStage.word("pause")) : this.pieceName(index);
  }
  #say(more: Partial<Complete<TransportOptions>>): void {
    Object.assign(this.options, more);
    this.#build();
    this.changed();
  }
  setPlaying(playing: boolean): void {
    if (playing !== this.options.playing) {
      this.#say({ playing });
    }
  }
  setRecord(record: boolean): void {
    this.#say({ record });
  }
  setLoop(loop: boolean): void {
    this.#say({ loop });
  }
  setMetronome(metronome: boolean): void {
    this.#say({ metronome });
  }
  setTempo(tempo: number): void {
    if (this.options.tempo !== null && Number.isFinite(tempo)) {
      this.#say({ tempo });
    }
  }
  setTempoSays(tempoSays: Says): void {
    this.#say({ tempoSays });
  }
  setPosition(position: number | null): void {
    this.options.position = position;
    this.notify();
  }
  setLoopEnds(loopFrom: number, loopTo: number): void {
    if (this.loopEnds()) {
      this.#say({ loopFrom, loopTo });
    }
  }
  /** Somebody tapped the tempo at this moment, in milliseconds of whoever calls. */
  tap(ms: number): void {
    const tempo = this.#taps.tap(ms);
    const at = this.indexOf("-tempo");
    const one = this.piece(at);
    if (tempo !== null && one?.kind === "range" && this.enabled() && this.isFree(at)) {
      this.put(at, one.way.fit(tempo));
    }
  }
  /** The moment of the tap itself, and not when a page that was busy heard of it. */
  tapNow(): void {
    const { clock, at } = this.options;
    const ms = clock ? clock() - this.onStage.late() : at;
    if (ms !== null) {
      this.tap(ms);
    }
  }
  protected override piecePressed(index: number): void {
    switch (this.roleOf(index)) {
      case "previous":
        this.tell(this.options.onPrevious);
        break;
      case "next":
        this.tell(this.options.onNext);
        break;
      case "stop":
        this.tell(this.options.onStop);
        break;
      default:
        this.tapNow();
    }
  }
  protected override pieceChanged(index: number): void {
    const one = this.piece(index) as ControlPiece;
    const role = this.roleOf(index);
    const { options } = this;
    if (one.kind === "toggle") {
      if (role === "play") {
        options.playing = one.on;
        this.tell(options.onPlay, one.on);
      } else if (role === "record") {
        options.record = one.on;
        this.tell(options.onRecord, one.on);
      } else if (role === "loop") {
        options.loop = one.on;
        this.tell(options.onLoop, one.on);
      } else {
        options.metronome = one.on;
        this.tell(options.onMetronome, one.on);
      }
    } else if (one.kind === "range" && role === "tempo") {
      options.tempo = one.value;
      this.tell(options.onTempo, one.value);
    } else {
      const [from, to] = [this.valueAt("-loop-from") ?? 0, this.valueAt("-loop-to") ?? 0];
      Object.assign(options, { loopFrom: from, loopTo: to });
      this.tell(options.onLoopEnds, from, to);
    }
  }
  protected override kept(index: number, value: number): number {
    const role = this.roleOf(index);
    return role === "loop-from"
      ? Math.min(value, (this.valueAt("-loop-to") ?? value) - this.beat())
      : role === "loop-to"
        ? Math.max(value, (this.valueAt("-loop-from") ?? value) + this.beat())
        : value;
  }
  placeText(ticks: number, all: boolean): string {
    return placeText(placeOf(ticks, { beats: this.options.beats, unit: this.options.beatUnit }, this.options.resolution), all);
  }
  protected override saysPiece(index: number, value: number): string {
    return this.roleOf(index).startsWith("loop-") ? this.placeText(value, false) : "";
  }
  protected override saysOf(index: number): Says {
    return this.roleOf(index) === "tempo" ? this.options.tempoSays : null;
  }
  tempoText(): string {
    const tempo = this.tempo();
    const own = tempo === null ? null : ownWords(this.options.tempoSays, tempo, (one) => this.#tempoWay().kept(one));
    return tempo === null ? "" : own !== null ? own : numberText(tempo, this.options.tempoStep, this.#tempoUnit());
  }
  loopText(): string {
    const ends = this.loopEnds();
    return ends ? this.onStage.word("low_to_high", { low: this.placeText(ends.from, false), high: this.placeText(ends.to, false) }) : "";
  }
  /** The time that it took to come here, if there is a tempo. */
  timeText(): string {
    const { position, resolution } = this.options;
    const tempo = this.tempo();
    return position === null || tempo === null || this.options.tempoSays ? "" : clockText(msOfTicks(position, tempo, resolution) / 1000);
  }
  reads(): string {
    const { onStage: stage } = this;
    const { position } = this.options;
    const loop = this.loopText();
    return stage.joined(
      position === null ? "" : stage.word("name_and_value", { name: stage.word("position"), value: this.placeText(position, true) }),
      this.timeText(),
      this.tempoText() || (this.tempo() === null ? "" : stage.word("name_and_value", { name: stage.word("tempo"), value: stage.word("not_known") })),
      loop && stage.word("name_and_value", { name: this.heardPart("loop", stage.word("loop")), value: loop }),
    );
  }
  /** One step less or more, at the ends of a number. */
  step(index: number, by: number): void {
    const one = this.piece(index);
    if (this.take(index) && one?.kind === "range") {
      this.put(index, one.way.moved(one.value, by));
    }
  }
  canGo(index: number, by: number): boolean {
    const one = this.piece(index);
    return one?.kind === "range" && this.enabled() && this.isFree(index) && this.kept(index, one.way.moved(one.value, by)) !== one.value;
  }
}

function TransportButton({ model, index }: { model: TransportModel; index: number }): ReactNode {
  const role = model.roleOf(index);
  const one = model.piece(index);
  const on = one?.kind === "toggle" && one.on;
  const stop = model.placeOf(index);
  const main = rows[0]?.includes(role) ?? false;
  const play = role === "play";
  const free = model.canUse(stop);
  const press = pressProps(model, () => model.tapped(stop));
  return (
    <button
      type="button"
      className="arx-button arx-look"
      data-arx-bare={role === "tap" ? undefined : ""}
      data-arx-size={play ? "large" : "medium"}
      data-arx-variant={play || (!main && on) ? "solid" : main ? "ghost" : "soft"}
      data-arx-tone={play || (on && role !== "record") ? "primary" : on ? "danger" : "neutral"}
      aria-label={role === "tap" ? undefined : model.nameOf(index)}
      aria-pressed={(!main || model.heardPart(role, "")) && one?.kind === "toggle" ? on : undefined} // "Pause" says that it plays, and a name of the app's doesn't
      ref={model.stopRef(stop)}
      disabled={!model.enabled() || !free}
      aria-description={model.off(model.partName(index))?.why || undefined}
      data-arx-off={!free || undefined}
      data-arx-mark={model.dialMark(stop)}
      {...press}
      {...(role === "tap"
        ? {
            // When the finger comes down is the beat, and not when it goes up again
            onPointerDown: (event: PointerEvent<HTMLElement>) => event.button <= 0 && model.usable() && model.onStage.during(event.timeStamp, () => model.tapNow()),
            onClick: (event: MouseEvent<HTMLElement>) => (event.detail === 0 ? press.onClick(event) : model.usable() && model.onStage.focus(model, stop)),
          }
        : {})}
    >
      <span className="arx-face">{role === "tap" ? model.pieceName(index) : <Icon icon={play ? (on ? "pause" : "play") : (icons[role] ?? "play")} size={play ? 39 : main ? 33 : 28} filled={role === "stop" || role === "record"} />}</span>
    </button>
  );
}

function TransportNumber({ model, index }: { model: TransportModel; index: number }): ReactNode {
  const one = model.piece(index);
  const stop = model.placeOf(index);
  if (one?.kind !== "range") {
    return null;
  }
  const side = (by: 1 | -1) => (
    <button
      type="button"
      tabIndex={-1}
      className="arx-number-side"
      aria-label={`${model.pieceName(index)} ${by > 0 ? "+" : "-"}`}
      disabled={!model.canGo(index, by)}
      {...pressProps(model, () => model.step(index, by))}
    >
      <Icon icon={by > 0 ? "plus" : "minus"} size={18} weight={1.3} />
    </button>
  );
  return (
    <span className="arx-number-box arx-transport-number" data-arx-mark={model.dialMark(stop)} data-arx-off={!model.isFree(index) || undefined} {...pressProps(model, () => model.tapped(stop))}>
      {side(-1)}
      <span className="arx-transport-value" aria-hidden="true" data-arx-strong={model.handSeen() === index || undefined}>
        {model.written(index)}
      </span>
      {side(1)}
      <NativeRange
        model={model}
        stop={stop}
        label={model.pieceName(index)}
        value={one.value}
        min={one.way.min}
        max={one.way.max}
        step={one.way.step}
        text={model.heard(index)}
        off={model.off(model.partName(index))}
        onSet={(value) => model.put(index, one.way.fit(value))}
      />
    </span>
  );
}

function TransportView({ model }: ViewProps<TransportModel>): ReactNode {
  const { position } = model.options;
  const large = model.isLarge();
  const has = (role: Role) => model.indexOf(`-${role}`) >= 0;
  const row = (roles: readonly Role[], kind: string, plain = "") => {
    const there = roles.map((role) => model.indexOf(`-${role}`)).filter((index) => index >= 0);
    if (!there.length) {
      return plain ? <span className="arx-transport-plain">{plain}</span> : null;
    }
    return (
      <span className="arx-transport-row" data-arx-row={kind}>
        {there.map((index) =>
          model.piece(index)?.kind === "range" ? <TransportNumber key={model.roleOf(index)} model={model} index={index} /> : <TransportButton key={model.roleOf(index)} model={model} index={index} />,
        )}
      </span>
    );
  };
  return (
    <div {...rootProps(model)} className="arx-transport" data-arx-large={large || undefined} role="group" aria-label={model.onStage.joined(model.label(), model.reads()) || undefined}>
      {position !== null && (
        <span className="arx-transport-place" aria-hidden="true">
          <span>{model.placeText(position, true)}</span>
          {model.timeText() && <span className="arx-transport-time">{model.timeText()}</span>}
        </span>
      )}
      {row(rows[0] ?? [], "play")}
      {row(rows[1] ?? [], "switches")}
      {row(rows[2] ?? [], "tempo", has("tempo") ? "" : model.tempoText())}
      {row(rows[3] ?? [], "loop", has("loop-from") ? "" : model.loopText())}
    </div>
  );
}
export const Transport = /* @__PURE__ */ define<TransportOptions, TransportHandle, TransportModel>("transport", TransportModel, TransportView, defaults.transport, begins.transport);
