// The keys of a piano. A note goes straight to the app when it begins and when it ends, and never through the registry: that is for what is so, and a note is an
// event. Each one that began ends exactly once, and as the note that it was.
import { type MouseEvent, type PointerEvent, type ReactNode, useEffect } from "react";
import { activeFrom, isElement } from "../core/dom.ts";
import { idOr } from "../core/control.ts";
import { hasNote, nearestNotes, noteText, pitchWord } from "../core/notes.ts";
import { Parted } from "../core/parted.ts";
import { Way } from "../core/ranges.ts";
import type { By, StageCore } from "../core/stage.ts";
import { clamp } from "../core/text.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import { type KeysHandle, type KeysOptions } from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Board, inOctave, type MiddleC, NOTES } from "../music.ts";
import { define, rootProps, type ViewProps } from "../react/define.tsx";
import { useUnits } from "../react/ground.ts";
import { Icon } from "../react/Icon.tsx";
import { capture, vars } from "../react/parts.tsx";
import { PieceInputs } from "./pieces.tsx";
import { textWide } from "./ranged.tsx";

export interface ComputerKeys {
  /**
   * The computer's keys play as well, by where they are and not by their letters: A is the first C, W the black one after it, and so on to the right. They count
   * wherever the page's focus is, but not while somebody types.
   */
  computerKeys?: boolean;
}
/** Where the keys of a keyboard are, from C on. */
const CODES: readonly string[] = ["KeyA", "KeyW", "KeyS", "KeyE", "KeyD", "KeyF", "KeyT", "KeyG", "KeyY", "KeyH", "KeyU", "KeyJ", "KeyK", "KeyO", "KeyL", "KeyP", "Semicolon", "Quote"];

/** What plays one: the dial, a finger, or a key of the computer. */
type Hand = string | number;
const DIAL = "dial";

interface KeybedOptions {
  label?: string;
  id?: string;
  from?: number;
  to?: number;
  octave?: number;
  leastOctave?: number;
  mostOctave?: number;
  held?: number[];
  highlight?: number[];
  middleC?: MiddleC;
  flats?: boolean;
  onOctave?: ((octave: number, by: By) => void) | null;
}

/** Keys from one note to another, that can be moved by octaves. What they do when a finger or the dial is on one is up to who has them. */
export abstract class Keybed<O extends KeybedOptions> extends Parted<O> {
  #board: Board;

  constructor(stage: StageCore, options: Complete<O>, common: CommonProps) {
    super(stage, options, common);
    this.#board = new Board(options.from as number, options.to as number);
    this.build();
  }
  protected override tookOver(): void {
    this.build();
  }
  /** The same without what might be left out: everything has its default. */
  get all(): Required<KeybedOptions> {
    return this.options as unknown as Required<KeybedOptions>;
  }
  override wants(): string {
    return idOr(this.all.id, this.all.label, "keys");
  }
  protected override ownName(): string {
    return this.all.label;
  }
  board(): Board {
    return this.#board;
  }
  from(): number {
    return this.#board.from;
  }
  to(): number {
    return this.#board.to;
  }
  count(): number {
    return this.#board.keys;
  }
  protected build(): void {
    this.#board = new Board(this.all.from, this.all.to);
    const { leastOctave: min, mostOctave: max } = this.all;
    const way = new Way({ min, max: Math.max(min, max), step: 1 });
    this.setPieces(max > min ? [{ kind: "range", ending: "-octave", way, value: this.octave(), standard: min <= 0 && max >= 0 ? 0 : null }] : []);
  }
  octave(): number {
    const { octave, leastOctave: min, mostOctave: max } = this.all;
    return clamp(min, Math.round(octave), Math.max(min, max));
  }
  setOctave(octave: number): void {
    if (this.places().length && Number.isFinite(octave)) {
      this.all.octave = octave;
      this.build();
      this.changed();
    }
  }
  setHeld(notes: number[]): void {
    this.all.held = notes;
    this.notify();
  }
  setHighlight(notes: number[]): void {
    this.all.highlight = notes;
    this.notify();
  }
  override pieceName(): string {
    return this.onStage.word("label_and_part", { label: this.label() || this.onStage.word("keys"), part: this.onStage.word("part_octave") });
  }
  noteWord(note: number): string {
    return noteText(this.onStage, note, this.all.middleC, this.all.flats);
  }
  protected override saysPiece(_index: number, octave: number): string {
    const end = (note: number) => this.noteWord(clamp(0, note + 12 * octave, NOTES - 1));
    return this.onStage.word("low_to_high", { low: end(this.from()), high: end(this.to()) });
  }
  protected override pieceChanged(): void {
    this.all.octave = this.valueAt("-octave") ?? 0;
    this.tell(this.all.onOctave, this.all.octave);
  }
  step(by: number): void {
    this.take(0);
    this.put(0, this.octave() + by);
  }

