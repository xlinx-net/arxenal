// Gradients as numbers and text. Nothing here needs React, the DOM or the rest of the kit. The rules are those of ../catalogue/cases/gradients.json.
import * as colour from "./colour.ts";
import { clamp } from "./core/text.ts";

/** A colour, 0xRRGGBBAA, and its place from 0 to 1. */
export interface Stop {
  at: number;
  rgba: number;
}
export const LEAST = 2;
export const MOST = 8;

/** "40%" or "12.5%" */
function placeOf(text: string): number | null {
  const percent = /^\d[\d.]*%$/.test(text) && text.length <= 8 && text.split(".").length <= 2 ? Number.parseFloat(text) : Number.NaN;
  return percent <= 100 ? Math.fround(Math.fround(percent) / 100) : null; // With the 32 bits of the original, so that a half is rounded as there
}

/** "#ff0000 0%, #0000ff 100%", in order. Without any places they are at equal distances. */
export function parse(text: string): Stop[] | null {
  const all: Stop[] = [];
  let placed = 0;
  for (const part of text.split(",")) {
    const one = part.replace(/^ +| +$/g, "");
    const gap = one.indexOf(" ");
    const found = colour.parse(gap < 0 ? one : one.slice(0, gap));
    const at = gap < 0 ? 0 : placeOf(one.slice(gap).trim());
    if (!found || at === null || (gap >= 0 && at < (all.at(-1)?.at ?? 0))) {
      return null;
    }
    placed += gap < 0 ? 0 : 1;
    all.push({ at, rgba: found.rgba });
  }
  if (all.length < LEAST || all.length > MOST || (placed && placed !== all.length)) {
    return null;
  }
  return placed ? all : all.map(({ rgba }, i) => ({ at: Math.fround(i / (all.length - 1)), rgba }));
}

/** A place in percent, to a tenth. */
export const percentOf = (at: number): number => Math.round(Math.fround(Math.fround(at) * 1000)) / 10;

export const write = (stops: readonly Stop[], alpha: boolean): string =>
  stops.map(({ at, rgba }) => `${alpha ? colour.rgbaText(rgba) : colour.rgbText(colour.rgbOf(rgba))} ${percentOf(at)}%`).join(", ");

/** The colour at a place. Each channel goes straight from one to the next, and beyond the ends it is that of the end. */
export function colourAt(stops: readonly Stop[], place: number): number {
  const next = stops.findIndex((one) => one.at > place);
  const [a, b] = [stops[next < 0 ? stops.length - 1 : next - 1], stops[next]];
  if (!a || !b) {
    return (a ?? b)?.rgba ?? 0;
  }
  const part = (place - a.at) / (b.at - a.at);
  return [24, 16, 8, 0].reduce((all, shift) => {
    const [from, to] = [(a.rgba >>> shift) & 255, (b.rgba >>> shift) & 255];
    return (all | (Math.round(Math.fround(from + (to - from) * part)) << shift)) >>> 0;
  }, 0);
}

/** Where there is most room, with the colour that is there. */
export function between(stops: readonly Stop[]): Stop {
  let widest = -1;
  let middle = 0.5;
  for (let i = 0; i <= stops.length; i++) {
    const [from, to] = [stops[i - 1]?.at ?? 0, stops[i]?.at ?? 1]; // Also before the first and after the last
    if (to - from > widest + 1e-6) {
      widest = to - from;
      middle = (from + to) / 2;
    }
  }
  const at = clamp(0, Math.round(middle * 100) / 100, 1);
  return { at, rgba: colourAt(stops, at) };
}
