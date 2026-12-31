// What an agent says in A2UI's messages, as options of the kit's components, and what a person does with these, as messages for the agent. Nothing in here draws, waits
// or sends: an app hands in what came, and is told what is to go out. The rules are in catalogue/a2ui/README.md, and the cases there hold every platform to them.
import * as tables from "../generated/a2ui.ts";
import type { Property, Write } from "../generated/a2ui.ts";
import { idsOf, namedAs } from "../core/semantics.ts";
import { type CatalogName, catalogNamed, Checker, find, isColor, isIcon, isPoints, type Known, type Problem, propertiesOf, what } from "./check.ts";
import { lookUp, measure, pathOf, put, wayTo } from "./data.ts";
import { type Data, type Expression, filled, type Found, isLonger, isObject, isYes, lettersIn, numberOf, type OwnWords, readTemplate, textOf, type Verdict, work, Wrong } from "./functions.ts";
import { Patterns } from "./pattern.ts";

/** What something is known by among all that a surface shows, however its options change. */
export const KEY: unique symbol = Symbol("key");
/** Which component an option means, by its key, for who draws it. */
export const POINTS: unique symbol = Symbol("points");
/** A component of the kit with its options, as the catalogue's pages have them. `in_a_row` and `in_a_column` are layouts, and the only ones that aren't components. */
export interface Entry {
  readonly [KEY]: string;
  readonly component: string;
  readonly children?: readonly Entry[];
  readonly pages?: readonly { readonly label: string; readonly children: readonly Entry[] }[];
  readonly [option: string]: unknown;
}

/** A message for the agent, by A2UI's renderer_to_agent.json. */
export type Outgoing = { readonly version: "1.0" } & (
  | { readonly action: Readonly<Record<string, unknown>> }
  | { readonly error: Readonly<Record<string, unknown>> }
  | { readonly rendererFunctionResponse: Readonly<Record<string, unknown>> }
);
/** What goes along with it, wherever the transport has a place for that. */
export interface Along {
  /** A2UI's renderer_data_model.json: with an action, once a surface was made with `sendDataModel`. What was typed into a secret field isn't in it. */
  a2uiRendererDataModel?: { readonly version: "1.0"; readonly surfaces: Readonly<Record<string, unknown>> };
}

export type Limits = { readonly [name in keyof typeof tables.limits]: number };

export interface RendererOptions {
  /** Called with each message for the agent, in order, once all is as it says. */
  send: (message: Outgoing, along: Along) => void;
  /** The time of day, in milliseconds since 1970, for the `timestamp` of an action. Nothing goes by it. */
  now?: () => number;
  /** Whether a picture may be loaded from there. Loading one tells whoever has that address, so without this only those are shown that are in the message themselves. */
  allowsPicture?: (address: string) => boolean;
  /** Opens an address of http or https, after a person did something that asks for it. Without this nothing is opened. */
  openUrl?: (address: string) => void;
  /** Which language numbers, dates and plurals are written in. */
  language?: string;
  /** Other words for what it says itself, by their ids in `words` of the catalogue's a2ui/renderer.json: another language. */
  words?: Partial<OwnWords>;
  /** Lower ones than the catalogue's, for a small device. */
  limits?: Partial<Limits>;
}

/** What an agent said of one component. */
interface Said {
  readonly id: string;
  readonly name: string;
  readonly catalog: CatalogName;
  readonly known: Known;
  readonly raw: Readonly<Record<string, unknown>>;
}
/** Where in the data a component is, if it is made from a list. */
interface Place {
  readonly scope: string;
  readonly ending: string;
  readonly index: number | null;
}
/** One that is shown now. */
interface Shown extends Place {
  readonly key: string;
  readonly said: Said;
}
/**
 * How much may be done for patterns in one drawing of a surface, or in one thing that a person does before that: so much for those that go by what a person typed, and as much for all others.
 * Apart, as an agent hears when there is too much of the others, and could else read by that how much there was to do for what was typed.
 */
interface Looking {
  readonly typed: Patterns;
  readonly others: Patterns;
}
const looking = (limits: Limits): Looking => ({ typed: new Patterns(limits), others: new Patterns(limits) });

interface Numbered {
  readonly texts: readonly string[];
  readonly numbers: readonly number[];
  /** The highest that was ever given. */
  readonly last: number;
}
interface Surface {
  readonly id: string;
  /** Another one for each that was made, also with the same id. */
  readonly made: number;
  readonly catalogId: string | undefined;
  readonly sendsData: boolean;
  data: Data;
  readonly components: Map<string, Said>;
  /** What a person changed and nothing in the data has a place for: by the key of the component, and then by the option. */
  readonly own: Map<string, Map<string, unknown>>;
  readonly closed: Set<string>;
  /** Where in the data something secret is. */
  readonly secrets: Set<string>;
  /** Where in the data a person put something, and the agent nothing since. */
  readonly typed: Set<string>;
  /** The numbers of what is made from lists, by the lists. */
  readonly lists: Map<string, Numbered>;
  /** The highest number that a list had which isn't remembered any more. */
  forgotten: number;
  /** What the agent was told is wrong, and still is, and what of. */
  told: ReadonlyMap<string, string>;
  shown: Map<string, Shown>;
  entries: readonly Entry[];
}
/** What may be seen of what is secret: nothing, only if just that is asked for, or all. */
type Sees = "nothing" | "if_asked" | "all";
interface Context extends Place {
  readonly surface: Surface;
  readonly catalog: CatalogName | null;
  readonly sees: Sees;
  readonly byPerson: boolean;
  /** For a text that isn't in the data yet. */
  readonly instead?: { readonly path: string; readonly value: Data };
}
/** While a surface is put together. */
interface Making {
  readonly surface: Surface;
  readonly shown: Map<string, Shown>;
  readonly lists: Map<string, Numbered>;
  readonly over: Entry[];
  readonly told: Map<string, [code: string, id: string, values: Readonly<Record<string, string>>]>;
  /** What goes by something that a person typed. Nobody is told whether it is right. */
  readonly unsaid: Set<string>;
  /** Places that a secret field is bound to and nobody knew of: something may have shown them by then. */
  readonly secrets: Set<string>;
}
type Callback = (...given: unknown[]) => void;
/** Where a record was in what the agent said, as those that are none are left out. */
const AT = Symbol("at");
const placeOf = (records: readonly unknown[], at: number): number => (records[at] as { [AT]?: number } | undefined)?.[AT] ?? at;
/** Of a record that a person added: which one of those it is. The agent said nothing of it, so none of its places are for it. */
const ADDED = Symbol("added");
const addedOf = (record: unknown): number | undefined => (record as { [ADDED]?: number } | undefined)?.[ADDED];

const newMaking = (surface: Surface): Making => ({ surface, shown: new Map(), lists: new Map(), over: [], told: new Map(), unsaid: new Set(), secrets: new Set() });
const ROOT: Place = { scope: "", ending: "", index: null };
const camel = (name: string) => name.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase());
/** As an event tells it: names as A2UI has them. */
const toAgent = (value: unknown): unknown => (Array.isArray(value) ? value.map(toAgent) : isObject(value) ? Object.fromEntries(Object.entries(value).map(([key, one]) => [camel(key), toAgent(one)])) : value ?? null);
const isBinding = (raw: unknown): raw is { "@path": string } => isObject(raw) && typeof raw["@path"] === "string";
const isCall = (raw: unknown): raw is Readonly<Record<string, unknown>> => isObject(raw) && typeof raw["@call"] === "string";
const writes = (arx: string): readonly Write[] => tables.writes[arx] ?? [];
const optionsOf = (put: Write): string[] => [...Object.keys(put.puts ?? {}), ...(put.into ? [put.into] : []), ...(put.in_or_out ? [put.in_or_out.option] : []), ...(put.orders ? [put.orders.option] : [])];

/** What every component has beside what its catalog says. Its id is looked at by itself. */
const envelope: readonly Property[] = tables.pieces.every_component.filter(({ key }) => key !== "id");

/** The components that one is made of, and where it says so. */
function* childrenOf({ raw, known }: Pick<Said, "raw" | "known">): Generator<[id: string, path: string]> {
  for (const { key, type, fields = [] } of known.properties) {
    const value = raw[key];
    if (type === "child" && typeof value === "string") {
      yield [value, `/${key}`];
    } else if (type === "children" && Array.isArray(value)) {
      yield* value.map((id, i): [string, string] => [id as string, `/${key}/${i}`]);
    } else if (type === "children" && isObject(value)) {
      yield [value.componentId as string, `/${key}/componentId`];
    } else if (type === "plain_records" && Array.isArray(value)) {
      for (const [i, one] of value.entries()) {
        for (const [id, path] of childrenOf({ raw: one as Said["raw"], known: { arx: null, properties: fields } })) {
          yield [id, `/${key}/${i}${path}`];
        }
      }
    }
  }
}

