// What came with the catalogue's eleventh round, beside its cases: how holes, lines, readings and words that go by are drawn and said, and what React does with a card that is disabled
import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type Affordance, BarChart, Button, Card, type CardHandle, Dialog, Envelope, Fader, type FaderHandle, LineChart, type LineChartHandle, Marquee, type MarqueeHandle, MixerStrip, type MixerStripHandle, Number as NumberField, Page, PianoRoll, type PianoRollHandle, Reading,
  type ReadingHandle, Slider, type SliderHandle, Sparkline, type SparklineHandle, Stage, type StageClock, Stepper, type StepperHandle, Text, Toast, Toggle, type ToggleHandle,
} from "../src/index.ts";
import { goneBy } from "../src/components/marquee.tsx";
import { drag, place, query, show, tap, toldTo } from "./help.tsx";

type Shown = ReturnType<typeof show>;
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const of = (shown: Shown, id: string) => shown.offered(id);
const rangeOf = (shown: Shown, id: string) => of(shown, id) as Extract<Affordance, { kind: "range" }>;
const stateOf = (shown: Shown, id: string) => shown.stage.registry.document().affordances.find((one) => one.id === id)?.state;

describe("holes", () => {
  it("nothing is drawn through them, and a value alone is a dot", () => {
    const line = createRef<SparklineHandle>();
    show(<Sparkline values={[5, 6, 7, null, 5, null, undefined as unknown as null, 5, Number.NaN, 4, 3]} marked={0} ref={line} />);
    expect(all(".arx-spark polyline").map((one) => one.getAttribute("points")?.split(" ").length)).toEqual([3, 2]);
    expect(all(".arx-spark-alone").map((one) => one.style.getPropertyValue("--x"))).toEqual(["0.4", "0.7"]);
    for (const [values, alone, dots] of [[[3], 1, 1], [[null, 3, null], 1, 0], [[null, null], 0, 0], [[], 0, 0]] as const) {
      act(() => line.current?.set([...values]));
      act(() => line.current?.mark(-1));
      expect([all(".arx-spark-alone").length, all(".arx-spark-dot").length, all("polyline").length], JSON.stringify(values)).toEqual([alone, dots, 0]);
    }
    expect(line.current?.reads()).toBe("Nothing yet");
    act(() => line.current?.set([1, 2]));
    act(() => line.current?.push(null));
    expect(line.current?.reads()).toBe("1 point, 2, 1 not known");
  });

  it("are no bar, and the others stay where they are", () => {
    show(<Sparkline bars values={[2, null, 4]} />);
    expect(all(".arx-spark-bar").map((one) => [one.dataset.arxNone !== undefined, one.style.getPropertyValue("--at")])).toEqual([[false, "0.5"], [true, "0"], [false, "1"]]);
  });

  it("of a chart are points that the dial goes to, with nothing drawn at them", () => {
    const shown = show(<LineChart label="Heat" points={[{ label: "A", value: 11 }, { label: "B", value: 12 }, { label: "C", value: null }, { label: "D", value: 14 }]} filled />);
    expect([all(".arx-chart-values").length, all(".arx-chart-area").length, all(".arx-chart-alone").length, all(".arx-chart-dot").length]).toEqual([1, 1, 1, 1]);
    shown.turn(1);
    shown.turn(-1);
    expect(all(".arx-chart-dot")).toHaveLength(0);
    expect(query(".arx-head-value").textContent).toBe("C: --"); // As it is written
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("C: not known");
    shown.again(<BarChart label="Heat" points={[{ value: null }, { value: 2 }]} />);
    expect(all(".arx-chart-bar")).toHaveLength(1);
  });
});

