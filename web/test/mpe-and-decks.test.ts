// @vitest-environment node
// Where keys lie, MIDI Polyphonic Expression, and playing cards, by the catalogue's cases. No component, no React and no page
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Board } from "../src/board.ts";
import * as decks from "../src/decks.ts";
import * as mpe from "../src/mpe.ts";
import { wordsFor, type WordId } from "../src/core/words.ts";
import { folder } from "../scripts/where.ts";

const read = <T>(name: string) => JSON.parse(readFileSync(join(folder, "cases", name), "utf8")) as T;
const near = (is: number, wanted: number, what: string) => expect(Math.abs(is - wanted), `${what}: ${is} for ${wanted}`).toBeLessThanOrEqual(Math.max(0.001, Math.abs(wanted) / 1000));

interface Music {
  boards: { from: number; to: number; has_from: number; has_to: number; whites: number; keys: { note: number; middle: number }[]; at: { x: number; pitch: number; low: number; high: number }[] }[];
  mpe: {
    bend_range: number;
    manager_bend_range: number;
    slide_controller: number;
    zones: { published: string; steps: { zone: mpe.Zone; members: number; bytes: number[]; lower: number[]; upper: number[] }[] }[];
    bends: { semitones: number; range: number; bend: number; bytes_on_channel_3: number[] }[];
    set_bend_range: number[];
    channels: { members: number[]; steps: ({ begins: number; gets: number } | { ends: number; on: number })[] };
    fingers: { from: number; to: number; bends: { note: number; began: number; x: number; bend: number }[]; slides: { began: number; up: number; absolute: number; relative: number }[] };
  };
}
const music = read<Music>("music.json");

describe("boards", () => {
  it.each(music.boards.map((one) => [`${one.from} to ${one.to}`, one] as const))("%s", (_, one) => {
    const board = new Board(one.from, one.to);
    expect([board.from, board.to, board.whites, board.keys]).toEqual([one.has_from, one.has_to, one.whites, one.keys.length]);
    for (const { note, middle } of one.keys) {
      near(board.middle(note), middle, `the middle of ${note}`);
      const { left, width } = board.box(note);
      near(left + width / 2, middle, `the box of ${note}`);
    }
    for (const { x, pitch, low, high } of one.at) {
      near(board.pitch(x), pitch, `the pitch at ${x}`);
      expect([board.under(x, 0.1), board.under(x, 0.9)], `the keys at ${x}`).toEqual([low, high]);
    }
  });
  it("knows nothing where nobody said a number", () => {
    expect(new Board().pitch(Number.NaN)).toBe(48);
    expect(new Board().under(Number.NaN, 0.5)).toBe(-1);
  });
});

describe("mpe", () => {
  const { zones, bends, channels, fingers } = music.mpe;
  it("has its numbers", () => {
    expect([mpe.BEND, mpe.MANAGER_BEND, mpe.SLIDE]).toEqual([music.mpe.bend_range, music.mpe.manager_bend_range, music.mpe.slide_controller]);
    expect(mpe.bendRange(3, 48).flat()).toEqual(music.mpe.set_bend_range);
  });
  it.each(zones.map((one) => [one.published, one.steps] as const))("the zones of %s", (_, steps) => {
    let now: mpe.Zones = { lower: 0, upper: 0 };
    for (const { zone, members, bytes, lower, upper } of steps) {
      expect(mpe.configuration(zone, members).flat()).toEqual(bytes);
      now = mpe.configured(now, zone, members);
      expect([mpe.membersOf(now, "lower"), mpe.membersOf(now, "upper")]).toEqual([lower, upper]);
    }
  });
  it.each(bends)("bends $semitones of $range", ({ semitones, range, bend, bytes_on_channel_3 }) => {
    expect(mpe.bendOf(semitones, range)).toBe(bend);
    expect(mpe.bend(3, semitones, range)).toEqual(bytes_on_channel_3);
  });
  it("gives each note a channel", () => {
    const all = new mpe.Channels(channels.members);
    for (const step of channels.steps) {
      if ("begins" in step) {
        expect(all.take(step.begins), JSON.stringify(step)).toBe(step.gets);
      } else {
        all.giveBack(step.on, step.ends);
      }
    }
    expect(new mpe.Channels([]).take(60)).toBe(0);
  });
  it.each(fingers.bends)("a finger on $note from $began to $x", ({ note, began, x, bend }) => {
    near(mpe.bendAt(new Board(fingers.from, fingers.to), note, began, x), bend, "its bend");
  });
  it.each(fingers.slides)("a finger that slides from $began to $up", ({ began, up, absolute, relative }) => {
    near(mpe.slideAt(began, up, false), absolute, "as it is");
    near(mpe.slideAt(began, up, true), relative, "from where it began");
  });
  it("writes the bytes of a note", () => {
    expect([mpe.noteOn(2, 60, 0), mpe.noteOff(2, 60, 64), mpe.pressure(2, 1), mpe.slide(16, 0.5)]).toEqual([[0x91, 60, 1], [0x81, 60, 64], [0xd1, 127], [0xbf, 74, 64]]);
  });
});

