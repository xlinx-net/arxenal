// A range whose steps don't all lie as far from each other, such as 20 Hz to 20 kHz: whole steps, and the value that each has. Nothing here needs React, the
// DOM or the rest of the kit. ../catalogue/cases/scales.json holds it, and who else goes by the same steps.

/** Straight between points that say themselves where they are: `at` is a share of the way, from 0 to 1. */
export interface ScalePoint {
  at: number;
  value: number;
}
/**
 * `even`: as far from one to the next everywhere. `log`: ten times as much is as far everywhere, only with a lowest value above 0. Points rise in both, the
 * first is at 0 and the last at 1, and their values are the two ends.
 */
export type RangeScale = "even" | "log" | readonly ScalePoint[];

/** If nobody says how many. */
export const STEPS = 200;
export const MOST_STEPS = 1_000_000;

/** For one range. Its ends are those of its points, if it has any. */
export interface FittedScale {
  readonly scale: RangeScale;
  readonly min: number;
  readonly max: number;
}

/** Whether a range from `min` to `max` can have it. */
export function isScale(scale: RangeScale, min: number, max: number): boolean {
  if (typeof scale === "string") {
    return max > min && (scale === "even" || (scale === "log" && min > 0));
  }
  return (
    Array.isArray(scale) &&
    scale.length > 1 &&
    scale[0]?.at === 0 &&
    scale.at(-1)?.at === 1 &&
    scale.every((one: ScalePoint, i: number) => Number.isFinite(one.at) && Number.isFinite(one.value) && (i === 0 || (one.at > (scale[i - 1]?.at ?? 0) && one.value > (scale[i - 1]?.value ?? 0))))
  );
}

/** For this range. What can't be is even. */
export function fitted(scale: RangeScale, min: number, max: number): FittedScale {
  if (typeof scale !== "string" && isScale(scale, min, max)) {
    return { scale, min: scale[0]?.value ?? min, max: scale.at(-1)?.value ?? max };
  }
  const low = Number.isFinite(min) ? min : 0;
  const high = Number.isFinite(max) && max > low ? max : low;
  return { scale: scale === "log" && low > 0 ? "log" : "even", min: low, max: high };
}

/** The two points around a place, by their shares or by their values. */
function around(points: readonly ScalePoint[], by: "at" | "value", place: number): readonly [ScalePoint, ScalePoint] {
  const next = Math.max(1, points.findIndex((one, i) => i > 0 && place <= one[by]));
  return [points[next - 1] as ScalePoint, points[next] as ScalePoint];
}

/** How far on the way a value is, from 0 to 1. */
export function shareOf({ scale, min, max }: FittedScale, value: number): number {
  if (!(max > min) || Number.isNaN(value)) {
    return 0;
  }
  const inside = Math.min(Math.max(value, min), max);
  if (scale === "log") {
    return Math.log(inside / min) / Math.log(max / min);
  }
  if (scale === "even") {
    return (inside - min) / (max - min);
  }
  const [before, after] = around(scale, "value", inside);
  return before.at + ((after.at - before.at) * (inside - before.value)) / (after.value - before.value);
}

/** The value there, from 0 to 1 of the way. */
export function valueOf({ scale, min, max }: FittedScale, share: number): number {
  if (!(share > 0) || share >= 1) {
    return share >= 1 ? max : min;
  }
  if (scale === "log") {
    return min * (max / min) ** share;
  }
  if (scale === "even") {
    return min + (max - min) * share;
  }
  const [before, after] = around(scale, "at", share);
  return before.value + ((after.value - before.value) * (share - before.at)) / (after.at - before.at);
}

/** The step nearest to a share of the way. In the middle between two it is the lower one, also where nobody can write that middle exactly. */
export const stepAt = (steps: number, share: number): number => (Number.isNaN(share) ? 0 : Math.max(0, Math.ceil(Math.min(Math.max(share, 0), 1) * Math.max(0, steps) - 0.5 - 1e-5)));

/** The value of a step, from 0 to `steps`. It has nine digits, as many as the original's 32 bits take to be told from their neighbours. */
export function valueAt(scale: FittedScale, steps: number, at: number): number {
  const value = valueOf(scale, steps > 0 ? Math.min(Math.max(at, 0), steps) / steps : 0);
  // Where it goes through 0 it is that, and not what is left over from adding
  return Math.abs(value) < (scale.max - scale.min) * 1e-9 || Number.isInteger(value) ? Math.round(value) || 0 : Number(value.toPrecision(9));
}

/** The step nearest to a value, on the way. What is beyond an end is that end. */
export const atOf = (scale: FittedScale, steps: number, value: number): number => stepAt(steps, shareOf(scale, value));

/** So many steps on, as far as there are any. */
export const nudged = (steps: number, at: number, by: number): number => Math.min(Math.max(at + by, 0), Math.max(0, steps));

/**
 * How many digits a value needs behind the point so that it can be told from that of the next step: 20.7 Hz, but 8148 Hz. For a scale the
 * same number of digits everywhere would be too many at one end or too few at the other.
 */
export function digitsAt(scale: FittedScale, steps: number, value: number): number {
  const at = atOf(scale, steps, value);
  return digitsFor(valueAt(scale, steps, at < steps ? at + 1 : at - 1) - valueAt(scale, steps, at));
}
/** So many that two numbers which are that far apart can be told from each other. At most six. */
export function digitsFor(apart: number): number {
  let digits = 0;
  while (digits < 6 && 10 ** -digits > Math.abs(apart) * (1 + 1e-6)) {
    digits++;
  }
  return digits;
}

/** For loudness in dB, with more room near 0 than far below: 0 dB is at four fifths of the way from -60 to 6. The kit's own, as every maker has another one. */
export function levelScale(min: number, max: number): ScalePoint[] {
  const points = [
    [0, -60],
    [0.2, -30],
    [0.55, -10],
    [0.8, 0],
    [1, 6],
  ] as const;
  const share = (value: number) => {
    const next = Math.max(1, points.findIndex(([, level], i) => i > 0 && (value <= level || i === points.length - 1)));
    const [[at, low], [to, high]] = [points[next - 1] ?? points[0], points[next] ?? points[4]];
    return at + ((value - low) * (to - at)) / (high - low);
  };
  const [from, to] = [share(min), share(max)];
  return [{ at: 0, value: min }, ...points.filter(([, value]) => value > min && value < max).map(([at, value]) => ({ at: Number(((at - from) / (to - from)).toPrecision(9)), value })), { at: 1, value: max }];
}
