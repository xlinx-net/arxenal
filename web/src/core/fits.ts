// Whether the names of a choice are seen whole in a component of some width, without making one. What the component is laid out by is worked out here as well: it writes these numbers
// where its styles read them, so that both go by the same.
import { sizes } from "../generated/metrics.ts";
import type { Choice, Size } from "../generated/options.ts";
import { columnOf, type Metrics, metricsOf, type ScreenProps, type Skin, tinyRow } from "./theme.ts";

/** The components that `fits` knows, by the catalogue's names. */
export type FitsIn = "segmented" | "radio" | "tabs" | "wheel" | "bottom_bar";
/** What of their options matters to that. */
export interface Names {
  choices?: readonly Choice[];
  /** Of a wheel, which has `items` or the function `item` with `count`. */
  items?: readonly string[];
  item?: ((index: number) => string) | null;
  count?: number;
}
export interface Room {
  /** Pixels. 0, or left out: as wide as a column of the page. */
  width?: number;
  /** For a `radio` that has to be seen as a whole. 0, or left out: it may be as high as it likes. */
  height?: number;
}
type Face = "small" | "text" | "title";
/** How wide each of these is in pixels, in one line in the letters that the kit has for this. */
export type Measure = (texts: readonly string[], face: Face) => readonly number[];
/** What a stage has: its skin and its sizes. `sizedAs` makes one without a stage. */
export interface Sized {
  readonly skin: Skin;
  readonly metrics: Metrics;
}
/** How large the person wants letters, as every stage asks: 1 is what a browser has by itself, and where there is no page. */
export function textSizeOf(within: HTMLElement | null = typeof document === "undefined" ? null : document.body): number {
  const probe = within?.ownerDocument.createElement("span");
  if (!within || !probe) {
    return 1;
  }
  probe.className = "arx-text-size";
  probe.setAttribute("aria-hidden", "true");
  probe.textContent = "0";
  within.append(probe);
  const size = Number.parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return size > 0 ? size / 16 : 1;
}
/**
 * The sizes of a stage that isn't there: of a screen with these numbers, in this skin (301). So an app can ask `fits` before it shows anything, and for a screen that isn't this one.
 * `text`: how much larger letters are. Left out, it is as the person has them in this browser. Without a `width` and a `height`, or for a part of a page, `screen` is the shorter side of
 * what the page is on.
 */
export const sizedAs = ({ skin, text = textSizeOf(), screen = null, ...props }: ScreenProps & { skin: Skin; text?: number; screen?: number | null }): Sized => ({ skin, metrics: metricsOf(props, props.width ?? 360, false, text, screen) });

/** Whole pixels, and never none of something that is there. */
const px = ({ scale }: Metrics, units: number): number => (units > 0 ? Math.max(1, Math.round(units * scale)) : 0);
/** Between something and the words beside it. */
export const wordsGapOf = (metrics: Metrics): number => (metrics.tiny ? 4 : px(metrics, sizes.wordsGap));
const more: Readonly<Record<Size, number>> = { small: -2, medium: 0, large: 6 };
/** How high a control is. */
export const controlOf = ({ skin, metrics }: Sized, size: Size): number => Math.trunc(((metrics.tiny ? tinyRow(metrics) + more[size] : px(metrics, sizes.control[size])) * skin.density) / 100);

/** What is around the words of one, in pixels. `edge`: around all of them. `beside`: on both sides of the words, at least. `icon` and `between`: before them, if there are both. */
export interface Around {
  readonly edge: number;
  readonly beside: number;
  readonly icon: number;
  readonly between: number;
}
export function aroundWords(stage: Sized, component: FitsIn): Around {
  const { metrics, skin } = stage;
  const { tiny } = metrics;
  const icon = tiny ? sizes.tiny.icon.small : px(metrics, sizes.icon.small);
  switch (component) {
    case "segmented":
      return { edge: tiny || skin.surface === "hairline" || skin.one_bit ? 0 : px(metrics, 5), beside: (tiny ? 2 : px(metrics, 12)) / 2, icon, between: tiny ? 3 : px(metrics, 10) };
    case "tabs":
      return { edge: 0, beside: tiny ? 3 : px(metrics, 16), icon, between: Math.trunc(wordsGapOf(metrics) / 2) };
    case "radio": // Its circle is always there, and its icons never
      return { edge: 0, beside: tiny ? 2 : px(metrics, 14), icon: tiny ? sizes.tiny.parts.mark.side : px(metrics, sizes.parts.mark.side), between: wordsGapOf(metrics) };
    case "bottom_bar": // The icon is above
      return { edge: 0, beside: tiny ? 0 : 2, icon: 0, between: 0 };
    case "wheel":
      return { edge: 0, beside: 0, icon: 0, between: 0 };
  }
}

