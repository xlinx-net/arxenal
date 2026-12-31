// What came with the fifth round, beyond the catalogue's cases: what isn't known, what is said, and what a finger, a keyboard and React do
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, screen } from "@testing-library/react";
import { createElement, createRef, type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { catalogue } from "../scripts/generate.ts";
import {
  Altimeter, type AltimeterHandle, Barometer, type BarometerHandle, BottomBar, Button, type Choice, Clock, type ClockHandle, Compass, type CompassHandle, DatePicker, type DatePickerHandle, Distance, type DistanceHandle, Drawer, Level, type LevelHandle, Pad,
  type PadHandle, Pager, Pulse, type PulseHandle, ReorderList, Scale, type ScaleHandle, Signal, Tank, Thermometer, type ThermometerHandle, UsageBar, Weekdays, Wheel, type WheelHandle,
} from "../src/index.ts";
import { App, componentOf } from "./entries.tsx";
import { by, drag, place, query, show, tap, toldTo, lastTo } from "./help.tsx";

const says = (component: string, options: object = {}): string => {
  const app = new App([{ component, ...options }]);
  const words = Object.values(app.reads())[0] ?? "";
  app.shown.unmount();
  return words;
};
const rotation = (selector: string) => Number(/rotate\((-?[\d.]+)deg\)/.exec(query(selector).style.transform)?.[1]);

describe("what isn't known", () => {
  const sensors = catalogue.components.filter((one) => one.also?.includes("sensor"));

  it.each(sensors.map((one) => [one.name, one] as const))("%s says so in words, draws two hyphens or nothing, and never 0", (name, one) => {
    const nullable = one.options.filter((option) => option.nullable).map((option) => option.name);
    for (const nothing of [undefined, null, Number.NaN]) {
      const values = Object.fromEntries(nullable.map((option) => [option.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase()), nothing]));
      if (name === "presence" && Number.isNaN(nothing)) {
        continue; // Somebody is there or not: that is no number
      }
      const shown = show(createElement(componentOf(name), { ...values, label: "It" }));
      expect(query("[role=img]").getAttribute("aria-label")).toBe("It: not known");
      // The pressure at sea level is known, whatever else isn't
      expect(query(".arx-sensed-shows").textContent?.replace("1013 hPa", "")).not.toMatch(/(?<!2)0/);
      shown.unmount();
    }
  });
  it("and 0 is 0", () => {
    expect(says("thermometer", { value: 0 })).toBe("0.0°C");
    expect(says("compass", { heading: 0 })).toBe("heading 0 degrees, north");
    expect(says("tank", { level: 0 })).toBe("0%");
    expect(says("scale", { weight: 0 })).toBe("0 g, stable");
    expect(says("distance", { value: 0 })).toBe("0.00 m");
  });
  it("comes, goes and comes again, and the hand is there at once", () => {
    const [ref, compass] = [createRef<ThermometerHandle>(), createRef<CompassHandle>()];
    show(<><Thermometer label="Attic" value={20} ref={ref} /><Compass heading={90} fixed ref={compass} /></>);
    const now = (value: number | null, feels?: number) => (act(() => ref.current?.set(value, feels)), ref.current?.reads());
    expect(now(null)).toBe("Attic: not known");
    expect(document.querySelector(".arx-tube-drop")).toBeNull();
    act(() => ref.current?.setAge(61));
    expect([now(21.25, 30), ref.current?.age()]).toEqual(["Attic: 21.3°C, feels like 30.0°C, 1 minute ago", 61]);
    act(() => ref.current?.setAge(null));
    expect(now(-0.04)).toBe("Attic: 0.0°C");
    act(() => compass.current?.set(null));
    expect(document.querySelector(".arx-compass .arx-face-value")).toBeNull();
  });
});

