// Skins of one's own, from a file that arxenal-skin made. What is missing is said when it is loaded, and not found out when it is drawn.
import { skinShape } from "../generated/skin-shape.ts";
import type { Skin } from "./theme.ts";

type Shape = number | { readonly [names: string]: Shape };

/** What isn't there, by its path. Of what is missing as a whole only that. */
function missing(from: unknown, shape: Shape, path: string): string[] {
  if (typeof shape === "number") {
    // From two on it is a list of so many
    return (from === null && shape === 0) || (shape > 1 ? Array.isArray(from) && from.length >= shape : from !== undefined && from !== null) ? [] : [path];
  }
  if (from === null && "?" in shape) {
    return [];
  }
  if (typeof from !== "object" || from === null) {
    return [path];
  }
  return Object.entries(shape).flatMap(([names, own]) => (names === "?" ? [] : names.split(" ").flatMap((name) => missing((from as Record<string, unknown>)[name], own, path ? `${path}.${name}` : name))));
}

/**
 * The skins in a file like the catalogue's skins.json, as arxenal-skin writes it: what `JSON.parse` or an import made of it. If one of them lacks something, such as one that an
 * older arxenal-skin made, it throws an Error that says which skin that is, and what it lacks.
 */
export function loadSkins(file: unknown): Skin[] {
  const skins = (file as { skins?: unknown } | null | undefined)?.skins;
  if (!Array.isArray(skins)) {
    throw new Error("No skins: a file of arxenal-skin has a list called skins");
  }
  return skins.map((one: unknown, i) => {
    const gone = missing(one, skinShape, "");
    if (gone.length) {
      const id = (one as { id?: unknown } | null)?.id;
      const more = gone.length > 5 ? ` and ${gone.length - 5} more` : "";
      throw new Error(`skin ${i + 1}${typeof id === "string" && id ? `, ${id}` : ""}: no ${gone.slice(0, 5).map((path) => path || "object").join(", ")}${more}. Make the file again with arxenal-skin`);
    }
    return one as Skin;
  });
}
