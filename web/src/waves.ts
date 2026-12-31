// What envelopes and waves look like, as numbers. Nothing here needs React, the DOM or the rest of the kit. The rules are those of ../catalogue/cases/shapes.json.
import { clamp, numberText } from "./core/text.ts";

/** One stage of an envelope: it goes from the level before it to its own. */
export interface StageShape {
  /** ms. Null: it lasts as long as the note is held. */
  readonly time?: number | null;
  /** In place of that: how far it is on its way from the shortest to the longest, from 0 to 1. With both this counts. */
  readonly place?: number | null;
  /** Where it ends, from 0 to 1. Null: at that of the next one that has one, as a decay ends at the sustain. */
  readonly level?: number | null;
  /** 0 is straight, up to 1 quick at first and then slower, and down to -1 the other way. */
  readonly curve?: number;
}
const isNumber = (value: number | null | undefined): value is number => typeof value === "number" && Number.isFinite(value);

/** Where a stage ends, wherever that comes from. */
export function levelOf(stages: readonly StageShape[], index: number): number {
  return clamp(0, stages.slice(Math.max(0, index)).map((one) => one.level).find(isNumber) ?? 0, 1);
}
/** How far it is on its way to its level after this share of its time, as a capacitor is charged. */
export function bend(share: number, curve: number): number {
  const at = clamp(0, share, 1);
  const k = 6 * clamp(-1, curve, 1);
  return Math.abs(k) < 1e-3 ? at : (1 - Math.exp(-k * at)) / (1 - Math.exp(-k));
}

/** What one stage has of the picture, in shares of it: to the right and upwards. */
export interface StageSpan {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}
/** What a stage with a time takes at least of its room, and what one takes that lasts, so that there are never two handles at one place. */
export const LEAST = 0.15;
export const HELD = 1;
/** It is as long as the note is held. */
export const lasts = ({ time, place }: StageShape): boolean => !isNumber(place) && !isNumber(time);
const roomOf = (stages: readonly StageShape[]) => {
  const timed = stages.filter((one) => !lasts(one)).length;
  return 1 / Math.max(1e-6, timed + HELD * (stages.length - timed));
};
/** `share`: how far on its way a time is, of this stage. */
export function pictureOf(stages: readonly StageShape[], share: (ms: number, stage: number) => number): StageSpan[] {
  const room = roomOf(stages);
  let [x, y] = [0, 0];
  return stages.map((one, i) => {
    const far = isNumber(one.place) ? clamp(0, one.place, 1) : isNumber(one.time) ? share(one.time, i) : null;
    const wide = room * (far === null ? HELD : LEAST + (1 - LEAST) * far);
    const to = levelOf(stages, i);
    const span = { fromX: x, fromY: far === null ? to : y, toX: x + wide, toY: to }; // What lasts is on its level all the time
    [x, y] = [x + wide, to];
    return span;
  });
}
/** The other way: where on the way of its time a stage is that is so wide. */
export const timeShare = (width: number, stages: readonly StageShape[]): number => clamp(0, (width / roomOf(stages) - LEAST) / (1 - LEAST), 1);

/** As short as a length of time can be said: "8.6 ms", "398 ms", "1.20 s". */
export const timeText = (ms: number): string => (ms < 9.95 ? numberText(ms, 0.1, "ms") : ms < 999.5 ? numberText(ms, 1, "ms") : numberText(ms / 1000, ms < 9995 ? 0.01 : 0.1, "s"));
export const hzText = (hz: number): string => (hz < 999.5 ? numberText(hz, 1, "Hz") : numberText(hz / 1000, 0.1, "kHz"));

// --- One turn of a wave -------------------------------------------------------------------------------------------------------------

export type WaveShape = "none" | "sine" | "triangle" | "saw" | "saw_down" | "square";

/** From -1 to 1. `phase` in turns: 1.25 is as 0.25. */
export function waveAt(shape: WaveShape, phase: number): number {
  const t = phase - Math.floor(phase);
  switch (shape) {
    case "sine":
      return Math.sin(t * 2 * Math.PI);
    case "triangle":
      return t < 0.25 ? 4 * t : t < 0.75 ? 2 - 4 * t : 4 * t - 4;
    case "saw":
      return 2 * t - 1;
    case "saw_down":
      return 1 - 2 * t;
    case "square":
      return t < 0.5 ? 1 : -1;
    default:
      return 0;
  }
}
export const samplesOf = (shape: WaveShape, count: number, turns = 1): number[] => Array.from({ length: count }, (_, i) => waveAt(shape, (turns * i) / count));

/** The lowest and the highest in a part of a picture. */
export interface Column {
  low: number;
  high: number;
}
/** Between two places, both in samples: 1.5 is in the middle between the second and the third. */
export function columnOf(samples: readonly number[], from: number, to: number): Column {
  if (!samples.length) {
    return { low: 0, high: 0 };
  }
  const sample = (i: number) => (isNumber(samples[i]) ? (samples[i] as number) : 0);
  const last = samples.length - 1;
  const begin = clamp(0, from, last);
  const end = clamp(begin, to, last);
  const between = (place: number) => {
    const before = Math.floor(place);
    return sample(before) + (sample(Math.min(last, before + 1)) - sample(before)) * (place - before);
  };
  let [low, high] = [Math.min(between(begin), between(end)), Math.max(between(begin), between(end))];
  for (let i = Math.ceil(begin); i <= end; i++) {
    low = Math.min(low, sample(i));
    high = Math.max(high, sample(i));
  }
  return { low, high };
}
/** Of as many columns between two shares of all samples. So no peak is lost, however many samples there are. */
export function columnsOf(samples: readonly number[], from: number, to: number, count: number): Column[] {
  if (!samples.length || count < 1) {
    return [];
  }
  const last = samples.length - 1;
  const [begin, end] = [clamp(0, from, 1) * last, clamp(0, to, 1) * last];
  return Array.from({ length: Math.trunc(count) }, (_, i) => columnOf(samples, begin + ((end - begin) * i) / count, begin + ((end - begin) * (i + 1)) / count));
}

/** The frequency of a level. `even`: they are as many Hz from each other, as a Fourier transform has them. Otherwise as many times. */
export function hzOf(level: number, count: number, even: boolean, low: number, high: number): number {
  const share = count > 1 ? level / (count - 1) : 0;
  return even || low <= 0 ? low + (high - low) * share : low * (high / low) ** share;
}
/** Levels as they are drawn, so that ten times as much is as far everywhere. */
export function spectrumOf(levels: readonly number[], even: boolean, low: number, high: number, count: number): Column[] {
  if (!even || low <= 0 || high <= low) {
    return columnsOf(levels, 0, 1, count);
  }
  const times = high / low;
  const place = (share: number) => ((times ** share - 1) / (times - 1)) * (levels.length - 1);
  return levels.length ? Array.from({ length: Math.trunc(count) }, (_, i) => columnOf(levels, place(i / count), place((i + 1) / count))) : [];
}
/** The first that is at or above this after one below. 0 if there is none. */
export const firstRise = (samples: readonly number[], through: number): number => Math.max(0, samples.findIndex((value, i) => i > 0 && (samples[i - 1] ?? 0) < through && value >= through));
