// Colours as numbers and text. Nothing here needs React, the DOM or the rest of the kit. A colour is 0xRRGGBB, and 0xRRGGBBAA where
// it has an alpha channel: then its name says so, `rgba`. The rules are those of ../catalogue/cases/colour.json.

/** How one is written. The short ones have each digit once instead of twice: #fa0 is #ffaa00. */
export type Form = "rgb" | "rgba" | "rrggbb" | "rrggbbaa";

const forms: Readonly<Record<number, Form>> = { 3: "rgb", 4: "rgba", 6: "rrggbb", 8: "rrggbbaa" };
export const hasAlpha = (form: Form): boolean => form === "rgba" || form === "rrggbbaa";

/** "#fa0", "#fa08", "#ffaa00" or "#ffaa0088", also without the # and in capitals. No spaces. Without an alpha channel it is opaque. */
export function parse(text: string): { rgba: number; form: Form } | null {
  const digits = /^#?([0-9a-f]+)$/i.exec(text)?.[1] ?? "";
  const form = forms[digits.length];
  if (!form) {
    return null;
  }
  const all = digits.length <= 4 ? digits.replace(/./g, "$&$&") : digits;
  return { rgba: Number.parseInt(hasAlpha(form) ? all : `${all}ff`, 16), form };
}

/** The id of the reason why a text isn't a colour, or null. `alpha`: it may have an alpha channel. */
export function whyNotColour(text: string, alpha: boolean): "required" | "not_a_color" | "no_alpha_here" | null {
  const found = parse(text);
  return !text ? "required" : !found ? "not_a_color" : hasAlpha(found.form) && !alpha ? "no_alpha_here" : null;
}

const hex = (value: number, digits: number) => `#${value.toString(16).padStart(digits, "0")}`;
/** "#ffaa00" */
export const rgbText = (rgb: number): string => hex(rgb, 6);
/** "#ffaa00ff" */
export const rgbaText = (rgba: number): string => hex(rgba, 8);
/** The short of the two: the alpha channel only if it isn't opaque. */
export const shortText = (rgba: number): string => (alphaOf(rgba) === 255 ? rgbText(rgbOf(rgba)) : rgbaText(rgba));

/** In small letters, with a #. What a form has no room for gets a longer one, so parsing it again always gives the same colour. */
export function write(rgba: number, form: Form): string {
  const long = hasAlpha(form) ? rgbaText(rgba) : shortText(rgba);
  const brief = form.length <= 4 && /^#(?:(.)\1)+$/.test(long);
  return brief ? long.replace(/([^#])\1/g, "$1") : long;
}

export const rgbOf = (rgba: number): number => rgba >>> 8;
/** 0 is clear, 255 opaque. */
export const alphaOf = (rgba: number): number => rgba & 255;
export const withAlpha = (rgb: number, alpha: number): number => ((rgb << 8) | alpha) >>> 0;
const between = (low: number, value: number, high: number) => Math.min(Math.max(low, value), high);
/** 0 to 255 as 0 to 100, to the nearest. */
export const percentOf = (alpha: number): number => Math.trunc((between(0, alpha, 255) * 100 + 127) / 255);
/** And back. The same percent comes of it. */
export const alphaAt = (percent: number): number => Math.trunc((between(0, percent, 100) * 255 + 50) / 100);

/** The hue from 0 up to 360, which is 0 again. The others from 0 to 1. A grey has hue 0, and no saturation. */
export interface Hsv {
  h: number;
  s: number;
  v: number;
}
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

const share = (value: number) => (value > 0 ? Math.min(value, 1) : 0);
const channels = (rgb: number) => [(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255] as const;

function partsOf(rgb: number): { h: number; most: number; least: number } {
  const [r, g, b] = channels(rgb).map((part) => part / 255) as [number, number, number];
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  const span = most - least;
  const sixth = span <= 0 ? 0 : most === r ? (g - b) / span : most === g ? 2 + (b - r) / span : 4 + (r - g) / span;
  return { h: 60 * (sixth < 0 ? sixth + 6 : sixth), most, least };
}

/** From the least part to the most, by the hue. */
function fromHue(hue: number, least: number, most: number): number {
  const at = (((Number.isFinite(hue) ? hue : 0) % 360) + 360) % 360;
  // 1 around its own hue, 0 on the other side
  const part = (own: number) => {
    const away = Math.abs(at - own);
    const near = away > 180 ? 360 - away : away;
    return Math.round(Math.fround(255 * share(least + (most - least) * share(2 - near / 60))));
  };
  return (part(0) << 16) | (part(120) << 8) | part(240);
}

export function toHsv(rgb: number): Hsv {
  const { h, most, least } = partsOf(rgb);
  return { h, s: most > 0 ? share((most - least) / most) : 0, v: most };
}
export function toHsl(rgb: number): Hsl {
  const { h, most, least } = partsOf(rgb);
  const sum = most + least;
  return { h, s: most > least ? share((most - least) / (sum <= 1 ? sum : 2 - sum)) : 0, l: sum / 2 };
}
export function fromHsv({ h, s, v }: Hsv): number {
  const most = share(v);
  return fromHue(h, most * (1 - share(s)), most);
}
export function fromHsl({ h, s, l }: Hsl): number {
  const middle = share(l);
  const reach = share(s) * Math.min(middle, 1 - middle);
  return fromHue(h, middle - reach, middle + reach);
}

/** What is seen of it on an opaque ground. */
export function over(rgba: number, ground: number): number {
  const alpha = alphaOf(rgba);
  const [mine, under] = [channels(rgbOf(rgba)), channels(ground)];
  const seen = mine.map((part, i) => Math.trunc((part * alpha + (under[i] ?? 0) * (255 - alpha) + 127) / 255));
  return seen.reduce((all, part) => (all << 8) | part, 0);
}

/** Black or white, whichever reads better on it, by WCAG's contrast. */
export function inkOn(rgb: number): number {
  const linear = channels(rgb).map((part) => {
    const x = part / 255;
    return x * (x * (x * 0.305306011 + 0.682171111) + 0.012522878);
  }) as [number, number, number];
  const light = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2] + 0.05;
  return light * light < 1.05 * 0.05 ? 0xffffff : 0x000000; // Both read equally well where (1 + 0.05) / light is light / 0.05
}
