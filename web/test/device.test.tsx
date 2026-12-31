// What an app on a phone asked for: no dial, a ring that has room for its handle, a colon between its wheels, and an app that answers late while a finger is still down
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { type ReactNode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AlphaSlider, Button, CardHand, Cell, CellGrid, Channels, ColorPicker, Fader, GradientField, Page, Pager, Radial, ReorderList, Sheet, Slider, Stepper, TextField, TimePicker, Toggle, Weekdays,
} from "../src/index.ts";
import { specimens } from "../demo/specimens.tsx";
import { drag, lastTo, place, query, show, tap, toldTo } from "./help.tsx";

afterEach(cleanup);

const marks = () => document.querySelectorAll("[data-arx-mark]").length;

describe("the ring of a colour picker", () => {
  /** How far each circle reaches from the middle, with half of its line. */
  const reach = () => {
    const svg = query(".arx-color > svg");
    const size = Number(svg.getAttribute("viewBox")?.split(" ")[2]);
    return [...svg.querySelectorAll("circle")].map((one) => {
      const [y, r] = [Number(one.getAttribute("cy")), Number(one.getAttribute("r"))];
      expect(r).toBeGreaterThan(0);
      return (size / 2 - y + r + (one.matches(".arx-color-held") ? 1.5 : 0)) / (size / 2);
    });
  };
  it.each([
    ["a round screen", { width: 466, height: 466, round: true }, 0],
    ["a phone", { width: 390, height: 844, round: false }, 0],
    ["a tiny one", { width: 128, height: 64, round: false, skin: "ink" }, 0],
    ["one that is small", { width: 390, height: 844, round: false }, 120],
    ["one that is very small", { width: 390, height: 844, round: false }, 48],
    ["one that is large", { width: 800, height: 800, round: false }, 700],
  ] as const)("has room for its handle on %s, also while that is held", (_, props, size) => {
    const shown = show(<><ColorPicker label="Lamp" size={size} defaultAlpha={50} defaultSaturation={60} /><Button label="Next" /></>, props);
    expect(Math.max(...reach())).toBeLessThanOrEqual(1);
    shown.turn(1);
    shown.press();
    expect(document.querySelectorAll(".arx-color-held")).toHaveLength(1);
    expect(Math.max(...reach())).toBeLessThanOrEqual(1);
  });

  it("is touched where it is drawn", () => {
    const told = vi.fn();
    show(<ColorPicker label="Lamp" size={466} defaultHue={0} defaultLight={50} onChange={told} />);
    const picker = query(".arx-color");
    place(picker, { width: 466, height: 466 });
    const circles = [...document.querySelectorAll(".arx-color > svg g > circle")];
    const hue = 233 - Number(circles[0]?.getAttribute("cy"));
    tap(picker, 233 + hue, 233);
    expect(lastTo(told)[1]).toBe(90);
    // The other handle, straight up from the middle: the middle of its way
    const light = 233 - Number([...document.querySelectorAll(".arx-color > svg g > circle")].at(-1)?.getAttribute("cy"));
    tap(picker, 233 + light * Math.sin(Math.PI / 4), 233 - light * Math.cos(Math.PI / 4));
    expect(lastTo(told)[1]).toBe(90);
    expect(lastTo(told)[3]).toBeGreaterThan(50);
  });
});

it("the colon of a time is between its wheels in the page", () => {
  show(<TimePicker label="Wake up" twelve />);
  expect([...query(".arx-time").children].slice(0, 4).map((one) => one.className)).toEqual(["arx-wheel", "arx-time-colon", "arx-wheel", "arx-time-half"]);
});

