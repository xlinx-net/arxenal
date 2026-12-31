import { act, fireEvent, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Calendar, type CalendarHandle, ColorPicker, type ColorPickerHandle, colorOf, Keypad, type KeypadHandle, NowPlaying, type NowPlayingHandle, TimePicker,
  type TimePickerHandle, Transport, type TransportHandle,
} from "../src/index.ts";
import { by, drag, place, query, show, tap } from "./help.tsx";

describe("keypad", () => {
  it("is done after its digits, by pointer, dial and registry, and never says what was entered", () => {
    const done = vi.fn();
    const ref = createRef<KeypadHandle>();
    const shown = show(<Keypad label="Code" onDone={done} ref={ref} />);
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    shown.turn(-9);
    shown.press();
    shown.operate("code", { op: "select", option: "0" });
    expect(ref.current?.entered()).toMatch(/^5\d0$/);
    expect(screen.getByRole("status").textContent).toBe(""); // It is a secret, so nobody hears how many there are
    expect(query(".arx-keypad-head").textContent).toBe("");
    expect(JSON.stringify(shown.stage.registry)).not.toContain(ref.current?.entered());
    shown.operate("code", { op: "select", option: "delete" });
    fireEvent.click(screen.getByRole("button", { name: "9" }));
    fireEvent.click(screen.getByRole("button", { name: "9" }));
    expect(done).toHaveBeenCalledOnce();
    expect(done.mock.lastCall?.[0]).toMatch(/^5\d99$/);
    expect(ref.current?.entered()).toBe("");
  });

  it("takes any number of digits with 0, shows them if they are no secret, and can be wrong", () => {
    const done = vi.fn();
    const ref = createRef<KeypadHandle>();
    show(<Keypad digits={0} secret={false} ref={ref} />);
    act(() => ref.current?.onDone(done));
    for (const key of ["1", "2", "Done"]) {
      fireEvent.click(screen.getByRole("button", { name: key }));
    }
    expect(done).toHaveBeenCalledExactlyOnceWith("12", by);
    fireEvent.click(screen.getByRole("button", { name: "7" }));
    expect(query(".arx-keypad-head").textContent).toBe("7");
    act(() => ref.current?.wrong());
    expect(ref.current?.entered()).toBe("");
    expect(query(".arx-keypad-head").dataset.arxWrong).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "7" }));
    act(() => ref.current?.clear());
    expect(ref.current?.entered()).toBe("");
  });
});

describe("time_picker", () => {
  it("holds the hours, then the minutes, and goes around", () => {
    const change = vi.fn();
    const shown = show(<TimePicker label="Wake up" defaultHour={23} defaultMinute={47} step={5} onChange={change} />);
    shown.turn(2);
    expect(change).toHaveBeenLastCalledWith(1, 47, by); // Nobody touched the minutes
    shown.press();
    shown.turn(3);
    expect(change).toHaveBeenLastCalledWith(1, 0, by);
    shown.press();
    expect(shown.stage.held()).toBe(false);
  });

  it("is turned by a finger and a tap, on the part that they are on", () => {
    const change = vi.fn();
    const { stage } = show(<TimePicker label="Wake up" defaultHour={6} defaultMinute={30} onChange={change} />);
    place(query('[data-part="1"]'), { x: 112, width: 94, height: 168 });
    drag(query(".arx-time"), [[150, 100], [150, 60], [150, 44]]); // 56 pixels a row
    expect(change).toHaveBeenLastCalledWith(6, 31, by);
    tap(document.querySelector('[data-part="0"] [data-row="7"]') as Element, 10);
    expect(change).toHaveBeenLastCalledWith(7, 31, by);
    expect(stage.held()).toBe(true);
  });

  it("is two ranges, and is set from code without a word", () => {
    const change = vi.fn();
    const ref = createRef<TimePickerHandle>();
    const { operate, offered } = show(<TimePicker twelve onChange={change} ref={ref} />);
    expect(operate("time-hour", { op: "set", value: 13 })).toBe("done");
    expect(operate("time-minute", { op: "nudge", delta: -1 })).toBe("done");
    expect(operate("time-minute", { op: "set", value: 60 })).toBe("bad_arguments");
    expect(change).toHaveBeenLastCalledWith(13, 59, by);
    expect(query(".arx-time-half").textContent).toBe("PM");
    expect(screen.getByRole("slider", { name: "Hours" }).getAttribute("aria-valuetext")).toBe("1 PM");
    act(() => ref.current?.set(25, 5));
    expect([ref.current?.hour(), ref.current?.minute()]).toEqual([1, 5]);
    expect(offered("time-hour")).toMatchObject({ label: "Hours", max: 23 });
    expect(change).toHaveBeenCalledTimes(2);
  });
});

