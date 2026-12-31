// The catalogue's fourteenth round, as far as its cases say nothing of it: each thing under a finger that goes away, marks that somebody else gives, sizes, and an agent's patterns
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent } from "@testing-library/react";
import { createElement, type ReactNode, type Ref } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Component, camel, catalogue, prop } from "../scripts/generate.ts";
import { folder } from "../scripts/where.ts";
import { Control } from "../src/core/control.ts";
import { columnOf, type Metrics } from "../src/core/theme.ts";
import * as arx from "../src/index.ts";
import { Agent } from "./a2ui.tsx";
import { componentOf, filled } from "./entries.tsx";
import { by, place, query, show } from "./help.tsx";

const { Button, Cell, Channels, ColorPicker, Dial, Envelope, MixerStrip, Pad, Page, PianoRoll, RangeSlider, Radial, CardHand, Slider, TimePicker, Transport, Weekdays, XyField } = arx;
const finger = (type: "Down" | "Move" | "Up" | "Cancel", on: Element, clientX: number, clientY: number) => fireEvent[`pointer${type}`](on, { clientX, clientY, pointerId: 1, button: 0, width: 20, height: 20, pressure: 0.5 });

// --- What goes away under a finger (235), and a finger that the system takes (236) ----------------------------------------------------------------

type Told = [name: string, ...given: unknown[]];
/** What some need so that there is something to take hold of. */
const more: Record<string, Record<string, unknown>> = {
  cell_grid: { rows: [{ label: "One" }], columns: [{ label: "Two" }] },
  step_sequencer: { steps: 2, amounts: true },
  waveform: { defaultStart: 0, defaultEnd: 100, defaultLoopFrom: 50, defaultLoopTo: 80 },
  piano_roll: { tools: true, zoom: 2, defaultNotes: [{ id: "one", note: 60, at: 0, length: 1 }] },
  envelope: { defaultStages: [{ id: "attack", time: 100, level: 0.5 }, { id: "sustain", level: 0.5 }, { id: "release", time: 100, level: 0 }] },
  xyz_surface: { modes: ["pads", "faders"], columns: 2, rows: 2 },
  list: { count: 20, item: (i: number) => ({ label: `${i}` }) },
};
/** With a callback for all that it can tell. */
function propsOf(one: Component, told: Told[]): Record<string, unknown> {
  const all = { ...filled(one), ...more[one.name] };
  for (const option of one.options) {
    if (option.type === "callback" && !option.returns) {
      all[prop(option.name)] = (...given: unknown[]) => void told.push([camel(option.name), ...given.slice(0, -1)]);
    }
  }
  return all;
}
/** What was begun has its end, also if what it was in is gone (118). All else is told by nothing that is gone. */
const isEnd = ([name, ...given]: Told): boolean => {
  const last = given.at(-1);
  return (/^on(Hold|Held|Press)$/.test(name) && last === false) || (name === "onNote" && given.includes(false)) || name === "onEnd";
};
/** Those that somebody drags or holds. Each has to be under the finger of at least one try, or this would say nothing of it. */
const dragged = [
  "slider", "fader", "dial", "range_slider", "pad", "xy_field", "envelope", "waveform", "channels", "alpha_slider", "color_picker", "reorder_list", "wheel", "time_picker", "calendar", "date_picker", "piano_roll", "keys", "mpe_keys",
  "xyz_surface", "cell", "cell_grid", "step_sequencer", "now_playing", "line_chart", "bar_chart", "slide_to_confirm", "hold_to_confirm", "gradient_field", "list", "mixer_strip", "ipv4_field",
];
const starts: readonly (readonly [number, number])[] = [[150, 9], [20, 150], [150, 150], [280, 30], [100, 150]];
const ways: readonly (readonly [number, number])[] = [[1, 0], [0, 1], [-1, -1]];

