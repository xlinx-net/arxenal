// What came with the catalogue's third round, where its cases can't say it or only a browser has it
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, screen } from "@testing-library/react";
import { createElement, createRef, type FunctionComponent, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { catalogue } from "../scripts/generate.ts";
import {
  Breadcrumb, Button, CidrField, type CodeFieldHandle, CodeField, ColorField, DateField, DateRange, DurationField, type FieldHandle, GradientField, HexField, HostField, Ipv4Field, type Ipv4FieldHandle, Ipv6Field, MacField, MaskField, NoteField, Page, PortField, PrefixField, Radial, type RadialHandle, Row, SearchField, SecretField, Segmented,
  type SegmentedHandle, Select, type SelectHandle, type Skin, Slider, type SliderHandle, Swatches, type SwatchesHandle, Tabs, TextField, TimeField, Toggle, Transport, UnseenField, Wheel, type WheelHandle,
} from "../src/index.ts";
import { componentOf } from "./entries.tsx";
import { by, query, show, write } from "./help.tsx";
import { folder } from "../scripts/where.ts";

const metrics = JSON.parse(readFileSync(join(folder, "metrics.json"), "utf8")) as { dial: { kinds: Record<string, boolean>; turns_only: boolean } };

const input = () => query(".arx-field input") as HTMLInputElement;
const paste = (text: string, into = input()) => fireEvent.paste(into, { clipboardData: { getData: () => text } });
const aside = () => query(".arx-field-aside").textContent;
/** The same with other options. */
const withMore = (ui: ReactElement, more: object) => createElement(ui.type as FunctionComponent<object>, { ...(ui.props as object), ...more });
const keyOf = (shown: ReturnType<typeof show>) => shown.stage.registry.document().contexts[0]?.key;

describe("what is pasted is taken whole or not at all", () => {
  it.each([
    [<Ipv4Field label="X" defaultValue="1.2.3.4" key="a" />, "1.2.3.4/24", "not_ipv4", "Not an IPv4 address"],
    [<PortField label="X" defaultValue={80} key="b" />, "70000", "not_a_port", "Not a port"],
    [<ColorField label="X" defaultValue="#123456" key="c" />, "red", "not_a_color", "Not a colour"],
  ])("and says why: %#", (ui, text, id, words) => {
    const ref = createRef<FieldHandle & { value(): unknown }>();
    const change = vi.fn();
    show(withMore(ui, { onChange: change, ref }));
    const before = ref.current?.value();
    act(() => input().focus());
    paste(text);
    expect(ref.current?.value()).toBe(before);
    expect(change).not.toHaveBeenCalled();
    expect(ref.current?.refused()).toEqual({ id, words });
    expect(aside()).toBe(words);
    expect(query(".arx-field").dataset.arxWrong).toBe("true");
    // What is in it is as good as before
    expect(ref.current?.isValid()).toBe(true);
    expect(ref.current?.whyNot()).toBeNull();
    expect(input().getAttribute("aria-invalid")).toBeNull();
  });

  it.each([
    [<Ipv4Field label="X" key="a" />, " 10.1.2.3\n", "10.1.2.3"],
    [<Ipv6Field label="X" key="b" />, "2001:DB8::1", "2001:db8::1"],
    [<PrefixField label="X" key="c" />, "/12", 12],
    [<MaskField label="X" key="d" />, "255.255.0.0", "255.255.0.0"],
    [<CidrField label="X" key="e" />, "fd00::/8", "fd00::/8"],
    [<PortField label="X" key="f" />, "8443", 8443],
    [<MacField label="X" key="g" />, "00-1A-2B-3C-4D-5E", "00:1a:2b:3c:4d:5e"],
    [<HostField label="X" key="h" />, " NAS.home ", "nas.home"],
    [<ColorField label="X" key="i" />, "#fa0", "#ffaa00"],
    [<TextField label="X" key="j" />, "Zoë ", "Zoë"],
    [<SecretField label="X" key="k" />, "hunter2", "hunter2"],
    [<SearchField label="X" key="l" />, "room", "room"],
    [<CodeField label="X" key="m" />, "407815", "407815"],
    [<HexField label="X" key="n" />, "de ad be ef", "deadbeef"],
    [<DateField label="X" key="o" />, "28.12.2026", "2026-12-28"],
    [<DateRange label="X" key="p" />, "2026-12-24/2026-12-31", "2026-12-24/2026-12-31"],
    [<DurationField label="X" key="q" />, "1:30:00", 5400],
    [<TimeField label="X" key="t" />, " 6:45", "06:45"],
    [<UnseenField label="X" key="u" />, "harbour", "harbour"],
    [<NoteField label="X" key="s" />, "C#4", 73],
    [<GradientField label="X" key="r" />, "#fff, #ff0000", "#ffffff 0%, #ff0000 100%"],
  ])("a whole one is, once: %#", (ui, text, value) => {
    const ref = createRef<FieldHandle & { value(): unknown }>();
    const change = vi.fn();
    show(withMore(ui, { onChange: change, ref }));
    act(() => input().focus());
    paste(text);
    expect(ref.current?.value()).toBe(value);
    expect(change).toHaveBeenCalledOnce();
    expect(ref.current?.refused()).toBeNull();
  });
  it("those are all kinds of fields, but for tags, which are added", () => {
    expect(catalogue.components.filter((one) => one.also?.includes("field"))).toHaveLength(22);
  });

  it("is forgotten with whatever happens next in the field, and by nothing else", () => {
    const ref = createRef<Ipv4FieldHandle>();
    const ui = (value: string) => <><Ipv4Field label="X" value={value} ref={ref} /><Button label="Ok" /></>;
    const shown = show(ui("1.2.3.4"));
    const refuse = () => {
      act(() => input().focus());
      paste("x");
      expect(ref.current?.refused()?.id).toBe("not_ipv4");
    };
    const forgotten = () => expect(ref.current?.refused()).toBeNull();
    refuse();
    shown.again(ui("1.2.3.4"));
    paste("  ");
    expect(ref.current?.refused()?.id).toBe("not_ipv4"); // Nothing was pasted, and nothing said
    write("7");
    forgotten();
    refuse();
    fireEvent.keyDown(input(), { key: "Backspace" });
    forgotten();
    refuse();
    shown.turn();
    forgotten();
    refuse();
    shown.again(ui("5.6.7.8"));
    forgotten();
    refuse();
    act(() => shown.stage.turnTo(shown.stage.focused() as never, 2));
    forgotten();
    refuse();
    act(() => screen.getByRole("button", { name: "Ok" }).focus());
    forgotten();
  });

  it("goes in where the caret is in a text, in place of what is selected, and isn't cut off", () => {
    const change = vi.fn();
    show(<TextField label="X" defaultValue="Ada B" maxLength={8} onChange={change} />);
    act(() => input().focus());
    input().setSelectionRange(1, 3);
    paste("nn");
    expect(input().value).toBe("Ann B");
    expect([input().selectionStart, input().selectionEnd]).toEqual([3, 3]);
    paste("abcdefgh");
    expect(input().value).toBe("Ann B");
    expect(aside()).toBe("Too long");
    expect(change).toHaveBeenCalledExactlyOnceWith("Ann B", by);
    write("a");
    expect(aside()).toBe("");
  });
  it("lets the browser put it into a text where it can, so that it can take it back", () => {
    const change = vi.fn();
    const put = vi.fn((_: string, __: boolean, text: string) => {
      fireEvent.change(input(), { target: { value: `Ada${text}` } });
      return true;
    });
    Object.assign(document, { execCommand: put });
    try {
      show(<TextField label="X" defaultValue="Ada" onChange={change} />);
      act(() => input().focus());
      input().setSelectionRange(3, 3);
      paste(" B ");
      expect(put).toHaveBeenCalledExactlyOnceWith("insertText", false, "B");
      expect(change).toHaveBeenCalledExactlyOnceWith("AdaB", by);
    } finally {
      Reflect.deleteProperty(document, "execCommand");
    }
  });

  it("is the same for what is dropped, and for what a keyboard puts in at once", () => {
    const ref = createRef<Ipv4FieldHandle>();
    show(<Ipv4Field label="X" defaultValue="1.2.3.4" ref={ref} />);
    fireEvent.drop(input(), { dataTransfer: { getData: () => "10.0.0.1/8" } });
    expect([ref.current?.value(), ref.current?.refused()?.id]).toEqual(["1.2.3.4", "not_ipv4"]);
    fireEvent.drop(input(), { dataTransfer: { getData: () => "10.0.0.1" } });
    expect(ref.current?.value()).toBe("10.0.0.1");
    fireEvent(input(), new InputEvent("input", { bubbles: true, data: "1.1.1.1/24", inputType: "insertText" }));
    expect([ref.current?.value(), ref.current?.refused()?.id]).toEqual(["10.0.0.1", "not_ipv4"]);
    fireEvent(input(), new InputEvent("input", { bubbles: true, inputType: "historyUndo" }));
    expect(ref.current?.value()).toBe("10.0.0.1");
  });
  it("a code that a browser fills in is one too", () => {
    const code = createRef<CodeFieldHandle>();
    show(<CodeField label="X" digits={4} defaultValue="12" ref={code} />);
    fireEvent.input(input(), { target: { value: "98" } });
    expect([code.current?.entered(), code.current?.refused()?.id]).toEqual(["12", "incomplete"]);
  });
});

describe("a space in a field of parts", () => {
  it("goes on while somebody types, and is a press otherwise", () => {
    const shown = show(<><Ipv4Field label="X" defaultValue="1.2.3.4" /><Button label="Ok" /></>);
    act(() => input().focus());
    expect(shown.stage.held()).toBe(true);
    write("192 168 7 ");
    expect(shown.offered("x").label).toBe("X: 192.168.7.4");
    expect([shown.stage.focusedStop(), shown.stage.held()]).toEqual([3, true]);
    write(" ");
    expect(shown.stage.held()).toBe(false);
  });
});

describe("what a form says", () => {
  const values = catalogue.components.filter((one) => one.also?.includes("value")).map((one) => one.name);
  /** With something to choose from, and as a switch. */
  const more: Record<string, object> = {
    segmented: { choices: [{ label: "A" }] },
    radio: { choices: [{ label: "A" }] },
    select: { choices: [{ label: "A" }] },
    wheel: { items: ["A"] },
    row: { trailing: "switch" },
    swatches: { colors: [{ color: "#ff0000" }] },
    tree: { nodes: [{ label: "A" }] },
    transfer_list: { items: [{ label: "A" }], defaultChosen: ["a"] },
    combo_box: { choices: [{ label: "A" }] },
    reorder_list: { items: [{ label: "A" }] },
    cell_grid: { rows: [{ label: "A" }], columns: [{ label: "B" }] },
    waveform: { defaultStart: 0, defaultEnd: 100 },
  };
  /** What says it to others: of two lists the one with what is chosen. */
  const says = (shown: ReturnType<typeof show>) => shown.stage.registry.list().find((one) => !one.id.endsWith("-available"));
  it("is for 37 components", () => {
    expect(values).toHaveLength(37);
  });
  it.each(values)("%s has a dot and a line below, tied to it, and takes both back", (name) => {
    const ref = createRef<SliderHandle>();
    const ui = (said: object) => <Page>{createElement(componentOf(name), { id: "x", label: "X", ...more[name], ...said, ref })}</Page>;
    const shown = show(ui({}));
    expect(document.querySelector(".arx-changed, .arx-now")).toBeNull();
    const own = ref.current?.obj();
    shown.again(ui({ changed: true, now: "elsewhere" }));
    expect(ref.current?.obj()).toBe(own); // Nothing is made again, so nothing loses the focus
    expect(own?.contains(screen.getByRole("img", { name: "Changed" }))).toBe(true);
    const line = query(".arx-now");
    expect(line.textContent).toBe("Is elsewhere now");
    expect(own?.nextElementSibling).toBe(line);
    const described = [own, ...(own?.querySelectorAll("*") ?? [])].filter((one) => one?.getAttribute("aria-describedby") === line.id);
    expect(described.length).toBeGreaterThan(0);
    expect(says(shown)).toMatchObject({ changed: true, now: "elsewhere" });
    // Only the whole, but where two ranges are the value together
    const all = shown.stage.registry.list();
    expect(all.filter((one) => one.changed)).toHaveLength(["range_slider", "time_picker", "color_picker", "channels", "pad", "weekdays", "cell", "cell_grid", "envelope", "waveform", "step_sequencer"].includes(name) ? all.length : name === "xy_field" ? 2 : 1);
    act(() => ref.current?.setNow("there"));
    expect(query(".arx-now").textContent).toBe("Is there now");
    act(() => ref.current?.setNow(""));
    act(() => ref.current?.setChanged(false));
    expect(document.querySelector(".arx-changed, .arx-now")).toBeNull();
    expect(says(shown)).not.toHaveProperty("changed");
  });
  it("goes with what is hidden", () => {
    show(<Slider label="X" now="1" hidden />);
    expect(query(".arx-now").hidden).toBe(true);
  });
  it("stays when a person changes it", () => {
    const shown = show(<Toggle label="Pump" changed now="off" />);
    shown.operate("pump", { op: "flip", on: true });
    expect(shown.offered("pump")).toMatchObject({ on: true, changed: true, now: "off" });
  });
});

describe("other choices, from code", () => {
  it("are as if the app had drawn them", () => {
    const [some, select, wheel, radial, colors] = [createRef<SegmentedHandle>(), createRef<SelectHandle>(), createRef<WheelHandle>(), createRef<RadialHandle>(), createRef<SwatchesHandle>()];
    const ui = (
      <>
        <Segmented label="Size" choices={[{ label: "S" }, { label: "M" }]} defaultChosen={1} ref={some} />
        <Select label="Theme" choices={[{ label: "Slate" }, { label: "Sand" }]} defaultChosen={1} ref={select} />
        <Wheel label="Brew" items={["Filter", "Lungo"]} defaultChosen={1} ref={wheel} />
        <Radial label="Fan" size={200} items={[{ label: "Off" }, { label: "On" }]} ref={radial} />
        <Swatches label="Accent" colors={[{ color: "#ff0000" }, { color: "#00ff00" }]} defaultValue="#00ff00" ref={colors} />
      </>
    );
    const shown = show(ui);
    const first = keyOf(shown);
    act(() => some.current?.setChoices([{ label: "XS" }, { label: "S" }, { label: "M" }]));
    act(() => select.current?.setChoices([{ label: "Moss" }, { label: "Slate" }, { label: "Sand" }]));
    act(() => wheel.current?.setItems(["Mocha", "Filter", "Lungo"]));
    act(() => colors.current?.setColors([{ color: "#0000ff" }, { color: "#ff0000" }, { color: "#00ff00" }]));
    expect([some.current?.chosen(), select.current?.chosen(), wheel.current?.chosen(), colors.current?.value()]).toEqual([2, 2, 2, "#00ff00"]);
    expect(keyOf(shown)).toBe(first);
    act(() => shown.stage.focus(radial.current as never, 1));
    act(() => radial.current?.setItems([{ label: "Auto" }, { label: "Off" }, { label: "On" }]));
    expect(shown.stage.focusedStop()).toBe(2);
    shown.again(ui); // The app draws what it had, and says nothing new with that
    expect([some.current?.chosen(), some.current?.choices().length]).toEqual([2, 3]);
    act(() => some.current?.setChoices([{ label: "XS" }]));
    act(() => select.current?.setChoices([{ label: "Moss" }]));
    act(() => colors.current?.setColors([{ color: "#0000ff" }]));
    expect([some.current?.chosen(), select.current?.chosen(), colors.current?.value()]).toEqual([-1, -1, ""]);
    expect(keyOf(shown)).toBe(first);
    act(() => wheel.current?.setItems(["Mocha"]));
    expect(wheel.current?.chosen()).toBe(0);
    expect(keyOf(shown)).not.toBe(first); // Something else is in its middle, though the dial isn't on it
  });
  it("what was said to be chosen before there were any counts, also when that is said from code", () => {
    const [some, select, wheel, colors] = [createRef<SegmentedHandle>(), createRef<SelectHandle>(), createRef<WheelHandle>(), createRef<SwatchesHandle>()];
    show(<><Tabs label="View" choices={[]} defaultChosen={9} ref={some} /><Select label="Theme" choices={[]} ref={select} /><Wheel label="Brew" ref={wheel} /><Swatches defaultValue="#ff0000" ref={colors} /></>);
    act(() => select.current?.choose(1));
    act(() => wheel.current?.choose(1));
    const choices = [{ label: "A" }, { label: "B" }];
    act(() => some.current?.setChoices(choices));
    act(() => select.current?.setChoices(choices));
    act(() => wheel.current?.setItems(["A", "B"]));
    act(() => colors.current?.setColors([{ color: "#ff0000" }]));
    expect([some.current?.chosen(), select.current?.chosen(), wheel.current?.chosen(), colors.current?.value()]).toEqual([-1, 1, 1, "#ff0000"]);
    act(() => some.current?.setChoices(Array.from({ length: 12 }, (_, i) => ({ label: `${i}` }))));
    expect(some.current?.chosen()).toBe(-1); // That was about the first ones
  });
  it("a wheel whose value the app takes away has another key, also if it says which one is chosen", () => {
    const ui = (items: string[], chosen: number) => <Wheel label="Brew" items={items} chosen={chosen} onChange={() => {}} />;
    const shown = show(ui(["Filter", "Lungo"], 1));
    const first = keyOf(shown);
    shown.again(ui(["Mocha", "Filter", "Lungo"], 2));
    expect(keyOf(shown)).toBe(first);
    shown.again(ui(["Mocha", "Filter", "Lungo"], 0));
    expect(keyOf(shown)).toBe(first); // Its value is still there
    shown.again(ui(["Filter", "Lungo"], 0));
    expect(keyOf(shown)).not.toBe(first);
  });
  it("the page's own focus stays with the dial when its button goes", () => {
    const ui = (labels: string[]) => <><Segmented label="Size" choices={labels.map((label) => ({ label }))} /><Button label="Ok" /></>;
    const shown = show(ui(["S", "M", "L"]));
    act(() => screen.getByRole("radio", { name: "L" }).focus());
    expect(shown.stage.focusedStop()).toBe(2);
    shown.again(ui(["S", "M"]));
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "M" }));
    act(() => (document.activeElement as HTMLElement).blur());
    shown.again(ui(["S"]));
    expect(document.activeElement).toBe(document.body); // It isn't taken from elsewhere
  });
  it("a button of a player that goes leaves the dial at its number", () => {
    const ui = (next: boolean) => <Transport onPrevious={() => {}} onNext={next ? () => {} : null} />;
    const shown = show(ui(true));
    shown.turn(3);
    shown.turn(2);
    const before = keyOf(shown);
    shown.again(ui(false));
    expect([shown.stage.focused()?.id(), shown.stage.focusedStop()]).toEqual(["player", 1]);
    expect(keyOf(shown)).not.toBe(before);
  });
  it("a breadcrumb takes another path", () => {
    const where = createRef<SegmentedHandle>();
    const shown = show(<Breadcrumb label="Where" path={[{ label: "Home" }, { label: "Jazz" }]} ref={where as never} />);
    act(() => where.current?.setChoices([{ label: "Home" }, { label: "Jazz" }, { label: "Live" }]));
    shown.turn();
    shown.turn(5);
    expect(shown.stage.focusedStop()).toBe(1);
  });
});

