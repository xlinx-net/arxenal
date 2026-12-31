// What several fingers play: a keybed on which each is a note of its own, and a surface with pads, faders, drums or nothing on it. And notes that come down on keys, to look
// at. A touch is an event and goes straight to the app: none goes through the registry, as that has what is so and not what happened. Each that began ends exactly once.
import { type PointerEvent, type ReactNode, useRef } from "react";
import { cellLook, mix, readable } from "../core/cells.ts";
import { Control, idOr, same, Shown } from "../core/control.ts";
import { hasNote, nearestNotes, noteText, pitchWord } from "../core/notes.ts";
import { type Affordance, idsOf, namedAs, type Operation, type Result } from "../core/semantics.ts";
import { movedTo } from "../core/shared.ts";
import type { StageCore } from "../core/stage.ts";
import { clamp, numberText, rounded, within } from "../core/text.ts";
import { columnOf } from "../core/theme.ts";
import type { CommonProps, Complete } from "../core/types.ts";
import {
  type Finger,
  type LaneNote,
  type MpeKeysHandle,
  type MpeKeysOptions,
  type MpeNote,
  type NoteLanesHandle,
  type NoteLanesOptions,
  type SurfaceFader,
  type SurfacePad,
  type SurfaceTouch,
  type XyzSurfaceHandle,
  type XyzSurfaceOptions,
} from "../generated/options.ts";
import * as begins from "../generated/begins.ts";
import * as defaults from "../generated/defaults.ts";
import { sizes } from "../generated/metrics.ts";
import { Board, inOctave, isBlack, mpe, NOTES } from "../music.ts";
import { stepped } from "../units.ts";
import { Changed, define, rootProps, type ViewProps } from "../react/define.tsx";
import { useGround, useUnits } from "../react/ground.ts";
import { Icon } from "../react/Icon.tsx";
import { capture, NativeRange, vars } from "../react/parts.tsx";
import { Keybed, KeybedHead } from "./keys.tsx";
import { PieceInputs } from "./pieces.tsx";
import { SMALL_CAP, textWide } from "./ranged.tsx";
import { Head } from "./values.tsx";

// --- Fingers ------------------------------------------------------------------------------------------------------------------------------------

/** The dial, which plays as one. */
const DIAL = -2;
const share = (value: number) => (Number.isFinite(value) ? clamp(0, value, 1) : 0);
/** What isn't a number isn't known, and that isn't 0. */
const known = (value: number | null | undefined): number | null => (typeof value === "number" && Number.isFinite(value) ? clamp(0, value, 1) : null);
const percent = (value: number) => `${+(value * 100).toFixed(3)}%`;

/** What a browser says of pressure where nothing measures it: 0.5 for a mouse and many screens, 0 on others, and 1 on some that only know that they are touched. */
const SAID_BY_NOBODY = new Set([0, 0.5, 1]);
/**
 * How hard fingers press, as far as a browser knows. It has one number for "nobody measures that" and for a half, so what says nothing but such numbers isn't known, and
 * that is null and never 0. As soon as one kind of pointer has said another number there is something that measures it, and from then on all that it says counts. A mouse
 * never does.
 */
export class Pressures {
  readonly #measured = new Set<string>();

  of({ pointerType, pressure }: { readonly pointerType: string; readonly pressure: number }): number | null {
    if (pointerType === "mouse" || !Number.isFinite(pressure)) {
      return null;
    }
    if (!SAID_BY_NOBODY.has(pressure)) {
      this.#measured.add(pointerType);
    }
    return this.#measured.has(pointerType) ? clamp(0, pressure, 1) : null;
  }
}

interface Fingered {
  usable(): boolean;
  isDown(finger: number): boolean;
  fingerDown(finger: Finger): void;
  fingerMove(finger: Finger): void;
  fingerUp(finger: number, speed?: number | null): void;
  /** It came up, and wasn't taken away: the dial goes where it was. */
  lifted(finger: number): void;
}
/** Every pointer on a surface is a finger of its own, by the browser's number for it, until it is gone. How fast one comes down or goes up no browser says. */
function useFingers(model: Fingered) {
  const [pressures] = [useRef<Pressures | null>(null)];
  pressures.current ??= new Pressures();
  const at = (event: PointerEvent<HTMLElement>): Finger | null => {
    const box = event.currentTarget.getBoundingClientRect();
    return box.width && box.height
      ? { id: event.pointerId, x: (event.clientX - box.left) / box.width, y: (box.bottom - event.clientY) / box.height, pressure: pressures.current?.of(event) ?? null, speed: null }
      : null;
  };
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const finger = at(event);
      if (finger && event.button === 0 && model.usable()) {
        model.fingerDown(finger);
        if (model.isDown(event.pointerId)) {
          capture(event.currentTarget, event.pointerId);
        }
      }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const finger = model.isDown(event.pointerId) ? at(event) : null;
      if (finger) {
        model.fingerMove(finger);
      }
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => model.lifted(event.pointerId),
    onPointerCancel: (event: PointerEvent<HTMLElement>) => model.fingerUp(event.pointerId),
  };
}

/** Under a finger: larger and stronger the harder it is pressed. A ring of one size where nobody says how hard. */
const Press = ({ x, y, pressure, color, ground, bit }: { x: number; y: number; pressure: number | null; color: string; ground: string; bit: boolean }): ReactNode => (
  <span
    className="arx-press"
    aria-hidden="true"
    data-arx-unknown={pressure === null || undefined}
    style={{ left: percent(share(x)), bottom: percent(share(y)), ...vars({ "--pressure": pressure ?? undefined, "--color": color, "--behind": ground, "--fill": bit ? color : mix(ground, color, 45 + Math.round((pressure ?? 0) * 55)) }) }}
  />
);

// --- NoteLanes ----------------------------------------------------------------------------------------------------------------------------------

type Falling = Required<LaneNote>;
/** Where a note is: its key's place across, and how far up from now, both in shares. */
interface LanePlace {
  left: number;
  width: number;
  from: number;
  to: number;
}