export class A2uiRenderer {
  readonly #options: RendererOptions;
  readonly #limits: Limits;
  readonly #own: OwnWords;
  readonly #surfaces = new Map<string, Surface>();
  readonly #listeners = new Set<() => void>();
  readonly #out: [Outgoing, Along][] = [];
  #sending = false;
  #made = 0;
  #version = 0;
  #byPerson = false;
  /** What is being worked out goes by something that a person typed. What is wrong with it then isn't told: an agent that asks cleverly could read by that what is there. */
  #touched = false;
  /** Whether this component is there at all goes by that, and so nothing is told of it or of what is in it either. */
  #hushed = false;
  #looking: Looking;
  /** Whoever draws asks about the texts that are there, which the drawing did already. */
  #forDrawing = false;

  constructor(options: RendererOptions) {
    this.#options = options;
    this.#limits = { ...tables.limits, ...options.limits };
    this.#looking = looking(this.#limits);
    this.#own = { ...tables.words, ...options.words };
  }

  /** What this can show, for `a2uiRendererCapabilities` wherever the transport has a place for that. */
  static readonly capabilities = { "1.0": { supportedCatalogIds: [tables.catalogs.arxenal, tables.catalogs.basic] } } as const;

  // --- For who draws it ----------------------------------------------------------------------------------------------------

  /** The ids of the surfaces, in the order in which they were made. */
  surfaces(): string[] {
    return [...this.#surfaces.keys()];
  }
  /** What is on a surface, or null if there is none. */
  shown(surfaceId: string): readonly Entry[] | null {
    return this.#surfaces.get(surfaceId)?.entries ?? null;
  }
  /** A number that no other surface had or will have, also one with the same id. */
  made(surfaceId: string): number {
    return this.#surfaces.get(surfaceId)?.made ?? 0;
  }
  /** A person caused the last change, and not the agent. */
  changedByPerson(): boolean {
    return this.#byPerson;
  }
  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => void this.#listeners.delete(listener);
  };
  version = (): number => this.#version;

  // --- What the agent says ---------------------------------------------------------------------------------------------------

  /** Takes a message, or a list of them, as it came out of JSON. What is wrong with it goes to the agent, and never throws. */
  receive(message: unknown): void {
    for (const one of Array.isArray(message) ? message : [message]) {
      this.#byPerson = false;
      this.#take(one);
      this.#settled();
    }
  }

