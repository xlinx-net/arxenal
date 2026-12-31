// Playing cards without a screen: which there are, their order, a shuffle that is the same each time for the same seed, and where the signs of each lie. Nothing here
// needs React, the DOM or the rest of the kit. The rules are those of ../catalogue/cases/cards.json.

export type Suit = "spades" | "hearts" | "diamonds" | "clubs";
export type Rank = "ace" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "jack" | "queen" | "king" | "joker";
/** What one is. A joker has no suit, and is black or red. */
export interface CardFace {
  readonly rank: Rank;
  readonly suit: Suit | null;
  readonly red: boolean;
}

export const suits: readonly Suit[] = ["spades", "hearts", "diamonds", "clubs"];
const ranks: readonly (readonly [string, Rank])[] = [["A", "ace"], ...(["2", "3", "4", "5", "6", "7", "8", "9", "10"] as const).map((one) => [one, one] as const), ["J", "jack"], ["Q", "queen"], ["K", "king"]];
const letters: Readonly<Record<Suit, string>> = { spades: "S", hearts: "H", diamonds: "D", clubs: "C" };
const JOKERS = ["JOKER", "JOKER-RED"] as const;

const faces: ReadonlyMap<string, CardFace> = /* @__PURE__ */ new Map<string, CardFace>([
  ...suits.flatMap((suit) => ranks.map(([letter, rank]) => [letter + letters[suit], { rank, suit, red: suit === "hearts" || suit === "diamonds" }] as const)),
  ...JOKERS.map((code, i) => [code, { rank: "joker", suit: null, red: i === 1 }] as const),
]);

/** "QH", "10S", "JOKER" for a black one and "JOKER-RED", in small letters too: what it is, or null for what is no card. */
export const parseCard = (code: string): CardFace | null => faces.get(code.replace(/[a-z]/g, (letter) => letter.toUpperCase())) ?? null;

const count = (value: number, least: number) => Math.min(Math.max(least, Math.trunc(value) || 0), 100);
/** Spades, hearts, diamonds and clubs, each from the ace to the king, and then the jokers, black and red by turns. `copies` of all of it, one after the other. */
export function deck(jokers = 0, copies = 1): string[] {
  const one = [...suits.flatMap((suit) => ranks.map(([letter]) => letter + letters[suit])), ...Array.from({ length: count(jokers, 0) }, (_, i) => JOKERS[i % 2 ? 1 : 0])];
  return Array.from({ length: count(copies, 1) }, () => one).flat();
}

/**
 * Numbers from a seed: xorshift with 32 bits, by G. Marsaglia, 2003. The same on every platform. They are for a game among friends, and not for money: 32 bits give
 * 4294967296 orders, and a deck has far more. The seed is the caller's, and never a clock's.
 */
export class Dice {
  #now: number;

  constructor(seed: number) {
    this.#now = seed >>> 0 || 2463534242;
  }
  /** From 1 to 4294967295. */
  next(): number {
    let now = this.#now;
    now ^= now << 13;
    now ^= now >>> 17;
    now ^= now << 5;
    this.#now = now >>> 0;
    return this.#now;
  }
  /** From 0 to count - 1, each as likely. */
  below(count: number): number {
    if (count <= 1) {
      return 0;
    }
    const all = 4294967295;
    const end = all - (all % count);
    let one = this.next() - 1;
    while (one >= end) {
      one = this.next() - 1; // Beyond the last whole number of times, or the first few would be likelier
    }
    return one % count;
  }
}
/** Which place each comes from: Fisher and Yates' way, from the last on. */
export function shuffled(count: number, seed: number): number[] {
  const all = Array.from({ length: Math.max(0, count) }, (_, i) => i);
  const dice = new Dice(seed);
  for (let i = all.length - 1; i > 0; i--) {
    const other = dice.below(i + 1);
    [all[i], all[other]] = [all[other] as number, all[i] as number];
  }
  return all;
}
/** The same things in another order, always the same one for the same seed. */
export const shuffle = <T>(cards: readonly T[], seed: number): T[] => shuffled(cards.length, seed).map((from) => cards[from] as T);

/** A sign on a card, in shares of the part that has them: to the right and down. `turned`: upside down, as those of the lower half are. */
export interface Sign {
  readonly x: number;
  readonly y: number;
  readonly turned: boolean;
}
/** Where that part is, in shares of the card, and where a corner has its letter and its sign. */
export const signPlaces = { left: 0.34, right: 0.66, top: 0.17, low: 0.83, indexX: 0.13, indexY: 0.12, indexSuit: 0.24 } as const;
/** As on every deck of the English pattern: three columns. Four at the sides are at thirds, and those between two rows lie halfway. None for a figure and a joker. */
export function signsOf(rank: Rank): Sign[] {
  const number = rank === "ace" ? 1 : Number(rank);
  if (!Number.isFinite(number)) {
    return [];
  }
  const middle: Readonly<Record<number, readonly number[]>> = { 1: [1 / 2], 2: [0, 1], 3: [0, 1 / 2, 1], 5: [1 / 2], 7: [1 / 4], 8: [1 / 4, 3 / 4], 9: [1 / 2], 10: [1 / 6, 5 / 6] };
  const sides = number < 4 ? [] : number < 6 ? [0, 1] : number < 9 ? [0, 1 / 2, 1] : [0, 1 / 3, 2 / 3, 1];
  const all = [...(middle[number] ?? []).map((y) => ({ x: 1 / 2, y })), ...sides.flatMap((y) => [{ x: 0, y }, { x: 1, y }])];
  return all.sort((a, b) => a.y - b.y || a.x - b.x).map((one) => ({ ...one, turned: one.y > 0.501 }));
}
