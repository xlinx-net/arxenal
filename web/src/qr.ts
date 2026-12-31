// QR codes from texts: versions 1 to 10 in byte mode, with all four levels. Nothing here needs React, the DOM or the rest of the kit. The
// cases are those of ../catalogue/cases/qr.json. Left out: larger ones, and the modes that pack digits, capitals and Kanji closer.

/** How much of it may be unreadable: about 7, 15, 25 or 30 percent. */
export type Level = "low" | "medium" | "quartile" | "high";
export interface Code {
  version: number;
  /** Dots across. */
  size: number;
  mask: number;
  /** Row by row, 1 for a dark one. */
  dots: Uint8Array;
}
export const LARGEST = 10;

/** Table 9 of the standard, by level and version: codewords of correction in each block, and how many blocks. */
const BLOCKS: Readonly<Record<Level, readonly (readonly [correction: number, count: number])[]>> = {
  low: [[7, 1], [10, 1], [15, 1], [20, 1], [26, 1], [18, 2], [20, 2], [24, 2], [30, 2], [18, 4]],
  medium: [[10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4], [18, 4], [22, 4], [22, 5], [26, 5]],
  quartile: [[13, 1], [22, 1], [18, 2], [26, 2], [18, 4], [24, 4], [18, 6], [22, 6], [20, 8], [24, 8]],
  high: [[17, 1], [28, 1], [22, 2], [16, 4], [22, 4], [28, 4], [26, 5], [26, 6], [24, 8], [28, 8]],
};
const CODEWORDS = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
/** Where the middle of the small squares is. */
const SQUARES = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
/** What the standard calls the levels. */
const LEVELS: Readonly<Record<Level, number>> = { low: 1, medium: 0, quartile: 3, high: 2 };

const blocksOf = (version: number, level: Level) => BLOCKS[level][version - 1] ?? [0, 1];
const dataCodewords = (version: number, level: Level): number => {
  const [correction, count] = blocksOf(version, level);
  return (CODEWORDS[version - 1] ?? 0) - correction * count;
};
/** Bits for how long it is, after the four that say that these are bytes. */
const lengthBits = (version: number) => (version < 10 ? 8 : 16);

export const mostBytes = (version: number, level: Level): number =>
  version >= 1 && version <= LARGEST ? Math.floor((dataCodewords(version, level) * 8 - 4 - lengthBits(version)) / 8) : 0;

/** In the field of 256 numbers that the standard uses. */
function times(a: number, b: number): number {
  let all = 0;
  for (let [left, right] = [a, b]; right; right >>= 1) {
    all ^= right & 1 ? left : 0;
    left = (left << 1) ^ (left & 0x80 ? 0x11d : 0);
  }
  return all;
}

/** The codewords by which some that can't be read are found again. */
export function correction(data: readonly number[], count: number): number[] {
  let generator = [...Array<number>(count - 1).fill(0), 1]; // The factor before the highest power is 1, and left out
  for (let i = 0, root = 1; i < count; i++, root = times(root, 2)) {
    generator = generator.map((one, j) => times(one, root) ^ (generator[j + 1] ?? 0));
  }
  let rest = Array<number>(count).fill(0);
  for (const one of data) {
    const by = one ^ (rest[0] ?? 0);
    rest = generator.map((factor, j) => (rest[j + 1] ?? 0) ^ times(factor, by));
  }
  return rest;
}

/** A value, and behind it what is left after dividing by a polynomial. */
function withRest(value: number, bits: number, by: number): number {
  let rest = value;
  for (let i = 0; i < bits; i++) {
    rest = (rest << 1) ^ ((rest >> (bits - 1)) & 1 ? by : 0);
  }
  return (value << bits) | (rest & ((1 << bits) - 1));
}
export const formatBits = (level: Level, mask: number): number => withRest((LEVELS[level] << 3) | mask, 10, 0x537) ^ 0x5412;
export const versionBits = (version: number): number => withRest(version, 12, 0x1f25);

const MASKS: readonly ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

class Drawing {
  readonly size: number;
  readonly dots: Uint8Array;
  readonly #fixed: Uint8Array;
  readonly #level: Level;

