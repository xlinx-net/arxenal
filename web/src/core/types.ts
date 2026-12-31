import type { RefObject } from "react";
import type { icons } from "../generated/icons.ts";
import type { ControlOptions, Handle } from "../generated/options.ts";

type Point = readonly [x: number, y: number];
/**
 * A part of an icon, on a grid of 24 x 24: a line through points, `[x, y, radius, from, to]` for an arc in degrees clockwise from the top,
 * or `[x, y, radius]` for a dot. `wide` lines are thick, to fill a shape.
 */
export type Stroke =
  | { readonly line: readonly Point[]; readonly wide?: true }
  | { readonly arc: readonly [number, number, number, number, number]; readonly wide?: true }
  | { readonly dot: readonly [number, number, number] };
export type IconName = keyof typeof icons;
/** One of the kit's icons by its name, or your own. */
export type Icon = IconName | readonly Stroke[];

/** Pixels, as wide as what is in it, or as wide as what it is in. */
export type Width = number | "natural" | "fill";

/** Another component: what its ref gives, or the ref itself. */
export type About = Handle | RefObject<Handle | null>;

/** What every component takes on the web besides its options in the catalogue. */
export type CommonProps = ControlOptions & {
  /** What it is called to a screen reader and to others, for what shows no label: a slider beside a picture, a second row of buttons. As the method `name()`. */
  "aria-label"?: string;
};

/** Options as a component holds them: all of them there. */
export type Complete<O> = { [K in keyof O]-?: Exclude<O[K], undefined> };
