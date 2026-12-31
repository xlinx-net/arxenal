// An editor for notes over time. What a hand does until it lets go is one edit, to however many notes, and the app hears of it by their ids: what was before, and what
// is now. Others name the notes that they mean. All that are named are changed, or none.
import type { MouseEvent, ReactNode } from "react";
import { mix, readable } from "../core/cells.ts";
import { Control, idOr, type Said, same, type Touch } from "../core/control.ts";
import { isElement } from "../core/dom.ts";
import { hasNote, noteText } from "../core/notes.ts";
import { Way } from "../core/ranges.ts";
import { type Affordance, type Operation, type Result } from "../core/semantics.ts";
import { askedOf, movedTo, saysOfWay } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText, rounded, within } from "../core/text.ts";
import type { CommonProps, Complete, IconName } from "../core/types.ts";
import { type PianoRollHandle, type PianoRollOptions, type RollNote } from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { inOctave, isBlack, NOTES, parseNote } from "../music.ts";
import { stepped } from "../units.ts";
import { Changed, define, pressProps, rootProps, type ViewProps } from "../react/define.tsx";
import { useGround, useUnits } from "../react/ground.ts";
import { Icon } from "../react/Icon.tsx";
import { NativeRange, useDrag, vars } from "../react/parts.tsx";

type Note = Required<RollNote>;
/** What a press goes through: where it is, how high, how long, and with a lane for that how hard. */
const parts = [
  { ending: "-at", word: "part_at" },
  { ending: "-pitch", word: "part_pitch" },
  { ending: "-length", word: "part_length" },
  { ending: "-velocity", word: "part_velocity" },
] as const;
const [AT, PITCH, LENGTH, VELOCITY] = [0, 1, 2, 3] as const;
/** The places after the one that adds a note, with `tools`. */
const tools = ["-several", "-split-selected", "-remove-selected", "-closer", "-closer-notes"] as const;
const [SEVERAL, SPLIT, REMOVE, CLOSER, CLOSER_NOTES] = [0, 1, 2, 3, 4] as const;
const toolWords = ["roll_several", "part_split", "part_remove", "part_zoom", "part_zoom_notes"] as const;
/** How many times closer it can be than all of it, and how many steps of a dial go there. */
const closer = /* @__PURE__ */ new Way({ min: 1, max: 16, step: 0.1, scale: "log", steps: 8 });

/** By how much several notes are moved together. `start`: only their beginnings. */
interface Shift {
  at?: number;
  note?: number;
  length?: number;
  velocity?: number;
  start?: number;
}
/** What a finger has: a note, one of its ends, how hard it is, what shows, or what it goes around. */
interface Grip {
  kind: "body" | "start" | "end" | "velocity" | "view" | "around";
  id: string;
  /** All notes, and what showed, as they were when it came down. */
  notes: readonly Note[];
  view: number;
  low: number;
}
/** On the plot, in shares of it. */
export interface RollBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

const inOrder = (notes: readonly Note[]) => notes.toSorted((a, b) => a.at - b.at || a.note - b.note);
/** Whether both have the same notes, in whatever order. */
const alike = (a: readonly Note[], b: readonly Note[]) => {
  const all = new Map(b.map((one) => [one.id, one]));
  return a.length === b.length && a.every((one) => same(one, all.get(one.id)));
};
const exact = (value: number) => Math.round(value * 1e6) / 1e6; // 0.1 and 0.2 are 0.3
const numberIn = (text: string | undefined): number => (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(text ?? "") ? Number(text) : Number.NaN);
const pieces = (text: string, between: string) => text.split(between).filter(Boolean);

export class PianoRollModel extends Control<PianoRollOptions> implements PianoRollHandle {
  #notes: Note[] = [];
  /** How many got a number of ours until now, and the names of those that the app says without one, in their order. */
  #named = 0;
  #nameless: string[] = [];
  #part = 0;
  /** A press selects a note or leaves it. */
  #several = false;
  /** What was before the edit that a hand is in the middle of. */
  #before: readonly Note[] | null = null;
  #grip: Grip | null = null;
  /** The finger that went up last had gone elsewhere, so the click after it is no tap, also if nobody took the drag. */
  #wentAway = false;
  /** Where a finger goes around notes, in pixels of the page. */
  #around: { x: number; y: number; toX: number; toY: number } | null = null;

