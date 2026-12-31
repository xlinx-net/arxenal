// The functions of A2UI's basic catalog, and the expressions in `formatString`. What each gives is in catalogue/a2ui/README.md, "Functions", and in the cases.
import { email, limits, what, type words as english } from "../generated/a2ui.ts";
import { BadPattern } from "./pattern.ts";

/** What this says itself, to a person. */
export type OwnWords = { readonly [id in keyof typeof english]: string };

export type Data = null | boolean | number | string | readonly Data[] | { readonly [key: string]: Data | undefined };
/** What an expression gives that names something that isn't there. */
export type Found = Data | undefined;

/** Why something can't be worked out: an id of `errors` in renderer.json, and what goes into its words. */
export class Wrong extends Error {
  readonly id: string;
  readonly values: Readonly<Record<string, string>>;
  constructor(id: string, values: Readonly<Record<string, string>> = {}) {
    super(id);
    this.id = id;
    this.values = values;
  }
}

export const isObject = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null && !Array.isArray(value);
const fill = (words: string, values: Readonly<Record<string, string>>) => words.replace(/\{(\w+)\}/g, (all, name: string) => values[name] ?? all);
export const filled = fill;

/** A value as a text. */
export function textOf(value: Found): string {
  return value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
}
/** A value as yes or no, by the table of the specification. */
export function isYes(value: Found): boolean {
  if (isObject(value)) {
    return value.valid === true;
  }
  return typeof value === "string" ? value.toLowerCase() === "true" : typeof value === "number" ? value !== 0 && !Number.isNaN(value) : value === true;
}
// What is after the point only with a point: else a long row of digits could be parted in as many ways as it is long, and each would be tried
const NUMBER = /^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/;
/** A value as a number, or NaN. A text that is written as one is one. */
export function numberOf(value: Found): number {
  return typeof value === "number" ? value : typeof value === "string" && NUMBER.test(value.trim()) ? Number(value.trim()) : Number.NaN;
}
export const lettersIn = (text: string): number => [...text].length;
/** Whether it has more letters than that. One that is far longer isn't gone through for it. */
export const isLonger = (text: string, most: number): boolean => text.length > most && (text.length > 2 * most || lettersIn(text) > most);

/** What a check found. */
export interface Verdict {
  valid: boolean;
  message?: string;
}
const badArgument = (of: string, name: string, kind: keyof typeof what) => new Wrong("argument", { name, function: of, what: what[kind] });
const verdict = (valid: boolean, message: string, n?: number): Data => (valid ? { valid } : { valid, message: fill(message, { n: String(n) }) });

const isDay = (year: number, month: number, day: number) => month >= 1 && month <= 12 && day >= 1 && day <= new Date(Date.UTC(2000 + (year % 400), month, 0)).getUTCDate();
const WRITTEN = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
/** A date as it is written, in whatever zone that is: year, month, day, hour, minute and second. */
function dateOf(value: Found): [number, number, number, number, number, number] | null {
  const text = typeof value === "number" && Math.abs(value) <= 8.64e15 ? new Date(value).toISOString() : value;
  const all = typeof text === "string" ? WRITTEN.exec(text) : null;
  if (!all) {
    return null;
  }
  const [year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0] = all.slice(1).map((one) => Number(one ?? 0));
  return isDay(year, month, day) && hour < 24 && minute < 60 && second < 60 ? [year, month, day, hour, minute, second] : null;
}
function formatDate(value: Found, format: string, language: string): string {
  const date = dateOf(value);
  if (!date) {
    throw new Wrong("date"); // Without what it is: that may be what a person typed
  }
  const [year, month, day, hour, minute, second] = date;
  const at = new Date(Date.UTC(2000, month - 1, day));
  at.setUTCFullYear(year);
  const named = (how: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(language, { ...how, timeZone: "UTC" }).format(at);
  const two = (one: number) => String(one).padStart(2, "0");
  const twelve = hour % 12 || 12;
  const parts: Record<string, () => string> = {
    yyyy: () => String(year).padStart(4, "0"), yy: () => two(year % 100),
    MMMM: () => named({ month: "long" }), MMM: () => named({ month: "short" }), MM: () => two(month), M: () => String(month),
    EEEE: () => named({ weekday: "long" }), E: () => named({ weekday: "short" }), dd: () => two(day), d: () => String(day),
    HH: () => two(hour), H: () => String(hour), hh: () => two(twelve), h: () => String(twelve), mm: () => two(minute), ss: () => two(second), a: () => new Intl.DateTimeFormat(language, { hour: "numeric", hour12: true, timeZone: "UTC" }).formatToParts(Date.UTC(2000, 0, 1, hour)).find(({ type }) => type === "dayPeriod")?.value ?? "",
  };
  return format.replace(/'((?:[^']|'')*)'|YYYY|YY|yyyy|yy|MMMM|MMM|MM|M|EEEE|E|dd|d|HH|H|hh|h|mm|ss|a/g, (one, quoted: string | undefined) =>
    quoted === undefined ? (parts[one] ?? parts[one.toLowerCase()])?.() ?? one : one === "''" ? "'" : quoted.replaceAll("''", "'"),
  );
}