describe("a finger whose control goes, or that the system takes", () => {
  let box: { mockRestore: () => void };
  beforeEach(() => {
    vi.useFakeTimers();
    box = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, 0, 300, 300));
  });
  afterEach(() => {
    box.mockRestore();
    vi.useRealTimers();
  });

  /** Every try: from where, which way, and on what of it. Gives whether anything came of any. */
  function tries(one: Component, then: (at: { told: Told[]; stage: arx.StageCore; on: Element; model: Control; gone: () => void }) => void): boolean {
    let some = false;
    for (const [x, y] of starts) {
      for (const [right, down] of ways) {
        for (const selector of ["", "button", "[data-arx-own]", ".arx-track", "[data-arx-mark], .arx-cell, .arx-keybed-key, .arx-piano-key, .arx-xyz-pad"]) {
          const told: Told[] = [];
          let model: Control | null = null;
          const view = createElement(componentOf(one.name), { ...propsOf(one, told), key: "one", ref: ((now: Control | null) => { model = now ?? model; }) as Ref<unknown> } as Record<string, unknown>);
          const page = (inside: ReactNode) => (
            <Page>
              {inside}
              <Button key="next" label="Next" onPress={() => told.push(["next"])} />
            </Page>
          );
          const shown = show(page(view), { motion: "none" });
          if (one.name.endsWith("_field")) {
            shown.turn(1); // A drag turns a part of a field once that is held
            shown.press();
            told.length = 0;
          }
          const root = (model as Control | null)?.obj();
          const on = selector ? root?.querySelector(selector) : root;
          if (on && model) {
            const touched = vi.spyOn(model as Control, "touch");
            finger("Down", on, x, y);
            for (let i = 1; i <= 4; i++) {
              finger("Move", on, x + 15 * i * right, y + 15 * i * down);
            }
            some ||= told.length > 0 || shown.stage.held() || (model as Control & { isDown?: () => boolean }).isDown?.() || touched.mock.results.some(({ value }) => value === true) || on.closest(".arx-stage")?.querySelector("[data-arx-held], [data-arx-holds]") !== null;
            told.length = 0;
            then({ told, stage: shown.stage, on, model, gone: () => shown.again(page(null)) });
          }
          shown.unmount();
        }
      }
    }
    return some;
  }

  const all = catalogue.components.filter((one) => !one.over && !one.options.some((option) => option.type === "component"));
  it.each(all.map((one) => [one.name, one] as const))("%s taken away under it tells nothing but an end, and holds nothing", (name, one) => {
    const some = tries(one, ({ told, stage, gone }) => {
      gone();
      act(() => void vi.advanceTimersByTime(5000)); // Also what is held long enough by then
      expect(told.filter((each) => !isEnd(each))).toEqual([]);
      expect(stage.held()).toBe(false);
      expect(stage.focused()).toBeNull();
      expect(stage.handOn()).toBeNull();
      told.length = 0;
      // It goes on, over what is there now, and lifts there. The click is the worst that a browser could do
      const next = query(".arx-button");
      for (const type of ["Move", "Up"] as const) {
        finger(type, next, 40, 40);
      }
      fireEvent.click(next, { detail: 1, clientX: 40, clientY: 40 });
      expect(told).toEqual([]);
      expect(stage.held()).toBe(false);
      // It comes down anew, and is as any other
      finger("Down", next, 40, 40);
      finger("Up", next, 40, 40);
      fireEvent.click(next, { detail: 1, clientX: 40, clientY: 40 });
      expect(told).toEqual([["next"]]);
    });
    expect(some || !dragged.includes(name), `nothing was under a finger in ${name}`).toBe(true);
  });

  it.each(all.filter((one) => dragged.includes(one.name)).map((one) => [one.name, one] as const))("%s has nothing in a finger any more that was taken", (_, one) => {
    tries(one, ({ told, on, model }) => {
      finger("Cancel", on, 60, 60);
      act(() => void vi.runOnlyPendingTimers());
      expect(model.hasFinger()).toBe(false);
      told.length = 0;
      finger("Move", on, 200, 20);
      finger("Up", on, 200, 20);
      expect(told).toEqual([]);
    });
  });
});

