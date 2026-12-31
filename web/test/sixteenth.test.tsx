// The catalogue's sixteenth round, without its cases of the stage, which are in stage-cases.test.tsx, and without its two programs: says-no.test.tsx and set-is-made.test.tsx
import { act, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { folder } from "../scripts/where.ts";
import * as arx from "../src/index.ts";
import { fitsBy } from "../src/core/fits.ts";
import { show } from "./help.tsx";

interface Fitting {
  component: arx.FitsIn;
  says: string;
  screen: { width: number; height: number; round: boolean };
  skin: arx.SkinId;
  width?: number;
  height?: number;
  options: { label: string; wide: number; icon?: arx.IconName }[];
  fits: boolean;
}
const { cases } = JSON.parse(readFileSync(join(folder, "cases/fits.json"), "utf8")) as { cases: Fitting[] };

describe("whether names fit", () => {
  const stageOf = (one: Pick<Fitting, "screen" | "skin">) => show(null, { ...one.screen, skin: one.skin, motion: "none" }).stage;
  it.each(cases.map((one, i) => [`${i} ${one.component} in ${one.skin}: ${one.says}`, one] as const))("%s", (_, one) => {
    const wide = new Map(one.options.map((option) => [option.label, option.wide]));
    const names = one.component === "wheel" ? { items: one.options.map((option) => option.label) } : { choices: one.options.map(({ label, icon }) => ({ label, icon: icon ?? null })) };
    const room = { width: one.width ?? 0, height: one.height ?? 0 };
    expect(arx.fits(stageOf(one), one.component, names, room, (texts) => texts.map((text) => wide.get(text) ?? Number.NaN))).toBe(one.fits);
  });
  it("there is a case for each of the five", () => {
    expect([...new Set(cases.map((one) => one.component))].sort()).toEqual(["bottom_bar", "radio", "segmented", "tabs", "wheel"]);
    expect(cases).toHaveLength(145);
  });
  it("nothing is made for it, and nothing stays on the page", () => {
    const { stage } = show(null);
    const before = document.body.innerHTML;
    arx.fits(stage, "segmented", { choices: [{ label: "Saw" }] });
    expect(document.body.innerHTML).toBe(before);
    expect(stage.registry.list()).toEqual([]);
  });
  it("a wheel is asked by its function as well, and no further than two hundred", () => {
    const { stage } = show(null);
    const item = vi.fn((i: number) => (i === 3 ? "wide" : ""));
    const measure = (texts: readonly string[]) => texts.map((text) => (text ? 1000 : 0));
    expect(arx.fits(stage, "wheel", { item, count: 100_000 }, {}, measure)).toBe(false);
    expect(item).toHaveBeenCalledTimes(200);
    expect(arx.fits(stage, "wheel", { items: ["", ""] }, {}, measure)).toBe(true);
  });
  it("on a tiny screen a bar with icons has no words", () => {
    const { stage } = show(null, { width: 128, height: 64, round: false });
    const measure = (texts: readonly string[]) => texts.map(() => 1000);
    expect(arx.fits(stage, "bottom_bar", { choices: [{ label: "Somewhere", icon: "star" }] }, {}, measure)).toBe(true);
    expect(arx.fits(stage, "bottom_bar", { choices: [{ label: "Somewhere" }] }, {}, measure)).toBe(false);
  });

  function Mode({ width }: { width: number }): ReactNode {
    const choices = [{ label: "Sine" }, { label: "Triangle" }, { label: "Noise" }];
    return <p data-testid="how">{arx.useFits("segmented", { choices }, { width }) ? "beside each other" : "a row"}</p>;
  }
  const how = () => screen.getByTestId("how").textContent;
  /** How wide a letter is on this page. jsdom lays nothing out. */
  const letters = { wide: 10 };
  const measured = () =>
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return new DOMRect(0, 0, this.parentElement?.className === "arx-probe" ? (this.tagName === "I" ? 1000 : letters.wide * (this.textContent ?? "").length) : 0, 0);
    });
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "fonts");
    letters.wide = 10;
  });

  it("is asked again with other room, on another screen and once a font came", () => {
    const fonts = new EventTarget();
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    measured();
    const app = show(<Mode width={354} />); // 114 for each, and 102 of it for the words: "Triangle" is 80
    expect(how()).toBe("beside each other");
    app.again(<Mode width={240} />);
    expect(how()).toBe("a row");
    app.again(<Mode width={354} />);
    expect(how()).toBe("beside each other");
    letters.wide = 14; // The page has the font now that it was waiting for
    act(() => void fonts.dispatchEvent(new Event("loadingdone")));
    expect(how()).toBe("a row");
    letters.wide = 10;
    act(() => void fonts.dispatchEvent(new Event("loadingdone")));
    expect(how()).toBe("beside each other");
  });
  it("a stage that gets another size draws anew what goes by it", () => {
    measured();
    const inside = <Mode width={280} />; // The same element, so only the hook can have asked again
    const app = show(inside, { width: 466, height: 466 }); // 90 for each, less 12
    expect(how()).toBe("a row");
    app.again(inside, { width: 240, height: 240 }); // 92 for each, less 6
    expect(how()).toBe("beside each other");
  });
  it("on a server it is a guess, and nothing fails", () => {
    const html = renderToString(
      <arx.Stage width={466} height={466}>
        <Mode width={354} />
      </arx.Stage>,
    );
    expect(html).toContain("beside each other");
  });
  it("where nothing is laid out it is a guess as well", () => {
    render(
      <arx.Stage width={466} height={466}>
        <Mode width={100} />
      </arx.Stage>,
    );
    expect(how()).toBe("a row");
  });
  it("a name that is no text of a choice is as wide as nothing", () => {
    const { stage } = show(null);
    expect(fitsBy(stage, "tabs", { choices: [{ id: "a" }, { id: "b" }] }, { width: 64 }, (texts) => texts.map((text) => text.length * 1000))).toBe(true);
    expect(fitsBy(stage, "tabs", { choices: [{ id: "a" }, { id: "b" }] }, { width: 63 }, (texts) => texts.map((text) => text.length * 1000))).toBe(false);
  });
});