function formatNumber(given: Readonly<Record<string, Found>>, language: string, currency?: string): string {
  const { decimals, grouping } = given;
  const of = currency === undefined ? "formatNumber" : "formatCurrency";
  const value = numberOf(given.value);
  if (!Number.isFinite(value)) {
    throw badArgument(of, "value", "number");
  }
  const digits = decimals === undefined || decimals === null ? undefined : numberOf(decimals);
  if (digits !== undefined && !(Number.isInteger(digits) && digits >= 0 && digits <= 20)) {
    throw badArgument(of, "decimals", "digits");
  }
  if (currency !== undefined && !/^[A-Za-z]{3}$/.test(currency)) {
    throw badArgument(of, "currency", "currency");
  }
  const useGrouping = grouping === undefined || grouping === null || isYes(grouping);
  return new Intl.NumberFormat(language, { ...(currency === undefined ? {} : { style: "currency", currency }), ...(digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits }), useGrouping }).format(value);
}

/** Whether a pattern is found in a text. Throws BadPattern. */
export type FindPattern = (pattern: string, text: string) => boolean;
function finds(pattern: string, text: string, isFound: FindPattern): boolean {
  const long = isLonger(text, limits.matched);
  try {
    return isFound(pattern, long ? "" : text) && !long;
  } catch (error) {
    throw error instanceof BadPattern ? new Wrong("bad_pattern") : error;
  }
}

/** Where a call is written out it was looked at before. In a template it can be anything, and only a path leads to a list there. */
function listOf(name: string, values: Found): readonly Data[] {
  if (!Array.isArray(values)) {
    throw badArgument(name, "values", "list");
  }
  return values as readonly Data[];
}

