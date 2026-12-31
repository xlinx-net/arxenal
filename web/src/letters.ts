// Text by its letters, keys to type it with, and bytes in hex. Nothing here needs React, the DOM or the rest of the kit. A letter is one
// code point: an e with its accent is one, and so is an emoji. The rules are those of ../catalogue/cases/letters.json.

export const lettersOf = (text: string): string[] => [...text];
export const count = (text: string): number => lettersOf(text).length;
/** One line: no control characters, and no half of a pair. */
export const isText = (text: string): boolean => !/[\u0000-\u001f\u007f-\u009f]|\p{Surrogate}/u.test(text);
/** So many. */
export const first = (text: string, many: number): string => lettersOf(text).slice(0, Math.max(0, many)).join("");
/** Where a letter begins in a text of JavaScript, as a caret has it, and the other way round. */
export const unitsBefore = (text: string, index: number): number => first(text, index).length;
export const indexAt = (text: string, units: number): number => count(text.slice(0, units));

/** With another letter, or nothing, in place of the one that is there. */
export const put = (text: string, index: number, letter: string): string => lettersOf(text).toSpliced(index, 1, letter).join("");
/** Before the one that is there. */
export const insert = (text: string, index: number, letter: string): string => lettersOf(text).toSpliced(index, 0, letter).join("");
export const remove = (text: string, index: number): string => lettersOf(text).toSpliced(index, 1).join("");
/** a to z only. */
export const upper = (text: string): string => text.replace(/[a-z]/g, (letter) => letter.toUpperCase());

/** Whether each word of `wanted` is somewhere in the text. Capitals and small letters are the same, for a to z only. */
export function found(text: string, wanted: string): boolean {
  const all = upper(text);
  return upper(wanted)
    .split(" ")
    .every((word) => all.includes(word));
}

/**
 * A letter is chosen from a wheel. The last place of a text, and the free one after it, can also have nothing in them: that is how it gets
 * longer and shorter. Gives the text after so many steps at this place. `most`: letters that there may be.
 */
export function turned(text: string, index: number, steps: number, wheel: string, most: number): string {
  const [all, of] = [lettersOf(text), lettersOf(wheel)];
  const free = index >= all.length;
  if (!of.length || !steps || (free && all.length >= most)) {
    return text;
  }
  const places = of.length + (index + 1 >= all.length ? 1 : 0); // Nothing comes after the last one
  let now = free ? of.length : of.indexOf(all[index] ?? "");
  if (now < 0) {
    now = steps > 0 ? -1 : 0; // One that the wheel doesn't have: before the first, and after the last
  }
  const next = of[(((now + (steps % places)) % places) + places) % places] ?? "";
  return free ? text + next : put(text, index, next);
}

// --- Bytes in hex -------------------------------------------------------------------------------------------------------------------

/**
 * So many bytes, each as two digits, in capitals or not. ":", "-" or a space may be between bytes: the same one everywhere, at equal
 * distances. null for anything else.
 */
export function parseBytes(text: string, many: number): number[] | null {
  const separator = /[:\- ]/.exec(text)?.[0];
  const groups = separator ? text.split(separator) : [text];
  const long = groups[0]?.length ?? 0;
  const fits = groups.every((group, i) => /^(?:[0-9a-f]{2})+$/i.test(group) && (i === groups.length - 1 ? group.length <= long : group.length === long));
  const digits = groups.join("");
  return fits && digits.length === 2 * many ? Array.from({ length: many }, (_, i) => Number.parseInt(digits.slice(2 * i, 2 * i + 2), 16)) : null;
}

/** `group`: how many bytes are between two separators. */
export const bytesText = (bytes: readonly number[], separator = "", group = 1): string =>
  bytes.map((byte, i) => (i && i % Math.max(1, group) === 0 ? separator : "") + byte.toString(16).padStart(2, "0")).join("");

/** The id of the reason why a text isn't so many bytes, or null. */
export function whyNotBytes(text: string, many: number): "not_hex" | "wrong_separators" | "wrong_length" | null {
  if (parseBytes(text, many)) {
    return null;
  }
  return /[^0-9a-f:\- ]/i.test(text) ? "not_hex" : text.replace(/[:\- ]/g, "").length === 2 * many ? "wrong_separators" : "wrong_length";
}

// --- Keys ----------------------------------------------------------------------------------------------------------------------------

export type KeyLayout = "text" | "email" | "url" | "number" | "hex" | "digits";
export type KeyPage = "letters" | "numbers" | "signs";
/** wide: ten beside each other, as on a typewriter. round: seven, by the alphabet, for a round screen. tiny: thirteen, in few rows. */
export type KeyShape = "wide" | "round" | "tiny";