  constructor(stage: StageCore, options: Complete<PianoRollOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#notes = this.#from(this.#called(options.notes));
    this.#fitView();
    this.options.selected = this.#there(options.selected);
  }
  /** Those that the app says without an id have the one that they got the first time, as it says them anew each time it draws. */
  #called(given: readonly RollNote[]): RollNote[] {
    const taken = new Set([...given.map((one) => one.id), ...this.#notes.map((one) => one.id)]);
    const said = new Set<string>();
    let at = 0;
    return given.map((one) => {
      if (one.id && !said.has(one.id)) {
        said.add(one.id); // The second of one name has none, or it would be another one with each drawing
        return one;
      }
      while (this.#nameless[at] === undefined) {
        const id = `note-${++this.#named}`;
        if (!taken.has(id)) {
          this.#nameless.push(id);
        }
      }
      return { ...one, id: this.#nameless[at++] };
    });
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "roll");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override isGroup(): boolean {
    return true;
  }
  override suffixes(): readonly string[] {
    return ["-add", "-remove", ...(this.options.tools ? ["-split", "-change", "-zoom", "-zoom-notes"] : this.#notes.flatMap(({ id }) => this.parts().map(({ ending }) => `-${id}${ending}`)))];
  }
  /** What there is of each note to change. */
  parts(): readonly (typeof parts)[number][] {
    return this.options.velocities ? parts : parts.slice(0, VELOCITY);
  }
  from(): number {
    return clamp(0, Math.trunc(this.options.from), NOTES - 1);
  }
  to(): number {
    return clamp(this.from(), Math.trunc(this.options.to), NOTES - 1);
  }
  snap(): number {
    return this.options.snap > 0 ? this.options.snap : 0.25;
  }
  length(): number {
    return Math.max(this.snap(), this.options.length);
  }
  /** How short one of that length may be. */
  #least(length: number): number {
    return length > 0 ? Math.min(length, this.snap()) : this.snap();
  }
  fit(one: Note, mayBeNothing: boolean): Note {
    // The grid says how far a hand goes, and not what a note is: one that is shorter stays so
    const least = this.#least(one.length);
    // One that a hand has shortened to nothing stays where it was, as it may get longer again
    const at = clamp(0, Number.isFinite(one.at) ? one.at : 0, this.length() - (mayBeNothing && one.length <= 0 ? 0 : least));
    return {
      ...one,
      note: within(this.from(), Math.round(one.note), this.to(), clamp(this.from(), 60, this.to())),
      at,
      length: clamp(mayBeNothing ? 0 : least, Number.isFinite(one.length) ? one.length : least, this.length() - at),
      velocity: within(1, Math.round(one.velocity), 127, 100),
    };
  }
  /** From the first on, and from the lowest where several begin together. Each has an id, and no two the same. */
  #from(given: readonly RollNote[]): Note[] {
    const taken = new Set(given.map((one) => one.id).filter(Boolean));
    const seen = new Set<string>();
    const all = given.map((one): Note => {
      let { id = "" } = one;
      if (!id || seen.has(id)) {
        do {
          id = `note-${++this.#named}`;
        } while (taken.has(id));
      }
      seen.add(id);
      return this.fit({ id, note: one.note ?? 60, at: one.at ?? 0, length: one.length ?? 1, velocity: one.velocity ?? 100 }, false);
    });
    return inOrder(all);
  }
  count(): number {
    return this.#notes.length;
  }
  note(index: number): Note | undefined {
    return this.#notes[index];
  }
  #find(id: string): number {
    return this.#notes.findIndex((one) => one.id === id);
  }
  #hasAll(ids: readonly string[]): boolean {
    return ids.length > 0 && ids.every((id) => this.#find(id) >= 0);
  }
  /** What there is for the app. One that is shortened to nothing is there only for the hand that holds it. */
  notes(): Note[] {
    return inOrder(this.#notes.filter((one) => one.length > 0)).map((one) => ({ ...one }));
  }
  #put(next: Note[]): void {
    this.rearranged(() => {
      this.#notes = next;
    });
    this.options.selected = this.#there(this.options.selected);
    this.changed();
  }
  /** An app that says again what it was told says nothing new. If it says something else, that isn't the person's doing: what they do from here on is. */
  setNotes(notes: RollNote[]): void {
    if (this.waitsFor("", () => this.setNotes(notes))) {
      return; // The notes are one thing, and a finger is changing them
    }
    const next = this.#from(this.#called(notes));
    if (!alike(next, this.notes())) {
      if (this.#before) {
        this.#before = next;
      }
    } else if (same(next, this.#notes) || this.#before) {
      return; // Also what is shortened to nothing stays until it is let go of, and all of it in the order that it has in the hand
    }
    const kept = this.#before ? this.#notes.filter((one) => one.length <= 0 && !next.some((other) => other.id === one.id)) : [];
    this.#put([...next, ...kept]);
  }
  protected override takes(key: keyof PianoRollOptions, value: Complete<PianoRollOptions>[keyof PianoRollOptions]): boolean {
    if (key === "notes") {
      this.setNotes(value as RollNote[]);
      return true;
    }
    if (key === "selected") {
      this.select(value as string[]);
      return true;
    }
    return key === "zoom" || key === "view" || key === "zoomNotes" || key === "viewNotes"; // All of what shows at once, once its ends are known
  }
  protected override tookOver(next: Complete<PianoRollOptions>, said: Said): void {
    this.#sayView(Object.fromEntries((["zoom", "view", "zoomNotes", "viewNotes"] as const).filter((one) => said[one]).map((one) => [one, next[one]])));
    // Its length or its lowest note may be another one by now. Another snap changes no note that is there
    const inside = this.#notes.map((one) => {
      const long = Math.min(one.length, this.length());
      return { ...one, note: clamp(this.from(), one.note, this.to()), at: Math.min(one.at, this.length() - long), length: long };
    });
    if (!this.#before && !alike(inside, this.#notes)) {
      this.#put(inOrder(inside));
    }
  }
  protected override followed(_before: Complete<PianoRollOptions>, now: Complete<PianoRollOptions>, said: Said): void {
    if (said.selected) {
      this.select([...now.selected]); // Its notes may have come only now
    }
  }
  setPlayhead(at: number | null): void {
    this.options.playhead = at;
    this.notify();
  }
  setLoop(from: number | null, to: number | null): void {
    Object.assign(this.options, { loopFrom: from, loopTo: to });
    this.notify();
  }
  /** Notes that are there stay where they are. */
  setSnap(snap: number): void {
    if (snap > 0 && Number.isFinite(snap) && snap <= this.options.length) {
      this.options.snap = snap;
      this.changed();
    }
  }

  // --- Which are selected --------------------------------------------------------------------------------------------------------------------