describe("a smallest step", () => {
  /** How much of its height a line takes. */
  const high = () => {
    const ys = all("polyline, .arx-chart-values").flatMap((one) => (one.getAttribute("points")?.split(" ").map((at) => Number(at.split(",")[1])) ?? one.getAttribute("d")?.slice(1).split("L").map((at) => Number(at.split(" ")[1])) ?? []));
    return Math.max(...ys) - Math.min(...ys);
  };
  it("keeps what hardly changes nearly flat, around the middle, and never what does", () => {
    const [still, wild] = [[21, 21.1, 21], [15, 25, 20]];
    const shown = show(<Sparkline values={still} leastStep={0.1} />);
    expect(high()).toBeCloseTo(10, 0);
    shown.again(<Sparkline values={still} />);
    expect(high()).toBe(100);
    shown.again(<Sparkline values={wild} leastStep={0.1} />);
    expect(high()).toBe(100);
    const points = still.map((value) => ({ value }));
    shown.again(<LineChart points={points} leastStep={0.1} step={0.1} />);
    expect(high()).toBeLessThan(15);
    shown.again(<LineChart points={points} step={0.1} />);
    expect(high()).toBeGreaterThan(60);
    // Of several on one scale the largest counts
    shown.again(<LineChart series={[{ values: still, leastStep: 0.1 }, { values: still, leastStep: 10 }]} />);
    expect(high()).toBeLessThan(5);
  });
  it("lengthens the bars' scale at its upper end only, as they stand on 0", () => {
    show(<Sparkline bars values={[1, 2]} leastStep={1} />);
    expect(all(".arx-spark-bar").map((one) => one.style.getPropertyValue("--at"))).toEqual(["0.1", "0.2"]);
  });
});

describe("several lines", () => {
  const series = [
    { label: "In", values: [20, 21, 22] },
    { label: "Out", values: [3, null, 4] },
    { values: [5, 6, 7] },
    { label: "Last", values: [8, 8, 8], tone: "danger" as const },
    { label: "Fifth", values: [1, 1, 1] },
  ];
  it("differ in their colour, in how they are drawn and in their dots, in the legend as well", () => {
    show(<LineChart label="Heat" series={series} point={0} />);
    const drawn = (within: string) => all(`${within} .arx-chart-values`).map((one) => [one.dataset.arxLine, one.style.strokeDasharray.split(" ").filter(Boolean).length > 0, one.style.getPropertyValue("--own"), one.dataset.arxTone]);
    const legend = [
      ["disc", false, "var(--arx-share-0)", undefined],
      ["square", true, "var(--arx-share-1)", undefined],
      ["triangle", true, "var(--arx-share-2)", undefined],
      ["ring", true, "", "danger"],
      ["disc", false, "var(--arx-share-4)", undefined],
    ];
    expect(drawn(".arx-chart-legend")).toEqual(legend);
    expect(drawn(".arx-chart-in")).toEqual(legend.filter((_, i) => i !== 1)); // It has only two values, each alone
    expect(all(".arx-chart-alone").map((one) => one.dataset.arxLine)).toEqual(["square", "square"]);
    expect(all(".arx-chart-dot").map((one) => one.dataset.arxLine)).toEqual(["disc", "square", "triangle", "ring", "disc"]);
    expect(all(".arx-chart-named").map((one) => one.textContent)).toEqual(["In20", "Out3", "line 35", "Last8", "Fifth1"]);
  });

  it("are one list to others, and one text to a screen reader", () => {
    const ref = createRef<LineChartHandle>();
    const shown = show(<LineChart label="Heat" points={[{ label: "Mon" }]} series={series.slice(0, 2)} point={1} ref={ref} />);
    expect(screen.getAllByRole("slider")).toHaveLength(1);
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("point 2: In 21, Out not known");
    expect(query(".arx-chart-legend").getAttribute("aria-hidden")).toBe("true");
    act(() => ref.current?.setSeries([{ label: "In", values: [1, 2, 3, 4] }]));
    expect([ref.current?.points().length, ref.current?.points()[3]?.id, ref.current?.reads()]).toEqual([4, "item-4", "Heat: In: 4 points, from 1 to 4, last 4"]);
    act(() => ref.current?.setSeries([], [{ label: "Mon", value: 7 }]));
    expect(ref.current?.reads()).toBe("Heat: 1 point, 7");
    expect(all(".arx-chart-legend")).toHaveLength(0);
    expect((of(shown, "heat") as Extract<Affordance, { kind: "list" }>).total).toBe(1);
  });

  it("each have a scale of their own if the app says so, and then no numbers beside them", () => {
    const two = [{ label: "a", values: [0, 1] }, { label: "b", values: [90, 100] }];
    const ends = () => all(".arx-chart-in .arx-chart-values").map((one) => one.getAttribute("d")?.split("L").map((at) => Number(at.split(" ")[1])));
    const shown = show(<LineChart series={two} />);
    expect(all(".arx-chart-scale > span").length).toBeGreaterThan(1);
    expect(ends()[0]?.[0]).toBeGreaterThan(90);
    shown.again(<LineChart series={two} ownScales />);
    expect(all(".arx-chart-scale")).toHaveLength(0);
    expect(all(".arx-chart-line")).toHaveLength(2); // Where all of them end
    expect(ends()).toEqual([[100, 0], [100, 0]]);
  });

  it("other lines and other points in one drawing leave the dial on what it was on", () => {
    const one = (labels: string[], values: number[]) => <LineChart label="Heat" points={labels.map((label) => ({ label }))} series={[{ label: "In", values }]} />;
    const shown = show(one(["A", "B", "C"], [1, 2, 3]));
    shown.operate("heat", { op: "select", option: "b" });
    const { key } = shown.stage.registry.document().contexts[0] ?? {};
    shown.again(one(["B", "C", "D", "E"], [2, 3, 4, 5]));
    expect(stateOf(shown, "heat")).toMatchObject({ focused_index: 0, total: 4 });
    expect(shown.stage.registry.document().contexts[0]?.key).toBe(key);
  });
});

