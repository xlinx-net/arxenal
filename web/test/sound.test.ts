// @vitest-environment node
// Scales, ranges, notes, tempo, MIDI's values and shapes, by the catalogue's cases. No component, no React and no page
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as music from "../src/music.ts";
import * as scales from "../src/scales.ts";
import { Pickup, type TakesHold, TOUCH, Way, type WayOptions } from "../src/core/ranges.ts";
import type { Mark } from "../src/generated/options.ts";
import { folder } from "../scripts/where.ts";

const read = <T>(name: string) => JSON.parse(readFileSync(join(folder, "cases", name), "utf8")) as T;
/** A thousandth of the value, or 0.001 if that is more: README.md, "What a platform's test does with it". */
const near = (is: number, wanted: number, what = "") => expect(Math.abs(is - wanted), `${what}: ${is} for ${wanted}`).toBeLessThanOrEqual(Math.max(0.001, Math.abs(wanted) / 1000));

describe("scales.json", () => {
  interface Scale {
    why: string;
    scale: scales.RangeScale;
    min: number;
    max: number;
    unit: string;
    ways: { steps: number; value_at: number[]; written: string[] }[];
    at_of: { steps: number; values: { value: number; at: number; tie?: true }[] };
    nudged: { steps: number; from: { at: number; by: number; gives: number }[] };
  }
  const cases = read<{ tolerance: number; steps_if_nobody_says: number; tie: string; scales: Scale[]; not_a_scale: { why: string; scale: scales.RangeScale; min: number; max: number }[] }>("scales.json");

  it.each(cases.scales.map((one) => [one.why, one] as const))("%s", (_, one) => {
    const { min, max } = one;
    expect(scales.isScale(one.scale, min, max)).toBe(true);
    const scale = scales.fitted(one.scale, min, max);
    for (const { steps, value_at, written } of one.ways) {
      const way = new Way({ min, max, step: 1, scale: one.scale, steps });
      expect(value_at).toHaveLength(steps + 1);
      for (const [at, value] of value_at.entries()) {
        expect(Math.abs(scales.valueAt(scale, steps, at) - value), `${steps} ${at}`).toBeLessThanOrEqual(cases.tolerance * Math.max(Math.abs(min), Math.abs(max)));
        expect(scales.atOf(scale, steps, value), `${steps} ${at}`).toBe(at);
        expect(way.text(value, one.unit)).toBe(written[at]);
      }
    }
    for (const { value, at, tie } of one.at_of.values) {
      expect(scales.atOf(scale, one.at_of.steps, value), `${value}${tie ? ", in the middle" : ""}`).toBe(at);
    }
    for (const { at, by, gives } of one.nudged.from) {
      expect(scales.nudged(one.nudged.steps, at, by), `${at} ${by}`).toBe(gives);
    }
  });
  it.each(cases.not_a_scale.map((one) => [one.why, one] as const))("not one: %s", (_, { scale, min, max }) => {
    expect(scales.isScale(scale, min, max)).toBe(false);
    expect(scales.fitted(scale, min, max)).toEqual({ scale: "even", min, max });
  });
  it("has 200 steps if nobody says, and the lower one in the middle", () => {
    expect(scales.STEPS).toBe(cases.steps_if_nobody_says);
    expect(cases.tie).toBe("lower");
    expect(scales.stepAt(1, 0.5)).toBe(0);
  });
  it("writes a value as exactly as it takes to tell it from the next one, as xlinx does", () => {
    const way = new Way({ min: 20, max: 20000, step: 1, scale: "log" });
    expect([1, 2, 174, 199].map((at) => way.text(way.value(at), "Hz"))).toEqual(["20.7 Hz", "21.4 Hz", "8148 Hz", "19321 Hz"]);
    expect(way.text(440, "Hz")).toBe("440 Hz"); // Between two steps it is as it is
    const times = new Way({ min: 0.1, max: 10, step: 1, scale: "log", steps: 40 });
    expect(times.text(times.value(1))).toBe("0.11");
  });
});