  #there(ids: readonly string[]): string[] {
    return [...new Set(ids)].filter((id) => this.#find(id) >= 0);
  }
  selected(): string[] {
    return [...this.options.selected];
  }
  isSelected(id: string): boolean {
    return this.options.selected.includes(id);
  }
  isSeveral(): boolean {
    return this.#several;
  }
  select(ids: string[]): void {
    const there = this.#there(ids);
    if (!same(there, this.options.selected)) {
      this.options.selected = there;
      this.changed();
    }
  }
  /** As a person does. */
  #pick(ids: string[]): void {
    const before = this.options.selected;
    this.select(ids);
    if (!same(before, this.options.selected)) {
      this.tell(this.options.onSelect, this.selected());
    }
  }
  /** One that is selected takes the others along. */
  #with(id: string): string[] {
    return this.isSelected(id) ? this.selected() : [id];
  }

  // --- What is done to them --------------------------------------------------------------------------------------------------------------------

  #begin(): void {
    this.#before ??= this.#notes;
  }
  #end(): void {
    const before = this.#before;
    this.#before = null;
    if (!before) {
      return;
    }
    const now = new Map(this.#notes.map((one) => [one.id, one]));
    const were = new Set(before.map((one) => one.id));
    const other = before.filter((one) => !same(one, now.get(one.id)));
    const came = this.#notes.filter((one) => !were.has(one.id));
    if (other.length || came.length) {
      const copy = (one: Note) => ({ ...one });
      const after = [...other.flatMap((one) => now.get(one.id) ?? []), ...came];
      this.tell(this.options.onEdit, { ids: [...other, ...came].map((one) => one.id), before: other.map(copy), after: after.map(copy) });
    }
  }
  /** `done`: that was all of it. Then what the app makes of it is so before it hears of the edit. */
  #tell(done = false): void {
    this.outdated();
    if (done && this.options.onEdit) {
      this.tellFirst(this.options.onChange, this.notes());
    } else {
      this.tell(this.options.onChange, this.notes());
    }
  }
  #finish(): void {
    if (!this.held()) {
      this.#settle();
      this.#end();
    }
  }
  /** What is nothing by now is gone, and the others are in their order again. */
  #settle(): void {
    const next = this.#from(this.#notes.filter((one) => one.length > 0));
    if (!same(next, this.#notes)) {
      this.#put(next);
    }
  }
  override released(): void {
    this.#settle();
    this.#end();
  }
  /** Several keep their distances: they go as far as the first of them can. `from`: how they were. Whether that changed anything. */
  #shift(ids: readonly string[], from: readonly Note[], by: Shift, mayBeNothing = true): boolean {
    const were = new Map(from.map((one) => [one.id, one]));
    const all = ids.flatMap((id) => were.get(id) ?? []);
    const earliest = Math.min(this.length(), ...all.map((one) => one.at));
    const room = Math.min(this.length(), ...all.map((one) => this.length() - one.at - Math.min(one.length, this.length())));
    const at = clamp(-earliest, by.at ?? 0, Math.max(0, room));
    const start = Math.max(-earliest, by.start ?? 0);
    const [lowest, highest] = [Math.min(this.to(), ...all.map((one) => one.note)), Math.max(this.from(), ...all.map((one) => one.note))];
    const pitch = clamp(Math.min(0, this.from() - lowest), by.note ?? 0, Math.max(0, this.to() - highest));
    const next = this.#notes.map((now) => {
      const was = ids.includes(now.id) ? were.get(now.id) : undefined;
      if (!was) {
        return now;
      }
      const first = Math.min(start, was.length); // Its beginning goes no further than its end
      const to = { ...was, at: exact(was.at + at + first), length: exact(was.length - first + (by.length ?? 0)), note: was.note + pitch, velocity: was.velocity + (by.velocity ?? 0) };
      const fitted = this.fit(to.at === now.at && to.length > now.length ? this.#long(to, to.length) : to, mayBeNothing);
      return same(fitted, now) ? now : fitted;
    });
    if (next.every((one, i) => one === this.#notes[i])) {
      return false;
    }
    this.#notes = next;
    this.changed();
    return true;
  }
  #replace(index: number, wanted: Note, mayBeNothing: boolean): boolean {
    const next = this.fit(wanted, mayBeNothing);
    if (same(next, this.#notes[index])) {
      return false;
    }
    this.#notes = this.#notes.with(index, next);
    this.changed();
    return true;
  }
  /** After the last one, or after those that are selected, as high and as long as the last of them. */
  #next(): Note {
    const last = this.#notes.findLast((one) => this.isSelected(one.id)) ?? this.#notes.at(-1);
    if (!last) {
      return this.fit({ id: "", note: 60, at: 0, length: 1, velocity: 100 }, false);
    }
    const at = last.at + last.length;
    return this.fit({ ...last, id: "", at: at >= this.length() - this.snap() / 2 ? 0 : at }, false);
  }
  /** Gives the id of the new one. */
  #add(one: Note): string {
    const before = new Set(this.#notes.map(({ id }) => id));
    this.#put(this.#from([...this.#notes, { ...one, id: "" }]));
    return this.#notes.find(({ id }) => !before.has(id))?.id ?? "";
  }
  #hold(id: string): void {
    const at = this.#find(id);
    if (at >= 0 && this.takeDial(at, true)) {
      this.onStage.moveDom(this.stopElement(this.#find(id)));
    }
  }
  /** A person adds one, and holds it. What is done to it before it is let go of belongs to that. */
  addOne(one: Note): void {
    this.#begin();
    const id = this.#add(one);
    this.#several = false;
    this.#hold(id);
    this.#tell();
    this.#finish();
  }
  /** As a person does it. False, and nothing done, if one of them isn't there. */
  removeNotes(ids: string[]): boolean {
    if (!this.#hasAll(ids)) {
      return false;
    }
    this.#begin();
    this.#put(this.#notes.filter((one) => !ids.includes(one.id)));
    this.#tell(true);
    this.#finish();
    return true;
  }
  /** As a person does it. The first part stays what it was, and the second is a new one. What is too short stays whole. */
  split(ids: string[], at: number | null = null): boolean {
    if (!this.#hasAll(ids)) {
      return false;
    }
    const snap = this.snap();
    const cut = at !== null && Number.isFinite(at) ? at : null;
    const next: RollNote[] = [];
    const more: RollNote[] = [];
    for (const one of this.#notes) {
      const middle = rounded(one.at + one.length / 2, snap);
      const to = cut ?? (middle <= one.at ? middle + snap : middle);
      const [first, second] = [exact(to - one.at), exact(one.at + one.length - to)];
      if (!ids.includes(one.id) || first < snap * 0.999 || second < snap * 0.999) {
        next.push(one);
      } else {
        next.push({ ...one, length: first });
        more.push({ ...one, id: "", at: to, length: second });
      }
    }
    if (more.length) {
      this.#begin();
      this.#put(this.#from([...next, ...more]));
      this.#tell(true);
      this.#finish();
    }
    return true;
  }

  // --- What shows -------------------------------------------------------------------------------------------------------------------------------

  /** How long what shows is, in quarters, and how many notes high. */
  shown(): number {
    return this.length() / this.options.zoom;
  }
  rows(): number {
    const all = this.to() - this.from() + 1;
    return clamp(1, Math.round(all / this.options.zoomNotes), all);
  }
  low(): number {
    return this.options.viewNotes;
  }
  #fitView(): void {
    const { zoom, zoomNotes, view, viewNotes } = this.options;
    Object.assign(this.options, { zoom: within(1, zoom, closer.max, 1), zoomNotes: within(1, zoomNotes, closer.max, 1) });
    Object.assign(this.options, { view: within(0, view, this.length() - this.shown(), 0), viewNotes: clamp(this.from(), Math.trunc(viewNotes) || 0, this.to() - this.rows() + 1) });
  }
  #viewIs(): [number, number, number, number] {
    const { zoom, view, zoomNotes, viewNotes } = this.options;
    return [zoom, view, zoomNotes, viewNotes];
  }
  setView(zoom: number, view: number, zoomNotes: number, viewNotes: number): void {
    this.#sayView({ zoom, view, zoomNotes, viewNotes });
  }
  /** What the app says of what is seen. That is a part of its own: while a finger moves it this waits, and what the app says of the notes doesn't. */
  #sayView(said: Partial<Pick<Complete<PianoRollOptions>, "zoom" | "view" | "zoomNotes" | "viewNotes">>): void {
    const waits = Object.keys(said).length > 0 && this.waitsFor("view", () => this.#sayView(said));
    const { zoom, view, zoomNotes, viewNotes } = { ...this.options, ...(waits ? {} : said) };
    this.#lookAt(zoom, view, zoomNotes, viewNotes); // Also with nothing said, as its length may be another one
  }
  #lookAt(zoom: number, view: number, zoomNotes: number, viewNotes: number): void {
    const before = this.#viewIs();
    const { options } = this;
    Object.assign(options, { zoom: within(1, zoom, closer.max, options.zoom), view, zoomNotes: within(1, zoomNotes, closer.max, options.zoomNotes), viewNotes });
    this.#fitView();
    if (!same(before, this.#viewIs())) {
      this.changed();
    }
  }
  /** The same, and the app hears of it. */
  #go(zoom: number, view: number, zoomNotes: number, viewNotes: number): void {
    const before = this.#viewIs();
    this.#lookAt(zoom, view, zoomNotes, viewNotes);
    if (!same(before, this.#viewIs())) {
      this.outdated("view");
      this.tell(this.options.onView, ...this.#viewIs());
    }
  }
  /** The note that the dial is on is always in view. */
  #show(index: number): void {
    const one = this.#notes[index];
    if (!one) {
      return;
    }
    const [zoom, view, zoomNotes, low] = this.#viewIs();
    const shown = this.shown();
    const beside = one.at < view || one.at + Math.min(one.length, shown / 2) > view + shown;
    const to = beside ? Math.floor((one.at - shown / 8) / this.snap()) * this.snap() : view;
    this.#go(zoom, to, zoomNotes, one.note < low ? one.note : one.note >= low + this.rows() ? one.note - this.rows() + 1 : low);
  }
  /** What is in the middle stays there, or the note that was selected. */
  #comeCloser(notes: boolean, steps: number): void {
    const [zoom, view, zoomNotes, low] = this.#viewIs();
    const kept = this.#notes.find((one) => one.id === this.options.selected[0]);
    if (notes) {
      const to = closer.moved(zoomNotes, steps);
      const middle = kept?.note ?? low + Math.trunc(this.rows() / 2);
      this.#go(zoom, view, to, middle - Math.round((this.to() - this.from() + 1) / to / 2));
    } else {
      const to = closer.moved(zoom, steps);
      const middle = kept ? kept.at + kept.length / 2 : view + this.shown() / 2;
      this.#go(to, middle - this.length() / to / 2, zoomNotes, low);
    }
  }
  closerText(notes: boolean): string {
    return this.onStage.word("times", { n: closer.text(notes ? this.options.zoomNotes : this.options.zoom) });
  }

  // --- The dial ----------------------------------------------------------------------------------------------------------------------------

  /** Which of the tools a stop is, or -1. */
  toolAt(stop: number): number {
    return this.options.tools ? stop - this.#notes.length - 1 : -1;
  }
  override stops(): number {
    return this.#notes.length + 1 + (this.options.tools ? tools.length : 0);
  }
  override stopName(stop: number): string {
    return this.#notes[stop]?.id ?? (stop === this.#notes.length ? "-add" : (tools[this.toolAt(stop)] ?? ""));
  }
  override holds(): boolean {
    const stop = this.onStage.stopOf(this);
    return stop < 0 ? this.#notes.length > 0 && !this.#several : stop < this.#notes.length ? !this.#several : this.toolAt(stop) >= CLOSER;
  }
  override part(): number {
    return this.#part;
  }
  override setPart(part: number): void {
    if (part !== this.#part) {
      this.#part = part;
      this.notify();
    }
  }
  override taken(): void {
    const one = this.#notes[this.onStage.focusedStop()];
    if (one) {
      this.#begin();
      if (this.options.tools && !this.isSelected(one.id)) {
        this.#pick([one.id]);
      }
    }
  }
  override nextPart(): boolean {
    if (this.onStage.focusedStop() >= this.#notes.length) {
      return false;
    }
    this.#part++;
    return this.#part < this.parts().length;
  }
  override stopReached(stop: number): void {
    this.#show(stop);
  }
  override arrow(arrow: "left" | "right" | "up" | "down"): number {
    return (this.held() ? arrow === "right" || arrow === "up" : arrow === "right" || arrow === "down") ? 1 : -1;
  }
  override activate(stop: number): void {
    const one = this.#notes[stop];
    if (one) {
      const ids = this.selected();
      this.#pick(this.isSelected(one.id) ? ids.filter((id) => id !== one.id) : [...ids, one.id]);
      return;
    }
    if (stop === this.#notes.length) {
      this.addOne(this.#next());
      return;
    }
    const ids = this.selected();
    switch (this.toolAt(stop)) {
      case SEVERAL:
        this.#several = !this.#several;
        this.notify();
        break;
      case SPLIT: {
        const { playhead } = this.options;
        const plays = playhead !== null && this.#notes.some((other) => ids.includes(other.id) && playhead > other.at && playhead < other.at + other.length);
        this.split(ids, plays ? rounded(playhead, this.snap()) : null);
        break;
      }
      case REMOVE:
        this.removeNotes(ids);
        break;
      default:
    }
  }
  override turned(steps: number): void {
    const at = this.onStage.focusedStop();
    const tool = this.toolAt(at);
    if (tool >= CLOSER) {
      this.#comeCloser(tool === CLOSER_NOTES, steps);
      return;
    }
    const one = this.#notes[at];
    if (!one) {
      return;
    }
    const [snap, part] = [this.snap(), this.#part];
    const ids = this.#with(one.id);
    if (ids.length < 2) {
      if (this.#replace(at, this.#moved(one, part, steps), true)) {
        this.#tell();
        this.#show(this.#find(one.id));
      }
      return;
    }
    const by = part === AT ? { at: stepped(one.at, snap, steps) - one.at } : part === PITCH ? { note: steps } : part === LENGTH ? { length: stepped(one.length, snap, steps) - one.length } : { velocity: steps };
    if (this.#shift(ids, this.#notes, by)) {
      this.#tell();
    }
  }
  /** So long, as far as there is room: another length never moves where one begins, also where that is less than a step before the end. */
  #long(one: Note, length: number): Note {
    return { ...one, length: Math.min(length, exact(this.length() - one.at)) };
  }
  #moved(one: Note, part: number, steps: number): Note {
    switch (part) {
      case AT:
        return { ...one, at: stepped(one.at, this.snap(), steps) };
      case PITCH:
        return { ...one, note: one.note + steps };
      case LENGTH:
        return this.#long(one, stepped(one.length, this.snap(), steps));
      default:
        return { ...one, velocity: one.velocity + steps };
    }
  }

  // --- A finger ------------------------------------------------------------------------------------------------------------------------------

  #box(name: "plot" | "lane"): DOMRect | null {
    const box = this.element?.querySelector(`.arx-roll-${name}`)?.getBoundingClientRect();
    return box?.width && box.height ? box : null;
  }
  boxOf(one: Note): RollBox {
    const [rows, shown] = [this.rows(), this.shown()];
    return { left: (one.at - this.options.view) / shown, width: one.length / shown, top: (this.low() + rows - 1 - one.note) / rows, height: 1 / rows };
  }
  /** As much of it as shows, or null. */
  inView(box: RollBox): RollBox | null {
    const [left, top] = [Math.max(0, box.left), Math.max(0, box.top)];
    const [right, low] = [Math.min(1, box.left + box.width), Math.min(1, box.top + box.height)];
    return right < left || low <= top + 1e-9 || box.left >= 1 || (right === left && box.width > 0) ? null : { left, top, width: right - left, height: low - top };
  }
  /** The one that is there, before one that is near. The last one drawn is over the others. */
  #under(x: number, y: number): number {
    const plot = this.#box("plot");
    const more = this.onStage.px(6);
    const near = (one: Note, by: number) => {
      const box = plot && this.inView(this.boxOf(one));
      if (!box) {
        return false;
      }
      const [left, top] = [plot.left + box.left * plot.width, plot.top + box.top * plot.height];
      return x >= left - by && x <= left + box.width * plot.width + by && y >= top - by && y <= top + box.height * plot.height + by;
    };
    const there = this.#notes.findLastIndex((one) => near(one, 0));
    return there >= 0 ? there : this.#notes.findLastIndex((one) => near(one, more));
  }
  /** What a finger goes around, in shares of the plot. */
  around(): RollBox | null {
    const [plot, around] = [this.#box("plot"), this.#around];
    if (!plot || !around) {
      return null;
    }
    const [left, right] = [Math.min(around.x, around.toX), Math.max(around.x, around.toX)];
    const [top, low] = [Math.min(around.y, around.toY), Math.max(around.y, around.toY)];
    return { left: (left - plot.left) / plot.width, top: (top - plot.top) / plot.height, width: (right - left) / plot.width, height: (low - top) / plot.height };
  }
  #gripAt(x: number, y: number): Grip | null {
    const [plot, lane] = [this.#box("plot"), this.#box("lane")];
    const grip = (kind: Grip["kind"], id = ""): Grip => ({ kind, id, notes: this.#notes, view: this.options.view, low: this.low() });
    const isIn = (box: DOMRect) => x >= box.left && x < box.right && y >= box.top && y < box.bottom;
    if (!plot) {
      return null;
    }
    if (lane && isIn(lane)) {
      // The bar that is nearest, and of those the one that is selected
      const far = (one: Note) => Math.abs(lane.left + this.boxOf(one).left * lane.width - x) * 2 + (this.isSelected(one.id) ? 0 : 1);
      const [best] = this.#notes.toSorted((a, b) => far(a) - far(b));
      return best && far(best) <= 2 * Math.max(4, this.onStage.px(24)) + 1 ? grip("velocity", best.id) : null;
    }
    const one = this.#notes[this.#under(x, y)];
    if (one) {
      const box = this.boxOf(one);
      const [left, wide] = [plot.left + box.left * plot.width, box.width * plot.width];
      const end = Math.min(this.onStage.px(12), wide / 3);
      return grip(x >= left + wide - end ? "end" : x < left + end ? "start" : "body", one.id);
    }
    return this.options.tools && isIn(plot) ? grip(this.#several ? "around" : "view") : null;
  }
  override touch(touch: Touch): boolean {
    if (touch.phase === "down") {
      this.#grip = this.#gripAt(touch.x, touch.y);
      return false;
    }
    const grip = this.#grip;
    if (touch.phase !== "drag") {
      this.#wentAway = Math.max(Math.abs(touch.dx), Math.abs(touch.dy)) > 6;
      this.#grip = null;
      if (grip?.kind === "around") {
        this.#pickAround(touch.phase === "up");
      } else if (grip && grip.kind !== "view" && touch.phase === "up" && this.held()) {
        this.onStage.letGo();
      }
      return false;
    }
    const plot = this.#box("plot");
    if (!grip || !plot) {
      return false;
    }
    if (grip.kind === "around") {
      this.#around = { x: touch.x - touch.dx, y: touch.y - touch.dy, toX: clamp(plot.left, touch.x, plot.right), toY: clamp(plot.top, touch.y, plot.bottom) };
      this.notify();
      return true;
    }
    if (grip.kind === "view") {
      const { zoom, zoomNotes } = this.options;
      if (zoom <= 1 && zoomNotes <= 1) {
        return false; // All of it shows: this is for the page
      }
      this.fingerHas("view");
      this.#go(zoom, grip.view - (touch.dx / plot.width) * this.shown(), zoomNotes, grip.low + Math.round((touch.dy * this.rows()) / plot.height));
      return true;
    }
    return this.#dragNote(touch, grip, plot);
  }
  #dragNote(touch: Touch, grip: Grip, plot: DOMRect): boolean {
    const was = grip.notes.find((one) => one.id === grip.id);
    if (!was || this.#find(grip.id) < 0) {
      return false;
    }
    this.#several = false; // Whoever drags one of them wants to move them
    if (!this.held() || this.onStage.focusedStop() !== this.#find(grip.id)) {
      this.#hold(grip.id); // What was let go of for that may have changed their order, or taken this one away
      if (!this.held() || this.stopName(this.onStage.focusedStop()) !== grip.id) {
        this.#grip = this.#find(grip.id) < 0 ? null : grip;
        return true;
      }
      this.setPart(grip.kind === "body" ? AT : grip.kind === "velocity" ? VELOCITY : LENGTH);
    }
    this.fingerHas();
    const by = rounded((touch.dx / plot.width) * this.shown(), this.snap());
    const lane = this.#box("lane");
    const ids = this.#with(grip.id);
    let other: boolean;
    if (grip.kind === "body") {
      const down = Math.round((touch.dy * this.rows()) / plot.height);
      const to = { ...was, at: was.at + by, note: was.note - down };
      other = ids.length < 2 ? this.#replace(this.#find(grip.id), to, true) : this.#shift(ids, grip.notes, { at: by, note: -down });
    } else if (grip.kind === "velocity") {
      const hard = lane ? Math.round(clamp(1, ((lane.bottom - touch.y) / lane.height) * 127, 127)) : was.velocity;
      other = this.#shift(ids, grip.notes, { velocity: hard - was.velocity });
    } else {
      other = this.#shift(ids, grip.notes, grip.kind === "start" ? { start: by } : { length: by });
    }
    if (other) {
      this.#tell();
    }
    return true;
  }
  #pickAround(meant: boolean): void {
    const around = this.around();
    this.#around = null;
    this.notify();
    if (around && meant) {
      const touches = (box: RollBox | null) => box !== null && box.left < around.left + around.width && box.left + box.width > around.left && box.top < around.top + around.height && box.top + box.height > around.top;
      this.#pick([...this.selected(), ...this.#notes.filter((one) => touches(this.inView(this.boxOf(one)))).map((one) => one.id)]);
    }
  }
  /** What a finger does ends without having been meant. What it did to notes until then stays, as the dial still holds them. */
  override interrupted(): void {
    this.#grip = null;
    if (this.#around) {
      this.#around = null;
      this.notify();
    }
  }
  /** What a screen reader sets it to. */
  setPartOf(id: string, part: number, value: number): void {
    const index = this.#find(id);
    const one = this.#notes[index];
    if (one) {
      this.#set(index, one, part, { op: "set", value });
    }
  }
  /** A finger that comes down takes the page's focus from a button here, and goes on. */
  override keysLeft(): void {}
  /** On a note, by its place, or by its id for who has only a click. */
  #pressed(index: number): void {
    const id = this.#notes[index]?.id ?? "";
    if (this.#several) {
      if (this.takeDial(index)) {
        this.activate(index);
      }
      return;
    }
    if (this.options.tools && this.isSelected(id) && this.options.selected.length > 1) {
      this.#pick([id]); // Only this one from now on
    }
    this.#hold(id);
  }
  pressedAt(event: MouseEvent): void {
    const wentAway = this.#wentAway && event.detail !== 0;
    this.#wentAway = false;
    if (wentAway) {
      return;
    }
    const plot = this.#box("plot");
    const own = event.detail === 0 && isElement(event.target) ? event.target.closest<HTMLElement>("[data-arx-note]") : null;
    const on = own ? this.#find(own.dataset.arxNote ?? "") : this.#under(event.clientX, event.clientY);
    if (on >= 0) {
      this.#pressed(on);
    } else if (plot && event.clientX >= plot.left && event.clientX < plot.right && event.clientY >= plot.top && event.clientY < plot.bottom) {
      if (this.#several) {
        this.#pick([]);
        return;
      }
      if (this.held()) {
        this.onStage.letGo(); // What was held before is done
        if (!this.usable()) {
          return;
        }
      }
      const at = Math.floor((this.options.view + ((event.clientX - plot.left) / plot.width) * this.shown()) / this.snap() + 0.001) * this.snap();
      const note = this.low() + this.rows() - 1 - Math.floor(((event.clientY - plot.top) * this.rows()) / plot.height);
      this.addOne({ ...this.#next(), at, note });
    } else {
      this.onStage.tappedBeside();
    }
  }
  /** A tap on one of the tools. Those that hold go one step, down on their left half and up on the other. */
  toolPressed(tool: number, up: boolean): void {
    const stop = this.#notes.length + 1 + tool;
    if (tool < CLOSER) {
      this.tapped(stop);
    } else if (this.takeDial(stop, true)) {
      this.turned(up ? 1 : -1);
    }
  }

  // --- For others --------------------------------------------------------------------------------------------------------------------------------

  noteWords(one: Note): string {
    const { middleC, flats } = this.options;
    return this.onStage.word("roll_note", { note: noteText(this.onStage, one.note, middleC, flats), at: numberText(one.at + 1, this.snap()), length: numberText(one.length, this.snap()) });
  }
  named(): string {
    return this.label() || this.onStage.word("roll");
  }
  partOfIt(word: "part_add" | "part_remove" | "part_split" | "part_change" | "part_zoom" | "part_zoom_notes"): string {
    return this.onStage.word("label_and_part", { label: this.named(), part: this.onStage.word(word) });
  }
  partName(one: Note, part: number): string {
    const { onStage: stage } = this;
    const label = stage.word("label_and_part", { label: this.named(), part: this.noteWords(one) });
    return stage.word("label_and_part", { label, part: stage.word(parts[part]?.word ?? "part_at") });
  }
  rangeOf(one: Note, part: number): { value: number; min: number; max: number; step: number; says: string } {
    const snap = this.snap();
    const { middleC, flats } = this.options;
    switch (part) {
      case AT:
        return { value: one.at, min: 0, max: this.length() - this.#least(one.length), step: snap, says: "" };
      case PITCH:
        return { value: one.note, min: this.from(), max: this.to(), step: 1, says: noteText(this.onStage, one.note, middleC, flats) };
      case LENGTH:
        return { value: one.length, min: Math.min(one.length, snap), max: this.length() - one.at, step: snap, says: "" };
      default:
        return { value: one.velocity, min: 1, max: 127, step: 1, says: "" };
    }
  }
  #on(): number {
    const stop = this.onStage.stopOf(this);
    return stop < this.#notes.length ? stop : -1;
  }
  override describe(): Affordance[] {
    const id = this.id();
    const items = this.#notes.map((one) => ({ id: one.id, label: this.noteWords(one), chosen: this.isSelected(one.id) }));
    // With tools an action takes a text of several ids, and the list is there anyway
    const action = (ending: string, word: Parameters<typeof this.partOfIt>[0], ofNotes: boolean) =>
      this.quiet(this.action({ id: id + ending, label: this.partOfIt(word), ...(ofNotes ? { enabled: this.enabled() && items.length > 0, ...(this.options.tools ? {} : { chooseFrom: id }) } : {}) }));
    const zoom = (ending: string, word: Parameters<typeof this.partOfIt>[0], value: number) =>
      this.quiet(this.range(value, closer.min, closer.max, closer.step, { id: id + ending, label: this.partOfIt(word), ...saysOfWay(closer, value), default: 1, defaultAt: 0, passing: true }));
    return [
      this.list({ items, itemsStart: 0, total: items.length, focused: this.#on() }, { label: this.named() }),
      ...(this.options.tools ? [] : this.#notes).flatMap((one) =>
        this.parts().map(({ ending }, part) => {
          const { value, min, max, step, says } = this.rangeOf(one, part);
          return this.quiet(this.range(value, min, max, step, { id: `${id}-${one.id}${ending}`, label: this.partName(one, part), ...(says ? { says } : {}) }));
        }),
      ),
      action("-add", "part_add", false),
      action("-remove", "part_remove", true),
      ...(this.options.tools
        ? [action("-split", "part_split", true), action("-change", "part_change", true), zoom("-zoom", "part_zoom", this.options.zoom), zoom("-zoom-notes", "part_zoom_notes", this.options.zoomNotes)]
        : []),
    ];
  }
  /** "C#3 1.5 0.5 90": the note, the beat that it begins at, from 1, how many it lasts, and with a lane or tools how hard it is. */
  #parse(text: string): Note | null {
    const next = this.#next();
    const { velocities, tools: withTools, middleC } = this.options;
    const [name = "", at, length = String(next.length), velocity = String(next.velocity), ...more] = text.split(" ");
    const note = parseNote(name, middleC);
    const [beat, beats, hard] = [at, length, velocity].map(numberIn) as [number, number, number];
    const most = velocities || withTools ? 4 : 3;
    const fine = note !== null && more.length === 0 && text.split(" ").length <= most && note >= this.from() && note <= this.to() && beat >= 1 && beat < this.length() + 1 && beats > 0 && hard >= 1 && hard <= 127;
    return fine ? { ...next, note, at: beat - 1, length: beats, velocity: Math.round(hard) } : null;
  }
  /**
   * "note-1 note-4: at +0.5, note -2, length 1, velocity 90". With a sign it is so much more or less, and without one it is that. Where one begins and how high it is can
   * be said that way for one note only: several would be on top of each other.
   */
  #change(how: string): Result {
    const colon = how.indexOf(":");
    const ids = pieces(how.slice(0, Math.max(0, colon)), " ");
    if (!ids.length) {
      return "bad_arguments";
    }
    if (!this.#hasAll(ids)) {
      return "unknown_option";
    }
    const first = this.#notes[this.#find(ids[0] ?? "")] as Note;
    const by: Shift = {};
    const is: Partial<Note> = {};
    const said = pieces(how.slice(colon + 1), ",").map((part) => pieces(part, " "));
    for (const [what, text = "", ...more] of said) {
      const signed = /^[+-]/.test(text);
      const value = numberIn(text);
      const pitch = signed ? null : parseNote(text, this.options.middleC);
      const known = what === "note" && !signed ? pitch !== null : Number.isFinite(value);
      if (more.length || !known || (!signed && ids.length > 1 && (what === "at" || what === "note"))) {
        return "bad_arguments";
      }
      const whole = Number.isInteger(value) && Math.abs(value) <= 127;
      if (what === "at" && (signed || (value >= 1 && value < this.length() + 1))) {
        by.at = signed ? value : value - 1 - first.at; // Beats count from 1, as in what is added
      } else if (what === "note" && (signed ? whole : pitch !== null && pitch >= this.from() && pitch <= this.to())) {
        by.note = signed ? value : (pitch ?? first.note) - first.note;
      } else if (what === "length" && (signed || value > 0)) {
        signed ? (by.length = value) : (is.length = value);
      } else if (what === "velocity" && whole && (signed || value >= 1)) {
        signed ? (by.velocity = value) : (is.velocity = value);
      } else {
        return "bad_arguments";
      }
    }
    if (!said.length) {
      return "bad_arguments";
    }
    this.#begin();
    const from = this.#notes.map((one) => (ids.includes(one.id) ? { ...one, ...is } : one));
    if (this.#shift(ids, from, by, false)) {
      this.#tell(true); // It never takes one away
    }
    this.#finish();
    return "done";
  }
  override perform(which: string, operation: Operation): Result {
    const ending = which.slice(this.id().length);
    const { tools: withTools } = this.options;
    if (ending === "") {
      return this.#choose(operation);
    }
    if (withTools && (ending === "-zoom" || ending === "-zoom-notes")) {
      return this.#zoomTo(ending === "-zoom-notes", operation);
    }
    if (ending === "-add" || ending === "-remove" || (withTools && (ending === "-split" || ending === "-change"))) {
      return operation.op === "invoke" ? this.#invoke(ending, operation.option ?? "") : "unsupported";
    }
    for (const [index, one] of this.#notes.entries()) {
      const part = this.parts().findIndex((other) => ending === `-${one.id}${other.ending}`);
      if (part >= 0 && !withTools) {
        return this.#set(index, one, part, operation);
      }
    }
    return "unknown";
  }
  #invoke(ending: string, option: string): Result {
    if (ending === "-add") {
      const one = option ? this.#parse(option) : this.#next();
      if (!one) {
        return "bad_arguments";
      }
      this.#begin();
      this.#add(one);
      this.#tell(true);
      this.#finish();
      return "done";
    }
    if (ending === "-change") {
      return this.#change(option);
    }
    let ids = this.options.tools ? pieces(option, " ") : [option].filter(Boolean);
    if (ending === "-remove") {
      return !ids.length ? "bad_arguments" : this.removeNotes(ids) ? "done" : "unknown_option";
    }
    let at: number | null = null;
    if (ids.length > 2 && ids.at(-2) === "at") {
      const beat = numberIn(ids.at(-1));
      if (!(beat >= 1)) {
        return "bad_arguments";
      }
      at = beat - 1;
      ids = ids.slice(0, -2);
    }
    if (!ids.length) {
      return "bad_arguments";
    }
    let there = false;
    const told = this.hasTold(() => {
      there = this.split(ids, at);
    });
    return !there ? "unknown_option" : told ? "done" : "no_effect";
  }
  #zoomTo(notes: boolean, operation: Operation): Result {
    const [zoom, view, zoomNotes, low] = this.#viewIs();
    const now = notes ? zoomNotes : zoom;
    let to: number | null;
    if (operation.op === "nudge") {
      to = closer.moved(now, operation.delta);
      if (to === now) {
        return "no_effect";
      }
    } else if (operation.op === "set") {
      to = askedOf(operation, closer);
    } else {
      return "unsupported";
    }
    if (to === null) {
      return "bad_arguments";
    }
    this.#go(notes ? zoom : to, view, notes ? to : zoomNotes, low);
    return "done";
  }
  #choose(operation: Operation): Result {
    const now = this.#on();
    if (operation.op === "select") {
      if (!this.#notes.length) {
        return "no_effect";
      }
      const to = operation.option === undefined ? now : this.#find(operation.option);
      return to < 0 ? "unknown_option" : this.lead(to);
    }
    if (operation.op !== "move" && operation.op !== "focus") {
      return "unsupported";
    }
    const to = movedTo(operation, now, this.#notes.length);
    return typeof to !== "number" ? to : operation.op === "move" && to === now ? "no_effect" : this.lead(to);
  }
  #set(index: number, one: Note, part: number, operation: Operation): Result {
    if (operation.op !== "set" && operation.op !== "nudge") {
      return "unsupported";
    }
    if (operation.op === "set" && (operation.option || operation.at !== undefined || typeof operation.value !== "number")) {
      return "bad_arguments";
    }
    const step = part === AT || part === LENGTH ? this.snap() : 1;
    const value = operation.op === "set" ? rounded(operation.value as number, step) : 0;
    const next = operation.op === "nudge" ? this.#moved(one, part, operation.delta) : part === LENGTH ? this.#long(one, value) : { ...one, ...(part === AT ? { at: value } : part === PITCH ? { note: value } : { velocity: value }) };
    this.#begin();
    const other = this.#replace(index, next, false);
    if (other) {
      this.#tell(true);
    }
    this.#finish();
    return other || operation.op === "set" ? "done" : "no_effect";
  }
  reads(): string {
    const { onStage: stage } = this;
    const all = this.#notes.map((one) => stage.joined(this.noteWords(one), this.isSelected(one.id) ? stage.word("roll_selected") : ""));
    return stage.word("label_and_value", { label: this.named(), value: stage.sentences(...all) || stage.word("no_points") });
  }
  aside(): string {
    const { onStage: stage } = this;
    const { middleC, flats, selected, tools } = this.options;
    const one = this.#notes[this.focusedStop()];
    if (!one) {
      // A picture alone doesn't say what a button does, and on a tiny screen less than elsewhere
      const tool = tools ? toolWords[this.focusedStop() - this.count() - 1] : undefined;
      return selected.length > 1 ? stage.word("roll_n_selected", { n: selected.length }) : tool ? stage.word(tool) : "";
    }
    if (one.length <= 0) {
      return stage.word("remove");
    }
    if (!this.held() || this.#part === PITCH) {
      return noteText(stage, one.note, middleC, flats);
    }
    return this.#part === VELOCITY
      ? stage.word("roll_velocity", { n: one.velocity })
      : stage.word(this.#part === AT ? "roll_at" : "roll_length", { n: numberText(this.#part === AT ? one.at + 1 : one.length, this.snap()) });
  }
}

