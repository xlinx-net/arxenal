// What the thirteenth round brought that no case of the catalogue has as such: every part that can be dragged under an app that answers late, parts that can't be changed under a
// finger, and a stage that is a part of a page
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, fireEvent } from "@testing-library/react";
import { createElement, type ReactNode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AlphaSlider, Button, Card, CardPile, Cell, CellGrid, Channels, ColorPicker, Dial, Envelope, Fader, GradientField, Keys, LineChart, MixerStrip, NowPlaying, Pad, PianoRoll, RangeSlider, Reading,
  ReorderList, Slider, StepSequencer, TimePicker, Toggle, Transport, Waveform, Weekdays, Wheel, XyField, XyzSurface,
} from "../src/index.ts";
import { folder } from "../scripts/where.ts";
import { sizes } from "../src/generated/metrics.ts";
import { drag, lastTo, place, query, show, tap, toldTo } from "./help.tsx";

afterEach(cleanup);

interface PartOfPage {
  for: string;
  width: number;
  height: number;
  round: boolean;
  scale: number;
  tiny: boolean;
  column: number;
  control: { medium: number };
  of: { width: number; height: number };
}
const metrics = JSON.parse(readFileSync(join(folder, "metrics.json"), "utf8")) as { parts_of_pages: PartOfPage[] };

const at = (x: number, y: number) => ({ clientX: x, clientY: y, pointerId: 1, button: 0 });
/** The app says something from code. */
const say = (how: () => void) => act(how);

