import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent } from "@testing-library/react";
import { createElement, createRef } from "react";
import { describe, expect, it } from "vitest";
import * as colour from "../src/colour.ts";
import { Control } from "../src/core/control.ts";
import { Field } from "../src/core/field.ts";
import { fittedId, idsOf } from "../src/core/semantics.ts";
import * as begins from "../src/generated/begins.ts";
import * as arx from "../src/index.ts";
import * as letters from "../src/letters.ts";
import { letterOf, parseNote } from "../src/music.ts";
import * as net from "../src/net.ts";
import { camel, catalogue } from "../scripts/generate.ts";
import { about, App, componentOf, type Entry, moreOf } from "./entries.tsx";
import { backspace as goBack, show, type Shown, write } from "./help.tsx";
import { folder } from "../scripts/where.ts";

const starts: Readonly<Record<string, Readonly<Record<string, string>>>> = begins;

type Step = { press?: true; turn?: number };
interface Key {
  type?: string;
  backspace?: number;
  paste?: string;
}
interface Cases {
  options?: Record<string, unknown>;
  valid?: string[];
  invalid?: { value: string; why: string }[];
  shown?: { value: string; shows: string }[];
  dial?: { start: string; steps: Step[]; value: string }[];
  holds?: { before: string; value: string; has: string; why?: string }[];
  asides?: { value: string; on?: number; words: string; options?: Record<string, unknown> }[];
  typing?: { start: string; at: number; keys: Key[]; value: string; on: number; done?: string[]; why?: string }[];
  says?: Record<string, unknown>[];
}
interface CaseFile extends Cases {
  component: string;
  with?: Cases[];
  items?: arx.ListItem[];
  layouts?: Record<string, unknown>[];
}
const casesIn = join(folder, "cases");
const read = <T,>(name: string) => JSON.parse(readFileSync(join(casesIn, name), "utf8")) as T;
const files = readdirSync(casesIn)
  .map((name) => read<Partial<CaseFile>>(name))
  .filter((one): one is CaseFile => typeof one.component === "string");

// --- How a text gets into a component, and out again ----------------------------------------------------------------------------