  /** Once all is as it is now: to who draws it, and then to the agent. */
  #settled(): void {
    this.#version++;
    for (const listener of [...this.#listeners]) {
      listener();
    }
    if (this.#sending) {
      return; // The app does something while it is told. What comes of that goes after the rest
    }
    this.#sending = true;
    try {
      for (let one = this.#out.shift(); one; one = this.#out.shift()) {
        this.#options.send(...one);
      }
    } finally {
      this.#sending = false;
    }
  }
  #error(error: Readonly<Record<string, unknown>>): void {
    this.#out.push([{ version: "1.0", error }, {}]);
  }
  #words(id: string, values: Readonly<Record<string, string>> = {}): string {
    return filled((tables.errors as Readonly<Record<string, string>>)[id] ?? id, values);
  }
  #refuse(problems: readonly Problem[], surfaceId: string): void {
    for (const { code, path, id, values } of problems.slice(0, this.#limits.errors)) {
      this.#error({ code, surfaceId, path, message: this.#words(id, values) });
    }
  }

  #take(message: unknown): void {
    const checker = new Checker();
    const kinds = isObject(message) ? Object.keys(message).filter((key) => key !== "version") : [];
    const kind = kinds[0] ?? "";
    const body = isObject(message) ? message[kind] : undefined;
    const surfaceId = isObject(body) && typeof body.surfaceId === "string" ? body.surfaceId : "";
    const large = measure(message, this.#limits.message_depth, this.#limits.message_values);
    if (large) {
      this.#error({ code: large === "deep" ? "RECURSION_LIMIT_EXCEEDED" : "LIMIT_EXCEEDED", surfaceId, message: large === "deep" ? this.#words("deep_message", { n: String(this.#limits.message_depth) }) : this.#words("too_large", { n: String(this.#limits.message_values) }) });
      return;
    }
    if (!isObject(message)) {
      checker.add("/", "not_an_object");
    } else if (message.version !== "1.0") {
      checker.add("/version", "version");
    } else if (kinds.length !== 1 || !Object.hasOwn(tables.messages, kind)) {
      checker.add("/", "kind");
    }
    if (checker.problems.length) {
      this.#refuse(checker.problems, surfaceId);
      return;
    }
    const fine = checker.object(body, "", tables.messages[kind] ?? []);
    if (kind === "callRendererFunction" || kind === "agentFunctionResponse") {
      this.#call(kind, body, checker);
      return;
    }
    if (!fine || !isObject(body)) {
      this.#refuse(checker.problems, surfaceId);
      return;
    }
    if (kind === "createSurface") {
      this.#create(surfaceId, body);
    } else if (kind === "deleteSurface") {
      this.#surfaces.delete(surfaceId);
    } else {
      const surface = this.#surfaces.get(surfaceId);
      if (!surface) {
        this.#error({ code: "INTEGRITY_ERROR", surfaceId, message: this.#words("no_surface", { name: surfaceId }) });
        return;
      }
      if (kind === "updateComponents") {
        this.#components(surface, body.components as readonly unknown[]);
      } else {
        this.#put(surface, typeof body.path === "string" ? body.path : "", body.value as Data);
      }
      this.#make(surface);
    }
  }

  /** No function of the two catalogs can be called by an agent, and none of an agent is called from here. */
  #call(kind: string, body: unknown, { problems }: Checker): void {
    const { functionCallId, callFunction } = isObject(body) ? body : {};
    if (typeof functionCallId !== "string") {
      this.#refuse(problems, "");
      return;
    }
    const code = "INVALID_FUNCTION_CALL";
    if (kind === "agentFunctionResponse") {
      this.#error({ code, functionCallId, message: this.#words("no_call", { name: functionCallId }) });
      return;
    }
    const { "@call": name, catalogId } = isObject(callFunction) ? callFunction : {};
    if (problems[0] || typeof name !== "string" || typeof catalogId !== "string") {
      const [first] = problems;
      this.#error({ code, functionCallId, message: first ? this.#words(first.id, first.values) : this.#words("missing", { name: typeof name === "string" ? "catalogId" : "@call" }) });
      return;
    }
    const catalog = catalogNamed(catalogId);
    const why = !catalog ? this.#words("no_catalog", { name: catalogId }) : this.#words(name === "@index" || (catalog === "basic" && Object.hasOwn(tables.functions, name)) ? "agent_call" : "no_function", { name });
    this.#out.push([{ version: "1.0", rendererFunctionResponse: { functionCallId, error: { code, message: why } } }, {}]);
  }

  #create(id: string, body: Readonly<Record<string, unknown>>): void {
    const { catalogId, dataModel, components } = body as { catalogId?: string; dataModel?: Data; components?: readonly unknown[] };
    const bad = (code: string, words: string, name: string, path?: string) => this.#error({ code, surfaceId: id, ...(path ? { path } : {}), message: this.#words(words, { name, n: name }) });
    if (this.#surfaces.has(id)) {
      bad("INTEGRITY_ERROR", "surface_there", id);
    } else if (catalogId !== undefined && !catalogNamed(catalogId)) {
      bad("CATALOG_NOT_FOUND", "no_catalog", catalogId, "/catalogId");
    } else if (this.#surfaces.size >= this.#limits.surfaces) {
      bad("LIMIT_EXCEEDED", "too_many_surfaces", String(this.#limits.surfaces));
    } else {
      const surface: Surface = { id, made: ++this.#made, catalogId, sendsData: body.sendDataModel === true, data: {}, components: new Map(), own: new Map(), closed: new Set(), secrets: new Set(), typed: new Set(), lists: new Map(), forgotten: 0, told: new Map(), shown: new Map(), entries: [] };
      this.#surfaces.set(id, surface);
      if (dataModel !== undefined) {
        this.#put(surface, "", dataModel);
      }
      this.#components(surface, components ?? []);
      this.#make(surface);
    }
  }

  /** Each by itself, in order. One that won't do is as if it hadn't been sent, and the others are taken. */
  #components(surface: Surface, all: readonly unknown[]): void {
    const problems: Problem[] = [];
    let full = false;
    for (const [i, raw] of all.entries()) {
      const path = `/components/${i}`;
      const checker = new Checker(surface.catalogId);
      const said = this.#component(surface, raw, path, checker);
      problems.push(...checker.problems);
      if (!said) {
        continue;
      }
      if (!surface.components.has(said.id) && surface.components.size >= this.#limits.components) {
        if (!full) {
          full = true;
          problems.push({ code: "LIMIT_EXCEEDED", path, id: "too_many_components", values: { n: String(this.#limits.components) } });
        }
        continue;
      }
      surface.components.set(said.id, said);
      // What the agent says goes before what a person changed and it has no place for, and what was closed opens again
      const isIts = (key: string) => key === said.id || key.startsWith(`${said.id}/`);
      for (const key of [...surface.own.keys()].filter(isIts)) {
        surface.own.delete(key);
      }
      for (const key of [...surface.closed].filter(isIts)) {
        surface.closed.delete(key);
      }
    }
    this.#refuse(problems, surface.id);
  }
  #component(surface: Surface, raw: unknown, path: string, checker: Checker): Said | null {
    if (!isObject(raw)) {
      checker.wrong(path, "object");
      return null;
    }
    const { id, component: name, "@catalogId": own } = raw;
    if (typeof name !== "string" || (own !== undefined && typeof own !== "string")) {
      checker.object({ component: name, ...(own === undefined ? {} : { "@catalogId": own }) }, path, envelope);
      return null;
    }
    checker.value(id, { key: "id", type: "child" }, `${path}/id`);
    const catalogId = own ?? surface.catalogId;
    const catalog = catalogNamed(catalogId);
    if (!catalog) {
      checker.add(`${path}/${own === undefined ? "component" : "@catalogId"}`, catalogId === undefined ? "no_default_catalog" : "no_catalog", { name: String(catalogId) }, "CATALOG_NOT_FOUND");
      return null;
    }
    const known = find(catalog, name);
    if (!known) {
      checker.add(`${path}/component`, "no_component", { name });
      return null;
    }
    checker.object(raw, path, [{ key: "id", type: "anything" }, ...envelope, ...known.properties]);
    if (checker.problems.length) {
      return null;
    }
    const said: Said = { id: id as string, name, catalog, known, raw };
    const isPage = (one: Said | undefined) => one?.known.arx === "page";
    for (const [child, at] of childrenOf(said)) {
      if (this.#leadsTo(surface, child, said.id)) {
        checker.add(`${path}${at}`, "circle", { name: said.id });
      } else if (isPage(surface.components.get(child))) {
        checker.add(`${path}${at}`, "parent", {}, "UNALLOWED_PARENT");
      }
    }
    if (isPage(said) && said.id !== "root" && [...surface.components.values()].some((one) => one.id !== said.id && [...childrenOf(one)].some(([child]) => child === said.id))) {
      checker.add(`${path}/component`, "parent", {}, "UNALLOWED_PARENT");
    }
    return checker.problems.length ? null : said;
  }
  #leadsTo(surface: Surface, from: string, to: string): boolean {
    const [open, seen] = [[from], new Set<string>()];
    for (let id = open.pop(); id !== undefined; id = open.pop()) {
      if (id === to) {
        return true;
      }
      const said = seen.has(id) ? undefined : surface.components.get(id);
      seen.add(id);
      if (said) {
        open.push(...[...childrenOf(said)].map(([child]) => child));
      }
    }
    return false;
  }

  /** Puts something into the data, and tells the agent if that can't be. */
  #put(surface: Surface, path: string, value: Data, scope = ""): void {
    try {
      const way = wayTo(path, scope);
      const after = way.length ? put(surface.data, way, value) : (value ?? {});
      const large = measure(after, this.#limits.message_depth, this.#limits.values);
      if (large) {
        this.#error({ code: "LIMIT_EXCEEDED", surfaceId: surface.id, message: large === "deep" ? this.#words("deep_message", { n: String(this.#limits.message_depth) }) : this.#words("too_many_values", { n: String(this.#limits.values) }) });
        return;
      }
      surface.data = after;
      const place = pathOf(way);
      if (this.#byPerson) {
        surface.typed.add(place);
      } else {
        for (const one of [...surface.typed].filter((each) => each === place || each.startsWith(`${place}/`))) {
          surface.typed.delete(one);
        }
      }
    } catch (error) {
      const { id, values } = asWrong(error);
      this.#error({ code: "DATA_ERROR", surfaceId: surface.id, message: this.#words(id, values) });
    }
  }

  // --- Values ------------------------------------------------------------------------------------------------------------------

  #read(path: string, { surface, scope, sees, instead }: Context): Found {
    const way = wayTo(path, scope);
    const place = pathOf(way);
    this.#touched ||= [...surface.typed, ...surface.secrets].some((one) => one === place || one.startsWith(`${place}/`) || place.startsWith(`${one}/`));
    if (instead?.path === place) {
      return instead.value;
    }
    const found = lookUp(surface.data, way);
    if (sees === "all") {
      return found;
    }
    let seen = found;
    for (const secret of surface.secrets) {
      if (secret === place) {
        return sees === "if_asked" ? found : undefined;
      }
      if (secret.startsWith(`${place}/`)) {
        const inside = wayTo(secret.slice(place.length));
        // What it was in can be a list or a text by now, and then there is nothing to take out
        seen = lookUp(seen, inside) === undefined ? seen : put(seen, inside, null);
      }
    }
    return seen;
  }
  /** What a value, a path or a call comes to. */
  #find(raw: unknown, context: Context, depth = 0): Found {
    if (isBinding(raw)) {
      return this.#read(raw["@path"], context);
    }
    if (isCall(raw)) {
      const args = isObject(raw.args) ? raw.args : {};
      const catalog = catalogNamed(raw.catalogId) ?? context.catalog;
      return this.#work(raw["@call"] as string, args, { ...context, catalog }, (one, inside) => this.#find(one, inside, depth + 1), depth);
    }
    return raw as Found;
  }
  #work<T>(name: string, args: Readonly<Record<string, T>>, context: Context, find: (arg: T, context: Context) => Found, depth: number): Found {
    if (depth > this.#limits.depth) {
      throw new Wrong("deep_message", { n: String(this.#limits.depth) });
    }
    // A secret that is asked for is that value itself, and nothing that is made of it
    const inside: Context = context.sees === "all" ? context : { ...context, sees: "nothing" };
    if (name === "@index") {
      if (context.index === null) {
        throw new Wrong("index");
      }
      const offset = args.offset === undefined ? 0 : numberOf(find(args.offset, inside));
      return context.index + (Number.isFinite(offset) ? offset : 0);
    }
    const takes = context.catalog === "basic" && Object.hasOwn(tables.functions, name) ? tables.functions[name] : undefined;
    if (!takes) {
      throw new Wrong("no_function", { name });
    }
    for (const { key, required } of takes) {
      if (required && args[key] === undefined) {
        throw new Wrong("missing", { name: `${name}.${key}` });
      }
    }
    if (name === "formatString") {
      return this.#fill(args.value as T, inside, find, depth);
    }
    const given = Object.fromEntries(Object.entries(args).map(([key, one]) => [key, key === "values" && Array.isArray(one) ? one.map((each: T) => find(each, inside) ?? null) : find(one, inside)]));
    if (name === "openUrl") {
      if (!context.byPerson) {
        throw new Wrong("by_a_person", { name });
      }
      const address = textOf(given.url);
      if (!this.#options.openUrl || !new RegExp(tables.links, "i").test(address)) {
        throw new Wrong("url");
      }
      this.#options.openUrl(address);
      return null;
    }
    return work(name, given, this.#options.language ?? "en", this.#own, (pattern, text) => (this.#touched || this.#hushed ? this.#looking.typed : this.#looking.others).find(pattern, text, this.#forDrawing));
  }
  /** Only what the agent wrote in the component is read as a template. What comes out of the data is words, whoever wrote those. */
  #fill<T>(value: T, context: Context, find: (arg: T, context: Context) => Found, depth: number): string {
    const written = typeof value === "string" ? value : isObject(value) && typeof value.value === "string" && Object.keys(value).length === 1 ? value.value : null;
    return written === null ? textOf(find(value, context)) : readTemplate(written).map((one) => textOf(this.#express(one, context, depth + 1))).join("");
  }
  #express(one: Expression, context: Context, depth: number): Found {
    if ("path" in one) {
      return this.#read(one.path, context);
    }
    if ("call" in one) {
      return this.#work<Expression>(one.call, one.args, context, (arg, inside) => this.#express(arg, inside, depth + 1), depth);
    }
    return "text" in one ? one.text : "value" in one ? one.value : null;
  }
  /** For what an event tells: also what is further in. Names that begin with @@ have one of them. */
  #deep(raw: unknown, context: Context): Data {
    if (isBinding(raw) || isCall(raw)) {
      return this.#find(raw, context) ?? null;
    }
    if (Array.isArray(raw)) {
      return raw.map((one) => this.#deep(one, context));
    }
    return isObject(raw) ? Object.fromEntries(Object.entries(raw).map(([key, one]) => [key.startsWith("@@") ? key.slice(1) : key, this.#deep(one, context)])) : (raw as Data);
  }

  // --- What is shown -----------------------------------------------------------------------------------------------------------

  #make(surface: Surface): void {
    // Each drawing has all of it, also after something that a person did: else a page could show something else after a press than after a message
    this.#looking = looking(this.#limits);
    this.#hushed = false;
    let making = newMaking(surface);
    let root = this.#build("root", ROOT, 1, making);
    if (making.secrets.size) {
      // What came before the secret field may show what is there, so all of it is made again. A field that is only there now comes the next time
      for (const place of making.secrets) {
        surface.secrets.add(place);
      }
      making = newMaking(surface);
      this.#looking = looking(this.#limits); // What was made before that doesn't count
      root = this.#build("root", ROOT, 1, making);
    }
    const [first] = root;
    const alone = root.length === 1 && first && tables.fillsTheScreen.includes(first.component);
    surface.entries = [...(first ? (alone ? root : [{ [KEY]: "page", component: "page", children: inColumn(root) } as Entry]) : []), ...making.over].map((one) => this.#pointed(one, making)).filter((one) => !("waits" in one));
    surface.shown = making.shown;
    for (const [list, one] of making.lists) {
      surface.lists.delete(list);
      surface.lists.set(list, one); // One that isn't shown just now keeps its numbers
    }
    for (const [list, { last }] of surface.lists) {
      if (surface.lists.size <= Math.max(this.#limits.drawn, making.lists.size)) {
        break;
      }
      surface.lists.delete(list); // An agent that makes ever new lists in lists. What was shown last is kept longest, and no number is given again
      surface.forgotten = Math.max(surface.forgotten, last);
    }
    for (const [key, one] of [...surface.own.keys()].map((key) => [key, making.shown.get(key)] as const)) {
      if (!one && key.includes("/")) {
        surface.own.delete(key); // What was made from a list and is gone is another one if it comes again
      }
    }
    // Each once, for as long as it is so
    let count = 0;
    for (const [key, [code, id, values]] of making.told) {
      if (!surface.told.has(key) && count++ < this.#limits.errors) {
        this.#error({ code, surfaceId: surface.id, message: this.#words(id, values) });
      }
    }
    const told = new Map([...making.told].map(([key, [, , { name = "" }]]) => [key, name]));
    for (const [key, name] of making.unsaid.size ? surface.told : []) {
      // What goes by what was typed may be right by now or not. Both are the same here, as the agent could else tell by being told once more
      if (name.split(".").some((_, i, all) => making.unsaid.has(all.slice(0, i + 1).join(".")))) {
        told.set(key, name);
      }
    }
    surface.told = told;
  }
  #tell(making: Making, code: string, id: string, values: Readonly<Record<string, string>> = {}): void {
    if (this.#touched || this.#hushed) {
      return;
    }
    making.told.set(`${code} ${id} ${Object.values(values).join(" ")}`, [code, id, values]);
  }
  /** Does it, or tells the agent why not and gives nothing. */
  #try<T>(making: Making, name: string, doing: () => T): T | undefined {
    try {
      return doing();
    } catch (error) {
      const { id, values } = asWrong(error);
      this.#tell(making, "EXPRESSION_ERROR", "bound", { name, why: this.#words(id, values) });
      return undefined;
    }
  }

  #build(id: string, place: Place, depth: number, making: Making): Entry[] {
    const { surface, shown } = making;
    this.#touched = false;
    const said = surface.components.get(id);
    const key = place.ending ? `${id}/${place.ending}` : id;
    if (!said) {
      return []; // It may still come
    }
    if (depth > this.#limits.depth) {
      this.#tell(making, "RECURSION_LIMIT_EXCEEDED", "too_deep", { name: id, n: String(this.#limits.depth) });
      return [];
    }
    if (shown.has(key)) {
      this.#tell(making, "INTEGRITY_ERROR", "twice", { name: id });
      return [];
    }
    if (shown.size >= this.#limits.drawn) {
      this.#tell(making, "LIMIT_EXCEEDED", "too_many_drawn", { n: String(this.#limits.drawn) });
      return [];
    }
    const one: Shown = { ...place, key, said };
    shown.set(key, one);
    if (surface.closed.has(key)) {
      return [];
    }
    const hushed = this.#hushed;
    const made = said.known.arx ? this.#arx(said.known.arx, one, depth, making) : this.#basic(one, depth, making);
    this.#hushed = hushed;
    const over = made.filter(({ component }) => tables.components[component]?.over);
    making.over.push(...over);
    return made.filter((entry) => !over.includes(entry));
  }
  /** What is in something: those that are named, or one for each thing in a list. */
  #inside(raw: unknown, { scope, ending, index }: Place, depth: number, making: Making, name: string): Entry[] {
    if (!isObject(raw)) {
      return (Array.isArray(raw) ? (raw as string[]) : []).flatMap((id) => this.#build(id, { scope, ending, index }, depth + 1, making));
    }
    const { componentId, path } = raw as { componentId: string; path: string };
    this.#touched = false;
    return (
      this.#try(making, name, () => {
        const found = this.#read(path, this.#context(making.surface, { scope, ending, index }));
        if (this.#touched) {
          making.unsaid.add(name);
        }
        if (found === undefined || found === null) {
          return [];
        }
        if (!Array.isArray(found)) {
          this.#tell(making, "EXPRESSION_ERROR", "bound_wrong", { name, what: what("list") });
          return [];
        }
        const at = pathOf(wayTo(path, scope));
        this.#touched = false; // What is made of each thing is another matter
        const all = (found as readonly Data[]).slice(0, this.#limits.drawn); // More are never shown
        const ids = ownIds(all) ?? this.#numbered(`${name}/${ending}`, all, making);
        return ids.flatMap((id, i) => this.#build(componentId, { scope: `${at}/${i}`, ending: ending ? `${ending}-${id}` : id, index: i }, depth + 1, making));
      }) ?? []
    );
  }
  /**
   * Numbers for things without ids of their own. As with everything else that data says anew (README.md of the catalogue, "Which component is which"), one that is the same in
   * everything as one before is that one, wherever it is by now, and of the rest the first is the first that is left. A number that is gone isn't given again.
   */
  #numbered(list: string, all: readonly Data[], making: Making): string[] {
    const before = making.surface.lists.get(list) ?? { texts: [], numbers: [], last: making.surface.forgotten };
    const texts = all.map((one) => JSON.stringify(one));
    const left = new Map<string, number[]>();
    before.texts.forEach((text, i) => left.set(text, [...(left.get(text) ?? []), before.numbers[i] ?? 0]));
    const numbers = texts.map((text) => left.get(text)?.shift());
    const taken = new Set(numbers);
    const others = before.numbers.filter((one) => !taken.has(one));
    let { last } = before;
    const now = numbers.map((one) => one ?? others.shift() ?? ++last);
    making.lists.set(list, { texts, numbers: now, last });
    return now.map(String);
  }
  /** A call that doesn't say its catalog is from that of the surface, and never from that of the component which it is in. */
  #context(surface: Surface, { scope, ending, index }: Place, sees: Sees = "nothing"): Context {
    return { surface, scope, ending, index, catalog: catalogNamed(surface.catalogId), sees, byPerson: false };
  }

  /** One of the kit's own components. */
  #arx(arx: string, one: Shown, depth: number, making: Making): Entry[] {
    const { surface } = making;
    const { raw, id, known } = one.said;
    const own = surface.own.get(one.key);
    const { hasId, children, over } = tables.components[arx] ?? { properties: [] };
    const entry: Record<string | symbol, unknown> = { [KEY]: one.key, component: arx };
    if (hasId) {
      entry.id = idOf(id, one.ending);
    }
    this.#called(entry, one, making);
    const secret = tables.secret[arx];
    for (const property of known.properties) {
      const { key, option, type } = property;
      if (option === undefined) {
        continue; // What is in it, and checks: below
      }
      if (type === "action") {
        if (Object.hasOwn(raw, key) && !tables.nobodyDid[arx]?.includes(option)) {
          entry[option] = this.#callback(one, surface, option, property, raw[key]);
        }
        continue;
      }
      if (option === secret && isBinding(raw[key])) {
        const place = this.#try(making, `${id}.${key}`, () => pathOf(wayTo(raw[key]?.["@path" as never] ?? "", one.scope)));
        if (place !== undefined && !surface.secrets.has(place)) {
          making.secrets.add(place);
          return []; // It isn't known as secret yet: `#make`
        }
      }
      this.#touched = false; // What a person changed is there in any case, whatever the option before this one went by
      const said = own?.has(option) ? own.get(option) : this.#value(raw[key], property, `${id}.${key}`, option, one, making, false, option === secret ? "all" : "nothing");
      const value = type === "records" && !own?.has(option) ? withOwn(said, option, own) : said;
      if (property.required && this.#touched) {
        this.#hushed = true;
        making.unsaid.add(id);
      }
      if (value !== undefined) {
        entry[option] = value;
      } else if (property.required) {
        return []; // It comes once what it is bound to is there
      } else if (property.nullable && Object.hasOwn(raw, key)) {
        entry[option] = null; // Nobody knows it, which isn't the same as not having said it
      }
    }
    // What a person changes is told in any case, as somebody has to keep it
    for (const write of writes(arx)) {
      const said = optionsOf(write).some((option) => Object.hasOwn(raw, camel(option)));
      const property = known.properties.find(({ option }) => option === write.on);
      if (property && !(write.on in entry) && (said || !write.only_if_said)) {
        entry[write.on] = this.#callback(one, surface, write.on, property);
      }
    }
    const closes = tables.closes[arx];
    const property = known.properties.find(({ option }) => option === closes);
    if (closes && property && !(closes in entry)) {
      entry[closes] = this.#callback(one, surface, closes, property);
    }
    if (children === "any") {
      entry.children = this.#inside(raw.children, one, depth, making, `${id}.children`);
    } else if (children === "pages") {
      entry.pages = ((raw.pages ?? []) as Said["raw"][]).map((page, i) => ({ label: this.#text(page.label, `${id}.pages.${i}.label`, one, making) ?? "", children: this.#inside(page.children, one, depth, making, `${id}.pages.${i}.children`) }));
    }
    if (over || !("@checks" in raw)) {
      return [entry as unknown as Entry];
    }
    return this.#withChecks(entry, one, making);
  }

  /** What an agent calls it for who doesn't see it. */
  #called(entry: Record<string | symbol, unknown>, one: Shown, making: Making): void {
    const { "@accessibility": said } = one.said.raw;
    const label = isObject(said) ? this.#text(said.label, `${one.said.id}.@accessibility.label`, one, making) : undefined;
    if (label) {
      entry.called = label;
    }
  }
  /**
   * Says what the checks find: where the component takes `validate` by that, and else in words below it.
   */
  #withChecks(entry: Record<string | symbol, unknown>, one: Shown, making: Making): Entry[] {
    const found = this.#check(one, making.surface, making);
    if (entry.component === "text_field" || entry.component === "secret_field" || entry.component === "unseen_field") {
      const { value } = one.said.raw;
      const path = isBinding(value) ? this.#try(making, one.said.id, () => pathOf(wayTo(value["@path"], one.scope))) : undefined;
      const [made, shown] = [this.#looking, entry.value ?? ""];
      entry.validate = (text: string) => {
        const before = this.#looking;
        // What is there is asked each time that it is drawn, and was mostly found when it was made. Another text is one more thing that a person does
        this.#forDrawing = path === undefined || text === shown;
        this.#looking = this.#forDrawing ? made : looking(this.#limits);
        try {
          const { valid, message } = this.#check(one, making.surface, undefined, path === undefined ? undefined : { path, value: text });
          return { valid, ...(valid ? {} : { why: message }) };
        } finally {
          this.#looking = before;
          this.#forDrawing = false;
        }
      };
      return [entry as unknown as Entry];
    }
    return [entry as unknown as Entry, ...(found.valid ? [] : [{ [KEY]: `${one.key}/check`, component: "text", text: found.message, muted: true } as Entry])];
  }
  /** The first check that fails, or that all is well. */
  #check(one: Shown, surface: Surface, making?: Making, instead?: Context["instead"]): Verdict {
    const context: Context = { ...this.#context(surface, one, "all"), ...(instead ? { instead } : {}) };
    this.#touched = false;
    try {
      return this.#firstThatFails(one, context, making);
    } finally {
      if (this.#touched) {
        making?.unsaid.add(`${one.said.id}.@checks`);
      }
    }
  }
  #firstThatFails(one: Shown, context: Context, making?: Making): Verdict {
    for (const { condition, message } of (one.said.raw["@checks"] ?? []) as { condition: unknown; message?: string }[]) {
      try {
        const found = this.#find(condition, context);
        const valid = isYes(found);
        if (!valid) {
          const own = isObject(found) && typeof found.message === "string" ? found.message : undefined;
          return { valid, message: (isBinding(condition) ? (own ?? message) : (message ?? own)) || this.#own.check };
        }
      } catch (error) {
        const { id, values } = asWrong(error);
        const why = this.#words(id, values);
        if (making) {
          this.#tell(making, "EXPRESSION_ERROR", "bound", { name: `${one.said.id}.@checks`, why });
        }
        return { valid: false, message: message || why };
      }
    }
    return { valid: true };
  }

  #text(raw: unknown, name: string, one: Shown, making: Making): string | undefined {
    return this.#value(raw, { key: "", type: "string" }, name, "", one, making) as string | undefined;
  }
  /**
   * An option as the component takes it, or undefined where nobody said it. `name`: what the agent is told that it is. `plain`: it comes out of the data, where nothing is a
   * path or a call.
   */
  #value(raw: unknown, property: Property, name: string, option: string, one: Shown, making: Making, plain = false, sees: Sees = "nothing"): unknown {
    if (raw === undefined) {
      return undefined;
    }
    const { type, fields = [], values = [], holes } = property;
    const { surface } = making;
    if (!plain) {
      this.#touched = false;
    }
    const bound = plain || isBinding(raw) || isCall(raw);
    const bad = (id: keyof typeof tables.what, more?: Readonly<Record<string, string>>): undefined => {
      this.#tell(making, "EXPRESSION_ERROR", "bound_wrong", { name, what: what(id, more) });
      return undefined;
    };
    const found = plain ? (raw as Found) : this.#try(making, name, () => this.#find(raw, this.#context(surface, one, sees)));
    if (this.#touched) {
      making.unsaid.add(name);
    }
    if (type === "options") {
      const all = propertiesOf(property.of ?? "").filter((each) => each.option !== undefined);
      return isObject(raw) ? this.#nested(raw, all, name, option, property.of ?? "", one, making) : undefined;
    }
    if (type === "action") {
      return isObject(raw) && new CheckedAction(raw, surface.catalogId).fine ? this.#callback(one, surface, option, property, raw) : undefined;
    }
    if (found === undefined || found === null) {
      return undefined;
    }
    /** So many of them, and the agent hears that there were more. */
    const some = <T>(all: readonly T[]): readonly T[] => {
      if (all.length > this.#limits.items) {
        this.#tell(making, "LIMIT_EXCEEDED", "too_many_items", { n: String(this.#limits.items), name });
      }
      return all.slice(0, this.#limits.items);
    };
    const words = (value: Found): string => {
      const text = textOf(value);
      if (isLonger(text, this.#limits.text)) {
        this.#tell(making, "LIMIT_EXCEEDED", "too_long", { n: String(this.#limits.text), name });
        return `${[...text.slice(0, 2 * this.#limits.text)].slice(0, this.#limits.text).join("")}\u2026`;
      }
      return text;
    };
    switch (type) {
      case "string":
        return words(found);
      case "color":
        return isColor(textOf(found)) ? found : bad("color");
      case "picture": {
        const address = textOf(found);
        if (new RegExp(tables.pictures).test(address) || this.#options.allowsPicture?.(address)) {
          return address;
        }
        this.#tell(making, "NOT_ALLOWED", "picture", { name });
        return undefined;
      }
      case "number":
      case "whole": {
        if (found === "" && property.canBeNone) {
          return found; // None is the empty text, also of a number (293)
        }
        const number = numberOf(found);
        return Number.isFinite(number) ? (type === "whole" ? Math.floor(number + 0.5) : number) : bad("number");
      }
      case "bool":
        return isYes(found);
      case "strings":
        return Array.isArray(found) ? some(found as readonly Data[]).map(words) : bad("strings");
      case "numbers":
      case "wholes": {
        const all = Array.isArray(found) ? (found as readonly Data[]) : null;
        return all?.every((each) => typeof each === "number" || (each === null && holes)) ? all : bad("list");
      }
      case "rows":
        return Array.isArray(found) && found.every(Array.isArray) ? some(found as readonly Data[][]).map((row) => some(row).map(words)) : bad("list");
      case "records":
        return Array.isArray(found)
          ? some(found as readonly Data[]).flatMap((each, i) => {
              if (!isObject(each)) {
                this.#tell(making, "EXPRESSION_ERROR", "bound_wrong", { name: `${name}.${i}`, what: what("object") });
                return [];
              }
              const made = this.#record(each, fields, `${name}.${i}`, `${option}/${i}`, one, making, bound);
              return fields.every((field) => !field.required || (field.option ?? "") in made) ? [{ ...made, [AT]: i }] : [];
            })
          : bad("list");
      case "enum":
        return !bound || values.includes(found as string) ? found : bad("one_of", { all: values.join(", ") });
      case "enums":
        return !bound || (Array.isArray(found) && found.every((each) => values.includes(each as string))) ? found : bad("one_of", { all: values.join(", ") });
      case "icon":
        return isIcon(found) ? found : bad("icon");
      case "scale":
        return found === "even" || found === "log" || isPoints(found) ? found : bad("scale");
      default:
        return found; // A width and the id of another one: looked at when it came
    }
  }
  /** The options of a component that is a part of another one, such as the buttons of what is playing. What a person changes there is kept as well. */
  #nested(raw: Readonly<Record<string, unknown>>, all: readonly Property[], name: string, option: string, of: string, one: Shown, making: Making): Record<string, unknown> {
    const made = this.#record(raw, all, name, option, one, making, false);
    for (const [key, value] of making.surface.own.get(one.key) ?? []) {
      if (key.startsWith(`${option}/`)) {
        made[key.slice(option.length + 1)] = value;
      }
    }
    for (const write of writes(of)) {
      const property = all.find((each) => each.option === write.on);
      if (property && !(write.on in made) && optionsOf(write).some((each) => Object.hasOwn(raw, camel(each)))) {
        made[write.on] = this.#callback(one, making.surface, `${option}/${write.on}`, property);
      }
    }
    return made;
  }
  #record(raw: Readonly<Record<string, unknown>>, fields: readonly Property[], name: string, option: string, one: Shown, making: Making, plain: boolean): Record<string, unknown> {
    const made: Record<string, unknown> = {};
    for (const field of fields) {
      const given = Object.hasOwn(raw, field.key) ? raw[field.key] : undefined;
      const value = this.#value(given, field, `${name}.${field.key}`, `${option}/${field.option}`, one, making, plain);
      if (value !== undefined) {
        made[field.option ?? field.key] = value;
      } else if (field.nullable && given !== undefined) {
        made[field.option ?? field.key] = null;
      }
    }
    return made;
  }

  /** Those that name another component get what that one is called here. One that has to have it waits for it. */
  #pointed(entry: Entry, making: Making): Entry {
    const { component } = entry;
    const inside = (all: readonly Entry[]): Entry[] => all.map((one) => this.#pointed(one, making)).filter((one) => !("waits" in one));
    const made: Record<string | symbol, unknown> = { ...entry, ...(entry.children ? { children: inside(entry.children) } : {}), ...(entry.pages ? { pages: entry.pages.map((page) => ({ ...page, children: inside(page.children) })) } : {}) };
    for (const { option = "", type, required } of tables.components[component]?.properties ?? []) {
      if (type !== "component" || !(option in made)) {
        continue;
      }
      const ending = making.shown.get(entry[KEY])?.ending ?? "";
      const id = made[option] as string;
      const key = [ending ? `${id}/${ending}` : id, id].find((one) => making.shown.has(one) && !making.surface.closed.has(one));
      delete made[option];
      if (key) {
        made[option] = idOf(...(key.split("/") as [string, string?]));
        made[POINTS] = { ...(made[POINTS] as object | undefined), [option]: key };
      } else if (required) {
        made.waits = true;
      }
    }
    return made as unknown as Entry;
  }

  // --- What a person does ------------------------------------------------------------------------------------------------------

  /** Does something for a person, and nothing if what they had before them isn't there any more. One that they just closed may still tell what they closed it with. */
  #person(one: Shown, surface: Surface, doing: () => void): void {
    if (this.#surfaces.get(surface.id) !== surface || surface.shown.get(one.key)?.said !== one.said) {
      return;
    }
    this.#byPerson = true;
    this.#looking = looking(this.#limits);
    this.#touched = this.#hushed = false;
    doing();
    this.#make(surface);
    this.#settled();
  }
  #callback(one: Shown, surface: Surface, option: string, { args = [] }: Property, action?: unknown): Callback {
    const { arx } = one.said.known;
    return (...given) =>
      this.#person(one, surface, () => {
        const told = Object.fromEntries(args.map((name, i) => [name, given[i]]));
        const [part = "", inside] = option.split("/");
        const of = inside === undefined ? undefined : one.said.known.properties.find((each) => each.option === part)?.of;
        if (of) {
          const raw = one.said.raw[camel(part)] as Said["raw"];
          for (const { puts = {} } of writes(of).filter(({ on }) => on === inside)) {
            for (const [each, arg] of Object.entries(puts)) {
              this.#keep(one, surface, `${part}/${each}`, raw[camel(each)], told[arg]);
            }
          }
        }
        for (const write of writes(arx ?? "").filter(({ on }) => on === option)) {
          this.#write(one, surface, write, told);
        }
        if (arx && tables.closes[arx] === option) {
          surface.closed.add(one.key);
        }
        if (action !== undefined) {
          const { args: kept = [], while: only } = tables.keepsToItself[arx ?? ""] ?? {};
          const secret = !only || one.said.raw[camel(only)] === true;
          this.#act(one, surface, action, Object.fromEntries(Object.entries(told).filter(([name]) => !(secret && kept.includes(name))).map(([name, value]) => [camel(name), toAgent(value)])));
        }
      });
  }
  /** Keeps what a person changed: in the data where the agent bound it to that, and else here. */
  #keep(one: Shown, surface: Surface, option: string, raw: unknown, value: unknown): void {
    if (isBinding(raw)) {
      this.#put(surface, raw["@path"], toAgent(value) as Data, one.scope);
    } else {
      const own = surface.own.get(one.key) ?? new Map<string, unknown>();
      own.set(option, value ?? null);
      surface.own.set(one.key, own);
    }
  }
  #write(one: Shown, surface: Surface, write: Write, told: Readonly<Record<string, unknown>>): void {
    const { raw } = one.said;
    const { puts = {}, into, where = {}, adds, without, orders } = write;
    if (write.option_named_by) {
      const option = String(told[write.option_named_by]);
      this.#keep(one, surface, option, raw[camel(option)], told[write.value ?? ""]);
    } else if (write.in_or_out) {
      const { option, id, in: way } = write.in_or_out;
      const now = this.#now(one, surface, option) as string[];
      this.#keep(one, surface, option, raw[camel(option)], [...now.filter((each) => each !== told[id]), ...(told[way] ? [told[id]] : [])]);
    } else if (orders) {
      const now = this.#now(one, surface, orders.option) as Record<string, unknown>[];
      const ids = idsOf(now.length, (i) => now[i] ?? {});
      const bound = raw[camel(orders.option)];
      const all = isBinding(bound) ? (this.#listAt(bound["@path"], one, surface) ?? now) : now;
      this.#keep(one, surface, orders.option, bound, (told[orders.ids] as string[]).map((id) => ({ ...(all[isBinding(bound) ? placeOf(now, ids.indexOf(id)) : ids.indexOf(id)] as object), id })));
    } else if (into) {
      const now = this.#now(one, surface, into) as Record<string, unknown>[];
      const ids = where.id ? (into === "faders" ? namedAs(now, "fader") : idsOf(now.length, (i) => now[i] ?? {})) : []; // As the component calls them
      const at = now.findIndex((each, i) => Object.entries(where).every(([field, arg]) => (field === "id" ? ids[i] : (each[field] ?? (field === "step" ? 1 : ""))) === told[arg]));
      const changes = write.field_named_by ? { [String(told[write.field_named_by])]: told[write.value ?? ""] } : Object.fromEntries(Object.entries(puts).map(([field, arg]) => [field, told[arg]]));
      const bound = raw[camel(into)];
      const added = addedOf(now[at]);
      if (without && (!now.length || surface.own.get(one.key)?.has(into))) {
        // The component has some that nobody named. All of them are kept with the change, as with that one alone the others would be gone
        const all = (now.length ? now : without) as readonly Record<string, unknown>[];
        this.#keep(one, surface, into, bound, all.map((each) => (each.id === told[where.id ?? ""] ? { ...each, ...changes } : each)));
      } else if (added !== undefined) {
        this.#keep(one, surface, `${into}/+`, undefined, ((surface.own.get(one.key)?.get(`${into}/+`) ?? []) as object[]).map((each, i) => (i === added ? { ...each, ...changes } : each)));
      } else if (at >= 0) {
        for (const [field, value] of Object.entries(changes)) {
          if (isBinding(bound)) {
            this.#put(surface, `${bound["@path"]}/${placeOf(now, at)}/${camel(field)}`, value as Data, one.scope);
          } else {
            // By its place in what the agent said, as others before it may come or go
            this.#keep(one, surface, `${into}/${placeOf(now, at)}/${field}`, (bound as Said["raw"][] | undefined)?.[placeOf(now, at)]?.[camel(field)], value);
          }
        }
      } else if (adds) {
        const more = { ...Object.fromEntries(Object.entries(where).map(([field, arg]) => [field, told[arg]])), ...adds, ...changes };
        if (isBinding(bound)) {
          this.#put(surface, `${bound["@path"]}/${this.#listAt(bound["@path"], one, surface)?.length ?? 0}`, toAgent(more) as Data, one.scope);
        } else {
          this.#keep(one, surface, `${into}/+`, undefined, [...((surface.own.get(one.key)?.get(`${into}/+`) as unknown[] | undefined) ?? []), more]);
        }
      }
    } else {
      for (const [option, arg] of Object.entries(puts)) {
        this.#keep(one, surface, option, raw[camel(option)], told[arg]);
      }
    }
  }
  /** The list in the data there, if it is one. A place that nobody can write says so once something is to be put there, and a person who presses gets no exception. */
  #listAt(path: string, one: Shown, surface: Surface): readonly unknown[] | undefined {
    try {
      const all = this.#read(path, this.#context(surface, one, "all"));
      return Array.isArray(all) ? all : undefined;
    } catch {
      return undefined;
    }
  }
  /** What a list of a component is now, as it is shown. */
  #now(one: Shown, surface: Surface, option: string): unknown[] {
    const property = one.said.known.properties.find((each) => each.option === option);
    const own = surface.own.get(one.key);
    const making = newMaking(surface);
    const now = own?.has(option) ? own.get(option) : property && withOwn(this.#value(one.said.raw[property.key], property, "", option, one, making), option, own);
    return Array.isArray(now) ? now : [];
  }

  /** What the agent wants to happen then. `more`: what the component tells about it. */
  #act(one: Shown, surface: Surface, action: unknown, more: Readonly<Record<string, unknown>> = {}): void {
    const { said } = one;
    const context: Context = { ...this.#context(surface, one), byPerson: true };
    try {
      const { event, functionCall } = action as { event?: Readonly<Record<string, unknown>>; functionCall?: unknown };
      if (functionCall !== undefined) {
        this.#find(functionCall, context);
        return;
      }
      const written = this.#deep(event?.context ?? {}, { ...context, sees: "if_asked" }) as Readonly<Record<string, unknown>>;
      const words = event?.userMessage === undefined ? undefined : textOf(this.#find(event.userMessage, context));
      const sent = {
        name: event?.name,
        surfaceId: surface.id,
        sourceComponentId: said.id,
        ...(tables.catalogs[said.catalog] === surface.catalogId ? {} : { catalogId: tables.catalogs[said.catalog] }),
        timestamp: new Date((this.#options.now ?? Date.now)()).toISOString(),
        ...(words === undefined ? {} : { userMessage: words }),
        context: { ...more, ...written },
      };
      this.#out.push([{ version: "1.0", action: sent }, this.#along()]);
    } catch (error) {
      const { id, values } = asWrong(error);
      this.#error({ code: "EXECUTION_ERROR", surfaceId: surface.id, message: this.#words("bound", { name: said.id, why: this.#words(id, values) }) });
    }
  }
  #along(): Along {
    const all = [...this.#surfaces.values()].filter(({ sendsData }) => sendsData);
    return all.length ? { a2uiRendererDataModel: { version: "1.0", surfaces: Object.fromEntries(all.map((surface) => [surface.id, this.#read("/", this.#context(surface, ROOT))])) } } : {};
  }

  // --- A2UI's basic catalog ----------------------------------------------------------------------------------------------------

  /** What stands for a component of A2UI's basic catalog: catalogue/a2ui/basic.json, and README.md there, "The basic catalog". */
  #basic(one: Shown, depth: number, making: Making): Entry[] {
    const { surface } = making;
    const { raw, id, name } = one.said;
    const own = surface.own.get(one.key);
    const text = (key: string, from = raw) => this.#text(from[key], `${id}.${key}`, one, making);
    const value = (key: string, type: string) => (own?.has(key) ? own.get(key) : this.#value(raw[key], { key, type }, `${id}.${key}`, key, one, making));
    /** For a person who does something with it. */
    const then = (doing: (...given: unknown[]) => void): Callback => (...given) => this.#person(one, surface, () => doing(...given));
    const keep = (key: string): Callback => then((given) => this.#keep(one, surface, key, raw[key], given));
    const make = (component: string, options: Readonly<Record<string, unknown>>, part = ""): Entry => {
      const said = Object.entries({ component, ...(tables.components[component]?.hasId ? { id: idOf(id, one.ending) + (part && `-${part}`) } : {}), ...options }).filter(([, each]) => each !== undefined);
      return { [KEY]: part ? `${one.key}/${part}` : one.key, ...Object.fromEntries(said) } as unknown as Entry;
    };
    const child = (key: string, from = raw) => this.#build(from[key] as string, one, depth + 1, making);
    const inside = () => this.#inside(raw.children, one, depth, making, `${id}.children`);
    const labelled = (entry: Entry): Entry => {
      const said: Record<string | symbol, unknown> = { ...entry };
      this.#called(said, one, making);
      return said as unknown as Entry;
    };
    const checked = (...entries: Entry[]): Entry[] => {
      const found = this.#check(one, surface, making);
      return found.valid ? entries : [...entries, { [KEY]: `${one.key}/check`, component: "text", text: found.message, muted: true } as Entry];
    };
    switch (name) {
      case "Text": {
        const { words, title } = withoutMarks(text("text") ?? "");
        return [make("text", { text: words, ...(raw.variant === "caption" ? { muted: true } : title ? { title } : {}) })];
      }
      case "Icon": {
        const icon = this.#icon(raw.name, one, making);
        return !icon.words ? [] : [labelled(make("avatar", { name: icon.words, icon: icon.icon }))];
      }
      case "Image":
        return [labelled(make("avatar", { name: text("description") ?? "", picture: this.#value(raw.url, { key: "url", type: "picture" }, `${id}.url`, "url", one, making), ...(raw.variant === "icon" || raw.variant === "avatar" ? {} : { size: "large" }) }))];
      case "Video":
        return [make("text", { text: this.#own.no_video, muted: true })];
      case "AudioPlayer":
        return [...(text("description") ? [make("text", { text: text("description") }, "label")] : []), make("text", { text: this.#own.no_sound, muted: true })];
      case "Divider":
        return raw.axis === "vertical" ? [] : [make("divider", {})];
      case "Row":
        return [make("in_a_row", { children: inside() })];
      case "Column":
      case "List":
        return id === "root" && raw.direction !== "horizontal" ? [make("page", { children: inside() })] : [make(raw.direction === "horizontal" ? "in_a_row" : "in_a_column", { children: inside() })];
      case "Card":
        return [make("card", { children: child("child") })];
      case "Tabs": {
        const tabs = raw.tabs as Said["raw"][];
        const at = Math.min(Number(own?.get("chosen") ?? 0), tabs.length - 1);
        const choices = tabs.map((tab, i) => ({ label: this.#text(tab.title, `${id}.tabs.${i}.title`, one, making) ?? "" }));
        const [bar, content] = [make("tabs", { choices, chosen: at, on_change: keep("chosen") }, "tabs"), child("child", tabs[at])];
        return [make("in_a_column", { children: [bar, ...content] })];
      }
      case "Modal": {
        const open = own?.get("open") === true;
        const opens = then(() => this.#keep(one, surface, "open", undefined, true));
        const closes = then(() => this.#keep(one, surface, "open", undefined, false));
        const [first, ...others] = child("trigger");
        const trigger = first && this.#opener(first, opens, making, make);
        return [...(trigger ? [trigger, ...others] : []), ...(open ? [make("sheet", { children: child("content"), on_closed: closes }, "sheet")] : [])];
      }
      case "Button": {
        const [content] = child("child");
        const { words, icon } = wordsIn(content);
        const found = this.#check(one, surface, making);
        const press = then(() => this.#act(one, surface, raw.action));
        const more = { ...(found.valid ? {} : { disabled: true, why_disabled: found.message }), on_press: press };
        const variant = { primary: "solid", borderless: "ghost" }[raw.variant as string] ?? "soft";
        const alone = icon && content?.component === "avatar"; // That takes no tone: its variant says it
        return [labelled(alone ? make("icon_button", { icon, label: words, variant, ...more }) : make("button", { label: words, icon, variant, ...(variant === "solid" ? { primary: true } : { tone: "neutral" }), ...more }))];
      }
      case "TextField": {
        const secret = raw.variant === "obscured";
        const { value: said } = raw;
        const path = isBinding(said) ? this.#try(making, `${id}.value`, () => pathOf(wayTo(said["@path"], one.scope))) : undefined;
        if (secret && path !== undefined && !surface.secrets.has(path)) {
          making.secrets.add(path);
          return []; // As above
        }
        const now = own?.has("value") ? own.get("value") : this.#value(said, { key: "value", type: "string" }, `${id}.value`, "value", one, making, false, secret ? "all" : "nothing");
        const entry = labelled(make(secret ? "secret_field" : "text_field", { label: text("label"), value: now ?? "", placeholder: text("placeholder"), ...(raw.variant === "number" ? { kind: "number" } : {}), on_change: keep("value") }));
        return raw["@checks"] ? this.#withChecks({ ...entry }, one, making) : [entry];
      }
      case "CheckBox":
        return checked(labelled(make("checkbox", { label: text("label"), on: value("value", "bool") ?? false, on_change: keep("value") })));
      case "ChoicePicker":
        return checked(...this.#picker(one, making, make, (value("value", "strings") ?? []) as string[], text("label"), keep("value")).map((entry, i) => (i === 0 && entry.component !== "text" ? labelled(entry) : entry)));
      case "Slider": {
        const { min = 0, max, steps } = raw as { min?: number; max: number; steps?: number };
        return checked(labelled(make("slider", { label: text("label"), min, max, step: steps ? (max - min) / steps : 1, value: value("value", "number") ?? null, on_change: keep("value") })));
      }
      case "DateTimeInput":
        return checked(...this.#moment(one, make, (value("value", "string") ?? "") as string, [text("label"), text("min") ?? "", text("max") ?? ""], keep("value")).map((entry, i) => (i === 0 ? labelled(entry) : entry)));
      default:
        return [];
    }
  }
  /** What opens a modal: a button does it besides what it does, and in place of anything else there is a button with its words. */
  #opener(first: Entry, opens: Callback, making: Making, make: (component: string, options: Readonly<Record<string, unknown>>, part?: string) => Entry): Entry {
    const pressed = first.on_press as Callback | undefined;
    if (first.component !== "button" && first.component !== "icon_button") {
      const { words, icon } = wordsIn(first);
      return make("button", { label: words, icon, variant: "soft", tone: "neutral", on_press: opens }, "open");
    }
    const { surface } = making;
    return {
      ...first,
      on_press: () => {
        pressed?.();
        // Its event may have changed everything
        if (this.#surfaces.get(surface.id) === surface) {
          opens();
        }
      },
    };
  }
  #icon(raw: unknown, one: Shown, making: Making): { icon?: string; words: string } {
    const drawn = isObject(raw) && "svgPath" in raw;
    const name = drawn ? "" : textOf(this.#try(making, `${one.said.id}.name`, () => this.#find(raw, this.#context(making.surface, one))));
    const words = name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
    return { icon: Object.hasOwn(tables.icons, name) ? tables.icons[name] : undefined, words: words && `${words[0]?.toUpperCase()}${words.slice(1)}` };
  }
  #picker(one: Shown, making: Making, make: (component: string, options: Readonly<Record<string, unknown>>, part?: string) => Entry, chosen: readonly string[], label: string | undefined, keep: Callback): Entry[] {
    const { raw, id } = one.said;
    const all = (raw.options as Said["raw"][]).map((option, i) => ({ id: option.value as string, label: this.#text(option.label, `${id}.options.${i}.label`, one, making) ?? "" }));
    const after = (value: string, on: unknown) => all.map((each) => each.id).filter((each) => (each === value ? on === true : chosen.includes(each)));
    if (raw.variant === "multipleSelection") {
      const chips = raw.displayStyle === "chips";
      const each = all.map((option, i) => make(chips ? "chip" : "checkbox", { label: option.label, on: chosen.includes(option.id), on_change: (on: unknown) => keep(after(option.id, on)) }, String(i + 1)));
      return [...(label ? [make("text", { text: label, muted: true }, "label")] : []), ...(chips ? [make("in_a_row", { children: each }, "row")] : each)];
    }
    const kind = raw.filterable === true ? "combo_box" : raw.displayStyle === "chips" || (all.length <= 3 && all.every((option) => lettersIn(option.label) <= 12)) ? "segmented" : all.length <= 6 ? "radio" : "select";
    const at = all.findIndex((option) => chosen.includes(option.id));
    return [make(kind, { label, choices: all, chosen: at, on_change: (index: unknown) => keep([all[index as number]?.id].filter((each) => each !== undefined)) })];
  }
  #moment({ said: { raw } }: Shown, make: (component: string, options: Readonly<Record<string, unknown>>, part?: string) => Entry, value: string, [label, min, max]: [string | undefined, string, string], keep: Callback): Entry[] {
    const time = raw.enableTime === true;
    const date = raw.enableDate === true || !time;
    const read = (text: string) => /^(\d{4}-\d{2}-\d{2})?(?:[T ]?(\d{2}):(\d{2})(.*))?$/.exec(text) ?? [];
    const [, day = "", hour = "", minute = "", after = ""] = read(value);
    if (time && !date) {
      // One value by itself, so there may be none, as with a day (318). Its seconds are a part of it if it has some, and never go without a word (270)
      const timeOf = (text: string) => {
        const [, , hours, minutes, rest = ""] = read(text);
        const [seconds = ""] = /^:\d{2}/.exec(rest) ?? [];
        return hours ? [`${hours}:${minutes}${seconds}`, rest.slice(seconds.length)] : ["", ""];
      };
      const [[now, zone], [first], [last]] = [timeOf(value), timeOf(min), timeOf(max)];
      const ends = first && last && first > last ? {} : { first: first || undefined, last: last || undefined }; // A night is no time of one day, and nothing would do between these (296)
      return [make("time_field", { label, value: now, ...ends, allow_empty: true, on_change: (text: unknown) => keep(text ? `${text}${zone}` : "") })];
    }
    const dayOf = (text: string) => /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0];
    const put = (newDay: string, newTime: string) => keep(!time ? newDay : newDay ? `${newDay}T${newTime || "00:00"}${after}` : "");
    const two = (n: unknown) => String(n).padStart(2, "0");
    return [
      make("date_field", { label, value: day, first: dayOf(min), last: dayOf(max), allow_empty: true, on_change: (text: unknown) => put(text as string, hour && `${hour}:${minute}`) }, time ? "date" : ""),
      ...(time ? [make("time_picker", { label, hour: Number(hour), minute: Number(minute), step: 1, on_change: (h: unknown, m: unknown) => put(day, `${two(h)}:${two(m)}`) }, "time")] : []),
    ];
  }
}

/** An action that comes out of the data was never looked at. */
class CheckedAction {
  readonly fine: boolean;
  constructor(raw: Readonly<Record<string, unknown>>, catalog: string | undefined) {
    const checker = new Checker(catalog);
    checker.value(raw, { key: "", type: "action" }, "");
    this.fine = checker.problems.length === 0;
  }
}

const asWrong = (error: unknown): Wrong => {
  if (error instanceof Wrong) {
    return error;
  }
  throw error;
};
const idOf = (id: string, ending = ""): string => (ending ? `${id}-${ending}` : id);
/** What the things of a list are known by: their own `id`, if all have one and no two the same. */
function ownIds(all: readonly Data[]): string[] | null {
  const ids = all.map((one) => (isObject(one) && (typeof one.id === "string" || typeof one.id === "number") ? String(one.id) : ""));
  return ids.every((id) => /^[A-Za-z0-9_-]{1,48}$/.test(id)) && new Set(ids).size === ids.length ? ids : null;
}
/** A list with what a person changed in it. */
function withOwn(value: unknown, option: string, own: ReadonlyMap<string, unknown> | undefined): unknown {
  if (!own) {
    return value;
  }
  const more = own.get(`${option}/+`) as Record<string, unknown>[] | undefined;
  const said = ((value ?? []) as Record<string, unknown>[]).map((one) => ({ ...one }));
  const all: Record<string, unknown>[] = [...said, ...(more ?? []).map((one, i) => ({ ...one, [ADDED]: i }))];
  const places = new Map(said.map((one, i) => [placeOf(said, i), one]));
  let changed = more !== undefined;
  for (const [key, each] of own) {
    const [name, at, field] = key.split("/");
    const one = name === option && at !== "+" && field ? places.get(Number(at)) : undefined;
    if (one && field) {
      one[field] = each;
      changed = true;
    }
  }
  return changed ? all : value;
}
/** Several below each other that are the only things on a page need no column of their own. */
const inColumn = (all: readonly Entry[]): readonly Entry[] => (all.length === 1 && all[0]?.component === "in_a_column" ? (all[0].children ?? []) : all);

/** The words in something, for a button that has only words, and its icon. */
function wordsIn(entry: Entry | undefined): { words: string; icon?: string } {
  const [words, icons, names]: [string[], string[], string[]] = [[], [], []];
  const look = (one: Entry) => {
    const said = one.component === "avatar" ? one.name : (one.text ?? one.label);
    if (typeof said === "string" && said) {
      (one.component === "avatar" ? names : words).push(said);
    }
    if (typeof one.icon === "string") {
      icons.push(one.icon);
    }
    one.children?.forEach(look);
  };
  if (entry) {
    look(entry);
  }
  const [icon] = icons;
  return { words: words.join(" ") || names.join(" "), ...(icon ? { icon } : {}) };
}

/** A text without the marks of Markdown, as the kit has one look for a text. `title`: all of it was a heading. */
export function withoutMarks(text: string): { words: string; title: boolean } {
  const lines = text.split("\n");
  const title = lines.length === 1 && /^#{1,6} /.test(text);
  return { words: lines.map((line) => plainOf(line.replace(/^#{1,6} +/, "").replace(/^( {0,9})[-*+] +/, "$1\u2022 "))).join("\n"), title };
}
const isInWord = (letter: string | undefined) => letter !== undefined && /[\p{L}\p{N}]/u.test(letter);
/** A line without marks in it. From left to right, and each mark ends at the next one like it or is no mark, so it takes no longer for a text that means to make it long. */
function plainOf(line: string, depth = 0): string {
  let made = "";
  const none = new Set<string>(); // Marks that don't come again
  for (let at = 0; at < line.length; ) {
    const link = /^!?\[/.exec(line.slice(at, at + 2))?.[0];
    if (link && !none.has("](")) {
      const [middle, next] = [line.indexOf("](", at), line.indexOf("]", at)];
      const end = middle < 0 ? -1 : line.indexOf(")", middle);
      if (end < 0) {
        none.add("](");
      } else if (middle === next) {
        made += line.slice(at + link.length, middle);
        at = end + 1;
        continue;
      }
    }
    const mark = ["**", "__", "*", "_", "`"].find((one) => line.startsWith(one, at));
    if (mark && !none.has(mark)) {
      const from = at + mark.length;
      const end = line.indexOf(mark, from);
      const under = mark[0] === "_";
      if (end < 0) {
        none.add(mark);
      } else if (end > from && line[from] !== " " && line[end - 1] !== " " && !(under && (isInWord(line[at - 1]) || isInWord(line[end + mark.length])))) {
        const inside = line.slice(from, end);
        made += mark === "`" || depth > 3 ? inside : plainOf(inside, depth + 1);
        at = end + mark.length;
        continue;
      }
    }
    const step = mark?.length ?? 1;
    made += line.slice(at, at + step);
    at += step;
  }
  return made;
}