describe("color_picker", () => {
  it("has the original's colours", () => {
    expect(["#FF0000", "#00FF00", "#0000FF", "#000000", "#FFFFFF"]).toEqual([colorOf(0, 50), colorOf(120, 50), colorOf(240, 50), colorOf(77, 0), colorOf(77, 100)]);
  });

  it("holds the hue, then how light it is", () => {
    const change = vi.fn();
    const ref = createRef<ColorPickerHandle>();
    const shown = show(<ColorPicker label="Lamp" onChange={change} ref={ref} />);
    shown.turn(-1);
    expect(ref.current?.hue()).toBe(356);
    shown.press();
    shown.turn(5);
    expect(ref.current?.light()).toBe(60);
    expect(change).toHaveBeenLastCalledWith(ref.current?.color(), 356, 100, 60, 100, by);
    act(() => ref.current?.set(400, 120));
    expect([ref.current?.hue(), ref.current?.light(), ref.current?.colorOf(0, 50)]).toEqual([40, 100, "#FF0000"]);
    expect(change).toHaveBeenCalledTimes(2);
    shown.operate("lamp-hue", { op: "set", value: 900 });
    expect(shown.offered("lamp-hue")).toMatchObject({ value: 359, unit: "°" });
    shown.operate("lamp-light", { op: "nudge", delta: -1 });
    expect(shown.offered("lamp-light")).toMatchObject({ value: 99, label: "Lamp, lightness" });
  });

  it("is taken by its ring or by the arc in it", () => {
    const ref = createRef<ColorPickerHandle>();
    show(<ColorPicker label="Lamp" ref={ref} />);
    const picker = query(".arx-color");
    place(picker, { width: 400, height: 400 });
    tap(picker, 395, 200);
    expect([ref.current?.hue(), ref.current?.light()]).toEqual([90, 50]);
    drag(picker, [[200, 70], [260, 90], [330, 200]]);
    expect(ref.current?.hue()).toBe(90);
    expect(ref.current?.light()).toBe(83);
  });
});

describe("calendar", () => {
  it("goes from day to day into the next month, and by weeks with up and down", () => {
    const change = vi.fn();
    const shown = show(<Calendar defaultDate="2026-12-30" onChange={change} />);
    shown.turn(3);
    expect(change).toHaveBeenLastCalledWith("2027-01-02", by);
    const day = document.activeElement?.closest(".arx-stage") ? document.activeElement : query("[data-arx-on]");
    fireEvent.keyDown(day, { key: "ArrowUp" });
    expect(change).toHaveBeenLastCalledWith("2026-12-26", by);
    expect(shown.offered("calendar")).toMatchObject({ label: "Day", total: 31, focused: 25 });
  });

  it("chooses a day by a tap, and a month by its arrows or a swipe", () => {
    const change = vi.fn();
    show(<Calendar defaultDate="2024-01-31" marked={(day) => day === "2024-02-03"} onChange={change} />);
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(change).toHaveBeenLastCalledWith("2024-02-29", by); // A leap year
    expect(document.querySelectorAll(".arx-day-mark")).toHaveLength(1);
    drag(query(".arx-calendar"), [[200, 100], [150, 100], [100, 100]]);
    expect(change).toHaveBeenLastCalledWith("2024-03-29", by);
    fireEvent.click(screen.getByRole("button", { name: "8 March" }));
    expect(change).toHaveBeenLastCalledWith("2024-03-08", by);
    expect(screen.getAllByRole("columnheader").map((one) => one.textContent).join("")).toBe("MTWTFSS");
    expect(document.querySelector("tbody tr")?.textContent).toBe("123"); // March 2024 began on a Friday
  });

  it("is chosen from others, and from code without a word", () => {
    const change = vi.fn();
    const ref = createRef<CalendarHandle>();
    const { operate } = show(<Calendar defaultDate="2026-12-22" onChange={change} ref={ref} />);
    expect(operate("calendar", { op: "select", option: "2026-12-24" })).toBe("done");
    expect(operate("calendar", { op: "select", option: "2027-01-01" })).toBe("unknown_option");
    operate("calendar", { op: "focus", index: 0 });
    expect(ref.current?.date()).toBe("2026-12-01");
    act(() => ref.current?.set("2027-05-01"));
    expect(change).toHaveBeenCalledTimes(2);
    act(() => ref.current?.set("2027-02-30")); // The nearest that there is
    expect(ref.current?.date()).toBe("2027-02-28");
    expect(ref.current?.set("soon")).toBe(false);
    expect(ref.current?.date()).toBe("2027-02-28");
  });
});