class NoteLanesModel extends Shown<NoteLanesOptions> implements NoteLanesHandle {
  #notes: Falling[] = [];

  constructor(stage: StageCore, options: Complete<NoteLanesOptions>, common: CommonProps) {
    super(stage, options, common);
    this.setNotes(options.notes);
  }
  override wants(): string {
    return idOr("", this.options.label, "lanes");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  protected override takes(key: keyof NoteLanesOptions, value: Complete<NoteLanesOptions>[keyof NoteLanesOptions]): boolean {
    if (key === "notes") {
      this.setNotes(value as LaneNote[]);
      return true;
    }
    return false;
  }
  board(): Board {
    return new Board(this.options.from, this.options.to);
  }
  notes(): Falling[] {
    return this.#notes.map((one) => ({ ...one }));
  }
  setNotes(notes: LaneNote[]): void {
    let count = 0;
    const named = notes.map((one) => one.id || `note-${++count}`);
    const ids = idsOf(notes.length, (i) => ({ id: named[i] }));
    this.#notes = notes.map(({ note = 60, at = 0, length = 1, hand = "none", state = "waiting", color = null }, i) => ({
      id: ids[i] ?? "",
      note,
      at: Number.isFinite(at) ? at : 0,
      length: Number.isFinite(length) ? Math.max(0, length) : 0,
      hand,
      state,
      color,
    }));
    this.notify();
  }
  time(): number {
    return Number.isFinite(this.options.time) ? this.options.time : 0;
  }
  setTime(time: number): void {
    if (Number.isFinite(time) && time !== this.options.time) {
      this.options.time = time;
      this.notify();
    }
  }
  setState(id: string, state: Falling["state"]): boolean {
    const there = this.#notes.some((one) => one.id === id);
    if (there) {
      this.#notes = this.#notes.map((one) => (one.id === id ? { ...one, state } : one));
      this.notify();
    }
    return there;
  }
  octave(): number {
    return clamp(-10, Math.round(this.options.octave) || 0, 10);
  }
  setOctave(octave: number): void {
    if (Number.isFinite(octave)) {
      this.options.octave = octave;
      this.notify();
    }
  }
  /** How much time is above now. */
  shows(): number {
    return this.options.shows > 0 && Number.isFinite(this.options.shows) ? this.options.shows : 4;
  }
  /** Null for one that isn't in view, or for which there is no key. */
  placeOf(one: Falling, board = this.board()): LanePlace | null {
    const note = one.note - 12 * this.octave();
    const [from, to] = [one.at, one.at + one.length].map((at) => clamp(0, (at - this.time()) / this.shows(), 1)) as [number, number];
    const { left, width } = board.box(note);
    return board.has(note) && to > from ? { left, width, from, to } : null;
  }
  #name(one: Falling): string {
    const { middleC, flats } = this.options;
    const note = noteText(this.onStage, one.note, middleC, flats);
    return one.hand === "none" ? note : this.onStage.word(one.hand === "left" ? "hand_left" : "hand_right", { note });
  }
  /** What is due, and what comes after now. Those that begin together are one. */
  reads(): string {
    const { onStage: stage } = this;
    const due = this.#notes.filter((one) => one.state === "due").map((one) => this.#name(one));
    const waiting = this.#notes.filter((one) => one.state === "waiting" && one.at > this.time());
    const when = Math.min(...waiting.map((one) => one.at));
    const next = waiting.filter((one) => one.at === when).map((one) => this.#name(one));
    const far = when - this.time();
    const step = [1, 0.1].find((each) => Math.abs(rounded(far, each) - far) < 0.005) ?? 0.01; // As few digits as say it
    const value = stage.joined(
      due.length ? stage.word("lanes_now", { notes: stage.joined(...due) }) : "",
      next.length ? stage.word("lanes_then", { notes: stage.joined(...next), n: numberText(far, step) }) : stage.word("lanes_over"),
    );
    return stage.word("label_and_value", { label: this.label() || stage.word("lanes"), value });
  }
}

function NoteLanesView({ model }: ViewProps<NoteLanesModel>): ReactNode {
  const { label, height, bar, tone, leftTone } = model.options;
  const { onStage: stage } = model;
  const { tiny, scale } = stage.metrics;
  const { skin } = stage;
  const width = useUnits(model);
  const high = height > 0 ? height / scale : tiny ? sizes.tiny.parts.note_lanes.height / scale : sizes.parts.note_lanes.height;
  const { lightly_pressed: ground, tone_mark, text } = skin.derived[useGround()];
  const lanes = skin.one_bit ? skin.colors.background.color : ground;
  const board = model.board();
  const [time, shows] = [model.time(), model.shows()];
  const every = Math.trunc(bar);
  const first = every > 0 ? Math.ceil(time / every) : 0;
  const bars = every > 0 ? Array.from({ length: Math.min(64, Math.max(0, Math.floor((time + shows) / every) - first + 1)) }, (_, i) => ((first + i) * every - time) / shows) : [];
  const notes = model.notes().flatMap((one) => {
    const place = model.placeOf(one, board);
    return place ? [{ one, place, black: isBlack(one.note) }] : [];
  });
  return (
    <div {...rootProps(model)} className="arx-lanes" role="img" aria-label={model.reads()}>
      {label && <Head label={model.labelShown()} value="" />}
      <span className="arx-lanes-in" aria-hidden="true" style={height > 0 ? { height } : undefined}>
        {Array.from({ length: board.keys }, (_, i) => {
          const note = board.from + i;
          const { left, width: wide, black } = board.box(note);
          return <span key={note} className="arx-lane" data-arx-black={black || undefined} data-arx-c={(!black && i > 0 && inOctave(note) === 0) || undefined} data-arx-first={i === 0 || undefined} style={{ left: percent(left), width: percent(wide) }} />;
        })}
        {bars.map((at) => (
          <span key={at} className="arx-lanes-bar" style={{ bottom: percent(at) }} />
        ))}
        {notes
          .sort((a, b) => Number(a.black) - Number(b.black))
          .map(({ one, place, black }) => {
            const color = readable(one.color && !skin.one_bit ? one.color : tone_mark[one.hand === "left" ? leftTone : tone], lanes, 3);
            const fill = one.state === "missed" ? lanes : one.state === "hit" && !skin.one_bit ? readable(text, lanes, 3) : black && !skin.one_bit ? mix(color, "#000000", 18) : color;
            const ink = one.state === "missed" ? color : readable(skin.one_bit ? lanes : skin.colors.background.on, fill, 4.5);
            const [wide, tall] = [place.width * width, (place.to - place.from) * high];
            const letter = one.hand === "none" ? "" : stage.word(one.hand === "left" ? "hand_left_short" : "hand_right_short");
            const checks = one.state === "hit" && (tiny ? tall * scale >= 5 && wide * scale >= 5 : tall >= 18 && wide >= 14);
            return (
              <span
                key={one.id}
                className="arx-lane-note"
                data-arx-state={one.state}
                data-arx-black={black || undefined}
                style={{ left: percent(place.left), width: percent(place.width), bottom: percent(place.from), height: percent(place.to - place.from), ...vars({ "--fill": fill, "--line": color, "--ink": ink }) }}
              >
                {checks ? (
                  <Icon icon="check" size={tiny ? 7 / scale : Math.min(wide, 20)} weight={1.3} />
                ) : (
                  letter && !tiny && tall >= SMALL_CAP + 6 && textWide(letter) <= wide && <span>{letter}</span>
                )}
              </span>
            );
          })}
        <span className="arx-lanes-now" />
      </span>
    </div>
  );
}
export const NoteLanes = /* @__PURE__ */ define<NoteLanesOptions, NoteLanesHandle, NoteLanesModel>("note_lanes", NoteLanesModel, NoteLanesView, defaults.note_lanes);

