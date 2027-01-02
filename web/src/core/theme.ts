// How everything looks, as numbers and colours. What the kit makes of a skin's colours, so that they can be read on each other, is in the
// catalogue (`derived`), so nothing here works that out.
import { sizes } from "../generated/metrics.ts";
import { contrast } from "./cells.ts";

export interface Role {
  color: string;
  on: string;
}

type ToneId = "primary" | "neutral" | "success" | "warning" | "danger";
type PerTone<T> = Record<ToneId, T>;
/** How a box is drawn. Without a `fill` or a `line` it has none. `edge` is a thick lower one, which a press pushes in. */
export interface Look {
  fill?: string;
  ink: string;
  line?: string;
  edge?: string;
}
type Looks = PerTone<Record<"normal" | "pressed" | "disabled", Look>>;
interface ListColors {
  text: string;
  danger: string;
  detail: string;
  chosen: string;
  icon: PerTone<string>;
}
/** Of a lit pad: its ground, its edge, its bar, where that isn't, and what is written on it. */
export interface CellLook {
  fill: string;
  line: string;
  bar: string;
  rest: string;
  ink: string;
  /** Around it while a hand has it. */
  ring: string;
}
/** All colours on one ground. */
export interface Ground {
  ground: string;
  text: string;
  muted: string;
  tone_text: PerTone<string>;
  tone_mark: PerTone<string>;
  /** Lines, from one that has to be seen to one that only divides. */
  outline: string;
  outline_faint: string;
  outline_faintest: string;
  dividing_line: string;
  picker_line: string;
  focus: string;
  held_fill: string | null;
  row_pressed: string;
  lightly_pressed: string;
  card: Look;
  card_pressed: string;
  list: { window: ListColors & { fill?: string; line?: string }; beside: ListColors & { farthest: ListColors } };
  alert: PerTone<{ fill?: string; line?: string; icon: string; title: string; text: string; close: string }>;
  avatar: PerTone<Look>;
  /** Where there is no cover. */
  art: Look;
  past_bar: PerTone<string>;
  /** Below the line of a chart. */
  area: PerTone<string>;
  /** Its window, and beside it a row for every tenth of the way to the edge. `next` and `farthest` are two of those. */
  wheel: { fill?: string; ink: string; line?: string; next: string; farthest: string; fading: readonly string[] };
  no_further: string;
  /** What the bubble of a level moves on. */
  level_fill: { primary: string; success: string };
  horizon: { sky: string; ground: string; on_sky: string; on_ground: string; wings: string };
  /** What is too near for a distance to be measured. */
  near_area: string | null;
  presence_icon: string;
  /** Of the parts of a whole, one after the other. */
  shares: readonly string[];
  /** Of an endless dial, in its ring. */
  knob: { fill: string; notch: string; line: string };
  /** Off, and for each tone on, for every tenth of its amount. */
  cell: { off: CellLook; on: PerTone<{ line: string; fill: readonly string[]; ink: readonly string[]; rest: readonly string[]; ring: readonly string[] }> };
  keys: Readonly<Record<"white" | "black" | "line" | "down" | "mark_white" | "mark_black" | "ink_white" | "ink_down" | "gone_white" | "gone_black", string>>;
  /** What a fader is held by. */
  fader_cap: PerTone<{ fill: string; edge: string; line: string }>;
  /** A playing card, and a place for one. */
  cards: Readonly<Record<"face" | "line" | "black" | "red" | "back" | "back_mark" | "place", string>>;
  /** Around what waits to be assigned. */
  learning: string;
  controls: Record<"solid" | "soft" | "outline" | "ghost", Looks>;
}
interface Switch {
  fill?: string;
  line?: string;
  knob: string;
}
/** Colours that are the same on every ground. */
export interface Anywhere {
  scrim: { color: string; percent: number };
  toast: { fill: string; ink: string; line?: string; action: string; icon: PerTone<string> };
  hint: { fill: string; ink: string };
  switch: { on: Switch; off: Switch };
  position_handle: string;
  skeleton: { from: string; to: string };
  /** What a filled box throws on what is behind it. "fill" is its own colour. */
  shade: { color: string; percent: number; width: number; down: number } | null;
  /** What the mark of the focus throws around itself. */
  focus_glow: { color: string; percent: number; width: number; line: number; percent_held: number; width_held: number; line_held: number } | null;
  /** Under what is dragged on a track. */
  thumb_shade: { color: string; percent: number; down: number } | null;
  /** Over the line under the chosen tab, in its colour. */
  tab_shine: { percent: number; height: number } | null;
}