interface Handle extends arx.Handle {
  isValid?: () => boolean;
  value?: () => unknown;
  setValue?: (text: string) => unknown;
  setText?: (text: string) => boolean;
  choose?: (text: string) => boolean;
  whyNot?: (text?: string) => arx.Reason | null;
  refused?: () => arx.Reason | null;
  entered?: () => string;
  rgba?: () => number;
  setRgba?: (rgba: number) => void;
}
interface Made extends Shown {
  one: Handle & Record<string, unknown>;
  control: Control;
  done: string[];
}
/** The component, with another control after it. */
function make(name: string, options: Record<string, unknown> = {}): Made {
  const ref = createRef<Handle & Record<string, unknown>>();
  const done: string[] = [];
  // Where they start, as nobody here takes what is changed
  const own = Object.fromEntries(Object.entries(options).map(([key, value]) => [starts[name]?.[camel(key)] ?? camel(key), value]));
  const hears = about(name).options.some((one) => one.name === "on_done") ? { onDone: (text: string) => done.push(text) } : {};
  const shown = show(
    <arx.Page>
      {createElement(componentOf(name), { ...hears, ...own, ref })}
      <arx.Button label="After" />
    </arx.Page>,
    { motion: "none" },
  );
  const one = ref.current;
  if (!(one instanceof Control)) {
    throw new Error(`${name} has no handle`);
  }
  return { ...shown, one: one as Made["one"], control: one, done };
}
/** The same for an app that says what is in it, and again something else. */
function makeControlled(name: string, options: Record<string, unknown>): Made & { say: (options: Record<string, unknown>) => void } {
  const ref = createRef<Handle & Record<string, unknown>>();
  const ui = (all: Record<string, unknown>) => createElement(componentOf(name), { ...Object.fromEntries(Object.entries(all).map(([key, value]) => [camel(key), value])), ref });
  const shown = show(ui(options), { motion: "none" });
  const one = ref.current;
  if (!(one instanceof Control)) {
    throw new Error(`${name} has no handle`);
  }
  return { ...shown, one: one as Made["one"], control: one, done: [], say: (next) => shown.again(ui(next)) };
}
/** From code. False if it is refused. */
function set({ one, control, operate }: Made, name: string, text: string): boolean {
  let fine = true;
  act(() => {
    switch (name) {
      case "prefix_field":
      case "port_field":
        fine = one.setText?.(text) ?? false;
        break;
      case "alpha_slider":
      case "duration_field":
      case "note_field":
        fine = control.perform(control.id(), { op: "set", option: text }) === "done"; // Its method takes a number
        break;
      case "swatches":
        fine = one.choose?.(text) ?? false;
        break;
      case "color_picker": {
        const found = colour.parse(text);
        fine = found !== null;
        if (found) {
          one.setRgba?.(found.rgba);
        }
        break;
      }
      default:
        fine = one.setValue?.(text) === true;
    }
  });
  void operate;
  return fine;
}
const valueOf = ({ one }: Made, name: string) => (name === "color_picker" ? colour.rgbaText(one.rgba?.() ?? 0) : String(one.value?.()));
/** How it is written, on the screen or for others. */
function shows(made: Made, name: string): string {
  switch (name) {
    case "secret_field":
    case "code_field":
    case "duration_field":
      return made.stage.registry.list()[0]?.label ?? "";
    case "prefix_field":
      return document.querySelector(".arx-field-text")?.textContent ?? "";
    case "alpha_slider":
      return `${valueOf(made, name)}%`;
    case "note_field":
      return String((made.one as unknown as arx.NoteFieldHandle).text());
    default:
      return valueOf(made, name);
  }
}
function go(made: Made, name: string, start: string, steps: readonly Step[]): void {
  if (start !== "" || name === "swatches") {
    expect(set(made, name, start), `${start} is where it starts`).toBe(true);
  }
  act(() => made.stage.turnTo(made.control, 0));
  for (const step of steps) {
    if (step.press) {
      made.press();
    } else {
      made.turn(step.turn);
    }
  }
}
/** Numbers are numbers for what takes one. */
const asOption = (name: string, text: string, { middle_c = "c3" }: Record<string, unknown> = {}): unknown => (name === "note_field" ? (parseNote(text, middle_c as "c3" | "c4") ?? Number.NaN) : typeof about(name).options.find((one) => one.name === "value")?.default === "number" ? (text === "" ? Number.NaN : Number(text)) : text);
/** Also half a code. */
const holds = (made: Made, name: string) => (name === "code_field" ? String(made.one.entered?.()) : valueOf(made, name));
/** By a real keyboard, and from the clipboard. */
function key(made: Made, { type, backspace, paste }: Key): void {
  const input = () => document.activeElement as HTMLInputElement;
  if (type !== undefined) {
    write(type);
  }
  goBack(backspace ?? 0);
  if (paste !== undefined) {
    fireEvent.paste(input(), { clipboardData: { getData: () => paste } });
  }
  void made;
}

const written = (steps: readonly Step[]) => steps.map((step) => (step.press ? "press" : step.turn)).join(" ");

const labels: Record<string, string> = { secret_field: "Password", code_field: "Code" };
/** Its value is a number, and it is shown as a time. */
const unlabelled = (name: string, words: string) => (name === "duration_field" ? words.replace(/^[^:]*: /, "") : words);

/** Files that only say what follows from a value are further down. */
const some = (cases: Cases) => [cases.valid, cases.invalid, cases.shown, cases.dial, cases.typing, cases.holds, cases.asides].some((one) => one?.length);