const percent = (share: number) => `${+(share * 100).toFixed(4)}%`;

/** A note, and what a keyboard and a screen reader get of it: a range for each of its parts, or with tools, where there may be hundreds, one for the part in the hand. */
function NoteView({ model, index, one, fill }: { model: PianoRollModel; index: number; one: Note; fill: string }): ReactNode {
  const box = model.boxOf(one);
  const seen = model.inView(box);
  const held = model.held() && model.onStage.focusedStop() === index;
  const { tools: withTools } = model.options;
  const all = withTools ? [held ? model.part() : 0] : model.parts().map((_, part) => part);
  const at = seen ?? { left: clamp(0, box.left, 1), top: clamp(0, box.top, 1), width: 0, height: 0 };
  return (
    <span
      className="arx-roll-note"
      data-arx-note={one.id}
      data-arx-mark={model.dialMark(index)}
      data-arx-none={one.length <= 0 || undefined}
      data-arx-chosen={model.isSelected(one.id) || undefined}
      data-arx-away={!seen || undefined}
      style={{ left: percent(at.left), width: percent(at.width), top: percent(at.top), height: percent(at.height), ...vars({ "--fill": fill }) }}
    >
      {all.map((part) => {
        const { says, ...range } = model.rangeOf(one, part);
        const chosen = model.isSelected(one.id) ? model.onStage.word("roll_selected") : "";
        const text = says || numberText(part === AT ? range.value + 1 : range.value, range.step);
        return (
          <NativeRange
            key={withTools ? "one" : part}
            model={model}
            stop={index}
            part={withTools ? 0 : part}
            tabIndex={withTools ? model.tabIndex(index) : undefined}
            label={model.partName(one, part)}
            {...range}
            text={model.onStage.joined(text, chosen)}
            onSet={(value) => model.setPartOf(one.id, part, value)}
          />
        );
      })}
    </span>
  );
}

