// What sensors measure, as numbers and text: units, what a value counts as, how it changes, and what follows from it. Nothing here needs React, the DOM or
// the rest of the kit, and nothing asks a sensor or a clock. The rules are those of measures, air, motion, places and clocks in ../catalogue/cases.
import { numberText, rounded, tidy, unitAfter } from "./core/text.ts";
import { quantities } from "./generated/measures.ts";

export { quantities, zones } from "./generated/measures.ts";
export { rounded } from "./core/text.ts";

/** The number, or null if it isn't one, such as NaN from a sensor that has nothing to say. Null is not known, and never 0. */
export const known = (value: number | null | undefined): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);

// --- Units, and how a value is written ---------------------------------------------------------------------------------------------

export type Quantity = keyof typeof quantities;
export interface MeasureUnit {
  readonly id: string;
  /** Never translated. */
  readonly label: string;
  readonly factor: number;
  readonly offset: number;
  /** How exact it is written if nobody says it. */
  readonly step: number;
}
/** The first is the one that values come in. */
export const unitsOf = (quantity: Quantity): readonly MeasureUnit[] => quantities[quantity];
/** The one with this id, or the first. */
export const unitOf = (quantity: Quantity, id = ""): MeasureUnit => {
  const all = unitsOf(quantity);
  return all.find((one) => one.id === id) ?? (all[0] as MeasureUnit);
};

/** With as many bits as the original has, or a value between two steps would be written otherwise here. */
const short = Math.fround;

/** From the first unit. */
export const shown = (value: number, { factor, offset }: MeasureUnit): number => short((short(value) - short(offset)) / short(factor || 1));

/** A value of the first unit in this one, to this step of it. 0 is that of the unit. */
export function written(value: number, unit: MeasureUnit, step = 0, withUnit = true): string {
  const each = step > 0 ? step : unit.step;
  const text = numberText(rounded(shown(value, unit), each), each);
  return withUnit ? text + unitAfter(unit.label) : text;
}

// --- What it counts as, and how it changes ------------------------------------------------------------------------------------------

/** A part of a scale. `from` is in it, and `to` isn't. */
export interface Span {
  from?: number;
  to?: number;
}
/** The number of the one that the value is in, or -1 between two. What is beyond all of them belongs to the lowest or the highest. */
export function among(spans: readonly Span[], value: number): number {
  if (!Number.isFinite(value) || !spans.length) {
    return -1;
  }
  const from = spans.map((one) => one.from ?? 0);
  const to = spans.map((one) => one.to ?? 0);
  const inside = spans.findIndex((_, i) => value >= (from[i] ?? 0) && value < (to[i] ?? 0));
  if (inside >= 0) {
    return inside;
  }
  const [lowest, highest] = [Math.min(...from), Math.max(...to)];
  return value < lowest ? from.indexOf(lowest) : value >= highest ? to.indexOf(highest) : -1;
}

export interface MeasureSample {
  /** Seconds since anything, the same for all. */
  at: number;
  value: number;
}
/**
 * How much it changed in so many seconds, up to the last of the samples. They come in order, and the value back then is taken from the two around
 * that time. null if they don't go back that far, or aren't in order: that is never guessed.
 */
export function change(samples: readonly MeasureSample[], seconds: number): number | null {
  const last = samples.at(-1);
  if (samples.length < 2 || !last || !(seconds > 0) || samples.some(({ at, value }, i) => !Number.isFinite(value) || !Number.isFinite(at) || (i > 0 && at <= (samples[i - 1]?.at ?? at)))) {
    return null;
  }
  const then = last.at - seconds;
  const index = samples.findLastIndex((one) => one.at <= then);
  const [before, after] = [samples[index], samples[index + 1]];
  if (!before || !after) {
    return null;
  }
  return tidy(last.value - (before.value + ((after.value - before.value) * (then - before.at)) / (after.at - before.at)));
}

const LENGTHS = [
  ["days", 86400],
  ["hours", 3600],
  ["minutes", 60],
  ["seconds", 1],
] as const;
/** By the largest unit that it has, as in "2 minutes ago". null: it is just now. */
export function ageOf(seconds: number): { unit: (typeof LENGTHS)[number][0]; n: number } | null {
  const found = LENGTHS.find(([, length]) => seconds >= length);
  return found ? { unit: found[0], n: Math.trunc(seconds / found[1]) } : null;
}

// --- Air ---------------------------------------------------------------------------------------------------------------------------

/** hPa at sea level in the standard atmosphere. */
export const STANDARD = 1013.25;
/** Its sea level, and what it says of its lowest layer: ISO 2533, and the same in the U.S. Standard Atmosphere of 1976. */
const KELVIN = 288.15;
const LAPSE = 0.0065;
const POWER = (9.80665 * 0.0289644) / (8.31432 * LAPSE);
const LOWEST = -610;
const HIGHEST = 11000;