describe("a reading", () => {
  it("is a text to who doesn't see it, and no place for Tab or the dial", () => {
    const shown = show(<Reading label="Room" value={21.46} step={0.5} unit="°C" past={[19, null, 21.5]} />);
    expect(query(".arx-readout > .arx-heard").textContent).toBe("Room: 21.5°C, lately from 19.0 to 21.5°C");
    expect(all(".arx-readout > :not(.arx-heard)").every((one) => one.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(all(".arx-readout [tabindex], .arx-readout button, .arx-readout input")).toHaveLength(0);
    shown.turn(1);
    expect(shown.stage.focused()).toBeNull();
    expect(stateOf(shown, "room")).toEqual({ value: 21.5, unit: "°C" });
    expect(JSON.stringify([shown.stage.registry, shown.stage.registry.list()])).not.toMatch(/past|19/);
  });

  it("tells others of its value, and nothing of its line, whoever says it", () => {
    const ref = createRef<ReadingHandle>();
    const one = (value: number | null, past: (number | null)[], tone: "primary" | "warning" = "primary") => <Reading label="Room" value={value} past={past} tone={tone} ref={ref} />;
    const shown = show(one(3, [1, 2]));
    const { registry } = shown.stage;
    const seq = registry.seq;
    shown.again(one(3, [1, 2, 3, null], "warning"));
    act(() => ref.current?.setPast([4, 5]));
    act(() => ref.current?.set(3));
    expect(registry.seq).toBe(seq);
    expect(ref.current?.reads()).toBe("Room: 3, lately from 4 to 5");
    shown.again(one(4, [4, 5]));
    expect(registry.seq).toBeGreaterThan(seq);
    act(() => ref.current?.set(Number.NaN));
    expect([ref.current?.known(), ref.current?.value(), ref.current?.text(), stateOf(shown, "room")]).toEqual([false, null, "--", { value: null }]);
    act(() => ref.current?.setText("Open"));
    expect([ref.current?.known(), ref.current?.value(), stateOf(shown, "room")]).toEqual([true, null, { value: "Open" }]);
    act(() => ref.current?.set(0));
    expect([ref.current?.text(), stateOf(shown, "room")]).toEqual(["0", { value: 0 }]);
  });

  it("draws the newest that fit, and never a thinner line", () => {
    show(<Reading past={Array.from({ length: 300 }, (_, i) => i)} />);
    expect(query(".arx-readout polyline").getAttribute("points")?.split(" ")).toHaveLength(36); // 110 units by 3
  });

  it("has its line below where there is no room beside the words", () => {
    const wide = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
    const words = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return new DOMRect(0, 0, 9 * (this.textContent?.length ?? 0), 20);
    });
    const past = Array.from({ length: 300 }, (_, i) => i);
    const shown = show(<Reading label="Room" value={3} past={past} />);
    expect(all("[data-arx-below]")).toHaveLength(0);
    shown.again(<Reading label="The door of the boathouse" value={3} past={past} />);
    expect(query("[data-arx-below] polyline").getAttribute("points")?.split(" ")).toHaveLength(100);
    shown.again(<Reading label="The door of the boathouse" value={3} />);
    expect(all("[data-arx-below]")).toHaveLength(0);
    words.mockRestore();
    wide.mockRestore();
  });
});