  // --- The keys, by their number from 0 ----------------------------------------------------------------------------------------------------------

  noteOf(key: number): number {
    return this.from() + key + 12 * this.octave();
  }
  isThere(key: number): boolean {
    const note = this.noteOf(key);
    return key >= 0 && key < this.count() && note >= 0 && note < NOTES;
  }
  /** Where one is, in shares of all of them. A black one is over the edge between two white ones. */
  boxOf(key: number): { left: number; width: number; black: boolean } {
    return this.#board.box(this.from() + key);
  }
  /** The one at a point, in shares, `y` from the top. */
  under(x: number, y: number): number {
    const note = this.#board.under(x, 1 - y);
    return note < 0 ? -1 : note - this.from();
  }
  protected isHeld(key: number): boolean {
    return nearestNotes(this.all.held).includes(this.noteOf(key));
  }
  /** A finger went up on one of them: the dial is there now. */
  reached(key: number): void {
    const stop = this.places().length + key;
    if (this.takeDial(stop)) {
      this.onStage.moveDom(this.stopElement(stop));
    }
  }
  override stops(): number {
    return super.stops() + this.count();
  }
  override stopName(stop: number): string {
    return stop < super.stops() ? super.stopName(stop) : `${stop - super.stops()}`;
  }
  /** The key that the dial is on, or below 0. */
  protected keyAt(stop = this.onStage.stopOf(this)): number {
    return stop - super.stops();
  }
  override heldDown(): boolean {
    return this.keyAt() >= 0;
  }
  protected reading(notes: readonly string[]): string {
    const { onStage: stage } = this;
    const says = stage.joined(...notes);
    return stage.word("label_and_value", {
      label: this.label() || stage.word("keys"),
      value: stage.joined(this.saysPiece(0, this.octave()), says && stage.word("name_and_value", { name: stage.word("held"), value: says })),
    });
  }
}

class KeysModel extends Keybed<KeysOptions & ComputerKeys> implements KeysHandle {
  readonly #sounding = new Map<Hand, { key: number; note: number }>();

