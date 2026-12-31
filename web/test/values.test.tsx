import { act, fireEvent, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Dial, type DialHandle, Gauge, type GaugeHandle, Number, type NumberHandle, Progress, type ProgressHandle, ProgressRing, type ProgressRingHandle, RangeSlider,
  type RangeSliderHandle, Rating, type RatingHandle, Skeleton, Slider, type SliderHandle, Sparkline, type SparklineHandle, Spinner, Stat, type StatHandle,
} from "../src/index.ts";
import { by, drag, place, query, show, tap, toldTo } from "./help.tsx";

describe("slider", () => {
  const track = () => place(query(".arx-track"), { x: 100, y: 50, width: 200, height: 12 });

  it("follows a tap and a finger, and tells each other value once", () => {
    const change = vi.fn();
    const { stage, offered } = show(<Slider label="Level" defaultValue={50} step={10} onChange={change} />);
    track();
    const slider = query(".arx-slider");
    tap(slider, 242, 55);
    expect(change).toHaveBeenLastCalledWith(70, by);
    expect(stage.held()).toBe(true);
    drag(slider, [[240, 55], [200, 56], [199, 56], [0, 56]]);
    expect(change.mock.calls.map(([value]) => value)).toEqual([70, 50, 0]);
    expect(offered("level")).toMatchObject({ value: 0 }); // The click after a drag isn't one
    drag(slider, [[100, 55], [104, 90]]);
    expect(change).toHaveBeenCalledTimes(3); // That is the page being scrolled
  });

  it("turns by steps while it is held, and stays between its ends", () => {
    const change = vi.fn();
    const shown = show(<Slider label="Level" defaultValue={9.75} max={10} step={0.1} unit="s" onChange={change} />);
    shown.turn(1);
    expect(change).toHaveBeenLastCalledWith(9.8, by); // From between two steps to the nearest one on that side
    shown.turn(5);
    shown.turn(5);
    expect(change).toHaveBeenLastCalledWith(10, by);
    expect(change).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("10.0 s");
  });

  it("is set from code without a word, kept inside but not moved to a step", () => {
    const change = vi.fn();
    const ref = createRef<SliderHandle>();
    const { offered } = show(<Slider label="Level" onChange={change} ref={ref} />, { motion: "none" });
    act(() => ref.current?.setValue(12.3));
    expect(ref.current?.value()).toBe(12.3);
    expect(ref.current?.shown()).toBeCloseTo(12.3);
    act(() => ref.current?.setRange(20, 30, 5));
    expect(offered("level")).toMatchObject({ value: 20, min: 20, max: 30, step: 5 });
    expect(change).not.toHaveBeenCalled();
    act(() => ref.current?.nudge(1));
    expect(change).toHaveBeenCalledExactlyOnceWith(25, by);
  });

  it("counts a step of 0 as 1", () => {
    const { offered } = show(<Slider label="Level" step={0} />);
    expect(offered("level")).toMatchObject({ step: 1 });
  });
});

describe("range_slider", () => {
  it("holds one end, then the other, then lets go", () => {
    const change = vi.fn();
    const shown = show(<RangeSlider label="Comfort" defaultLow={19} defaultHigh={23} min={10} max={30} unit="°" onChange={change} />);
    shown.turn();
    expect(change).toHaveBeenLastCalledWith(20, 23, by);
    shown.press();
    expect(shown.stage.held()).toBe(true);
    shown.turn();
    expect(change).toHaveBeenLastCalledWith(20, 24, by);
    shown.press();
    expect(shown.stage.held()).toBe(false);
  });

  it("moves the end that is nearer to a finger, and neither past the other", () => {
    const change = vi.fn();
    const ref = createRef<RangeSliderHandle>();
    show(<RangeSlider label="Comfort" defaultLow={20} defaultHigh={60} onChange={change} ref={ref} />);
    place(query(".arx-track"), { width: 100, height: 10 });
    const slider = query(".arx-slider");
    drag(slider, [[58, 5], [70, 5], [10, 5]]);
    expect(toldTo(change)).toEqual([[20, 70], [20, 20]]);
    act(() => ref.current?.set(90, 10));
    expect([ref.current?.low(), ref.current?.high()]).toEqual([90, 90]);
  });

  it("is two ranges for others, and for a screen reader", () => {
    const { offered, operate } = show(<RangeSlider label="Comfort" defaultLow={19} defaultHigh={23} min={10} max={30} />);
    expect(operate("comfort-high", { op: "set", value: 28 })).toBe("done");
    expect(operate("comfort-low", { op: "nudge", delta: 2 })).toBe("done");
    expect(offered("comfort-low")).toMatchObject({ value: 21, min: 10, max: 28, label: "Comfort from" });
    expect(offered("comfort-high")).toMatchObject({ value: 28, min: 21, max: 30, label: "Comfort to" });
    fireEvent.change(screen.getByRole("slider", { name: "Comfort to" }), { target: { value: "25" } });
    expect(offered("comfort-high")).toMatchObject({ value: 25 });
  });
});