it("two callbacks of one act both have what the hand chose", () => {
  const told: unknown[] = [];
  const ref: { current: arx.ColorPickerHandle | null } = { current: null };
  const app = show(<arx.ColorPicker ref={ref} label="Lamp" layout="square" defaultHue={210} defaultLight={50} onChange={(rgb) => (told.push(rgb), ref.current?.setRgba(0x112233ff))} onRgba={(rgba) => void told.push(rgba)} />);
  app.operate("lamp-hue", { op: "set", value: 0 });
  expect(told).toEqual(["#FF0000", 0xff0000ff]);
  expect(ref.current?.rgba()).toBe(0x112233ff);
});
it("black keeps how much colour there was, so what is lighter after it isn't grey", () => {
  const ref: { current: arx.ColorPickerHandle | null } = { current: null };
  show(<arx.ColorPicker ref={ref} label="Lamp" layout="square" defaultHue={210} defaultSaturation={80} defaultLight={50} />);
  const before = ref.current?.rgba();
  act(() => ref.current?.set(210, 0));
  act(() => ref.current?.set(210, 50));
  expect(ref.current?.rgba()).toBe(before);
});
it("a log that keeps more again has what the app still says, and nothing that was cleared", () => {
  const lines = ["a", "b", "c", "d", "e"];
  const ref: { current: arx.LogViewHandle | null } = { current: null };
  const draw = (most: number) => <arx.LogView ref={ref} label="Log" rows={2} most={most} lines={lines} />;
  const count = () => (app.offered("log") as { items: unknown[] }).items.length;
  const app = show(draw(2));
  expect(count()).toBe(2);
  app.again(draw(10));
  expect(count()).toBe(5);
  act(() => ref.current?.clear());
  app.again(draw(20));
  expect(count()).toBe(0);
});
describe("a value given as a whole, by an app that draws what it has", () => {
  it.each([["takes it", true, [["change", "10.0.0.2"], ["done", "10.0.0.2"]]], ["says no", false, [["change", "10.0.0.2"]]]] as const)("%s", (_, takes, wanted) => {
    const told: unknown[] = [];
    function Gateway(): ReactNode {
      const [value, setValue] = useState("10.0.0.1");
      return <arx.Ipv4Field label="Gateway" value={value} onChange={(text) => (told.push(["change", text]), takes && setValue(text))} onDone={(text) => void told.push(["done", text])} />;
    }
    const app = show(<Gateway />);
    expect(app.operate("gateway", { op: "set", option: "10.0.0.2" } as arx.Operation)).toBe("done");
    expect(told).toEqual(wanted);
  });
});

it("how many options a choice takes, and whether it can show that none is chosen", () => {
  const { components } = JSON.parse(readFileSync(join(folder, "shown_as.json"), "utf8")) as { components: Record<string, { kind: string; most?: number; none?: { since: number } }> };
  const choices = Object.entries(components).filter(([, { kind }]) => kind === "choice");
  expect(choices).toHaveLength(5);
  for (const [name, { most, none }] of choices) {
    expect((arx.mostItems as Record<string, number>)[name], name).toBe(most);
    expect((arx.noneSince as Record<string, number>)[name], name).toBe(none?.since);
  }
  expect("wheel" in arx.noneSince).toBe(false);
});

/** What a browser calls an element, by the first of these that says anything. What it holds and what it shows while it is empty are no name. */
function nameOf(one: Element): string {
  const by = one.getAttribute("aria-labelledby")?.split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join(" ").trim();
  return by || (one.getAttribute("aria-label") ?? "").trim();
}