describe("what sensors say", () => {
  it.each([
    ["level", { x: 0.3, y: -0.4, two_axes: true }, "level"],
    ["level", { x: 0.3, y: -0.5, two_axes: true }, "0.3° higher at the right, 0.5° higher at the bottom"],
    ["compass", { heading: 350, target: 10 }, "heading 350 degrees, north, target 10 degrees, 20° to the right"],
    ["compass", { heading: 10.4, target: 10 }, "heading 10 degrees, north, target 10 degrees, straight on"],
    ["axes", { x: 3, y: 4, z: 12, unit: "g", step: 0.1 }, "x 0.3 g, y 0.4 g, z 1.2 g, in all 1.3 g"],
    ["barometer", { value: 1000, samples: [{ at: 0, value: 1006.1 }, { at: 10800, value: 1000 }] }, "1000 hPa, falling very rapidly, 6.1 hPa in 3 hours"],
    ["barometer", { value: 1000, samples: [{ at: 0, value: 1000.04 }, { at: 10800, value: 1000 }] }, "1000 hPa, steady"],
    ["barometer", { value: 1000, samples: [{ at: 1, value: 1006 }, { at: 10800, value: 1000 }] }, "1000 hPa"],
    ["light_level", { kind: "uv", value: 2.5 }, "UV index: 3, moderate"],
    ["light_level", { kind: "uv", value: 2.4 }, "UV index: 2, low"],
    ["air_quality", { value: 999.6 }, "CO2: 1000 ppm, fair"],
    ["air_quality", { value: 700, zones: [{ from: 0, to: 600, word: "good" }, { from: 600, to: 5000, word: "Open a window" }] }, "CO2: 700 ppm, Open a window"],
    ["wind", { speed: 40, unit: "kmh" }, "144 km/h, hurricane"],
    ["wind", { speed: 5, zones: [] }, "5.0 m/s"],
    ["battery", { level: 20, left: 45 }, "20%, low, 45 seconds left"],
    ["battery", { level: 21, charging: true, left: 5400 }, "21%, charging, 1 hour, 30 minutes until full"],
    ["battery", { level: 130 }, "100%"],
    ["position", { fix: "two", satellites: 4, latitude: -33.85678, longitude: 151.2153, form: "seconds" }, "2D fix, 4 satellites, 33° 51' 24.4\" S, 151° 12' 55.1\" E"],
    ["position", { fix: "three", latitude: 95, speed: 5 }, "3D fix"],
    ["power_meter", { voltage: 12 }, "voltage 12.00 V, current not known, power not known"],
    ["scale", { weight: 400, stable: false, tare: 100, capacity: 500, unit: "kg" }, "0.40 kg, settling, tare 0.10 kg"],
    ["scale", { weight: 401, tare: 100, capacity: 500, unit: "kg" }, "too heavy, tare 0.10 kg"],
    ["pulse", { rate: 1, oxygen: 97.6 }, "1 beat per minute, oxygen 98%"],
    ["signal", { dbm: -80, shows_dbm: true, none_at: -120, best_at: -40 }, "Signal: 3 of 4 bars, -80 dBm"],
    ["signal", { dbm: -80 }, "Signal: 1 of 4 bars"],
    ["clock", { time: "24:00" }, "not known"],
    ["clock", { time: "0:05", twelve: true }, "12:05 AM"],
  ] as const)("%s %o", (component, options, words) => expect(says(component, options)).toBe(words));

  it("by its methods", () => {
    const [level, barometer, distance, scale, pulse, clock] = [createRef<LevelHandle>(), createRef<BarometerHandle>(), createRef<DistanceHandle>(), createRef<ScaleHandle>(), createRef<PulseHandle>(), createRef<ClockHandle>()];
    show(
      <>
        <Level x={0} ref={level} />
        <Barometer value={1000} ref={barometer} />
        <Distance value={0.8} min={0.05} nearAt={0.8} ref={distance} />
        <Scale weight={5} capacity={10} ref={scale} />
        <Pulse rate={60} ref={pulse} />
        <Clock ref={clock} />
      </>,
    );
    expect([level.current?.known(), level.current?.isLevel(), distance.current?.isNear(), scale.current?.tooHeavy(), barometer.current?.change()]).toEqual([true, true, true, false, null]);
    act(() => {
      level.current?.set(null, null);
      distance.current?.set(0.01);
      scale.current?.setTare(6);
      barometer.current?.setSamples([{ at: 0, value: 998 }, { at: 10800, value: 1000 }]);
      pulse.current?.setWorn(false);
      pulse.current?.setWorn(true);
    });
    expect([level.current?.isLevel(), distance.current?.inRange(), scale.current?.tooHeavy(), barometer.current?.change()]).toEqual([false, false, true, 2]);
    expect(pulse.current?.reads()).toBe("not known"); // What was measured before is gone
    let told: unknown[] = [];
    act(() => void (told = [clock.current?.set("9:05"), clock.current?.set("9:5")]));
    expect([...told, clock.current?.known()]).toEqual([true, false, false]);
  });

  it("in another language, by the same ids, with the button named as well", () => {
    const shown = show(<Compass label="Kurs" heading={90} onCalibrate={() => {}} />, { language: "de", words: { east: "Ost", heading: "{point}, {n} Grad", calibrate: "Abgleichen", east_short: "O" } });
    expect(query("[role=img]").getAttribute("aria-label")).toBe("Kurs: Ost, 90 Grad");
    expect([shown.ids(), screen.getByRole("button").getAttribute("aria-label")]).toEqual([["kurs-calibrate"], "Abgleichen"]);
  });
});