// --- MpeKeys --------------------------------------------------------------------------------------------------------------------------------------

/** How far each step of the dial bends a note, in semitones. */
const DIALED = 0.1;
interface Played {
  readonly is: MpeNote;
  /** The key's own note, without the octave. */
  readonly key: number;
  /** Where it came down, and where it is now. */
  readonly x: number;
  readonly up: number;
  readonly nowX: number;
  readonly nowUp: number;
}

export class MpeKeysModel extends Keybed<MpeKeysOptions> implements MpeKeysHandle, Fingered {
  /** The one that came first at the front. */
  #down: readonly Played[] = [];
  #channels: mpe.Channels;
  #zone = "";

  constructor(stage: StageCore, options: Complete<MpeKeysOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#channels = this.#members();
  }
  #members(): mpe.Channels {
    const { members, upper } = this.options;
    this.#zone = `${upper} ${members}`;
    return new mpe.Channels(upper ? mpe.membersOf({ lower: 0, upper: members }, "upper") : mpe.membersOf({ lower: members, upper: 0 }, "lower"));
  }
  protected override tookOver(): void {
    super.tookOver();
    if (this.#zone !== `${this.options.upper} ${this.options.members}`) {
      this.interrupted(); // Those that sound are on channels of the zone that was
      this.#channels = this.#members();
    }
  }
  #range(): number {
    return clamp(0, Math.trunc(this.options.bendRange) || 0, mpe.MOST_BEND);
  }
  #at(finger: number): Played | undefined {
    return this.#down.find((one) => one.is.finger === finger);
  }
  isDown(finger: number): boolean {
    return this.#at(finger) !== undefined;
  }
  played(): readonly Played[] {
    return this.#down;
  }
  sounding(): MpeNote[] {
    return this.#down.map((one) => ({ ...one.is }));
  }
  isDownAt(key: number): boolean {
    return this.isHeld(key) || this.#down.some((one) => one.is.note === this.noteOf(key));
  }
  /** So that what opens over it ends what fingers play. */
  #are(down: readonly Played[]): void {
    this.#down = down;
    this.onStage.keepDown(this, down.some((one) => one.is.finger !== DIAL));
    this.notify();
  }
  fingerDown({ id = 0, x = 0, y = 0, pressure = null, speed = null }: Finger): void {
    this.fingerUp(id); // It went up somewhere, and nobody said so
    const note = this.board().under(x, y);
    const key = note - this.from();
    if (!this.usable() || this.isDown(id) || note < 0 || !this.isThere(key)) {
      return;
    }
    const fast = known(speed);
    const sounds = this.noteOf(key);
    const is: MpeNote = {
      finger: id,
      note: sounds,
      channel: this.#channels.take(sounds),
      velocity: fast === null ? clamp(1, Math.round(this.options.velocity) || 100, 127) : Math.max(1, mpe.inSeven(fast)),
      bend: 0,
      slide: mpe.slideAt(y, y, this.options.relativeSlide),
      pressure: known(pressure),
      lift: mpe.MIDDLE,
    };
    this.#are([...this.#down, { is, key: note, x, up: y, nowX: x, nowUp: y }]);
    this.tell(this.options.onStart, { ...is });
  }
  fingerMove({ id = 0, x = 0, y = 0, pressure = null }: Finger): void {
    const one = this.#at(id);
    if (!one || !Number.isFinite(x) || !Number.isFinite(y)) {
      return;
    }
    if (!this.usable()) {
      this.interrupted();
      return;
    }
    const most = this.#range();
    const bend = rounded(clamp(-most, mpe.bendAt(this.board(), one.key, one.x, x), most), 1e-5);
    this.#moved(one, { ...one, nowX: share(x), nowUp: share(y), is: { ...one.is, bend, slide: mpe.slideAt(one.up, y, this.options.relativeSlide), pressure: known(pressure) } });
  }
  #moved(from: Played, to: Played): void {
    if (!same({ ...from.is }, { ...to.is })) {
      this.#are(this.#down.map((one) => (one === from ? to : one)));
      this.tell(this.options.onMove, { ...to.is });
    }
  }
  fingerUp(finger: number, speed: number | null = null): void {
    const one = this.#at(finger);
    if (one) {
      const fast = known(speed);
      this.#channels.giveBack(one.is.channel, one.is.note);
      this.#are(this.#down.filter((other) => other !== one));
      this.tellEnd(this.options.onEnd, { ...one.is, lift: fast === null ? mpe.MIDDLE : mpe.inSeven(fast) });
    }
  }
  lifted(finger: number): void {
    const one = this.#at(finger);
    this.fingerUp(finger);
    if (one && this.usable()) {
      this.reached(one.key - this.from());
    }
  }
  override interrupted(): void {
    for (const { is } of this.#down) {
      this.fingerUp(is.finger);
    }
  }
  override keysLeft(): void {
    this.fingerUp(DIAL);
  }

  // --- The dial ----------------------------------------------------------------------------------------------------------------------------------

  override turnsWhileDown(): boolean {
    return this.isDown(DIAL);
  }
  override pushed(down: boolean): void {
    this.fingerUp(DIAL);
    if (down) {
      this.#press(this.keyAt());
    }
  }
  /** In the middle of the key. */
  #press(key: number): void {
    const note = this.from() + key;
    if (key >= 0) {
      this.fingerDown({ id: DIAL, x: this.board().middle(note), y: isBlack(note) ? 0.7 : 0.2 });
    }
  }
  override activate(stop: number): void {
    if (this.keyAt(stop) >= 0) {
      this.#press(this.keyAt(stop));
      this.fingerUp(DIAL);
    }
  }
  override turned(steps: number): void {
    const one = this.#at(DIAL);
    if (!one) {
      super.turned(steps);
      return;
    }
    const [board, most] = [this.board(), this.#range()];
    const bend = clamp(-most, rounded(one.is.bend + steps * DIALED, DIALED), most);
    const to = one.key + bend; // Where that is, to draw it there
    const low = Math.floor(to);
    this.#moved(one, { ...one, nowX: share(board.middle(low) + (to - low) * (board.middle(low + 1) - board.middle(low))), is: { ...one.is, bend } });
  }
  override arrow(arrow: "left" | "right" | "up" | "down"): number {
    return this.isDown(DIAL) ? (arrow === "right" || arrow === "up" ? 1 : -1) : super.arrow(arrow);
  }
  reads(): string {
    const { onStage: stage } = this;
    const held = [...new Set(nearestNotes(this.options.held))].filter((note) => note >= 0 && note < NOTES).sort((a, b) => a - b);
    const played = this.#down.map(({ is }) => {
      const bend = rounded(is.bend, 0.1);
      const name = this.noteWord(is.note);
      return bend === 0 ? name : stage.word("name_and_value", { name, value: (bend > 0 ? "+" : "") + numberText(bend, 0.1) });
    });
    return this.reading([...held.map((note) => this.noteWord(note)), ...played]);
  }
}

