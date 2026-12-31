// The patterns of A2UI's `regex`: whether one is found in a text. It goes through the text once with all that could still match, and never back. That is why this is no
// `RegExp`, and why the same is easy to have on every platform: catalogue/a2ui/README.md, "Patterns". All that could still match can be thousands of steps at each of
// thousands of letters, though, so what is done is counted as well, and there is an end to it.

import { limits } from "../generated/a2ui.ts";

type Letter = (code: number) => boolean;
/** What a letter of the pattern stands for. It is asked once for each letter of a text, however often it is written out: a class can be 250 letters long. What that takes counts each time all the same. */
interface Letters {
  readonly has: Letter;
  /** What looking at it counts: as many letters, ranges and the like as are written in it. */
  readonly parts: number;
  /** The letter that was asked for last, and what came of it. */
  last: number;
  was: boolean;
}
type Node =
  | { is: "letter"; letters: Letters }
  | { is: "all"; of: Node[] }
  | { is: "one"; of: Node[] }
  | { is: "times"; of: Node; least: number; most: number }
  | { is: "place"; at: "start" | "end" | "edge" | "inside" }
  | { is: "ahead"; of: Node; not: boolean };

type Step = { letters: Letters; to: number } | { both: [number, number] } | { when: (place: number) => boolean; to: number } | { done: true };

/**
 * What there is an end to. `pattern_steps`: how many steps a pattern may have once its counts are written out, with those of all that looks ahead in it. `pattern_work`: how
 * much may be done for one pattern and one text. `patterns_work`: the same for all of one drawing of a surface, and again for what a person does before it. What counts is alike
 * on every platform, to the last one, and catalogue/a2ui/README.md says it in "Patterns": a step that is laid, a step that is come to at a place in the text, and each part
 * that is written in a class that a letter is looked for in.
 */
export type PatternLimits = Pick<{ readonly [name in keyof typeof limits]: number }, "pattern_steps" | "pattern_work" | "patterns_work">;

export class BadPattern extends Error {}

/** How much may still be done. A pattern may take all of it, and one that takes more has taken all of it. */
class Budget {
  readonly #there: number;
  #left: number;
  constructor(work: number) {
    this.#there = this.#left = work;
  }
  get spent(): number {
    return this.#there - Math.max(0, this.#left);
  }
  spend(much: number): void {
    this.#left -= much;
    if (this.#left < 0) {
      throw new BadPattern("It takes too long");
    }
  }
}

/** What came of a pattern and a text, and how much that took. `found` is null for one that is none, or that takes too long. */
export interface Looked {
  readonly found: boolean | null;
  readonly work: number;
}
/** Looks for a pattern in a text with so much to do for it. */
export function lookFor(pattern: string, text: string, { pattern_work: work, pattern_steps: steps }: Pick<PatternLimits, "pattern_work" | "pattern_steps"> = limits): Looked {
  const budget = new Budget(work);
  try {
    return { found: look(pattern, text, budget, steps), work: budget.spent };
  } catch (error) {
    if (!(error instanceof BadPattern)) {
      throw error;
    }
    return { found: null, work: budget.spent };
  }
}

/**
 * For all patterns of one drawing, or of one thing that a person does: how much may be done for them together. What was found is kept, but counts again each time that it is
 * asked. Whoever draws it asks the fields once more about the texts that are there: what was found costs nothing then, and for the rest there is as much again.
 */