describe("what moves on the screen", () => {
  it("turns the shorter way, also through north and however often", () => {
    const ref = createRef<CompassHandle>();
    show(<Compass heading={350} fixed ref={ref} />);
    const needle = ".arx-moves[data-arx-tone=primary]";
    const to = (heading: number) => (act(() => ref.current?.set(heading)), rotation(needle));
    expect([rotation(needle), to(10), to(200), to(10), to(350)]).toEqual([350, 370, 200, 370, 350]);
  });
  it("is nothing by itself: no clock, no timer and no sensor of the browser is in what draws them", () => {
    for (const name of ["sensed", "orient", "weather", "power", "near", "days", "moves", "shares"]) {
      const source = readFileSync(join(import.meta.dirname, `../src/components/${name}.tsx`), "utf8");
      expect(source, name).not.toMatch(/Date\.|new Date|performance|setTimeout|setInterval|requestAnimationFrame|geolocation|DeviceMotion|DeviceOrientation|getBattery|navigator/);
    }
  });
});

describe("a part that another component brings", () => {
  it("has the id that was kept for it, whatever else is called so", () => {
    const zero = vi.fn();
    const ui = (id?: string) => (
      <>
        <Button label="Flour tare" />
        <Scale label="Flour" id={id} onTare={() => zero(1)} />
        <Scale label="Flour" onTare={() => zero(2)} />
      </>
    );
    const shown = show(ui());
    expect(shown.ids()).toEqual(["flour-tare", "flour-2-tare", "flour-3-tare"]);
    shown.operate("flour-3-tare", { op: "invoke" });
    expect(toldTo(zero)).toEqual([[2]]);
    shown.again(ui("bag"));
    expect(shown.ids()).toEqual(["flour-tare", "bag-tare", "flour-3-tare"]);
  });
  it("isn't inside the picture that a screen reader hears, and goes with what it is a part of", () => {
    const ui = (disabled: boolean) => <Level label="Table" x={1} onZero={() => {}} disabled={disabled} whyDisabled="Asleep" />;
    const shown = show(ui(false));
    expect(query("[role=img]").querySelector("button")).toBeNull();
    shown.again(ui(true));
    expect(shown.offered("table-zero")).toMatchObject({ enabled: false, why: "Asleep" });
    shown.again(<Level label="Table" x={1} />);
    expect(shown.ids()).toEqual([]);
  });
});