function MpeKeysView({ model }: ViewProps<MpeKeysModel>): ReactNode {
  const { height, names, flats, highlight } = model.options;
  const { onStage: stage } = model;
  const { tiny } = stage.metrics;
  const width = useUnits(model);
  const first = model.places().length;
  const bit = stage.skin.one_bit;
  const { keys, tone_mark } = stage.skin.derived[useGround()];
  const color = bit ? "#000000" : readable(tone_mark.primary, keys.white, 3);
  return (
    <div {...rootProps(model)} className="arx-piano" role="group" aria-label={model.reads()}>
      <KeybedHead model={model} />
      <PieceInputs model={model} />
      <span
        className="arx-keybed"
        data-arx-own=""
        style={{ ...(height > 0 ? { height } : {}), ...vars({ "--color": color, "--guide": bit ? "#000000" : mix(keys.white, keys.black, 26), "--hollow": mix(keys.white, keys.black, 82), "--pressed": mix(keys.white, keys.down, 45) }) }}
        onMouseDown={(event) => event.preventDefault()} // The focus goes there once the finger is up
        onContextMenu={(event) => event.preventDefault()}
        {...useFingers(model)}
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
              className="arx-keybed-key"
              ref={model.stopRef(first + key)}
              tabIndex={model.tabIndex(first + key, first)}
              disabled={!model.enabled()}
              aria-label={name || undefined}
              aria-pressed={model.isDownAt(key)}
              data-arx-black={black || undefined}
              data-arx-down={(there && model.isDownAt(key)) || undefined}
              data-arx-gone={!there || undefined}
              data-arx-mark={model.dialMark(first + key)}
              style={{ left: percent(left), width: percent(wide) }}
              onClick={(event) => {
                if (event.detail === 0 && model.usable()) {
                  model.reached(key);
                  model.activate(first + key); // A screen reader's click has both ends at once
                }
              }}
            >
              {there && hasNote(highlight, note) && <span className="arx-piano-dot" />}
              {shows && <span className="arx-piano-name">{textWide(name) <= wide * width + 20 ? name : pitchWord(stage, note, flats)}</span>}
            </button>
          );
        })}
        {/* Where each finger came down, how far it has gone, and how hard it is */}
        {model.played().map(({ is, x, nowX, nowUp }) => (
          <span key={is.finger} className="arx-played" aria-hidden="true">
            {Math.abs(nowX - x) * width > 5 && <span className="arx-played-way" data-arx-back={nowX < x || undefined} style={{ left: percent(Math.min(x, nowX)), width: percent(Math.abs(nowX - x)), bottom: percent(nowUp) }} />}
            <Press x={nowX} y={nowUp} pressure={is.pressure} color={color} ground={keys.white} bit={bit} />
          </span>
        ))}
      </span>
    </div>
  );
}
export const MpeKeys = /* @__PURE__ */ define<MpeKeysOptions, MpeKeysHandle, MpeKeysModel>("mpe_keys", MpeKeysModel, MpeKeysView, defaults.mpe_keys, begins.mpe_keys);

// --- XyzSurface -----------------------------------------------------------------------------------------------------------------------------------