describe("transport", () => {
  it("has a button for what can be done, and always one to play", () => {
    const [next, play] = [vi.fn(), vi.fn()];
    const ref = createRef<TransportHandle>();
    const shown = show(<Transport onNext={next} onPlay={play} ref={ref} />);
    expect(shown.ids()).toEqual(["player-play", "player-next"]);
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(play).toHaveBeenLastCalledWith(true, by);
    expect(shown.offered("player-play")).toMatchObject({ kind: "toggle", label: "Play", on: true, primary: true });
    expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy(); // Whoever sees it reads what a press does now
    shown.turn();
    shown.press();
    shown.operate("player-next", { op: "invoke" });
    expect(next).toHaveBeenCalledTimes(2);
    act(() => ref.current?.setPlaying(false));
    expect(ref.current?.playing()).toBe(false);
    expect(play).toHaveBeenCalledOnce();
  });
});

describe("now_playing", () => {
  it("offers its buttons and then its position, which the dial comes to first", () => {
    const seek = vi.fn();
    const ref = createRef<NowPlayingHandle>();
    const shown = show(<NowPlaying title="Night Drive" seconds={230} defaultAt={84} onSeek={seek} transport={{ onNext: () => {} }} ref={ref} />);
    expect(shown.ids()).toEqual(["player-play", "player-next", "player-position"]);
    shown.turn();
    expect(shown.stage.focused()?.id()).toBe("player-position");
    shown.press();
    shown.turn(2);
    expect(seek).toHaveBeenLastCalledWith(94, by);
    shown.operate("player-position", { op: "set", value: 999 });
    expect(shown.offered("player-position")).toMatchObject({ value: 230, max: 230, step: 5, unit: "s" });
    act(() => ref.current?.setAt(61));
    expect(query(".arx-playing-time").textContent).toBe("1:01 / 3:50");
    act(() => ref.current?.setPlaying(true));
    expect(shown.offered("player-play")).toMatchObject({ label: "Play", on: true });
    act(() => ref.current?.setTrack("Radio", "Live", 0));
    expect(shown.ids()).toEqual(["player-play", "player-next"]);
    expect(seek).toHaveBeenCalledTimes(2);
  });

  it("follows a finger on its ring, but not over the top", () => {
    const seek = vi.fn();
    const shown = show(<NowPlaying seconds={200} defaultAt={40} onSeek={seek} />);
    const all = query(".arx-playing");
    place(all, { width: 466, height: 466 });
    tap(all, 455, 233);
    expect(seek).toHaveBeenLastCalledWith(50, by);
    drag(all, [[455, 233], [233, 5], [225, 5]]);
    expect(seek).toHaveBeenLastCalledWith(0, by);
    expect(shown.stage.held()).toBe(true);
    tap(all, 233, 233);
    expect(shown.stage.held()).toBe(false);
  });

  it("has a straight track on a screen that isn't round", () => {
    const seek = vi.fn();
    show(<NowPlaying seconds={200} onSeek={seek} />, { round: false, height: 600 });
    place(query(".arx-track"), { x: 20, y: 560, width: 400, height: 12 });
    tap(query(".arx-playing"), 120, 565);
    expect(seek).toHaveBeenLastCalledWith(50, by);
  });
});