describe("the altimeter's pressure at sea level", () => {
  it("is what the app says, within what was ever measured, and isn't told what it said", () => {
    const [ref, told] = [createRef<AltimeterHandle>(), vi.fn()];
    const ui = (reference: number) => <Altimeter label="Height" pressure={954.6} reference={reference} onReference={told} ref={ref} />;
    const shown = show(ui(1021));
    shown.operate("height-reference", { op: "nudge", delta: 1 });
    expect(told).toHaveBeenCalledWith(1022, by);
    shown.again(ui(1021)); // The app didn't take it
    expect([ref.current?.reference(), shown.offered("height-reference")]).toMatchObject([1021, { value: 1021 }]);
    shown.unmount();
    show(<Altimeter pressure={954.6} onReference={told} ref={ref} />);
    act(() => ref.current?.setReference(5000));
    expect([ref.current?.reference(), told.mock.calls.length]).toEqual([1085, 1]);
  });
});

describe("a pad", () => {
  const setUp = (more: object = {}) => {
    const [ref, told] = [createRef<PadHandle>(), vi.fn()];
    const shown = show(<><Pad label="Camera" defaultX={7} defaultY={3} step={5} onChange={told} ref={ref} {...more} /><Button label="Next" /></>);
    const surface = query(".arx-pad-surface");
    place(surface, { x: 100, y: 100, width: 240, height: 240 }); // 200 from end to end, as it has 20 around it
    return { ref, told, shown, surface };
  };
  it("is one surface for a finger, which sets both", () => {
    const { told, surface, shown } = setUp();
    tap(surface, 170, 170);
    expect(lastTo(told)).toEqual([-50, 50]);
    drag(surface, [[170, 170], [200, 200], [999, 999]]);
    expect([lastTo(told), shown.stage.held()]).toEqual([[100, -100], true]);
  });
  it("is two ranges for a keyboard, whose arrows go where they point", () => {
    const { told, shown } = setUp();
    const [x, y] = screen.getAllByRole("slider");
    expect([x?.getAttribute("aria-label"), y?.getAttribute("aria-label")]).toEqual(["Camera, x", "Camera, y"]);
    act(() => x?.focus());
    expect(shown.stage.held()).toBe(true);
    fireEvent.keyDown(x as Element, { key: "ArrowRight" });
    expect(lastTo(told)).toEqual([10, 3]); // The one that nobody touched stays as the app gave it
    fireEvent.keyDown(x as Element, { key: "ArrowUp" });
    expect([lastTo(told), document.activeElement]).toEqual([[10, 5], y]);
  });
  it("takes two dials, without the focus going there", () => {
    const { ref, told, shown } = setUp();
    act(() => ref.current?.nudge(1, -1));
    expect([lastTo(told), shown.stage.focused()]).toEqual([[10, 0], null]);
    act(() => ref.current?.set(1, 2));
    expect([ref.current?.x(), ref.current?.y(), told.mock.calls.length]).toEqual([1, 2, 1]);
  });
});

