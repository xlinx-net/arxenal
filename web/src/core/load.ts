// Skins of one's own, from a file that arxenal-skin made. What is missing is said when it is loaded, and not found out when it is drawn.
import { skinShape } from "../generated/skin-shape.ts";
import type { Skin } from "./theme.ts";

type Shape = number | string | readonly string[] | { readonly [names: string]: Shape };

const isColor = (one: unknown) => typeof one === "string" && /^#[0-9a-f]{6}$/i.test(one);

/** Whether it is what generated/skin-shape.ts says of it. */
function fits(one: unknown, shape: number | string | readonly string[]): boolean {
  if (typeof shape === "number") {
    return Number.isInteger(one) && (one as number) >= 0 && (one as number) <= shape;
  }
  if (typeof shape !== "string") {
    return shape.includes(one as string);
  }
  switch (shape) {
    case "yes":
      return typeof one === "boolean";
    case "text":
      return typeof one === "string";
    case "color":
      return isColor(one);
    case "none":
      return one === null || isColor(one);
    case "perhaps":
      return one === null || one === undefined || isColor(one);
    case "fill":
      return one === "fill" || isColor(one);
    default:
      return Array.isArray(one) && one.length >= Number(shape) && one.every(isColor);
  }
}

/** What won't do, by its path, and whether it isn't there at all. Of what is missing as a whole only that. */
function wrong(from: unknown, shape: Shape, path: string): string[] {
  const not = from === undefined || from === null ? `no ${path || "object"}` : `${path || "it"} can't be ${JSON.stringify(from).slice(0, 40)}`;
  if (typeof shape !== "object" || Array.isArray(shape)) {
    return fits(from, shape as number | string | readonly string[]) ? [] : [not];
  }
  if (from === null && "?" in shape) {
    return [];
  }
  if (typeof from !== "object" || from === null) {
    return [not];
  }
  return Object.entries(shape).flatMap(([names, own]) => (names === "?" ? [] : names.split(" ").flatMap((name) => wrong((from as Record<string, unknown>)[name], own, path ? `${path}.${name}` : name))));
}

/**
 * The skins in a file like the catalogue's skins.json, as arxenal-skin writes it, or one skin by itself: what `JSON.parse` or an import made of it. If one of them lacks something, such as one that an
 * older arxenal-skin made, or has something that makes no sense, it throws an Error that says which skin that is, and what is wrong with it.
 */
export function loadSkins(file: unknown): Skin[] {
  const { skins, colors } = (file ?? {}) as { skins?: unknown; colors?: unknown };
  const all = Array.isArray(skins) ? skins : colors && skins === undefined ? [file] : [];
  if (!all.length) {
    throw new Error("No skins: a file of arxenal-skin has a list called skins. What a person writes is a seed, and arxenal-skin makes a file of it");
  }
  return all.map((one: unknown, i) => {
    const all = wrong(one, skinShape, "");
    if (all.length) {
      const id = (one as { id?: unknown } | null)?.id;
      const more = all.length > 5 ? ` and ${all.length - 5} more` : "";
      throw new Error(`skin ${i + 1}${typeof id === "string" && id ? `, ${id}` : ""}: ${all.slice(0, 5).join(", ")}${more}. Make the file again with arxenal-skin`);
    }
    return one as Skin;
  });
}
