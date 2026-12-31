// One component on a stage, and an app that answers what it is told: for the program that says no
import { act, fireEvent } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { idsOf } from "../src/core/semantics.ts";
import { catalogue, camel } from "../scripts/generate.ts";
import * as tables from "../src/generated/a2ui.ts";
import * as arx from "../src/index.ts";
import { about, componentOf, type Entry, propsOf, starts } from "./entries.tsx";
import { show, type Shown } from "./help.tsx";
import { sayByRef } from "./say.ts";

export type Values = Record<string, unknown>;

/** The options that a callback changes, by the table that a renderer of A2UI goes by. */
export function changedBy(component: string): string[] {
  const all = (tables.writes[component] ?? []).flatMap((one) => [
    ...(one.into || !one.puts ? [] : Object.keys(one.puts)),
    ...[one.into, one.in_or_out?.option, one.orders?.option].filter((name) => name !== undefined),
    ...(one.option_named_by ? ["start", "loop_from", "loop_to", "end"] : []),
  ]);
  return [...new Set(all)].sort();
}

/** What an app has by now that takes each thing as it is told. */
function taken(component: string, state: Values, call: string, given: readonly unknown[]): Values {
  const args = about(component).options.find((one) => one.name === call)?.args ?? [];
  const told: Values = Object.fromEntries(args.map((one, i) => [one.name, given[i]]));
  const now: Values = { ...state };
  for (const write of (tables.writes[component] ?? []).filter((one) => one.on === call)) {
    const puts = write.puts ?? {};
    if (write.option_named_by) {
      now[String(told[write.option_named_by]).replace("-", "_")] = told[write.value ?? ""];
    } else if (write.in_or_out) {
      const { option, id, in: way } = write.in_or_out;
      now[option] = [...((now[option] ?? []) as unknown[]).filter((one) => one !== told[id]), ...(told[way] ? [told[id]] : [])];
    } else if (write.orders) {
      const all = now[write.orders.option] as Values[];
      const ids = idsOf(all.length, (i) => all[i] ?? {});
      now[write.orders.option] = (told[write.orders.ids] as string[]).map((id) => ({ ...all[ids.indexOf(id)], id }));
    } else if (write.into) {
      const all = (now[write.into] ?? []) as Values[];
      const ids = idsOf(all.length, (i) => all[i] ?? {});
      const where = Object.entries(write.where ?? {});
      const at = all.findIndex((one, i) => where.every(([field, arg]) => (field === "id" ? ids[i] : (one[field] ?? (field === "step" ? 1 : ""))) === told[arg]));
      const changes = write.field_named_by ? { [String(told[write.field_named_by])]: told[write.value ?? ""] } : Object.fromEntries(Object.entries(puts).map(([field, arg]) => [field, told[arg]]));
      now[write.into] = at >= 0 ? all.with(at, { ...all[at], ...changes }) : [...all, { ...Object.fromEntries(where.map(([field, arg]) => [field, told[arg]])), ...write.adds, ...changes }];
    } else {
      Object.assign(now, Object.fromEntries(Object.entries(puts).map(([option, arg]) => [option, told[arg]])));
    }
  }
  return now;
}

/** `drawing`: the app says all that a person can change each time that it draws. `ref`: it leaves that to the component, and says something by its methods. */
export type By = "drawing" | "ref";

/** An app that answers each callback with `says`, inside of it or once `answer()` is called. */
export class Answering {
  readonly shown: Shown;
  readonly name: string;
  /** What the app would draw now. */
  state: Values;
  model: arx.Control | null = null;
  beside: arx.Control | null = null;
  /** How often it was told of something. */
  times = 0;
  /** What it was told while it was saying something. */
  again: string[] = [];
  /** It was told that somebody is done with what it had put there itself. */
  done: string[] = [];
  /** To who asked for it from outside. */
  gave: arx.Result | null = null;
  readonly #by: By;
  readonly #says: Values;
  readonly #atOnce: boolean;
  /** Of a colour picker, whose app says a colour by its `ref`, and not the parts. */
  #rgba = 0;
  #answering = false;
  /** It was asked, and has said what is so. */
  answered = false;
  /** What it was told last is what it says in any case, as what a hand did is finer than whole numbers. */
  same = false;