/** How wide this one of so many is, where all are as wide in whole pixels. */
const partOf = (width: number, count: number, index: number): number => Math.trunc((width * (index + 1)) / count) - Math.trunc((width * index) / count);
/** As far as anybody looks: a wheel may have thousands. */
const FAR = 200;

/** How wide a letter is, for who can't measure: README.md, "Does it fit?". */
export const guessed =
  ({ metrics }: Sized): Measure =>
  (texts, face) =>
    texts.map((text) => [...text].length * (metrics.tiny ? 10 : px(metrics, sizes.text[face])) * 0.56);

/** Whether every name is seen whole. `measure` says how wide the names are. */
export function fitsBy(stage: Sized, component: FitsIn, names: Names, room: Room, measure: Measure): boolean {
  const { tiny } = stage.metrics;
  const width = room.width && room.width > 0 ? Math.trunc(room.width) : columnOf(stage.metrics);
  const { edge, beside, icon, between } = aroundWords(stage, component);
  if (component === "wheel") {
    const { items = [], item, count = 0 } = names;
    const all = item ? Array.from({ length: Math.min(count, FAR) }, (_, i) => item(i)) : items.slice(0, FAR);
    return measure(all, "title").every((wide) => wide <= width);
  }
  const choices = names.choices ?? [];
  const wide = measure(
    choices.map((one) => one.label ?? ""),
    component === "radio" || (component === "tabs" && !tiny) ? "text" : "small",
  );
  const before = (one: Choice): number => (component === "radio" ? icon + between : one.icon ? icon + (one.label ? between : 0) : 0);
  if (component === "tabs") {
    return choices.reduce((all, one, i) => all + (wide[i] ?? 0) + before(one) + 2 * beside, 0) <= width;
  }
  if (component === "radio" && room.height && room.height > 0 && controlOf(stage, "medium") * choices.length > room.height) {
    return false;
  }
  return choices.every((one, i) => {
    if (component === "bottom_bar" && tiny && one.icon) {
      return true; // There it has no words
    }
    const part = component === "radio" ? width : partOf(width - 2 * edge, choices.length, i);
    return (wide[i] ?? 0) <= Math.max(0, part - 2 * beside - before(one));
  });
}

/** What was measured on a page, and by which font. */
const known = new WeakMap<Element, { font: string; wide: Map<string, number> }>();
/** Another font came, so what was measured is out of date. */
export const forget = (root: Element | null): void => void (root && known.delete(root));

/**
 * In the letters that are on this page now: as `root`, a stage, has them, or as the page does while there is none. As a guess where there is no page, such as on a server, or where nothing is
 * drawn.
 */
export const measuredIn =
  (stage: Sized, root: HTMLElement | null): Measure =>
  (texts, face) => {
    const page = root?.ownerDocument ?? (typeof document === "undefined" ? null : document);
    const within = root ?? page?.body;
    if (!page?.defaultView || !within) {
      return guessed(stage)(texts, face);
    }
    const size = stage.metrics.tiny ? 10 : px(stage.metrics, sizes.text[face]);
    const { fontFamily, fontWeight, fontStyle, fontStretch, letterSpacing, wordSpacing } = page.defaultView.getComputedStyle(within);
    const font = [fontFamily, fontWeight, fontStyle, fontStretch, letterSpacing, wordSpacing].join();
    let own = known.get(within);
    if (own?.font !== font) {
      own = { font, wide: new Map() };
      known.set(within, own);
    }
    const { wide } = own;
    const missing = [...new Set(texts)].filter((text) => text && !wide.has(`${size} ${text}`));
    if (missing.length) {
      // In one go, as each look at a place makes the page lay out anew. A line of a known length says by how much all of it is made larger or smaller, such as by a `transform`
      const probe = page.createElement("div");
      probe.className = "arx-probe";
      probe.setAttribute("aria-hidden", "true");
      probe.style.fontSize = `${size}px`;
      const line = page.createElement("i");
      const all = missing.map((text) => Object.assign(page.createElement("span"), { textContent: text }));
      probe.append(line, ...all);
      within.append(probe);
      const by = line.getBoundingClientRect().width / 1000;
      const found = all.map((one) => one.getBoundingClientRect().width / by);
      probe.remove();
      if (!(by > 0)) {
        return guessed(stage)(texts, face); // Nothing of it is drawn now
      }
      missing.forEach((text, i) => wide.set(`${size} ${text}`, found[i] ?? 0));
    }
    return texts.map((text) => (text ? (wide.get(`${size} ${text}`) ?? 0) : 0));
  };
