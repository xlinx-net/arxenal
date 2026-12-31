// Notes, scales, levels, tempo, bars, the values of MIDI, and the shapes of envelopes and waves. Nothing here needs React, the DOM or the rest of the kit, and
// nothing asks a clock. The rules are those of music and shapes in ../catalogue/cases. lvgl/src/music.cpp says where each formula is from.

export * from "./waves.ts";
export { Board } from "./board.ts";
export * as mpe from "./mpe.ts";

/** What the note with the number 60 is called: `c3` with Ableton Live, Logic Pro and Cubase, `c4` in scientific pitch notation. */
export type MiddleC = "c3" | "c4";
export const NOTES = 128;
/** Hz, of note 69. */
export const A4 = 440;

const around = (note: number) => ((note % 12) + 12) % 12;

// --- Notes --------------------------------------------------------------------------------------------------------------------------

/** In Hz. Half a note is 50 cents. */
export const frequency = (note: number, reference = A4): number => reference * 2 ** ((note - 69) / 12);
/** The other way. Null if that isn't above 0. */
export const noteAt = (hz: number, reference = A4): number | null => (hz > 0 && reference > 0 ? 69 + 12 * Math.log2(hz / reference) : null);
export const cents = (from: number, to: number): number | null => (from > 0 && to > 0 ? 1200 * Math.log2(to / from) : null);
/** The note that this is nearest to, and how many cents beside it. Null beyond the notes that there are. */
export function nearestNote(hz: number, reference = A4): { note: number; cents: number } | null {
  const at = noteAt(hz, reference);
  if (at === null || !Number.isFinite(at) || at < -0.5 || at >= NOTES - 0.5) {
    return null;
  }
  const note = Math.min(Math.max(Math.floor(at + 0.5), 0), NOTES - 1);
  return { note, cents: cents(frequency(note, reference), hz) ?? 0 };
}

const lowestOctave = (middle: MiddleC) => (middle === "c4" ? 1 : 2);
/** -2 for note 0 where note 60 is C3. */
export const octaveOf = (note: number, middle: MiddleC = "c3"): number => Math.floor(note / 12) - lowestOctave(middle);
/** It may be one that there isn't. */
export const noteOf = (inOctave: number, octave: number, middle: MiddleC = "c3"): number => (octave + lowestOctave(middle)) * 12 + inOctave;
/** From 0, which is C, to 11. */
export const inOctave = (note: number): number => around(note);
export const isBlack = (note: number): boolean => [1, 3, 6, 8, 10].includes(around(note));

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
/** Without its octave, always with these letters: what people read has words of its own. */
export const letterOf = (note: number, flats = false): string => (flats ? FLATS : SHARPS)[around(note)] ?? "";
/** "C#3", or "Db3". */
export const nameOf = (note: number, middle: MiddleC = "c3", flats = false): string => letterOf(note, flats) + octaveOf(note, middle);

