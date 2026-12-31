// The catalogue's seventeenth round: none and what nobody knows, a time of a day, and what is kept elsewhere
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, fireEvent } from "@testing-library/react";
import { createElement, createRef, type FunctionComponent, type ReactNode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { folder } from "../scripts/where.ts";
import type { Field } from "../src/core/field.ts";
import { sizes } from "../src/generated/metrics.ts";
import * as arx from "../src/index.ts";
import * as tables from "../src/generated/a2ui.ts";
import { Agent } from "./a2ui.tsx";
import { componentOf } from "./entries.tsx";
import { backspace, lastTo, paste, query, show, tap, toldTo, write } from "./help.tsx";

type Values = Record<string, unknown>;
const read = (name: string): unknown => JSON.parse(readFileSync(join(folder, "cases", name), "utf8"));
const input = (): HTMLInputElement => query(".arx-field input") as HTMLInputElement;
const aside = (): string => query(".arx-field-aside").textContent ?? "";
/** Without a label there may be no line above the box. */
const above = (): string | undefined => document.querySelector(".arx-field-aside")?.textContent ?? undefined;
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface NoneCase {
  allow_empty?: boolean;
  required?: boolean;
  start: string | null;
  places: number;
  do: { press_on_the_last?: true; operate?: { op: "set"; option: string }; is?: string | null; turn?: number; type?: string; backspace?: number };
  has: string | null;
  why?: string;
  told: string[];
  heard: string;
  says?: string;
}
const { fields } = read("none.json") as { fields: { component: string; options: Values; cases: NoneCase[] }[] };
interface Asked extends arx.FieldHandle {
  value(): string | number | null;
}

describe("a value, none, and what nobody knows", () => {
  it("is so in each of the 19 fields", () => {
    expect(fields).toHaveLength(19);
    expect(fields.every((one) => one.cases.length === 28)).toBe(true);
  });
  describe.each(fields.map((one) => [one.component, one] as const))("%s", (name, { options, cases }) => {
    const isNumber = typeof options.value === "number";
    const asValue = (text: string | null) => (text === null || text === "" ? text : isNumber ? Number(text) : text);
    // What the app says comes by the option and by a method
    const all: [string, NoneCase][] = cases.flatMap((one): [string, NoneCase][] => ("is" in one.do ? [["by its option", one], ["by its ref", one]] : [["", one]]));
    it.each(all.map(([how, one]) => [`${JSON.stringify({ ...one, places: undefined, has: undefined, told: undefined, heard: undefined })} ${how}`, how, one] as const))("%s", (_, how, one) => {
      const told: string[] = [];
      const ref = createRef<Asked>();
      const { value: __, ...more } = options;
      const camel = Object.fromEntries(Object.entries(more).map(([key, each]) => [key.replace(/_(\w)/g, (___, letter: string) => letter.toUpperCase()), each]));
      const ui = (value: Values): ReactNode => (
        <>
          {createElement(componentOf(name) as FunctionComponent<Values>, { ...camel, ...value, allowEmpty: one.allow_empty ?? false, required: one.required ?? false, onChange: () => told.push("on_change"), onDone: () => told.push("on_done"), ref })}
          <arx.Button label="Next" />
        </>
      );
      const start = asValue(one.start);
      const { stage, press, turn, operate, again } = show(ui(how === "by its option" ? { value: start } : { defaultValue: start }), { motion: "none" });
      const field = ref.current as unknown as Field<object> & Asked;
      const has = () => (field.known() ? String(field.value()) : null);
      expect(has()).toBe(one.start);
      expect(field.stops()).toBe(one.places);
      const { do: doing } = one;
      const focus = () => act(() => input().focus());
      if (doing.press_on_the_last) {
        act(() => stage.turnTo(field, field.stops() - 1));
        press();
      } else if (doing.operate) {
        operate(field.id(), doing.operate);
      } else if (doing.turn) {
        act(() => void stage.focus(field, 0, true));
        turn(doing.turn);
      } else if (doing.type) {
        focus();
        write(doing.type);
      } else if (doing.backspace) {
        focus();
        backspace(doing.backspace);
      } else if (how === "by its option") {
        again(ui({ value: asValue(doing.is ?? null) }));
      } else {
        act(() => (doing.is == null ? field.setUnknown() : field.holdValue(doing.is)));
      }
      expect(has()).toBe(one.has);
      expect(field.whyNot()?.id).toBe(one.why);
      expect(told).toEqual(one.told);
      const heard = stage.registry.list()[0];
      expect(heard?.label).toBe(one.heard);
      expect(heard?.kind === "range" ? heard.says : undefined).toBe(one.says);
      // And it looks like that: hyphens for none, `--` for what nobody knows, and nothing of either in an input
      if (one.has === null && doing.type) {
        expect(document.querySelector(".arx-field-text")?.textContent).toBe(doing.type); // No value yet
      } else if (one.has === null) {
        expect(document.querySelector(".arx-field-text")?.textContent).toBe("--");
        expect(input().value).toBe("");
        expect(above() ?? "Not known").toBe("Not known");
      } else if (one.has === "" && one.why === undefined) {
        expect(input().value).toBe("");
        expect(above() ?? "None").toBe("None");
      }
    });
  });

  it("has a place that a finger finds, and its room stays", () => {
    const [change, done] = [vi.fn(), vi.fn()];
    const { stage } = show(<><arx.DateField label="Booked" defaultValue="2026-12-28" allowEmpty onChange={change} onDone={done} /><arx.Button label="Next" /></>, { motion: "none" });
    const place = document.querySelector<HTMLButtonElement>("button.arx-field-none");
    expect(place?.getAttribute("aria-label")).toBe("Booked, None");
    tap(place as Element);
    expect(toldTo(change)).toEqual([["", true]]);
    expect(toldTo(done)).toEqual([[""]]);
    expect([stage.focusedStop(), stage.held()]).toEqual([0, false]);
    expect(document.querySelector("button.arx-field-none")).toBeNull();
    expect(document.querySelector("span.arx-field-none")).not.toBeNull();
    expect(document.querySelectorAll(".arx-field-text")[0]?.textContent).toBe("--");
  });
  it.each([
    ["host_field", <arx.HostField key="a" label="X" defaultValue="nas" allowEmpty />],
    ["port_field", <arx.PortField key="b" label="X" defaultValue={80} allowEmpty />],
  ])("brings up no keyboard by a tap there, until one on the field: %s", (_, ui) => {
    show(ui, { motion: "none", dial: "none" });
    const before = input().inputMode;
    expect(before).not.toBe("none");
    act(() => input().focus());
    tap(query("button.arx-field-none"));
    expect(input().inputMode).toBe("none");
    fireEvent.pointerDown(input());
    expect(input().inputMode).toBe(before);
  });
  it("isn't there without the word for it, and `required` counts first", () => {
    const ref = createRef<arx.PortFieldHandle>();
    const { again } = show(<arx.PortField label="Port" defaultValue={22} ref={ref} />);
    expect(document.querySelector(".arx-field-none")).toBeNull();
    expect(ref.current?.setValue("")).toBe(false);
    again(<arx.PortField label="Port" defaultValue={22} allowEmpty required ref={ref} />);
    expect(document.querySelector(".arx-field-none")).toBeNull();
    expect(ref.current?.setValue("")).toBe(false);
    act(() => ref.current?.clear());
    expect([ref.current?.value(), ref.current?.whyNot()?.id]).toEqual(["", "required"]);
    act(() => ref.current?.setRequired(false));
    expect([ref.current?.isValid(), aside()]).toEqual([true, "None"]);
    act(() => ref.current?.setAllowEmpty(false));
    expect(ref.current?.whyNot()?.id).toBe("required");
  });
  it("letters can go by themselves, and an app has its say about that unless it said the word", () => {
    const refs = [0, 1, 2].map(() => createRef<arx.TextFieldHandle>());
    const validate = (text: string) => ({ valid: text.length > 2 });
    show(<><arx.TextField label="A" ref={refs[0]} /><arx.TextField label="B" allowEmpty={false} ref={refs[1]} /><arx.TextField label="C" allowEmpty validate={validate} ref={refs[2]} /></>);
    expect(refs.map((one) => one.current?.whyNot()?.id)).toEqual([undefined, "required", undefined]);
    expect(refs[2]?.current?.whyNot("ab")?.id).toBe("not_valid");
  });
  it("an app says no to none by drawing what was there, and the place is there again", () => {
    const change = vi.fn();
    const ref = createRef<arx.DurationFieldHandle>();
    const { stage, press } = show(<arx.DurationField label="Nap" value={5400} allowEmpty onChange={change} ref={ref} />, { motion: "none" });
    const field = stage.registry.list()[0];
    act(() => stage.turnTo(ref.current as unknown as arx.Control, 3));
    press();
    expect(lastTo(change)).toEqual(["", true]);
    expect(stage.registry.list()[0]).toEqual(field);
    expect(document.querySelector("button.arx-field-none")).not.toBeNull();
  });
  it("others set a part of a day from the one that a hand begins with", () => {
    const change = vi.fn();
    const { operate } = show(<arx.DateField label="Day" defaultValue="" allowEmpty today="2027-01-05" onChange={change} />);
    expect(operate("day-day", { op: "set", value: 9 })).toBe("done");
    expect(toldTo(change)).toEqual([["2027-01-09", true]]);
  });
  it("a plain number is told where there is always one", () => {
    // Only that this can be written: the types are what is tried
    function App(): ReactNode {
      const [port, setPort] = useState(80);
      const [other, setOther] = useState<number | "">("");
      return <><arx.PortField label="A" value={port} onChange={(to) => setPort(to)} /><arx.PortField label="B" allowEmpty value={other} onChange={(to) => setOther(to)} /></>;
    }
    const { operate, offered } = show(<App />);
    operate("a", { op: "set", value: 443 });
    operate("b", { op: "set", value: 22 });
    expect([offered("a"), offered("b")]).toMatchObject([{ value: 443 }, { value: 22 }]);
    operate("b", { op: "set", option: "" });
    expect(offered("b")).toMatchObject({ value: null, says: "not set" });
  });
  it("is named and said for who doesn't see it", () => {
    show(<arx.PortField label="Port" value={null} />);
    expect(input().getAttribute("aria-valuetext")).toBe("not known");
    expect(input().hasAttribute("aria-valuenow")).toBe(false);
    expect(document.getElementById(input().getAttribute("aria-describedby") ?? "")?.textContent).toBe("Not known");
  });
  it("what is typed first goes on in the place that comes with it", () => {
    const ref = createRef<arx.PortFieldHandle>();
    show(<arx.PortField label="Port" defaultValue={null} ref={ref} />);
    act(() => input().focus());
    write("8443");
    expect(ref.current?.value()).toBe(8443);
  });
  it("and so it does where the first letter fills the first part", () => {
    const ref = createRef<arx.TimeFieldHandle>();
    show(<arx.TimeField label="Leaves" defaultValue={null} twelve allowEmpty ref={ref} />);
    act(() => input().focus());
    write("845p");
    expect(ref.current?.value()).toBe("20:45");
  });
  it("shows what is typed before that is a value", () => {
    const ref = createRef<arx.MaskFieldHandle>();
    show(<arx.MaskField label="Mask" defaultValue={null} ref={ref} />);
    act(() => input().focus());
    write("2");
    expect([ref.current?.known(), query(".arx-field-text").textContent]).toEqual([false, "2"]);
  });
  it("tags and a gradient haven't got the word: these always know what they have", () => {
    const [tags, colors] = [createRef<arx.TagFieldHandle>(), createRef<arx.GradientFieldHandle>()];
    show(<><arx.TagField label="Tags" defaultTags={["a"]} ref={tags} /><arx.GradientField label="Sky" ref={colors} /></>);
    const before = colors.current?.value();
    act(() => {
      for (const one of [tags.current, colors.current]) {
        one?.setAllowEmpty(true);
        one?.setUnknown();
        one?.clear();
      }
    });
    expect([tags.current?.known(), tags.current?.isEmpty(), tags.current?.isValid()]).toEqual([true, true, true]);
    expect([colors.current?.known(), colors.current?.isEmpty(), colors.current?.value()]).toEqual([true, false, before]);
    expect(document.querySelector(".arx-field-none")).toBeNull();
    act(() => tags.current?.holdValue("a, b"));
    expect(tags.current?.tags()).toEqual(["a", "b"]);
  });
});

describe("a time of a day", () => {
  const time = (props: arx.TimeFieldOptions) => {
    const ref = createRef<arx.TimeFieldHandle>();
    const shown = show(<arx.TimeField label="Wake" {...props} ref={ref} />, { motion: "none" });
    return { ...shown, its: ref.current as arx.TimeFieldHandle };
  };
  it("knows no night", () => {
    const { its } = time({ defaultValue: "23:00", first: "22:00", last: "06:00" });
    expect(["00:00", "05:00", "06:00", "12:00", "22:00", "23:00"].map((one) => its.whyNot(one)?.id).every((id) => id === "too_early" || id === "too_late")).toBe(true);
  });
  it("begins with the first, and with seconds only where they are asked for", () => {
    expect(time({ step: 1, first: "07:30" }).its.value()).toBe("07:30:00");
    cleanup();
    expect(time({ first: "07:30" }).its.value()).toBe("07:30");
  });
  it("never makes up seconds: another step leaves what is there", () => {
    const ref = createRef<arx.TimeFieldHandle>();
    const { again } = show(<arx.TimeField value="06:45" ref={ref} />);
    again(<arx.TimeField value="06:45" step={1} ref={ref} />);
    expect([ref.current?.value(), ref.current?.hasSeconds()]).toEqual(["06:45", false]);
    again(<arx.TimeField value="06:45:09" step={1} ref={ref} />);
    expect(ref.current?.value()).toBe("06:45:09");
  });
  it("takes the halves of the day in another language", () => {
    const ref = createRef<arx.TimeFieldHandle>();
    show(<arx.TimeField label="Tea" defaultValue="04:30" twelve ref={ref} />, { words: { am: "vorm.", pm: "nachm." } });
    act(() => input().focus());
    write("n");
    expect(ref.current?.value()).toBe("16:30");
    write("v");
    expect(ref.current?.value()).toBe("04:30");
    paste("5:15 nachm.");
    expect(ref.current?.value()).toBe("17:15");
    paste("12:05 am");
    expect(ref.current?.value()).toBe("00:05");
  });
  it("on a phone has a keyboard with an A and a P only where these are for something", () => {
    time({ defaultValue: "06:45" });
    expect(input().inputMode).toBe("decimal");
    cleanup();
    time({ defaultValue: "06:45", twelve: true });
    expect(input().inputMode).toBe("text");
  });
});

interface Kept {
  entered: boolean;
  mark: string;
  steps: { mark?: string; value?: string; enter?: true; another: boolean }[];
  from: string[];
}
describe("what is kept elsewhere", () => {
  const { says } = read("unseen_field.json") as { says: Kept[] };
  it.each(says.map((one) => [JSON.stringify(one.steps), one] as const))("%s", (_, { entered, mark, steps, from }) => {
    const ref = createRef<arx.UnseenFieldHandle>();
    const done = vi.fn();
    const { stage } = show(<><arx.UnseenField label="Search" entered={entered} defaultValue="" mark={mark} onDone={done} ref={ref} /><arx.Button label="Next" /></>, { motion: "none" });
    for (const step of steps) {
      if (step.enter) {
        act(() => void stage.focus(ref.current as unknown as arx.Control, 0, true));
        act(() => void stage.enter());
      } else if (step.mark !== undefined) {
        act(() => ref.current?.setMark(step.mark ?? ""));
      } else {
        act(() => void ref.current?.setValue(step.value ?? ""));
      }
      expect((ref.current as unknown as { another(): boolean }).another(), JSON.stringify(step)).toBe(step.another);
      expect(document.body.textContent?.includes("There is another one by now")).toBe(step.another);
    }
    expect(toldTo(done).map(([, of]) => of)).toEqual(from);
  });

  it("tells its mark to nobody, and what is typed only to the app", () => {
    const [change, done] = [vi.fn(), vi.fn()];
    const ui = (mark: string) => <arx.UnseenField label="Search" entered mark={mark} defaultValue="" onChange={change} onDone={done} />;
    const { stage, again } = show(ui("mark-one"), { motion: "none" });
    const all = () => JSON.stringify([stage.registry, stage.registry.list()]);
    // In the page there is only what is typed, and the word is no part of the input
    expect(input().value).toBe("");
    expect([input().placeholder, input().title, input().getAttribute("value")]).toEqual(["", "", null]);
    expect(input().getAttribute("autocomplete")).toBe("off");
    expect(query(".arx-field").textContent).toContain("Entered");
    expect(document.getElementById(input().getAttribute("aria-describedby")?.split(" ")[1] ?? "")?.textContent).toBe("Entered");
    expect(all()).toContain("Search: Entered");
    act(() => input().focus());
    write("harbour");
    again(ui("mark-two"));
    expect(input().value).toBe("harbour");
    for (const secret of ["mark-", "harbour", "another"]) {
      expect(all()).not.toContain(secret);
    }
    expect(document.documentElement.outerHTML).not.toContain("mark-");
    expect(document.documentElement.outerHTML).not.toContain("harbour"); // An input has it as what is typed, and the page doesn't have it written
    expect(lastTo(change)).toEqual(["harbour"]);
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(toldTo(done)).toEqual([["harbour", "mark-one", true]]);
    expect(input().value).toBe("harbour"); // The app may refuse it
  });
  it("doesn't give anything by leaving, and nothing without anything typed", () => {
    const done = vi.fn();
    const { stage, operate } = show(<><arx.UnseenField label="Search" entered defaultValue="" onDone={done} /><arx.Button label="Next" /></>);
    act(() => input().focus());
    fireEvent.keyDown(input(), { key: "Enter" });
    write("a");
    operate("next", { op: "invoke" });
    act(() => void stage.turnTo(stage.focused() as arx.Control, 0));
    act(() => query("button:not(.arx-field-none)").focus());
    expect(done).not.toHaveBeenCalled();
  });
  it("is taken by drawing: nothing typed, one entered, and another mark", () => {
    const ref = createRef<arx.UnseenFieldHandle>();
    function App(): ReactNode {
      const [kept, setKept] = useState({ entered: false, mark: 1 });
      const [text, setText] = useState("");
      return (
        <arx.UnseenField label="Search" entered={kept.entered} mark={String(kept.mark)} value={text} allowEmpty onChange={setText} ref={ref}
          onDone={(given, from, entered) => {
            if (given !== "refused" && from === String(kept.mark)) {
              setKept({ entered, mark: kept.mark + 1 });
              setText("");
            }
          }} />
      );
    }
    show(<App />, { motion: "none" });
    act(() => input().focus());
    write("refused");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect([ref.current?.value(), ref.current?.entered()]).toEqual(["refused", false]); // It doesn't draw that there is one, which is a no
    backspace(7);
    write("boats");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect([ref.current?.value(), ref.current?.entered()]).toEqual(["", true]);
    tap(query("button.arx-field-none"));
    expect([ref.current?.value(), ref.current?.entered()]).toEqual(["", false]);
  });
  it("is taken by a method as well", () => {
    const ref = createRef<arx.UnseenFieldHandle>();
    show(<arx.UnseenField label="Search" defaultValue="new" defaultEntered={null} ref={ref} />);
    expect(ref.current?.known()).toBe(true);
    act(() => ref.current?.wasTaken("m"));
    expect([ref.current?.value(), ref.current?.entered(), ref.current?.isValid()]).toEqual(["", true, true]);
    act(() => ref.current?.setUnknown());
    expect([ref.current?.known(), ref.current?.whyNot()?.id]).toEqual([false, "not_known"]);
  });
  it("opens the kit's keyboard with nothing in it, and others hear of neither", () => {
    const { stage } = show(<arx.UnseenField label="Search" entered mark="m" />, { motion: "none", keyboard: "arx" });
    act(() => query(".arx-field-box").click());
    expect(query(".arx-typed-text").textContent).toBe("");
    expect(document.querySelector(".arx-typed .arx-eye")).toBeNull();
    expect(stage.registry.list().map((one) => one.id)).toEqual(["back"]);
  });
});

describe("an agent", () => {
  const agentWith = (component: Values) => {
    const agent = new Agent();
    const say = (one: Values, makes = false) =>
      agent.step({ send: { version: "1.0", [makes ? "createSurface" : "updateComponents"]: { surfaceId: "main", ...(makes ? { catalogId: tables.catalogs.arxenal, dataModel: {} } : {}), components: [{ id: "root", ...one }] } } });
    expect(say(component, true).sends).toEqual([]);
    return { say: (value: unknown) => say({ ...component, value }), says: () => agent.stage("main").registry.list()[0], stage: () => agent.stage("main") };
  };
  // What can't be shown at all begins as without a value, as one that is made with it does (305)
  it.each([
    ["Ipv4Field", "10.0.0.1", "10.0.0", "Address: 0.0.0.0"],
    ["TimeField", "06:45", "24:00", "Time: 00:00"],
    ["MacField", "02:00:00:00:00:07", "x", "MAC address: 00:00:00:00:00:00"],
    ["ColorWell", "#3d9bff", "blue", "Color: #000000"],
  ])("a %s that is told what it can't show is made anew", (component, value, wrong, said) => {
    const { say, says } = agentWith({ component, value, onChange: { event: { name: "changed" } } });
    const before = says()?.label;
    say(wrong);
    expect(says()?.label).toBe(said);
    say(value);
    expect(says()?.label).toBe(before);
  });
  it.each([["NoteField", 57, 100000, 60], ["DurationField", 5400, -60, 0]])("and so is a %s", (component, value, wrong, begins) => {
    const { say, says } = agentWith({ component, value, onChange: { event: { name: "changed" } } });
    say(wrong);
    expect(agentWith({ component, value: wrong, onChange: { event: { name: "changed" } } }).says()).toEqual(says());
    expect(begins).toBeTypeOf("number");
  });
  it("what somebody types there stays the same field", () => {
    const { stage } = agentWith({ component: "CodeField", value: { "@path": "/code" } });
    act(() => input().focus());
    const was = stage().focused();
    write("12");
    expect(stage().focused()).toBe(was);
    expect(stage().registry.list()[0]?.label).toBe("Code: 12----");
  });
});

describe("what the ports asked", () => {
  it("the line above the kit's keyboard is called what its field is called", () => {
    const called = (ui: ReactNode): string | undefined => {
      const { stage } = show(ui, { motion: "none", keyboard: "arx" });
      act(() => (document.querySelector<HTMLElement>("[data-part]") ?? query(".arx-field-box")).click());
      const label = stage.registry.list()[0]?.label;
      expect(query(".arx-typed-text").getAttribute("aria-label")).toBe(label?.split(":")[0]);
      cleanup();
      return label;
    };
    expect([<arx.HostField key="a" defaultValue="nas" />, <arx.SearchField key="b" defaultValue="nas" />, <arx.TextField key="c" label="Room" />].map(called)).toEqual(["Host: nas", "Search: nas", "Room: not set"]);
    expect(called(<arx.CodeField />)).toMatch(/^Code: /);
    expect(called(<arx.HexField />)).toMatch(/^Bytes: /);
  });
  it("a prompt is a hint: neither the name nor the value, and nobody else gets it", () => {
    const { stage } = show(<arx.TextField label="Name" placeholder="How you are called" />);
    expect(input().placeholder).toBe("How you are called");
    expect(input().value).toBe("");
    expect(document.getElementById(input().getAttribute("aria-labelledby") ?? "")?.textContent).toBe("Name");
    expect(JSON.stringify(stage.registry)).not.toContain("How you");
  });
  it("a value goes on in the next line after the catalogue's signs", () => {
    const signs = (JSON.parse(readFileSync(join(folder, "metrics.json"), "utf8")) as { rules: { signs: string } }).rules.signs;
    expect(sizes.signs).toBe(signs);
    show(<arx.KeyValues rows={[{ label: "A", value: `a${[...signs].join("a")}a b_c` }]} />);
    expect(document.querySelectorAll("wbr")).toHaveLength(signs.length);
  });
  it("whether names fit is known without a stage, as it is with one", () => {
    const choices = ["Reading", "Films", "Nothing"].map((label) => ({ label }));
    const measure = (texts: readonly string[], face: string) => texts.map((text) => text.length * (face === "small" ? 13 : 15));
    for (const skin of Object.values(arx.skins)) {
      for (const screen of [{ width: 466, height: 466, round: true }, { width: 240, height: 240, round: true }, { width: 390, height: 844 }, { width: 128, height: 64 }]) {
        const { stage, unmount } = show(null, { round: false, ...screen, skin });
        const without = arx.sizedAs({ ...screen, skin });
        expect(without.metrics).toEqual({ ...stage.metrics, animate: without.metrics.animate });
        for (const component of ["segmented", "radio", "tabs", "wheel", "bottom_bar"] as const) {
          for (const width of [90, 150, 230, 300, 0]) {
            const names = component === "wheel" ? { items: choices.map((one) => one.label) } : { choices };
            expect(arx.fits(without, component, names, { width }, measure), `${component} ${width}`).toBe(arx.fits(stage, component, names, { width }, measure));
          }
        }
        unmount();
      }
    }
    expect(document.querySelector(".arx-stage")).toBeNull();
    const before = document.body.innerHTML;
    arx.fits(arx.sizedAs({ skin: arx.skins.paper, width: 466, height: 466 }), "segmented", { choices });
    expect(document.body.innerHTML).toBe(before);
    expect(arx.sizedAs({ skin: arx.skins.paper, width: 466, height: 466, text: 1.5 }).metrics.scale).toBe(1.5);
  });
});
