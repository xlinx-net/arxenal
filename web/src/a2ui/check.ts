// Whether what an agent sends is what A2UI's schemas and the two catalogs say, before anything is done with it. No schema is read here: src/generated/a2ui.ts has
// what is in them.
import { icons } from "../generated/icons.ts";
import * as tables from "../generated/a2ui.ts";
import type { Property } from "../generated/a2ui.ts";
import { filled, isObject } from "./functions.ts";
import { isScale } from "../scales.ts";

/** What is wrong with it, and where. */
export interface Problem {
  code: string;
  path: string;
  /** Of `errors` in renderer.json. */
  id: string;
  values?: Readonly<Record<string, string>>;
}
export const what = (id: keyof typeof tables.what, values: Readonly<Record<string, string>> = {}): string => filled(tables.what[id], values);

export type CatalogName = keyof typeof tables.catalogs;
export const catalogNamed = (id: unknown): CatalogName | null => (id === tables.catalogs.arxenal ? "arxenal" : id === tables.catalogs.basic ? "basic" : null);
const pascal = (name: string) => name.replace(/(?:^|_)([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
const arxNames = new Map(Object.keys(tables.components).map((name) => [pascal(name), name]));

export interface Known {
  /** As the catalogue calls it, or null for what is only in A2UI's basic catalog. */
  arx: string | null;
  properties: readonly Property[];
}
const known = new Map<string, Known>();
/** All that a component of the kit takes in A2UI. */
export function propertiesOf(arx: string): readonly Property[] {
  const { also = [], children, properties } = tables.components[arx] ?? { properties: [] };
  const all: Property[] = [...properties];
  for (const one of also.flatMap((group) => tables.groups[group] ?? [])) {
    if (!all.some(({ key }) => key === one.key)) {
      all.push(one);
    }
  }
  if (children) {
    all.push(children === "pages" ? { key: "pages", type: "plain_records", fields: [{ key: "label", type: "string", required: true }, { key: "children", type: "children" }] } : { key: "children", type: "children" });
  }
  if (also.includes("field")) {
    all.push({ key: "@checks", type: "checks" });
  }
  return all;
}
export function find(catalog: CatalogName, name: string): Known | null {
  const key = `${catalog} ${name}`;
  const had = known.get(key);
  if (had) {
    return had;
  }
  const arx = catalog === "arxenal" ? arxNames.get(name) : undefined;
  const made = arx ? { arx, properties: propertiesOf(arx) } : catalog === "basic" && Object.hasOwn(tables.basic, name) ? { arx: null, properties: tables.basic[name] ?? [] } : null;
  if (made) {
    known.set(key, made);
  }
  return made;
}

const ID = /^[\p{XID_Start}_][\p{XID_Continue}]*$/u;
export const isId = (value: unknown): value is string => typeof value === "string" && ID.test(value);
export const isColor = (text: string): boolean => /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(text);
export const isIcon = (name: unknown): boolean => typeof name === "string" && Object.hasOwn(icons, name);
const { pieces } = tables;

const escaped = (name: string) => name.replaceAll("~", "~0").replaceAll("/", "~1");

/** Looks through a message, and remembers what is wrong. */
export class Checker {
  readonly problems: Problem[] = [];
  /** The catalog of the surface, for calls that don't say theirs. */
  catalog: unknown;

  constructor(catalog?: unknown) {
    this.catalog = catalog;
  }
  add(path: string, id: string, values?: Readonly<Record<string, string>>, code = "VALIDATION_FAILED"): false {
    this.problems.push({ code, path: path || "/", id, ...(values ? { values } : {}) });
    return false;
  }
  wrong(path: string, id: keyof typeof tables.what, values?: Readonly<Record<string, string>>): false {
    return this.add(path, "wrong", { what: what(id, values) });
  }

  /** An object that has only what is named, and all that has to be there. */
  object(value: unknown, path: string, properties: readonly Property[]): value is Readonly<Record<string, unknown>> {
    if (!isObject(value)) {
      return this.wrong(path, "object");
    }
    const before = this.problems.length;
    for (const [key, one] of Object.entries(value)) {
      const property = properties.find((other) => other.key === key);
      if (property) {
        this.value(one, property, `${path}/${escaped(key)}`);
      } else if (key.startsWith("@")) {
        this.add(`${path}/${escaped(key)}`, "reserved", { name: key }, "INVALID_RESERVED_KEY");
      } else {
        this.add(`${path}/${escaped(key)}`, "unknown_property", { name: key });
      }
    }
    for (const { key, required } of properties) {
      if (required && !Object.hasOwn(value, key)) {
        this.add(`${path}/${escaped(key)}`, "missing", { name: key });
      }
    }
    return this.problems.length === before;
  }

  /** A binding or a call. Gives false if it is neither. */
  #dynamic(value: unknown, path: string, calls = true): boolean {
    if (!isObject(value)) {
      return false;
    }
    if (Object.hasOwn(value, "@path")) {
      this.object(value, path, pieces.path);
      return true;
    }
    if (calls && Object.hasOwn(value, "@call")) {
      this.call(value, path);
      return true;
    }
    return false;
  }
  call(value: Readonly<Record<string, unknown>>, path: string): void {
    const name = value["@call"];
    if (typeof name !== "string") {
      this.wrong(`${path}/@call`, "string");
      return;
    }
    if (name === "@index") {
      this.object(value, path, pieces.index);
      return;
    }
    const from = value.catalogId ?? this.catalog;
    const catalog = catalogNamed(from);
    if (!catalog) {
      this.add(`${path}/${value.catalogId === undefined ? "@call" : "catalogId"}`, from === undefined ? "no_default_catalog" : "no_catalog", { name: String(from) }, "CATALOG_NOT_FOUND");
      return;
    }
    const args = catalog === "basic" && Object.hasOwn(tables.functions, name) ? tables.functions[name] : undefined;
    if (!args) {
      this.add(`${path}/@call`, "no_function", { name });
      return;
    }
    this.object(value, path, pieces.call.map((one) => (one.type === "args" ? { ...one, fields: args } : one)));
  }

  #list(value: unknown, path: string, least: number, each: (one: unknown, path: string) => void): void {
    if (!Array.isArray(value) || value.length < least) {
      this.wrong(path, least > 0 ? "list_from" : "list", { n: String(least) });
      return;
    }
    value.forEach((one, i) => each(one, `${path}/${i}`));
  }

  value(value: unknown, property: Property, path: string): void {
    const { type, values = [], fields = [], least } = property;
    switch (type) {
      case "string":
      case "picture":
      case "color":
        if (typeof value !== "string" ? !this.#dynamic(value, path) : type === "color" && !isColor(value)) {
          this.wrong(path, type === "color" ? "color" : "string");
        }
        return;
      case "number":
      case "whole":
        if (typeof value !== "number" && !(property.canBeNone && value === "") && !this.#dynamic(value, path)) {
          this.wrong(path, "number");
        }
        return;
      case "bool":
        if (typeof value !== "boolean" && !this.#dynamic(value, path)) {
          this.wrong(path, "bool");
        }
        return;
      case "strings":
        if (!(Array.isArray(value) && value.every((one) => typeof one === "string")) && !this.#dynamic(value, path)) {
          this.wrong(path, "strings");
        }
        return;
      case "bools":
        this.#list(value, path, least ?? 0, (one, at) => this.value(one, { key: "", type: "bool" }, at));
        return;
      case "numbers":
      case "wholes":
        if (!this.#dynamic(value, path, false)) {
          this.#list(value, path, 0, (one, at) => {
            if (type === "wholes" ? !Number.isInteger(one) : typeof one !== "number" && !(one === null && property.holes)) {
              this.wrong(at, type === "wholes" ? "whole" : "number");
            }
          });
        }
        return;
      case "rows":
        if (!this.#dynamic(value, path, false)) {
          this.#list(value, path, 0, (one, at) => {
            if (!(Array.isArray(one) && one.every((each) => typeof each === "string"))) {
              this.wrong(at, "strings");
            }
          });
        }
        return;
      case "records":
        if (!this.#dynamic(value, path, false)) {
          this.#list(value, path, 0, (one, at) => this.object(one, at, fields));
        }
        return;
      case "plain_records":
        this.#list(value, path, least ?? 0, (one, at) => this.object(one, at, fields));
        return;
      case "options":
      case "args":
        this.object(value, path, type === "args" ? fields : propertiesOf(property.of ?? ""));
        return;
      case "enum":
        if (typeof value !== "string" || !values.includes(value)) {
          this.wrong(path, "one_of", { all: values.join(", ") });
        }
        return;
      case "enums":
        this.#list(value, path, 0, (one, at) => this.value(one, { key: "", type: "enum", values }, at));
        return;
      case "width":
        if (!(typeof value === "number" && Number.isInteger(value) && value >= 1) && value !== "natural" && value !== "fill") {
          this.wrong(path, "width");
        }
        return;
      case "icon":
        if (!isIcon(value) && !this.#dynamic(value, path, false)) {
          this.wrong(path, "icon");
        }
        return;
      case "basic_icon":
        if (isObject(value) && Object.hasOwn(value, "svgPath")) {
          this.object(value, path, pieces.svg);
        } else if (!(typeof value === "string" && (Object.hasOwn(tables.icons, value) || tables.iconsWithoutAPicture.includes(value))) && !this.#dynamic(value, path, false)) {
          this.wrong(path, "icon");
        }
        return;
      case "scale":
        if (value !== "even" && value !== "log" && !this.#dynamic(value, path, false) && !isPoints(value)) {
          this.wrong(path, "scale");
        }
        return;
      case "component":
      case "child":
        if (!isId(value)) {
          this.wrong(path, "id");
        }
        return;
      case "children":
        if (isObject(value)) {
          this.object(value, path, pieces.children_from_a_list);
        } else if (!(Array.isArray(value) && value.every(isId))) {
          this.wrong(path, "children");
        }
        return;
      case "action":
        this.#action(value, path);
        return;
      case "checks":
        this.#list(value, path, 0, (one, at) => this.object(one, at, pieces.check));
        return;
      case "condition":
        if (!this.#dynamic(value, path)) {
          this.wrong(path, "condition");
        }
        return;
      case "any":
        if (isObject(value) && !this.#dynamic(value, path)) {
          this.#plain(value, path);
        }
        return;
      case "values":
        // What an event tells: anything, with bindings and calls also further in
        if (isObject(value)) {
          for (const [key, one] of Object.entries(value)) {
            this.#deep(one, `${path}/${escaped(key)}`);
          }
        } else {
          this.wrong(path, "object");
        }
        return;
      case "plain_string":
        if (typeof value !== "string") {
          this.wrong(path, "string");
        }
        return;
      case "plain_bool":
        if (typeof value !== "boolean") {
          this.wrong(path, "bool");
        }
        return;
      case "plain_number":
        if (typeof value !== "number") {
          this.wrong(path, "number");
        }
        return;
      case "plain_int":
        if (!Number.isInteger(value) || (value as number) < (least ?? Number.NEGATIVE_INFINITY)) {
          this.wrong(path, least === undefined ? "whole" : "whole_from", { n: String(least) });
        }
        return;
      case "object":
        if (!isObject(value)) {
          this.wrong(path, "object");
        }
        return;
      case "metadata":
      case "accessibility":
      case "index_args":
        this.object(value, path, pieces[type]);
        return;
      case "components":
        this.#list(value, path, 1, () => {}); // Each is looked at by itself, as the others are taken without it
        return;
      case "anything":
        return;
      default:
        throw new Error(`No type ${type}`);
    }
  }
  #plain(value: Readonly<Record<string, unknown>>, path: string): void {
    for (const key of Object.keys(value)) {
      if (/^@([^@]|$)/.test(key)) {
        this.add(`${path}/${escaped(key)}`, "reserved", { name: key }, "INVALID_RESERVED_KEY");
      }
    }
  }
  #deep(value: unknown, path: string): void {
    if (Array.isArray(value)) {
      value.forEach((one, i) => this.#deep(one, `${path}/${i}`));
    } else if (isObject(value) && !this.#dynamic(value, path)) {
      this.#plain(value, path);
      for (const [key, one] of Object.entries(value)) {
        this.#deep(one, `${path}/${escaped(key)}`);
      }
    }
  }
  #action(value: unknown, path: string): void {
    const [only, ...more] = isObject(value) ? Object.keys(value) : [];
    if (!isObject(value) || more.length || (only !== "event" && only !== "functionCall")) {
      this.wrong(path, "action");
    } else if (only === "event") {
      this.object(value.event, `${path}/event`, pieces.event);
    } else if (!isObject(value.functionCall)) {
      this.wrong(`${path}/functionCall`, "object");
    } else {
      this.call(value.functionCall, `${path}/functionCall`);
    }
  }
}

/** Points of a scale as they come, before anybody knows the range that they are for. */
export function isPoints(value: unknown): boolean {
  const points = Array.isArray(value) ? value : [];
  const ends = [points[0], points.at(-1)] as { value?: unknown }[];
  return points.every((one) => isObject(one) && typeof one.at === "number" && typeof one.value === "number") && isScale(value as never, Number(ends[0]?.value), Number(ends[1]?.value));
}