describe("a list in an order", () => {
  const items: Choice[] = [{ label: "Radio" }, { label: "Phone" }, { label: "Radio" }];
  const rows = () => [...document.querySelectorAll<HTMLElement>(".arx-order-row")];
  const labels = () => rows().map((one) => one.textContent);
  const lay = () => rows().forEach((one, i) => place(one, { y: i * 50, width: 300, height: 50 }));

  it("is dragged by its handle only, and the dial goes with it", () => {
    const told = vi.fn();
    const shown = show(<ReorderList label="Sources" defaultItems={items} onChange={told} />);
    lay();
    const list = query(".arx-order");
    drag(list, [[20, 20], [20, 60], [20, 130]]);
    expect(told).not.toHaveBeenCalled(); // That was for the page
    drag(list, [[290, 20], [290, 40], [290, 75]]);
    expect([lastTo(told), labels()]).toEqual([[["phone", "radio", "radio-2"]], ["Phone", "Radio", "Radio"]]);
    expect([shown.stage.focusedStop(), document.querySelector("[data-arx-taken]")]).toEqual([1, null]);
  });
  it("by keys: the arrows go from one to the next, and move only what was taken", () => {
    const told = vi.fn();
    const shown = show(<><ReorderList label="Sources" defaultItems={items} onChange={told} /><Button label="Next" /></>);
    act(() => rows()[0]?.focus());
    const key = (name: string) => {
      fireEvent.keyDown(document.activeElement as Element, { key: name });
      fireEvent.keyUp(document.activeElement as Element, { key: name });
    };
    expect(shown.stage.held()).toBe(false);
    key("ArrowDown");
    expect([told.mock.calls.length, document.activeElement?.textContent]).toEqual([0, "Phone"]);
    key("Enter");
    expect(document.activeElement?.getAttribute("aria-pressed")).toBe("true");
    key("ArrowDown");
    expect([lastTo(told), document.activeElement?.textContent, screen.getByRole("status").textContent]).toEqual([[["radio", "radio-2", "phone"]], "Phone", "Phone, 3 of 3"]);
    key("Escape");
    expect([shown.stage.held(), screen.getByRole("status").textContent]).toEqual([false, ""]);
  });
  it("lets go of what is tapped again", () => {
    const shown = show(<><ReorderList label="Sources" defaultItems={items} /><Button label="Next" /></>);
    tap(rows()[1] as Element);
    expect(shown.stage.held()).toBe(true);
    tap(rows()[1] as Element);
    expect(shown.stage.held()).toBe(false);
  });
  it("is as the app says it", () => {
    const shown = show(<ReorderList label="Sources" items={items} />);
    shown.operate("sources-down", { op: "invoke", option: "radio" });
    shown.again(<ReorderList label="Sources" items={[...items]} />);
    expect(labels()).toEqual(["Radio", "Phone", "Radio"]);
  });
});

describe("a drawer", () => {
  function House({ told }: { told: (what: string) => void }): ReactNode {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button label="Menu" onPress={() => setOpen(true)} />
        {open && <Drawer title="House" chosen={1} choices={[{ label: "Kitchen" }, { label: "Hall" }]} onChange={(to) => told(`to ${to}`)} onClosed={() => { setOpen(false); told("closed"); }} />}
      </>
    );
  }
  it("takes the page's focus and gives it back, and what it covers can't be reached", () => {
    const told = vi.fn();
    const shown = show(<House told={told} />, { wholePage: true });
    const menu = screen.getByRole("button", { name: "Menu" });
    act(() => menu.focus());
    shown.press();
    expect(document.activeElement?.textContent).toBe("Hall");
    expect(query(".arx-screen").hasAttribute("inert")).toBe(true);
    expect(query("[role=dialog]").getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement?.getAttribute("aria-current")).toBe("page");
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    expect([document.querySelector("[role=dialog]"), document.activeElement, told.mock.calls]).toEqual([null, menu, [["closed"]]]);
  });
  it("closes before it says where somebody goes, and beside it", () => {
    const told = vi.fn();
    const shown = show(<House told={told} />, { round: false, height: 700 });
    const open = () => fireEvent.click(screen.getByRole("button", { name: "Menu" }));
    open();
    fireEvent.click(screen.getByRole("button", { name: "Kitchen" }));
    expect(toldTo(told)).toEqual([["closed"], ["to 0"]]);
    open();
    fireEvent.click(query(".arx-cover"));
    expect([shown.stage.isCovered(), lastTo(told)]).toEqual([false, ["closed"]]);
  });
});