describe.each(files.flatMap((file) => [file, ...(file.with ?? [])].filter(some).map((cases) => [file.component, JSON.stringify(cases.options ?? {}), { ...file.options, ...cases.options }, cases] as const)))(
  "%s with %s",
  (name, _, options, { valid = [], invalid = [], shown = [], dial = [], holds: held = [], asides = [], typing = [] }) => {
    const label = labels[name] ? { label: labels[name] } : {};
    const empty = { ...label, ...options };

    if (valid.length) {
      it("takes what is valid", () => {
        for (const text of valid) {
          const made = make(name, empty);
          expect(made.one.whyNot?.(text), text).toBeNull();
          expect(set(made, name, text), text).toBe(true);
          made.unmount();
        }
      });
    }
    if (invalid.length) {
      it("refuses what isn't, and says why", () => {
        for (const { value, why } of invalid) {
          const made = make(name, empty);
          const before = valueOf(made, name);
          expect(made.one.whyNot?.(value)?.id, JSON.stringify(value)).toBe(why);
          expect(made.one.whyNot?.(value)?.words).toBe(arx.wordsOf(why));
          expect(set(made, name, value), JSON.stringify(value)).toBe(false);
          expect(valueOf(made, name)).toBe(before);
          made.unmount();
        }
      });
    }
    if (shown.length) {
      it("is written as it should be", () => {
        for (const { value, shows: wanted } of shown) {
          const made = make(name, empty);
          set(made, name, value);
          expect(unlabelled(name, shows(made, name)), value).toBe(wanted);
          made.unmount();
        }
      });
    }
    it.each(dial.map((one) => [`${one.start || "nothing"}: ${written(one.steps)}`, one] as const))("by the dial, from %s", (__, { start, steps, value }) => {
      const made = make(name, empty);
      go(made, name, start, steps);
      expect(valueOf(made, name)).toBe(value);
    });
    it.each(held.map((one) => [`${one.before}, and then ${JSON.stringify(one.value)}`, one] as const))("holds what the app says: %s", (__, { before, value, has, why }) => {
      const wanted = why ?? null;
      // At the start, and later. What it can't show leaves what it had, which at the start is its own
      const made = makeControlled(name, { ...empty, value: asOption(name, before, options) });
      expect(holds(made, name)).toBe(before);
      made.say({ ...empty, value: asOption(name, value, options) });
      expect(holds(made, name)).toBe(has);
      expect(made.one.whyNot?.()?.id ?? null).toBe(wanted);
      made.unmount();
      if (has !== before) {
        const other = makeControlled(name, { ...empty, value: asOption(name, value, options) });
        expect(holds(other, name)).toBe(has);
        expect(other.one.whyNot?.()?.id ?? null).toBe(wanted);
      }
    });
    it.each(asides.map((one) => [`${one.value}${one.on === undefined ? "" : ` on ${one.on}`}`, one] as const))("says across from its label: %s", (__, { value, on, words, options: more }) => {
      const made = makeControlled(name, { ...empty, ...more, value: asOption(name, value, options) });
      if (on !== undefined) {
        act(() => made.stage.turnTo(made.control, on));
      }
      expect(document.querySelector(".arx-field-aside")?.textContent).toBe(words);
    });
    it.each(typing.map((one) => [`${one.start || "nothing"} at ${one.at}: ${JSON.stringify(one.keys)}`, one] as const))("by a real keyboard, %s", (__, { start, at, keys, value, on, done, why }) => {
      const made = make(name, start ? { ...empty, value: asOption(name, start) } : empty);
      expect(holds(made, name), "where it starts").toBe(start || holds(made, name));
      const inputs = document.querySelectorAll<HTMLInputElement>(".arx-field input");
      const text = about(name).dial.stops === "per letter";
      act(() => inputs[text ? 0 : at]?.focus());
      if (text) {
        const units = letters.unitsBefore(start, at);
        inputs[0]?.setSelectionRange(units, units); // The caret is the place there
      }
      for (const one of keys) {
        key(made, one);
      }
      expect(holds(made, name)).toBe(value);
      expect(text ? letters.indexAt(value, inputs[0]?.selectionStart ?? -1) : made.stage.focusedStop()).toBe(on);
      if (done) {
        expect(made.done).toEqual(done);
      }
      expect(made.one.refused?.()?.id).toBe(why);
      expect(made.one.isValid?.()).toBe(made.one.whyNot?.() === null); // What was refused doesn't make what is in it wrong
      if (why) {
        expect(document.querySelector(".arx-field-aside")?.textContent).toBe(arx.wordsOf(why));
        expect(document.querySelector<HTMLElement>(".arx-field")?.dataset.arxWrong).toBe("true");
      }
    });
  },
);

// --- What follows from a value ---------------------------------------------------------------------------------------------------------

const fileOf = (name: string): CaseFile => {
  const found = files.find((one) => one.component === name);
  if (!found) {
    throw new Error(`No cases for ${name}`);
  }
  return found;
};