interface Drag {
  /** The component, keeping its value itself, with `ref`, and what it tells. */
  draw: (ref: (model: never) => void, told: (...what: unknown[]) => void) => ReactNode;
  /** What a finger goes on, and through which points. The last one but one is where it is when the app speaks. */
  on: string;
  boxes: Readonly<Record<string, { x?: number; y?: number; width: number; height: number }>>;
  through: [number, number][];
  /** Another place, for what is told after the app spoke. */
  then: [number, number];
  /** The app says another value, and then what the component has. */
  say: (model: never) => void;
  /** What it is, for whoever asks. */
  is: (model: never) => unknown;
  /** What it is once what the app said is so. */
  said: unknown;
  /** The same after a finger that told something as it went up, which is newer. */
  ends?: unknown;
}
/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;
const made = (component: Any, props: object, callback = "onChange"): Drag["draw"] => (ref, told) => createElement(component, { ...props, ref, [callback]: told });
const rail = { width: 300, height: 12 };
const dragged: Record<string, Drag> = {
  slider: { draw: made(Slider, { label: "A", defaultValue: 10 }), on: ".arx-slider", boxes: { ".arx-track": rail }, through: [[30, 5], [60, 5], [120, 5]], then: [150, 5], say: (one: Any) => one.setValue(7), is: (one: Any) => one.value(), said: 7 },
  fader: { draw: made(Fader, { label: "A", defaultValue: 10 }), on: ".arx-fader", boxes: { ".arx-track": { width: 12, height: 240 } }, through: [[6, 216], [6, 180], [6, 120]], then: [6, 60], say: (one: Any) => one.setValue(7), is: (one: Any) => one.value(), said: 7 },
  dial: { draw: made(Dial, { label: "A", defaultValue: 50 }), on: ".arx-dial", boxes: { ".arx-dial": { width: 200, height: 200 } }, through: [[100, 6], [130, 10], [160, 28]], then: [180, 45], say: (one: Any) => one.setValue(7), is: (one: Any) => one.value(), said: 7 },
  "endless dial": { draw: made(Dial, { label: "A", defaultValue: 50, endless: true }), on: ".arx-dial", boxes: { ".arx-dial": { width: 200, height: 200 } }, through: [[100, 20], [130, 25], [160, 40]], then: [180, 60], say: (one: Any) => one.setValue(7), is: (one: Any) => one.value(), said: 7 },
  "range slider": { draw: made(RangeSlider, { label: "A", defaultLow: 10, defaultHigh: 90 }), on: ".arx-slider", boxes: { ".arx-track": rail }, through: [[30, 5], [60, 5], [120, 5]], then: [150, 5], say: (one: Any) => one.set(5, 90), is: (one: Any) => one.low(), said: 5 },
  pad: { draw: made(Pad, { label: "A" }), on: ".arx-pad-surface", boxes: { ".arx-pad-surface": { width: 300, height: 300 } }, through: [[150, 150], [170, 150], [200, 100]], then: [220, 90], say: (one: Any) => one.set(-9, -8), is: (one: Any) => [one.x(), one.y()], said: [-9, -8] },
  "xy field": { draw: made(XyField, { label: "A", defaultTargets: [{ id: "a", value: 20 }, { id: "b", value: 30 }], defaultX: "a", defaultY: "b" }), on: ".arx-xy-surface", boxes: { ".arx-xy-surface": { width: 300, height: 300 } }, through: [[150, 150], [170, 150], [200, 100]], then: [220, 90], say: (one: Any) => { one.set("a", 1); one.set("b", 2); }, is: (one: Any) => [one.value("a"), one.value("b")], said: [1, 2] },
  envelope: { draw: made(Envelope, { label: "A", defaultStages: [{ id: "attack", place: 0.5, level: 1, fixed: true }, { id: "sustain", level: 0.5 }, { id: "release", place: 0.5, level: 0, fixed: true }] }), on: ".arx-envelope", boxes: { ".arx-envelope-in": { width: 300, height: 100 } }, through: [[150, 50], [150, 40], [150, 30]], then: [150, 20], say: (one: Any) => one.set("sustain", null, 0.1), is: (one: Any) => one.stages()[1].level, said: 0.1 },
  waveform: { draw: made(Waveform, { label: "A", defaultStart: 10, defaultEnd: 90 }), on: ".arx-waveform", boxes: { ".arx-wave": { width: 300, height: 100 } }, through: [[30, 50], [60, 50], [120, 50]], then: [150, 50], say: (one: Any) => one.setMark("start", 5), is: (one: Any) => one.mark("start"), said: 5 },
  "alpha slider": { draw: made(AlphaSlider, { label: "A", defaultValue: 10 }), on: ".arx-tracks", boxes: { "[data-row]": { width: 300, height: 30 }, "[data-band]": { width: 300, height: 30 } }, through: [[30, 15], [60, 15], [120, 15]], then: [150, 15], say: (one: Any) => one.setValue(7), is: (one: Any) => one.value(), said: 7 },
  channels: { draw: made(Channels, { label: "A", defaultValue: "#100000" }), on: ".arx-tracks", boxes: { "[data-row='0']": { width: 300, height: 30 }, "[data-band='0']": { width: 300, height: 30 } }, through: [[30, 15], [60, 15], [120, 15]], then: [150, 15], say: (one: Any) => one.setValue("#070000"), is: (one: Any) => one.value(), said: "#070000" },
  "colour picker": { draw: made(ColorPicker, { label: "A", layout: "sliders", defaultHue: 100, defaultLight: 50 }), on: ".arx-color", boxes: { "[data-row='0']": { width: 300, height: 30 }, "[data-band='0']": { width: 300, height: 30 } }, through: [[30, 15], [60, 15], [120, 15]], then: [150, 15], say: (one: Any) => one.set(7, 50), is: (one: Any) => one.hue(), said: 7 },
  "wheel of a time": { draw: made(TimePicker, { label: "A", defaultHour: 7, defaultMinute: 30 }), on: ".arx-time", boxes: { "[data-part='1']": { x: 120, width: 94, height: 150 } }, through: [[40, 90], [40, 60], [40, 40]], then: [40, 10], say: (one: Any) => one.set(20, 30), is: (one: Any) => one.hour(), said: 20, ends: 8 },
  wheel: { draw: made(Wheel, { label: "A", items: ["a", "b", "c", "d", "e"], defaultChosen: 1 }), on: ".arx-wheel", boxes: {}, through: [[40, 90], [40, 85], [40, 80]], then: [40, 10], say: (one: Any) => one.choose(4), is: (one: Any) => one.chosen(), said: 4 },
  "where a song is": { draw: made(NowPlaying, { title: "A", seconds: 200, defaultAt: 20 }, "onSeek"), on: ".arx-playing", boxes: { ".arx-track": { width: 400, height: 12 } }, through: [[40, 5], [60, 5], [80, 5]], then: [100, 5], say: (one: Any) => one.setAt(23), is: (one: Any) => one.position(), said: 23 },
  chart: { draw: made(LineChart, { label: "A", points: [1, 2, 3, 4, 5].map((value) => ({ value })) }), on: ".arx-chart", boxes: { ".arx-chart-in": { width: 400, height: 100 } }, through: [[400, 50], [300, 50], [200, 50]], then: [100, 50], say: (one: Any) => one.show(4), is: (one: Any) => one.point(), said: 4 },
  gradient: { draw: made(GradientField, { label: "A", defaultValue: "#000000 0%, #ffffff 100%" }), on: ".arx-field-box", boxes: { ".arx-handle": { x: 0, y: 0, width: 30, height: 30 }, ".arx-gradient-way": { width: 300, height: 30 } }, through: [[10, 10], [30, 10], [60, 10]], then: [90, 10], say: (one: Any) => one.setValue("#000000 1%, #ffffff 100%"), is: (one: Any) => Math.round(one.colors()[0].at * 100), said: 1 },
  "list in an order": { draw: made(ReorderList, { label: "A", defaultItems: ["a", "b", "c"].map((label) => ({ label })) }), on: ".arx-order", boxes: {}, through: [[290, 10], [290, 40], [290, 60]], then: [290, 110], say: (one: Any) => one.setItems([{ label: "c" }, { label: "b" }, { label: "a" }]), is: (one: Any) => one.order().join(""), said: "cba" },
};