export interface Skin {
  id: string;
  name: string;
  colors: {
    background: Role;
    surface: Role;
    raised: Role;
    primary: Role;
    success: Role;
    warning: Role;
    danger: Role;
    muted: string;
    outline: string;
    focus: string;
  };
  surface: "flat" | "hairline" | "paper" | "chunky" | "glow" | "ink";
  track: "solid" | "thin" | "segments" | "hatched";
  thumb: "round" | "ring" | "bar" | "square";
  states: { focus: "ring" | "corners" | "glow"; held_fills: boolean; pressed_mix: number; disabled_opa: number };
  control_round: number;
  card_radius: number;
  stroke: number;
  track_width: number;
  density: number;
  capitals: boolean;
  motion: { quick: number; normal: number; slow: number; springy: boolean };
  one_bit: boolean;
  /** The part of a track that isn't reached. */
  track_empty: string;
  /** What the kit makes of `colors`, by what is behind. A skin of your own with other colours has its own here too. */
  derived: Record<"background" | "surface" | "raised", Ground>;
  anywhere: Anywhere;
}

export const tones = ["primary", "neutral", "success", "warning", "danger"] as const;
const grounds = ["background", "surface", "raised"] as const;

/** Whether its page is dark: white reads better on it than black. */
export const isDark = (skin: Skin): boolean => contrast("#FFFFFF", skin.colors.background.color) >= contrast("#000000", skin.colors.background.color);
/** Of several skins the first that is as dark or as light as the system, or else the first. */
export const skinFor = (skins: readonly Skin[], dark: boolean): Skin | undefined => skins.find((one) => isDark(one) === dark) ?? skins[0];

/** For who asked the system for more contrast: cases/system.json. What is written faintly is as strong as the rest, each line is as strong as one that has to be seen, and what was only filled has one. */
export function stronger(skin: Skin): Skin {
  const derived = Object.fromEntries(
    grounds.map((name) => {
      const on = skin.derived[name];
      const line = on.outline;
      const lined = <T extends { fill?: string | null }>(box: T): T => (box.fill ? { ...box, line } : box);
      const soft = Object.fromEntries(tones.map((tone) => {
        const { normal, pressed, ...rest } = on.controls.soft[tone];
        return [tone, { ...rest, normal: lined(normal), pressed: lined(pressed) }];
      }));
      return [name, {
        ...on,
        muted: on.text,
        no_further: on.muted,
        outline_faint: line,
        outline_faintest: line,
        dividing_line: line,
        picker_line: line,
        card: lined(on.card),
        cell: { ...on.cell, off: { ...on.cell.off, line } },
        controls: { ...on.controls, soft },
      }];
    }),
  ) as Skin["derived"];
  return { ...skin, derived };
}

const NONE = "transparent";
/** Only so much of a colour, over whatever is there. */
const partly = (color: string, percent: number) => color + Math.round((percent * 255) / 100).toString(16).padStart(2, "0");