describe("what follows from a value", () => {
  it("has a check here for every file that says something, but for the one in seventeenth.test.tsx", () => {
    const checked = ["date_range", "cidr_field", "mac_field", "host_field", "prefix_field", "port_field", "signal", "channels", "color_picker", "swatches", "text_field", "code_field", "search_field", "keyboard", "network_row", "note_field"];
    expect(files.filter((one) => one.component !== "unseen_field").filter((one) => one.says || one.with?.some((more) => more.says)).map((one) => one.component).sort()).toEqual(checked.sort());
  });

  it("note_field: its text, and what stands across from its label", () => {
    for (const { value, text, aside_words } of fileOf("note_field").says ?? []) {
      const made = make("note_field");
      expect(set(made, "note_field", value as string)).toBe(true);
      expect((made.one as unknown as arx.NoteFieldHandle).text()).toBe(text);
      expect((made.control as unknown as Field<object>).aside().words).toBe(aside_words);
    }
  });
  it.each(["cidr_field", "mac_field", "host_field", "date_range"])("%s: its methods", (name) => {
    for (const { value, ...rest } of fileOf(name).says ?? []) {
      const made = make(name);
      expect(set(made, name, value as string)).toBe(true);
      for (const [method, gives] of Object.entries(rest)) {
        expect((made.one[camel(method)] as () => unknown)(), `${value as string} ${method}`).toBe(gives);
      }
      made.unmount();
    }
  });
  it.each([
    ["prefix_field", "mask", {}],
    ["port_field", "name", { names: true }],
  ] as const)("%s: across from its label", (name, key, options) => {
    for (const { value, ...rest } of fileOf(name).says ?? []) {
      const made = make(name, options);
      set(made, name, value as string);
      expect(document.querySelector(".arx-field-aside")?.textContent, value as string).toBe(rest[key]);
      made.unmount();
    }
  });
  it("signal: how many bars", () => {
    for (const { bars, ...options } of fileOf("signal").says ?? []) {
      const made = make("signal", options);
      expect((made.one.bars as () => number)(), JSON.stringify(options)).toBe(bars);
      expect(document.querySelectorAll(".arx-signal [data-arx-on]")).toHaveLength(bars as number);
      made.unmount();
    }
  });
  it("network_row: its bars, its place, and what others get", () => {
    for (const { options, bars, in_use, stops, offers } of fileOf("network_row").says as { options: Record<string, unknown>; bars: number; in_use: boolean; stops: number; offers: Record<string, unknown> | null }[]) {
      const app = new App([{ component: "network_row", ...options }]);
      const one = app.last() as unknown as { bars(): number; inUse(): boolean; stops(): number };
      const said = JSON.stringify(options);
      expect([one.bars(), one.inUse(), one.stops()], said).toEqual([bars, in_use, stops]);
      const [offered] = app.shown.stage.registry.list();
      expect(offered ? { id: offered.id, kind: offered.kind, label: offered.label, ...(offered.enabled ? {} : { enabled: false }), ...moreOf(offered) } : null, said).toEqual(offers);
      app.shown.unmount();
    }
  });
  it("channels: the number of each", () => {
    const file = fileOf("channels");
    for (const cases of [file, ...(file.with ?? [])]) {
      for (const { value, channels } of cases.says ?? []) {
        const made = make("channels", cases.options);
        set(made, "channels", value as string);
        expect((channels as number[]).map((_, i) => (made.one.channel as (index: number) => number)(i)), value as string).toEqual(channels);
        made.unmount();
      }
    }
  });
  it("color_picker: its ranges", () => {
    for (const cases of fileOf("color_picker").with ?? []) {
      for (const { value, ranges } of cases.says ?? []) {
        const made = make("color_picker", cases.options);
        set(made, "color_picker", value as string);
        const mine = made.control.describe().map((one) => ({ id: one.id, value: one.kind === "range" && one.value, max: one.kind === "range" && one.max }));
        expect(mine, value as string).toEqual(ranges);
        made.unmount();
      }
    }
  });
  it("swatches: the last ones", () => {
    const { options, says = [] } = fileOf("swatches");
    const made = make("swatches", options);
    for (const { use, value, remembered } of says) {
      act(() => void (made.one.use as (text: string) => boolean)(use as string));
      expect(made.one.value?.()).toBe(value);
      expect((made.one.remembered as () => string[])()).toEqual(remembered);
    }
  });
  it.each(["text_field", "code_field"])("%s: when it is done", (name) => {
    const { options, says = [] } = fileOf(name);
    for (const { start, steps, value, done } of says) {
      const made = make(name, options);
      go(made, name, start as string, steps as Step[]);
      expect(made.done, `${start as string}: ${written(steps as Step[])}`).toEqual(done);
      expect(made.one.value?.()).toBe(value);
      made.unmount();
    }
  });
  it("search_field: what the list shows", () => {
    const { items = [], says = [] } = fileOf("search_field");
    const list = createRef<arx.ListHandle>();
    const search = createRef<arx.SearchFieldHandle>();
    show(
      <>
        <arx.SearchField list={list} ref={search} />
        <arx.List title="Rooms" items={items} ref={list} />
      </>,
    );
    for (const { value, shows: wanted } of says) {
      act(() => void search.current?.setValue(value as string));
      const model = list.current as unknown as { count(): number; row(index: number): arx.ListItem };
      expect(Array.from({ length: model.count() }, (_, i) => model.row(i).label), value as string).toEqual(wanted);
    }
  });

  it("keyboard: its keys, by shape and page, and what the dial goes through", () => {
    for (const { layout, wheel, ...shapes } of fileOf("keyboard").layouts as { layout: letters.KeyLayout; wheel: string }[]) {
      expect(letters.wheelOf(layout)).toBe(wheel);
      for (const [shape, all] of Object.entries(shapes as Record<letters.KeyShape, Partial<Record<letters.KeyPage, string[][]>>>)) {
        for (const page of ["letters", "numbers", "signs"] as const) {
          const wanted = all[page];
          if (wanted) {
            const mine = letters.keysOf(layout, page, shape as letters.KeyShape).map(({ keys }) => keys.map((key) => (key.does === "type" ? (key.text === " " ? "space" : key.text) : key.does)));
            expect(mine, `${layout} ${shape} ${page}`).toEqual(wanted);
          }
        }
        expect(letters.hasPages(layout)).toBe(Boolean(all.numbers));
      }
    }
  });
  it("keyboard: what is typed", () => {
    for (const { keys, typed } of fileOf("keyboard").says as { keys: string[]; typed: string[] }[]) {
      const heard: string[] = [];
      const made = make("keyboard", { onKey: (key: string) => heard.push(key) });
      for (const key of keys) {
        expect(made.operate("keyboard", { op: "select", option: key }), key).toBe("done");
      }
      expect(heard).toEqual(typed);
      made.unmount();
    }
  });
});