it("a wheel's row, a page and a slide aren't decided by a finger that is taken", () => {
  const [time, slide] = [vi.fn(), vi.fn()];
  show(<Page><TimePicker defaultHour={7} defaultMinute={0} onChange={time} /><arx.SlideToConfirm label="Erase" onConfirm={slide} /></Page>);
  const wheel = query(".arx-time");
  finger("Down", wheel, 10, 100);
  finger("Move", wheel, 10, 20);
  finger("Cancel", wheel, 10, 20);
  const track = query(".arx-slide");
  place(track, { width: 340, height: 60 });
  finger("Down", track, 30, 30);
  finger("Move", track, 200, 30);
  finger("Cancel", track, 200, 30);
  expect(time).not.toHaveBeenCalled();
  expect(slide).not.toHaveBeenCalled();
});

// --- A part that goes dim under a finger (237), and one way of a square (245) --------------------------------------------------------------------------

describe("a part that goes dim under a finger", () => {
  it("goes on with the other way of a square, whichever that is", () => {
    for (const [off, held, moved] of [["saturation", "value", 3], ["value", "saturation", 2]] as const) {
      const told = vi.fn();
      const wall = (parts: arx.DisabledPart[]) => <ColorPicker label="Wall" layout="square" defaultHue={30} defaultSaturation={80} defaultLight={40} alpha={50} onChange={told} disabledParts={parts} />;
      const shown = show(wall([]));
      const root = query(".arx-color");
      place(query(".arx-color-square"), { width: 200, height: 200 });
      finger("Down", root, 100, 100);
      finger("Move", root, 120, 80);
      shown.again(wall([{ part: off }]));
      expect(shown.stage.held()).toBe(true);
      told.mockClear();
      finger("Move", root, 40, 160);
      const before = told.mock.lastCall;
      finger("Up", root, 40, 160);
      shown.turn(1); // The dial goes on with that as well
      const after = told.mock.lastCall as unknown[];
      expect(before && after[moved] !== before[moved], held).toBe(true);
      expect(after[1]).toBe(30);
      shown.unmount();
    }
  });

  it("goes on with the level of a stage whose time can't be changed any more, and has nothing left without both", () => {
    const told = vi.fn();
    const amp = (parts: arx.DisabledPart[]) => <Envelope label="Amp" onChange={told} disabledParts={parts} defaultStages={[{ id: "attack", time: 100, level: 0.8 }, { id: "release", time: 300, level: 0 }]} />;
    const shown = show(amp([]));
    const root = query(".arx-envelope");
    const picture = query(".arx-envelope-in");
    place(picture, { width: 400, height: 200 });
    const grip = query(".arx-grip");
    const at = { x: Number(grip.style.getPropertyValue("--x")) * 400, y: 200 - Number(grip.style.getPropertyValue("--y")) * 200 };
    finger("Down", root, at.x, at.y);
    finger("Move", root, at.x + 10, at.y + 20);
    expect(told.mock.calls.map(([, part]) => part)).toEqual(expect.arrayContaining(["time", "level"]));
    shown.again(amp([{ part: "attack" }]));
    expect(shown.stage.held()).toBe(true);
    told.mockClear();
    finger("Move", root, at.x + 40, at.y + 60);
    expect(new Set(told.mock.calls.map(([, part]) => part))).toEqual(new Set(["level"]));
    shown.again(amp([{ part: "attack" }, { part: "attack-level" }]));
    expect(shown.stage.held()).toBe(false);
    told.mockClear();
    finger("Move", root, at.x + 80, at.y + 90);
    shown.again(amp([]));
    finger("Move", root, at.x + 90, at.y + 95); // It has to come down anew
    expect(told).not.toHaveBeenCalled();
  });

  it("lets go of an amount that a hand turns, and the pad can still be pressed", () => {
    const [on, amount] = [vi.fn(), vi.fn()];
    const echo = (now: number, parts: arx.DisabledPart[]) => <Cell label="Echo" defaultOn={false} amount={now} onChange={on} onAmount={amount} disabledParts={parts} />;
    const shown = show(echo(0.5, []));
    shown.turn(1);
    act(() => shown.stage.pressDown());
    shown.turn(1);
    expect(amount).toHaveBeenLastCalledWith(0.55, by);
    shown.again(echo(0.2, [{ part: "amount" }]));
    expect(shown.offered("echo-amount")).toMatchObject({ value: 0.2, enabled: false });
    act(() => shown.stage.pressUp());
    expect(on).not.toHaveBeenCalled(); // What it was held for was the amount
    shown.press();
    expect(on).toHaveBeenLastCalledWith(true, by);
  });
});