/** How close it is, by an arrow that says in which direction. */
const Arrow = ({ upright }: { upright: boolean }): ReactNode => (
  <svg className="arx-roll-arrow" viewBox="-14 -14 28 28" aria-hidden="true">
    <path d="M-10 0H10M-5 -5L-10 0L-5 5M5 -5L10 0L5 5" transform={upright ? "rotate(90)" : undefined} />
  </svg>
);

function RollTools({ model }: { model: PianoRollModel }): ReactNode {
  const { onStage: stage } = model;
  const bit = stage.skin.one_bit;
  const first = model.count() + 1;
  const signs: readonly (readonly [IconName, string])[] = [
    ["several", stage.word("label_and_part", { label: model.named(), part: stage.word("roll_several") })],
    ["split", model.partOfIt("part_split")],
    ["trash", model.partOfIt("part_remove")],
  ];
  const look = (tool: number, on = false) => ({
    className: "arx-button arx-look arx-roll-tool",
    "data-arx-flat": "",
    "data-arx-variant": on ? "solid" : bit ? "outline" : "soft",
    "data-arx-tone": on ? "primary" : "neutral",
    "data-arx-mark": model.dialMark(first + tool),
  });
  return (
    <span className="arx-roll-tools">
      {signs.map(([icon, name], tool) => (
        <button
          key={icon}
          type="button"
          {...look(tool, tool === SEVERAL && model.isSeveral())}
          ref={model.stopRef(first + tool)}
          tabIndex={model.tabIndex(first + tool)}
          disabled={!model.enabled()}
          aria-label={name}
          aria-pressed={tool === SEVERAL ? model.isSeveral() : undefined}
          aria-disabled={(tool !== SEVERAL && !model.options.selected.length) || undefined}
          {...pressProps(model, () => model.toolPressed(tool, true))}
        >
          <Icon icon={icon} size={sizes.icon.small} />
        </button>
      ))}
      {([false, true] as const).map((notes) => {
        const tool = notes ? CLOSER_NOTES : CLOSER;
        const value = notes ? model.options.zoomNotes : model.options.zoom;
        return (
          <span
            key={tool}
            {...look(tool)}
            {...pressProps(model, (event) => {
              const box = event.currentTarget.getBoundingClientRect();
              model.toolPressed(tool, event.detail === 0 || event.clientX >= box.left + box.width / 2);
            })}
          >
            <Arrow upright={notes} />
            <span className="arx-line" aria-hidden="true">
              {model.closerText(notes)}
            </span>
            <NativeRange
              model={model}
              stop={first + tool}
              tabIndex={model.tabIndex(first + tool)}
              label={model.partOfIt(notes ? "part_zoom_notes" : "part_zoom")}
              value={closer.at(value)}
              min={0}
              max={closer.steps}
              step={1}
              text={model.closerText(notes)}
              onSet={(at) => model.perform(`${model.id()}-zoom${notes ? "-notes" : ""}`, { op: "set", at })}
            />
          </span>
        );
      })}
    </span>
  );
}