describe("a control in the hand, as hands in ranges.json has it", () => {
  interface Told {
    at?: number;
    value?: number | null;
    takes_hold?: TakesHold;
    only_moved_to?: number;
    is: number | null;
    sets: boolean;
    has: boolean;
    shows: "up" | "down" | null;
  }
  const { hands, touch } = read<{ hands: { why: string; options: WayOptions; value: number | null; takes_hold: TakesHold; told: Told[] }[]; touch: number }>("ranges.json");
  it("counts from the same distance", () => {
    expect(TOUCH).toBe(touch);
  });
  it.each(hands.map((one) => [one.why, one] as const))("%s", (_, { options, value, takes_hold, told }) => {
    const way = new Way(options);
    const hand = new Pickup();
    let [now, how] = [value, takes_hold];
    for (const [i, one] of told.entries()) {
      let sets = false;
      if (one.at !== undefined) {
        if (hand.moved(way, one.at, now, how)) {
          sets = true;
          now = hand.target(way);
          hand.valueIs(way, now);
        }
      } else if (one.only_moved_to !== undefined) {
        hand.lies(way, one.only_moved_to, now);
      } else if (one.takes_hold) {
        how = one.takes_hold;
      } else {
        now = one.value ?? null;
        hand.valueIs(way, now);
      }
      const shows = { 1: "up", [-1]: "down", 0: null }[hand.way(way, now, how)];
      expect({ sets, has: hand.has(), shows }, `${i}: ${JSON.stringify(one)}`).toEqual({ sets: one.sets, has: one.has, shows: one.shows });
      if (one.is === null || now === null) {
        expect(now, String(i)).toBe(one.is);
      } else {
        expect(Math.abs(now - one.is), String(i)).toBeLessThanOrEqual(Math.max(1e-3, Math.abs(one.is) / 1000));
      }
    }
  });
});

describe("ranges.json", () => {
  interface At {
    value: number;
    at?: number;
  }
  interface Case {
    why: string;
    options: { min: number; max: number; step: number; scale?: scales.RangeScale; steps?: number; marks?: Mark[] };
    marks: (At & { word?: string })[];
    turned: { from: At; turns: number[]; gives: At[] }[];
    under: { share: number; gives: At }[];
    lit: { value: number; fill: "zero" | "start"; fill_from?: number; from: number; to: number }[];
    ruled: { most: number; gives: number[] };
  }
  const { ways } = read<{ ways: Case[] }>("ranges.json");

  it.each(ways.map((one) => [one.why, one] as const))("%s", (_, one) => {
    const way = new Way(one.options);
    const is = (value: number, wanted: At, what: string) => {
      near(value, wanted.value, what);
      expect(way.scaled ? way.at(value) : undefined, what).toBe(wanted.at);
    };
    expect(way.marks).toHaveLength(one.marks.length);
    for (const [i, mark] of one.marks.entries()) {
      is(way.marks[i]?.value ?? Number.NaN, mark, "mark");
      expect(way.marks[i]?.word).toBe(mark.word ?? "");
    }
    for (const { from, turns, gives } of one.turned) {
      let now = { value: from.value, leaving: 0 };
      for (const [i, by] of turns.entries()) {
        now = way.turned(now.value, by, now.leaving);
        is(now.value, gives[i] as At, `from ${from.value}, turn ${i}`);
      }
    }
    for (const { share, gives } of one.under) {
      is(way.under(share), gives, `under ${share}`);
    }
    for (const { value, fill, fill_from, from, to } of one.lit) {
      const lit = way.lit(value, fill, fill_from ?? null);
      near(lit.from, from, `${value} ${fill}`);
      near(lit.to, to, `${value} ${fill}`);
    }
    const ruled = way.ruled(one.ruled.most);
    expect(ruled).toEqual(one.ruled.gives);
  });
  it("a control in the hand has the value from where it reaches it, or goes past it", () => {
    const way = new Way({ min: 0, max: 100, step: 1 });
    const hand = new Pickup();
    expect([hand.moved(way, 20, 70), hand.way(way, 70)]).toEqual([false, 1]);
    expect([hand.moved(way, 90, 70), hand.way(way, 70)]).toEqual([true, 0]); // Past it in one go
    hand.valueIs(way, 10);
    expect(hand.way(way, 10)).toBe(-1);
  });
});

