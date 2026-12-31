// Where the keys of a piano lie, and what MPE makes of a finger on them. Nothing here needs React, the DOM or the rest of the kit. The rules are those of `boards` and
// `mpe` in ../catalogue/cases/music.json.

const NOTES = 128;
const isBlack = (note: number): boolean => [1, 3, 6, 8, 10].includes(((note % 12) + 12) % 12);
/** How many white ones there are below it, counted from note 0. Below 0 for one that is lower. */
const whitesBelow = (note: number): number => Math.floor(note / 12) * 7 + ([0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6][((note % 12) + 12) % 12] ?? 0);
const between = (least: number, value: number, most: number) => Math.min(Math.max(least, value), most);

/**
 * The keys from one note to another, across a width from 0 to 1. What draws keys, lets notes fall on them or bends between them goes by this, so with the same two notes
 * they lie over each other. An end that is black gets the white one beyond it.
 */
export class Board {
  /** How wide a black one is, of a white one, and how far down it reaches. */
  static readonly black = 0.6;
  readonly from: number;
  readonly to: number;
  readonly whites: number;

  constructor(from = 48, to = 72) {
    const low = between(0, Math.trunc(from) || 0, NOTES - 1);
    const high = between(low, Math.trunc(to) || 0, NOTES - 1);
    this.from = isBlack(low) ? low - 1 : low;
    this.to = isBlack(high) ? high + 1 : high;
    this.whites = whitesBelow(this.to + 1) - whitesBelow(this.from);
  }
  get keys(): number {
    return this.to - this.from + 1;
  }
  has(note: number): boolean {
    return note >= this.from && note <= this.to;
  }
  /** How many white ones lie to the left of it. A black one lies over the edge there. */
  #before(note: number): number {
    return whitesBelow(note) - whitesBelow(this.from);
  }
  /** From 0 to 1. Also of notes beyond its ends, as if it went on. */
  middle(note: number): number {
    return (this.#before(note) + (isBlack(note) ? 0 : 0.5)) / this.whites;
  }
  /** Where one is, in shares of all of them. */
  box(note: number): { left: number; width: number; black: boolean } {
    const black = isBlack(note);
    const width = (black ? Board.black : 1) / this.whites;
    return { left: this.middle(note) - width / 2, width, black };
  }
  /** Which key a finger is on: `up` from 0, the edge towards the player, to 1. The black ones are over the others and reach down to 0.4. -1 beside them. */
  under(x: number, up: number): number {
    if (!(x >= 0 && x < 1 && up >= 0 && up <= 1)) {
      return -1;
    }
    const at = x * this.whites;
    let found = -1;
    for (let note = this.from; note <= this.to; note++) {
      const left = this.#before(note);
      if (isBlack(note) ? up >= 1 - Board.black && Math.abs(at - left) <= Board.black / 2 : found < 0 && at >= left && at < left + 1) {
        found = note;
      }
    }
    return found; // The one that lies over the right edge of a white one comes after it
  }
  /** Between the middles of two keys it is straight, so 60.5 is halfway from C to C sharp. Of the 12 notes some lie farther from each other than others. */
  pitch(x: number): number {
    if (!Number.isFinite(x)) {
      return this.from;
    }
    const at = between(-1, x, 2);
    let note = this.from;
    if (this.to > this.from) {
      while (note < this.to - 1 && this.middle(note + 1) < at) {
        note++;
      }
      if (this.middle(note) > at) {
        note = this.from - 1; // Before the middle of the first one it goes on as from the note below
      } else if (at > this.middle(this.to)) {
        note = this.to;
      }
    }
    const [low, high] = [this.middle(note), this.middle(note + 1)];
    return note + (at - low) / (high - low);
  }
}