/** Metres where this pressure is, if it is `reference` at sea level. As every altimeter it takes the air for standard air. null beyond its lowest layer. */
export function altitude(pressure: number, reference = STANDARD): number | null {
  if (!(pressure > 0) || !(reference > 0) || !Number.isFinite(pressure) || !Number.isFinite(reference)) {
    return null;
  }
  const high = (KELVIN / LAPSE) * (1 - (pressure / reference) ** (1 / POWER));
  return high >= LOWEST - 0.5 && high <= HIGHEST + 0.5 ? high : null;
}
const shareAt = (high: number): number | null => (high >= LOWEST && high <= HIGHEST ? (1 - (LAPSE * high) / KELVIN) ** POWER : null);
/** hPa so many metres up. */
export function pressureAt(high: number, reference = STANDARD): number | null {
  const share = shareAt(high);
  return share !== null && reference > 0 && Number.isFinite(reference) ? reference * share : null;
}
/** What it would be at sea level, if it is this pressure so many metres up. What an altimeter is set to so that it shows that height. */
export function atSeaLevel(pressure: number, high: number): number | null {
  const share = shareAt(high);
  return share !== null && pressure > 0 && Number.isFinite(pressure) ? pressure / share : null;
}

/** °C, from °C and percent. Magnus' formula with the coefficients of Alduchov and Eskridge (1996), from -40 to 50 °C and above 0 percent. */
export function dewPoint(temperature: number, humidity: number): number | null {
  if (!(temperature >= -40 && temperature <= 50) || !(humidity > 0 && humidity <= 100)) {
    return null;
  }
  const [a, b] = [17.625, 243.04];
  const part = Math.log(humidity / 100) + (a * temperature) / (b + temperature);
  return (b * part) / (a - part);
}
/**
 * How hot it feels, in °C: the heat index of the U.S. National Weather Service, all of it. Its simple formula where it isn't that hot, else the regression
 * of Rothfusz (1990), with what the service takes off in dry air and adds in humid air that isn't very hot. From 10 °C to 48.9 °C.
 */
export function heatIndex(temperature: number, humidity: number): number | null {
  const t = (temperature * 9) / 5 + 32;
  const r = humidity;
  if (!(t >= 49.99 && t <= 120.01) || !(r >= 0 && r <= 100)) {
    return null;
  }
  const simple = (0.5 * (t + 61 + (t - 68) * 1.2 + r * 0.094) + t) / 2;
  if (simple < 80) {
    return ((simple - 32) * 5) / 9;
  }
  const hot =
    -42.379 + 2.04901523 * t + 10.14333127 * r - 0.22475541 * t * r - 0.00683783 * t * t - 0.05481717 * r * r + 0.00122874 * t * t * r + 0.00085282 * t * r * r - 0.00000199 * t * t * r * r;
  const unsure = 0.01; // 80 °F as °C isn't quite 80 °F any more
  const dry = r < 13 && t >= 80 - unsure && t <= 112 + unsure ? ((13 - r) / 4) * Math.sqrt(Math.max(0, 17 - Math.abs(t - 95)) / 17) : 0;
  const humid = r > 85 && t >= 80 - unsure && t <= 87 ? ((r - 85) / 10) * ((87 - t) / 5) : 0;
  return ((hot - dry + humid - 32) * 5) / 9;
}
/** How cold it feels, in °C, with the wind in m/s: the index of the weather services of Canada and the U.S. (2001), up to 10 °C and from 4.8 km/h on. */
export function windChill(temperature: number, wind: number): number | null {
  const v = wind * 3.6;
  if (!(temperature <= 10 && temperature >= -60) || !(v > 4.8 && v < 200)) {
    return null;
  }
  const power = v ** 0.16;
  return 13.12 + 0.6215 * temperature - 11.37 * power + 0.3965 * temperature * power;
}

// --- How something lies, and where it points -------------------------------------------------------------------------------------------

/**
 * What an accelerometer or a magnetometer says. x goes forward, or to the upper edge of a screen, y to the right, and z down, out of its back. Lying still
 * and flat an accelerometer says 1 g on z. One that is mounted another way, or says the opposite, has to be turned to that first.
 */
export type Three = readonly [x: number, y: number, z: number];
/** Degrees. */
export interface Tilt {
  /** Its front, or its upper edge, is so much higher. From -90 to 90. */
  pitch: number;
  /** Its right side is so much lower. From -180 to 180. */
  roll: number;
}
const DEGREES = 180 / Math.PI;

export const magnitude = (of: Three): number => Math.hypot(...of);