function PianoRollView({ model }: ViewProps<PianoRollModel>): ReactNode {
  const { tone, height, highlight, playhead, loopFrom, loopTo, bar, velocities, view, tools: withTools, zoom, zoomNotes } = model.options;
  const { onStage: stage } = model;
  const { tiny } = stage.metrics;
  const width = useUnits(model);
  const { ground, tone_mark } = stage.skin.derived[useGround()];
  // How strong its colour is says how hard it is played
  const fillOf = (one: Note) => (stage.skin.one_bit ? "#FFFFFF" : readable(mix(ground, tone_mark[tone], 45 + Math.trunc((one.velocity * 55) / 127)), ground, 2));
  const [shown, rows, snap] = [model.shown(), model.rows(), model.snap()];
  const top = model.low() + rows - 1;
  const on = model.focusedStop();
  const held = model.looksHeld();
  const x = (quarter: number) => (100 * (quarter - view)) / shown;
  const lines = (each: number, from = Math.ceil(view / each - 0.001)) => Array.from({ length: Math.max(0, Math.floor((view + shown) / each + 0.001) - from + 1) }, (_, i) => (from + i) * each);
  // The division that notes begin on shows where there is room for it, then the beats, and the bars always
  const divisions = !tiny && !stage.skin.one_bit && ((width - 22) / shown) * snap >= 14 ? lines(snap).filter((quarter) => Math.abs(quarter - Math.round(quarter)) > 0.001) : [];
  const add = model.count();
  const notes = Array.from({ length: add }, (_, i) => [model.note(i) as Note, i] as const).sort(([a], [b]) => Number(model.isSelected(a.id)) - Number(model.isSelected(b.id)) || 0);
  const there = (at: number | null): at is number => at !== null && at >= view - 1e-6 && at <= view + shown + 1e-6;
  const loops = loopFrom !== null && loopTo !== null && loopTo > loopFrom;
  const [from, to] = loops ? [clamp(0, x(loopFrom), 100), clamp(0, x(loopTo), 100)] : [0, 0];
  const around = model.around();
  return (
    <div
      {...rootProps(model)}
      className="arx-roll"
      data-arx-tone={tone}
      data-arx-moves={withTools && (model.isSeveral() || zoom > 1 || zoomNotes > 1) ? "" : undefined}
      role="group"
      aria-label={model.reads()}
      {...pressProps(model, (event) => model.pressedAt(event))}
      {...useDrag(model)}
    >
      <span className="arx-head">
        <span className="arx-line" aria-hidden="true">
          {model.labelShown()}
        </span>
        <span className="arx-roll-aside">
          <span aria-hidden="true" data-arx-strong={(held && on < add) || undefined}>
            {model.aside()}
          </span>
          <button
            type="button"
            className="arx-roll-add"
            aria-label={model.partOfIt("part_add")}
            ref={model.stopRef(add)}
            disabled={!model.enabled()}
            data-arx-mark={model.dialMark(add)}
            {...pressProps(model, () => model.tapped(add))}
          >
            <Icon icon="plus" size={sizes.icon.small} />
          </button>
        </span>
      </span>
      <span className="arx-roll-in" style={vars({ "--high": height > 0 ? `${height}px` : undefined, "--rows": rows })}>
        <span className="arx-roll-keys" aria-hidden="true">
          {Array.from({ length: rows }, (_, i) => (
            <span key={i} data-arx-black={isBlack(top - i) || undefined} data-arx-c={inOctave(top - i) === 0 || undefined} />
          ))}
        </span>
        <span className="arx-roll-plot">
          <svg className="arx-drawing" viewBox={`0 0 100 ${rows}`} preserveAspectRatio="none" aria-hidden="true">
            {Array.from({ length: rows }, (_, i) => {
              const note = top - i;
              return (highlight.length ? hasNote(highlight, note) : !isBlack(note)) && <rect key={note} className="arx-roll-row" y={i} width={100} height={1} />;
            })}
            {divisions.map((quarter) => (
              <line key={quarter} className="arx-roll-division" x1={x(quarter)} x2={x(quarter)} y1={0} y2={rows} />
            ))}
            {lines(1).map((beat) => (
              <line key={beat} className="arx-roll-beat" data-arx-bar={beat % Math.max(1, bar) === 0 || undefined} x1={x(beat)} x2={x(beat)} y1={0} y2={rows} />
            ))}
          </svg>
          {loops && to > from && <span className="arx-roll-loop" data-arx-from={there(loopFrom) || undefined} data-arx-to={there(loopTo) || undefined} style={{ left: `${from}%`, width: `${to - from}%` }} />}
          {notes.map(([one, i]) => (
            <NoteView key={one.id} model={model} index={i} one={one} fill={fillOf(one)} />
          ))}
          {there(playhead) && <span className="arx-roll-head" style={{ left: `${x(playhead)}%` }} />}
          {around && <span className="arx-roll-around" style={{ left: percent(around.left), top: percent(around.top), width: percent(around.width), height: percent(around.height) }} />}
        </span>
      </span>
      {velocities && (
        <span className="arx-roll-lane" aria-hidden="true">
          {notes
            .filter(([one]) => one.at >= view - 0.001 && one.at < view + shown)
            .map(([one, i]) => (
              <span
                key={one.id}
                className="arx-roll-bar"
                data-arx-chosen={model.isSelected(one.id) || (held && on === i) || undefined}
                style={{ left: `${x(one.at)}%`, height: `${(100 * one.velocity) / 127}%`, ...vars({ "--fill": fillOf(one) }) }}
              />
            ))}
        </span>
      )}
      {withTools && <RollTools model={model} />}
      <Changed model={model} />
    </div>
  );
}
export const PianoRoll = /* @__PURE__ */ define<PianoRollOptions, PianoRollHandle, PianoRollModel>("piano_roll", PianoRollModel, PianoRollView, defaults.piano_roll, begins.piano_roll);