  constructor(version: number, level: Level) {
    this.size = 17 + 4 * version;
    this.dots = new Uint8Array(this.size ** 2);
    this.#fixed = new Uint8Array(this.size ** 2);
    this.#level = level;
    const { size } = this;
    for (let i = 0; i < size; i++) {
      this.#fix(6, i, i % 2 === 0); // The two lines that count the dots
      this.#fix(i, 6, i % 2 === 0);
    }
    for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]] as const) {
      this.#square(x, y, 4, (away) => away !== 2 && away !== 4);
    }
    const all = SQUARES[version - 1] ?? [];
    const last = size - 7;
    for (const x of all) {
      for (const y of all) {
        if (!((x === 6 && (y === 6 || y === last)) || (x === last && y === 6))) {
          this.#square(x, y, 2, (away) => away !== 1);
        }
      }
    }
    this.format(0); // Its place, for now
    for (let i = 0; version >= 7 && i < 18; i++) {
      const dark = ((versionBits(version) >> i) & 1) === 1;
      const [across, along] = [size - 11 + (i % 3), Math.floor(i / 3)];
      this.#fix(across, along, dark);
      this.#fix(along, across, dark);
    }
  }
  #square(x: number, y: number, reach: number, dark: (away: number) => boolean): void {
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        this.#fix(x + dx, y + dy, dark(Math.max(Math.abs(dx), Math.abs(dy))));
      }
    }
  }
  #fix(x: number, y: number, dark: boolean): void {
    if (x >= 0 && y >= 0 && x < this.size && y < this.size) {
      this.dots[y * this.size + x] = dark ? 1 : 0;
      this.#fixed[y * this.size + x] = 1;
    }
  }
  format(mask: number): void {
    const { size } = this;
    const bits = formatBits(this.#level, mask);
    for (let i = 0; i < 15; i++) {
      const dark = ((bits >> i) & 1) === 1;
      this.#fix(8, i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, dark);
      this.#fix(i < 8 ? size - 1 - i : i < 9 ? 7 : 14 - i, 8, dark);
    }
    this.#fix(8, size - 8, true);
  }
  /** In columns of two from the right, up and down, around all that is fixed. */
  fill(codewords: readonly number[]): void {
    let at = 0;
    for (let column = this.size - 1; column >= 1; column -= 2) {
      const right = column <= 6 ? column - 1 : column; // The line at 6 has a column of its own
      for (let step = 0; step < this.size; step++) {
        const y = (right + 1) & 2 ? step : this.size - 1 - step;
        for (const x of [right, right - 1]) {
          const place = y * this.size + x;
          if (!this.#fixed[place]) {
            this.dots[place] = ((codewords[at >> 3] ?? 0) >> (7 - (at & 7))) & 1;
            at++;
          }
        }
      }
    }
  }
  /** Twice is as before. */
  mask(which: number): void {
    for (let i = 0; i < this.dots.length; i++) {
      if (!this.#fixed[i] && MASKS[which]?.(i % this.size, Math.floor(i / this.size))) {
        this.dots[i] = 1 - (this.dots[i] ?? 0);
      }
    }
  }
  /** The standard's four rules for what is hard to read. */
  hardness(): number {
    const { size, dots } = this;
    let all = 0;
    let dark = 0;
    for (const across of [true, false]) {
      for (let i = 0; i < size; i++) {
        const at = (j: number) => dots[across ? i * size + j : j * size + i] ?? 0;
        let run = 0;
        for (let j = 0; j < size; j++) {
          run = j && at(j) === at(j - 1) ? run + 1 : 1; // Five or more alike
          all += run === 5 ? 3 : run > 5 ? 1 : 0;
        }
        for (let j = 0; j + 7 <= size; j++) {
          // What looks like one of the large squares, with four light ones beside it. Outside all is light
          if ([1, 0, 1, 1, 1, 0, 1].every((one, k) => at(j + k) === one)) {
            const light = (from: number) => [0, 1, 2, 3].every((k) => from + k < 0 || from + k >= size || !at(from + k));
            all += (light(j - 4) ? 40 : 0) + (light(j + 7) ? 40 : 0);
          }
        }
      }
    }
    for (let i = 0; i < dots.length; i++) {
      const here = dots[i];
      dark += here ?? 0;
      all += (i + 1) % size && i + size < dots.length && here === dots[i + 1] && here === dots[i + size] && here === dots[i + size + 1] ? 3 : 0;
    }
    return all + 10 * Math.floor(Math.abs(dark * 20 - dots.length * 10) / dots.length); // Each five percent away from half
  }
}

/** Four bits that say that these are bytes, how many, the bytes, and what fills it up. */
function dataOf(bytes: Uint8Array, version: number, level: Level): number[] {
  const all = Array<number>(dataCodewords(version, level)).fill(0);
  let at = 0;
  const put = (value: number, bits: number) => {
    for (let i = bits - 1; i >= 0; i--, at++) {
      all[at >> 3] = (all[at >> 3] ?? 0) | (((value >> i) & 1) << (7 - (at & 7)));
    }
  };
  put(4, 4);
  put(bytes.length, lengthBits(version));
  for (const one of bytes) {
    put(one, 8);
  }
  const from = Math.ceil(Math.min(at + 4, all.length * 8) / 8);
  for (let i = from; i < all.length; i++) {
    all[i] = (i - from) % 2 ? 0x11 : 0xec;
  }
  return all;
}

/** In blocks, each with its correction, and then the first of each, the second of each, and so on. */
function woven(data: readonly number[], version: number, level: Level): number[] {
  const [length, count] = blocksOf(version, level);
  const [shorter, longer] = [Math.floor(data.length / count), data.length % count];
  let from = 0;
  const parts = Array.from({ length: count }, (_, i) => data.slice(from, (from += shorter + (i >= count - longer ? 1 : 0)))); // The longer ones come last
  const turnedOver = (all: readonly (readonly number[])[]) => Array.from({ length: all.at(-1)?.length ?? 0 }, (_, i) => all.flatMap((one) => one[i] ?? [])).flat();
  return [...turnedOver(parts), ...turnedOver(parts.map((one) => correction(one, length)))];
}

/** Left out, it is the smallest version that the text fits into, and the mask that is easiest to read. */
export interface Asked {
  version?: number;
  mask?: number;
}
/** null if it is too long. A text goes in as UTF-8. */
export function encode(text: string, level: Level = "medium", asked: Asked = {}): Code | null {
  const { mask } = asked;
  const bytes = new TextEncoder().encode(text);
  const versions = asked.version ? [asked.version] : Array.from({ length: LARGEST }, (_, i) => i + 1);
  const version = versions.find((one) => bytes.length <= mostBytes(one, level));
  if (!version) {
    return null;
  }
  const drawing = new Drawing(version, level);
  drawing.fill(woven(dataOf(bytes, version, level), version, level));
  let best = mask ?? -1;
  for (let i = 0, least = Number.POSITIVE_INFINITY; mask === undefined && i < MASKS.length; i++) {
    drawing.format(i);
    drawing.mask(i);
    const hardness = drawing.hardness();
    if (hardness < least) {
      best = i;
      least = hardness;
    }
    drawing.mask(i);
  }
  drawing.format(best);
  drawing.mask(best);
  return { version, size: drawing.size, mask: best, dots: drawing.dots };
}