describe("a finger is ahead of an app that answers late", () => {
  const begin = ({ draw, on, boxes, through }: Drag) => {
    let model = null as never;
    const told = vi.fn();
    const shown = show(draw((one) => { model = one ?? model; }, told), { round: false, height: 600 });
    for (const [selector, box] of Object.entries(boxes)) {
      place(document.querySelector(selector), box);
    }
    if (on === ".arx-order") {
      ["a", "b", "c"].forEach((_, i) => place((model as Any).stopElement(i), { y: 50 * i, width: 300, height: 50 }));
    }
    drag(query(on), through, false);
    return { shown, told, model, on: query(on) };
  };
  it.each(Object.entries(dragged))("%s: what the app says waits until it is up, and only the last of it counts", (_, one) => {
    const { model, on } = begin(one);
    const now = one.is(model);
    expect(now).not.toEqual(one.said);
    say(() => one.say(model));
    expect(one.is(model)).toEqual(now);
    const [x, y] = one.through.at(-1) ?? [0, 0];
    fireEvent.pointerUp(on, at(x, y));
    expect(one.is(model)).toEqual(one.ends ?? one.said);
  });
  it.each(Object.entries(dragged).filter(([name]) => !/wheel/.test(name)))("%s: what it said before it was told something newer is dropped", (_, one) => {
    const { model, on, told } = begin(one);
    say(() => one.say(model));
    fireEvent.pointerMove(on, at(...one.then));
    const now = one.is(model);
    expect(told).toHaveBeenCalled();
    fireEvent.pointerUp(on, at(...one.then));
    expect(one.is(model)).toEqual(now);
    expect(now).not.toEqual(one.said);
  });
  it.each(Object.entries(dragged))("%s: it is so at once when nobody has it", (_, one) => {
    let model = null as never;
    show(one.draw((is) => { model = is ?? model; }, () => {}), { round: false, height: 600 });
    say(() => one.say(model));
    expect(one.is(model)).toEqual(one.said);
  });

  it("a finger that is down and has moved nothing has nothing", () => {
    let model = null as Any;
    show(<Slider label="A" defaultValue={10} ref={(one) => { model = one ?? model; }} />);
    fireEvent.pointerDown(query(".arx-slider"), at(30, 5));
    say(() => model.setValue(70));
    expect(model.value()).toBe(70);
  });
  it("what waits is so when the finger is taken away, and when the control goes under something", () => {
    const told = vi.fn();
    let model = null as Any;
    const shown = show(<Slider label="A" defaultValue={10} onChange={told} ref={(one) => { model = one ?? model; }} />);
    place(query(".arx-track"), rail);
    drag(query(".arx-slider"), [[30, 5], [150, 5]], false);
    say(() => model.setValue(7));
    fireEvent.pointerCancel(query(".arx-slider"), at(150, 5));
    expect(model.value()).toBe(7);
    drag(query(".arx-slider"), [[30, 5], [150, 5]], false);
    say(() => model.setValue(8));
    shown.again(<Slider label="A" defaultValue={10} hidden onChange={told} ref={(one) => { model = one ?? model; }} />);
    expect(model.value()).toBe(8);
  });
  it("an app that says all the time what it is goes back there if it didn't agree", () => {
    function Stubborn() {
      return <Slider label="A" value={20} onChange={() => {}} />;
    }
    const shown = show(<Stubborn />);
    place(query(".arx-track"), rail);
    const slider = query(".arx-slider");
    drag(slider, [[60, 5], [150, 5], [210, 5]], false);
    expect(shown.offered("a")).toMatchObject({ value: 70 });
    fireEvent.pointerUp(slider, at(210, 5));
    expect(shown.offered("a")).toMatchObject({ value: 20 });
  });
  it("a strip writes the level that the finger is at, and then what the app says", () => {
    let model = null as Any;
    const shown = show(<MixerStrip label="A" defaultLevel={0} onLevel={() => {}} ref={(one) => { model = one ?? model; }} />);
    place(query(".arx-track"), { width: 12, height: 240 });
    const fader = query(".arx-fader");
    drag(fader, [[6, 48], [6, 60], [6, 120]], false);
    const under = shown.offered("a-level");
    const text = query(".arx-strip-value").textContent;
    say(() => model.setLevel(-30));
    expect(shown.offered("a-level")).toMatchObject({ value: under.kind === "range" ? under.value : null });
    expect(query(".arx-strip-value").textContent).toBe(text);
    fireEvent.pointerUp(fader, at(6, 120));
    expect(shown.offered("a-level")).toMatchObject({ value: -30 });
    expect(query(".arx-strip-value").textContent).toContain("30");
  });
  it("a pad that is gone while a hand turns it doesn't keep what the app says of the one that comes back", () => {
    const ui = (rows: string[]) => <CellGrid label="A" id="a" rows={rows.map((id) => ({ id }))} columns={[{ id: "c" }]} onAmount={() => {}} ref={(one) => { model = one ?? model; }} />;
    let model = null as Any;
    const shown = show(ui(["r", "s"]));
    shown.turn(1);
    act(() => shown.stage.pressDown());
    shown.turn(1);
    shown.again(ui(["s"]));
    shown.again(ui(["r", "s"]));
    say(() => model.setCells([{ row: "r", column: "c", amount: 0.7 }]));
    expect(shown.offered("a-r-c-amount")).toMatchObject({ value: 0.7 });
  });
  it("the notes of a roll wait as one, and so do the faders of a surface, each by itself", () => {
    let roll = null as Any;
    const shown = show(<PianoRoll label="A" length={4} defaultNotes={[{ id: "a", note: 60, at: 0, length: 1 }]} onChange={() => {}} ref={(one) => { roll = one ?? roll; }} />, { round: false, height: 600 });
    place(query(".arx-roll-plot"), { width: 400, height: 200 });
    const box = roll.boxOf(roll.note(0));
    const [x, y] = [box.left * 400 + 50, (box.top + box.height / 2) * 200];
    drag(query(".arx-roll"), [[x, y], [x + 50, y], [x + 100, y]], false);
    expect(roll.notes()[0].at).toBe(1);
    say(() => roll.setNotes([{ id: "a", note: 60, at: 3, length: 1 }]));
    expect(roll.notes()[0].at).toBe(1);
    fireEvent.pointerUp(query(".arx-roll"), at(x + 100, y));
    expect(roll.notes()[0].at).toBe(3);
    shown.unmount();

    let surface = null as Any;
    show(<XyzSurface label="B" mode="faders" defaultFaders={[{ id: "a" }, { id: "b" }]} ref={(one) => { surface = one ?? surface; }} />);
    act(() => surface.fingerDown({ id: 1, x: 0.2, y: 0.5 }));
    say(() => { surface.setFader("a", 0.9); surface.setFader("b", 0.8); });
    expect([surface.fader("a"), surface.fader("b")]).toEqual([0.5, 0.8]);
    act(() => surface.fingerUp(1));
    expect(surface.fader("a")).toBe(0.9);
  });
  it("the amount of a pad that a hand holds and turned, also in a grid and a pattern", () => {
    for (const [ui, id, method] of [
      [(ref: Any) => <Cell label="A" onAmount={() => {}} ref={ref} />, "a-amount", (one: Any) => one.set(true, 0.7)],
      [(ref: Any) => <CellGrid label="A" id="a" rows={[{ id: "r" }]} columns={[{ id: "c" }]} onAmount={() => {}} ref={ref} />, "a-r-c-amount", (one: Any) => one.setCells([{ row: "r", column: "c", on: true, amount: 0.7 }])],
      [(ref: Any) => <StepSequencer label="A" id="a" steps={2} amounts onAmount={() => {}} ref={ref} />, "a-1-amount", (one: Any) => one.setOn([{ step: 1, amount: 0.7 }])],
    ] as const) {
      let model = null as Any;
      const shown = show(ui((one: Any) => { model = one ?? model; }));
      shown.turn(1);
      act(() => shown.stage.pressDown());
      shown.turn(1);
      say(() => method(model));
      expect(shown.offered(id)).toMatchObject({ value: 0.05 });
      act(() => shown.stage.pressUp());
      expect(shown.offered(id)).toMatchObject({ value: 0.7 });
      shown.unmount();
    }
  });
});