type Mode = "pads" | "faders" | "drums" | "free";
type Pad = Required<SurfacePad>;
type Fader = Required<SurfaceFader>;
/** In shares of the surface, from its upper left corner. */
interface SurfaceBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** The notes are those of General MIDI's percussion on channel 10. Where they lie is the kit's own: what is played most is largest, and nearest to the player. */
const drums = [
  { id: "crash", note: 49, x: 0, y: 0, w: 0.25, h: 0.3 },
  { id: "tom_high", note: 50, x: 0.25, y: 0, w: 0.25, h: 0.3 },
  { id: "tom_low", note: 45, x: 0.5, y: 0, w: 0.25, h: 0.3 },
  { id: "ride", note: 51, x: 0.75, y: 0, w: 0.25, h: 0.3 },
  { id: "hat", note: 42, x: 0, y: 0.3, w: 0.3, h: 0.35 },
  { id: "snare", note: 38, x: 0.3, y: 0.3, w: 0.4, h: 0.35 },
  { id: "hat_open", note: 46, x: 0.7, y: 0.3, w: 0.3, h: 0.35 },
  { id: "kick", note: 36, x: 0, y: 0.65, w: 1, h: 0.35 },
] as const;
const GAP = 6;

interface OnSurface {
  readonly is: SurfaceTouch;
  /** Of the pad or the fader that it came down on, or -1. */
  readonly place: number;
  readonly x: number;
  readonly y: number;
}

export class XyzSurfaceModel extends Control<XyzSurfaceOptions> implements XyzSurfaceHandle, Fingered {
  #pads: Pad[] = [];
  #faders: Fader[] = [];
  #modes: readonly Mode[] = [];
  #down: readonly OnSurface[] = [];
  /** What is touched, once it is there. */
  surface: HTMLElement | null = null;