describe("the parts of a field", () => {
  const values: Record<string, string> = { IPv4: "10.0.0.0/8", IPv6: "fd00::/8" };
  const fields = catalogue.components.flatMap((one) => (one.parts ?? []).map((parts) => [one.name, JSON.stringify(parts.when ?? {}), parts] as const));
  it.each(fields)("of %s with %s are what the catalogue says", (name, _, { when = {}, each }) => {
    const options = { ...when, ...(name === "cidr_field" ? { value: values[when.value as string] } : {}), ...(name === "note_field" ? { value: 71 } : {}) }; // The octaves that it says are those of a B
    const made = make(name, options);
    if (!(made.control instanceof Field)) {
      throw new Error(`${name} is no field`);
    }
    const { control } = made;
    const [first] = each;
    if (about(name).dial.stops !== "per letter") {
      expect(control.stops()).toBe(each.length);
      expect(each.map((one, i) => control.partName(i) || one.label)).toEqual(each.map((one) => one.label)); // One alone has the name of the field
    }
    for (const [i, { min, max, choices }] of each.entries()) {
      if (min !== undefined) {
        expect(control.spins(i), `part ${i}`).toMatchObject({ min, max });
      }
      if (name === "note_field") {
        expect(choices ?? []).toEqual(i ? [] : Array.from({ length: 12 }, (__, note) => letterOf(note)));
        continue;
      }
      expect(choices ?? []).toEqual(choices?.map((__, prefix) => net.v4Text(net.maskOf(prefix))) ?? []);
    }
    if (first?.characters) {
      // Turning from the first to the last, one by one
      const all = letters.lettersOf(first.characters);
      if (name === "code_field") {
        set(made, name, all[0]?.repeat(each.length) ?? "");
      }
      if (about(name).dial.stops === "per letter") {
        fireEvent.change(document.querySelector("input") as HTMLInputElement, { target: { value: "aa" } });
        const from = all.indexOf("a");
        act(() => made.stage.turnTo(made.control, 0));
        made.press();
        const seen = all.map(() => {
          made.turn(1);
          return letters.lettersOf(made.one.value?.() as string)[0];
        });
        const start = from < 0 ? 0 : from + 1;
        expect(seen).toEqual([...all.slice(start), ...all.slice(0, start)]);
      } else {
        const at = () => control.partText(0);
        const from = all.indexOf(at());
        made.turn(1);
        act(() => made.stage.focus(made.control, 0, true));
        const seen = all.map(() => {
          made.turn(1);
          return at();
        });
        const round = [...all.slice(from + 1), ...(first as { can_be_empty?: boolean }).can_be_empty ? [""] : [], ...all.slice(0, from + 1)].slice(0, all.length);
        expect(seen).toEqual(round);
      }
    }
  });
});