interface Cards {
  cards: { code: string; suit?: string; rank?: string; red: boolean; says: string }[];
  not_a_card: string[];
  dice: { seed: number; gives: number[]; in_place_of_0: number; below: { seed: number; each: { count: number; gives: number }[] } };
  shuffled: { seed: number; count: number; from: number[] }[];
  signs: { left: number; right: number; top: number; low: number; index_x: number; index_y: number; index_suit: number; each: { rank: decks.Rank; signs: decks.Sign[] }[] };
}
const cards = read<Cards>("cards.json");

describe("cards", () => {
  it("has them all, in their order", () => {
    expect(decks.deck(2)).toEqual(cards.cards.map((one) => one.code));
    expect(decks.deck(0, 2)).toHaveLength(104);
    for (const { code, suit, rank, red, says } of cards.cards) {
      const face = decks.parseCard(code);
      expect(face).toEqual({ rank: rank ?? "joker", suit: suit ?? null, red });
      expect(decks.parseCard(code.toLowerCase())).toEqual(face);
      const words = suit ? wordsFor("card_name", { rank: wordsFor(`rank_${rank}` as WordId), suit: wordsFor(`suit_${suit}` as WordId) }) : wordsFor(red ? "card_joker_red" : "card_joker");
      expect(words).toBe(says);
    }
    expect(cards.not_a_card.map(decks.parseCard)).toEqual(cards.not_a_card.map(() => null));
  });
  it("throws the same dice", () => {
    const { seed, gives, in_place_of_0, below } = cards.dice;
    const dice = new decks.Dice(seed);
    expect(gives.map(() => dice.next())).toEqual(gives);
    expect(new decks.Dice(0).next()).toBe(new decks.Dice(in_place_of_0).next());
    const other = new decks.Dice(below.seed);
    expect(below.each.map(({ count }) => other.below(count))).toEqual(below.each.map((one) => one.gives));
  });
  it.each(cards.shuffled.map((one) => [one.seed, one.count, one.from] as const))("shuffles with %i", (seed, count, from) => {
    expect(decks.shuffled(count, seed)).toEqual(from);
    const deck = decks.deck(2);
    expect(decks.shuffle(deck.slice(0, count), seed)).toEqual(from.map((at) => deck[at]));
  });
  it("knows where the signs lie", () => {
    const { each, left, right, top, low, index_x, index_y, index_suit } = cards.signs;
    expect(decks.signPlaces).toEqual({ left, right, top, low, indexX: index_x, indexY: index_y, indexSuit: index_suit });
    for (const { rank, signs } of each) {
      const mine = decks.signsOf(rank);
      expect(mine.map((one) => one.turned), rank).toEqual(signs.map((one) => one.turned));
      for (const [i, { x, y }] of signs.entries()) {
        near(mine[i]?.x ?? -1, x, `${rank}, sign ${i + 1}`);
        near(mine[i]?.y ?? -1, y, `${rank}, sign ${i + 1}`);
      }
    }
    expect([decks.signsOf("king"), decks.signsOf("joker")]).toEqual([[], []]);
  });
});