describe("a part that can't be changed", () => {
  const off = (part: string) => [{ part, why: "Locked" }];

  it("isn't moved by a finger, and the other one of the same gesture is", () => {
    const told = vi.fn();
    const shown = show(<Pad label="A" disabledParts={off("x")} onChange={told} />);
    place(query(".arx-pad-surface"), { width: 300, height: 300 });
    drag(query(".arx-pad-surface"), [[150, 150], [200, 100], [250, 50]]);
    expect(lastTo(told)[0]).toBe(0);
    expect(lastTo(told)[1]).toBeGreaterThan(0);
    shown.again(<Pad label="A" disabledParts={[...off("x"), ...off("y")]} onChange={told} />);
    told.mockClear();
    drag(query(".arx-pad-surface"), [[150, 150], [200, 200], [250, 250]]);
    tap(query(".arx-pad-surface"), 20, 20);
    expect(told).not.toHaveBeenCalled();
    expect(shown.stage.held()).toBe(false);
    shown.press();
    expect(shown.stage.held()).toBe(false);
  });
  it("of a field it is a target, whichever way it goes", () => {
    const told = vi.fn();
    const targets = [{ id: "cut", label: "Cut", value: 20 }, { id: "res", label: "Res", value: 30 }];
    const shown = show(<XyField label="A" defaultTargets={targets} defaultX="cut" defaultY="res" disabledParts={off("cut")} onChange={told} />);
    place(query(".arx-xy-surface"), { width: 300, height: 300 });
    drag(query(".arx-xy-surface"), [[150, 150], [200, 100], [250, 50]]);
    expect(new Set(toldTo(told).map(([id]) => id))).toEqual(new Set(["res"]));
    expect(shown.offered("a-x")).toMatchObject({ enabled: false, why: "Locked", value: 20 });
    expect(shown.operate("a-x", { op: "set", value: 5 })).toBe("no_effect");
    const [x, y] = [...document.querySelectorAll<HTMLInputElement>(".arx-xy-surface input")];
    expect([x?.disabled, y?.disabled, x?.getAttribute("aria-description")]).toEqual([true, false, "Locked"]);
    act(() => shown.stage.letGo());
    expect([query(".arx-xy-across").dataset.arxOff, query(".arx-xy-upright").dataset.arxOff, query(".arx-xy-puck").dataset.arxOff]).toEqual(["true", undefined, undefined]);
  });
  it("the end of a slider that can be changed is the one that a finger takes", () => {
    const told = vi.fn();
    show(<RangeSlider label="A" defaultLow={20} defaultHigh={80} disabledParts={off("low")} onChange={told} />);
    place(query(".arx-track"), rail);
    drag(query(".arx-slider"), [[60, 5], [90, 5], [120, 5]]);
    expect(lastTo(told)).toEqual([20, 40]);
  });
  it("a stage whose time is dim still has its level, and at a place without any that can be changed nothing happens", () => {
    const told = vi.fn();
    const stages = [{ id: "attack", place: 0.5, level: 0.5 }, { id: "release", place: 0.5, level: 0, fixed: true }];
    const shown = show(<Envelope label="A" defaultStages={stages} disabledParts={off("attack")} onChange={told} />);
    const box = query(".arx-envelope-in");
    place(box, { width: 300, height: 100 });
    const x = 300 * Number(query(".arx-grip").style.getPropertyValue("--x"));
    drag(query(".arx-envelope"), [[x, 50], [x + 10, 40], [x + 40, 20]]);
    expect(new Set(toldTo(told).map(([, part]) => part))).toEqual(new Set(["level"]));
    told.mockClear();
    shown.again(<Envelope label="A" defaultStages={stages} disabledParts={[...off("attack"), ...off("attack-level")]} onChange={told} />);
    drag(query(".arx-envelope"), [[x, 20], [x + 10, 40], [x + 40, 60]]);
    expect(told).not.toHaveBeenCalled();
    expect(query(".arx-grip").dataset.arxOff).toBe("true");
  });
  it("a channel, a hue and a wheel", () => {
    const told = vi.fn();
    const one = show(<Channels label="A" defaultValue="#100000" disabledParts={off("red")} onChange={told} />);
    place(query("[data-row='0']"), { width: 300, height: 30 });
    place(query("[data-band='0']"), { width: 300, height: 30 });
    drag(query(".arx-tracks"), [[30, 15], [60, 15], [120, 15]]);
    one.unmount();
    const two = show(<ColorPicker label="A" layout="sliders" disabledParts={off("hue")} onChange={told} />);
    place(query("[data-row='0']"), { width: 300, height: 30 });
    place(query("[data-band='0']"), { width: 300, height: 30 });
    drag(query(".arx-color"), [[30, 15], [60, 15], [120, 15]]);
    two.unmount();
    show(<TimePicker label="A" disabledParts={off("hour")} onChange={told} />);
    place(query("[data-part='1']"), { x: 120, width: 94, height: 150 });
    drag(query(".arx-time"), [[40, 90], [40, 60], [40, 10]]);
    expect(told).not.toHaveBeenCalled();
    drag(query(".arx-time"), [[150, 90], [150, 60], [150, 10]]);
    expect(lastTo(told)[0]).toBe(0);
  });
  it("in a square of colours a finger goes only up and down, or only to the side", () => {
    const told = vi.fn();
    show(<ColorPicker label="A" layout="square" defaultSaturation={50} defaultLight={50} disabledParts={off("saturation")} onChange={told} />);
    const square = query(".arx-color-square");
    place(square, { width: 100, height: 100 });
    const before = Number(square.style.getPropertyValue("--x"));
    drag(query(".arx-color"), [[50, 50], [70, 40], [90, 10]]);
    expect(told).toHaveBeenCalled();
    expect(Number(square.style.getPropertyValue("--x"))).toBeCloseTo(before, 5);
    expect(Number(square.style.getPropertyValue("--y"))).toBeCloseTo(0.9, 5);
  });
  it("a tempo that follows a clock can't be tapped, and a letter of a strip can't be pressed", () => {
    const [tempo, mute] = [vi.fn(), vi.fn()];
    let now = 0;
    const shown = show(
      <>
        <Transport tempo={120} onTempo={tempo} clock={() => (now += 500)} disabledParts={off("tempo")} />
        <MixerStrip label="A" onMute={mute} onPan={() => {}} disabledParts={[{ part: "mute" }]} />
      </>,
    );
    const button = [...document.querySelectorAll("button")].find((one) => one.textContent === "Tap");
    for (let i = 0; i < 4; i++) {
      fireEvent.pointerDown(button as Element, at(0, 0));
    }
    tap(query(".arx-letter"));
    expect([tempo.mock.calls, mute.mock.calls]).toEqual([[], []]);
    expect(shown.offered("a-mute")).toMatchObject({ enabled: false });
    expect(shown.offered("a-pan")).toMatchObject({ enabled: true });
  });
  it("lets go of a part that a finger has, and what the app said of it is so then", () => {
    let model = null as Any;
    const told = vi.fn();
    const shown = show(<RangeSlider label="A" defaultLow={20} defaultHigh={80} onChange={told} ref={(one) => { model = one ?? model; }} />);
    place(query(".arx-track"), rail);
    drag(query(".arx-slider"), [[60, 5], [90, 5]], false);
    say(() => model.set(5, 80));
    say(() => model.setDisabledParts(off("low")));
    expect([model.low(), shown.stage.held()]).toEqual([5, false]);
    told.mockClear();
    say(() => model.setDisabledParts([...off("low"), ...off("high")]));
    fireEvent.pointerMove(query(".arx-slider"), at(120, 5));
    expect(told).not.toHaveBeenCalled();
    fireEvent.pointerUp(query(".arx-slider"), at(120, 5));
    say(() => model.setDisabledParts([]));
    expect(shown.offered("a-low").enabled).toBe(true);
  });
  it("is dim once, and by its own attribute", () => {
    show(<Card disabled><Weekdays label="A" disabledParts={off("monday")} /></Card>);
    const day = [...document.querySelectorAll<HTMLButtonElement>(".arx-weekday")].find((one) => one.dataset.arxOff !== undefined);
    expect(day?.getAttribute("aria-label")).toBe("Monday");
    expect(day?.disabled).toBe(true);
  });
  it("Tab comes to the days that are left", () => {
    show(<Weekdays label="A" firstWeekday={1} disabledParts={off("monday")} />);
    expect([...document.querySelectorAll<HTMLButtonElement>(".arx-weekday")].filter((one) => one.tabIndex === 0).map((one) => one.getAttribute("aria-label"))).toEqual(["Tuesday"]);
  });
  it("an arrow that points at it moves nothing", () => {
    const told = vi.fn();
    const shown = show(<><Pad label="A" disabledParts={off("y")} onChange={told} /><Button label="B" /></>);
    shown.turn(1);
    shown.press();
    act(() => query(".arx-pad-surface input").focus());
    fireEvent.keyDown(query(".arx-pad-surface input"), { key: "ArrowUp" });
    expect(told).not.toHaveBeenCalled();
    fireEvent.keyDown(query(".arx-pad-surface input"), { key: "ArrowRight" });
    expect(lastTo(told)).toEqual([1, 0]);
  });
});