// --- Marks that somebody else gives (256) ----------------------------------------------------------------------------------------------------------------

const some = () => {};
/** Each that has parts, with two of them, and what is around those. */
const marked: readonly (readonly [string, (more: object) => ReactNode, readonly [string, string], readonly [string, string]])[] = [
  ["pad", (more) => <Pad label="Head" {...more} />, ["x", "y"], ['[data-around="across"]', '[data-around="upright"]']],
  ["xy_field", (more) => <XyField label="Head" canChoose={false} defaultTargets={[{ id: "x", value: 30 }, { id: "y", value: 60 }]} {...more} />, ["x", "y"], ['[data-around="across"]', '[data-around="upright"]']],
  ["cell", (more) => <Cell label="Echo" defaultAmount={0.4} {...more} />, ["on", "amount"], [".arx-cell", '[data-around="bar"]']],
  ["envelope", (more) => <Envelope label="Amp" {...more} />, ["attack", "release"], [".arx-grip", ".arx-grip"]],
  ["range_slider", (more) => <RangeSlider label="Band" defaultLow={20} defaultHigh={70} {...more} />, ["low", "high"], ['[data-around="thumb"]', '[data-around="thumb"]']],
  ["mixer_strip", (more) => <MixerStrip label="Drums" onLevel={some} onPan={some} onMute={some} {...more} />, ["pan", "level"], [".arx-dial", ".arx-fader-lane"]],
  ["mixer_strip's switch", (more) => <MixerStrip label="Drums" onLevel={some} onPan={some} onMute={some} {...more} />, ["mute", "level"], [".arx-letter", ".arx-fader-lane"]],
  ["transport", (more) => <Transport defaultTempo={100} onTempo={some} defaultLoopFrom={0} defaultLoopTo={3840} onLoopEnds={some} {...more} />, ["tempo", "loop-from"], [".arx-transport-number", ".arx-transport-number"]],
  ["time_picker", (more) => <TimePicker defaultHour={7} {...more} />, ["hour", "minute"], ['[data-around="row"]', '[data-around="row"]']],
  ["weekdays", (more) => <Weekdays label="Days" {...more} />, ["sunday", "monday"], [".arx-weekday", ".arx-weekday"]],
  ["channels", (more) => <Channels label="Lamp" defaultValue="#3D9BFF" {...more} />, ["red", "blue"], [".arx-channel", ".arx-channel"]],
  ["a square", (more) => <ColorPicker label="Wall" layout="square" defaultSaturation={80} defaultAlpha={50} {...more} />, ["saturation", "value"], ['[data-around="across"]', '[data-around="upright"]']],
  ["a square's bars", (more) => <ColorPicker label="Wall" layout="square" defaultSaturation={80} defaultAlpha={50} {...more} />, ["hue", "alpha"], ['[data-around="band"]', '[data-around="band"]']],
  ["sliders", (more) => <ColorPicker label="Wall" layout="sliders" defaultSaturation={80} {...more} />, ["hue", "light"], ['[data-around="band"]', '[data-around="band"]']],
];
const marksIn = () => [...document.querySelectorAll<HTMLElement>("[data-arx-mark]")];

