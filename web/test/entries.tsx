// Puts what the catalogue's cases and pages describe on a stage, and does what they say.
import { act } from "@testing-library/react";
import { expect } from "vitest";
import { createElement, type FunctionComponent, type ReactNode, type RefObject } from "react";
import { camel, catalogue, type Component, type Entry, type Field, pascal, prop } from "../scripts/generate.ts";
import { Control } from "../src/core/control.ts";
import { idsOf } from "../src/core/semantics.ts";
import * as begins from "../src/generated/begins.ts";
import * as arx from "../src/index.ts";
import { show, type Shown } from "./help.tsx";
import { sayByRef } from "./say.ts";

export const starts: Readonly<Record<string, Readonly<Record<string, string>>>> = begins;

type Values = Record<string, unknown>;
export type { Entry };
export interface Told {
  id: string;
  call: string;
  with: unknown[];
}
export interface Operate extends Values {
  id: string;
  op: string;
  key?: string;
}

const exported = arx as unknown as Record<string, FunctionComponent<Values>>;
export function componentOf(name: string): FunctionComponent<Values> & { defaults: Values } {
  const found = exported[pascal(name)];
  if (!found) {
    throw new Error(`${pascal(name)} isn't exported`);
  }
  return found as FunctionComponent<Values> & { defaults: Values };
}
export const about = (name: string): Component => {
  const found = catalogue.components.find((one) => one.name === name);
  if (!found) {
    throw new Error(`The catalogue has no ${name}`);
  }
  return found;
};

/** What a callback tells about an option that a person changes, by its number. */
const toldAt: Record<string, Record<string, number>> = {
  range_slider: { low: 0, high: 1 },
  time_picker: { hour: 0, minute: 1 },
  color_picker: { hue: 1, saturation: 2, light: 3, alpha: 4 },
  stepper: { value: 0, unit: 1 },
  pad: { x: 0, y: 1 },
};
const tells: Record<string, string> = { transport: "on_play", now_playing: "on_seek", altimeter: "on_reference" };
/** Those whose callback tells what was done, and not what the option is now. */
const others: Record<string, Record<string, { call: string; now: (before: unknown, given: unknown[]) => unknown }>> = {
  tree: { open: { call: "on_open", now: (before, [id, open]) => (open ? [...(before as string[]), id] : (before as string[]).filter((one) => one !== id)) } },
  reorder_list: {
    items: {
      call: "on_change",
      now: (before, [order]) => {
        const items = before as { id?: string; label?: string }[];
        const ids = idsOf(items.length, (i) => items[i] ?? {});
        return (order as string[]).map((id) => ({ ...items[ids.indexOf(id)], id }));
      },
    },
  },
};

/** Which callback tells of an option, and where in what it tells, where a component has several. */
const calls: Record<string, Record<string, { call: string; at: number }>> = {
  piano_roll: {
    selected: { call: "on_select", at: 0 },
    zoom: { call: "on_view", at: 0 },
    view: { call: "on_view", at: 1 },
    zoom_notes: { call: "on_view", at: 2 },
    view_notes: { call: "on_view", at: 3 },
  },
  card_hand: { picked: { call: "on_pick", at: 0 } },
};

/** Those that keep what a person changes, as their callbacks tell which part it was: an app without a place for each leaves it to them. */
const keepers = new Set(["cell", "cell_grid", "envelope", "waveform", "step_sequencer", "scale_chooser", "mixer_strip", "keys", "transport", "mpe_keys", "xy_field", "xyz_surface"]);

/** One of the app's components: what it was given, and what became of it. */
interface Mine {
  key: string;
  entry: Entry;
  model: { current: Control | null };
  children: Mine[];
  pages: { label: string; children: Mine[] }[];
  /** Options that the app says in the next drawing only, as it leaves the rest to the component. */
  says?: readonly string[];
}