it("the reason of a component goes before that of what it is in, and none is no reason", () => {
  const shown = show(<Card disabled whyDisabled="The lid is open"><Weekdays label="A" disabledParts={[{ part: "monday", why: "A holiday" }]} /><Toggle label="B" disabled /></Card>);
  expect([shown.offered("a-monday").why, shown.offered("a-tuesday").why, shown.offered("b").why]).toEqual(["A holiday", "The lid is open", "The lid is open"]);
});

describe("words", () => {
  it("of one end say which one it is, and the kit's number beside words has its unit", () => {
    const shown = show(<RangeSlider label="Band" low={40} high={150} max={200} unit="Hz" highSays={[{ value: 150, text: "3.6 kHz" }]} />);
    const head = () => query(".arx-head-value").textContent;
    expect(head()).toContain("40 Hz");
    shown.again(<RangeSlider label="Band" low={40} high={150} max={200} unit="Hz" lowSays={[]} highSays={[{ value: 150, text: "3.6 kHz" }]} />);
    expect(head()).toBe("to 3.6 kHz");
    shown.again(<RangeSlider label="Band" low={40} high={150} max={200} unit="Hz" lowSays={[{ value: 40, text: "80 Hz" }]} highSays={[]} />);
    expect(head()).toBe("from 80 Hz");
  });
  it("can be said from code, as each option can", () => {
    let [envelope, field, strip, cell, transport, slider] = [null, null, null, null, null, null] as Any[];
    const shown = show(
      <>
        <Envelope label="E" defaultStages={[{ id: "attack", place: 0.5 }, { id: "sustain", level: 0.5, levelSteps: 4 }]} onChange={() => {}} ref={(one) => { envelope = one ?? envelope; }} />
        <XyField label="F" defaultTargets={[{ id: "cut", value: 5 }]} ref={(one) => { field = one ?? field; }} />
        <MixerStrip label="S" defaultLevel={0} onPan={() => {}} ref={(one) => { strip = one ?? strip; }} />
        <Cell label="C" defaultAmount={0.5} ref={(one) => { cell = one ?? cell; }} />
        <Transport tempo={60} onTempo={() => {}} ref={(one) => { transport = one ?? transport; }} />
        <Slider label="L" defaultValue={3} ref={(one) => { slider = one ?? slider; }} />
      </>,
    );
    const said = (value: number, text: string) => [{ value, text }];
    say(() => {
      envelope.setTimeSays("attack", said(0.5, "5 ms"));
      envelope.setLevelSays("sustain", said(0.5, "-6 dB"));
      expect(field.setSays("cut", said(5, "1 kHz"))).toBe(true);
      expect(field.setSays("none", null)).toBe(false);
      strip.setLevelSays(said(0, "zero"));
      strip.setPanSays(said(0, "middle"));
      cell.setAmountSays(said(0.5, "half"));
      transport.setTempoSays(said(60, "slow"));
      slider.setSays(said(4, "four"), true);
    });
    const says = (id: string) => (shown.offered(id) as { says?: string }).says;
    expect(["e-attack", "e-sustain", "f-x", "s-level", "s-pan", "c-amount", "player-tempo", "l"].map(says)).toEqual(["5 ms", "-6 dB", "1 kHz", "zero", "middle", "half", "slow", ""]);
    expect(shown.offered("e-sustain")).toMatchObject({ steps: 4, at: 2 });
    shown.operate("e-sustain", { op: "nudge", delta: 1 });
    expect(shown.offered("e-sustain")).toMatchObject({ value: 0.75, at: 3 });
  });
  it("of an amount are for who hears it", () => {
    show(<Cell label="A" defaultOn defaultAmount={0.5} amountSays={(value) => (value === 0.5 ? "-6 dB" : "")} />);
    expect(query(".arx-cell").getAttribute("aria-description")).toContain("-6 dB");
    expect(query("input[type=range]").getAttribute("aria-valuetext")).toBe("-6 dB");
  });
});

