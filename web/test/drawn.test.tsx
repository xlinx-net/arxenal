// What is drawn, held to what ../catalogue/cases/drawn.json says of it. It reads the shapes that are in the page, and not the functions that work them out:
// a picture that is the wrong way round looks as good as the right one
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Attitude, Cell, Envelope, type EnvelopeStage, Keys, type RangeScale, skinIds, StereoMeter } from "../src/index.ts";
import { query, show } from "./help.tsx";
import { folder } from "../scripts/where.ts";

interface Place {
  x: number;
  y: number;
  is: string;
}
const cases = JSON.parse(readFileSync(join(folder, "cases/drawn.json"), "utf8")) as {
  horizon: { pitch: number; roll: number; higher_end: "left" | "right" | "neither"; crosses: number | null; places: Place[] }[];
  cell_bar: { amount: number; two_sided: boolean; from: number; to: number }[];
  envelope: { stages: (EnvelopeStage & { id: string })[]; places: Place[] }[];
  meter: { hangs: boolean; min: number; max: number; scale: RangeScale; value: number; from: number; to: number }[];
  keys: { from: number; to: number; each: { note: number; black: boolean; middle: number }[] };
};
const number = (element: Element, name: string) => Number(element.getAttribute(name));

type Point = readonly [x: number, y: number];
/** What the transforms of an element and of all that it is in do to a point of it, in the units of its picture. */
function placed(element: Element, [px, py]: Point): Point {
  let [x, y] = [px, py];
  for (let at: Element | null = element; at && !(at instanceof SVGSVGElement); at = at.parentElement) {
    const { transform = "" } = (at as SVGElement).style;
    for (const [, name = "", given = ""] of [...transform.matchAll(/(\w+)\(([^)]*)\)/g)].reverse()) {
      const values = given.split(",").map((one) => Number.parseFloat(one));
      if (name === "rotate") {
        const turn = ((values[0] ?? 0) * Math.PI) / 180;
        [x, y] = [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
      } else if (name === "translate") {
        [x, y] = [x + (values[0] ?? 0), y + (values[1] ?? 0)];
      } else {
        throw new Error(`What does ${name} do?`);
      }
    }
  }
  return [x, y];
}

describe("a horizon", () => {
  it.each(cases.horizon.map((one) => [`${one.pitch} up and ${one.roll} to the right`, one] as const))("%s", (_, { pitch, roll, higher_end, crosses, places }) => {
    show(<Attitude label="Boat" pitch={pitch} roll={roll} size={200} />, { motion: "none" });
    const radius = number(query(".arx-attitude-sky"), "r");
    const ground = query(".arx-attitude-ground");
    const wide = number(ground, "width") / 2;
    const [left, right] = [placed(ground, [-wide, 0]), placed(ground, [wide, 0])];
    // The edge between them. The ground is on the side of what is further down in its own picture
    const below = placed(ground, [0, number(ground, "height")]);
    const [dx, dy] = [right[0] - left[0], right[1] - left[1]];
    const side = ([x, y]: Point) => dx * (y - left[1]) - dy * (x - left[0]);
    for (const { x, y, is } of places) {
      expect(Math.sign(side([x * radius, y * radius])) === Math.sign(side(below)) ? "ground" : "sky", `${x} ${y}`).toBe(is);
    }
    const ends = dx < 0 ? [right, left] : [left, right];
    const by = (ends[0]?.[1] ?? 0) - (ends[1]?.[1] ?? 0); // Down is more on a screen
    expect(Math.abs(by) < 1e-6 || Math.abs(dx) < 1e-6 ? "neither" : by > 0 ? "right" : "left").toBe(higher_end);
    if (crosses !== null && Math.abs(dx) > 1e-6) {
      expect((left[1] - (dy * left[0]) / dx) / radius).toBeCloseTo(crosses, 2);
    }
  });
});

describe("a cell's bar", () => {
  it.each(cases.cell_bar.map((one) => [`${one.amount}, ${one.two_sided ? "from the middle" : "from the left"}`, one] as const))("%s", (_, { amount, two_sided, from, to }) => {
    show(<Cell label="Kick" defaultOn defaultAmount={amount} twoSided={two_sided} />);
    const lit = document.querySelector(".arx-cell-much");
    const all = number(query(".arx-cell-rest"), "width");
    expect(lit ? number(lit, "x") / all : from).toBeCloseTo(from, 3);
    expect(lit ? (number(lit, "x") + number(lit, "width")) / all : to).toBeCloseTo(to, 3);
    expect(lit === null).toBe(from === to);
  });
});

describe("an envelope", () => {
  const points = (path: Element): Point[] => [...(path.getAttribute("d") ?? "").matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
  it.each(cases.envelope.map((one) => [one.stages.map((stage) => stage.curve ?? 0).join(" "), one] as const))("with curves %s", (_, { stages, places }) => {
    show(<Envelope label="Filter" defaultStages={stages} />);
    const line = points(query(".arx-picture-drawn"));
    const [, , wide = 0, high = 0] = (query(".arx-envelope-in > svg").getAttribute("viewBox") ?? "").split(" ").map(Number);
    const at = (x: number) => {
      const next = line.findIndex(([to]) => to >= x);
      const [[x0, y0], [x1, y1]] = [line[Math.max(0, next - 1)] ?? [0, 0], line[next] ?? [0, 0]];
      return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    };
    for (const { x, y, is } of places) {
      expect((1 - y) * high < at(x * wide) ? "above" : "below", `${x} ${y}`).toBe(is);
    }
    // What is below the line is the same line, down to the ground
    expect(points(query(".arx-picture-area")).slice(0, line.length)).toEqual(line);
  });
});

describe("a meter", () => {
  it.each(cases.meter.map((one) => [`${one.value}${one.hangs ? ", hanging" : ""}`, one] as const))("%s", (_, { hangs, min, max, scale, value, from, to }) => {
    for (const upright of [false, true]) {
      const { unmount } = show(<StereoMeter label="Out" left={value} min={min} max={max} scale={scale} hangs={hangs} upright={upright} />);
      const { style } = query(".arx-stereo-bar > .arx-track");
      expect(Number(style.getPropertyValue("--from"))).toBeCloseTo(from, 3);
      expect(Number(style.getPropertyValue("--to"))).toBeCloseTo(to, 3);
      unmount();
    }
  });
});

describe("the keys of a piano", () => {
  it("are where they are on one, and the black ones over the others", () => {
    show(<Keys from={cases.keys.from} to={cases.keys.to} />);
    const all = [...document.querySelectorAll<HTMLElement>(".arx-piano-key")];
    expect(all).toHaveLength(cases.keys.each.length);
    for (const [i, { black, middle }] of cases.keys.each.entries()) {
      const { style, dataset } = all[i] as HTMLElement;
      expect(dataset.arxBlack !== undefined).toBe(black);
      expect((Number.parseFloat(style.left) + Number.parseFloat(style.width) / 2) / 100).toBeCloseTo(middle, 2);
    }
  });
});

it("is drawn so in every skin, as none of this is a matter of taste", () => {
  for (const skin of skinIds.filter((id) => id !== "ink")) {
    const { unmount } = show(<Attitude label="Boat" pitch={0} roll={20} size={200} />, { skin, motion: "none" });
    expect(placed(query(".arx-attitude-ground"), [100, 0])[1]).toBeLessThan(0); // Its right end is higher
    unmount();
  }
});
