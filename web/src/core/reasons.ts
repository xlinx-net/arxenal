import { reasonWords } from "../generated/reasons.ts";

/** Why something won't do. The ids are those of ../catalogue/cases/reasons.json, or an app's own. */
export interface Reason {
  id: string;
  /** For a person. */
  words: string;
}
export type ReasonId = keyof typeof reasonWords;
/** Other words than the English ones, by the ids of the reasons. {now} is where a value goes. */
export type ReasonWords = Readonly<Record<string, string>>;

export const wordsOf = (id: string, other: ReasonWords = {}): string => {
  const known: ReasonWords = reasonWords;
  return other[id] || known[id] || other.not_valid || reasonWords.not_valid;
};

/** What is only missing isn't wrong yet, and what nobody knows isn't either. */
export const isWrong = (why: Reason | null): boolean => why !== null && why.id !== "required" && why.id !== "incomplete" && why.id !== "not_known";