/** Works one of them out. What it needs is there, and is worked out itself. */
export function work(name: string, given: Readonly<Record<string, Found>>, language: string, words: OwnWords, isFound: FindPattern): Found {
  const { value } = given;
  const [least, most] = [given.min, given.max];
  switch (name) {
    case "required":
      return verdict(!(value === null || value === undefined || value === "" || (Array.isArray(value) && value.length === 0)), words.required);
    case "email":
      return verdict(typeof value === "string" && finds(email, value, isFound), words.email);
    case "regex": {
      const pattern = textOf(given.pattern);
      if (isLonger(pattern, limits.pattern)) {
        throw new Wrong("bad_pattern");
      }
      return verdict(finds(pattern, textOf(value), isFound), words.pattern);
    }
    case "length": {
      const count = typeof value === "string" ? lettersIn(value) : Array.isArray(value) ? value.length : 0;
      return typeof least === "number" && count < least ? verdict(false, words.shortest, least) : verdict(!(typeof most === "number" && count > most), words.longest, Number(most));
    }
    case "numeric": {
      const number = numberOf(value);
      if (!Number.isFinite(number)) {
        return verdict(false, words.number);
      }
      return typeof least === "number" && number < least ? verdict(false, words.least, least) : verdict(!(typeof most === "number" && number > most), words.most, Number(most));
    }
    case "and":
      return listOf(name, given.values).every(isYes);
    case "or":
      return listOf(name, given.values).some(isYes);
    case "not":
      return !isYes(value);
    case "formatNumber":
      return formatNumber(given, language);
    case "formatCurrency":
      return formatNumber(given, language, textOf(given.currency));
    case "formatDate":
      return formatDate(value, textOf(given.format), language);
    case "pluralize": {
      const count = numberOf(value);
      if (!Number.isFinite(count)) {
        throw badArgument(name, "value", "number");
      }
      const exactly = { 0: given.zero, 1: given.one, 2: given.two }[count];
      return textOf(exactly ?? given[new Intl.PluralRules(language).select(count)] ?? given.other);
    }
    default:
      throw new Wrong("no_function", { name });
  }
}

// --- Expressions ---------------------------------------------------------------------------------------------------------------

export type Expression = { text: string } | { value: Data } | { path: string } | { call: string; args: Readonly<Record<string, Expression>> } | { all: readonly Expression[] };

const NAME = /^@?[\p{XID_Start}_][\p{XID_Continue}]*/u;
/** Reads "Hello ${/name}" into its parts. */
export function readTemplate(text: string): readonly Expression[] {
  let at = 0;
  const bad = () => new Wrong("expression", { name: text });
  const skip = () => {
    while (/\s/.test(text[at] ?? "")) {
      at++;
    }
  };
  const expect = (what: string) => {
    skip();
    if (!text.startsWith(what, at)) {
      throw bad();
    }
    at += what.length;
  };
  const expression = (depth: number): Expression => {
    if (depth > limits.depth) {
      throw bad();
    }
    skip();
    if (text.startsWith("${", at)) {
      at += 2;
      const inside = expression(depth + 1);
      expect("}");
      return inside;
    }
    const first = text[at] ?? "";
    if (first === "'" || first === '"') {
      let words = "";
      for (at++; text[at] !== first; at++) {
        if (at >= text.length) {
          throw bad();
        }
        at += text[at] === "\\" ? 1 : 0;
        words += text[at] ?? "";
      }
      at++;
      return { value: words };
    }
    const name = NAME.exec(text.slice(at))?.[0] ?? "";
    if (name && text[at + name.length] === "(") {
      at += name.length + 1;
      const args = Object.create(null) as Record<string, Expression>;
      skip();
      while (text[at] !== ")") {
        skip();
        const arg = NAME.exec(text.slice(at))?.[0] ?? "";
        if (!arg || arg.startsWith("@")) {
          throw bad();
        }
        at += arg.length;
        expect(":");
        args[arg] = expression(depth + 1);
        skip();
        if (text[at] === ",") {
          at++;
        } else if (text[at] !== ")") {
          throw bad();
        }
      }
      at++;
      return { call: name, args };
    }
    const word = /^[^\s,(){}'"$:]*/.exec(text.slice(at))?.[0] ?? "";
    if (!word) {
      throw bad();
    }
    at += word.length;
    if (NUMBER.test(word)) {
      return { value: Number(word) };
    }
    return word === "true" || word === "false" ? { value: word === "true" } : word === "null" ? { value: null } : { path: word };
  };
  const all: Expression[] = [];
  let words = "";
  while (at < text.length) {
    if (text.startsWith("\\${", at)) {
      words += "${";
      at += 3;
    } else if (text.startsWith("${", at)) {
      if (words) {
        all.push({ text: words });
        words = "";
      }
      at += 2;
      all.push(expression(0));
      expect("}");
    } else {
      words += text[at++];
    }
  }
  return words ? [...all, { text: words }] : all;
}