describe("the dial", () => {
  it.each(Object.entries(metrics.dial.kinds))("%s only turns: %s", (kind, turns) => {
    const shown = show(<Row label="X" />, { dial: kind as "knob" });
    expect(shown.stage.dialTurnsOnly).toBe(turns);
    shown.again(<Row label="X" />, { dial: kind as "knob", dialTurnsOnly: !turns });
    expect(shown.stage.dialTurnsOnly).toBe(kind !== "none" && !turns); // What isn't there doesn't turn
  });
  it("can be pressed if nobody says of which kind it is", () => {
    expect(show(null).stage.dialTurnsOnly).toBe(metrics.dial.turns_only);
  });
});

describe("the stylesheet", () => {
  const read = (name: string) => readFileSync(join(import.meta.dirname, "../src", name), "utf8");
  it("mixes no colours, as the catalogue has all of them", () => {
    for (const name of ["styles.css", "generated/base.css", "generated/skins/graphite.css", "core/theme.ts"]) {
      expect(read(name)).not.toContain("color-mix");
    }
  });
  it("only uses properties that something sets", () => {
    const [styles, skins] = [read("styles.css"), read("generated/base.css") + read("generated/skins/graphite.css")];
    const set = new Set([...(styles + skins).matchAll(/(--(?:arx|tone)-[a-z0-9-]+):/g)].map((one) => one[1]));
    const stage = ["scale", "column", "screen-width", "screen-height", "tiny-row", "inset-top", "inset-bottom"].map((name) => `--arx-${name}`);
    const used = [...(styles + skins).matchAll(/var\((--(?:arx|tone)-[a-z0-9-]+)\)/g)].map((one) => one[1] ?? "");
    expect(used.filter((name) => !set.has(name) && !stage.includes(name))).toEqual([]);
  });
  it("draws icons as wide as the catalogue says", () => {
    const { wide } = JSON.parse(readFileSync(join(folder, "icons.json"), "utf8")) as { wide: number };
    expect(read("generated/base.css")).toContain(`--arx-icon-wide: ${wide}px;`);
  });
});