describe("music.json", () => {
  const cases = read<{
    notes: { note: number; hz: number; at_442: number; c3: string; c4: string; flat: string; black: boolean }[];
    parsed: { text: string; c3: number | null; c4: number | null }[];
    not_a_note: string[];
    nearest: { hz: number; note: number | null; cents?: number }[];
    cents: { from: number; to: number; cents: number }[];
    modes: { id: music.ModeId; notes: number[]; on_d: number[] }[];
    levels: { db: number; gain: number; published?: number }[];
    lengths: { part: number; dots: number; triplet: boolean; quarters: number; tempo: number; ms: number }[];
    places: { ticks: number; beats: number; unit: number; resolution: number; bar: number; beat: number; tick: number; text: string; ms_at_120: number }[];
    taps: { most: number; pause: number; each: { at: number[]; gives: (number | null)[] }[] };
    scaled: { value: number; from_bits: number; to_bits: number; gives: number; published?: string }[];
  }>("music.json");

  it("notes, their names and how high they are", () => {
    for (const { note, hz, at_442, c3, c4, flat, black } of cases.notes) {
      near(music.frequency(note), hz);
      near(music.frequency(note, 442), at_442);
      near(music.noteAt(hz) ?? Number.NaN, note);
      expect([music.nameOf(note), music.nameOf(note, "c4"), music.nameOf(note, "c3", true), music.isBlack(note)]).toEqual([c3, c4, flat, black]);
    }
    for (const { hz, note, cents } of cases.nearest) {
      const found = music.nearestNote(hz);
      expect(found?.note ?? null, `${hz}`).toBe(note);
      if (cents !== undefined) {
        expect(Math.abs((found?.cents ?? Number.NaN) - cents), `${hz}`).toBeLessThan(0.05);
      }
    }
    for (const { from, to, cents } of cases.cents) {
      near(music.cents(from, to) ?? Number.NaN, cents);
    }
  });
  it("notes that somebody typed", () => {
    for (const { text, c3, c4 } of cases.parsed) {
      expect([music.parseNote(text), music.parseNote(text, "c4")], text).toEqual([c3, c4]);
    }
    for (const text of cases.not_a_note) {
      expect(music.parseNote(text), text).toBeNull();
    }
  });
  it("modes, levels and lengths", () => {
    expect(music.modeIds).toEqual(cases.modes.map((one) => one.id));
    for (const { id, notes, on_d } of cases.modes) {
      expect(music.modes[id], id).toEqual(notes);
      expect(music.notesOf(2, id), id).toEqual(on_d);
    }
    for (const { db, gain, published } of cases.levels) {
      near(music.gain(db), gain);
      near(music.decibels(gain), db);
      near(music.gain(db), published ?? gain);
    }
    for (const { quarters, tempo, ms, ...length } of cases.lengths) {
      near(music.quarters(length), quarters);
      near(music.msOf(quarters, tempo), ms);
      near(music.quartersOf(ms, tempo), quarters);
    }
  });
  it("bars, beats and ticks", () => {
    for (const { ticks, beats, unit, resolution, text, ms_at_120, ...place } of cases.places) {
      const found = music.placeOf(ticks, { beats, unit }, resolution);
      expect(found, `${ticks}`).toEqual(place);
      expect(music.ticksOf(found, { beats, unit }, resolution)).toBe(ticks);
      expect(music.placeText(found)).toBe(text);
      near(music.msOfTicks(ticks, 120, resolution), ms_at_120);
    }
  });
  it("a tempo from taps, whose times the caller says", () => {
    expect([music.Taps.most, music.Taps.pause]).toEqual([cases.taps.most, cases.taps.pause]);
    for (const { at, gives } of cases.taps.each) {
      const taps = new music.Taps();
      for (const [i, ms] of at.entries()) {
        const tempo = taps.tap(ms);
        const wanted = gives[i] ?? null;
        expect(tempo === null, `${at} ${i}`).toBe(wanted === null);
        near(tempo ?? 0, wanted ?? 0, `${at} ${i}`);
      }
    }
  });
  it.each(cases.scaled.map((one) => [`${one.value} from ${one.from_bits} to ${one.to_bits} bits`, one] as const))("%s", (_, { value, from_bits, to_bits, gives }) => {
    expect(music.scaled(value, from_bits, to_bits)).toBe(gives);
  });
});

