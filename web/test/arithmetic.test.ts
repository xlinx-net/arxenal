// @vitest-environment node
// What needs no component, no React and no page: dates, series, units, gradients and QR codes, by the catalogue's cases
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import * as colour from "../src/colour.ts";
import * as dates from "../src/dates.ts";
import * as gradient from "../src/gradient.ts";
import * as qr from "../src/qr.ts";
import * as sensors from "../src/sensors.ts";
import * as series from "../src/series.ts";
import { goneBy } from "../src/components/marquee.tsx";
import * as units from "../src/units.ts";
import { folder } from "../scripts/where.ts";

const read = <T>(name: string) => JSON.parse(readFileSync(join(folder, "cases", name), "utf8")) as T;
const day = (text: string) => dates.readDay(text);

describe("the modules for apps without a page", () => {
  it.each(["dates", "qr", "net", "colour", "letters", "series", "units", "gradient", "sensors", "scales", "music"])("%s brings neither React nor the rest of the kit", (name) => {
    const seen = new Set<string>();
    const follow = (path: string) => {
      if (seen.has(path)) {
        return;
      }
      seen.add(path);
      for (const [, from = ""] of readFileSync(path, "utf8").matchAll(/^(?:import|export)[^;]*? from "([^"]+)"/gm)) {
        expect(from, path).toMatch(/^\.\.?\//); // Nothing from outside
        follow(join(dirname(path), from));
      }
    };
    follow(join(import.meta.dirname, `../src/${name}.ts`));
    // The units and zones are the catalogue's, and only data
    expect([...seen].filter((path) => (/\/(react|components|generated)\//.test(path) && !path.endsWith("/generated/measures.ts")) || path.endsWith(".tsx"))).toEqual([]);
    expect(typeof document).toBe("undefined");
  });
});

describe("dates.json", () => {
  const cases = read<{
    days: { date: string; weekday: number; day_of_year: number; leap_year: boolean; week: [number, number]; week_from_sunday: [number, number] }[];
    between: { from: string; to: string; days: number }[];
    months_after: { from: string; months: number; gives: string }[];
    shown: { ms: number; left: string; gone: string; gone_with_tenths: string }[];
  }>("dates.json");
  const pair = ({ year, week }: { year: number; week: number }) => [year, week];

  it.each(cases.days.map((one) => [one.date, one] as const))("%s", (date, one) => {
    expect(dates.writeDay(day(date))).toBe(date);
    expect(dates.weekdayOf(day(date))).toBe(one.weekday);
    expect(dates.dayOfYear(day(date))).toBe(one.day_of_year);
    expect(dates.isLeap(day(date).year)).toBe(one.leap_year);
    expect(pair(dates.weekOf(day(date)))).toEqual(one.week);
    expect(pair(dates.weekOf(day(date), 0))).toEqual(one.week_from_sunday);
  });
  it("from one to another", () => {
    for (const { from, to, days } of cases.between) {
      expect(dates.daysBetween(day(from), day(to)), `${from} ${to}`).toBe(days);
      expect(dates.writeDay(dates.daysAfter(day(from), days))).toBe(to);
    }
    for (const { from, months, gives } of cases.months_after) {
      expect(dates.writeDay(dates.monthsAfter(day(from), months)), `${from} ${months}`).toBe(gives);
    }
  });
  it("lengths of time as a clock shows them", () => {
    for (const { ms, left, gone, gone_with_tenths } of cases.shown) {
      expect([dates.clockText(ms, false, true), dates.clockText(ms), dates.clockText(ms, true)], `${ms}`).toEqual([left, gone, gone_with_tenths]);
    }
  });
  it("every day of four centuries comes after the one before, and has the weekday and the week that it should", () => {
    let [now, weekday] = [day("1999-12-31"), 5];
    for (let i = 0; i < 146097; i++) {
      const next = dates.daysAfter(now, 1);
      weekday = (weekday + 1) % 7;
      const { week } = dates.weekOf(next);
      if (dates.weekdayOf(next) !== weekday || dates.daysBetween(now, next) !== 1 || week < 1 || week > 53) {
        expect.fail(dates.writeDay(next));
      }
      now = next;
    }
    expect(dates.writeDay(now)).toBe("2399-12-31");
  });
});

describe("series.json", () => {
  const cases = read<{
    scales: { values: (number | null)[]; from_zero: boolean; most: number; low: number; high: number; step: number }[];
    summaries: { values: (number | null)[]; count: number; low?: number; high?: number; last?: number; holes: number; ends_in_a_hole: boolean }[];
    nearest: { share: number; count: number; gives: number }[];
    spans: { values: (number | null)[]; least_step: number | null; low: number | null; high: number | null; shares: (number | null)[] }[];
    pieces: { values: (number | null)[]; pieces: series.Piece[] }[];
    newest: { count: number; room: number; each: number; first: number }[];
    strokes: { lengths: number[]; tiny: number[]; dot: string }[];
  }>("series.json");

  it.each(cases.scales.map((one) => [JSON.stringify([one.values, one.from_zero, one.most]), one] as const))("a scale for %s", (_, { values, from_zero, most, ...scale }) => {
    expect(series.scaleOf(values, from_zero, most)).toEqual(scale);
  });
  it("what there is to say, and what is nearest", () => {
    for (const { values, ends_in_a_hole: endsInAHole, ...said } of cases.summaries) {
      expect(series.summaryOf(values)).toMatchObject({ ...said, endsInAHole });
    }
    for (const { share, count, gives } of cases.nearest) {
      expect(series.nearest(share, count), `${share} ${count}`).toBe(gives);
    }
    expect(series.summaryOf([1, Number.NaN, 3])).toEqual({ count: 2, low: 1, high: 3, last: 3, holes: 1, endsInAHole: false });
  });
  it.each(cases.spans.map((one) => [JSON.stringify([one.values, one.least_step]), one] as const))("how far a line spans: %s", (_, { values, least_step, low, high, shares }) => {
    const span = series.spanOf(values, least_step);
    if (low !== null && high !== null) {
      expect(span.low).toBeCloseTo(low, 5);
      expect(span.high).toBeCloseTo(high, 5);
    }
    for (const [i, share] of shares.entries()) {
      if (share === null) {
        expect(series.isKnown(values[i])).toBe(false);
      } else {
        expect(series.shareOf(values[i] ?? Number.NaN, span.low, span.high)).toBeCloseTo(share, 3);
      }
    }
  });
  it("what a line is drawn through, how much of it, and how", () => {
    for (const { values, pieces } of cases.pieces) {
      expect(series.piecesOf(values), JSON.stringify(values)).toEqual(pieces);
    }
    for (const { count, room, each, first } of cases.newest) {
      expect(series.newest(count, room, each), `${count} in ${room} by ${each}`).toBe(first);
    }
    expect(series.strokes).toEqual(cases.strokes);
    expect(series.strokeOf(5)).toBe(series.strokes[1]);
  });
});

describe("units.json", () => {
  const cases = read<{
    converted: { value: number; factor: number; offset: number; shows: string; back: string }[];
    stepped: { value: number; step: number; steps: number; gives: number }[];
    written: { value: number; step: number; unit: string; shows: string }[];
    told: { shown: number; factor: number; offset: number; step: number; value: number; shows: string; again: number }[];
  }>("units.json");

  it("there and back", () => {
    for (const { value, shows, back, ...unit } of cases.converted) {
      const shown = units.fromBase(value, unit);
      expect(shown.toFixed(1), `${value}`).toBe(shows);
      expect(units.numberText(units.toBase(shown, unit), 0.001)).toBe(back);
    }
  });
  it("by steps", () => {
    for (const { value, step, steps, gives } of cases.stepped) {
      expect(units.stepped(value, step, steps), `${value} ${step} ${steps}`).toBe(gives);
    }
  });
  it.each(cases.written.map((one) => [one.shows, one] as const))("writes %s", (shows, { value, step, unit }) => {
    expect(units.numberText(value, step, unit)).toBe(shows);
  });
  it("what is told comes back as it was set", () => {
    for (const { shown, step, value, shows, again, ...unit } of cases.told) {
      expect(Number(units.toBase(shown, unit).toPrecision(9))).toBeCloseTo(value, 3);
      expect(units.numberText(units.fromBase(value, unit), step)).toBe(shows);
      expect(units.fromBase(units.toBase(shown, unit), unit)).toBe(again);
    }
  });
});

describe("gradients.json", () => {
  const cases = read<{ at: { gradient: string; place: number; color: string }[]; between: { gradient: string; place: number; color: string }[] }>("gradients.json");
  const parse = (text: string) => gradient.parse(text) ?? expect.fail(text);

  it("what colour is where, and where there is most room", () => {
    for (const { gradient: text, place, color } of cases.at) {
      expect(colour.rgbaText(gradient.colourAt(parse(text), place)), `${text} at ${place}`).toBe(color);
    }
    for (const { gradient: text, place, color } of cases.between) {
      const { at, rgba } = gradient.between(parse(text));
      expect([at, colour.rgbaText(rgba)], text).toEqual([place, color]);
    }
  });
});

describe("qr.json", () => {
  const levels = ["low", "medium", "quartile", "high"] as const;
  const cases = read<{
    most_bytes: Record<qr.Level, number[]>;
    format_bits: Record<qr.Level, number[]>;
    version_bits: { version: number; bits: number }[];
    correction: { data: number[]; count: number; gives: number[] }[];
    codes: { text: string; level: qr.Level; ask_version?: number; ask_mask?: number; version: number; mask: number; rows: string[]; why?: string }[];
  }>("qr.json");

  it("its numbers", () => {
    for (const level of levels) {
      expect(cases.most_bytes[level].map((_, i) => qr.mostBytes(i + 1, level))).toEqual(cases.most_bytes[level]);
      expect(cases.format_bits[level].map((_, i) => qr.formatBits(level, i))).toEqual(cases.format_bits[level]);
    }
    for (const { version, bits } of cases.version_bits) {
      expect(qr.versionBits(version)).toBe(bits);
    }
    for (const { data, count, gives } of cases.correction) {
      expect(qr.correction(data, count)).toEqual(gives);
    }
  });
  it.each(cases.codes.map((one) => [`${one.text.slice(0, 30)} (${one.text.length}) ${one.level} ${one.ask_mask ?? "any mask"}`, one] as const))("%s, dot by dot", (_, { text, level, ask_version, ask_mask, version, mask, rows, why }) => {
    const found = qr.encode(text, level, { version: ask_version, mask: ask_mask });
    if (why) {
      expect(found).toBeNull();
      return;
    }
    const code = found ?? expect.fail("too long");
    expect([code.version, code.mask, code.size]).toEqual([version, mask, rows.length]);
    const mine = rows.map((__, y) => [...code.dots.slice(y * code.size, (y + 1) * code.size)].map((dot) => (dot ? "#" : ".")).join(""));
    expect(mine).toEqual(rows);
  });
  it("as long as it can be, and no longer", () => {
    for (const level of levels) {
      const most = cases.most_bytes[level].at(-1) ?? 0;
      expect(qr.encode("x".repeat(most), level)?.version).toBe(10);
      expect(qr.encode("x".repeat(most + 1), level)).toBeNull();
    }
    expect(qr.encode("é".repeat(107), "medium")).toBeNull(); // Bytes count, and not letters
  });
});

// --- What sensors measure ----------------------------------------------------------------------------------------------------------

/** As ../catalogue/README.md says: a thousandth of the value, or 0.001 if that is more. Whole numbers and null are the same or wrong. */
function near(mine: number | null, wanted: number | null, why: string): void {
  if (mine === null || wanted === null || Number.isInteger(wanted) && Number.isInteger(mine)) {
    expect(mine, why).toBe(wanted);
  } else {
    expect(Math.abs(mine - wanted), `${why}: ${mine}, and not ${wanted}`).toBeLessThanOrEqual(Math.max(0.001, Math.abs(wanted) / 1000));
  }
}

describe("measures.json", () => {
  const cases = read<{
    quantities: Record<sensors.Quantity, sensors.MeasureUnit[]>;
    shown: { quantity: sensors.Quantity; value: number; unit: string; shows: string }[];
    rounded: { value: number; step: number; gives: number }[];
    spans: { from: number; to: number }[];
    among: { value: number; gives: number }[];
    changes: { samples: { at: number; value: number }[]; seconds: number; gives: number | null }[];
    ages: { seconds: number; words: string }[];
  }>("measures.json");

  it.each(cases.shown.map((one) => [`${one.value} as ${one.shows}`, one] as const))("%s", (_, { quantity, value, unit, shows }) => {
    expect(sensors.written(value, sensors.unitOf(quantity, unit))).toBe(shows);
  });
  it("has the first unit for one that it doesn't know", () => {
    for (const [quantity, units] of Object.entries(cases.quantities)) {
      expect(sensors.unitsOf(quantity as sensors.Quantity)).toEqual(units);
      expect(sensors.unitOf(quantity as sensors.Quantity, "furlong")).toEqual(units[0]);
      expect([units[0]?.factor, units[0]?.offset]).toEqual([1, 0]);
    }
  });
  it.each(cases.rounded.map((one) => [`${one.value} to ${one.step}`, one] as const))("rounds %s", (why, { value, step, gives }) => near(sensors.rounded(value, step), gives, why));
  it.each(cases.among.map((one) => [one.value, one.gives] as const))("%s is in the span %s", (value, gives) => {
    expect(sensors.among(cases.spans, value)).toBe(gives);
  });
  it.each(cases.changes.map((one) => [JSON.stringify(one.samples), one] as const))("a change over %s", (why, { samples, seconds, gives }) => near(sensors.change(samples, seconds), gives, why));
  it("what isn't a number is in no span, and isn't known", () => {
    expect(sensors.among(cases.spans, Number.NaN)).toBe(-1);
    expect(sensors.among([], 3)).toBe(-1);
    expect([Number.NaN, Number.POSITIVE_INFINITY, null, undefined, 0].map(sensors.known)).toEqual([null, null, null, null, 0]);
  });
  it("how old something is, by the largest unit", () => {
    for (const { seconds, words } of cases.ages) {
      const age = sensors.ageOf(seconds);
      expect(age ? `${age.n} ${age.n === 1 ? age.unit.slice(0, -1) : age.unit} ago` : "just now").toBe(words);
    }
  });
});

describe("air.json", () => {
  type Case = Record<string, number> & { gives: number | null; published?: number };
  const cases = read<Record<"altitude" | "at_sea_level" | "dew_point" | "heat_index" | "wind_chill", Case[]>>("air.json");
  const does: Record<keyof typeof cases, (one: Case) => number | null> = {
    altitude: ({ pressure = 0, reference }) => sensors.altitude(pressure, reference),
    at_sea_level: ({ pressure = 0, altitude = 0 }) => sensors.atSeaLevel(pressure, altitude),
    dew_point: ({ temperature = 0, humidity = 0 }) => sensors.dewPoint(temperature, humidity),
    heat_index: ({ temperature = 0, humidity = 0 }) => sensors.heatIndex(temperature, humidity),
    wind_chill: ({ temperature = 0, wind = 0 }) => sensors.windChill(temperature, wind),
  };
  /** How far a formula may be from what somebody else says of the same. */
  const apart = { altitude: 0.5, at_sea_level: 0, dew_point: 0.1, heat_index: 0.8, wind_chill: 0.5 };
  const all = (Object.keys(does) as (keyof typeof does)[]).flatMap((name) => cases[name].map((one) => [`${name} ${JSON.stringify({ ...one, source: undefined })}`, name, one] as const));

  it.each(all)("%s", (why, name, one) => {
    const mine = does[name](one);
    near(mine, one.gives, why);
    if (one.published !== undefined && mine !== null) {
      expect(Math.abs(mine - one.published), why).toBeLessThanOrEqual(apart[name]);
    }
  });
  it("there and back", () => {
    near(sensors.pressureAt(1000), 898.746, "ISO 2533");
    near(sensors.pressureAt(sensors.altitude(954.6, 1021) ?? 0, 1021), 954.6, "both ways");
    expect([sensors.pressureAt(12000), sensors.altitude(Number.NaN), sensors.dewPoint(Number.NaN, 50)]).toEqual([null, null, null]);
  });
});

describe("motion.json", () => {
  type Vector = [number, number, number];
  const cases = read<{
    tilt: { gravity: Vector; pitch: number | null; roll: number | null; off_level?: number }[];
    heading: { gravity: Vector; field: Vector; gives: number | null }[];
    points: { degrees: number; of_4: number; of_8: number; of_16: number }[];
    turn: { from: number; to: number; gives: number }[];
    gone_by: { words: number; gap: number; each: number; after: number; gives: number }[];
  }>("motion.json");

  it.each(cases.tilt.map((one) => [one.gravity.join(), one] as const))("tilted by gravity %s", (why, { gravity, pitch, roll, off_level }) => {
    const tilt = sensors.tiltOf(gravity);
    near(tilt && tilt.pitch, pitch, why);
    near(tilt && tilt.roll, roll, why);
    if (tilt && off_level !== undefined) {
      near(sensors.offLevel(tilt), off_level, why);
    }
  });
  it.each(cases.heading.map((one) => [`${one.gives}`, one] as const))("heading %s, however it is tilted", (why, { gravity, field, gives }) => {
    const mine = sensors.headingOf(gravity, field);
    if (mine === null || gives === null) {
      expect(mine).toBe(gives);
    } else {
      near(sensors.turn(gives, mine), 0, why); // 360 is 0
    }
  });
  it("how far words have gone by", () => {
    for (const { after, words, gap, each, gives } of cases.gone_by) {
      expect(goneBy(after, words, gap, each), `${words} after ${after}`).toBe(gives);
    }
  });
  it("which point is nearest, and the shorter way", () => {
    for (const { degrees, of_4, of_8, of_16 } of cases.points) {
      expect([4, 8, 16].map((points) => sensors.pointOf(degrees, points)), `${degrees}`).toEqual([of_4, of_8, of_16]);
    }
    for (const { from, to, gives } of cases.turn) {
      near(sensors.turn(from, to), gives, `${from} ${to}`);
    }
  });
});

describe("places.json and clocks.json", () => {
  const places = read<{ written: { degrees: number; decimal: string; minutes: string; seconds: string; negative: boolean }[] }>("places.json");
  const clocks = read<{ hands: { time: string; hour: number; minute: number; second: number | null; of_twelve: number }[]; invalid: string[] }>("clocks.json");

  it.each(places.written.map((one) => [one.degrees, one] as const))("%s degrees", (degrees, one) => {
    for (const form of ["decimal", "minutes", "seconds"] as const) {
      expect(sensors.placeText(degrees, form)?.text).toBe(one[form]);
    }
    expect(sensors.placeText(degrees, "decimal")?.negative).toBe(one.negative && !/^0\.0+°$/.test(one.decimal));
  });
  it("knows what is no place", () => {
    expect([sensors.placeText(Number.NaN, "decimal"), sensors.isPlace(91, 0), sensors.isPlace(0, Number.NaN), sensors.isPlace(-90, 180)]).toEqual([null, false, false, true]);
  });
  it.each(clocks.hands.map((one) => [one.time, one] as const))("the hands at %s", (time, { hour, minute, second, of_twelve }) => {
    const found = sensors.parseTime(time) ?? expect.fail("no time");
    const hands = sensors.handsOf(found);
    near(hands.hour, hour, "hour");
    near(hands.minute, minute, "minute");
    near(hands.second, second, "second");
    expect(sensors.hourOfTwelve(found.hour)).toBe(of_twelve);
  });
  it.each(clocks.invalid.map((one) => [one]))('"%s" is no time', (text) => expect(sensors.parseTime(text)).toBeNull());
});