  constructor(name: string, options: Values, { by, says, atOnce }: { by: By; says: Values; atOnce: boolean }) {
    this.name = name;
    this.state = options;
    this.#by = by;
    this.#says = says;
    this.#atOnce = atOnce;
    if (by === "ref" && name === "color_picker") {
      const like = new Answering(name, says, { by: "drawing", says, atOnce: false });
      this.#rgba = (like.model as unknown as arx.ColorPickerHandle).rgba();
      like.shown.unmount();
    }
    this.shown = show(this.#draw(), { motion: "none" });
  }
  #told(call: string, given: readonly unknown[]): void {
    this.times++;
    if (this.#answering) {
      this.again.push(call);
      return;
    }
    if (call === "on_done") {
      if (this.answered) {
        this.done.push(`${call}(${given.join()})`);
      }
      return;
    }
    const as = taken(this.name, this.#says, call, given);
    this.same = changedBy(this.name).every((option) => JSON.stringify(as[option]) === JSON.stringify(this.#says[option]));
    if (this.#atOnce) {
      this.answer();
    } else if (this.#by === "drawing") {
      this.state = taken(this.name, this.state, call, given);
      this.#again();
    }
  }
  /** Says what is so. An app that draws what it has, and has nothing new, draws nothing. */
  answer(): void {
    this.answered = true;
    if (this.#by === "ref") {
      this.#answering = true;
      if (this.model && this.shown.stage.has(this.model)) {
        sayByRef(this.name, this.model, { ...this.#propsOf(this.#says), rgba: this.#rgba });
      }
      this.#answering = false;
    } else if (this.state !== this.#says) {
      this.state = this.#says;
      this.#again();
    }
  }
  #propsOf(state: Values): Values {
    return propsOf(state, about(this.name).options, () => this.name, {
      tell: (_, call) => (...given) => this.#told(call, given.slice(0, -1)),
      find: () => this.beside as arx.Control,
    });
  }
  #draw(): ReactNode {
    const { state, name } = this;
    const props = this.#propsOf(state);
    for (const [option, start] of this.#by === "ref" ? Object.entries(starts[name] ?? {}) : []) {
      if (option in props) {
        props[start] = props[option];
        delete props[option];
      }
    }
    const inside = name === "carousel" ? ["Hall", "Attic", "Yard"].map((label) => createElement(arx.CarouselPage, { key: label, label })) : [];
    return (
      <>
        {createElement(componentOf(name), { ...props, key: "one", ref: (one: arx.Control | null) => void (this.model = one ?? this.model) }, ...inside)}
        <arx.Button label="Beside" ref={(one) => void (this.beside = (one as unknown as arx.Control) ?? this.beside)} />
      </>
    );
  }
  #again(): void {
    this.shown.again(this.#draw(), { motion: "none" });
  }
}

/** A field with a text that isn't one, or one that is only known by what is in it, has something else that will do. */
const texts: Readonly<Record<string, string>> = {
  ipv4_field: "10.9.8.7", ipv6_field: "fe80::7", cidr_field: "10.9.0.0/16", mask_field: "255.255.0.0", mac_field: "02:00:00:00:00:07", host_field: "nas.home.arpa", color_field: "#336697", channels: "#336697", color_well: "#336697",
  gradient_field: "#112233, #445566", text_field: "Anna", secret_field: "horse", unseen_field: "harbour", time_field: "07:15", search_field: "Anna", code_field: "8822", hex_field: "010203040506", date_field: "2026-11-05", date_picker: "2027-03-17", calendar: "2027-04-07", date_range: "2026-11-05/2026-11-07",
};
/** What an app says that knows better than both: each option that a callback changes with something else in it. */
export function better(component: string, options: Values): Values {
  const all = { ...options };
  for (const option of changedBy(component)) {
    const is = options[option];
    if (typeof is === "boolean") {
      all[option] = !is;
    } else if (typeof is === "number") {
      all[option] = is + (is < 2 ? 1 : -1);
    } else if (component in texts && (option === "value" || option === "date")) {
      all[option] = texts[component] + (component === "time_field" && Number(options.step ?? 60) < 60 ? ":09" : ""); // One without seconds is none where they are asked for
    }
  }
  return all;
}

/** As an app would say it, with every callback, and with something for each option that one of them can change. */
export function optionsOf(entry: Entry): Values {
  const { component: name, children: _, pages: __, ...said } = entry;
  const { options } = about(name);
  const usual = componentOf(name).defaults;
  const all: Values = Object.fromEntries(Object.entries(said).filter(([option]) => !["learning", "disabled", "why_disabled", "disabled_parts", "marked_part"].includes(option) && options.find((one) => one.name === option)?.type !== "component"));
  for (const option of options) {
    if (option.type === "callback" && option.name.startsWith("on_") && !option.returns) {
      all[option.name] ??= true;
    }
  }
  for (const option of changedBy(name)) {
    if (all[option] === undefined) {
      const without = tables.writes[name]?.find((one) => one.into === option)?.without;
      const value = without ?? usual[camel(option)];
      if (value !== null && value !== undefined) {
        all[option] = value;
      }
    }
  }
  if (options.some((one) => one.name === "id")) {
    all.id = "one";
  }
  if (options.some((one) => one.name === "allow_empty")) {
    all.allow_empty = true; // With a place for none, and that is a value like any other
    delete all.required;
  }
  const fine: Values = { duration_field: 5400, note_field: 63, prefix_field: 22 };
  return name in fine ? { ...all, value: fine[name] } : all;
}
export const answers = catalogue.components.filter((one) => (tables.writes[one.name] ?? []).length && one.name !== "drawer").map((one) => one.name);

export interface Deed {
  what: string;
  does: (to: Answering) => void;
  /** Whoever does this means what is there then: 282. */
  meant?: true;
  /** What opens for it may be open still, or have been drawn. */
  opens?: true;
}

const given = ["", "7", "2026-12-24", "#336698", "10.1.2.3", "fe80::1", "10.0.0.0/8", "Zoe", "12:34:56:78:9a:bc", "C#3", "255.255.0.0", "5:00"];
const points = [[0.5, 0.5], [0.1, 0.3], [0.9, 0.7]] as const;
const ways = [[70, 0], [-70, 0], [0, 70], [0, -70], [60, -60]] as const;

/** All that a hand, a dial, a keyboard and others can do to it, each by itself. */
export function deedsOf(like: Answering, most = 12): Deed[] {
  const all: Deed[] = [];
  const { stage } = like.shown;
  const ask = (id: string, operation: arx.Operation) => all.push({ what: `${id} ${JSON.stringify(operation)}`, does: (to) => void (to.gave = to.shown.operate(id, operation)) });
  for (const one of stage.registry.list().filter(({ id }) => id !== "beside")) {
    if (one.kind === "range") {
      [0, 0.3, 1].forEach((at) => ask(one.id, { op: "set", value: one.min + (one.max - one.min) * at }));
      ask(one.id, { op: "nudge", delta: -1 });
      ask(one.id, { op: "nudge", delta: 1 });
    } else if (one.kind === "toggle") {
      ask(one.id, { op: "flip", on: !one.on });
    } else {
      if (one.kind === "list" || one.kind === "choice") {
        one.items.slice(0, 6).forEach((item) => ask(one.id, { op: "select", option: item.id }));
        ask(one.id, { op: "move", delta: 1 });
      }
      const lists = [like.state.choices, like.state.items, like.state.colors].filter(Array.isArray) as Values[][];
      const inside = lists.flatMap((list) => idsOf(list.length, (i) => list[i] ?? {}).slice(0, 4));
      [...inside, ...(one.kind === "action" ? stage.registry.list().flatMap((list) => (list.kind === "list" ? list.items.slice(0, 3).map((item) => item.id) : [])) : []), ...given].forEach((option) => ask(one.id, { op: "invoke", option }));
      ask(one.id, { op: "invoke" });
    }
  }
  const { model } = like;
  if (like.state.allow_empty) {
    ask("one", { op: "set", option: "" });
  }
  const stops = model?.stops() ?? 0;
  const some = [...new Set([...Array(Math.min(stops, most - 2)).keys(), stops - 2, stops - 1])].filter((stop) => stop >= 0);
  const elements = new Set<Element>();
  for (const stop of some) {
    const at = `stop ${stop}`;
    const on = (to: Answering, hold = false) => act(() => void to.shown.stage.focus(to.model as arx.Control, stop, hold));
    all.push({ what: `${at} pressed`, does: (to) => (on(to), to.shown.press()), opens: true });
    for (const steps of [1, -1]) {
      all.push({ what: `${at} pressed, and another one of what opens by ${steps}`, does: (to) => (on(to), to.shown.press(), to.shown.turn(steps), to.shown.press()), opens: true, meant: true });
    }
    for (const steps of [1, -2]) {
      all.push({ what: `${at} held and turned by ${steps}`, does: (to) => (on(to, true), to.shown.turn(steps)) });
      all.push({ what: `${at} held, the next part, and turned by ${steps}`, does: (to) => (on(to, true), to.shown.press(), to.shown.stage.held() && to.shown.turn(steps)), opens: true });
      all.push({ what: `${at} turned while it is down by ${steps}`, does: (to) => (on(to), act(() => to.shown.stage.pressDown()), to.shown.turn(steps), act(() => to.shown.stage.pressUp())) });
    }
    const element = model?.stopElement(stop) ?? model?.obj();
    if (model instanceof Object && "typed" in model) {
      for (const [keys, enter] of [["1", false], ["a", false], ["Backspace", false], ["1", true]] as const) {
        all.push({
          what: `${at} typed ${keys}${enter ? ", and Enter" : ""}`,
          ...(enter ? { meant: true as const } : {}),
          does: (to) => {
            on(to, true);
            const field = to.model as unknown as { typed: (letter: string) => void; erase: () => void };
            act(() => (keys === "Backspace" ? field.erase() : field.typed(keys)));
            if (enter) {
              act(() => void to.shown.stage.enter());
            }
          },
        });
      }
    }
    if (element && !elements.has(element)) {
      elements.add(element);
      const under = (to: Answering) => to.model?.stopElement(stop) ?? (to.model?.obj() as Element);
      const place = (x: number, y: number) => ({ clientX: 200 * x, clientY: 200 * y, pointerId: 1, button: 0 });
      for (const [x, y] of points) {
        const first = place(x, y);
        all.push({ what: `${at} tapped at ${x}, ${y}`, does: (to) => (fireEvent.pointerDown(under(to), first), fireEvent.pointerUp(under(to), first), void fireEvent.click(under(to), { ...first, detail: 1 })), opens: true });
        for (const [dx, dy] of ways) {
          if (x !== 0.5 && dx && !dy) {
            continue;
          }
          all.push({
            what: `${at} dragged from ${x}, ${y} by ${dx}, ${dy}`,
            does: (to) => {
              const from = under(to);
              fireEvent.pointerDown(from, first);
              for (const share of [0.25, 0.5, 0.75, 1]) {
                fireEvent.pointerMove(from, { ...first, clientX: first.clientX + dx * share, clientY: first.clientY + dy * share });
              }
              fireEvent.pointerUp(from, { ...first, clientX: first.clientX + dx, clientY: first.clientY + dy });
              fireEvent.click(from, { ...first, clientX: first.clientX + dx, clientY: first.clientY + dy, detail: 1 });
            },
          });
        }
      }
    }
    const input = element?.matches("input") ? element : element?.querySelector("input");
    if (input && !elements.has(input)) {
      elements.add(input);
      const inputOf = (to: Answering) => (under2(to, stop)?.matches("input") ? under2(to, stop) : under2(to, stop)?.querySelector("input")) as HTMLInputElement;
      for (const text of input.matches("[type=range]") ? ["min", "max"] : ["7", "Zoe", "nas"]) {
        all.push({
          what: `${at} written ${text}`,
          does: (to) => {
            const one = inputOf(to);
            fireEvent.change(one, { target: { value: text === "min" ? one.min : text === "max" ? one.max : text } });
          },
        });
      }
    }
  }
  return all;
}
const under2 = (to: Answering, stop: number): Element | null => to.model?.stopElement(stop) ?? to.model?.obj() ?? null;
