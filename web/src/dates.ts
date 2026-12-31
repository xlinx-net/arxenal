// Days and lengths of time as numbers and text. Nothing here needs React, the DOM or the rest of the kit, and nothing but today() asks what
// time it is. The rules are those of ../catalogue/cases/dates.json. A day has no time and no time zone.
import { around, clamp } from "./core/text.ts";

/** Outside it is 2026-12-22, as ISO 8601 has it. */
export interface Day {
  year: number;
  /** From 1. */
  month: number;
  day: number;
}
export const LAST_YEAR = 9999;

export const writeDay = ({ year, month, day }: Day): string => `${String(year).padStart(4, "0")}-${two(month)}-${two(day)}`;
const two = (value: number) => String(value).padStart(2, "0");

/** The day, or null if this isn't one, such as an empty text. One that doesn't exist, as 2026-02-30, is the nearest that does. */
export function findDay(text: string): Day | null {
  const [, year, month, day] = /^(\d{4,})-(\d\d)-(\d\d)$/.exec(text) ?? [];
  if (!(Number(year) > 0)) {
    return null;
  }
  const found = { year: Number(year), month: clamp(1, Number(month), 12) };
  return { ...found, day: clamp(1, Number(day), daysIn(found.year, found.month)) };
}

export function readDay(text: string): Day {
  const found = findDay(text);
  if (!found) {
    throw new RangeError(`"${text}" isn't a day such as 2026-12-22`);
  }
  return found;
}