describe("a stage without a dial", () => {
  const none = { dial: "none" } as const;

  it("draws no mark after a finger, and a stage with one does", () => {
    const both = <Page><Slider label="Light" defaultValue={40} /><Toggle label="Fan" /></Page>;
    const shown = show(both, none);
    const slider = query(".arx-slider");
    for (const one of [slider, query("[role=switch]")]) {
      tap(one);
      expect(marks()).toBe(0);
    }
    drag(slider, [[10, 10], [60, 10], [90, 10]], false);
    expect(marks()).toBe(0);
    expect(document.querySelectorAll("[data-arx-strong]")).toHaveLength(1); // While the finger is on it
    fireEvent.pointerUp(slider, { pointerId: 1, clientX: 90, clientY: 10 });
    expect(document.querySelectorAll("[data-arx-strong]")).toHaveLength(0);
    shown.unmount();
    show(both);
    tap(query(".arx-slider"));
    expect(marks()).toBe(1);
  });

  it("shows where keys are, from the first one on, and forgets it with the next touch", () => {
    const light = vi.fn();
    show(<Page><Slider label="Light" defaultValue={40} onChange={light} /><Toggle label="Fan" /></Page>, none);
    tap(query(".arx-slider"));
    const range = screen.getByRole("slider");
    act(() => range.focus());
    tap(query(".arx-slider"));
    expect(marks()).toBe(0);
    fireEvent.keyDown(range, { key: "ArrowUp" });
    expect(lastTo(light)).toEqual([41]); // It goes on from what the finger had
    expect(query(".arx-slider").dataset.arxMark).toBe("held");
    tap(query("[role=switch]"));
    expect(marks()).toBe(0);
    fireEvent.keyDown(query("[role=switch]"), { key: "Enter" });
    expect(query("[role=switch]").dataset.arxMark ?? query("[data-arx-mark]").dataset.arxMark).toBe("shown");
  });

  it("shows what Tab came to", () => {
    show(<Page><Slider label="Light" /><Toggle label="Fan" /></Page>, none);
    act(() => query("[role=switch]").focus());
    expect(marks()).toBe(1);
  });

  it("still says which field is typed into", () => {
    show(<Page><TextField label="Name" /></Page>, none);
    const input = query("input");
    fireEvent.pointerDown(input, { pointerId: 1 });
    act(() => input.focus());
    fireEvent.pointerUp(input, { pointerId: 1 });
    fireEvent.click(input, { detail: 1 });
    expect(marks()).toBe(1);
  });

  it("goes back at once from what a finger touched, by the app and by Escape", () => {
    const closed = vi.fn();
    const sheet = <Sheet title="Light" onClosed={closed}><Slider label="Much" /></Sheet>;
    const shown = show(<Page><Button label="A" /></Page>, none);
    expect(shown.back()).toBe(false);
    shown.again(<Page><Slider label="Light" /><Button label="A" /></Page>);
    tap(query(".arx-slider"));
    expect(shown.stage.held()).toBe(true);
    expect(shown.back()).toBe(false); // Nothing is open, so the app may leave
    expect(shown.stage.held()).toBe(false);
    shown.again(<Page><Button label="A" />{sheet}</Page>);
    const input = query(".arx-layer .arx-slider input");
    tap(query(".arx-layer .arx-slider"));
    act(() => input.focus());
    tap(query(".arx-layer .arx-slider"));
    expect(shown.stage.held()).toBe(true);
    fireEvent.keyDown(input, { key: "Escape" });
    expect(closed).toHaveBeenCalledOnce();
  });

  it("has nothing that looks as if it waited to be turned", () => {
    const shown = show(
      <Page>
        <TimePicker label="Time" />
        <Stepper label="Many" units={[{ label: "g" }, { label: "kg" }]} />
        <Pager count={5} />
        <ReorderList label="Order" items={[{ label: "One" }, { label: "Two" }]} />
        <CardHand label="Hand" cards={[{ card: "7H" }, { card: "2S" }]} />
        <CellGrid label="Pads" rows={[{ label: "A" }]} columns={[{ label: "1" }, { label: "2" }]} />
        <ColorPicker label="Lamp" />
        <Fader label="Level" />
      </Page>,
      none,
    );
    for (const one of document.querySelectorAll<HTMLElement>(".arx-time, .arx-stepper-box, .arx-pager, .arx-order-row, .arx-hand-card, .arx-cell, .arx-color, .arx-fader")) {
      tap(one);
      expect(document.querySelectorAll("[data-arx-mark], [data-arx-taken], .arx-wheel-window[data-arx-held], .arx-stepper-value[data-arx-held], .arx-pager-text[data-arx-held], .arx-color-held"), one.className).toHaveLength(0);
    }
    expect(query(".arx-cells .arx-head").textContent).toContain("Pads");
    expect(query(".arx-color-words").textContent).toBe("Lamp");
    shown.unmount();
    show(<Radial items={[{ label: "One", icon: "sun" }, { label: "Two", icon: "moon" }]} />, none);
    tap(query(".arx-radial-one"));
    expect(document.querySelectorAll('.arx-radial-one[data-arx-variant="solid"]')).toHaveLength(0);
  });

  it("opens a colour of a gradient with the first tap", () => {
    show(<GradientField label="Sky" defaultValue="#000000 0%, #ffffff 100%" />, none);
    tap(query(".arx-gradient .arx-handle"));
    expect(document.querySelector(".arx-color")).not.toBeNull();
  });

  it("lets a page scroll over a slider that was touched before", () => {
    const told = vi.fn();
    show(<Slider label="Light" onChange={told} />, none);
    tap(query(".arx-slider"));
    place(query(".arx-slider .arx-rail-track"), { width: 100, height: 10 });
    place(query(".arx-slider .arx-track"), { width: 100, height: 10 });
    told.mockClear();
    drag(query(".arx-slider"), [[80, 5], [81, 40], [81, 80]], false);
    expect(told).not.toHaveBeenCalled();
    fireEvent.pointerCancel(query(".arx-slider"), { pointerId: 1 });
    // One that began across goes on whichever way
    drag(query(".arx-slider"), [[20, 5], [40, 5], [60, 90]]);
    expect(lastTo(told)).toEqual([60]);
  });

  it("is touched, also when it is tiny, and can't have a dial that only turns", () => {
    const { stage } = show(<Button label="A" />, { ...none, width: 128, height: 64, round: false, dialTurnsOnly: true });
    expect([stage.metrics.input, stage.keyboard, stage.dialTurnsOnly]).toEqual(["touch", "platform", false]);
  });

  it("draws no mark after a tap on anything that there is", () => {
    for (const one of specimens) {
      const shown = show(one.screen ? one.view() : <Page>{one.view()}</Page>, { ...none, width: 390, height: 700, round: false });
      for (const each of [...document.querySelectorAll<HTMLElement>(".arx-stage [data-arx-own], .arx-stage button")].slice(0, 12)) {
        tap(each);
        const drawn = [...document.querySelectorAll<HTMLElement>("[data-arx-mark]")].filter((mark) => !mark.closest(".arx-field, .arx-field-box"));
        expect(drawn.map((mark) => mark.className), one.name).toEqual([]);
      }
      shown.unmount();
    }
  });
});