/** Everything whose colour depends on what it is drawn on. */
function onGround(skin: Skin, name: (typeof grounds)[number]): Record<string, string> {
  const { colors } = skin;
  const { shade } = skin.anywhere;
  const on = skin.derived[name];
  const { ground, card, list, art, controls, wheel, horizon, knob, cell, keys, cards } = on;
  const all: Record<string, string> = {
    ground,
    ink: on.text,
    muted: on.muted,
    "muted-mark": on.tone_mark.neutral,
    focus: on.focus,
    "card-edge": card.edge ?? NONE,
    "card-pressed": on.card_pressed,
    outline: on.outline,
    "outline-faint": on.outline_faint,
    "outline-faintest": on.outline_faintest,
    divider: on.dividing_line,
    "picker-line": on.picker_line,
    "held-fill": on.held_fill ?? ground,
    "pressed-fill": on.row_pressed,
    "lightly-pressed": on.lightly_pressed,
    "no-further": on.no_further,
    stripe: colors.surface.color === ground ? colors.raised.color : colors.surface.color,
    "art-fill": art.fill ?? NONE,
    "art-ink": art.ink,
    "art-line": art.line ?? NONE,
    "list-fill": list.window.fill ?? NONE,
    "list-line": list.window.line ?? NONE,
    "list-ink": list.window.text,
    "list-danger": list.window.danger,
    "list-detail": list.window.detail,
    "list-chosen": list.window.chosen,
    "beside-ink": list.beside.text,
    "beside-danger": list.beside.danger,
    "beside-detail": list.beside.detail,
    "beside-chosen": list.beside.chosen,
    "wheel-fill": wheel.fill ?? NONE,
    "wheel-ink": wheel.ink,
    "wheel-line": wheel.line ?? NONE,
    ...Object.fromEntries(wheel.fading.map((color, tenth) => [`wheel-${tenth}`, color])),
    sky: horizon.sky,
    "sky-ink": horizon.on_sky,
    "earth": horizon.ground,
    "earth-ink": horizon.on_ground,
    wings: horizon.wings,
    "near-area": on.near_area ?? NONE,
    "presence-icon": on.presence_icon,
    ...Object.fromEntries(on.shares.map((color, i) => [`share-${i}`, color])),
    "knob-fill": knob.fill,
    "knob-notch": knob.notch,
    "knob-line": knob.line,
    "cell-fill": cell.off.fill,
    "cell-line": cell.off.line,
    "cell-bar": cell.off.bar,
    "cell-rest": cell.off.rest,
    "cell-ink": cell.off.ink,
    "cell-ring": cell.off.ring,
    ...Object.fromEntries(Object.entries(cards).map(([name, color]) => [`playing-${name.replace("_", "-")}`, color])),
    ...Object.fromEntries(Object.entries(keys).map(([name, color]) => [`key-${name.replace("_", "-")}`, color])),
    learning: on.learning,
  };
  for (const tone of tones) {
    const own: Record<string, string> = {
      ink: controls.ghost[tone].normal.ink,
      mark: on.tone_mark[tone],
      "cap-fill": on.fader_cap[tone].fill,
      "cap-edge": on.fader_cap[tone].edge,
      "cap-line": on.fader_cap[tone].line,
      line: controls.outline[tone].normal.line ?? NONE,
      "solid-shade": shade?.color === "fill" ? partly(controls.solid[tone].normal.fill ?? "#000000", shade.percent) : NONE,
      past: on.past_bar[tone],
      area: on.area[tone],
      "level-fill": on.level_fill[tone === "success" ? "success" : "primary"],
      "avatar-fill": on.avatar[tone].fill ?? NONE,
      "avatar-ink": on.avatar[tone].ink,
      "avatar-line": on.avatar[tone].line ?? NONE,
      "alert-fill": on.alert[tone].fill ?? NONE,
      "alert-line": on.alert[tone].line ?? NONE,
      "alert-icon": on.alert[tone].icon,
      "alert-title": on.alert[tone].title,
      "alert-text": on.alert[tone].text,
      "alert-close": on.alert[tone].close,
      "list-icon": list.window.icon[tone],
      "beside-icon": list.beside.icon[tone],
    };
    for (const variant of ["solid", "soft", "outline", "ghost"] as const) {
      const { normal, pressed } = controls[variant][tone];
      own[`${variant}-pressed`] = pressed.fill ?? ground;
      own[`${variant}-pressed-ink`] = pressed.ink;
      if (variant === "solid" || variant === "soft") {
        own[variant] = normal.fill ?? NONE;
        own[`${variant}-ink`] = normal.ink;
        own[`${variant}-edge`] = normal.edge ?? NONE;
        own[`${variant}-pressed-edge`] = pressed.edge ?? NONE;
      }
      if (variant === "soft") {
        own["soft-line"] = normal.line ?? NONE;
      }
    }
    for (const [part, value] of Object.entries(own)) {
      all[`${tone}-${part}`] = value;
    }
  }
  return all;
}

