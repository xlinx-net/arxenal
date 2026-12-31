// A note by its name, and what came in by MIDI. Nothing in here opens a device: the app does that, and hands in what it hears.
import type { ReactNode } from "react";
import { Field, type PartNumber, type Piece, type Typed } from "../core/field.ts";
import { noteText, pitchWord } from "../core/notes.ts";
import type { Reason } from "../core/reasons.ts";
import { turnedBy } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import { type MidiEvent, type MidiMonitorHandle, type MidiMonitorOptions, type NoteFieldHandle, type NoteFieldOptions } from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { parts } from "../generated/parts.ts";
import { inOctave, type MiddleC, nameOf, noteOf, NOTES, octaveOf, parseNote } from "../music.ts";
import { define, type NumberField, type ViewProps } from "../react/define.tsx";
import { PartsView } from "./field.tsx";
import { Logged, LogDrawing } from "./showing.tsx";

// --- NoteField ------------------------------------------------------------------------------------------------------------------------------

class NoteFieldModel extends Field<NoteFieldOptions> implements NoteFieldHandle {
  readonly what = "note";
  #note = 60;

  constructor(stage: StageCore, options: Complete<NoteFieldOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#note = this.#read(String(options.value ?? "")) ?? this.#note;
    this.begins(options.value);
  }
  #read(text: string): number | null {
    return parseNote(text, this.options.middleC);
  }
  protected override beginAgain(): void {
    this.#note = 60;
  }
  lowest(): number {
    return clamp(0, Math.round(this.options.min), NOTES - 1);
  }
  highest(): number {
    return clamp(this.lowest(), Math.round(this.options.max), NOTES - 1);
  }
  #octave(note = this.#note): number {
    return octaveOf(note, this.options.middleC);
  }
  override parts(): number {
    return 2;
  }
  override suffixes(): readonly string[] {
    return ["-pitch", "-octave"];
  }
  override pieces(): Piece[] {
    if (!this.hasValue()) {
      return [
        { text: "-", first: 0, count: 1, digits: 2 },
        { text: "-", first: 1, count: 1, digits: 1 },
      ];
    }
    return [
      { text: pitchWord(this.onStage, this.#note, this.options.flats), first: 0, count: 1, digits: 2 },
      { text: String(this.#octave()), first: 1, count: 1, digits: 1 },
    ];
  }
  override partName(part: number): string {
    return this.partIn(parts.note_field[0].words, part);
  }
  override keysFor(): "text" {
    return "text";
  }
  /** Both go through what they can be with the other one as it is. */
  #like(part: number): number[] {
    const same = (note: number) => (part === 0 ? Math.floor(note / 12) === Math.floor(this.#note / 12) : inOctave(note) === inOctave(this.#note));
    return Array.from({ length: this.highest() - this.lowest() + 1 }, (_, i) => this.lowest() + i).filter(same);
  }
  override numberOf(part: number): PartNumber {
    const is = (note: number) => (part === 0 ? inOctave(note) : this.#octave(note));
    const all = [...this.#like(part), this.#note].map(is);
    return {
      value: is(this.#note),
      min: Math.min(...all),
      max: Math.max(...all),
      suffix: part === 0 ? "-pitch" : "-octave",
      ...(part === 0 ? { says: pitchWord(this.onStage, this.#note, this.options.flats) } : {}),
    };
  }
  override hasNote(): boolean {
    return true;
  }
  override note(): string {
    return this.hasValue() ? this.onStage.word("note_number", { n: this.#note }) : "";
  }
  value(): number | "" | null {
    return !this.known() ? null : this.isEmpty() ? "" : this.#note;
  }
  protected override inIt(): string {
    return String(this.value());
  }
  text(): string {
    return nameOf(this.#note, this.options.middleC, this.options.flats);
  }
  override said(): string {
    return this.hasValue() ? this.text() : "";
  }
  #whyNot(note: number): Reason | null {
    return this.because(note < this.lowest() ? "too_low" : note > this.highest() ? "too_high" : null);
  }
  protected override problem(): Reason | null {
    return this.#whyNot(this.#note);
  }
  protected override problemOf(text: string): Reason | null {
    const note = this.#read(text);
    return note === null ? this.because("not_a_note") : this.#whyNot(note);
  }
  #set(note: number): boolean {
    const differs = note !== this.#note;
    this.#note = note;
    return this.nowHas(differs);
  }
  /** Also if it won't do. What is no note at all leaves what it had. */
  protected override hold(text: string): void {
    const note = this.#read(text);
    if (note !== null) {
      this.#set(note);
    }
  }
  setValue(note: number | "" | null): boolean {
    return this.setNumber(note);
  }
  protected override ends(): boolean {
    return true;
  }
  protected override tellDone(): void {
    this.tellFirst(this.options.onDone, this.value() ?? "");
  }
  protected override tellIt(): void {
    this.tell(this.options.onChange, this.value() ?? "", this.isValid());
  }
  #put(note: number): void {
    if (this.#set(note)) {
      this.tellIt();
    }
  }
  protected override change(part: number, steps: number): void {
    const all = this.#like(part);
    // The app holds one that is far from all of these
    this.#put(all.length ? (all[all.includes(this.#note) ? turnedBy(all.indexOf(this.#note), steps, all.length) : 0] ?? this.#note) : clamp(this.lowest(), this.#note, this.highest()));
  }
  /** A letter, and then a sharp or a flat, or a digit, which is for the octave. */
  protected override enter(part: number, run: string): Typed {
    const { middleC } = this.options;
    if (part === 0) {
      const pitch = /[\d-]/.test(run) ? null : parseNote(`${run}4`, "c4");
      const to = pitch === null ? -1 : noteOf(inOctave(pitch), this.#octave(), middleC);
      if (to < 0 || to >= NOTES) {
        return "refused";
      }
      this.#put(to);
      return run.length > 1 ? "full" : "more";
    }
    if (run === "-") {
      return "more";
    }
    const to = parseNote(`C${run}`, middleC);
    if (to === null || to + inOctave(this.#note) >= NOTES) {
      return "refused";
    }
    this.#put(to + inOctave(this.#note));
    return "full";
  }
  protected override goesTo(letter: string, part: number): number {
    return letter === " " && part === 0 ? 1 : -1;
  }
  protected override empty(part: number): void {
    const { middleC } = this.options;
    this.#put(clamp(0, noteOf(part ? inOctave(this.#note) : 0, part ? 0 : this.#octave(), middleC), NOTES - 1));
  }
}
const NoteFieldView = ({ model }: ViewProps<NoteFieldModel>): ReactNode => <PartsView model={model} />;
export const NoteField = /* @__PURE__ */ define<NoteFieldOptions, NoteFieldHandle, NoteFieldModel>("note_field", NoteFieldModel, NoteFieldView, defaults.note_field, begins.note_field) as NumberField<NoteFieldOptions, NoteFieldHandle>;

// --- MidiMonitor ------------------------------------------------------------------------------------------------------------------------------

/** One message in words. Which controller is for what isn't said, as makers use them for other things, too. */
export function midiText(stage: StageCore, event: MidiEvent, middle: MiddleC): string {
  const { kind = "other", at = "", port = "" } = event;
  const [channel, number, value] = [event.channel, event.number, event.value].map((one) => (Number.isFinite(one) ? (one ?? 0) : 0)) as [number, number, number];
  const isNote = kind === "note_on" || kind === "note_off" || kind === "poly_pressure";
  const says = kind === "sysex" ? stage.word("midi_sysex", { n: value }) : stage.word(`midi_${kind}`, { number: isNote ? noteText(stage, clamp(0, number, NOTES - 1), middle) : number, value });
  const all = stage.joined(says, channel > 0 ? stage.word("midi_channel", { channel }) : "", port);
  return at ? stage.word("name_and_value", { name: at, value: all }) : all;
}

class MidiMonitorModel extends Logged<MidiMonitorOptions> implements MidiMonitorHandle {
  protected override linesOf({ events, middleC }: Complete<MidiMonitorOptions>): readonly string[] {
    return events.map((one) => midiText(this.onStage, one, middleC));
  }
  add(event: MidiEvent): void {
    this.append(midiText(this.onStage, event, this.options.middleC));
  }
}
const MidiMonitorView = ({ model }: ViewProps<MidiMonitorModel>): ReactNode => <LogDrawing model={model} />;
export const MidiMonitor = /* @__PURE__ */ define<MidiMonitorOptions, MidiMonitorHandle, MidiMonitorModel>("midi_monitor", MidiMonitorModel, MidiMonitorView, defaults.midi_monitor);