const FROM_C: Readonly<Record<string, number>> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** "C#3", "db3", "F♯-1", "Cb4" and "61". Null for what isn't a note from 0 to 127. */
export function parseNote(text: string, middle: MiddleC = "c3"): number | null {
  const fits = (note: number) => (note >= 0 && note < NOTES ? note : null);
  if (/^\d{1,3}$/.test(text)) {
    return fits(Number(text));
  }
  const [, letter = "", sign = "", octave = ""] = /^([A-Ga-g])([#♯b♭]?)(-?\d{1,3})$/u.exec(text) ?? [];
  // Cb4 is the B below C4, so the octave is that of the letter
  return letter ? fits(noteOf(FROM_C[letter.toLowerCase()] ?? 0, Number(octave), middle) + (sign === "" ? 0 : sign === "#" || sign === "♯" ? 1 : -1)) : null;
}

// --- Scales -------------------------------------------------------------------------------------------------------------------------

/** Each with its notes from the root, in semitones. */
export const modes = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  melodic_minor: [0, 2, 3, 5, 7, 9, 11],
  major_pentatonic: [0, 2, 4, 7, 9],
  minor_pentatonic: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
  whole_tone: [0, 2, 4, 6, 8, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
} as const satisfies Readonly<Record<string, readonly number[]>>;
export type ModeId = keyof typeof modes;
export const modeIds = Object.keys(modes) as readonly ModeId[];

/** Whether a note is in it, in whichever octave. */
export const inScale = (note: number, root: number, mode: ModeId): boolean => (modes[mode] as readonly number[]).includes(around(note - root));
/** From 0, which is C, to 11, in their order. */
export const notesOf = (root: number, mode: ModeId): number[] => Array.from({ length: 12 }, (_, note) => note).filter((note) => inScale(note, root, mode));

// --- Levels -------------------------------------------------------------------------------------------------------------------------

/** Of an amplitude. 0 is minus infinity. */
export const decibels = (gain: number): number => (gain > 0 ? 20 * Math.log10(gain) : Number.NEGATIVE_INFINITY);
export const gain = (level: number): number => 10 ** (level / 20);

// --- Time ---------------------------------------------------------------------------------------------------------------------------

/** Of a note: `part` of a whole one, so 4 is a quarter. */
export interface NoteLength {
  part: number;
  dots?: number;
  triplet?: boolean;
}
/** How many quarters that is. A dot adds half of the note, and each one after it half of what the last added. A triplet is three in the time of two. */
export const quarters = ({ part, dots = 0, triplet = false }: NoteLength): number => (4 / Math.max(1, part)) * (2 - 0.5 ** Math.min(Math.max(dots, 0), 10)) * (triplet ? 2 / 3 : 1);
/** `tempo`: quarters in a minute. */
export const msOf = (length: number, tempo: number): number => (tempo > 0 ? (length * 60000) / tempo : 0);
export const quartersOf = (ms: number, tempo: number): number => (ms * Math.max(0, tempo)) / 60000;

/** 6 and 8 for 6/8. Its beat is the note below the line. */
export interface Signature {
  beats: number;
  unit: number;
}
/** Bars and beats from 1, ticks from 0. The bar before the first is 0. */
export interface Place {
  bar: number;
  beat: number;
  tick: number;
}
/** Ticks in a quarter, if nobody says it. */
export const RESOLUTION = 480;
const FOUR: Signature = { beats: 4, unit: 4 };
export const ticksInBeat = ({ unit }: Signature = FOUR, resolution = RESOLUTION): number => Math.max(1, Math.trunc((Math.max(1, resolution) * 4) / Math.max(1, unit)));
export function placeOf(ticks: number, signature: Signature = FOUR, resolution = RESOLUTION): Place {
  const beat = ticksInBeat(signature, resolution);
  const bar = beat * Math.max(1, signature.beats);
  const bars = Math.floor(ticks / bar);
  const rest = ticks - bars * bar;
  return { bar: bars + 1, beat: Math.floor(rest / beat) + 1, tick: rest % beat };
}
export const ticksOf = ({ bar, beat, tick }: Place, signature: Signature = FOUR, resolution = RESOLUTION): number =>
  ((bar - 1) * Math.max(1, signature.beats) + beat - 1) * ticksInBeat(signature, resolution) + tick;
/** "3.2.120". */
export const placeText = ({ bar, beat, tick }: Place, ticks = true): string => `${bar}.${beat}${ticks ? `.${tick}` : ""}`;
export const msOfTicks = (ticks: number, tempo: number, resolution = RESOLUTION): number => msOf(ticks / Math.max(1, resolution), tempo);

/** A tempo from taps. Here time is the subject, and who calls says when each was: it asks no clock. */
export class Taps {
  /** Taps that count: the last ones. */
  static readonly most = 8;
  /** ms. After a longer one it begins anew, so 30 is the slowest. */
  static readonly pause = 2000;
  #at: number[] = [];

  /** The tempo from the second tap on: the mean of the time between them, so that one that is a little off counts little. */
  tap(ms: number): number | null {
    const last = this.#at.at(-1);
    if (last !== undefined && (ms <= last || ms - last > Taps.pause)) {
      this.#at = [];
    }
    this.#at = [...this.#at, ms].slice(-Taps.most);
    return this.#at.length < 2 ? null : (60000 * (this.#at.length - 1)) / (ms - (this.#at[0] ?? ms));
  }
  forget(): void {
    this.#at = [];
  }
}

// --- Values of MIDI, by how many bits they have: 7, 14, 16 or 32 -------------------------------------------------------------------

/**
 * To more bits or to fewer, by the MIDI Association's own way (M2-115-U, Min-Center-Max): the lowest, the middle and the highest stay what they are. For
 * controllers, velocity, pressure and pitch bend, not for registered controllers from 0 to 31, which are only shifted.
 */
export function scaled(value: number, from: number, to: number): number {
  const more = to - from;
  // In whole numbers of any size, as JavaScript's shifts end at 32 bits with a sign
  const is = BigInt(Math.max(0, Math.trunc(value)));
  if (from < 1 || to > 32 || more === 0) {
    return value;
  }
  if (more < 0) {
    return Number(is >> BigInt(-more));
  }
  if (from === 1) {
    return is ? 2 ** to - 1 : 0; // On is all of it
  }
  let all = is << BigInt(more);
  if (is <= 1n << BigInt(from - 1)) {
    return Number(all);
  }
  const repeated = from - 1; // All but the highest bit fill what is below, again and again
  let rest = is & ((1n << BigInt(repeated)) - 1n);
  rest = more > repeated ? rest << BigInt(more - repeated) : rest >> BigInt(repeated - more);
  for (; rest; rest >>= BigInt(repeated)) {
    all |= rest;
  }
  return Number(all);
}