describe("dial", () => {
  it("follows a finger on its arc, but not in its middle or across its gap", () => {
    const change = vi.fn();
    const ref = createRef<DialHandle>();
    const { stage, turn, operate } = show(<Dial label="Room" defaultValue={50} onChange={change} ref={ref} />);
    const dial = query(".arx-dial");
    place(dial, { width: 400, height: 400 });
    tap(dial, 390, 200); // Three o'clock is at 5/6 of the way
    expect(change).toHaveBeenLastCalledWith(83, by);
    expect(stage.held()).toBe(true);
    drag(dial, [[200, 200], [200, 300]]);
    expect(change).toHaveBeenCalledTimes(1);
    drag(dial, [[390, 200], [380, 280], [20, 300]]);
    expect(change.mock.lastCall?.[0]).toBeGreaterThan(83);
    turn(-1);
    operate("room", { op: "set", value: 10 });
    expect(ref.current?.value()).toBe(10);
  });
});

describe("number", () => {
  it("has a minus and a plus, and is a spinbutton", () => {
    const change = vi.fn();
    const ref = createRef<NumberHandle>();
    const shown = show(<Number label="Servings" defaultValue={1} min={0} max={2} onChange={change} ref={ref} />);
    const [less, more] = screen.getAllByRole("button");
    fireEvent.click(more as Element);
    expect(change).toHaveBeenLastCalledWith(2, by);
    expect((more as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(less as Element);
    shown.turn(-1);
    expect(screen.getByRole("spinbutton", { name: "Servings" }).getAttribute("aria-valuenow")).toBe("0");
    expect(shown.operate("servings", { op: "nudge", delta: -1 })).toBe("no_effect");
    expect(ref.current?.max()).toBe(2);
  });
});

describe("rating", () => {
  it("gives stars, and takes the last one away again", () => {
    const change = vi.fn();
    const ref = createRef<RatingHandle>();
    const shown = show(<Rating defaultValue={2} onChange={change} ref={ref} />);
    const stars = document.querySelectorAll(".arx-star");
    fireEvent.click(stars[3] as Element);
    expect(change).toHaveBeenLastCalledWith(4, by);
    fireEvent.click(stars[3] as Element);
    expect(change).toHaveBeenLastCalledWith(3, by);
    shown.turn(1);
    expect(document.querySelectorAll("[data-arx-lit]")).toHaveLength(4);
    shown.operate("rating", { op: "set", value: 0 });
    expect(ref.current?.value()).toBe(0);
  });
});

describe("what only shows", () => {
  it("progress and its ring say how far it is", () => {
    const bar = createRef<ProgressHandle>();
    const ring = createRef<ProgressRingHandle>();
    const { ids } = show(
      <>
        <Progress label="Loading" value={0.2} ref={bar} />
        <ProgressRing value={0.5} ref={ring} />
      </>,
    );
    act(() => bar.current?.set(3));
    act(() => ring.current?.set(0.25));
    expect(bar.current?.value()).toBe(1);
    expect(screen.getAllByRole("progressbar").map((one) => one.getAttribute("aria-valuenow"))).toEqual(["100", "25"]);
    expect(query(".arx-ring").textContent).toBe("25%");
    act(() => ring.current?.setText("2:10"));
    expect(query(".arx-ring").textContent).toBe("2:10");
    expect(ids()).toEqual([]);
  });

  it("a gauge is a meter with a needle", () => {
    const ref = createRef<GaugeHandle>();
    show(<Gauge label="Pressure" value={2} max={4} step={0.1} unit="bar" bands={[{ to: 4, tone: "danger" }]} ref={ref} />);
    const needle = query(".arx-gauge-needle");
    expect(needle.style.transform).toBe("rotate(360deg)");
    act(() => ref.current?.set(9));
    expect(needle.style.transform).toBe("rotate(495deg)"); // At its end
    expect(screen.getByRole("meter").getAttribute("aria-valuetext")).toBe("9.0 bar");
  });

  it("a stat, a sparkline, a spinner and a skeleton", () => {
    const stat = createRef<StatHandle>();
    const line = createRef<SparklineHandle>();
    show(
      <>
        <Stat label="Steps" value="8" ref={stat} />
        <Sparkline values={[1, 2]} bars ref={line} />
        <Spinner size="large" />
        <Skeleton shape="line" width={100} />
      </>,
    );
    act(() => stat.current?.set("9", "+1", "danger"));
    expect(query(".arx-stat").textContent).toBe("Steps9+1");
    expect(query(".arx-stat-change").dataset.arxTone).toBe("danger");
    act(() => line.current?.push(8));
    expect(query(".arx-spark").getAttribute("aria-label")).toBe("2 points, from 2 to 8, last 8");
    act(() => line.current?.set([]));
    expect(document.querySelectorAll(".arx-spark-bar")).toHaveLength(0);
    act(() => line.current?.set([1])); // The only value that there is shows as well
    expect(document.querySelectorAll(".arx-spark-bar")).toHaveLength(1);
    expect(screen.getByRole("progressbar", { name: "Loading" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Loading" }).style.width).toBe("100px");
  });
});