describe("a part that somebody else marks", () => {
  it.each(marked)("%s: is drawn where that part is, on a stage without a dial too, and is nothing else", (_, view, parts, around) => {
    for (const dial of ["none", "knob"] as const) {
      const shown = show(<Page>{view({})}<Button label="Next" /></Page>, { dial, motion: "none" });
      const plain = shown.stage.root?.innerHTML;
      const { seq } = shown.stage.registry;
      const again = (more: object) => shown.again(<Page>{view(more)}<Button label="Next" /></Page>);
      const places = parts.map((markedPart, i) => {
        again({ markedPart });
        const [one, ...more] = marksIn();
        expect(more).toEqual([]);
        expect(one?.dataset.arxMark).toBe("shown");
        expect(one?.matches(around[i] ?? ""), markedPart).toBe(true);
        again({ markedPart, markedPartHeld: true });
        expect(marksIn().map((each) => each.dataset.arxMark)).toEqual(["held"]);
        const [same] = marksIn();
        return `${[...(shown.stage.root?.querySelectorAll("*") ?? [])].indexOf(same as HTMLElement)} ${same?.outerHTML}`;
      });
      expect(places[0]).not.toBe(places[1]);
      for (const none of ["", "nothing"]) {
        again({ markedPart: none, markedPartHeld: true });
        expect(marksIn()).toEqual([]);
      }
      again({});
      expect(shown.stage.root?.innerHTML).toBe(plain);
      expect(shown.stage.focused()).toBeNull();
      expect(shown.stage.held()).toBe(false);
      expect(shown.stage.registry.seq).toBe(seq);
      shown.unmount();
    }
  });

  it("is around the handle in a ring", () => {
    const wall = (more: object) => <ColorPicker label="Wall" defaultSaturation={80} defaultAlpha={50} {...more} />;
    const shown = show(wall({}));
    const places = ["hue", "saturation", "light", "alpha"].map((markedPart) => {
      shown.again(wall({ markedPart, markedPartHeld: true }));
      const all = [...document.querySelectorAll(".arx-color-held")];
      expect(all).toHaveLength(1);
      expect(all[0]?.getAttribute("data-arx-given")).toBe("held");
      return all[0]?.getAttribute("transform");
    });
    expect(new Set(places).size).toBe(4);
  });

  it("takes the place of the stage's own mark, which comes back, and what is held stays so", () => {
    let head: arx.PadHandle | null = null;
    const told = vi.fn();
    const shown = show(<Pad label="Head" onChange={told} ref={(one) => { head = one ?? head; }} />);
    shown.turn(1);
    shown.press();
    const own = shown.stage.root?.innerHTML;
    const { seq } = shown.stage.registry;
    act(() => (head as arx.PadHandle | null)?.setMarkedPart("y"));
    expect(marksIn()).toHaveLength(1);
    expect(marksIn()[0]?.dataset.around).toBe("upright");
    expect(shown.stage.held()).toBe(true);
    expect(shown.stage.registry.seq).toBe(seq);
    told.mockClear();
    shown.turn(1); // Of the dial it is still x
    expect(told).toHaveBeenCalledTimes(1);
    shown.turn(-1);
    act(() => (head as arx.PadHandle | null)?.setMarkedPart(""));
    expect(shown.stage.root?.innerHTML).toBe(own);
  });

  it("can be one that is dim, and one that has none is left alone", () => {
    let heat: arx.SliderHandle | null = null;
    show(<><Transport defaultTempo={100} onTempo={some} disabledParts={[{ part: "tempo" }]} markedPart="tempo" /><Slider label="Heat" ref={(one) => { heat = one ?? heat; }} /></>);
    expect(marksIn()).toHaveLength(1);
    act(() => (heat as arx.SliderHandle | null)?.setMarkedPart("value", true));
    expect(marksIn()).toHaveLength(1);
  });

  it("is what the title of an envelope says", () => {
    show(<Envelope label="Amp" markedPart="sustain" markedPartHeld defaultStages={[{ id: "attack", time: 10, level: 1 }, { id: "sustain", level: 0.7 }]} />, { dial: "none" });
    expect(query(".arx-head").textContent).toContain("70");
  });

  it("isn't for an agent", () => {
    const agent = new Agent();
    const { sends } = agent.step({ send: { version: "1.0", createSurface: { surfaceId: "main", catalogId: "https://arxenal.net/a2ui/arxenal.catalog.json", components: [{ id: "root", component: "Page", children: ["head"] }, { id: "head", component: "Pad", label: "Head", markedPart: "x" }] } } });
    expect(sends).toHaveLength(1);
    expect(JSON.stringify(sends[0])).toContain("markedPart");
    expect(marksIn()).toEqual([]);
  });
});