describe("words that go by", () => {
  let now = 0;
  let ticks: (() => void)[] = [];
  const clock: StageClock = {
    now: () => now,
    every: (_, tick) => {
      ticks.push(tick);
      return () => {
        ticks = ticks.filter((one) => one !== tick);
      };
    },
  };
  const later = (ms: number) => {
    now += ms;
    act(() => ticks.forEach((tick) => tick()));
  };
  /** What jsdom doesn't know: ten pixels for each letter, in a place of 300. */
  const measure = () => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (this: HTMLElement) {
      return 10 * (this.textContent?.length ?? 0);
    });
    vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(300);
  };
  beforeEach(() => {
    now = 0;
    ticks = [];
    measure();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  const far = "Words that are much too long for a place of so few pixels"; // 57 letters
  const transform = () => query(".arx-marquee-way").style.transform;

  it("rest, go, and begin again, by the clock and not by how often anybody looks", () => {
    const ref = createRef<MarqueeHandle>();
    show(<Marquee text={far} ref={ref} />, { clock });
    expect([ref.current?.isMoving(), ref.current?.gone(), ticks.length]).toEqual([true, 0, 1]);
    later(2000);
    expect(ref.current?.gone()).toBe(0);
    later(1000);
    expect([ref.current?.gone(), transform()]).toEqual([60, "translateX(-60px)"]);
    later(5000); // A page that was busy
    expect([ref.current?.gone(), transform()]).toEqual([360, "translateX(-360px)"]);
    later(5500); // 570 and 60 pixels to the next copy, which take 10.5 seconds
    expect([ref.current?.gone(), goneBy(12500, 570, 60, 60)]).toEqual([0, 0]); // And a second of the next rest is over
    later(3000);
    expect(ref.current?.gone()).toBe(120);
    now = -5; // Another clock, or one that begins again
    later(0);
    expect(ref.current?.gone()).toBe(0);
  });

  it("are heard once, whole, and never change as they move", () => {
    const shown = show(<Marquee text={far} />, { clock });
    const heard = () => all(".arx-marquee > :not([aria-hidden])").map((one) => one.textContent);
    expect([heard(), all(".arx-marquee-way > span").length]).toEqual([[far], 2]);
    const seq = shown.stage.registry.seq;
    const { innerHTML } = query(".arx-marquee-all");
    later(4000);
    expect([heard(), query(".arx-marquee-all").innerHTML]).toEqual([[far], innerHTML]);
    expect([shown.stage.registry.seq, shown.ids()]).toEqual([seq, []]);
  });

  it("stand still if they fit, if the app or the system or the skin says so, and where nobody can tell", () => {
    const ref = createRef<MarqueeHandle>();
    const shown = show(<Marquee text="Short" ref={ref} align="center" />, { clock });
    const still = () => [ref.current?.isMoving(), ref.current?.gone(), ticks.length, all(".arx-marquee-way").length, query(".arx-marquee-still").textContent];
    expect(still()).toEqual([false, 0, 0, 0, "Short"]);
    expect(query(".arx-marquee").style.textAlign).toBe("center");
    const goes = () => {
      later(3000);
      later(1000);
      expect(ref.current?.gone()).toBeGreaterThan(0);
    };
    shown.again(<Marquee text={far} ref={ref} />);
    goes();
    shown.again(<Marquee text={far} ref={ref} moves={false} />);
    expect(still()).toEqual([false, 0, 0, 0, far]);
    shown.again(<Marquee text={far} ref={ref} />);
    expect([ref.current?.isMoving(), ref.current?.gone()]).toEqual([true, 0]); // From its beginning
    goes();
    shown.again(<Marquee text={far} ref={ref} />, { clock, motion: "none" });
    expect(still()).toEqual([false, 0, 0, 0, far]);
    shown.again(<Marquee text={far} ref={ref} />, { clock, skin: "ink" });
    expect(still()).toEqual([false, 0, 0, 0, far]);
    shown.again(<Marquee text={far} ref={ref} />, { clock });
    goes();
    act(() => ref.current?.setMoves(false));
    expect(still()).toEqual([false, 0, 0, 0, far]);
    act(() => ref.current?.setMoves(true));
    goes();
    act(() => ref.current?.setText(`${far}!`));
    expect([ref.current?.gone(), ref.current?.reads()]).toEqual([0, `${far}!`]);
    expect(renderToString(<Stage><Marquee text={far} /></Stage>)).not.toContain("arx-marquee-way");
  });

  it("stop once the system asks for less motion while they are there", () => {
    let told: (() => void) | undefined;
    const media = { matches: false, addEventListener: (_: string, tell: () => void) => (told = tell), removeEventListener: () => {} };
    vi.stubGlobal("matchMedia", () => media);
    const ref = createRef<MarqueeHandle>();
    show(<Marquee text={far} ref={ref} />, { clock });
    later(3000);
    expect(ref.current?.gone()).toBe(60);
    media.matches = true;
    act(() => told?.());
    expect([ref.current?.isMoving(), ref.current?.gone(), ticks.length]).toEqual([false, 0, 0]);
    vi.unstubAllGlobals();
  });

  it("go by a clock of the app's, or by what the app says that one shows", () => {
    const ref = createRef<MarqueeHandle>();
    let own = 100;
    const shown = show(<Marquee text={far} clock={() => own} speed={100} ref={ref} />, { clock });
    later(9000);
    expect(ref.current?.gone()).toBe(0);
    own = 3100;
    later(0);
    expect(ref.current?.gone()).toBe(100);
    shown.unmount();
    expect(ticks).toHaveLength(0);
    const again = show(<Marquee text={far} at={5000} ref={ref} />, { clock });
    expect(ticks).toHaveLength(0); // It is told when it is
    again.again(<Marquee text={far} at={8000} ref={ref} />);
    expect([ref.current?.gone(), transform()]).toEqual([60, "translateX(-60px)"]);
  });
});