export interface KeyCap {
  does: "type" | "shift" | "delete" | "page" | "done";
  /** What it types. */
  text: string;
  /** Of one key. */
  width: number;
}
export interface KeyRow {
  keys: KeyCap[];
  /** The last one, which is narrower on a round screen. */
  low: boolean;
}

const key = (does: KeyCap["does"], width = 1, text = ""): KeyCap => ({ does, text, width });
const typing = (letters: string) => lettersOf(letters).map((letter) => key("type", 1, letter));
export const hasPages = (layout: KeyLayout): boolean => layout === "text" || layout === "email" || layout === "url";
export const keysAcross = (layout: KeyLayout, shape: KeyShape): number =>
  shape === "tiny" ? 13 : layout === "hex" ? 4 : !hasPages(layout) ? 3 : shape === "round" ? 7 : 10;
/** Letters, numbers, signs, and letters again. */
export const pageAfter = (page: KeyPage): KeyPage => (page === "letters" ? "numbers" : page === "numbers" ? "signs" : "letters");

const small: Record<"digits" | "number" | "hex", { tiny: string[]; other: string[] }> = {
  digits: { tiny: ["12345", "67890"], other: ["123", "456", "789", "0"] },
  number: { tiny: ["123456", "7890.-"], other: ["123", "456", "789", ".0-"] },
  hex: { tiny: ["01234567", "89abcdef"], other: ["0123", "4567", "89ab", "cdef"] },
};
const large: Record<KeyPage, Record<KeyShape, string[]>> = {
  letters: { wide: ["qwertyuiop", "asdfghjkl", "zxcvbnm"], round: ["abcdefg", "hijklmn", "opqrstu", "vwxyz"], tiny: ["abcdefghijklm", "nopqrstuvwxyz"] },
  numbers: { wide: ["1234567890", "-/:;()&@\"", ".,?!'*+="], round: ["1234567", "890-/:;", "()&@\".,", "?!'*+="], tiny: ["1234567890-/:", ";()&@\".,?!'*+"] },
  signs: { wide: ["#$%^_[]{}\\", "<>|~`", ""], round: ["#$%^_", "[]{}\\", "<>|~`", ""], tiny: ["#$%^_[]{}\\", "<>|~`="] },
};

/** What a layout has in its last row on every page, and so not above it. */
const low: Readonly<Partial<Record<KeyLayout, string>>> = { email: "@.-", url: ".-/" };

function lowRow(layout: KeyLayout, page: KeyPage, shape: KeyShape): KeyCap[] {
  const tiny = shape === "tiny";
  if (!hasPages(layout)) {
    return [key("delete", tiny ? 3 : 1.4), key("done", tiny ? 3 : 1.4)];
  }
  const space = shape === "wide" ? 6.4 : tiny ? 3.6 : 2.2;
  return [
    ...(tiny && page === "letters" ? [key("shift", 1.4)] : []),
    ...(tiny ? [key("delete", 1.4)] : []),
    key("page", tiny ? 3.2 : 1.4),
    ...(layout === "text" ? [key("type", space, " ")] : typing(low[layout] ?? "")),
    key("done", tiny ? 2.4 : shape === "wide" ? 2 : 1.4),
  ];
}

/** Always as many rows on each page, so that what is in the last one stays where it is. */
export function keysOf(layout: KeyLayout, page: KeyPage, shape: KeyShape): KeyRow[] {
  const plain = layout === "digits" || layout === "number" || layout === "hex";
  const rows = plain ? small[layout][shape === "tiny" ? "tiny" : "other"].map(typing) : large[page][shape].map((row) => typing(row).filter(({ text }) => !low[layout]?.includes(text)));
  const last = rows.at(-1);
  if (!plain && shape !== "tiny" && last) {
    // What isn't a letter is at the ends of the last row
    const width = shape === "round" && page !== "signs" ? 1 : 1.5;
    if (page === "letters") {
      last.unshift(key("shift", width));
    }
    last.push(key("delete", width));
  }
  return [...rows.map((keys) => ({ keys, low: false })), { keys: lowRow(layout, page, shape), low: true }];
}

// The end of each is next to nothing: what a text of this kind goes on with
const LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const wheels: Readonly<Record<KeyLayout, string>> = {
  text: `${LETTERS}.,-_'"!?@&()/:;+*=#$%<>[]{}\\|^~\` `,
  email: `${LETTERS}-_+!#$%&'*/=?^\`{|}~"(),:;<>[]\\.@`,
  url: `${LETTERS}_~?&=%#+@!$'()*,;"<>[]{}\\|^\`:-/.`,
  number: "0123456789-.",
  hex: "0123456789abcdef",
  digits: "0123456789",
};
/** All that a layout has, for a dial. */
export const wheelOf = (layout: KeyLayout): string => wheels[layout];
/** On any page, also with shift. */
export const hasKey = (layout: KeyLayout, letter: string): boolean => count(letter) === 1 && wheels[layout].includes(letter);