describe("the name of a field", () => {
  const fields: [word: arx.WordId, make: (props: { label?: string }, filled: boolean) => ReactNode][] = [
    ["tags", (own, filled) => <arx.TagField {...own} defaultTags={filled ? ["Rock"] : []} />],
    ["date", (own, filled) => <arx.DateField {...own} defaultValue={filled ? "2026-12-24" : ""} allowEmpty />],
    ["dates", (own, filled) => <arx.DateRange {...own} defaultValue={filled ? "2026-12-24/2026-12-26" : ""} />],
    ["duration", (own, filled) => <arx.DurationField {...own} defaultValue={filled ? 5400 : 0} />],
    ["address", (own, filled) => <arx.Ipv4Field {...own} defaultValue={filled ? "10.0.0.1" : ""} allowEmpty />],
    ["address", (own, filled) => <arx.Ipv6Field {...own} defaultValue={filled ? "fe80::1" : ""} />],
    ["prefix", (own) => <arx.PrefixField {...own} defaultValue={24} />],
    ["mask", (own) => <arx.MaskField {...own} defaultValue="255.255.255.0" />],
    ["network", (own, filled) => <arx.CidrField {...own} defaultValue={filled ? "10.0.0.0/8" : ""} />],
    ["port", (own) => <arx.PortField {...own} defaultValue={8080} />],
    ["mac_address", (own, filled) => <arx.MacField {...own} defaultValue={filled ? "02:00:00:00:00:07" : ""} />],
    ["host", (own, filled) => <arx.HostField {...own} defaultValue={filled ? "nas.home" : ""} />],
    ["color", (own, filled) => <arx.ColorField {...own} defaultValue={filled ? "#336699" : ""} />],
    ["gradient", (own, filled) => <arx.GradientField {...own} defaultValue={filled ? "#336699, #ffffff" : ""} />],
    ["code", (own, filled) => <arx.CodeField {...own} defaultValue={filled ? "471123" : ""} />],
    ["bytes", (own, filled) => <arx.HexField {...own} defaultValue={filled ? "01020304" : ""} />],
    ["note", (own) => <arx.NoteField {...own} defaultValue={61} />],
    ["text", (own, filled) => <arx.TextField {...own} defaultValue={filled ? "Zoe" : ""} />],
    ["text", (own, filled) => <arx.TextField {...own} defaultValue={filled ? "Zoe" : ""} placeholder="Prompt" />],
    ["password", (own, filled) => <arx.SecretField {...own} defaultValue={filled ? "horse" : ""} />],
    ["password", (own, filled) => <arx.SecretField {...own} defaultValue={filled ? "horse" : ""} placeholder="Prompt" />],
    ["search", (own, filled) => <arx.SearchField {...own} defaultValue={filled ? "Zoe" : ""} />],
    ["search", (own, filled) => <arx.SearchField {...own} defaultValue={filled ? "Zoe" : ""} placeholder="Prompt" />],
  ];
  const all = fields.flatMap(([kind, make], i) => ["Living room", ""].flatMap((label) => [false, true].map((filled) => [`${i} ${kind}, ${label ? "with a label" : "without one"}, ${filled ? "with something in it" : "empty"}`, kind, make, label, filled] as const)));

  it.each(all)("%s", (_, kind, make, label, filled) => {
    const { stage } = show(make(label ? { label } : {}, filled));
    const name = label || stage.word(kind);
    for (const one of stage.registry.list()) {
      expect(one.label.startsWith(name), one.label).toBe(true);
      expect(one.label).not.toContain("Prompt");
    }
    const inputs = [...document.querySelectorAll("input")];
    const groups = [...document.querySelectorAll("[role=group]")];
    // One that has several parts is a group with that name, and each part in it says which it is
    expect([...inputs, ...groups].filter((one) => nameOf(one) === name).length, document.body.innerHTML).toBeGreaterThan(0);
    for (const one of [...inputs, ...groups]) {
      expect(nameOf(one), one.outerHTML).not.toBe("");
      expect(nameOf(one)).not.toMatch(/Prompt|Zoe|horse/);
    }
  });
  it("the line above the kit's own keyboard has it as well", () => {
    for (const [field, kind] of [[<arx.SecretField key="a" id="one" />, "password"], [<arx.HostField key="b" id="one" />, "host"]] as const) {
      const app = show(field, { keyboard: "arx" });
      app.turn();
      act(() => app.stage.focused()?.element?.querySelector<HTMLElement>(".arx-field-box")?.click());
      const line = document.querySelector("[role=textbox][aria-readonly]");
      expect(line && nameOf(line)).toBe(app.stage.word(kind));
      app.unmount();
    }
  });
});