describe("shapes.json", () => {
  interface Span {
    from_x: number;
    from_y: number;
    to_x: number;
    to_y: number;
  }
  const cases = read<{
    least: number;
    held: number;
    envelopes: { why: string; stages: music.StageShape[]; spans: Span[]; shortest?: number; longest?: number }[];
    bends: { curve: number; at_quarters: number[] }[];
    times: { ms: number; shows: string }[];
    waves: { shape: music.WaveShape; at_eighths: number[] }[];
    columns: { why: string; samples: number[]; from: number; to: number; gives: music.Column[] }[];
    spectra: { levels: number[]; even: boolean; low: number; high: number; hz: number[]; gives: music.Column[] }[];
  }>("shapes.json");
  const columns = (is: music.Column[], wanted: music.Column[]) => {
    expect(is).toHaveLength(wanted.length);
    for (const [i, one] of wanted.entries()) {
      near(is[i]?.low ?? Number.NaN, one.low);
      near(is[i]?.high ?? Number.NaN, one.high);
    }
  };

  it.each(cases.envelopes.map((one) => [one.why, one] as const))("%s", (_, { stages, spans, shortest = 1, longest = 10000 }) => {
    expect([music.LEAST, music.HELD]).toEqual([cases.least, cases.held]);
    const times = new Way({ min: shortest, max: longest, step: 1, scale: "log" });
    const found = music.pictureOf(stages, (ms) => times.share(times.fit(ms)));
    expect(found).toHaveLength(spans.length);
    for (const [i, wanted] of spans.entries()) {
      const { fromX, fromY, toX, toY } = found[i] as music.StageSpan;
      for (const [is, should] of [[fromX, wanted.from_x], [fromY, wanted.from_y], [toX, wanted.to_x], [toY, wanted.to_y]] as const) {
        near(is, should, `stage ${i}`);
      }
    }
  });
  it("bends, lengths of time and turns of a wave", () => {
    for (const { curve, at_quarters } of cases.bends) {
      at_quarters.forEach((wanted, i) => near(music.bend(i / 4, curve), wanted, `${curve}`));
    }
    for (const { ms, shows } of cases.times) {
      expect(music.timeText(ms)).toBe(shows);
    }
    for (const { shape, at_eighths } of cases.waves) {
      at_eighths.forEach((wanted, i) => near(music.waveAt(shape, i / 8), wanted, shape));
      near(music.waveAt(shape, 1.125), at_eighths[1] ?? Number.NaN, shape);
    }
  });
  it.each(cases.columns.map((one) => [one.why, one] as const))("%s", (_, { samples, from, to, gives }) => columns(music.columnsOf(samples, from, to, gives.length), gives));
  it.each(cases.spectra.map((one) => [one.even, one] as const))("a spectrum, as far in Hz: %s", (_, { levels, even, low, high, hz, gives }) => {
    hz.forEach((wanted, i) => near(music.hzOf(i, levels.length, even, low, high), wanted));
    columns(music.spectrumOf(levels, even, low, high, gives.length), gives);
  });
});
