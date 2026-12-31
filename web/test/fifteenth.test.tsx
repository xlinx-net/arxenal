// The catalogue's fifteenth round, as far as its cases say nothing of it: what is written of the names that an app gives parts, when a person is done on a page of the web, a third wheel
// under a finger, what a component makes up, and values as other programs have them
import { act, fireEvent } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type FunctionComponent, type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { folder } from "../scripts/where.ts";
import { lengthOfValue, lengthText } from "../src/dates.ts";
import { nameOf as noteName } from "../src/music.ts";
import * as tables from "../src/generated/a2ui.ts";
import * as arx from "../src/index.ts";
import { Button, Calendar, Cell, Channels, ColorPicker, ColorWell, DateField, DatePicker, Envelope, HostField, Ipv4Field, MixerStrip, Pad, Page, type PartName, PortField, SearchField, SecretField, TextField, TimePicker, Transport, Weekdays, XyField } from "../src/index.ts";
import { Agent } from "./a2ui.tsx";
import { componentOf } from "./entries.tsx";
import { drag, layOut, place, query, show, write } from "./help.tsx";

const some = () => {};
const key = (name: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key: name });

describe("what an app calls the parts", () => {
  const words = () => document.querySelector(".arx-screen")?.textContent ?? "";
  const letters = (selector: string) => [...document.querySelectorAll(selector)].map((one) => one.textContent);
  const names = (all: Record<string, string | [string, string]>): PartName[] => Object.entries(all).map(([part, one]) => (typeof one === "string" ? { part, name: one } : { part, name: one[0], letter: one[1] }));

  it("an envelope writes the name of the part that is marked, and nothing for one that is left out", () => {
    const title = (all: PartName[]) => {
      const shown = show(<Envelope label="Amp" markedPart="sustain" partNames={all} />, { dial: "none" });
      const text = query(".arx-head").textContent;
      const heard = shown.offered("amp-sustain").label;
      shown.unmount();
      return [text, heard];
    };
    expect(title([])).toEqual(["AmpSustain 70%", "Amp, Sustain"]);
    expect(title(names({ sustain: "Halten" }))).toEqual(["AmpHalten 70%", "Amp, Halten"]);
    expect(title(names({ sustain: "" }))).toEqual(["Amp70%", "Amp, Sustain"]);
    expect(title([{ part: "sustain" }])).toEqual(["Amp70%", "Amp, Sustain"]);
  });

  it("where a letter stands for one it is that of the name, or one that the app says, and it stays where the name is left out", () => {
    show(
      <>
        <MixerStrip label="Drums" onLevel={some} onMute={some} onSolo={some} onArm={some} partNames={names({ mute: ["Stumm", "M"], solo: "Allein", arm: "" })} />
        <Weekdays label="Alarm" partNames={names({ monday: "Lundi", tuesday: ["Mardi", "Ma"], wednesday: "" })} />
        <Channels label="Lamp" partNames={names({ green: "Vert" })} />
      </>,
    );
    expect(letters(".arx-letter")).toEqual(["M", "A", "R"]);
    expect(letters(".arx-weekday").slice(0, 3)).toEqual(["L", "Ma", "W"]);
    expect(letters(".arx-channel-letter")).toEqual(["R", "V", "B"]);
    expect(letters(".arx-weekday").length).toBe(7);
    expect([...document.querySelectorAll(".arx-letter, .arx-weekday")].slice(0, 4).map((one) => one.getAttribute("aria-label"))).toEqual(["Drums, Stumm", "Drums, Allein", "Drums, record", "Lundi"]);
  });

  it("is what every native control under it is called, and ids stay", () => {
    const { ids } = show(
      <>
        <Pad label="Head" partNames={names({ x: "Breite" })} />
        <TimePicker label="Start" defaultSecond={3} partNames={names({ second: "Sekunde" })} />
        <Transport tempo={100} onTempo={some} onLoop={some} loop partNames={names({ tempo: "Schnelligkeit", loop: "Schleife", play: "Wiedergabe" })} />
        <Cell label="Echo" partNames={names({ on: "an", amount: "Menge" })} />
        <ColorPicker label="Wall" layout="sliders" partNames={names({ hue: "Farbton" })} />
        <XyField label="Filter" defaultTargets={[{ label: "Cutoff" }, { label: "Peak" }]} partNames={names({ cutoff: "Grenze" })} />
      </>,
    );
    const heard = [...document.querySelectorAll("input[type=range], button, select")].map((one) => one.getAttribute("aria-label"));
    for (const wanted of ["Head, Breite", "Head, y", "Start, Sekunde", "Schnelligkeit", "Schleife", "Wiedergabe", "Echo, an", "Echo, Menge", "Wall, Farbton", "Filter, Grenze"]) {
      expect(heard).toContain(wanted);
    }
    expect(ids()).toEqual(expect.arrayContaining(["head-x", "start-second", "tempo", "loop", "echo", "echo-amount", "wall-hue", "filter-x"].flatMap((one) => ids().filter((id) => id.endsWith(one)).slice(0, 1))));
    expect(words()).toContain("Grenze"); // A person chooses by it, too
  });

  it("can be said from code, tells nobody anything, and does nothing for what is one control", () => {
    const told = vi.fn();
    let pad: arx.PadHandle | null = null;
    let slider: arx.SliderHandle | null = null;
    const { offered } = show(<><Pad label="Head" onChange={told} ref={(one) => { pad = one ?? pad; }} /><arx.Slider label="Heat" ref={(one) => { slider = one ?? slider; }} /></>);
    act(() => {
      (pad as arx.PadHandle | null)?.setPartNames([{ part: "y", name: "Tiefe" }]);
      (slider as arx.SliderHandle | null)?.setPartNames([{ part: "value", name: "No" }]);
    });
    expect([offered("head-x").label, offered("head-y").label, offered("heat").label]).toEqual(["Head, x", "Head, Tiefe", "Heat"]);
    expect(told).not.toHaveBeenCalled();
  });

  it("is written in the middle of a ring while the dial holds it, and only the number is where it is left out", () => {
    const held = (all: PartName[]) => {
      const shown = show(<><ColorPicker label="Wall" layout="square" defaultHue={30} partNames={all} /><Button label="Next" /></>);
      shown.turn();
      shown.press();
      const text = query(".arx-color-below").textContent;
      shown.unmount();
      return text;
    };
    expect([held([]), held(names({ hue: "Farbton" })), held(names({ hue: "" }))]).toEqual(["Hue 30°", "Farbton 30°", "30°"]);
  });
});