describe("what else nobody knows", () => {
  it("a slider has nothing lit and no thumb, and without a label it says so on its track", () => {
    const ref = createRef<SliderHandle>();
    show(<><Slider label="Heat" defaultValue={null} min={5} ref={ref} /><Slider aria-label="Light" defaultValue={null} /></>);
    expect([all(".arx-thumb").length, all(".arx-rail-unknown").map((one) => one.textContent), query(".arx-head-value").textContent]).toEqual([0, ["--"], "--"]);
    expect(screen.getAllByRole("slider").map((one) => one.getAttribute("aria-valuetext"))).toEqual(["not known", "not known"]);
    act(() => ref.current?.setValue(5));
    expect([ref.current?.known(), all(".arx-thumb").length]).toEqual([true, 1]);
    act(() => ref.current?.setUnknown());
    expect([ref.current?.known(), ref.current?.value(), ref.current?.reads()]).toEqual([false, 5, "Heat: not known"]);
  });

  it("a plus and a minus are as at an end, and a screen reader hears no number", () => {
    show(<><NumberField label="Cups" defaultValue={null} /><Stepper label="Way" defaultValue={null} units={[{ label: "m" }, { label: "km", factor: 1000 }]} /></>);
    expect(all(".arx-number-side").map((one) => (one as HTMLButtonElement).disabled)).toEqual([true, true, true, true]);
    const spin = screen.getByRole("spinbutton");
    expect([spin.getAttribute("aria-valuenow"), spin.getAttribute("aria-valuetext"), query(".arx-stepper-value").textContent]).toEqual([null, "not known", "--"]);
  });

  it("a stepper is set by who says where to, and not by a step", () => {
    const change = vi.fn();
    const ref = createRef<StepperHandle>();
    const shown = show(<Stepper label="Way" defaultValue={null} onChange={change} ref={ref} mustReach />);
    const input = screen.getByRole("slider");
    fireEvent.change(input, { target: { value: "1" } });
    act(() => ref.current?.setUnknown());
    expect(change).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "50" } });
    expect([toldTo(change), ref.current?.known(), stateOf(shown, "way")]).toEqual([[[50, ""]], true, { value: 50, min: 0, max: 100, step: 1, takes_hold: "pickup" }]);
    act(() => ref.current?.setUnknown());
    act(() => ref.current?.setMustReach(false));
    expect([ref.current?.reads(), stateOf(shown, "way")]).toEqual(["Way: not known", { value: null, min: 0, max: 100, step: 1 }]);
    act(() => ref.current?.setValue(0)); // Also the one that stood for it
    expect(ref.current?.known()).toBe(true);
  });

  it("an app that says a stepper's value stays unknown when only its unit changes", () => {
    function Mine(): ReactNode {
      const [{ value, unit }, setAll] = useState<{ value: number | null; unit: string }>({ value: null, unit: "m" });
      return <Stepper label="Way" value={value} unit={unit} units={[{ label: "m" }, { label: "km", factor: 1000 }]} onChange={(value, unit) => setAll({ value, unit })} />;
    }
    const shown = show(<Mine />);
    shown.operate("way-unit", { op: "choose", option: "km" });
    expect([stateOf(shown, "way"), stateOf(shown, "way-unit")]).toMatchObject([{ value: null, unit: "km" }, { selected: "km" }]);
  });

  it("a toggle is no switch then, and says so instead of being off", () => {
    const change = vi.fn();
    const ref = createRef<ToggleHandle>();
    const shown = show(<Toggle label="Pump" defaultOn={null} onChange={change} ref={ref} />);
    const button = screen.getByRole("button", { name: "Pump: not known" });
    expect([button.getAttribute("aria-checked"), button.getAttribute("aria-pressed"), all(".arx-switch").length, query(".arx-switch-unknown").textContent]).toEqual([null, null, 0, "--"]);
    expect([stateOf(shown, "pump"), (of(shown, "pump") as { on: unknown }).on]).toEqual([{}, null]);
    tap(button);
    act(() => ref.current?.flip());
    act(() => ref.current?.reset()); // Nobody said to what
    expect(change).not.toHaveBeenCalled();
    expect(shown.operate("pump", { op: "flip", on: false })).toBe("done");
    expect([toldTo(change), screen.getByRole("switch", { name: "Pump" }).getAttribute("aria-checked"), ref.current?.reads()]).toEqual([[[false]], "false", ""]);
    act(() => ref.current?.setUnknown());
    expect([ref.current?.known(), ref.current?.on(), toldTo(change).length]).toEqual([false, false, 1]);
  });

  it("a first value that isn't a number is one, of a strip as well, and later it changes nothing", () => {
    const ref = createRef<MixerStripHandle>();
    const one = (value: number) => <><Fader label="A" value={value} /><Fader label="B" defaultValue={value} /><MixerStrip label="C" level={value} ref={ref} /></>;
    const shown = show(one(Number.NaN));
    const values = () => ["a", "b", "c-level"].map((id) => rangeOf(shown, id).value);
    expect([values(), ref.current?.known()]).toEqual([[null, null, null], false]);
    shown.again(one(-3));
    const known = values();
    shown.again(one(Number.NaN));
    expect(values()).toEqual(known);
  });
});

