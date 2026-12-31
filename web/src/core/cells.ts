// How a lit pad looks. Those of a tone are in the catalogue, so only a colour of the app's own is worked out here, as the catalogue does it.
import type { Tone } from "../generated/options.ts";
import { clamp } from "./text.ts";
import type { CellLook, Skin } from "./theme.ts";

/** Which of the three a component is drawn on. */
export type GroundName = keyof Skin["derived"];

const partsOf = (color: string) => [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
export const mix = (from: string, to: string, percent: number): string => {
  const end = partsOf(to);
  return `#${partsOf(from)
    .map((part, i) => part + Math.trunc((((end[i] ?? 0) - part) * percent) / 100))
    .map((part) => part.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
};
function luminance(color: string): number {
  const [r = 0, g = 0, b = 0] = partsOf(color).map((part) => {
    const x = part / 255;
    return x * (x * (x * 0.305306011 + 0.682171111) + 0.012522878); // Close to sRGB's curve
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** The colour, or as much nearer to black or white as it takes to be read on that. */
export function readable(color: string, behind: string, least: number): string {
  const end = contrast("#FFFFFF", behind) >= contrast("#000000", behind) ? "#FFFFFF" : "#000000";
  for (let percent = 0; percent < 100; percent += 10) {
    const now = mix(color, end, percent);
    if (contrast(now, behind) >= least) {
      return now;
    }
  }
  return end;
}

/** On, it is lit, and more so with more. Off, it is only an edge, and what it keeps is a grey bar. `color`: the app's own, #rrggbb, in place of the tone. */
export function cellLook(skin: Skin, ground: GroundName, tone: Tone, color: string | null, on: boolean, amount: number): CellLook {
  const { cell, ground: behind } = skin.derived[ground];
  if (!on) {
    return cell.off;
  }
  const lit = cell.on[tone];
  const tenth = Math.round(clamp(0, Math.abs(amount), 1) * 10);
  if (color === null || !/^#[0-9a-f]{6}$/i.test(color) || skin.one_bit) {
    const ink = lit.ink[tenth] ?? lit.line;
    return { fill: lit.fill[tenth] ?? lit.line, line: lit.line, bar: ink, rest: lit.rest[tenth] ?? lit.line, ink, ring: lit.ring[tenth] ?? ink };
  }
  const fill = mix(cell.off.fill, color, 40 + Math.round(clamp(0, Math.abs(amount), 1) * 60));
  const ink = readable(skin.colors.background.on, fill, 4.5);
  return { fill, line: readable(color, behind, 3), bar: ink, rest: mix(fill, ink, 30), ink, ring: readable(skin.derived[ground].focus, fill, 3) };
}