function anglesOf(gravity: Three): { roll: number; pitch: number } | null {
  const all = magnitude(gravity);
  if (!Number.isFinite(all) || all < 1e-6) {
    return null;
  }
  const [x, y, z] = gravity;
  const roll = Math.hypot(y, z) < 1e-6 * all ? 0 : Math.atan2(y, z); // Straight up or down there is no left and right
  return { roll, pitch: Math.atan2(-x, y * Math.sin(roll) + z * Math.cos(roll)) };
}
/** From gravity, in any unit. Right only while nothing else moves it. Freescale AN4248, equations 13 and 15. */
export function tiltOf(gravity: Three): Tilt | null {
  const angles = anglesOf(gravity);
  return angles && { pitch: angles.pitch * DEGREES + 0, roll: angles.roll * DEGREES + 0 };
}
/** How far it is from lying flat, whichever way. */
export const offLevel = ({ pitch, roll }: Tilt): number => Math.acos(Math.max(-1, Math.min(1, Math.cos(pitch / DEGREES) * Math.cos(roll / DEGREES)))) * DEGREES;
/**
 * Where its front points, clockwise from magnetic north, however it is tilted: Freescale AN4248, equation 22. null near a magnetic pole, or without a field.
 * The magnet's own offset has to be taken away before.
 */
export function headingOf(gravity: Three, field: Three): number | null {
  const angles = anglesOf(gravity);
  const all = magnitude(field);
  if (!angles || !Number.isFinite(all)) {
    return null;
  }
  const { roll, pitch } = angles;
  const [x, y, z] = field;
  const right = z * Math.sin(roll) - y * Math.cos(roll);
  const front = x * Math.cos(pitch) + (y * Math.sin(roll) + z * Math.cos(roll)) * Math.sin(pitch);
  return Math.hypot(right, front) <= 1e-3 * all ? null : bearing(Math.atan2(right, front) * DEGREES);
}

/** From 0 to 360, without 360 itself. */
export function bearing(degrees: number): number {
  const all = Number.isFinite(degrees) ? ((degrees % 360) + 360) % 360 : 0;
  return short(all) >= 360 || all === 0 ? 0 : all;
}
/** The shorter way: to the right if it is more than 0. The opposite is 180. */
export function turn(from: number, to: number): number {
  const all = bearing(to - from);
  return all > 180 ? all - 360 : all;
}
/** Which of the 4, 8 or 16 points of the compass is nearest, by its number among the 16: 0 is north, 4 east. From the middle between two to the next one. */
export function pointOf(degrees: number, points = 8): number {
  const count = points === 4 || points === 16 ? points : 8;
  return (Math.floor((bearing(degrees) * count) / 360 + 0.5) % count) * (16 / count);
}

// --- Places ----------------------------------------------------------------------------------------------------------------------------

/** 52.51630°, or 52° 30.978' as on charts, or 52° 30' 58.7" as on maps. */
export type PlaceForm = "decimal" | "minutes" | "seconds";
export interface PlaceText {
  /** With ° ' " and without a direction, as that is a word of a language. */
  text: string;
  /** South, or west. Never of what is written as 0. */
  negative: boolean;
}
const two = (value: number) => String(value).padStart(2, "0");

/** About 1 m exact. What doesn't fit rounds up into the next part, so that there are never 60 minutes. null if it isn't an angle. */
export function placeText(degrees: number, form: PlaceForm): PlaceText | null {
  if (!Number.isFinite(degrees) || Math.abs(degrees) > 360) {
    return null;
  }
  const each = { decimal: 100000, minutes: 60000, seconds: 36000 }[form];
  const units = Math.round(Math.abs(degrees) * each);
  const whole = Math.trunc(units / each);
  const rest = units % each;
  const text =
    form === "decimal"
      ? `${whole}.${String(rest).padStart(5, "0")}°`
      : form === "minutes"
        ? `${whole}° ${two(Math.trunc(rest / 1000))}.${String(rest % 1000).padStart(3, "0")}'`
        : `${whole}° ${two(Math.trunc(rest / 600))}' ${two(Math.trunc((rest % 600) / 10))}.${rest % 10}"`;
  return { text, negative: degrees < 0 && units > 0 };
}
export const isPlace = (latitude: number, longitude: number): boolean => Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;

// --- The time of the day -------------------------------------------------------------------------------------------------------------------

export interface Time {
  hour: number;
  minute: number;
  /** null: it isn't said. */
  second: number | null;
}
/** 10:09 or 10:09:30, from 00:00 to 23:59:59. 9:05 is fine as well. null if it isn't one. */
export function parseTime(text: string): Time | null {
  const [, hour, minute, second] = /^(\d{1,2}):(\d\d)(?::(\d\d))?$/.exec(text) ?? [];
  const found = { hour: Number(hour), minute: Number(minute), second: second === undefined ? null : Number(second) };
  return found.hour <= 23 && found.minute <= 59 && (found.second ?? 0) <= 59 ? found : null;
}
/** 0 is 12, and 13 is 1. */
export const hourOfTwelve = (hour: number): number => hour % 12 || 12;
/** Degrees clockwise from the top. The hour hand goes on with the minutes, and the minute hand with the seconds if they are said. */
export function handsOf({ hour, minute, second }: Time): { hour: number; minute: number; second: number | null } {
  const minutes = minute + (second ?? 0) / 60;
  return { hour: ((hour % 12) + minutes / 60) * 30, minute: minutes * 6, second: second === null ? null : second * 6 };
}