describe("what an app asks of every control", () => {
  it("is in the document of a strip's level, and counts for the fader in the hand", () => {
    const change = vi.fn();
    const ref = createRef<MixerStripHandle>();
    const shown = show(<MixerStrip label="Drums" defaultLevel={-10} takesHold="jump" mustReach onLevel={change} ref={ref} />);
    expect(stateOf(shown, "drums-level")).toMatchObject({ takes_hold: "pickup" });
    act(() => ref.current?.controlAt(-50));
    act(() => ref.current?.controlAt(-40));
    expect(change).not.toHaveBeenCalled();
    act(() => ref.current?.controlAt(0));
    expect(toldTo(change)).toEqual([[0]]);
    act(() => ref.current?.setMustReach(false));
    expect("takes_hold" in (stateOf(shown, "drums-level") ?? {})).toBe(false);
  });
});

describe("a finger on a fader", () => {
  it("keeps the value that it took, also if the app says that it is known and where the control is meanwhile", () => {
    const [change, control] = [vi.fn(), vi.fn()];
    const ref = createRef<FaderHandle>();
    show(<Fader label="Heat" defaultValue={null} onChange={change} onControl={control} ref={ref} />);
    const root = query(".arx-fader");
    place(root.querySelector(".arx-track"), { width: 12, height: 200 });
    drag(root, [[6, 100], [6, 80]], false);
    act(() => ref.current?.controlAt(10));
    fireEvent.pointerMove(root, { clientX: 6, clientY: 150, pointerId: 1 });
    fireEvent.pointerUp(root, { clientX: 6, clientY: 150, pointerId: 1 });
    expect([toldTo(change), control.mock.calls.length]).toEqual([[[60], [25]], 0]);
  });
});