export class Patterns {
  #left: number;
  #leftForDrawing: number;
  readonly #known = new Map<string, Map<string, Looked>>();
  readonly #limits: PatternLimits;
  constructor(most: PatternLimits) {
    this.#limits = most;
    this.#left = this.#leftForDrawing = most.patterns_work;
  }
  get left(): number {
    return this.#left;
  }
  /** As `isFound`. Throws BadPattern also once too much was done. */
  find(pattern: string, text: string, forDrawing = false): boolean {
    const left = forDrawing ? this.#leftForDrawing : this.#left;
    const known = this.#known.get(pattern)?.get(text);
    if (left <= 0 && !(known && forDrawing)) {
      throw new BadPattern("It takes too long");
    }
    const one = !known ? lookFor(pattern, text, { ...this.#limits, pattern_work: Math.min(this.#limits.pattern_work, left) }) : known.work > left && !forDrawing ? { found: null, work: left } : known;
    if (forDrawing) {
      this.#leftForDrawing -= known ? 0 : one.work;
    } else {
      this.#left -= one.work;
    }
    if (!known) {
      this.#known.set(pattern, (this.#known.get(pattern) ?? new Map<string, Looked>()).set(text, one));
    }
    if (one.found === null) {
      throw new BadPattern();
    }
    return one.found;
  }
}

const between = (from: number, to: number): Letter => (code) => code >= from && code <= to;
const any = (...all: Letter[]): Letter => (code) => all.some((one) => one(code));
const not = (one: Letter): Letter => (code) => !one(code);
const digit = between(48, 57);
const word = any(digit, between(65, 90), between(97, 122), between(95, 95));
const lineEnd: Letter = (code) => code === 10 || code === 13 || code === 0x2028 || code === 0x2029;
const space: Letter = (code) => (code >= 9 && code <= 13) || [32, 0xa0, 0x1680, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000, 0xfeff].includes(code) || (code >= 0x2000 && code <= 0x200a);
const classes: Readonly<Record<string, Letter>> = { d: digit, D: not(digit), w: word, W: not(word), s: space, S: not(space) };
const controls: Readonly<Record<string, number>> = { t: 9, n: 10, v: 11, f: 12, r: 13 };
const SYNTAX = "^$\\.*+?()[]{}|/";
const letterNode = (has: Letter, parts = 1): Node => ({ is: "letter", letters: { has, parts, last: -1, was: false } });
/** Nothing at all, and so nothing however often: a count of it in a count in a count would take forever. */
const isNothing = (node: Node): boolean => node.is === "all" && node.of.every(isNothing);

class Reader {
  readonly #all: string[];
  #at = 0;
  constructor(pattern: string) {
    this.#all = [...pattern];
  }
  #now(): string | undefined {
    return this.#all[this.#at];
  }
  #take(what: string): boolean {
    if (!this.#all.slice(this.#at, this.#at + what.length).join("").startsWith(what)) {
      return false;
    }
    this.#at += what.length;
    return true;
  }
  #next(): string {
    const letter = this.#all[this.#at++];
    if (letter === undefined) {
      throw new BadPattern("It ends too early");
    }
    return letter;
  }

  read(): Node {
    const all = this.#either(false);
    if (this.#now() !== undefined) {
      throw new BadPattern("A bracket too many");
    }
    return all;
  }
  #either(ahead: boolean): Node {
    const of = [this.#row(ahead)];
    while (this.#take("|")) {
      of.push(this.#row(ahead));
    }
    return of.length === 1 && of[0] ? of[0] : { is: "one", of };
  }
  #row(ahead: boolean): Node {
    const of: Node[] = [];
    for (let now = this.#now(); now !== undefined && now !== "|" && now !== ")"; now = this.#now()) {
      of.push(this.#item(ahead));
    }
    return { is: "all", of };
  }
  #item(ahead: boolean): Node {
    const one = this.#single(ahead);
    const [least, most] = this.#count();
    if (least < 0) {
      return one;
    }
    if (one.is === "place" || one.is === "ahead") {
      throw new BadPattern("Nothing to count");
    }
    this.#take("?"); // Whether it takes few or many only matters for what was matched, and nobody asks that
    return most === 0 || isNothing(one) ? { is: "all", of: [] } : { is: "times", of: one, least, most };
  }
  #count(): [number, number] {
    if (this.#take("*")) {
      return [0, Number.POSITIVE_INFINITY];
    }
    if (this.#take("+")) {
      return [1, Number.POSITIVE_INFINITY];
    }
    if (this.#take("?")) {
      return [0, 1];
    }
    if (!this.#take("{")) {
      return [-1, -1];
    }
    const least = this.#number();
    const most = this.#take(",") ? (this.#now() === "}" ? Number.POSITIVE_INFINITY : this.#number()) : least;
    if (!this.#take("}") || most < least) {
      throw new BadPattern("A count that isn't one");
    }
    return [least, most];
  }
  #number(): number {
    let digits = "";
    while (/^\d$/.test(this.#now() ?? "")) {
      digits += this.#next();
    }
    if (!digits) {
      throw new BadPattern("A count that isn't one");
    }
    const count = Number(digits);
    if (count > limits.pattern_steps) {
      throw new BadPattern("Too long once it is written out");
    }
    return count;
  }
  #single(ahead: boolean): Node {
    const letter = this.#next();
    switch (letter) {
      case ".":
        return letterNode(not(lineEnd));
      case "^":
        return { is: "place", at: "start" };
      case "$":
        return { is: "place", at: "end" };
      case "[":
        return this.#class();
      case "(":
        return this.#group(ahead);
      case "\\":
        if (this.#take("b")) {
          return { is: "place", at: "edge" };
        }
        if (this.#take("B")) {
          return { is: "place", at: "inside" };
        }
        return letterNode(this.#escaped(false).has);
      case "*":
      case "+":
      case "?":
      case "{":
      case "}":
      case "]":
        throw new BadPattern(`${letter} stands alone`);
      default: {
        const code = letter.codePointAt(0) ?? 0;
        return letterNode(between(code, code));
      }
    }
  }
  #group(ahead: boolean): Node {
    const looks = this.#take("?=") ? "is" : this.#take("?!") ? "not" : "";
    if (looks && ahead) {
      throw new BadPattern("One look ahead in another");
    }
    if (!looks && !this.#take("?:") && this.#now() === "?") {
      throw new BadPattern("A group of another kind");
    }
    const of = this.#either(ahead || looks !== "");
    if (!this.#take(")")) {
      throw new BadPattern("A bracket too few");
    }
    return looks ? { is: "ahead", of, not: looks === "not" } : of;
  }
  /** After a backslash. `code` is there where it is one letter. */
  #escaped(inClass: boolean): { has: Letter; code?: number } {
    const letter = this.#next();
    const known = classes[letter];
    if (known) {
      return { has: known };
    }
    const code = this.#codeOf(letter, inClass);
    return { has: between(code, code), code };
  }
  #codeOf(letter: string, inClass: boolean): number {
    if (letter in controls) {
      return controls[letter] ?? 0;
    }
    if (letter === "0" && !/^\d$/.test(this.#now() ?? "")) {
      return 0;
    }
    if (letter === "x") {
      return this.#hex(2);
    }
    if (letter === "u") {
      if (this.#take("{")) {
        let digits = "";
        while (this.#now() !== "}") {
          digits += this.#next();
        }
        this.#next();
        const code = /^[0-9a-fA-F]+$/.test(digits) ? Number.parseInt(digits, 16) : Number.NaN;
        if (!(code <= 0x10ffff)) {
          throw new BadPattern("No such letter");
        }
        return code;
      }
      return this.#hex(4);
    }
    if (inClass && letter === "b") {
      return 8;
    }
    if (SYNTAX.includes(letter) || (inClass && letter === "-")) {
      return letter.codePointAt(0) ?? 0;
    }
    throw new BadPattern(`\\${letter} isn't allowed`);
  }
  #hex(count: number): number {
    const digits = Array.from({ length: count }, () => this.#next()).join("");
    if (!/^[0-9a-fA-F]+$/.test(digits)) {
      throw new BadPattern("No such letter");
    }
    return Number.parseInt(digits, 16);
  }
  #class(): Node {
    const none = this.#take("^");
    const all: Letter[] = [];
    const one = (): { has: Letter; code?: number } => {
      const letter = this.#next();
      if (letter === "\\") {
        return this.#escaped(true);
      }
      const code = letter.codePointAt(0) ?? 0;
      return { has: between(code, code), code };
    };
    while (!this.#take("]")) {
      const from = one();
      if (this.#now() === "-" && this.#all[this.#at + 1] !== "]") {
        this.#next();
        const to = one();
        if (from.code === undefined || to.code === undefined || to.code < from.code) {
          throw new BadPattern("A range that isn't one");
        }
        all.push(between(from.code, to.code));
      } else {
        all.push(from.has);
      }
    }
    return letterNode(none ? not(any(...all)) : any(...all), all.length);
  }
}