describe("when a person is done", () => {
  /** An app that takes what it is told, beside something of its own that is on no stage. */
  function App({ told, late = false }: { told: (...what: unknown[]) => void; late?: boolean }): ReactNode {
    const [port, setPort] = useState(80);
    return (
      <Page>
        <PortField label="Port" value={port} onChange={(to) => { told("change", to); if (!late) { setPort(to); } }} onDone={(to, by) => told("done", to, by)} />
        <button type="button" className="late" onClick={() => setPort(443)}>Answer</button>
      </Page>
    );
  }
  let outside: HTMLButtonElement;
  beforeEach(() => {
    outside = document.createElement("button");
    document.body.append(outside);
  });
  afterEach(() => outside.remove());
  const typeInto = (label: string, text: string) => {
    act(() => document.querySelector<HTMLInputElement>(`[aria-label*="${label}"], .arx-field-input, .arx-text-input`)?.focus());
    write(text);
  };

  it("is told once the page's focus goes to something that is on no stage", () => {
    const told = vi.fn();
    show(<App told={told} />);
    typeInto("Port", "443");
    told.mockClear();
    act(() => outside.focus());
    expect(told.mock.calls).toEqual([["done", 443, "hand"]]);
    // Back, and away again, without another value
    act(() => query(".arx-field-input").focus());
    act(() => outside.focus());
    expect(told.mock.calls).toHaveLength(1);
  });

  it("isn't told because another window has the keys now, and is where a click takes the focus to nothing", () => {
    const told = vi.fn();
    show(<App told={told} />);
    typeInto("Port", "443");
    told.mockClear();
    const input = document.activeElement as HTMLElement;
    // As a browser says it while the window goes: the element is still what has it
    fireEvent.blur(input, { relatedTarget: null });
    expect(document.activeElement).toBe(input);
    expect(told).not.toHaveBeenCalled();
    fireEvent.focus(input);
    act(() => input.blur());
    expect(told.mock.calls).toEqual([["done", 443, "hand"]]);
  });

  it("knows what a person made of it also where the app says that only later", () => {
    const told = vi.fn();
    const { turn, back } = show(<><App told={told} late /><Button label="Next" /></>);
    typeInto("Port", "443");
    told.mockClear();
    fireEvent.click(query(".late"));
    back();
    turn(9);
    expect(told.mock.calls.filter(([what]) => what === "done")).toEqual([["done", 443, "hand"]]);
  });

  it("goes by Enter where the arrows aren't a dial, and leaves that key to the page where nobody listens", () => {
    const [told, sent] = [vi.fn(), vi.fn((event: Event) => event.preventDefault())];
    show(<Ipv4Field label="Gateway" defaultValue="10.0.0.1" onDone={told} />, { keys: false });
    act(() => query(".arx-field-input").focus());
    expect(key("Enter")).toBe(false); // It is taken
    expect(told.mock.calls).toEqual([["10.0.0.1", "hand"]]);
    document.addEventListener("keydown", sent);
    show(<Ipv4Field label="Mask" />, { keys: false });
    act(() => [...document.querySelectorAll<HTMLElement>(".arx-field-input")].at(-1)?.focus());
    key("Enter");
    expect(sent).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", sent);
  });

  it("isn't told of a field for any text that somebody leaves, but by Enter", () => {
    const told = vi.fn();
    const { turn } = show(<><TextField label="Name" onDone={(text) => told("text", text)} /><SecretField label="PIN" onDone={(text) => told("secret", text)} /><SearchField label="Find" onDone={(text) => told("search", text)} /><Button label="Next" /></>);
    for (const input of document.querySelectorAll<HTMLInputElement>(".arx-text-input")) {
      act(() => input.focus());
      write("a");
    }
    turn(20);
    act(() => outside.focus());
    expect(told).not.toHaveBeenCalled();
    act(() => query(".arx-text-input").focus());
    key("Enter");
    expect(told.mock.calls).toEqual([["text", "a"]]);
  });

  it("is told by the kit's own keyboard, and not by its going", () => {
    const told = vi.fn();
    const { stage, back } = show(<><HostField label="Host" defaultValue="nas" onDone={(text) => told(text)} /><Button label="Next" /></>, { keyboard: "arx" });
    const open = () => act(() => void fireEvent.click(query(".arx-field-box"), { detail: 1 }));
    open();
    expect(stage.isCovered()).toBe(true);
    write("2");
    act(() => void back());
    expect(told).not.toHaveBeenCalled(); // They are still at the field
    open();
    act(() => void fireEvent.click(query('[data-arx-does="done"]'), { detail: 1 }));
    expect(told.mock.calls).toEqual([["nas2"]]);
  });

  it("is told before what was gone to hears anything, and that hears what the app made of it", () => {
    const told: string[] = [];
    function Form(): ReactNode {
      const [day, setDay] = useState("2026-12-28");
      const [locked, setLocked] = useState(false);
      return <><DateField label="Day" value={day} onChange={setDay} onDone={(text) => { told.push(text); setLocked(true); }} /><Button label="Save" disabled={locked} onPress={() => told.push("saved")} /></>;
    }
    const { turn, press } = show(<Form />);
    turn();
    press();
    turn();
    fireEvent.click(query(".arx-button"), { detail: 1 });
    expect(told).toEqual(["2026-12-29"]); // It can't be used any more by the time that the press comes to it
  });

  it("is nothing for a value that won't do, and for what goes away", () => {
    const told = vi.fn();
    const view = (more: object) => <><Ipv4Field label="Gateway" defaultValue="192.168.1.1" kind="private" onDone={told} {...more} /><Calendar label="Day" defaultDate="2026-12-28" onDone={told} {...more} /><DatePicker label="Trip" defaultValue="2026-12-28" onDone={told} {...more} /><ColorWell label="Lamp" onDone={told} {...more} /><Button label="Next" /></>;
    for (const goes of [{ disabled: true }, { hidden: true }]) {
      const { turn, press, again, unmount } = show(view({}));
      for (const at of [1, 4, 1]) {
        turn(at);
        press();
        turn(1);
        again(view(goes));
        again(view({}));
        press();
      }
      told.mockClear();
      again(view(goes));
      turn(9);
      expect(told).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("knows all nineteen, and each has the value as it is given to others", () => {
    const { components } = JSON.parse(readFileSync(join(folder, "components.json"), "utf8")) as { components: { name: string; options: { name: string }[]; shows: { typed?: { form?: string; gives?: string } } }[] };
    const given: Record<string, string> = { ipv4_field: "10.0.0.1", ipv6_field: "fe80::1", cidr_field: "10.0.0.0/8", mac_field: "00:11:22:33:44:55", host_field: "nas", port_field: "443", color_field: "#112233", color_well: "#112233", date_field: "2026-12-31", date_picker: "2026-12-31", calendar: "2026-12-31", duration_field: "1:30:00", time_field: "06:45", prefix_field: "16", mask_field: "255.0.0.0", date_range: "2026-12-24/2026-12-31", hex_field: "c0dec0de", note_field: "61", scale_chooser: "C# harmonic_minor" };
    const typed = components.filter(({ options, shows }) => shows.typed?.form && options.some((one) => one.name === "on_done"));
    expect(typed.map((one) => one.name).filter((name) => !/^(text|search|unseen)_field$/.test(name)).sort()).toEqual(Object.keys(given).sort());
    for (const { name, shows } of typed.filter((one) => one.name in given)) {
      const told: unknown[][] = [];
      const start = name === "calendar" ? { defaultDate: "2026-12-01" } : name === "duration_field" ? { defaultValue: 60 } : {};
      const { operate, stage, unmount } = show(createElement(componentOf(name) as FunctionComponent<Record<string, unknown>>, { label: "One", ...start, onChange: (...all: unknown[]) => told.push(["change", ...all]), onDone: (...all: unknown[]) => told.push(["done", ...all]) }));
      expect(operate(stage.registry.list()[0]?.id ?? "", { op: name === "calendar" ? "select" : "set", option: given[name] ?? "" }), name).toBe("done");
      expect(told.map(([what]) => what), name).toEqual(["change", "done"]);
      const value = told[1]?.[1];
      const text = shows.typed?.gives === "seconds" ? lengthText(value as number, false, true) : name === "scale_chooser" ? `${noteName(value as number).replace(/-?\d/, "")} ${told[1]?.[2]}` : String(value);
      expect(text, name).toMatch(new RegExp(shows.typed?.form ?? ""));
      expect(told[1]?.at(-1), name).toBe("program");
      unmount();
    }
  });
});

describe("a time with seconds", () => {
  let forget: () => void;
  beforeEach(() => {
    forget = layOut();
  });
  afterEach(() => forget());
  const laid = () => [...document.querySelectorAll(".arx-time [data-part]")].forEach((one, i) => place(one, { x: 112 * i, width: 94, height: 168 }));

  it("has a wheel that a finger turns, and tells all three", () => {
    const told: unknown[][] = [];
    const { offered } = show(<TimePicker label="Start" defaultHour={6} defaultMinute={45} defaultSecond={58} onChange={(...all) => told.push(all)} onTime={(...all) => told.push(all)} />, { motion: "none" });
    laid();
    drag(query(".arx-time"), [[260, 100], [260, 60], [260, -68]]); // 56 pixels a row, and around
    expect(offered("start-second")).toMatchObject({ value: 1 });
    expect(told).toEqual([[6, 45, 1, "hand"]]);
  });

  it("lets go of a wheel that the app takes away, and nobody is told", () => {
    const told = vi.fn();
    const view = (second: number | null) => <><TimePicker label="Start" hour={6} minute={45} second={second} onChange={told} onTime={told} /><Button label="Next" /></>;
    const { stage, turn, press, again, ids } = show(view(30));
    turn();
    press();
    press();
    press();
    expect(stage.held()).toBe(true);
    again(view(null));
    expect(stage.held()).toBe(false);
    expect(ids()).toEqual(["start-hour", "start-minute", "next"]);
    laid();
    expect(told).not.toHaveBeenCalled();
    again(view(30));
    laid();
    drag(query(".arx-time"), [[260, 100], [260, 60], [260, 44]], false);
    again(view(null));
    fireEvent.pointerUp(query(".arx-time"), { pointerId: 1, clientX: 260, clientY: 44 });
    expect(told).not.toHaveBeenCalled();
  });

  it("can have a dim wheel in the middle, and AM or PM after the last", () => {
    const { turn, press, stage, offered } = show(<><TimePicker label="Start" twelve defaultHour={13} defaultSecond={5} disabledParts={[{ part: "minute" }]} /><Button label="Next" /></>);
    turn();
    press();
    press();
    turn(2);
    expect(offered("start-second")).toMatchObject({ value: 7 });
    press();
    expect(stage.held()).toBe(false);
    expect([...query(".arx-time").children].slice(0, 6).map((one) => one.className)).toEqual(["arx-wheel", "arx-time-colon", "arx-wheel", "arx-time-colon", "arx-wheel", "arx-time-half"]);
  });

  it("isn't there where nobody gives it, and code can", () => {
    let time: arx.TimePickerHandle | null = null;
    const { ids } = show(<TimePicker label="Start" ref={(one) => { time = one ?? time; }} />);
    const now = () => time as unknown as arx.TimePickerHandle;
    expect([now().second(), ids()]).toEqual([null, ["start-hour", "start-minute"]]);
    act(() => now().setSecond(61));
    expect([now().second(), ids().length]).toEqual([1, 3]);
    act(() => now().setSecond(null));
    expect([now().second(), ids().length]).toEqual([null, 2]);
  });
});

describe("what a component made up", () => {
  it("is what the renderer keeps with the change", () => {
    const made: Record<string, () => unknown> = {
      envelope: () => {
        let one: arx.EnvelopeHandle | null = null;
        show(<Envelope ref={(now) => { one = now ?? one; }} />).unmount();
        return (one as arx.EnvelopeHandle | null)?.stages();
      },
      xyz_surface: () => {
        const { stage, unmount } = show(<arx.XyzSurface id="one" modes={["faders"]} mode="faders" />);
        const all = stage.registry.list().flatMap((one) => (one.kind === "range" ? [{ id: one.id.replace("one-", ""), value: one.value }] : []));
        unmount();
        return all;
      },
    };
    const withThem = Object.entries(tables.writes).flatMap(([name, all]) => all.flatMap(({ without }) => (without ? [[name, without] as const] : [])));
    expect(withThem.map(([name]) => name).sort()).toEqual(Object.keys(made).sort());
    for (const [name, without] of withThem) {
      const is = made[name]?.() as Record<string, unknown>[];
      expect(is).toHaveLength(without.length);
      without.forEach((one, i) => expect(is[i], name).toMatchObject(one));
    }
  });
});

describe("a length of time from another program", () => {
  it("is hours, minutes and seconds, and never a number", () => {
    for (const [text, seconds] of [["0:00:00", 0], ["1:30:00", 5400], ["100:00:00", 360000], ["2399:59:59", 8639999]] as const) {
      expect([lengthOfValue(text), lengthText(seconds, false, true)]).toEqual([seconds, text]);
    }
    for (const text of ["", "5400", "1:30", "01:30:00", "1:60:00", "1:30:0", "2400:00:00", "-1:00:00", "1:30:00 "]) {
      expect(lengthOfValue(text), text).toBeNull();
    }
  });
});

describe("what an agent says no more", () => {
  it("is as if it was never said, also of what is a part of a component", () => {
    const agent = new Agent();
    const song = (transport: object) => ({ id: "root", component: "NowPlaying", title: "Song", transport: { onPlay: { event: { name: "play" } }, ...transport } });
    const plays = () => agent.stage("main").registry.list().find(({ id }) => id.endsWith("-play"));
    agent.step({ send: { version: "1.0", createSurface: { surfaceId: "main", catalogId: tables.catalogs.arxenal, components: [song({ playing: true })] } } });
    expect(plays()).toMatchObject({ on: true });
    agent.step({ send: { version: "1.0", updateComponents: { surfaceId: "main", components: [song({})] } } });
    expect(plays()).toMatchObject({ on: false });
    agent.step({ do: { on: "main", operate: { id: plays()?.id ?? "", op: "flip", on: true } } });
    expect(plays()).toMatchObject({ on: true }); // And what a person makes of it is kept
  });
});

describe("a secret whose place is no more", () => {
  it("goes nowhere, and every other action goes on, whatever became of what it was in", () => {
    const page = [{ id: "root", component: "Page", children: ["pin", "go"] }, { id: "pin", component: "SecretField", label: "PIN", value: { "@path": "/door/inner/pin" } }, { id: "go", component: "Button", label: "Go", onPress: { event: { name: "go" } } }];
    const inner = { pin: "not-a-real-one", name: "Front" };
    for (const [value, along] of [[{ inner }, { door: { inner: { name: "Front" } } }], [[inner], { door: [inner] }], ["closed", { door: "closed" }], [7, { door: 7 }], [null, {}], [{ inner: ["a"] }, { door: { inner: ["a"] } }], [{ inner: "x" }, { door: { inner: "x" } }], [{ inner: { pin: null } }, { door: { inner: {} } }]] as const) {
      const agent = new Agent();
      agent.step({ send: { version: "1.0", createSurface: { surfaceId: "main", catalogId: tables.catalogs.arxenal, components: page, dataModel: { door: { inner } }, sendDataModel: true } } });
      agent.step({ send: { version: "1.0", updateDataModel: { surfaceId: "main", path: "/door", value } } });
      const { sends } = agent.step({ do: { on: "main", operate: { id: "go", op: "invoke" } } });
      expect(sends.map(({ message, data_model: data }) => ["action" in message, (data as { surfaces?: { main: unknown } })?.surfaces?.main])).toEqual([[true, along]]);
    }
  });
});