// --- The arithmetic, without a component ----------------------------------------------------------------------------------------------------

const rgb = (text: string) => colour.rgbOf(colour.parse(text)?.rgba ?? 0);

describe("colour.json", () => {
  const cases = read<{
    valid: { text: string; form: colour.Form; rgb: string; alpha: number; written: Record<colour.Form, string> }[];
    invalid: { value: string; why: string }[];
    spaces: { rgb: string; hsv: number[]; hsl: number[] }[];
    from: { parts: [number, number, number]; hsv: string; hsl: string }[];
    over: { color: string; ground: string; seen: string }[];
    ink_on: { rgb: string; ink: string }[];
    percent: { percent: number; alpha: number }[];
  }>("colour.json");

  it("reads and writes them", () => {
    for (const { text, form, rgb: is, alpha, written: forms } of cases.valid) {
      const found = colour.parse(text);
      expect(found?.form, text).toBe(form);
      expect(colour.rgbText(colour.rgbOf(found?.rgba ?? 0))).toBe(is);
      expect(colour.alphaOf(found?.rgba ?? 0)).toBe(alpha);
      for (const [as, wanted] of Object.entries(forms)) {
        expect(colour.write(found?.rgba ?? 0, as as colour.Form), `${text} as ${as}`).toBe(wanted);
      }
    }
    for (const { value, why } of cases.invalid) {
      expect(colour.parse(value), JSON.stringify(value)).toBeNull();
      expect(colour.whyNotColour(value, true)).toBe(why);
    }
  });
  it("knows their parts", () => {
    const three = (all: number[]) => all.map((one) => Number(one.toFixed(3)));
    for (const { rgb: text, hsv, hsl } of cases.spaces) {
      const [v, l] = [colour.toHsv(rgb(text)), colour.toHsl(rgb(text))];
      expect(three([v.h, v.s, v.v]), text).toEqual(hsv);
      expect(three([l.h, l.s, l.l]), text).toEqual(hsl);
      expect(colour.rgbText(colour.fromHsv(v))).toBe(text);
      expect(colour.rgbText(colour.fromHsl(l))).toBe(text);
    }
    for (const { parts: [h, s, x], hsv, hsl } of cases.from) {
      expect(colour.rgbText(colour.fromHsv({ h, s, v: x })), `${h} ${s} ${x}`).toBe(hsv);
      expect(colour.rgbText(colour.fromHsl({ h, s, l: x })), `${h} ${s} ${x}`).toBe(hsl);
    }
  });
  it("knows what is seen of them", () => {
    for (const { color, ground, seen } of cases.over) {
      expect(colour.rgbText(colour.over(colour.parse(color)?.rgba ?? 0, rgb(ground))), color).toBe(seen);
    }
    for (const { rgb: text, ink } of cases.ink_on) {
      expect(colour.rgbText(colour.inkOn(rgb(text))), text).toBe(ink);
    }
    for (const { percent, alpha } of cases.percent) {
      expect(colour.alphaAt(percent)).toBe(alpha);
      expect(colour.percentOf(alpha)).toBe(percent);
    }
  });
});