describe("in something that is disabled or hidden", () => {
  const inner = (more = {}) => <Fader label="Light" defaultValue={40} pickup={40} takesHold="jump" {...more} />;

  it("everything is, however deep, for its reason, and what was so by itself stays so", () => {
    const [outer, within] = [createRef<CardHandle>(), createRef<CardHandle>()];
    const shown = show(
      <Card title="Outer" disabled whyDisabled="Locked" ref={outer}>
        <Card title="Inner" ref={within}>
          <Slider label="Heat" />
          <Slider label="Own" disabled whyDisabled="Broken" />
          <MixerStrip label="Drums" onMute={() => {}} />
          <Reading label="Water" value={3} />
        </Card>
      </Card>,
    );
    const is = (id: string) => [of(shown, id).enabled, of(shown, id).why];
    expect(["heat", "own", "drums-level", "drums-mute", "water"].map(is)).toEqual([[false, "Locked"], [false, "Broken"], [false, "Locked"], [false, "Locked"], [true, undefined]]);
    expect(screen.getAllByRole<HTMLInputElement>("slider").every((one) => one.disabled)).toBe(true);
    shown.turn(1);
    expect([shown.stage.focused(), shown.operate("heat", { op: "set", value: 3 })]).toEqual([null, "no_effect"]);
    act(() => outer.current?.setEnabled(true));
    expect(["heat", "own", "drums-level", "drums-mute"].map(is)).toEqual([[true, undefined], [false, "Broken"], [true, undefined], [true, undefined]]);
    act(() => within.current?.setEnabled(false));
    act(() => outer.current?.setEnabled(false, "Again"));
    act(() => outer.current?.setEnabled(true));
    expect([is("heat"), within.current?.enabled()]).toEqual([[false, undefined], false]);
    act(() => within.current?.setEnabled(true));
    expect(is("heat")).toEqual([true, undefined]);
  });

  it("is drawn so from the start, on a server as well, and in a page", () => {
    expect(renderToString(<Stage><Page disabled><Button label="Save" /></Page></Stage>)).toMatch(/<button[^>]*disabled/);
    const shown = show(<Page disabled><Button label="Save" /></Page>);
    expect(of(shown, "save").enabled).toBe(false);
  });

  it("a control in the hand changes nothing, also in the drawing that says so and in the one that ends it", () => {
    for (const more of [{ disabled: true }, { hidden: true }]) {
      const change = vi.fn();
      const one = (pickup: number, card = {}) => <Card title="Lamp" {...card}><Card title="Within">{inner({ pickup, onChange: change })}</Card></Card>;
      const shown = show(one(40));
      shown.again(one(80, more));
      shown.again(one(20));
      shown.again(one(21));
      expect(change, JSON.stringify(more)).not.toHaveBeenCalled();
      shown.again(one(23));
      expect(toldTo(change)).toEqual([[23]]);
      shown.unmount();
    }
  });

  it("neither of an envelope", () => {
    const change = vi.fn();
    const one = (at: number, disabled = false) => <Card title="Synth" disabled={disabled}><Envelope label="Amp" stages={[{ id: "sustain", level: 0.5 }]} pickup={{ sustain: at }} onChange={change} /></Card>;
    const shown = show(one(0.5));
    shown.again(one(0.9, true));
    expect(change).not.toHaveBeenCalled();
    shown.again(one(0.9));
    shown.again(one(0.4));
    expect(toldTo(change)).toEqual([["sustain", "level", 0.4]]);
  });

  it("what lies over the page is in nothing", () => {
    const pressed = vi.fn();
    const shown = show(<Card title="Lamp" disabled><Dialog title="Sure?" buttons={[{ label: "Yes", onPress: pressed }]} /></Card>);
    expect(of(shown, "yes").enabled).toBe(true);
    shown.operate("yes", { op: "invoke" });
    expect(pressed).toHaveBeenCalledOnce();
    shown.unmount();
    const other = show(<Card title="Lamp" disabled><Toast text="Saved" action="Undo" /></Card>);
    expect(of(other, "undo").enabled).toBe(true);
  });

  it("a spring goes back at once, and may take all of it away then", () => {
    const card = createRef<CardHandle>();
    const change = vi.fn();
    function Mine(): ReactNode {
      const [there, setThere] = useState(true);
      const told = (value: number) => {
        change(value);
        setThere(value !== 0);
      };
      return <>{there && <Card title="Lamp" ref={card}><Fader label="Bend" min={-100} sprung onChange={told} /><Slider label="Heat" /></Card>}<Button label="Next" /></>;
    }
    const shown = show(<Mine />);
    shown.turn(1);
    shown.press();
    shown.turn(3);
    expect(shown.stage.held()).toBe(true);
    act(() => card.current?.setEnabled(false));
    expect([toldTo(change), shown.ids(), shown.stage.held()]).toEqual([[[3], [0]], ["next"], false]);
  });
});