describe("days, pages and places", () => {
  it("a wheel stays on its item by its id when the words change", () => {
    const ref = createRef<WheelHandle>();
    const ids = ["1", "2"];
    const shown = show(<Wheel label="Month" items={["January", "February"]} ids={ids} defaultChosen={1} ref={ref} />);
    const { key } = shown.stage.registry.document().contexts[0] ?? {};
    shown.again(<Wheel label="Month" items={["Januar", "Februar"]} ids={ids} defaultChosen={1} ref={ref} />);
    expect(shown.offered("month")).toMatchObject({ focused: 1, items: [{ id: "1", label: "Januar" }, { id: "2", label: "Februar" }] });
    act(() => ref.current?.setItems(["März", "Februar"], ["3", "2"]));
    expect([ref.current?.chosen(), shown.stage.registry.document().contexts[0]?.key]).toEqual([1, key]);
  });
  it("a date on wheels is what the app says, also if it says no to a change", () => {
    const [ref, told] = [createRef<DatePickerHandle>(), vi.fn()];
    const ui = <DatePicker label="Day" value="2026-01-31" onChange={told} ref={ref} />;
    const shown = show(ui);
    shown.operate("day-month", { op: "select", option: "2" });
    expect([lastTo(told), ref.current?.value()]).toEqual([["2026-02-28"], "2026-01-31"]);
    shown.again(<DatePicker label="Day" value="2090-05-01" onChange={told} ref={ref} />);
    expect([ref.current?.value(), shown.offered("day-day")]).toMatchObject(["2090-05-01", { focused: 0 }]);
    shown.again(<DatePicker label="Day" value="2250-05-01" onChange={told} ref={ref} />); // Its years never go by the value (321)
    expect([ref.current?.value(), shown.offered("day-year")]).toMatchObject(["2090-05-01", { total: 200 }]);
    let took: unknown;
    act(() => void (took = ref.current?.setValue("2026-02-30")));
    expect(took).toBe(false);
  });
  it("months are numbers where their names have no room", () => {
    const shown = show(<DatePicker label="Day" defaultValue="2026-12-28" />, { width: 128, height: 64, round: false });
    expect(shown.offered("day-month")).toMatchObject({ focused: 11, items: expect.arrayContaining([{ id: "12", label: "12", chosen: true }]) });
  });
  it("days are toggles that say whether they are on", () => {
    const told = vi.fn();
    show(<Weekdays label="Alarm" days={["monday"]} onChange={told} />);
    const [monday, tuesday] = screen.getAllByRole("button");
    fireEvent.click(tuesday as Element);
    expect(told).toHaveBeenCalledWith(["monday", "tuesday"], by);
    expect([monday, tuesday].map((one) => [one?.getAttribute("aria-label"), one?.getAttribute("aria-pressed")])).toEqual([["Monday", "true"], ["Tuesday", "false"]]);
  });
  it("a pager stops at its ends", () => {
    const told = vi.fn();
    show(<Pager defaultPage={1} count={3} onChange={told} />);
    const [before, after] = document.querySelectorAll<HTMLButtonElement>(".arx-pager-side");
    fireEvent.click(after as Element);
    expect([toldTo(told), after?.disabled, before?.disabled]).toEqual([[[2]], true, false]);
    expect(screen.getByRole("slider", { name: "Page" }).getAttribute("aria-valuetext")).toBe("3 of 3");
  });
  it("a bottom bar says where one is, and tells also when that is pressed", () => {
    const told = vi.fn();
    show(<BottomBar label="Go to" choices={[{ label: "Home" }, { label: "Light" }]} chosen={1} onChange={told} />);
    fireEvent.click(screen.getByRole("button", { current: "page" }));
    expect(told).toHaveBeenCalledWith(1, by);
  });
});

describe("drawings", () => {
  it("a part of nothing takes no room, and what isn't used stays empty", () => {
    show(<UsageBar label="Disk" total={100} shares={[{ label: "A", value: 25 }, { label: "B", value: Number.NaN }, { label: "C", value: -4 }, { label: "D", value: 25 }]} />);
    expect([...document.querySelectorAll<HTMLElement>(".arx-usage-part")].map((one) => [one.style.getPropertyValue("--from"), one.style.getPropertyValue("--to")])).toEqual([["0", "0.25"], ["0.25", "0.5"]]);
    expect(query(".arx-head-value").textContent).toBe("50 of 100");
  });
  it("a signal that isn't known lights no bar", () => {
    show(<Signal dbm={-40} known={false} showsDbm />);
    expect([document.querySelector(".arx-signal > [data-arx-on]"), query(".arx-signal-number").textContent]).toEqual([null, "--"]);
  });
  it("a tank isn't fuller than full", () => {
    show(<Tank level={140} />);
    expect(query(".arx-vessel-in > span").style.getPropertyValue("--to")).toBe("1");
  });
});