describe("an app that answers late", () => {
  /** Draws again without knowing yet what the hand did, until the test answers. */
  function late<T>(first: T, view: (value: T, told: (...all: unknown[]) => void) => ReactNode) {
    const told = vi.fn();
    let answer: (value: T) => void = () => {};
    const App = () => {
      const [value, set] = useState(first);
      answer = set;
      return view(value, told);
    };
    show(<App />);
    return { told, answer: (value: T) => act(() => answer(value)) };
  }
  const finger = (element: Element, kind: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel", x: number, y: number) => fireEvent[kind](element, { pointerId: 1, button: 0, clientX: x, clientY: y });
  const range = (name: string) => Number((screen.getByRole("slider", { name }) as HTMLInputElement).value);

  it("doesn't take a channel from under a finger, and says the others meanwhile", () => {
    const { told, answer } = late("#102030", (value, onChange) => <Channels label="Paint" value={value} onChange={onChange} />);
    const tracks = query(".arx-tracks");
    document.querySelectorAll("[data-row]").forEach((row, i) => place(row, { y: 20 * i, width: 300, height: 20 }));
    document.querySelectorAll("[data-band]").forEach((band, i) => place(band, { y: 20 * i, width: 255, height: 20 }));
    finger(tracks, "pointerDown", 30, 10);
    finger(tracks, "pointerMove", 100, 10);
    const first = toldTo(told).at(-1)?.[0] as string;
    finger(tracks, "pointerMove", 200, 10);
    const red = range("Paint, red");
    expect(red).toBeGreaterThan(180);
    answer(first); // For where it was on its way
    expect(range("Paint, red")).toBe(red);
    answer("#0a8030"); // Somebody else changed the green
    expect([range("Paint, red"), range("Paint, green")]).toEqual([red, 0x80]);
    finger(tracks, "pointerMove", 201, 10);
    expect(toldTo(told).at(-1)?.[0]).toMatch(/^#..8030$/);
    finger(tracks, "pointerUp", 201, 10);
    expect(range("Paint, red")).toBe(0x0a); // What the app says, as always
  });

  it.each(["hsv", "hsl"] as const)("keeps the other parts of a colour in %s as they are when it answers late", (space) => {
    const { told, answer } = late("#406080", (value, onChange) => <Channels label="Paint" space={space} value={value} onChange={onChange} />);
    const tracks = query(".arx-tracks");
    document.querySelectorAll("[data-row]").forEach((row, i) => place(row, { y: 20 * i, width: 300, height: 20 }));
    document.querySelectorAll("[data-band]").forEach((band, i) => place(band, { y: 20 * i, width: 200, height: 20 }));
    const hue = range("Paint, hue");
    finger(tracks, "pointerDown", 100, 30);
    for (const x of [80, 40, 12]) {
      finger(tracks, "pointerMove", x, 30);
    }
    const saturation = range("Paint, saturation");
    for (const [value] of toldTo(told).slice(0, -1)) {
      answer(value as string);
      expect([range("Paint, hue"), range("Paint, saturation")]).toEqual([hue, saturation]);
    }
  });

  it("doesn't take how much can be seen through from under a finger", () => {
    const { answer } = late(20, (value, onChange) => <AlphaSlider label="Clear" value={value} onChange={onChange} />);
    const tracks = query(".arx-tracks");
    place(query("[data-row]"), { width: 100, height: 20 });
    place(query("[data-band]"), { width: 100, height: 20 });
    finger(tracks, "pointerDown", 20, 10);
    finger(tracks, "pointerMove", 80, 10);
    const now = range("Clear");
    expect(now).toBeGreaterThan(70);
    answer(40);
    expect(range("Clear")).toBe(now);
    finger(tracks, "pointerUp", 80, 10);
    expect(range("Clear")).toBe(40);
  });

  it("doesn't take a hue from under a finger on the ring, and says the light meanwhile", () => {
    const { told, answer } = late({ hue: 0, light: 50 }, (value, onChange) => <ColorPicker label="Lamp" size={466} {...value} onChange={onChange} />);
    const picker = query(".arx-color");
    place(picker, { width: 466, height: 466 });
    finger(picker, "pointerDown", 243, 16);
    finger(picker, "pointerMove", 400, 100);
    finger(picker, "pointerMove", 450, 233);
    expect(range("Lamp, hue")).toBe(90);
    answer({ hue: toldTo(told)[0]?.[1] as number, light: 50 });
    expect(range("Lamp, hue")).toBe(90);
    answer({ hue: 10, light: 70 });
    expect([range("Lamp, hue"), range("Lamp, lightness")]).toEqual([90, 70]);
    finger(picker, "pointerCancel", 450, 233);
    expect([range("Lamp, hue"), range("Lamp, lightness")]).toEqual([10, 70]);
  });

  it("takes neither of the two that a finger has in a square", () => {
    const { answer } = late({ hue: 200, saturation: 50, light: 50 }, (value, onChange) => <ColorPicker label="Paint" layout="square" {...value} onChange={onChange} />);
    const picker = query(".arx-color");
    document.querySelectorAll("[data-row]").forEach((row, i) => place(row, { x: 120 * i, width: 100, height: 100 }));
    place(query(".arx-color-square"), { width: 100, height: 100 });
    finger(picker, "pointerDown", 50, 50);
    finger(picker, "pointerMove", 70, 30);
    finger(picker, "pointerMove", 91, 20);
    const both = () => [range("Paint, saturation"), range("Paint, value")];
    expect(both()).toEqual([91, 80]);
    answer({ hue: 200, saturation: 60, light: 40 });
    expect(both()).toEqual([91, 80]);
    answer({ hue: 90, saturation: 60, light: 40 });
    expect([range("Paint, hue"), ...both()]).toEqual([90, 91, 80]);
  });

  it("doesn't turn a wheel under a finger, and what it says of the other one counts", () => {
    const { told, answer } = late({ hour: 3, minute: 10 }, (value, onChange) => <TimePicker label="Time" {...value} onChange={onChange} />);
    const time = query(".arx-time");
    place(query('[data-part="1"]'), { x: 200, width: 100, height: 100 });
    const at = () => Number(query('[data-part="0"] .arx-wheel-rows').style.getPropertyValue("--at"));
    finger(time, "pointerDown", 50, 200);
    finger(time, "pointerMove", 50, 200 - 2 * 56);
    expect(at()).toBeCloseTo(5);
    answer({ hour: 9, minute: 30 }); // For what was done before
    expect(at()).toBeCloseTo(5);
    expect(range("Time, minutes")).toBe(30);
    finger(time, "pointerMove", 50, 200 - 3 * 56);
    expect(at()).toBeCloseTo(6);
    finger(time, "pointerUp", 50, 200 - 3 * 56);
    expect(lastTo(told)).toEqual([6, 30]);
    expect(range("Time, hours")).toBe(9);
    // A finger that is on it and hasn't moved yet goes on from what the app says
    finger(time, "pointerDown", 50, 200);
    answer({ hour: 12, minute: 30 });
    finger(time, "pointerMove", 50, 200 - 56);
    expect(at()).toBeCloseTo(13);
  });

  it("doesn't take back an amount that is turned while a pad is held", () => {
    const { told, answer } = late(0.5, (amount, onAmount) => <Cell label="Pad" on amount={amount} step={0.1} onAmount={onAmount} />);
    const pad = query(".arx-cell");
    finger(pad, "pointerDown", 5, 5);
    const roll = () => fireEvent.keyDown(pad, { key: "ArrowUp" });
    roll();
    roll();
    roll();
    expect(toldTo(told).map(([amount]) => amount)).toEqual([0.6, 0.7, 0.8]);
    answer(0.6);
    expect(range("Pad, amount")).toBe(0.8);
    finger(pad, "pointerUp", 5, 5);
    expect(range("Pad, amount")).toBe(0.6);
  });

  it("goes on with a day of the week: a tap is over before anybody can answer", () => {
    const { told, answer } = late<string[]>([], (days, onChange) => <Weekdays label="Bins" days={days} onChange={onChange} />);
    const monday = screen.getByRole("button", { name: "Monday" });
    finger(monday, "pointerDown", 1, 1);
    answer(["tuesday"]);
    finger(monday, "pointerUp", 1, 1);
    fireEvent.click(monday, { detail: 1 });
    expect(lastTo(told)).toEqual([["monday", "tuesday"]]);
    expect(monday.getAttribute("aria-pressed")).toBe("false"); // As everywhere until the app says so
    answer(["monday", "tuesday"]);
    expect(monday.getAttribute("aria-pressed")).toBe("true");
  });
});