  constructor(stage: StageCore, options: Complete<XyzSurfaceOptions>, common: CommonProps) {
    super(stage, options, common);
    this.#allow();
    this.#fillIn();
    this.#putFaders(options.faders);
  }
  override wants(): string {
    return idOr(this.options.id, this.options.label, "surface");
  }
  protected override ownName(): string {
    return this.options.label;
  }
  override isGroup(): boolean {
    return true;
  }
  override suffixes(): readonly string[] {
    return ["-mode", ...this.#faders.map((one) => `-${one.id}`)];
  }
  protected override takes(key: keyof XyzSurfaceOptions, value: Complete<XyzSurfaceOptions>[keyof XyzSurfaceOptions]): boolean {
    switch (key) {
      case "mode":
        this.setMode(value as Mode);
        this.#allow();
        return true;
      case "pads":
        this.setPads(value as SurfacePad[]);
        return true;
      case "faders":
        this.#putFaders(value as SurfaceFader[]);
        return true;
      case "modes":
        this.options.modes = value as Mode[];
        this.#allow();
        return true;
      case "columns":
      case "rows":
        this.options[key] = value as number;
        this.setPads(this.options.pads);
        return true;
      default:
        return false;
    }
  }

  // --- What is on it --------------------------------------------------------------------------------------------------------------------------------

  mode(): Mode {
    return this.options.mode;
  }
  /** Also the one that it is in, whether the app thought of that or not. */
  #allow(): void {
    const { modes, mode } = this.options;
    this.#modes = [...new Set(modes.includes(mode) ? modes : [mode, ...modes])];
  }
  modes(): readonly Mode[] {
    return this.#modes;
  }
  hasPads(): boolean {
    return this.options.mode === "pads" || this.options.mode === "drums";
  }
  columns(): number {
    return clamp(1, Math.trunc(this.options.columns) || 1, 16);
  }
  rows(): number {
    return clamp(1, Math.trunc(this.options.rows) || 1, 16);
  }
  #fillIn(): void {
    const { mode, pads } = this.options;
    const whole = (one: SurfacePad, id: string): Pad => ({ label: "", lit: false, color: null, note: -1, ...one, id });
    if (mode === "drums") {
      this.#pads = drums.map(({ id, note }) => {
        const own = pads.find((one) => one.id === id) ?? {};
        return { ...whole(own, id), label: own.label || this.onStage.word(`drum_${id}`), note: own.note === undefined || own.note < 0 ? note : own.note };
      });
    } else if (mode === "pads") {
      const all = Array.from({ length: this.columns() * this.rows() }, (_, i) => pads[i] ?? {});
      const ids = namedAs(all, "pad");
      this.#pads = all.map((one, i) => whole(one, ids[i] ?? ""));
    } else {
      this.#pads = [];
    }
  }
  pads(): Pad[] {
    return this.#pads.map((one) => ({ ...one }));
  }
  /** Each touch stays that of its pad, wherever that is by now. */
  setPads(pads: SurfacePad[]): void {
    this.rearranged(() => {
      this.options.pads = pads;
      const before = this.#pads;
      this.#fillIn();
      this.#down = this.#down.map((one) => ({ ...one, place: this.hasPads() ? this.#pads.findIndex((pad) => pad.id === before[one.place]?.id) : one.place }));
    });
    this.changed();
  }
  light(pad: string, lit: boolean): boolean {
    if (!this.#pads.some((one) => one.id === pad)) {
      return false;
    }
    this.#pads = this.#pads.map((one) => (one.id === pad ? { ...one, lit } : one));
    const { pads } = this.options;
    this.options.pads = this.options.mode === "drums" ? [...pads.filter((one) => one.id !== pad), { ...pads.find((one) => one.id === pad), id: pad, lit }] : this.pads();
    this.changed();
    return true;
  }
  faders(): readonly Fader[] {
    return this.#faders;
  }
  #putFaders(faders: readonly SurfaceFader[]): void {
    const all: readonly SurfaceFader[] = faders.length ? faders : [{}, {}, {}, {}];
    const ids = namedAs(all, "fader");
    const next = all.map((one, i): Fader => {
      const [id, value] = [ids[i] ?? "", share(one.value ?? 0)];
      return { label: "", color: null, ...one, id, value: this.waitsFor(id, () => void this.setFader(id, value)) ? this.fader(id) : value };
    });
    if (!same(next, this.#faders)) {
      this.rearranged(() => {
        this.#faders = next;
      });
      this.changed();
    }
  }
  setFader(fader: string, value: number): boolean {
    const at = this.#faders.findIndex((one) => one.id === fader);
    if (at >= 0 && !this.waitsFor(fader, () => void this.setFader(fader, value))) {
      this.#faderIs(at, within(0, value, 1, this.#faders[at]?.value ?? 0));
    }
    return at >= 0;
  }
  #faderIs(at: number, value: number): void {
    this.#faders = this.#faders.map((one, i) => (i === at ? { ...one, value } : one));
    this.changed();
  }
  fader(fader: string): number {
    return this.#faders.find((one) => one.id === fader)?.value ?? Number.NaN;
  }
  /** As a person does it. */
  put(at: number, wanted: number): boolean {
    const [one, value] = [this.#faders[at], share(wanted)];
    if (!one || one.value === value) {
      return false;
    }
    this.#faderIs(at, value);
    this.outdated(one.id);
    this.tell(this.options.onFader, one.id, value);
    return true;
  }
  /** Every touch ends. */
  setMode(mode: Mode): void {
    if (mode === this.options.mode) {
      return;
    }
    this.interrupted();
    if (this.held()) {
      this.onStage.letGo();
    }
    this.rearranged(() => {
      this.options.mode = mode;
      if (!this.#modes.includes(mode)) {
        this.#modes = [...this.#modes, mode];
      }
      this.#fillIn();
    });
    this.changed();
  }

  // --- Where things are -----------------------------------------------------------------------------------------------------------------------------

  override stops(): number {
    return this.hasPads() ? this.#pads.length : this.options.mode === "faders" ? this.#faders.length : 0;
  }
  override stopName(stop: number): string {
    return `${this.options.mode} ${(this.hasPads() ? this.#pads : this.#faders)[stop]?.id ?? ""}`;
  }
  /** Without the gaps between them. */
  boxOf(place: number): SurfaceBox {
    if (this.options.mode === "drums") {
      const { x = 0, y = 0, w = 0, h = 0 } = drums[place] ?? {};
      return { x, y, w, h };
    }
    const [columns, rows] = this.options.mode === "faders" ? [this.stops(), 1] : [this.columns(), this.rows()];
    return { x: (place % columns) / columns, y: Math.floor(place / columns) / rows, w: 1 / columns, h: 1 / rows };
  }
  /** How large it is, in pixels, and how much is between two pads. Until somebody can measure it, as large as it will be. */
  #size(): { width: number; height: number; gap: number } {
    const { metrics } = this.onStage;
    const box = this.surface?.getBoundingClientRect();
    const [own, { height }] = [this.width(), this.options];
    const gap = metrics.tiny ? 1 : this.onStage.px(GAP);
    return box?.width && box.height
      ? { width: box.width, height: box.height, gap }
      : { width: typeof own === "number" ? own : columnOf(metrics), height: height > 0 ? height : metrics.tiny ? sizes.tiny.parts.xyz_surface.height : this.onStage.px(sizes.parts.xyz_surface.height), gap };
  }
  /** One of them as it is drawn, in pixels. */
  #drawn(place: number): SurfaceBox {
    const { width, height, gap } = this.#size();
    const { x, y, w, h } = this.boxOf(place);
    return { x: x * (width + gap), y: y * (height + gap), w: w * (width + gap) - gap, h: h * (height + gap) - gap };
  }
  #under(x: number, y: number): number {
    const { width, height } = this.#size();
    const [left, top] = [x * width, (1 - y) * height];
    return Array.from({ length: this.stops() }, (_, i) => this.#drawn(i)).findIndex((box) => left >= box.x && left <= box.x + box.w && top >= box.y && top <= box.y + box.h);
  }
  /** On a pad where on that, and else where on the surface. */
  #placed(place: number, x: number, y: number): { x: number; y: number } {
    if (!this.hasPads() || place < 0) {
      return { x: share(x), y: share(y) };
    }
    const { width, height } = this.#size();
    const box = this.#drawn(place);
    return { x: share((x * width - box.x) / box.w), y: share((box.y + box.h - (1 - y) * height) / box.h) };
  }

  // --- Fingers -----------------------------------------------------------------------------------------------------------------------------------------

  #at(finger: number): OnSurface | undefined {
    return this.#down.find((one) => one.is.finger === finger);
  }
  isDown(finger: number): boolean {
    return this.#at(finger) !== undefined;
  }
  touched(): readonly OnSurface[] {
    return this.#down;
  }
  touches(): SurfaceTouch[] {
    return this.#down.map((one) => ({ ...one.is }));
  }
  #are(down: readonly OnSurface[]): void {
    this.#down = down;
    this.onStage.keepDown(this, down.some((one) => one.is.finger !== DIAL));
    this.notify();
  }
  fingerDown({ id = 0, x = 0, y = 0, pressure = null, speed = null }: Finger): void {
    this.fingerUp(id);
    if (!this.usable() || this.isDown(id) || !(x >= 0 && x <= 1 && y >= 0 && y <= 1)) {
      return;
    }
    const place = this.#under(x, y);
    if (place < 0 && this.options.mode !== "free") {
      return; // Between two pads
    }
    const pad = this.hasPads() ? this.#pads[place] : undefined;
    const is: SurfaceTouch = { finger: id, on: (pad ?? this.#faders[place])?.id ?? "", note: pad?.note ?? -1, ...this.#placed(place, x, y), pressure: known(pressure), speed: known(speed) };
    this.#are([...this.#down, { is, place, x, y }]);
    this.tell(this.options.onStart, { ...is });
    this.#follow(id);
  }
  /** A fader is where a finger is on it. */
  #follow(finger: number): void {
    const one = this.#at(finger);
    const fader = one && this.options.mode === "faders" ? this.#faders[one.place] : undefined;
    if (one && fader) {
      this.fingerHas(fader.id);
      this.put(one.place, rounded(share(one.y), 0.01));
    }
  }
  fingerMove({ id = 0, x = 0, y = 0, pressure = null }: Finger): void {
    const one = this.#at(id);
    if (!one || !Number.isFinite(x) || !Number.isFinite(y)) {
      return;
    }
    if (!this.usable()) {
      this.interrupted();
      return;
    }
    const [right, up] = [share(x), share(y)];
    const is = { ...one.is, ...this.#placed(one.place, right, up), pressure: known(pressure) };
    if (!same({ ...is }, { ...one.is })) {
      this.#are(this.#down.map((other) => (other === one ? { ...one, x: right, y: up, is } : other)));
      this.tell(this.options.onMove, { ...is });
      this.#follow(id);
    }
  }
  fingerUp(finger: number, speed: number | null = null): void {
    const one = this.#at(finger);
    if (one) {
      this.#are(this.#down.filter((other) => other !== one));
      const held = new Set(this.#down.map((other) => this.#faders[other.place]?.id));
      for (const fader of this.inFingers().filter((id) => !held.has(id))) {
        this.handGone(fader); // From now on it is what the app says
      }
      this.tellEnd(this.options.onEnd, { ...one.is, speed: known(speed) });
    }
  }
  lifted(finger: number): void {
    const one = this.#at(finger);
    this.fingerUp(finger);
    if (one && one.place >= 0 && one.place < this.stops() && this.usable() && this.takeDial(one.place, this.holds())) {
      this.onStage.moveDom(this.stopElement(one.place));
    }
  }
  override interrupted(): void {
    for (const { is } of this.#down) {
      this.fingerUp(is.finger);
    }
  }
  override keysLeft(): void {
    this.fingerUp(DIAL);
  }

  // --- The dial ---------------------------------------------------------------------------------------------------------------------------------------

  override holds(): boolean {
    return this.options.mode === "faders";
  }
  override heldDown(): boolean {
    return this.hasPads();
  }
  override pushed(down: boolean): void {
    this.fingerUp(DIAL);
    if (down) {
      this.#press(this.onStage.focusedStop());
    }
  }
  /** In the middle of a pad. */
  #press(stop: number): void {
    if (this.hasPads() && stop >= 0 && stop < this.stops()) {
      const { width, height } = this.#size();
      const box = this.#drawn(stop);
      this.fingerDown({ id: DIAL, x: (box.x + box.w / 2) / width, y: 1 - (box.y + box.h / 2) / height });
    }
  }
  override activate(stop: number): void {
    this.#press(stop);
    this.fingerUp(DIAL);
  }
  override turned(steps: number): void {
    const one = this.#faders[this.onStage.focusedStop()];
    if (one && this.options.mode === "faders") {
      this.put(this.onStage.focusedStop(), stepped(one.value, 0.01, steps));
    }
  }
  override arrow(arrow: "left" | "right" | "up" | "down"): number {
    return (this.held() ? arrow === "right" || arrow === "up" : arrow === "right" || arrow === "down") ? 1 : -1;
  }

  // --- For others --------------------------------------------------------------------------------------------------------------------------------------

  named(): string {
    return this.label() || this.onStage.word("surface");
  }
  padName(place: number): string {
    const one = this.#pads[place];
    const { middleC, flats } = this.options;
    return one?.label || (one && one.note >= 0 && one.note < NOTES ? noteText(this.onStage, one.note, middleC, flats) : this.onStage.word("pad_n", { n: place + 1 }));
  }
  faderName(place: number): string {
    return this.#faders[place]?.label || this.onStage.word("fader_n", { n: place + 1 });
  }
  faderText(place: number): string {
    return numberText((this.#faders[place]?.value ?? 0) * 100, 1, "%");
  }
  modeName(mode: Mode): string {
    return this.onStage.word(`surface_${mode}`);
  }
  partName(part: string): string {
    return this.onStage.word("label_and_part", { label: this.named(), part });
  }
  override describe(): Affordance[] {
    const id = this.id();
    const items = this.#pads.map((one, i) => ({ id: one.id, label: this.padName(i), chosen: one.lit }));
    const modes = this.#modes.map((one) => ({ id: one, label: this.modeName(one), chosen: one === this.options.mode }));
    return [
      ...(this.hasPads() ? [this.list({ items, itemsStart: 0, total: items.length, focused: this.onStage.stopOf(this) }, { label: this.named() })] : []),
      ...(this.options.mode === "faders" ? this.#faders : []).map((one, i) => this.range(one.value, 0, 1, 0.01, { id: `${id}-${one.id}`, label: this.partName(this.faderName(i)) })),
      this.list({ items: modes, itemsStart: 0, total: modes.length, focused: modes.findIndex((one) => one.chosen), sets: true }, { id: `${id}-mode`, label: this.partName(this.onStage.word("part_mode")) }),
    ];
  }
  override perform(which: string, operation: Operation): Result {
    const ending = which.slice(this.id().length);
    if (ending === "") {
      // Going to a pad is all that others can do: pressing one is an event, and they would be late
      if (operation.op !== "move" && operation.op !== "focus") {
        return "unsupported";
      }
      const now = this.onStage.stopOf(this);
      const to = movedTo(operation, now, this.stops());
      return typeof to !== "number" ? to : operation.op === "move" && to === now ? "no_effect" : this.lead(to);
    }
    if (ending === "-mode") {
      return this.#chooseMode(operation);
    }
    const at = this.#faders.findIndex((one) => ending === `-${one.id}`);
    const one = this.#faders[at];
    if (!one) {
      return "unknown";
    }
    if (operation.op === "nudge") {
      return this.put(at, stepped(one.value, 0.01, operation.delta)) ? "done" : "no_effect";
    }
    if (operation.op !== "set") {
      return "unsupported";
    }
    if (operation.option || operation.at !== undefined || typeof operation.value !== "number") {
      return "bad_arguments";
    }
    this.put(at, rounded(operation.value, 0.01));
    return "done";
  }
  #chooseMode(operation: Operation): Result {
    if (operation.op !== "select") {
      return operation.op === "move" || operation.op === "focus" ? "no_effect" : "unsupported";
    }
    const mode = operation.option === undefined ? this.options.mode : this.#modes.find((one) => one === operation.option);
    if (!mode) {
      return "unknown_option";
    }
    if (mode !== this.options.mode) {
      this.setMode(mode);
      this.tell(this.options.onMode, mode);
    }
    return "done";
  }
  reads(): string {
    const { onStage: stage } = this;
    const { mode } = this.options;
    const lit = this.#pads.flatMap((one, i) => (one.lit ? [this.padName(i)] : []));
    const value = stage.joined(
      this.modeName(mode),
      mode === "pads" ? stage.word("columns_and_rows", { columns: this.columns(), rows: this.rows() }) : "",
      lit.length ? stage.word("name_and_value", { name: stage.word("lit"), value: stage.joined(...lit) }) : "",
      ...(mode === "faders" ? this.#faders.map((_, i) => stage.word("name_and_value", { name: this.faderName(i), value: this.faderText(i) })) : []),
    );
    return stage.word("label_and_value", { label: this.named(), value });
  }
}

function XyzSurfaceView({ model }: ViewProps<XyzSurfaceModel>): ReactNode {
  const { label, tone, height } = model.options;
  const { onStage: stage } = model;
  const { tiny } = stage.metrics;
  const { skin } = stage;
  const ground = useGround();
  const width = useUnits(model);
  const mode = model.mode();
  const at = model.focusedStop();
  const says = at < 0 ? "" : model.hasPads() ? model.padName(at) : model.faderText(at);
  const looks = (color: string | null, lit: boolean) => {
    const look = cellLook(skin, ground, tone, color, lit, 1);
    return vars({ "--fill": look.fill, "--line": look.line, "--ink": look.ink });
  };
  const place = (i: number) => {
    const { x, y, w, h } = model.boxOf(i);
    const [all, high] = ["(100% + var(--gap))", "(100% + var(--gap))"];
    return { left: `calc(${+x.toFixed(5)} * ${all})`, top: `calc(${+y.toFixed(5)} * ${high})`, width: `calc(${+w.toFixed(5)} * ${all} - var(--gap))`, height: `calc(${+h.toFixed(5)} * ${high} - var(--gap))` };
  };
  return (
    <div {...rootProps(model)} className="arx-xyz" role="group" aria-label={model.reads()}>
      {label && <Head label={model.labelShown()} value={says} strong={model.looksHeld()} />}
      <span
        className="arx-xyz-in"
        data-arx-own=""
        data-arx-free={mode === "free" || undefined}
        data-arx-tone={tone}
        style={{ ...(height > 0 ? { height } : {}), ...(mode === "free" ? looks(null, false) : {}) }}
        ref={(element) => {
          model.surface = element;
          return () => {
            model.surface = null;
          };
        }}
        onMouseDown={(event) => event.preventDefault()} // The focus goes there once the finger is up
        onContextMenu={(event) => event.preventDefault()}
        {...useFingers(model)}
      >
        {model.hasPads() &&
          model.pads().map((one, i) => {
            const words = one.label || one.note >= 0 ? model.padName(i) : "";
            const wide = model.boxOf(i).w * width;
            return (
              <button
                key={one.id}
                type="button"
                className="arx-xyz-pad"
                ref={model.stopRef(i)}
                tabIndex={model.tabIndex(i)}
                disabled={!model.enabled()}
                aria-label={model.padName(i)}
                aria-description={one.lit ? stage.word("lit") : undefined}
                data-arx-mark={model.dialMark(i)}
                data-arx-lit={one.lit || undefined}
                data-arx-small={textWide(words, sizes.text.text) + 18 > wide || undefined}
                style={{ ...place(i), ...looks(one.color, one.lit) }}
                onClick={(event) => {
                  if (event.detail === 0) {
                    stage.click(model, i); // A screen reader's click has both ends at once
                  }
                }}
              >
                {words && !tiny && <span>{words}</span>}
              </button>
            );
          })}
        {mode === "faders" &&
          model.faders().map((one, i) => {
            const { cell, tone_mark } = skin.derived[ground];
            const color = one.color && !skin.one_bit ? one.color : tone_mark[tone];
            const over = skin.one_bit ? "#000000" : readable(skin.colors.background.on, mix(cell.off.fill, color, 70), 4.5);
            return (
              <span
                key={one.id}
                className="arx-xyz-fader"
                data-arx-mark={model.dialMark(i)}
                style={{ ...place(i), ...looks(null, false), ...vars({ "--at": one.value, "--level": skin.one_bit ? "#FFFFFF" : mix(cell.off.fill, color, 70), "--end": readable(color, cell.off.fill, 3), "--over": over }) }}
              >
                <span className="arx-xyz-level" />
                {!tiny && one.label && (
                  <span className="arx-xyz-name" aria-hidden="true" data-arx-over={one.value * 300 > SMALL_CAP + 12 || undefined}>
                    {one.label}
                  </span>
                )}
                <NativeRange
                  model={model}
                  stop={i}
                  tabIndex={model.tabIndex(i)}
                  label={model.partName(model.faderName(i))}
                  value={one.value}
                  min={0}
                  max={1}
                  step={0.01}
                  text={model.faderText(i)}
                  upright
                  onSet={(value) => model.put(i, rounded(value, 0.01))}
                />
              </span>
            );
          })}
        {model.touched().map(({ is, place: on, x, y }) => {
          const pad = model.hasPads() ? model.pads()[on] : undefined;
          const behind = cellLook(skin, ground, tone, pad?.color ?? null, pad?.lit ?? false, 1).fill;
          const color = skin.one_bit ? (pad?.lit ? "#000000" : "#FFFFFF") : readable(skin.derived[ground].focus, behind, 3);
          return <Press key={is.finger} x={x} y={y} pressure={is.pressure} color={color} ground={behind} bit={skin.one_bit} />;
        })}
      </span>
      <Changed model={model} />
    </div>
  );
}
export const XyzSurface = /* @__PURE__ */ define<XyzSurfaceOptions, XyzSurfaceHandle, XyzSurfaceModel>("xyz_surface", XyzSurfaceModel, XyzSurfaceView, defaults.xyz_surface, begins.xyz_surface);
