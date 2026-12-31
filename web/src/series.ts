// Values over time as numbers. Nothing here needs React, the DOM or the rest of the kit. The rules are those of ../catalogue/cases/series.json.
import { clamp, tidy } from "./core/text.ts";

/** A value, or a hole: nobody knew it then. What isn't a number is one too. */
export type Maybe = number | null | undefined;
export const isKnown = (value: Maybe): value is number => typeof value === "number" && Number.isFinite(value);

/** What there is to say about all of them. */
export interface Summary {
  /** Of those that somebody knew, as are the next three. */
  count: number;
  low: number;
  high: number;
  last: number;
  holes: number;
  /** So nobody knows it now. */
  endsInAHole: boolean;
}
export function summaryOf(values: readonly Maybe[]): Summary {
  let [count, low, high, last] = [0, 0, 0, 0];
  for (const value of values) {
    if (isKnown(value)) {
      [low, high, last] = count ? [Math.min(low, value), Math.max(high, value), value] : [value, value, value];
      count++;
    }
  }
  return { count, low, high, last, holes: values.length - count, endsInAHole: values.length > 0 && !isKnown(values.at(-1)) };
}

/** So many of the smallest steps of its values a line spans at least, if somebody says how large one is. */
export const LEAST_STEPS = 10;
/**
 * From where to where a line goes that fills its height. With the smallest step that is never less than ten of these, around the middle of what is known: 21.0 to 21.1 in steps of
 * 0.1 is nearly flat, and 15 to 25 isn't. Without one it is as the values are.
 */
export function spanOf(values: readonly Maybe[], leastStep: Maybe): { low: number; high: number } {
  const { count, low, high } = summaryOf(values);
  const half = isKnown(leastStep) && leastStep > 0 && count ? (leastStep * LEAST_STEPS) / 2 : 0;
  if (high - low >= 2 * half) {
    return { low, high };
  }
  const middle = (low + high) / 2;
  return { low: tidy(middle - half), high: tidy(middle + half) };
}

/** What a line is drawn through, from one hole to the next: the numbers of the first and the last value. One alone is a dot. */
export interface Piece {
  from: number;
  to: number;
}
export function piecesOf(values: readonly Maybe[]): Piece[] {
  const all: Piece[] = [];
  let open: Piece | null = null;
  for (const [i, value] of values.entries()) {
    if (!isKnown(value)) {
      open = null;
    } else if (open) {
      open.to = i;
    } else {
      open = { from: i, to: i };
      all.push(open);
    }
  }
  return all;
}

/** The number of the first value that is drawn where there is so much room and each has so much of its own. The newest that fit: none are left out in between, and none become one. */
export const newest = (count: number, room: number, each: number): number => Math.max(0, count - Math.floor(Math.max(0, room) / Math.max(1, each)));

/** How the lines of one chart are told apart without their colours, in their order. After the last of them it begins again. */
export interface LineStroke {
  /** So much line, so much of nothing, and so on, in units. None: without a break. */
  lengths: readonly number[];
  /** In pixels on a tiny screen. */
  tiny: readonly number[];
  /** Where one of its points stands alone, and on the point that the chart is on. */
  dot: "disc" | "square" | "triangle" | "ring";
}
export const strokes: readonly LineStroke[] = [
  { lengths: [], tiny: [], dot: "disc" },
  { lengths: [16, 10, 16, 10], tiny: [4, 2, 4, 2], dot: "square" },
  { lengths: [2, 9, 2, 9], tiny: [1, 2, 1, 2], dot: "triangle" },
  { lengths: [18, 8, 2, 8], tiny: [5, 2, 1, 2], dot: "ring" },
];
export const strokeOf = (line: number): LineStroke => strokes[line % strokes.length] as LineStroke;

/** The ends of a scale, and how far it is from one of its lines to the next. */
export interface Scale {
  low: number;
  high: number;
  step: number;
}
/** Round numbers around the values, with the smallest round step that takes no more than `most`. `fromZero`: 0 is on it, too. */
export function scaleOf(values: readonly Maybe[], fromZero: boolean, most: number): Scale {
  const all = summaryOf(values);
  if (!all.count) {
    return { low: 0, high: 1, step: 1 };
  }
  let low = fromZero ? Math.min(0, all.low) : all.low;
  let high = fromZero ? Math.max(0, all.high) : all.high;
  const steps = Math.max(2, most); // From below 0 to above it takes two
  if (low === high) {
    const by = low === 0 ? 1 : 10 ** Math.floor(Math.log10(Math.abs(low)) + 1e-9);
    low -= fromZero ? 0 : by;
    high += by;
  }
  for (let power = 10 ** (Math.floor(Math.log10((high - low) / steps)) - 1); ; power *= 10) {
    for (const times of [1, 2, 5]) {
      const step = times * power;
      const first = Math.floor(low / step + 1e-6) * step;
      const last = Math.ceil(high / step - 1e-6) * step;
      if (Math.round((last - first) / step) <= steps) {
        const round = (value: number) => Number(value.toPrecision(7)); // Not -0
        return { low: round(first), high: round(last), step: round(step) };
      }
    }
  }
}

/** How far a value is from the one end to the other, from 0 to 1. */
export const shareOf = (value: number, low: number, high: number): number => (high > low && Number.isFinite(value) ? clamp(0, (value - low) / (high - low), 1) : 0);

/** Which of so many points, at equal distances, is nearest to a place from 0 to 1. */
export const nearest = (share: number, count: number): number => (count < 2 || !Number.isFinite(share) ? 0 : clamp(0, Math.round(share * (count - 1)), count - 1));