it("the fader of a strip is lit from its lowest value, in dB and as a place", () => {
  const from = () => document.querySelector<HTMLElement>(".arx-strip .arx-track")?.style.getPropertyValue("--from");
  const shown = show(<MixerStrip label="A" level={3} onLevel={() => {}} />);
  expect(from()).toBe("0");
  shown.again(<MixerStrip label="A" level={3} min={-10} max={10} levelSteps={20} onLevel={() => {}} />);
  expect(from()).toBe("0");
});

describe("a stage that is a part of a page", () => {
  afterEach(() => {
    window.innerWidth = 1024;
    window.innerHeight = 768;
  });
  it.each(metrics.parts_of_pages.map((one) => [one.for, one] as const))("%s", (_, one) => {
    window.innerWidth = one.of.width;
    window.innerHeight = one.of.height;
    const shown = show(<Slider label="A" />, { width: one.width, height: one.height, round: false, partOfPage: true });
    const { width, height, round, scale, tiny } = shown.stage.metrics;
    expect({ width, height, round, tiny }).toEqual({ width: one.width, height: one.height, round: one.round, tiny: one.tiny });
    expect(scale).toBeCloseTo(one.scale, 5);
    if (!tiny) {
      expect(Math.round(sizes.control.medium * scale)).toBe(one.control.medium);
      expect(Math.abs(Number.parseFloat(query(".arx-stage").style.getPropertyValue("--arx-column")) - one.column)).toBeLessThan(1); // Whole pixels there
    }
  });
  it("is a small screen without that, and the app's own scale goes before the window's", () => {
    const shown = show(<Slider label="A" />, { width: 390, height: 80, round: false });
    expect(shown.stage.metrics.tiny).toBe(true);
    shown.again(<Slider label="A" />, { width: 390, height: 80, round: true, partOfPage: true, scale: 0.5 });
    expect(shown.stage.metrics).toMatchObject({ tiny: false, scale: 0.5, round: false });
  });
});