/** How many steps a pattern may still have. All that looks ahead in it counts in the same. */
interface Room {
  steps: number;
}

/** The steps through a text for a pattern. `back`: from its end to its beginning. */
class Way {
  readonly steps: Step[] = [{ done: true }];
  readonly start: number;
  readonly #letters: readonly number[];
  readonly #back: boolean;
  readonly #room: Room;
  /** What looks ahead, once also if a count writes it out many times, and where it is found. */
  readonly #ahead = new Map<Node, { readonly way: Way; found: readonly boolean[] }>();

  constructor(node: Node, letters: readonly number[], back: boolean, room: Room) {
    this.#letters = letters;
    this.#back = back;
    this.#room = room;
    this.start = this.#lay(node, 0);
  }
  #add(step: Step): number {
    if (--this.#room.steps < 0) {
      throw new BadPattern("Too long once it is written out");
    }
    return this.steps.push(step) - 1;
  }
  /** Lays it before the step `to`, and gives where it begins. */
  #lay(node: Node, to: number): number {
    switch (node.is) {
      case "letter":
        return this.#add({ letters: node.letters, to });
      case "all":
        return (this.#back ? node.of : [...node.of].reverse()).reduce((after, one) => this.#lay(one, after), to);
      case "one":
        return node.of.map((one) => this.#lay(one, to)).reduce((a, b) => this.#add({ both: [a, b] }));
      case "times": {
        let after = to;
        if (node.most === Number.POSITIVE_INFINITY) {
          const loop = this.#add({ both: [0, to] });
          this.steps[loop] = { both: [this.#lay(node.of, loop), to] };
          after = loop;
        } else {
          for (let i = node.least; i < node.most; i++) {
            after = this.#add({ both: [this.#lay(node.of, after), to] });
          }
        }
        for (let i = 0; i < node.least; i++) {
          after = this.#lay(node.of, after);
        }
        return after;
      }
      case "place":
        return this.#add({ when: (place) => this.#isAt(node.at, place), to });
      case "ahead": {
        const ahead = this.#ahead.get(node) ?? { way: new Way(node.of, this.#letters, true, this.#room), found: [] };
        this.#ahead.set(node, ahead);
        return this.#add({ when: (place) => ahead.found[place] !== node.not, to });
      }
    }
  }
  /** Finds what looks ahead, for all places at once, by going back from the end. Before `places`. */
  lookAhead(budget: Budget): void {
    for (const ahead of this.#ahead.values()) {
      ahead.found = ahead.way.places(budget);
    }
  }
  #isAt(what: "start" | "end" | "edge" | "inside", place: number): boolean {
    const isWord = (at: number) => at >= 0 && at < this.#letters.length && word(this.#letters[at] ?? 0);
    return what === "start" ? place === 0 : what === "end" ? place === this.#letters.length : (isWord(place - 1) !== isWord(place)) === (what === "edge");
  }
  /** For each place whether it can be come to, if it begins anywhere. `first`: only until there is one. */
  places(budget: Budget, first = false): readonly boolean[] {
    const { length } = this.#letters;
    const { steps } = this;
    const found = new Array<boolean>(length + 1).fill(false);
    /** At which letter each was come to last, and each was put into `next` last. */
    const [seen, comes] = [new Int32Array(steps.length).fill(-1), new Int32Array(steps.length).fill(-1)];
    // One that is seen puts in two at most
    const open = new Int32Array(3 * steps.length + 1);
    const [next, asks] = [new Int32Array(steps.length), new Int32Array(steps.length)];
    let many = 0;
    for (let i = 0; i <= length; i++) {
      const place = this.#back ? length - i : i;
      open.set(next.subarray(0, many));
      open[many] = this.start;
      let left = many + 1;
      let asked = 0;
      many = 0;
      // All that is come to here, before any letter is looked at
      while (left > 0) {
        const at = open[--left] ?? 0;
        const step = steps[at];
        if (seen[at] === i || !step) {
          continue;
        }
        seen[at] = i;
        budget.spend(1);
        if ("both" in step) {
          open[left++] = step.both[0];
          open[left++] = step.both[1];
        } else if ("letters" in step) {
          asks[asked++] = at;
        } else if ("when" in step) {
          if (step.when(place)) {
            open[left++] = step.to;
          }
        } else {
          found[place] = true;
        }
      }
      if (first && found[place]) {
        return found;
      }
      if (i === length) {
        break;
      }
      const letter = this.#letters[this.#back ? place - 1 : place] ?? 0;
      for (let j = 0; j < asked; j++) {
        const step = steps[asks[j] ?? 0];
        if (step && "letters" in step) {
          budget.spend(step.letters.parts);
          if (comes[step.to] !== i && isOneOf(step.letters, letter)) {
            comes[step.to] = i;
            next[many++] = step.to;
          }
        }
      }
    }
    return found;
  }
}
function isOneOf(letters: Letters, letter: number): boolean {
  if (letters.last !== letter) {
    letters.was = letters.has(letter);
    letters.last = letter;
  }
  return letters.was;
}

function look(pattern: string, text: string, budget: Budget, steps: number): boolean {
  const room: Room = { steps: steps - 1 }; // The end is one
  const way = new Way(new Reader(pattern).read(), [...text].map((letter) => letter.codePointAt(0) ?? 0), false, room);
  budget.spend(steps - 1 - room.steps); // What can't be read or is too long has taken nothing
  way.lookAhead(budget);
  return way.places(budget, true).includes(true);
}
/** Whether `pattern` is found anywhere in `text`. Throws BadPattern if it isn't one, or if it would take too long. */
export function isFound(pattern: string, text: string): boolean {
  const { found } = lookFor(pattern, text);
  if (found === null) {
    throw new BadPattern();
  }
  return found;
}