it("a stage's words don't change what is there", () => {
  const ref = createRef<SliderHandle>();
  const shown = show(<Slider label="X" defaultValue={3} ref={ref} />);
  act(() => ref.current?.setValue(5));
  shown.again(<Slider label="X" defaultValue={3} ref={ref} />, { words: { back: "Zurück" } });
  expect(ref.current?.value()).toBe(5);
});

describe("a skin of one's own", () => {
  const skinsIn = (path: string) => (JSON.parse(readFileSync(path, "utf8")) as { skins?: Skin[] }).skins ?? [];
  // What arxenal-skin made of a seed, if the catalogue has one, and those that are made in the same way
  const examples = join(folder, "seeds/examples");
  const made = existsSync(examples) ? readdirSync(examples).filter((name) => name.endsWith(".json")).flatMap((name) => skinsIn(join(examples, name))) : [];
  const all = [...skinsIn(join(folder, "skins.json")), ...made];

  it.each(all.map((skin) => [skin.id, skin] as const))("%s goes from its file into a stage", (_, skin) => {
    const mine = { ...skin, id: "mine" };
    const shown = show(<Page><Toggle label="X" defaultOn changed now="off" /><Button label="Ok" primary /></Page>, { skin: mine });
    const stage = query(".arx-stage");
    expect(shown.stage.skin).toBe(mine);
    expect([stage.dataset.arxSkin, stage.dataset.arxSurface]).toEqual(["mine", skin.surface]);
    expect(stage.style.getPropertyValue("--arx-background")).toBe(skin.colors.background.color);
    // All that the stylesheet has for a skin of the kit
    const names = [...readFileSync(join(import.meta.dirname, "../src/generated/skins/graphite.css"), "utf8").matchAll(/\[data-arx-skin="graphite"\] \{([^}]*)\}/g)].flatMap((one) => [...(one[1] ?? "").matchAll(/(--[a-z0-9-]+):/g)].map((name) => name[1] ?? ""));
    expect(names.length).toBeGreaterThan(400);
    expect(names.filter((name) => !stage.style.getPropertyValue(name))).toEqual([]);
  });
});