/** What day it is here. */
export function today(): Day {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

export const isLeap = (year: number): boolean => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
export const daysIn = (year: number, month: number): number => ([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][around(month - 1, 12)] ?? 31) + (month === 2 && isLeap(year) ? 1 : 0);
export const exists = ({ year, month, day }: Day): boolean => year >= 1 && year <= LAST_YEAR && month >= 1 && month <= 12 && day >= 1 && day <= daysIn(year, month);

/** From 1. */
export function dayOfYear({ year, month, day }: Day): number {
  let days = day;
  for (let before = 1; before < month; before++) {
    days += daysIn(year, before);
  }
  return days;
}
/** Since the last day before the year 1. */
function daysUntil(day: Day): number {
  const past = day.year - 1;
  return past * 365 + Math.floor(past / 4) - Math.floor(past / 100) + Math.floor(past / 400) + dayOfYear(day);
}
/** 0 is Sunday. */
export const weekdayOf = (day: Day): number => around(daysUntil(day), 7);
/** Below 0 if `to` is before `from`. */
export const daysBetween = (from: Day, to: Day): number => daysUntil(to) - daysUntil(from);

export function daysAfter(from: Day, days: number): Day {
  let { year, month, day } = from;
  day += days;
  while (day < 1) {
    month--;
    if (month < 1) {
      month = 12;
      year--;
    }
    day += daysIn(year, month);
  }
  while (day > daysIn(year, month)) {
    day -= daysIn(year, month);
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
  }
  return { year, month, day };
}

/** The same day of another month, or its last one. */
export function monthsAfter({ year, month, day }: Day, by: number): Day {
  const all = year * 12 + month - 1 + by;
  const to = { year: Math.floor(all / 12), month: around(all, 12) + 1 };
  return { ...to, day: Math.min(day, daysIn(to.year, to.month)) };
}

/** Where the first week of a year begins, as a day of that year. 1 is its first, 0 the last of the year before. */
function firstWeek(year: number, firstWeekday: number, least: number): number {
  const into = around(weekdayOf({ year, month: 1, day: 1 }) - firstWeekday, 7); // Days of that week before the year began
  return 7 - into >= least ? 1 - into : 8 - into;
}
/**
 * The number of the week, and the year that it belongs to. Weeks from Monday are counted as ISO 8601 does, so the first has four days in its
 * year. From another day the first is the one with 1 January. `least` says how many days in its year it needs, if that is another number.
 */
export function weekOf(day: Day, firstWeekday = 1, least = firstWeekday === 1 ? 4 : 1): { year: number; week: number } {
  const { year } = day;
  const at = dayOfYear(day);
  const first = firstWeek(year, firstWeekday, least);
  const length = (of: number) => (isLeap(of) ? 366 : 365);
  if (at < first) {
    return { year: year - 1, week: Math.floor((at + length(year - 1) - firstWeek(year - 1, firstWeekday, least)) / 7) + 1 };
  }
  return at - length(year) >= firstWeek(year + 1, firstWeekday, least) ? { year: year + 1, week: 1 } : { year, week: Math.floor((at - first) / 7) + 1 };
}

// --- As people write them ----------------------------------------------------------------------------------------------------

/** How one is shown and typed: 28.12.2026, 12/28/2026 or 2026-12-28. */
export type DateOrder = "day_month_year" | "month_day_year" | "year_month_day";
export type DatePart = "day" | "month" | "year";
export const partsOf = (order: DateOrder): readonly DatePart[] => order.split("_") as DatePart[];
export const separatorOf = (order: DateOrder): string => ({ day_month_year: ".", month_day_year: "/", year_month_day: "-" })[order];

/** In this order, or as ISO 8601 has it, with the same separator twice. A year has four digits. null if there is no such day. */
export function parseDay(text: string, order: DateOrder): Day | null {
  const [, first = "", separator, second, third] = /^(\d+)([./ -])(\d+)\2(\d+)$/.exec(text) ?? [];
  const parts = first.length === 4 && separator === "-" ? partsOf("year_month_day") : partsOf(order);
  const day: Day = { year: 0, month: 0, day: 0 };
  for (const [i, one] of [first, second ?? "", third ?? ""].entries()) {
    const part = parts[i] ?? "day";
    if (part === "year" ? one.length !== 4 : one.length < 1 || one.length > 2) {
      return null;
    }
    day[part] = Number(one);
  }
  return exists(day) ? day : null;
}

/** Two of them with a slash between, 2026-12-24/2026-12-31. That may also be what stands in each. */
export function parseDays(text: string, order: DateOrder): readonly [Day, Day] | null {
  for (let at = text.indexOf("/"); at >= 0; at = text.indexOf("/", at + 1)) {
    const [from, until] = [parseDay(text.slice(0, at).trim(), order), parseDay(text.slice(at + 1).trim(), order)];
    if (from && until) {
      return [from, until];
    }
  }
  return null;
}

/**
 * A date that is being set, part by part. In a shorter month its day is the last one, and in the next longer one the day that was wanted is
 * back. Years go from `firstYear` to `lastYear`. It never changes: what turns it gives another one.
 */
export class Setting {
  readonly day: Day;
  readonly #wanted: number;
  readonly #years: readonly [number, number];

  constructor(day: Day, years: readonly [number, number] = [1, LAST_YEAR], wanted: number = day.day) {
    this.day = { ...day, day: Math.min(day.day, daysIn(day.year, day.month)) };
    this.#wanted = wanted;
    this.#years = years;
  }
  /** Another day, which is wanted as it is. */
  to(day: Day): Setting {
    return new Setting(day, this.#years);
  }
  /** At this day, as it can't go further, and still wanting the other one. */
  stoppedAt(day: Day): Setting {
    return new Setting(day, this.#years, this.#wanted);
  }
  least(part: DatePart): number {
    return part === "year" ? this.#years[0] : 1;
  }
  most(part: DatePart): number {
    return part === "year" ? this.#years[1] : part === "month" ? 12 : daysIn(this.day.year, this.day.month);
  }
  #with(part: DatePart, value: number): Setting {
    const wanted = part === "day" ? value : this.#wanted;
    return new Setting({ ...this.day, [part]: value, day: wanted }, this.#years, wanted);
  }
  /** Somebody says what this part is to be. The 31st is the last day where the month has fewer, and comes back in one that has it. */
  at(part: DatePart, value: number): Setting {
    return this.#with(part, value);
  }
  /** Around, and without changing the other parts but for what the month doesn't have. */
  turned(part: DatePart, steps: number): Setting {
    const from = this.least(part);
    const count = this.most(part) - from + 1;
    return this.#with(part, from + around(around(this.day[part] - from, count) + (steps % count), count));
  }
  /**
   * What comes of the digits that were typed into a part so far, or null if they can't be one. `full`: no more fit after them. A year isn't
   * one before it has all four, and neither is a 0.
   */
  typed(part: DatePart, run: string): { setting: Setting; full: boolean } | null {
    const digits = part === "year" ? 4 : 2;
    const end = part === "day" ? 31 : part === "month" ? 12 : this.#years[1]; // The month may still come that has a 31st
    const value = /^\d+$/.test(run) && run.length <= digits ? Number(run) : -1;
    const all = run.length === digits;
    if (value < 0 || value > end || (all && value < this.least(part))) {
      return null;
    }
    if (part === "year") {
      return { setting: all ? this.#with(part, value) : this, full: all };
    }
    return { setting: value > 0 ? this.#with(part, value) : this, full: all || value * 10 > end };
  }
}

// --- Lengths of time -------------------------------------------------------------------------------------------------------------

export interface Length {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}
export const MOST_HOURS = 99;
export const MOST_DAYS = 99;

/** Without `days` hours go on beyond 23. */
export function splitLength(all: number, days: boolean): Length {
  const hours = Math.trunc(all / 3600);
  return { days: days ? Math.trunc(hours / 24) : 0, hours: days ? hours % 24 : hours, minutes: Math.trunc(all / 60) % 60, seconds: all % 60 };
}
/** In seconds. */
export const lengthOf = ({ days, hours, minutes, seconds }: Length): number => ((days * 24 + hours) * 60 + minutes) * 60 + seconds;
/** The longest that can be shown with these parts. */
export const longestLength = (days: boolean, seconds: boolean): number => lengthOf({ days: days ? MOST_DAYS : 0, hours: days ? 23 : MOST_HOURS, minutes: 59, seconds: seconds ? 59 : 0 });

/**
 * Whether a length can go in steps of so many seconds: as many as go into a minute, or whole minutes of which so many go into an hour. So 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 and 30 of either. With any
 * other one part would go by the next.
 */
export function isStep(seconds: number): boolean {
  const ofItsUnit = seconds % 60 ? seconds : seconds / 60;
  return ofItsUnit > 0 && ofItsUnit < 60 && 60 % ofItsUnit === 0;
}

/** 1:30:00, or with days 2:02:00:00. */
export function lengthText(all: number, days: boolean, seconds: boolean): string {
  const parts = splitLength(all, days);
  return [...(days ? [String(parts.days), two(parts.hours)] : [String(parts.hours)]), two(parts.minutes), ...(seconds ? [two(parts.seconds)] : [])].join(":");
}

/** Such a text, with all of its parts, or how many seconds it is: a colon tells them apart. null if it is neither, or can't be shown. */
export function parseLength(text: string, days: boolean, seconds: boolean): number | null {
  if (!text.includes(":")) {
    const all = /^\d{1,8}$/.test(text) ? Number(text) : -1;
    return all >= 0 && all <= longestLength(days, seconds) && (seconds || all % 60 === 0) ? all : null;
  }
  const parts = text.split(":");
  const most = [...(days ? [MOST_DAYS, 23] : [MOST_HOURS]), 59, ...(seconds ? [59] : [])];
  if (parts.length !== most.length || parts.some((part, i) => !(i ? /^\d\d$/ : /^\d{1,2}$/).test(part) || Number(part) > (most[i] ?? 0))) {
    return null;
  }
  const all = parts.map(Number);
  const [first = 0, second = 0, third = 0, fourth = 0] = days ? all : [0, ...all];
  return lengthOf({ days: first, hours: second, minutes: third, seconds: fourth });
}

/**
 * How many seconds a length of time is that comes from another program: `1:30:00`, with as many hours as it takes and no zeros before them, up to 2399:59:59. null for anything else,
 * also a number of seconds. `lengthText(seconds, false, true)` writes it. It is the form that a value with a type has everywhere outside of the kit, whose own options are seconds (264).
 */
export function lengthOfValue(text: string): number | null {
  const [, hours = "", minutes, seconds] = /^(0|[1-9]\d{0,3}):([0-5]\d):([0-5]\d)$/.exec(text) ?? [];
  return !hours || Number(hours) > MOST_DAYS * 24 + 23 ? null : lengthOf({ days: 0, hours: Number(hours), minutes: Number(minutes), seconds: Number(seconds) });
}

/** Milliseconds as a clock shows them: 3:20, and with hours 1:00:00. `up`: rounded up, for what is left, so that it only says 0:00 when it is over. */
export function clockText(ms: number, tenths = false, up = false): string {
  const each = tenths ? 100 : 1000;
  const all = Math.trunc((Math.max(0, ms) + (up ? each - 1 : 0)) / each);
  const seconds = tenths ? Math.trunc(all / 10) : all;
  const minutes = Math.trunc(seconds / 60);
  const long = seconds >= 3600 ? `${Math.trunc(seconds / 3600)}:${two(minutes % 60)}` : String(minutes);
  return `${long}:${two(seconds % 60)}${tenths ? `.${all % 10}` : ""}`;
}