/** What an app does with the callbacks that its files only name, and where the components are that they mean. */
interface Hands {
  tell: (id: () => string, call: string) => (...given: unknown[]) => void;
  find: (id: string) => arx.Handle;
}
function valueOf(value: unknown, field: Field, id: () => string, app: Hands): unknown {
  if (value === "nan" || value === "infinity") {
    return number(value);
  }
  switch (field.type) {
    case "callback":
      return value === true ? app.tell(id, field.name) : value;
    case "component":
      return {
        get current() {
          return app.find(value as string);
        },
      } as unknown as RefObject<arx.Handle>;
    case "options":
      return propsOf(value as Values, about(field.of ?? "").options, () => id().replace(/-position$/, ""), app);
    default:
      return field.fields && Array.isArray(value) ? value.map((one: Values) => propsOf(one, field.fields ?? [], () => (one.id as string) || arx.makeId((one.label as string) ?? ""), app)) : value;
  }
}
/** The options of a file as the props of a component. */
export const propsOf = (values: Values, fields: readonly Field[], id: () => string, app: Hands): Values =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => {
      const field = fields.find((one) => one.name === name);
      return [prop(name), field ? valueOf(value, field, id, app) : value];
    }),
  );

const number = (value: unknown) => (value === "nan" ? Number.NaN : value === "infinity" ? Number.POSITIVE_INFINITY : value);

/** An app that draws what its state says, and takes what a person changes into it. */
export class App {
  readonly shown: Shown;
  told: Told[] = [];
  /** What the app does as soon as it is called, inside of the first callback. */
  meanwhile: (() => void) | null = null;
  #calling = false;
  #page: Mine[] = [];
  #over: Mine[] = [];
  #keys = 0;
  readonly #props: arx.StageProps;
  /** The components keep what a person changes, and the app doesn't say it again. */
  readonly #ownValues: boolean;

  constructor(options: readonly Entry[], props: arx.StageProps = {}, ownValues = false) {
    this.#props = props;
    this.#ownValues = ownValues;
    this.shown = show(null, props);
    this.open(options);
  }