describe("what is covered", () => {
  it("lets go of the control in the hand at once, though that hasn't moved", () => {
    const change = vi.fn();
    const ref = createRef<FaderHandle>();
    const one = (open: boolean) => <><Fader label="Echo" defaultValue={20} takesHold="scaled" onChange={change} ref={ref} />{open && <Dialog title="Sure?" buttons={[{ label: "Yes" }]} />}</>;
    const shown = show(one(false));
    for (const at of [50, 60]) {
      act(() => ref.current?.controlAt(at));
    }
    expect(toldTo(change)).toEqual([[36]]);
    shown.again(one(true));
    shown.again(one(false));
    act(() => ref.current?.controlAt(61)); // From where it is by now
    expect(change).toHaveBeenCalledTimes(1);
    act(() => ref.current?.controlAt(63));
    expect(change).toHaveBeenCalledTimes(2);
  });

  it("nor does an envelope follow one", () => {
    const change = vi.fn();
    const one = (at: number, open: boolean) => <><Envelope label="Amp" stages={[{ id: "sustain", level: 0.5 }]} pickup={{ sustain: at }} onChange={change} /><Text text="Beside it" />{open && <Dialog title="Sure?" buttons={[{ label: "Yes" }]} />}</>;
    const shown = show(one(0.5, false));
    shown.again(one(0.5, true));
    shown.again(one(0.9, true));
    expect(change).not.toHaveBeenCalled();
    shown.again(one(0.95, false));
    expect(change).not.toHaveBeenCalled();
    shown.again(one(0.4, false));
    expect(toldTo(change)).toEqual([["sustain", "level", 0.4]]);
  });
});

describe("a note that gets longer", () => {
  it("begins where it did, by others, for several at once, by the dial and by a finger", () => {
    const ref = createRef<PianoRollHandle>();
    const shown = show(<PianoRoll label="Lead" defaultNotes={[{ id: "a", note: 60, at: 3.75, length: 0.25 }, { id: "b", note: 62, at: 3, length: 0.5 }]} length={4} snap={1} tools ref={ref} />);
    const notes = () => ref.current?.notes().map(({ id, at, length }) => [id, at, length]);
    const change = (what: string) => expect(shown.operate("lead-change", { op: "invoke", option: what }), what).toBe("done");
    const [short, long] = [["a", 3.75, 0.25], ["b", 3, 1]];
    change("a: length +1");
    expect(notes()).toEqual([["b", 3, 0.5], short]);
    change("a b: length +1");
    expect(notes()).toEqual([long, short]);
    change("a: length 2");
    expect(notes()).toEqual([long, short]);
    shown.turn(1);
    shown.turn(1);
    for (let i = 0; i < 3; i++) {
      shown.press(); // To its length
    }
    shown.turn(3);
    act(() => shown.stage.letGo());
    expect(notes()).toEqual([long, short]);
    place(query(".arx-roll-plot"), { width: 400, height: 240 });
    const at = { x: 398, y: (240 * (ref.current ? 72 - 60 : 0)) / 24 };
    drag(query(".arx-roll"), [[at.x, at.y], [at.x + 100, at.y], [at.x + 200, at.y]]);
    expect(notes()).toEqual([long, short]);
  });
});