/** Each part that writes its value itself says it somewhere, once it has the mark. So who writes the value of what is selected leaves it out (258). */
describe("what a part writes itself", () => {
  const table = (JSON.parse(readFileSync(join(folder, "shown_as.json"), "utf8")) as { together: Record<string, { parts: Record<string, { kind: string; writes: boolean }> }> }).together;
  const says = (text: string) => ({ says: () => text });
  const views: Record<string, (part: string, other: boolean) => ReactNode> = {
    range_slider: (part, other) => <RangeSlider label="Band" low={part === "low" && other ? 11 : 20} high={part === "high" && other ? 71 : 70} markedPart={part} />,
    pad: (part, other) => <Pad label="Head" x={part === "x" && other ? 11 : 20} y={part === "y" && other ? 71 : 70} markedPart={part} />,
    time_picker: (part, other) => <TimePicker hour={part === "hour" && other ? 11 : 7} minute={part === "minute" && other ? 35 : 30} second={part === "second" && other ? 45 : 40} markedPart={part} />,
    channels: (part, other) => <Channels label="Lamp" value={{ red: "#0C0000FF", green: "#000C00FF", blue: "#00000CFF", alpha: "#0000001F" }[other ? part : ""] ?? "#000000FF"} alpha markedPart={part} />,
    envelope: (part, other) => <Envelope label="Amp" stages={["attack", "hold", "decay", "sustain", "release"].map((id) => (id === "sustain" ? { id, level: 0.5, levelSays: says(other && id === part ? "yy" : "zz").says } : { id, time: 100, timeSays: says(other && id === part ? "yy" : "zz").says }))} markedPart={part} />,
    mixer_strip: (_, other) => <MixerStrip label="Drums" onLevel={some} level={other ? -11 : -6} markedPart="level" />,
    transport: (_, other) => <Transport onTempo={some} tempo={other ? 111 : 100} markedPart="tempo" />,
  };
  const parts = Object.entries(table).flatMap(([name, { parts }]) => Object.entries(parts).filter(([, one]) => one.writes).map(([part]) => [name, part] as const));
  it.each(parts)("%s writes %s", (name, part) => {
    const view = views[name];
    expect(view, `no view of ${name}`).toBeDefined();
    const seen = [false, true].map((other) => {
      const shown = show(view?.(part, other), { motion: "none" });
      const text = shown.stage.root?.textContent;
      shown.unmount();
      return text;
    });
    expect(seen[0]).not.toBe(seen[1]);
  });
});

// --- What lets a finger through (254) ----------------------------------------------------------------------------------------------------------------------

it("lets a finger through only where the app says so, and says nothing of that to others", () => {
  const all = (letsThrough: boolean) => (
    <Page>
      <Dial label="Mix" letsThrough={letsThrough} />
      <Dial label="Turn" endless letsThrough={letsThrough} />
      <Radial label="Tools" items={[{ label: "One" }, { label: "Two" }]} letsThrough={letsThrough} />
      <CardHand label="Hand" cards={[{ card: "7H" }]} letsThrough={letsThrough} />
    </Page>
  );
  const shown = show(all(false));
  expect(document.querySelectorAll("[data-arx-through]")).toHaveLength(0);
  const { seq } = shown.stage.registry;
  shown.again(all(true));
  expect(document.querySelectorAll("[data-arx-through]")).toHaveLength(4);
  expect(shown.stage.registry.seq).toBe(seq);
});

// --- Sizes, words, units, and what is read from the catalogue ------------------------------------------------------------------------------------------------

interface Screen {
  for: string;
  width: number;
  height: number;
  round: boolean;
  tiny: boolean;
  scale: number;
  column: number;
}
const metrics = JSON.parse(readFileSync(join(folder, "metrics.json"), "utf8")) as { screens: Screen[]; parts_of_pages: Screen[] };
it.each([...metrics.screens, ...metrics.parts_of_pages].map((one) => [one.for, one] as const))("the column of %s is what the catalogue says", (_, one) => {
  expect(columnOf(one as unknown as Metrics)).toBe(one.column);
});

