import { forMany, webWords, words } from "../generated/words.ts";

const english = { ...words, ...webWords };

/** The ids are those of ../catalogue/cases/words.json. */
export type WordId = keyof typeof english;
/** One for each form of a number that a language has, as Intl.PluralRules names them. {n} is what is counted. */
export type Forms = Readonly<Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }>;
/** Other words than the English ones, by their ids. {n} and the like are where values go. */
export type Words = Readonly<Partial<Record<WordId, string | Forms>>>;
export type Fillings = Readonly<Record<string, string | number>>;

/** Each {name} with what is given for it, but not what that brings with it. */
export const filledIn = (words: string, values: Fillings): string => words.replace(/\{(\w+)\}/g, (as, name: string) => (Object.hasOwn(values, name) ? String(values[name]) : as));

const rules = new Map<string, Intl.PluralRules>();
/** Which form a number takes. A count that isn't one, such as 2^64, has that of many. */
function formOf(count: string, language: string): Intl.LDMLPluralRule {
  const known = rules.get(language) ?? new Intl.PluralRules(language);
  rules.set(language, known);
  const number = Number(count);
  return known.select(Number.isNaN(number) ? forMany : number);
}

/** What the kit says itself. What `other` doesn't have is English. `language`: that of `other`, for its forms of numbers. */
export function wordsFor(id: WordId, values: Fillings = {}, other: Words = {}, language = "en"): string {
  const own = other[id];
  const said: string | Forms = own || english[id];
  return filledIn(typeof said === "string" ? said : (said[formOf(String(values.n), own ? language : "en")] ?? said.other), values);
}

type Say = (id: WordId, values: Fillings) => string;
/** Parts of one thing, as they are read out. Those that are empty are left out. */
export const joinedBy = (say: Say, parts: readonly string[]): string => parts.filter(Boolean).reduce((before, after) => (before ? say("joined", { before, after }) : after), "");
/** Sentences, as they are read out. One that ends with a mark of its own gets no other. */
export const sentencesBy = (say: Say, parts: readonly string[]): string =>
  parts.filter(Boolean).reduce((before, after) => (before ? say(/[.!?:]$/.test(before) ? "sentences_after_a_mark" : "sentences", { before, after }) : after), "");