  #mine(entry: Entry): Mine {
    const { children = [], pages = [], ...own } = entry;
    return {
      key: String(++this.#keys),
      entry: { ...own } as Entry,
      model: { current: null },
      children: children.map((one) => this.#mine(one)),
      pages: pages.map((page) => ({ label: page.label, children: (page.children ?? []).map((one) => this.#mine(one)) })),
    };
  }
  #all(of: readonly Mine[] = [...this.#page, ...this.#over]): Mine[] {
    return of.flatMap((one) => [one, ...this.#all(one.children), ...one.pages.flatMap((page) => this.#all(page.children))]);
  }
  find(id: string): Control {
    const found = this.#all().find((one) => one.model.current?.id() === id)?.model.current;
    if (!found) {
      throw new Error(`No component ${id}: ${this.#all().map((one) => one.model.current?.id())}`);
    }
    return found;
  }

  /** The ids of what is in the first page, in order. */
  inside(): string[] {
    return (this.#page[0]?.children ?? []).map((one) => one.model.current?.id() ?? "");
  }

  #tell(id: () => string, call: string): (...given: unknown[]) => void {
    return (...given) => {
      // Last comes who did it, which the catalogue doesn't have. What takes nothing is called with nothing
      const by = given.at(-1);
      if (given.length) {
        expect(["hand", "program"], `${call} says who did it`).toContain(by);
      }
      this.told.push({ id: id(), call, with: given.slice(0, -1) });
      const { meanwhile } = this;
      this.meanwhile = null;
      this.#calling = true;
      try {
        meanwhile?.();
      } finally {
        this.#calling = false;
      }
    };
  }
  #values(values: Values, fields: readonly Field[], id: () => string): Values {
    return propsOf(values, fields, id, { tell: (from, call) => this.#tell(from, call), find: (one) => this.find(one) });
  }
  #draw(mine: Mine): ReactNode {
    const { component, ...own } = mine.entry;
    const one = about(component);
    const id = () => mine.model.current?.id() ?? "";
    const props = this.#values(own, one.options, id);
    for (const [name, start] of Object.entries(starts[component] ?? {})) {
      const other = others[component]?.[name];
      const option = Object.keys(own).find((key) => camel(key) === name) ?? name;
      const calledBy = calls[component]?.[option];
      const on = other?.call ?? calledBy?.call ?? tells[component] ?? "on_change";
      const callback = props[camel(on)] as ((...given: unknown[]) => void) | undefined;
      if (!(name in props)) {
        continue;
      }
      if (!callback || this.#ownValues || (keepers.has(component) && name !== "playing")) {
        if (!mine.says?.some((one) => camel(one) === name)) {
          props[start] = props[name]; // Nobody tells this app, so it leaves it to the component
          delete props[name];
        }
        continue;
      }
      props[camel(on)] = (...given: unknown[]) => {
        callback(...given);
        mine.entry[option] = other ? other.now(mine.entry[option], given) : given[calledBy?.at ?? toldAt[component]?.[option] ?? 0];
        this.#again();
      };
    }
    const inside = mine.pages.length
      ? mine.pages.map((page, i) => createElement(arx.CarouselPage, { key: i, label: page.label }, ...page.children.map((child) => this.#draw(child))))
      : mine.children.map((child) => this.#draw(child));
    const ref = (model: Control | null) => {
      mine.model.current = model ?? mine.model.current;
    };
    return createElement(componentOf(component), { ...props, key: mine.key, ref }, ...inside);
  }
  #again(): void {
    this.shown.again(<>{[...this.#page, ...this.#over].map((one) => this.#draw(one))}</>, this.#props);
  }

  open(entries: readonly Entry[]): void {
    for (const entry of entries) {
      // One after the other, as what is over something comes later than that
      (about(entry.component).over ? this.#over : this.#page).push(this.#mine(entry));
      this.#again();
    }
  }
  page(entries: readonly Entry[]): void {
    this.#page = [];
    this.#over = [];
    act(() => this.shown.stage.newPage());
    this.open(entries);
  }
  #at(id: string): Mine {
    const found = this.#all().find((one) => one.model.current?.id() === id);
    if (!found) {
      throw new Error(`No component ${id}`);
    }
    return found;
  }
  /** `also`: other options that the app says in the same go. */
  set(id: string, option: string, to: unknown, also: Values = {}): void {
    const mine = this.#at(id);
    Object.assign(mine.entry, { [option]: to }, also);
    if (this.#ownValues && this.#calling && camel(option) in (starts[mine.entry.component] ?? {})) {
      sayByRef(mine.entry.component, mine.model.current as Control, this.#values(mine.entry, about(mine.entry.component).options, () => id)); // In the middle of a callback, as an app does that leaves the value to the component
      return;
    }
    mine.says = [option, ...Object.keys(also)];
    this.#again();
    mine.says = undefined;
    this.#again();
  }
  /** What the app gives the first of these now, with all that a person changed in it. */
  given(component: string): Entry {
    return { ...(this.#all().find(({ entry }) => entry.component === component)?.entry as Entry) };
  }
  /** Gives it these options and no others. What a person changes too it says each time, also where it would leave that to the component. */
  give(options: Entry): void {
    const mine = this.#all().find(({ entry }) => entry.component === options.component);
    if (mine) {
      mine.entry = { ...options };
      mine.says = Object.keys(options);
      this.#again();
    }
  }
  /** What components say in words to who doesn't see them, by their ids. */
  reads(): Record<string, string> {
    const all = this.#all().flatMap((one) => {
      const model = one.model.current as (Control & { reads?: () => string }) | null;
      return model?.reads ? [[model.id(), model.reads()] as const] : [];
    });
    return Object.fromEntries(all.filter(([, words]) => words));
  }
  /** What a person just did there and came to nothing, by the ids of the components. */
  refused(): Record<string, string> {
    const focused = this.shown.stage.focused();
    const all = [...this.#all().map((one) => one.model.current), focused].flatMap((one) => {
      const why = (one as (Control & { refused?: () => arx.Reason | null }) | null)?.refused?.();
      return one && why ? [[one.id(), why.id] as const] : [];
    });
    return Object.fromEntries(all);
  }
  add(to: string, entries: readonly Entry[]): void {
    this.#at(to).children.push(...entries.map((one) => this.#mine(one)));
    this.#again();
  }
  remove(id: string): void {
    const without = (of: Mine[]): Mine[] => of.filter((one) => one.model.current?.id() !== id).map((one) => ({ ...one, children: without(one.children) }));
    this.#page = without(this.#page);
    this.#over = without(this.#over);
    this.#again();
  }
  operate(given: Operate, key?: string): string {
    const { id, op, key: _, ...rest } = given;
    const operation = { op, ...Object.fromEntries(Object.entries(rest).map(([name, value]) => [name, number(value)])) } as arx.Operation;
    return nameOf(this.shown.operate(id, operation, key));
  }
  /** The same, with where it led on a range. */
  answer(given: Operate, key?: string): { gives: string; led_to?: Values } {
    const { id, op, key: _, ...rest } = given;
    const operation = { op, ...Object.fromEntries(Object.entries(rest).map(([name, value]) => [name, number(value)])) } as arx.Operation;
    let answer: arx.Answer = { result: "unknown" };
    act(() => {
      answer = this.shown.stage.answer(id, operation, key);
    });
    const { result, ...led } = answer;
    return { gives: nameOf(result), ...(Object.keys(led).length ? { led_to: led } : {}) };
  }
  /** The parts that somebody else marked, by the ids of their components. */
  marks(): Record<string, { part: string; held: boolean }> {
    return Object.fromEntries(
      this.#all().flatMap(({ model }) => {
        const marked = model.current?.marksPart();
        return marked && model.current ? [[model.current.id(), { ...marked }]] : [];
      }),
    );
  }
  /** How far the knobs of endless dials were turned, by their ids. */
  knobs(): Record<string, number> {
    return Object.fromEntries(this.#all().flatMap(({ entry, model }) => (entry.component === "dial" && entry.endless ? [[model.current?.id() ?? "", (model.current as unknown as arx.DialHandle).place()]] : [])));
  }
  /** The one that came last. */
  last(): Control {
    const one = [...this.#page, ...this.#over].at(-1)?.model.current;
    if (!one) {
      throw new Error("Nothing is there");
    }
    return one;
  }
}

/** What the dial is on, and the number of the place. */
export const placeOf = (stage: arx.StageCore) => {
  const focused = stage.focused();
  return focused ? `${focused.id()}/${stage.focusedStop() + 1}` : null;
};
/** All that turning goes to. What is held at first lets go before. */
export function walk({ shown }: App): string[] {
  const { stage } = shown;
  act(() => stage.letGo());
  const until = (by: 1 | -1): string[] => {
    const seen: string[] = [];
    for (;;) {
      shown.turn(by);
      const now = placeOf(stage);
      if (!now || seen.at(-1) === now) {
        return seen;
      }
      seen.push(now);
      if (stage.held()) {
        return seen; // It is all there is
      }
    }
  };
  until(-1);
  const first = placeOf(stage);
  return stage.held() ? [first ?? ""] : [...(first ? [first] : []), ...until(1).filter((one) => one !== first)];
}

/** What the registry knows and documents have no place for. */
export function moreOf(one: arx.Affordance): Values {
  return {
    ...(one.why ? { why: one.why } : {}),
    ...(one.required ? { required: true } : {}),
    ...(one.changed ? { changed: true } : {}),
    ...(one.whyNot ? { why_not: one.whyNot.id } : {}),
    ...(one.now ? { now: one.now } : {}),
    ...(one.kind === "action" && one.confirm ? { confirm: one.confirm } : {}),
    ...(one.kind === "action" && one.readFirst ? { read_first: one.readFirst } : {}),
    ...(one.learning ? { learning: true } : {}),
    ...(one.assigned ? { assigned: one.assigned } : {}),
    ...((one.kind === "toggle" || one.kind === "action") && one.held ? { held: true } : {}),
    ...(one.kind === "range" && one.control !== undefined ? { control: one.control } : {}),
  };
}
/** Without `required`, which these cases leave out. */
function reasonsOf(one: arx.Affordance): Values {
  const { required: _, ...more } = moreOf(one);
  return more;
}
/** `chosen`: the lists of which the case says what is chosen. It is only there in those that are about that. */
export const offersOf = (stage: arx.StageCore, chosen: ReadonlySet<unknown>) =>
  stage.registry.list().map((one) => ({
    id: one.id,
    kind: one.kind,
    label: one.label,
    ...(one.enabled ? {} : { enabled: false }),
    ...reasonsOf(one),
    ...((one.kind === "toggle" || one.kind === "range") && one.passing ? { passing: true } : {}),
    ...(one.kind === "toggle" ? { on: one.on, ...(one.default === undefined ? {} : { default: one.default }) } : {}),
    ...(one.kind === "range" ? { value: one.value, min: one.min, max: one.max, ...(one.steps === undefined ? {} : { steps: one.steps, at: one.at }), ...(one.says === undefined ? {} : { says: one.says }), ...(one.default === undefined ? {} : { default: one.default }), ...(one.mustReach ? { takes_hold: "pickup" } : {}) } : {}),
    ...(one.kind === "reading" ? { value: one.value, ...(one.unit ? { unit: one.unit } : {}) } : {}),
    ...(one.kind === "choice" ? { ...(one.selected === null ? {} : { selected: one.selected }), ...(one.default === undefined ? {} : { default: one.default }) } : {}),
    ...(one.kind === "list" && chosen.has(one.id) && one.items.some((item) => item.chosen) ? { chosen: one.items.filter((item) => item.chosen).map((item) => item.id) } : {}),
    ...(one.kind === "list" || one.kind === "choice" ? { items: one.items.map((item) => item.id), focused: one.focused < 0 ? null : one.focused } : {}),
  }));
/** The context whose affordances are offered. */
export const topOf = (stage: arx.StageCore) => stage.registry.document().contexts.filter((one) => !one.owner).at(-1);
/** And what only a page's file says: what belongs together, how the way of a range is, and whether it springs back. */
export const wayOf = (one: arx.Affordance): Values => ({
  ...(one.together ? { together: one.together } : {}),
  ...(one.kind === "range" && one.scale ? { scale: one.scale } : {}),
  ...(one.kind === "range" && one.sprung ? { sprung: true } : {}),
});

/**
 * What is there, with the numbers of the catalogue where they are the same: those that aren't whole may be a thousandth beside it, or 0.001 if that is more.
 * README.md there, "What a platform's test does with it".
 */
export function near(is: unknown, wanted: unknown): unknown {
  if (typeof is === "number" && typeof wanted === "number") {
    return !Number.isInteger(wanted) && Math.abs(is - wanted) <= Math.max(0.001, Math.abs(wanted) / 1000) ? wanted : is;
  }
  if (Array.isArray(is) && Array.isArray(wanted)) {
    return is.map((one, i) => near(one, wanted[i]));
  }
  if (typeof is === "object" && is && typeof wanted === "object" && wanted) {
    return Object.fromEntries(Object.entries(is).map(([key, one]) => [key, near(one, (wanted as Values)[key])]));
  }
  return is;
}
/** As the catalogue writes the document: what something is a part of is beside it there, in `more`. */
export function asWritten(document: arx.AffordanceDocument, list: readonly arx.Affordance[]): unknown {
  const affordances = document.affordances.map(({ together, ...one }, i) => {
    expect(together).toBe(list[i]?.together);
    expect("group" in one).toBe(document.groups?.some(({ id }) => id === one.group) ?? false);
    return one;
  });
  return { ...document, affordances };
}
export const expectNear = (is: unknown, wanted: unknown, said = "") => expect(near(is, wanted), said).toEqual(wanted);

/** As the catalogue calls it. */
export const nameOf = (result: arx.Result): string => arx.errorKey(result)?.replace(/^op\./, "") ?? "done";

/** Everything that makes a component usable, by the types of its options. */
export function filled(one: Component): Record<string, unknown> {
  const props: Record<string, unknown> = {};
  for (const option of one.options) {
    const key = camel(option.name);
    if (option.type === "callback" && !option.returns) {
      props[key] = () => {};
    } else if (key === "label" || key === "title" || key === "text") {
      props[key] = "Some";
    } else if (option.required && option.type === "int") {
      props[key] = 3;
    } else if (option.required && option.type === "icon") {
      props[key] = "star";
    } else if (option.required && option.type === "enum") {
      props[key] = option.values?.[0];
    }
  }
  const more: Record<string, Record<string, unknown>> = {
    segmented: { choices: [{ label: "A" }, { label: "B" }] },
    radio: { choices: [{ label: "A" }, { label: "B" }] },
    tabs: { choices: [{ label: "A" }, { label: "B" }] },
    select: { choices: [{ label: "A" }, { label: "B" }] },
    breadcrumb: { path: [{ label: "A" }, { label: "B" }] },
    menu: { items: [{ label: "A" }] },
    radial: { items: [{ label: "A" }, { label: "B" }] },
    wheel: { items: ["A", "B"] },
    list: { count: 2, item: () => ({ label: "A" }) },
    row: { trailing: "switch" },
    alert: { canClose: true },
    timeline: { moments: [{ title: "A" }] },
    steps: { steps: ["A", "B"] },
    toast: { action: "Undo" },
    chooser: { list: { count: 2, item: () => ({ label: "A" }) } },
    dialog: { buttons: [{ label: "A" }, { label: "B" }] },
    now_playing: { seconds: 60, transport: { onPrevious: () => {}, onNext: () => {} } },
    swatches: { colors: [{ color: "#ff6f73" }, { color: "#ffc93c" }] },
    keyboard: { layout: "text" },
    line_chart: { points: [{ value: 1 }, { value: 2 }] },
    bar_chart: { points: [{ value: 1 }, { value: 2 }] },
    code_block: { rows: 2 },
    empty: { action: "Add" },
    tree: { nodes: [{ label: "A" }, { label: "B", parent: "a" }] },
    transfer_list: { items: [{ label: "A" }, { label: "B" }] },
    tag_field: { defaultTags: ["A"] },
    combo_box: { choices: [{ label: "A" }, { label: "B" }] },
    stepper: { units: [{ label: "A" }, { label: "B", factor: 2 }] },
    countdown: { clock: null },
    pager: { count: 3 },
    bottom_bar: { choices: [{ label: "A" }, { label: "B" }] },
    drawer: { choices: [{ label: "A" }, { label: "B" }] },
    reorder_list: { items: [{ label: "A" }, { label: "B" }] },
    stopwatch: { clock: null },
    piano_roll: { tools: true, velocities: true },
    xy_field: { defaultTargets: [{ label: "A", value: 20 }, { label: "B", marks: [{ value: 50 }] }, { label: "C", min: -50, max: 50 }] },
    card_hand: { cards: [{ card: "QH" }, { card: "9S", faceUp: false }, { card: "2C" }], picks: true },
    card_pile: { count: 7, top: "AS" },
    playing_card: { card: "KD" },
    note_lanes: { notes: [{ note: 60, at: 0 }, { note: 61, at: 1, hand: "left" }] },
    xyz_surface: { modes: ["pads", "faders", "drums", "free"] },
  };
  return { ...props, ...more[one.name] };
}