/** The names of the properties that exist once for each ground. */
export const groundNames = (skin: Skin) => Object.keys(onGround(skin, "background"));
/** What they have for each tone. */
export const toneParts = (skin: Skin) =>
  groundNames(skin)
    .filter((name) => name.startsWith("primary-"))
    .map((name) => name.slice("primary-".length));

/**
 * A skin as custom properties. `--arx-b-...` is for what is on the background, `--arx-s-...` for what is on a surface, `--arx-r-...` for what is
 * on something raised. All colours are the catalogue's: nothing is mixed here.
 */
export function skinProperties(skin: Skin): Record<string, string> {
  const c = skin.colors;
  const { background, raised } = skin.derived;
  const { scrim, toast, hint, switch: switches, position_handle, skeleton, shade, focus_glow: glow, thumb_shade: under, tab_shine: shine } = skin.anywhere;
  const bare = skin.one_bit || skin.surface === "hairline"; // Only lines, and nothing filled
  const all: Record<string, string> = {
    "--arx-background": c.background.color,
    "--arx-surface": c.surface.color,
    "--arx-card": background.card.fill ?? c.background.color,
    "--arx-raised": c.raised.color,
    "--arx-raised-ink": raised.text,
    "--arx-raised-muted": bare ? background.muted : raised.muted,
    "--arx-primary": c.primary.color,
    "--arx-on-primary": background.controls.solid.primary.normal.ink,
    "--arx-line-color": c.outline,
    "--arx-track-empty": skin.track_empty,
    "--arx-minus-plus": (bare ? background : raised).tone_text.primary,
    "--arx-switch-on": switches.on.fill ?? NONE,
    "--arx-switch-on-knob": switches.on.knob,
    "--arx-switch-off": switches.off.fill ?? NONE,
    "--arx-switch-off-line": switches.off.line ?? NONE,
    "--arx-switch-off-knob": switches.off.knob,
    "--arx-toast-fill": toast.fill,
    "--arx-toast-ink": toast.ink,
    "--arx-toast-line": toast.line ?? NONE,
    "--arx-toast-action": toast.action,
    ...Object.fromEntries(tones.map((tone) => [`--arx-toast-${tone}`, toast.icon[tone]])),
    "--arx-hint-fill": hint.fill,
    "--arx-hint-ink": hint.ink,
    "--arx-position-handle": position_handle,
    "--arx-skeleton-from": skeleton.from,
    "--arx-skeleton-to": skeleton.to,
    "--arx-shade": shade && shade.color !== "fill" ? partly(shade.color, shade.percent) : NONE,
    "--arx-shade-width": `${shade?.width ?? 0}`,
    "--arx-shade-down": `${shade?.down ?? 0}`,
    "--arx-mark-glow": glow ? partly(glow.color, glow.percent) : NONE,
    "--arx-mark-glow-held": glow ? partly(glow.color, glow.percent_held) : NONE,
    "--arx-mark-glow-width": `${glow?.width ?? 0}`,
    "--arx-mark-glow-width-held": `${glow?.width_held ?? 0}`,
    "--arx-mark-glow-line": `${glow?.line ?? 0}`,
    "--arx-mark-glow-line-held": `${glow?.line_held ?? 0}`,
    "--arx-thumb-shade": under ? partly(under.color, under.percent) : NONE,
    "--arx-thumb-shade-down": `${under?.down ?? 0}`,
    "--arx-tab-shine": `${(shine?.percent ?? 0) / 100}`,
    "--arx-tab-shine-height": `${shine?.height ?? 0}`,
    "--arx-scrim": partly(scrim.color, scrim.percent),
    "--arx-disabled": skin.states.disabled_opa ? `${skin.states.disabled_opa / 100}` : "1",
    "--arx-round": `${skin.control_round / 200}`,
    "--arx-card-round": `${skin.card_radius}`,
    "--arx-stroke": `${skin.stroke}`,
    "--arx-line-ends": skin.control_round >= 30 ? "round" : "butt",
    "--arx-track-width": `${skin.track_width}`,
    "--arx-density": `${skin.density / 100}`,
    "--arx-quick": `${skin.motion.quick}ms`,
    "--arx-normal": `${skin.motion.normal}ms`,
    "--arx-slow": `${skin.motion.slow}ms`,
    "--arx-spring": skin.motion.springy ? "cubic-bezier(.34, 1.56, .64, 1)" : "ease-out",
  };
  for (const ground of grounds) {
    for (const [name, value] of Object.entries(onGround(skin, ground))) {
      all[`--arx-${ground.charAt(0)}-${name}`] = value;
    }
  }
  return all;
}