  sounding(): number {
    return [...this.#sounding.values()].at(-1)?.note ?? -1;
  }
  isDown(key: number): boolean {
    return [...this.#sounding.values()].some((one) => one.key === key) || this.isHeld(key);
  }
  strike(hand: Hand, key: number, velocity = clamp(1, Math.round(this.options.velocity), 127)): void {
    this.lift(hand);
    if (this.isThere(key)) {
      const note = this.noteOf(key);
      this.#sounding.set(hand, { key, note });
      this.#tellStage();
      this.notify();
      this.tell(this.options.onNote, note, velocity, true);
    }
  }
  lift(hand: Hand): void {
    const one = this.#sounding.get(hand);
    if (one) {
      this.#sounding.delete(hand);
      this.#tellStage();
      this.notify();
      this.tellEnd(this.options.onNote, one.note, 0, false); // The one that began, whatever the octave is by now. Also once the keys are gone: nobody else would end it
    }
  }
  /** So that what opens over it ends what fingers play. */
  #tellStage(): void {
    this.onStage.keepDown(this, [...this.#sounding.keys()].some((hand) => hand !== DIAL));
  }
  keyOf(hand: Hand): number {
    return this.#sounding.get(hand)?.key ?? -1;
  }
  override interrupted(): void {
    for (const hand of [...this.#sounding.keys()]) {
      this.lift(hand);
    }
  }
  override keysLeft(): void {
    this.lift(DIAL);
  }
  /** A slide of a finger to the next key ends the one and begins the other. Beside the keys the last one goes on. */
  slide(hand: Hand, key: number, velocity?: number): void {
    if (key >= 0 && key !== this.keyOf(hand)) {
      this.strike(hand, key, velocity);
    }
  }
  velocityAt(y: number): number | undefined {
    return this.options.byPlace ? clamp(1, 1 + Math.trunc(y * 126), 127) : undefined;
  }

  // --- The dial --------------------------------------------------------------------------------------------------------------------------------

  override pushed(down: boolean): void {
    this.lift(DIAL);
    if (down) {
      this.strike(DIAL, this.keyAt());
    }
  }
  override activate(stop: number): void {
    if (this.keyAt(stop) >= 0) {
      this.strike(DIAL, this.keyAt(stop));
      this.lift(DIAL);
    }
  }
  reads(): string {
    const all = new Set([...nearestNotes(this.options.held), ...[...this.#sounding.values()].map((one) => one.note)]);
    return this.reading([...all].filter((note) => note >= 0 && note < NOTES).sort((a, b) => a - b).map((note) => this.noteWord(note)));
  }
}

/** What plays while a key of the computer is down. */
export interface PlayedByKeys {
  /** `key`: which key it is, as `event.code` says it. `note`: as MIDI counts them. */
  onNote: (note: number, on: boolean, key: string) => void;
  /** The note of the key A, the first C. 60 if left out. Asked for with each key, so it can follow an octave. */
  first?: number | (() => number);
}
/**
 * A piano on a computer's keys, for an app that plays without `Keys` being on its page: the same keys as `computerKeys`. It listens to nothing by itself. The app gives
 * it the events of what it means, such as of its window, and calls `release()` where nobody would hear that keys come up: when that loses the focus, and at the end.
 */
export function computerKeys({ onNote, first = 60 }: PlayedByKeys): { onKeyDown: (event: KeyboardEvent) => void; onKeyUp: (event: KeyboardEvent) => void; release: () => void } {
  const down = new Map<string, number>();
  const end = (code: string) => {
    const note = down.get(code);
    if (note !== undefined) {
      down.delete(code);
      onNote(note, false, code); // The one that began, whatever `first` is by now
    }
  };
  return {
    onKeyDown: (event) => {
      const note = noteOfKey(event);
      if (note < 0 || down.has(event.code)) {
        return;
      }
      const at = (typeof first === "function" ? first() : first) + note;
      if (at >= 0 && at < NOTES) {
        down.set(event.code, at);
        onNote(at, true, event.code);
      }
    },
    onKeyUp: (event) => end(event.code),
    release: () => [...down.keys()].forEach(end),
  };
}
/** How many half notes from the first C, or -1 if it isn't one of these, or is for something else: a shortcut, a repeat, or something that somebody types. */
function noteOfKey(event: KeyboardEvent): number {
  const on = event.composedPath?.()[0] ?? event.target;
  return event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing || isTyping(isElement(on) ? on : null) ? -1 : CODES.indexOf(event.code);
}

const isTyping = (element: Element | null) => isElement(element) && (element.isContentEditable || element.matches("textarea, select, input:not([type=range], [type=checkbox], [type=radio], [type=button])"));

/** Only while the app asks for it. A key that is held repeats itself, and that is no note. */
function useComputerKeys(model: KeysModel, wanted: boolean): void {
  useEffect(() => {
    if (!wanted) {
      return;
    }
    const first = () => (12 - inOctave(model.from())) % 12;
    const down = (event: KeyboardEvent) => {
      const at = noteOfKey(event);
      if (at >= 0 && !isTyping(activeFrom(model.element) ?? document.activeElement) && model.usable()) {
        model.strike(event.code, first() + at);
      }
    };
    const up = (event: KeyboardEvent) => model.lift(event.code);
    const all = () => CODES.forEach((code) => model.lift(code)); // Nobody says that they come up elsewhere
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", all);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", all);
      all();
    };
  }, [model, wanted]);
}

/** Its label, and across from that which octaves there are, between two arrows. */
export function KeybedHead<O extends KeybedOptions>({ model }: { model: Keybed<O> }): ReactNode {
  const octave = model.places().length > 0;
  const { label, leastOctave, mostOctave } = model.all;
  if (!label && !octave) {
    return null;
  }
  return (
    <span className="arx-head">
      <span className="arx-line" aria-hidden="true">
        {model.labelShown()}
      </span>
      {octave && (
        <span
          className="arx-head-hold arx-piano-octave"
          data-arx-own=""
          data-arx-mark={model.dialMark(0)}
          data-arx-strong={model.inHand() === 0 || undefined}
          onClick={(event: MouseEvent<HTMLElement>) => {
            const box = event.currentTarget.getBoundingClientRect();
            if (model.usable()) {
              model.step(event.clientX < box.left + box.width / 2 ? -1 : 1);
            }
          }}
        >
          <span aria-hidden="true" data-arx-end={model.octave() <= leastOctave || undefined}>
            <Icon icon="chevron_left" size={sizes.icon.small * 0.8} />
          </span>
          {model.written(0)}
          <span aria-hidden="true" data-arx-end={model.octave() >= mostOctave || undefined}>
            <Icon icon="chevron_right" size={sizes.icon.small * 0.8} />
          </span>
        </span>
      )}
    </span>
  );
}

function KeysView({ model }: ViewProps<KeysModel>): ReactNode {
  const { height, names, flats, highlight, computerKeys } = model.options;
  const { onStage: stage } = model;
  const { tiny } = stage.metrics;
  const width = useUnits(model);
  useComputerKeys(model, computerKeys);
  const first = model.places().length;
  /** The key under a finger and how far down on it, or -1. Where nobody can measure, the element that it is on. */
  const under = (event: PointerEvent<HTMLElement>): { key: number; down: number } => {
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) {
      const own = isElement(event.target) ? event.target.closest<HTMLElement>("[data-arx-key]") : null;
      return { key: own ? Number(own.dataset.arxKey) : -1, down: 0 };
    }
    const y = (event.clientY - box.top) / box.height;
    const key = model.under((event.clientX - box.left) / box.width, y);
    return { key, down: key >= 0 && model.boxOf(key).black ? y / 0.6 : y };
  };
  const end = (event: PointerEvent<HTMLElement>, up: boolean) => {
    const key = model.keyOf(event.pointerId);
    model.lift(event.pointerId);
    if (key >= 0 && up && model.usable()) {
      model.reached(key);
    }
  };
  return (
    <div {...rootProps(model)} className="arx-piano" role="group" aria-label={model.reads()}>
      <KeybedHead model={model} />
      <PieceInputs model={model} />
      <span
        className="arx-piano-board"
        data-arx-own=""
        style={height > 0 ? vars({ "--high": `${height}px` }) : undefined}
        onMouseDown={(event) => event.preventDefault()} // The focus goes there once the finger is up
        onPointerDown={(event) => {
          const { key, down } = under(event);
          if (event.button === 0 && key >= 0 && model.usable()) {
            capture(event.currentTarget, event.pointerId);
            model.strike(event.pointerId, key, model.velocityAt(down));
          }
        }}
        onPointerMove={(event) => {
          if (model.keyOf(event.pointerId) >= 0) {
            const { key, down } = under(event);
            model.slide(event.pointerId, key, model.velocityAt(down));
          }
        }}
        onPointerUp={(event) => end(event, true)}
        onPointerCancel={(event) => end(event, false)}
      >
        {Array.from({ length: model.count() }, (_, key) => {
          const note = model.noteOf(key);
          const { left, width: wide, black } = model.boxOf(key);
          const there = model.isThere(key);
          const name = there ? model.noteWord(note) : "";
          const shows = !tiny && !black && there && (names === "all" || (names === "c" && inOctave(note) === 0));
          return (
            <button
              key={key}
              type="button"
              className="arx-piano-key"
              ref={model.stopRef(first + key)}
              tabIndex={model.tabIndex(first + key, first)}
              disabled={!model.enabled()}
              aria-label={name || undefined}
              aria-pressed={model.isDown(key)}
              data-arx-key={key}
              data-arx-black={black || undefined}
              data-arx-down={(there && model.isDown(key)) || undefined}
              data-arx-gone={!there || undefined}
              data-arx-mark={model.dialMark(first + key)}
              style={{ left: `${+(left * 100).toFixed(4)}%`, width: `${+(wide * 100).toFixed(4)}%` }}
              onClick={(event) => {
                if (event.detail === 0 && model.usable()) {
                  model.reached(key);
                  model.activate(first + key); // A screen reader's click has both ends at once
                }
              }}
            >
              {there && hasNote(highlight, note) && <span className="arx-piano-dot" />}
              {shows && <span className="arx-piano-name">{textWide(name) <= wide * width ? name : pitchWord(stage, note, flats)}</span>}
            </button>
          );
        })}
      </span>
    </div>
  );
}
export const Keys = /* @__PURE__ */ define<KeysOptions, KeysHandle, KeysModel, ComputerKeys>("keys", KeysModel, KeysView, { ...defaults.keys, computerKeys: false }, begins.keys);
