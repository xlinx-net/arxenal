// The data of one surface, and the places in it: JSON pointers, as A2UI has them.
import { limits } from "../generated/a2ui.ts";
import { type Data, type Found, isObject, Wrong } from "./functions.ts";

/** Names that a program in JavaScript would trip over. No platform takes them, so that all are the same. */
const NEVER = new Set(["__proto__", "constructor", "prototype"]);

/** The names on the way to a place, from the root of the data. `scope`: where what is relative begins. */
export function wayTo(path: string, scope = ""): string[] {
  const whole = path.startsWith("/") ? path : path === "." || path === "" ? scope : `${scope}/${path}`;
  const way = whole.split("/").filter((one) => one !== "").map((one) => one.replaceAll("~1", "/").replaceAll("~0", "~"));
  if (/~(?![01])/.test(path) || way.some((one) => NEVER.has(one))) {
    throw new Wrong("path", { name: path });
  }
  return way;
}
export const pathOf = (way: readonly string[]): string => way.map((one) => `/${one.replaceAll("~", "~0").replaceAll("/", "~1")}`).join("");

const placeIn = (name: string): number => (/^(0|[1-9]\d*)$/.test(name) ? Number(name) : -1);
export function lookUp(data: Found, way: readonly string[]): Found {
  let now: Found = data;
  for (const name of way) {
    if (Array.isArray(now)) {
      now = (now as readonly Data[])[placeIn(name)];
    } else if (isObject(now) && Object.hasOwn(now, name)) {
      now = now[name] as Data;
    } else {
      return undefined;
    }
  }
  return now;
}
/** The data with something else in one place. Null takes it away, and in a list leaves null. */
export function put(data: Found, way: readonly string[], value: Data, whole = pathOf(way)): Data {
  const [name, ...rest] = way;
  if (name === undefined) {
    return value;
  }
  if (Array.isArray(data)) {
    const at = placeIn(name);
    if (at < 0 || at > limits.index) {
      throw new Wrong("path", { name: whole });
    }
    const all = [...(data as readonly Data[])];
    if (value === null && at >= all.length) {
      return all;
    }
    const before = all[at];
    while (all.length < at) {
      all.push(null);
    }
    all[at] = put(before === null ? undefined : before, rest, value, whole);
    return all;
  }
  if (data !== undefined && data !== null && !isObject(data)) {
    throw new Wrong("path", { name: whole }); // Nothing can be in a text or a number
  }
  if (data === undefined || data === null) {
    if (value === null) {
      return data ?? {};
    }
    return placeIn(name) >= 0 ? put([], way, value, whole) : { [name]: put(undefined, rest, value, whole) };
  }
  const all = data as { readonly [key: string]: Data | undefined };
  const before = Object.hasOwn(all, name) ? all[name] : undefined;
  if (value === null) {
    if (before === undefined) {
      return all;
    }
    if (rest.length === 0) {
      const { [name]: _, ...others } = all;
      return others;
    }
  }
  return { ...all, [name]: put(before, rest, value, whole) };
}

/** How deep something is, and how many values are in it. It stops counting at the limits, and never runs out of room itself. */
export function measure(value: unknown, deepest: number, most: number): "deep" | "many" | null {
  const open: [unknown, number][] = [[value, 0]];
  let count = 0;
  for (let one = open.pop(); one; one = open.pop()) {
    const [now, depth] = one;
    if (depth > deepest) {
      return "deep";
    }
    if (++count > most) {
      return "many";
    }
    if (typeof now === "object" && now !== null) {
      for (const inside of Object.values(now)) {
        open.push([inside, depth + 1]);
      }
    }
  }
  return null;
}
