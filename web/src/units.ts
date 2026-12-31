// A number in several units. Nothing here needs React, the DOM or the rest of the kit. The rules are those of ../catalogue/cases/units.json.

import { tidy } from "./core/text.ts";

export { digitsOf, numberText, rounded } from "./core/text.ts";

/** `value * factor + offset` is the value in the app's own unit. */
export interface Conversion {
  factor?: number;
  offset?: number;
}

/** Not rounded, so that the way back gives the same again. */
export const toBase = (value: number, { factor = 1, offset = 0 }: Conversion): number => value * factor + offset;
export const fromBase = (value: number, { factor = 1, offset = 0 }: Conversion): number => tidy((value - offset) / (factor || 1));

/** So many steps on, from one step to the next. Without any it is brought to its step only if it is a little beside it, as converted numbers are. */
export function stepped(value: number, step: number, steps: number): number {
  const each = step > 0 ? step : 1;
  const at = value / each;
  const near = Math.round(at);
  const from = Math.abs(at - near) < 1e-3 ? near : steps > 0 ? Math.floor(at) : steps < 0 ? Math.ceil(at) : at;
  return tidy((from + steps) * each);
}