it("says which round it is of, and how many items there may be", () => {
  expect(arx.catalogueVersion).toBe(catalogue.v);
  const { components } = JSON.parse(readFileSync(join(folder, "shown_as.json"), "utf8")) as { components: Record<string, { most?: number }> };
  expect(arx.mostItems).toEqual(Object.fromEntries(Object.entries(components).flatMap(([name, { most }]) => (most ? [[name, most]] : []))));
  const shown = show(<Radial label="Tools" items={Array.from({ length: 12 }, (_, i) => ({ label: `${i}` }))} />);
  expect(document.querySelectorAll(".arx-radial-one")).toHaveLength(arx.mostItems.radial);
  shown.unmount();
});

describe("units as they are given", () => {
  it("of a level, in what is seen, heard and told, and in its meter", () => {
    const drums = (more: object) => <MixerStrip label="Drums" level={-6} left={-9} onLevel={some} {...more} />;
    const shown = show(drums({ levelUnit: "dBFS" }));
    expect(query(".arx-strip-value").textContent).toBe("-6 dBFS");
    expect(shown.offered("drums-level")).toMatchObject({ unit: "dBFS" });
    expect(query(".arx-stereo-shows").getAttribute("aria-label")).toContain("-9 dBFS");
    shown.again(drums({ levelUnit: "" }));
    expect(query(".arx-strip-value").textContent).toBe("-6");
    shown.again(drums({ levelUnit: "dBFS", levelSteps: 101 }));
    expect(query(".arx-strip-value").textContent).toMatch(/%$/);
    shown.again(drums({}));
    expect(query(".arx-strip-value").textContent).toBe("-6 dB");
  });
  it("of a tempo, and an app that says one below 1 all the time doesn't draw for ever", () => {
    const player = (more: object) => <Transport tempo={0} slowest={0} onTempo={some} {...more} />;
    const shown = show(player({ tempoUnit: "BPM" }));
    expect(query(".arx-transport-value").textContent).toBe("1 BPM");
    shown.again(player({ tempoUnit: "" }));
    expect(query(".arx-transport-value").textContent).toBe("1");
    shown.again(player({ tempoUnit: "BPM", tempoSays: () => "half" }));
    expect(query(".arx-transport-value").textContent).toBe("half");
    expect(shown.offered("player-tempo")).toMatchObject({ value: 0, unit: "" });
  });
});

describe("the name in the middle of a ring", () => {
  /** As if each letter were so wide, and a line 1.2 of its size high. jsdom knows no sizes. */
  const sizes = { small: 9, text: 12, title: 16 } as const;
  const wideOf = (one: HTMLElement) => {
    const each = sizes[(one.dataset.arxFont ?? "small") as keyof typeof sizes];
    const words = one.textContent ?? "";
    const room = Number(/[\d.]+/.exec((one.parentElement as HTMLElement).style.getPropertyValue("--wide"))?.[0]);
    const whole = words.length * each;
    if (one.dataset.arxLines !== "2") {
      return { wide: whole, lines: 1 };
    }
    const longest = Math.max(...words.split(" ").map((word) => word.length * each));
    return { wide: Math.max(longest, Math.min(whole, room)), lines: Math.ceil(whole / room) };
  };
  let restore: () => void;
  beforeEach(() => {
    const own = ["scrollWidth", "offsetHeight"].map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const);
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get(this: HTMLElement) { return this.dataset.arxLines ? wideOf(this).wide : 0; } });
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get(this: HTMLElement) { return this.dataset.arxLines ? wideOf(this).lines * 14 : 0; } });
    const style = vi.spyOn(window, "getComputedStyle").mockImplementation(() => ({ lineHeight: "14px", getPropertyValue: () => "" }) as unknown as CSSStyleDeclaration);
    restore = () => {
      style.mockRestore();
      for (const [name, one] of own) {
        delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
        if (one) {
          Object.defineProperty(HTMLElement.prototype, name, one);
        }
      }
    };
  });
  afterEach(() => restore());
  const seen = (label: string, size: number, more: object = {}) => {
    const shown = show(<ColorPicker label={label} defaultHue={30} size={size} {...more} />, { width: 466, height: 466 });
    const text = [...document.querySelectorAll<HTMLElement>(".arx-color-words > span")].filter((one) => !one.hidden).map((one) => one.textContent);
    const heard = query(".arx-color").getAttribute("aria-label");
    shown.unmount();
    expect(heard).toBe(label);
    return text;
  };
  it("is there as a whole, or not at all", () => {
    for (const size of [420, 280, 150, 60]) {
      for (const more of [{}, { defaultSaturation: 80 }]) {
        expect(["Living room", undefined]).toContain(seen("Living room", size, more)[0]);
        expect(seen("Donaudampfschifffahrtsgesellschaft", size, more)).toEqual([]);
      }
    }
    expect(seen("Living room", 420)).toEqual(["Living room"]);
    expect(seen("Living room", 60)).toEqual([]);
  });
  it("isn't there with an empty middle", () => {
    expect(seen("Sofa", 420)).toEqual(["Sofa"]);
    expect(seen("Sofa", 420, { emptyMiddle: true })).toEqual([]);
    expect(seen("Sofa", 420, { emptyMiddle: true, defaultSaturation: 80 })).toEqual([]);
  });
});