it("a reading is written as it is told", () => {
  const shown = show(<Reading label="A" value={21.3} step={0.5} unit="°C" past={[20.8, 21.3]} />);
  expect(query(".arx-readout-value").textContent).toBe("21.5°C");
  expect(shown.offered("a")).toMatchObject({ value: 21.5 });
  expect(query(".arx-heard").textContent).toBe("A: 21.5°C, lately from 21.0 to 21.5°C");
});
it("an empty pile is a place, whichever way it lies", () => {
  const shown = show(<CardPile label="A" count={0} faceUp={false} />);
  expect(document.querySelector(".arx-card-back")).toBeNull();
  shown.again(<CardPile label="A" count={3} faceUp={false} />);
  expect(query(".arx-pile, .arx-cards, [class*=pile]")).toBeTruthy();
});
it("a note with a fraction is the nearest one", () => {
  show(<Keys label="A" from={48} to={72} held={[60.4, 62.5]} />);
  expect(query("[role=group]").getAttribute("aria-label")).toContain("C");
  expect(document.querySelectorAll("[data-arx-held], [aria-pressed=true]").length).toBeGreaterThan(0);
});

it("an app that keeps the value and answers in the next drawing is followed as ever", () => {
  function Kept() {
    const [value, setValue] = useState(20);
    return <Slider label="A" value={value} onChange={(next) => setValue(Math.min(next, 50))} />;
  }
  const shown = show(<Kept />);
  place(query(".arx-track"), rail);
  drag(query(".arx-slider"), [[60, 5], [150, 5], [210, 5]]);
  expect(shown.offered("a")).toMatchObject({ value: 50 }); // It allows no more, and that is seen once the finger is up
});