describe("letters.json", () => {
  const cases = read<{
    says: { text: string; count: number; letters: string[]; without_last: string }[];
    wheel: string;
    turned: { text: string; place: number; steps: number; most: number; gives: string }[];
    found: { text: string; wanted: string; found: boolean }[];
  }>("letters.json");

  it("falls into letters, is turned, and is found", () => {
    for (const { text, count, letters: all, without_last } of cases.says) {
      expect(letters.count(text)).toBe(count);
      expect(letters.lettersOf(text)).toEqual(all);
      expect(letters.remove(text, count - 1)).toBe(without_last);
    }
    for (const { text, place, steps, most, gives } of cases.turned) {
      expect(letters.turned(text, place, steps, cases.wheel, most), `${text} ${place} ${steps}`).toBe(gives);
    }
    for (const { text, wanted, found } of cases.found) {
      expect(letters.found(text, wanted), `${text}: ${wanted}`).toBe(found);
    }
  });
});

describe("the arithmetic of addresses, without a component", () => {
  it("takes and refuses what the fields do", () => {
    const fits: Record<string, (text: string) => boolean> = {
      ipv4_field: (text) => net.parseV4(text) !== null,
      ipv6_field: (text) => net.parseV6(text) !== null,
      prefix_field: (text) => net.parsePrefix(text, "v4") !== null,
      mask_field: (text) => net.prefixOf(net.parseV4(text) ?? 1) >= 0,
      cidr_field: (text) => net.parseCidr(text) !== null,
      port_field: (text) => net.parsePort(text) !== null,
      mac_field: (text) => net.parseMac(text) !== null,
      host_field: (text) => net.hostKind(text) !== "none",
    };
    for (const [name, fit] of Object.entries(fits)) {
      const { valid = [], invalid = [] } = fileOf(name);
      for (const text of valid) {
        expect(fit(text), `${name} ${text}`).toBe(true);
      }
      for (const { value } of invalid) {
        expect(fit(value), `${name} ${JSON.stringify(value)}`).toBe(false);
      }
    }
  });
});

// --- ids.json -----------------------------------------------------------------------------------------------------------------------------------

describe("ids.json", () => {
  const cases = read<{
    from_label: { label: string; id: string }[];
    on_a_stage: { why: string; options: Entry[]; ids: string[] }[];
    items: { items: { id?: string; label: string }[]; ids: string[] }[];
    fitted: { made: string; id: string }[];
    fixed: Record<string, string>;
    endings: Record<string, string[]>;
  }>("ids.json");

  it("makes them from labels, and no two alike", () => {
    for (const { label, id } of cases.from_label) {
      expect(arx.makeId(label), label).toBe(id);
    }
    for (const { made, id } of cases.fitted) {
      expect(fittedId(made), made).toBe(id);
    }
    for (const { items, ids } of cases.items) {
      expect(idsOf(items.length, (i) => items[i] ?? {})).toEqual(ids);
    }
  });
  it.each(cases.on_a_stage.map((one) => [one.why, one] as const))("%s", (_, { options, ids }) => {
    const app = new App(options);
    expect(app.inside()).toEqual(ids);
  });
  it.each(catalogue.components.map((one) => one.name))("%s without a label and an id", (name) => {
    const wanted = cases.fixed[name];
    if (wanted === undefined) {
      expect(["icon_button", "popover", "chooser", "hint"]).toContain(name); // They always have a label, or are called after what they are about
      return;
    }
    const required = Object.fromEntries(
      about(name)
        .options.filter((one) => one.required)
        .map((one) => [camel(one.name), one.type === "int" ? 1 : one.type === "icon" ? "star" : one.type === "enum" ? one.values?.[0] : one.type.startsWith("list") ? [] : ""]),
    );
    const ref = createRef<Control>();
    show(createElement(componentOf(name), { ...required, ref }));
    expect(ref.current?.id()).toBe(wanted);
    // Those whose parts have names of their own are said for the one that the dial is counted for
    if (["cell_grid", "step_sequencer", "piano_roll", "clip_grid"].includes(name)) {
      const app = new App([about(name).dial.entry as Entry]);
      expect(app.last().suffixes()).toEqual(cases.endings[name]);
      return;
    }
    expect(ref.current?.suffixes()).toEqual(cases.endings[name] ?? []);
  });
});