// --- What is seen of a roll (250) -----------------------------------------------------------------------------------------------------------------------------

it("an app that follows what plays doesn't pull the view of a roll from under a finger", () => {
  const seen = vi.fn();
  const lead = (view: number, at: number) => <PianoRoll label="Lead" tools length={16} zoom={2} view={view} notes={[{ id: "a", note: 72, at, length: 1 }]} onView={seen} />;
  const shown = show(lead(2, 0));
  const roll = query(".arx-roll");
  place(query(".arx-roll-plot"), { width: 400, height: 300 });
  finger("Down", roll, 300, 280);
  shown.again(lead(4, 0)); // It has moved nothing yet
  finger("Move", roll, 250, 280);
  const [, first] = seen.mock.lastCall as number[];
  expect(first).toBeCloseTo(3, 5); // From where it was when the finger came down
  shown.again(lead(8, 1));
  expect(shown.offered("lead")).toMatchObject({ items: [{ label: expect.stringContaining("beat 2") as unknown }] });
  finger("Move", roll, 200, 280);
  expect((seen.mock.lastCall as number[])[1]).toBeCloseTo(4, 5);
  shown.again(lead(0, 1));
  finger("Up", roll, 200, 280);
  seen.mockClear();
  finger("Down", roll, 300, 280);
  finger("Move", roll, 250, 280);
  expect((seen.mock.lastCall as number[])[1]).toBeCloseTo(1, 5); // And then it is what the app said last
});

// --- An agent's patterns (251, 253) -----------------------------------------------------------------------------------------------------------------------------

describe("an agent's patterns", () => {
  const basic = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json";
  const regex = (pattern: string) => ({ "@call": "regex", catalogId: basic, args: { value: { "@path": "/long" }, pattern } });
  it("have a sum of their own for what a person does, and another one for the drawing after it", () => {
    const agent = new Agent();
    const slow = (i: number) => `a{0,133}${"bcdefgh"[i]}`; // Each another one, as what was found once costs nothing
    const fields = [0, 1, 2, 3].map((i) => ({ id: `f${i}`, component: "TextField", label: `F${i}`, "@checks": [{ condition: regex(slow(i)) }] }));
    const event = { name: "is", context: { one: regex(slow(4)), two: regex(slow(5)) } };
    const long = "a".repeat(1500);
    const first = agent.step({ send: { version: "1.0", createSurface: { surfaceId: "main", catalogId: "https://arxenal.net/a2ui/arxenal.catalog.json", components: [{ id: "root", component: "Page", children: [...fields.map(({ id }) => id), "go"] }, ...fields, { id: "go", component: "Button", label: "Go", onPress: { event } }], dataModel: { long } } } });
    const pressed = agent.step({ do: { on: "main", operate: { id: "go", op: "invoke" } } });
    expect(pressed.shows).toEqual(first.shows);
    expect(pressed.sends.filter(({ message }) => "error" in message)).toEqual([]);
    expect(pressed.sends).toHaveLength(1);
  });
});