// --- What the display and the hand need ------------------------------------------------------------------------------

export interface Metrics {
  /** Pixels. */
  width: number;
  height: number;
  /** The display is a circle. */
  round: boolean;
  /** Such as an OLED of 128 x 64: less around things, and fewer words. */
  tiny: boolean;
  /** `dial`: there is no touch, and the pointer does nothing. */
  input: "touch" | "dial";
  /** Whether anything moves. */
  animate: boolean;
  insetTop: number;
  insetBottom: number;
  /** 1 on a screen of 466 pixels. All sizes are multiples of it. */
  scale: number;
}

/** What a stage is told about the screen that it is. */
export interface ScreenProps {
  width?: number;
  height?: number;
  round?: boolean;
  input?: "touch" | "dial";
  motion?: "auto" | "none";
  scale?: number;
  insetTop?: number;
  insetBottom?: number;
  dial?: string | null;
  partOfPage?: boolean;
}
const FLUID = 0.7;
/** `screen`: the shorter side of what the page is on, or null while nobody knows it, as on a server. Only for a part of a page. */
export function metricsOf(props: ScreenProps, measured: number, still: boolean, text: number, screen: number | null): Metrics {
  const { width, height, motion = "auto", partOfPage = false } = props;
  const round = !partOfPage && (props.round ?? false);
  const [insetTop, insetBottom] = partOfPage ? [0, 0] : [props.insetTop ?? 0, props.insetBottom ?? 0];
  const w = width ?? height ?? measured;
  const h = height ?? width ?? Math.min(measured, sizes.designedFor * (props.scale ?? FLUID) * 1.2);
  const fluid = width === undefined && height === undefined;
  const shorter = partOfPage ? screen : fluid ? null : Math.min(w, h);
  const tiny = shorter !== null && shorter < sizes.tiny.below;
  return {
    width: w,
    height: h,
    round,
    tiny,
    input: props.input ?? (tiny && props.dial !== "none" ? "dial" : "touch"),
    animate: motion === "auto" && !still,
    insetTop,
    insetBottom,
    scale: (props.scale ?? (shorter === null ? FLUID : shorter / sizes.designedFor)) * (tiny ? 1 : text),
  };
}

/** How high a row is on a tiny screen, in pixels: so that four of them fit. */
export function tinyRow(m: Metrics): number {
  const { share, least, most } = sizes.tiny.row;
  return Math.max(least, Math.min(Math.trunc(Math.min(m.width, m.height) * share), most));
}

/** How wide the column of a page is, in pixels. Each size is rounded by itself before anything is worked out from it, so 390 has 354. */
export function columnOf(m: Metrics): number {
  return m.round ? Math.trunc(Math.min(m.width, m.height) * sizes.roundColumn) : m.width - 2 * (m.tiny ? sizes.tiny.besideColumn : Math.round(sizes.pad * m.scale));
}

/** The width that can be seen in all rows between these two. */
export function freeWidth(m: Metrics, top: number, bottom: number): number {
  if (!m.round) {
    return m.width;
  }
  const r = Math.min(m.width, m.height) / 2;
  const far = Math.max(Math.abs(top - m.height / 2), Math.abs(bottom - m.height / 2));
  return far >= r ? 0 : 2 * Math.sqrt(r * r - far * far);
}
