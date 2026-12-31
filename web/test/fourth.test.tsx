// What came with the catalogue's fourth round, where its cases can't say it or only a browser has it
import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BarChart, Button, type StageClock, CodeBlock, ComboBox, Countdown, type CountdownHandle, DateField, Empty, GradientField, HoldToConfirm, type HoldToConfirmHandle, KeyValues, type KeyValuesHandle, LevelMeter, LineChart, LogView, type LogViewHandle,
  PinPad, type PinPadHandle, type Point, QrCode, type QrCodeHandle, RangeBar, ReadFirst, type ReadFirstHandle, SlideToConfirm, type SlideToConfirmHandle, Sparkline, Stage, Stat, Stepper, type StepperHandle, Stopwatch, TagField, type TagFieldHandle, TransferList, type TransferListHandle, Tree, words,
} from "../src/index.ts";
import { backspace, by, drag, layOut, paste, place, query, show, type Shown, tap, toldTo, write } from "./help.tsx";

const keyOf = (shown: Shown) => shown.stage.registry.document().contexts.at(-1)?.key;
const labelOf = (shown: Shown, id: string) => shown.offered(id).label;

/** A clock that only goes on when it is told to. */
function handClock(): StageClock & { pass(ms: number): void } {
  let now = 5000;
  const ticks = new Set<() => void>();
  return {
    now: () => now,
    every: (_, tick) => {
      ticks.add(tick);
      return () => ticks.delete(tick);
    },
    pass: (ms) => {
      act(() => {
        for (const until = now + ms; now < until; ) {
          now = Math.min(now + 30, until);
          [...ticks].forEach((tick) => tick());
        }
      });
    },
  };
}

describe("hold to confirm", () => {
  const setUp = (more: object = {}, props: object = {}) => {
    const [clock, done, ref] = [handClock(), vi.fn(), createRef<HoldToConfirmHandle>()];
    const ui = (options: object = {}) => <><HoldToConfirm label="Erase" ms={1000} onConfirm={done} ref={ref} {...more} {...options} /><Button label="Keep" /></>;
    const shown = show(ui(), { clock, ...props });
    const button = screen.getByRole("button", { name: "Erase" });
    place(button, { width: 300, height: 60 });
    return { clock, done, ref, shown, button, again: (options: object) => shown.again(ui(options), { clock, ...props }) };
  };
  const at = { pointerId: 1, button: 0, clientX: 50, clientY: 30 };

  it("by a finger: early is nothing, and full is once", () => {
    const { clock, done, ref, button } = setUp();
    fireEvent.pointerDown(button, at);
    clock.pass(600);
    expect(ref.current?.share()).toBeCloseTo(0.6);
    expect(screen.getByRole("progressbar", { name: "Erase" }).getAttribute("aria-valuenow")).toBe("60");
    fireEvent.pointerUp(button, at);
    fireEvent.click(button, { detail: 1 });
    expect([done.mock.calls.length, ref.current?.share(), ref.current?.refused()?.id]).toEqual([0, 0, "hold_longer"]);
    expect(screen.getByRole("status").textContent).toBe("Hold until it is full");
    fireEvent.pointerDown(button, at);
    expect(ref.current?.refused()).toBeNull();
    clock.pass(5000);
    clock.pass(5000);
    fireEvent.pointerUp(button, at);
    fireEvent.click(button, { detail: 1 });
    expect([done.mock.calls.length, ref.current?.refused()]).toEqual([1, null]);
  });
  it.each([
    ["leaves it", (button: Element) => fireEvent.pointerMove(button, { ...at, clientY: 90 })],
    ["scrolls the page", (button: Element) => fireEvent.pointerCancel(button, at)],
  ])("a finger that %s ends it", (_, end) => {
    const { clock, done, button } = setUp();
    fireEvent.pointerDown(button, at);
    clock.pass(500);
    end(button);
    clock.pass(5000);
    fireEvent.pointerUp(button, at);
    expect(done).not.toHaveBeenCalled();
  });
  it.each([" ", "Enter"])("by the key %j, whose repeats are no presses", (key) => {
    const { clock, done, ref, button } = setUp();
    act(() => button.focus());
    fireEvent.keyDown(button, { key });
    for (let i = 0; i < 4; i++) {
      fireEvent.keyDown(button, { key, repeat: true });
      clock.pass(200);
    }
    fireEvent.keyUp(button, { key });
    expect([done.mock.calls.length, ref.current?.refused()?.id]).toEqual([0, "hold_longer"]);
    fireEvent.keyDown(button, { key });
    clock.pass(1000);
    expect(done).toHaveBeenCalledOnce();
  });
  it("by a key also where the arrows aren't the dial", () => {
    const { clock, done, button } = setUp({}, { keys: false });
    fireEvent.keyDown(button, { key: " " });
    clock.pass(1000);
    fireEvent.keyUp(button, { key: " " });
    expect(done).toHaveBeenCalledOnce();
  });
  it("ends when the page's focus goes, as the key may come up elsewhere, and says nothing of it", () => {
    const { clock, done, ref, button } = setUp();
    act(() => button.focus());
    fireEvent.keyDown(button, { key: " " });
    clock.pass(500);
    act(() => button.blur());
    clock.pass(5000);
    expect([done.mock.calls.length, ref.current?.share(), ref.current?.refused()]).toEqual([0, 0, null]);
  });
  it("ends with another page, something over it, and when it goes", () => {
    const { clock, done, shown, again } = setUp();
    shown.turn();
    const holding = (end: () => void) => {
      act(() => shown.stage.pressDown());
      clock.pass(500);
      act(end);
      clock.pass(5000);
      act(() => shown.stage.pressUp());
    };
    holding(() => shown.stage.newPage());
    holding(() => again({ hidden: true }));
    again({});
    shown.turn(-1);
    holding(() => shown.unmount());
    expect(done).not.toHaveBeenCalled();
  });
  it("says how it is done, and a click of a screen reader is asked whether it is meant", () => {
    const { button, ref, done } = setUp();
    expect(document.getElementById(button.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Hold until it is full");
    fireEvent.click(button, { detail: 0 });
    expect([ref.current?.refused(), ref.current?.asks(), done.mock.calls.length]).toEqual([null, true, 0]);
    const yes = screen.getByRole("button", { name: "Confirm: Erase" });
    expect(document.activeElement).toBe(yes);
    expect(screen.getByRole("button", { name: "Erase" })).toBe(button);
    fireEvent.click(yes, { detail: 0 });
    expect([ref.current?.asks(), done.mock.calls.length]).toEqual([false, 1]);
    expect(screen.queryByRole("button", { name: "Confirm: Erase" })).toBeNull();
  });
  it("fills in quarters where nothing is to move", () => {
    const drawn = (props: object) => {
      const { clock, button, shown } = setUp({}, props);
      fireEvent.pointerDown(button, at);
      clock.pass(620);
      const share = document.querySelector(".arx-hold-share")?.getAttribute("stroke-dasharray");
      shown.unmount();
      return share;
    };
    expect([drawn({}), drawn({ motion: "none" })]).toEqual(["0.62 2", "0.5 2"]);
  });
});

describe("slide to confirm", () => {
  const setUp = () => {
    const [done, ref] = [vi.fn(), createRef<SlideToConfirmHandle>()];
    const shown = show(<><SlideToConfirm label="Power off" onConfirm={done} ref={ref} /><Button label="Keep" /></>);
    const slide = query(".arx-slide");
    place(slide, { width: 350, height: 50 }); // 300 to go
    return { done, ref, shown, slide };
  };
  it("confirms at its end under a finger, once, and not before (62)", () => {
    const { done, ref, slide } = setUp();
    drag(slide, [[20, 20], [100, 20], [220, 20]]);
    expect([done.mock.calls.length, ref.current?.at(), ref.current?.refused()?.id]).toEqual([0, 0, "slide_further"]);
    drag(slide, [[20, 20], [200, 20], [319, 20], [120, 20]]); // Nearly there and back again is no yes
    expect(done).not.toHaveBeenCalled();
    drag(slide, [[20, 20], [200, 20], [330, 20]], false); // The finger is still down
    expect([done.mock.calls.length, ref.current?.at(), ref.current?.refused()]).toEqual([1, 0, null]);
    fireEvent.pointerMove(slide, { clientX: 100, clientY: 20, pointerId: 1, button: 0 });
    fireEvent.pointerMove(slide, { clientX: 340, clientY: 20, pointerId: 1, button: 0 });
    expect(done).toHaveBeenCalledOnce(); // However often the same finger gets there
    fireEvent.pointerUp(slide, { clientX: 340, clientY: 20, pointerId: 1, button: 0 });
    drag(slide, [[20, 20], [330, 20]]);
    expect(done).toHaveBeenCalledTimes(2);
    tap(slide, 20, 20);
    expect([done.mock.calls.length, ref.current?.refused()?.id]).toEqual([2, "slide_further"]);
  });
  it("is a range for a keyboard, whose end confirms", () => {
    const { done, shown } = setUp();
    const range = screen.getByRole<HTMLInputElement>("slider", { name: "Power off" });
    act(() => range.focus());
    fireEvent.change(range, { target: { value: "9" } }); // As a screen reader sets it
    expect([range.getAttribute("aria-valuetext"), done.mock.calls.length]).toEqual(["90%", 0]);
    fireEvent.keyDown(range, { key: "Enter" }); // Before its end that brings it back
    expect([range.getAttribute("aria-valuetext"), done.mock.calls.length]).toEqual(["0%", 0]);
    fireEvent.change(range, { target: { value: "10" } });
    expect([range.getAttribute("aria-valuetext"), done.mock.calls.length]).toEqual(["0%", 1]);
    shown.press();
    shown.turn(9);
    act(() => screen.getByRole("button", { name: "Keep" }).focus());
    expect(done).toHaveBeenCalledOnce();
  });
});

describe("read first", () => {
  const long = "All of this has to be read. ".repeat(20);
  let forget = () => {};
  afterEach(() => forget());

  it("isn't read while nobody could see it, and is once its end was in view", () => {
    const [done, ref] = [vi.fn(), createRef<ReadFirstHandle>()];
    show(<ReadFirst title="Terms" text={long} button="I agree" onConfirm={done} ref={ref} />);
    expect(ref.current?.isRead()).toBe(false); // jsdom gives it no size
    forget = layOut();
    const [box, button] = [query(".arx-read-text"), screen.getByRole("button", { name: "I agree" })];
    fireEvent.scroll(box);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    tap(button);
    expect(ref.current?.refused()?.id).toBe("read_it_first");
    box.scrollTop = 1e6;
    fireEvent.scroll(box);
    expect([ref.current?.isRead(), ref.current?.refused(), button.getAttribute("aria-disabled")]).toEqual([true, null, null]);
    tap(button);
    expect(done).toHaveBeenCalledOnce();
  });
  it("by keys: the arrows read, also when the focus comes back from the button, which is never held", () => {
    forget = layOut();
    const done = vi.fn();
    const shown = show(<ReadFirst title="Terms" text={long} button="I agree" onConfirm={done} />);
    const button = screen.getByRole("button", { name: "I agree" });
    act(() => button.focus());
    act(() => query(".arx-read-text").focus());
    expect(shown.stage.held()).toBe(true);
    shown.turn(200);
    act(() => button.focus());
    expect(shown.stage.held()).toBe(false);
    fireEvent.keyDown(button, { key: "Enter" });
    fireEvent.keyUp(button, { key: "Enter" });
    expect(done).toHaveBeenCalledOnce();
  });
  it("the same text again says nothing new, and another one has to be read, with another key", () => {
    forget = layOut();
    const ref = createRef<ReadFirstHandle>();
    const ui = (text: string) => <ReadFirst title="Terms" text={text} button="Ok" ref={ref} />;
    const shown = show(ui("Short."));
    const key = keyOf(shown);
    shown.again(ui("Short."));
    act(() => ref.current?.setText("Terms", "Short."));
    expect([ref.current?.isRead(), keyOf(shown)]).toEqual([true, key]);
    act(() => ref.current?.setText("Terms", long));
    expect([ref.current?.isRead(), keyOf(shown) === key]).toEqual([false, false]);
    expect(shown.offered("terms")).toMatchObject({ confirm: "read", readFirst: `Terms. ${long}` });
    expect(shown.operate("terms", { op: "confirm" }, key)).toBe("stale");
  });
});

describe("dates and lengths of time", () => {
  it("the day that was wanted comes back in the hands of an app, too", () => {
    function App(): ReactNode {
      const [day, setDay] = useState("2026-01-31");
      return <><DateField label="Day" value={day} onChange={setDay} /><Button label="Ok" /></>;
    }
    const shown = show(<App />);
    shown.operate("day-month", { op: "nudge", delta: 1 });
    expect(labelOf(shown, "day")).toBe("Day: 2026-02-28");
    shown.operate("day-month", { op: "nudge", delta: 1 });
    expect(labelOf(shown, "day")).toBe("Day: 2026-03-31");
  });
  it("shows a year while it is typed, and says a month by its name", () => {
    show(<DateField label="Day" defaultValue="2026-12-28" />);
    const [, month, year] = document.querySelectorAll<HTMLInputElement>(".arx-field input");
    expect(month?.getAttribute("aria-valuetext")).toBe("December");
    act(() => year?.focus());
    write("20");
    expect(document.querySelectorAll(".arx-field-text")[2]?.textContent).toBe("20");
  });

  it("a countdown asks the app's clock, tells once that it is over, and again after more time was given", () => {
    const [hand, done, ref] = [handClock(), vi.fn(), createRef<CountdownHandle>()];
    let now = 100;
    show(<Countdown label="Tea" length={60000} clock={() => now} onDone={done} ref={ref} />, { clock: hand });
    now += 50000;
    hand.pass(100); // The stage's clock only wakes it
    expect(screen.getByRole("timer").getAttribute("aria-label")).toBe("Tea, 10 seconds left");
    act(() => ref.current?.stop());
    now += 50000;
    expect([ref.current?.remaining(), ref.current?.running()]).toEqual([10000, false]);
    act(() => ref.current?.start());
    now += 20000;
    hand.pass(100);
    hand.pass(100);
    expect([done.mock.calls.length, ref.current?.reads()]).toEqual([1, "Tea, time is up"]);
    act(() => ref.current?.setLength(100000));
    now += 100000;
    hand.pass(100);
    expect(done).toHaveBeenCalledTimes(2);
  });
  it("goes by what the app says the clock shows, and stands still without one", () => {
    const ui = (at: number, running = true) => <><Stopwatch label="Lap" at={at} running={running} /><Stopwatch label="None" elapsed={3000} /></>;
    const shown = show(ui(1000));
    const time = () => [...document.querySelectorAll(".arx-stopwatch-time")].map((one) => one.textContent);
    shown.again(ui(66000));
    expect(time()).toEqual(["1:05", "0:03"]);
    shown.again(ui(70000, false)); // Stopped at what the clock shows then
    shown.again(ui(99000, false));
    expect(time()).toEqual(["1:09", "0:03"]);
  });
});

describe("charts", () => {
  const points: Point[] = [3, 7, 12].map((value, i) => ({ label: "ABC"[i], value }));
  it("follow a finger from point to point", () => {
    const change = vi.fn();
    const shown = show(<><LineChart label="Heat" points={points} onChange={change} /><Button label="Ok" /></>);
    place(query(".arx-chart-in"), { x: 0, width: 200, height: 100 });
    drag(query(".arx-chart"), [[190, 5], [130, 5], [20, 6]]);
    expect(toldTo(change).flat()).toEqual([1, 0]);
    expect(shown.stage.held()).toBe(true);
    const range = screen.getByRole("slider", { name: "Heat: 3 points, from 3 to 12, last 12" });
    expect(range.getAttribute("aria-valuetext")).toBe("A: 3");
  });
  it("a bar under its middle, and bars below 0 hang from it", () => {
    const shown = show(<BarChart label="B" points={[{ value: 10 }, { value: -10 }, { value: 5 }]} />);
    place(query(".arx-chart-in"), { x: 0, width: 300, height: 100 });
    tap(query(".arx-chart"), 60, 50);
    expect(shown.offered("b")).toMatchObject({ focused: 0 });
    const bars = [...document.querySelectorAll<HTMLElement>(".arx-chart-bar")].map((one) => [one.style.getPropertyValue("--from"), one.style.getPropertyValue("--to")]);
    expect(bars).toEqual([["0.5", "1"], ["0", "0.5"], ["0.5", "0.75"]]);
  });
  it("leave a gap for what isn't a number", () => {
    show(<LineChart label="Heat" points={[{ value: 1 }, { value: 2 }, { value: Number.NaN }, { value: 3 }, { value: 4 }]} />);
    expect(document.querySelectorAll(".arx-chart-values")).toHaveLength(2);
    expect(document.body.innerHTML).not.toContain("NaN");
  });
  it("stay on the point that the app says", () => {
    const shown = show(<LineChart label="Heat" points={points} point={0} />);
    shown.operate("heat", { op: "select", option: "c" });
    expect(shown.offered("heat")).toMatchObject({ focused: 0 });
  });
  it("meters say what they show in words", () => {
    show(
      <>
        <LevelMeter label="Wind" value={34} peak={71} unit="km/h" />
        <RangeBar label="Humidity" value={72} low={40} high={60} unit="%" />
        <Stat label="Sun" value="4.5" unit="h" change="1.2 h" trend="down" />
        <Sparkline label="Cloud" values={[8, 6, 2]} marked={1} />
      </>,
    );
    expect(screen.getByRole("meter", { name: "Wind" }).getAttribute("aria-valuetext")).toBe("34 km/h, peak 71 km/h");
    expect(screen.getByRole("meter", { name: "Humidity" }).getAttribute("aria-valuetext")).toBe("72%, above 60%");
    expect(screen.getByRole("img", { name: "Sun, 4.5 h, down 1.2 h" })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Cloud: 3 points, from 2 to 8, last 2" })).toBeTruthy();
    expect(query(".arx-spark-dot").style.getPropertyValue("--x")).toBe("0.5");
  });
});

describe("more to show", () => {
  it("a QR code never says what is in it, and says when that is too long", () => {
    const ref = createRef<QrCodeHandle>();
    const shown = show(<QrCode label="Guests" text="WIFI:P:hunter2;;" ref={ref} />);
    expect(screen.getByRole("img", { name: "Guests, QR code" })).toBeTruthy();
    expect(document.documentElement.outerHTML + JSON.stringify(shown.stage.registry)).not.toContain("hunter2");
    const { size = 0, dots = [] } = ref.current?.code() ?? {};
    const drawn = Array<number>(size * size).fill(0);
    for (const [, x, y, run] of (query(".arx-qr path").getAttribute("d") ?? "").matchAll(/M(\d+) (\d+)h(\d+)/g)) {
      drawn.fill(1, Number(y) * size + Number(x), Number(y) * size + Number(x) + Number(run));
    }
    expect(drawn).toEqual(dots); // What is drawn is what was made
    act(() => expect(ref.current?.setText("x".repeat(300))).toBe(false));
    expect([ref.current?.code(), ref.current?.reads()]).toEqual([null, "Guests, Too long"]);
  });

  it("a log takes what the app draws anew as what came, and stays where somebody reads", () => {
    const ref = createRef<LogViewHandle>();
    const ui = (lines: string[]) => <><LogView label="Log" lines={lines} rows={2} most={5} ref={ref} /><Button label="Ok" /></>;
    const seen = () => [...document.querySelectorAll(".arx-log-line")].map((one) => one.textContent).join("");
    const shown = show(ui(["a", "b", "c"]));
    shown.again(ui(["a", "b", "c", "d"]));
    expect([seen(), ref.current?.follows()]).toEqual(["cd", true]);
    shown.operate("log", { op: "move", delta: -1 });
    shown.again(ui(["b", "c", "d", "e", "f"])); // The app keeps only some
    expect([seen(), ref.current?.unseen(), ref.current?.count()]).toEqual(["bc", 2, 5]);
    expect(shown.offered("log")).toMatchObject({ label: "Log: 2 new", items: [{ id: "line-2" }, {}, {}, {}, { id: "line-6" }] });
    fireEvent.click(screen.getByRole("button", { name: "2 new" }));
    expect(seen()).toBe("ef");
    shown.again(ui(["x"])); // Another log
    expect([seen(), ref.current?.count()]).toEqual(["x", 1]);
  });

  it("names and values are a list of terms, and one that isn't set says so", () => {
    const ref = createRef<KeyValuesHandle>();
    show(<KeyValues title="Boat" rows={[{ label: "Built", value: "1987" }, { label: "Owner" }]} ref={ref} />);
    expect(screen.getAllByRole("definition").map((one) => one.textContent)).toEqual(["1987", "not set"]);
    act(() => expect([ref.current?.setValue("owner", "Ada"), ref.current?.setValue("nobody", "x")]).toEqual([true, false]));
    expect(ref.current?.reads()).toBe("Boat. Built: 1987. Owner: Ada");
  });
  it("code can be marked without that being a press", () => {
    const shown = show(<><CodeBlock text={"a\nb\nc"} rows={2} numbers /><Button label="Ok" /></>);
    const marked = vi.spyOn(window, "getSelection").mockReturnValue({ toString: () => "a" } as Selection);
    tap(query(".arx-code-card"));
    expect(shown.stage.held()).toBe(false);
    marked.mockRestore();
    tap(query(".arx-code-card"));
    expect(shown.stage.held()).toBe(true);
    expect([...document.querySelectorAll<HTMLElement>(".arx-code-line")].map((one) => one.dataset.arxNumber)).toEqual(["1", "2", "3"]);
  });
  it("the button of an empty state", () => {
    const add = vi.fn();
    show(<Empty title="No music" action="Add some" onAction={add} />);
    tap(screen.getByRole("button", { name: "Add some" }));
    expect(add).toHaveBeenCalledOnce();
  });
});

describe("more to choose with", () => {
  const nodes = [{ label: "Music" }, { label: "Jazz", parent: "music" }, { label: "Notes" }];
  it("a tree says its levels, opens with the right arrow, and is closed again by an app that says so", () => {
    const open = vi.fn();
    const shown = show(<Tree label="Folders" nodes={nodes} onOpen={open} />);
    const music = screen.getByRole("treeitem", { name: "Music" });
    act(() => music.focus());
    fireEvent.keyDown(music, { key: "ArrowRight" });
    expect([music.getAttribute("aria-expanded"), screen.getByRole("treeitem", { name: "Jazz" }).getAttribute("aria-level")]).toEqual(["true", "2"]);
    fireEvent.keyDown(music, { key: "ArrowLeft" });
    expect(toldTo(open)).toEqual([["music", true], ["music", false]]);
    shown.unmount();
    show(<Tree label="Folders" nodes={nodes} open={[]} onOpen={open} />);
    tap(screen.getByRole("treeitem", { name: "Music" }));
    expect(open).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole("treeitem", { name: "Jazz" })).toBeNull();
  });
  it("a node that is in itself hangs nothing up", () => {
    show(<Tree nodes={[{ id: "a", parent: "b" }, { id: "b", parent: "a" }, { label: "C" }]} defaultChosen="a" />);
    expect(screen.getAllByRole("treeitem")).toHaveLength(1);
  });

  it("two lists say when no more fit, until something else happens", () => {
    const ref = createRef<TransferListHandle>();
    const shown = show(<TransferList label="Play" items={[{ label: "A" }, { label: "B" }]} defaultChosen={["a"]} most={1} ref={ref} />);
    tap(screen.getByRole("button", { name: "B, add" }));
    expect([ref.current?.chosen(), ref.current?.refused()?.id]).toEqual([["a"], "too_many"]);
    expect(screen.getByRole("status").textContent).toBe("No more fit");
    shown.turn();
    expect(ref.current?.refused()).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("1 of 1");
  });

  it("tags are typed, taken away and pasted, and what won't do stays to be mended", () => {
    const [change, ref] = [vi.fn(), createRef<TagFieldHandle>()];
    show(<TagField label="Genres" defaultTags={["Jazz"]} onChange={change} ref={ref} />);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Genres, add" });
    act(() => input.focus());
    write("Drum and Bass,");
    expect([ref.current?.tags(), input.value]).toEqual([["Jazz", "Drum and Bass"], ""]);
    write("jazz");
    fireEvent.keyDown(input, { key: "Enter" });
    expect([ref.current?.refused()?.id, input.value, change.mock.calls.length]).toEqual(["already_there", "jazz", 1]);
    backspace(5);
    expect(ref.current?.tags()).toEqual(["Jazz"]);
    paste("Folk, Ska");
    expect(change).toHaveBeenLastCalledWith(["Jazz", "Folk", "Ska"], by);
    tap(screen.getByRole("button", { name: "Jazz, remove" }));
    expect(ref.current?.text()).toBe("Folk, Ska");
  });
  it("a tag is typed with the kit's keyboard where there is no other", () => {
    const ref = createRef<TagFieldHandle>();
    const shown = show(<TagField label="Genres" ref={ref} />, { keyboard: "arx" });
    shown.press();
    shown.press();
    shown.operate("genres-keyboard", { op: "select", option: "a" });
    shown.operate("genres-keyboard", { op: "select", option: "done" });
    expect(ref.current?.tags()).toEqual(["a"]);
  });

  it("whoever types into the open list of a combo box means its field", () => {
    const shown = show(<ComboBox label="Country" choices={[{ label: "Austria" }, { label: "Chile" }]} />);
    tap(screen.getByRole("button"));
    act(() => screen.getByRole("listbox").focus());
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "c" });
    expect(document.activeElement).toBe(screen.getByRole("searchbox"));
    write("chi");
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "Enter" });
    expect(labelOf(shown, "country")).toBe("Country: Chile");
    expect(shown.stage.isCovered()).toBe(false);
  });

  it("a stepper goes by what it shows, also when the app rounds what it is told", () => {
    const ref = createRef<StepperHandle>();
    const units = [{ label: "°C" }, { label: "°F", factor: 5 / 9, offset: -160 / 9, step: 1 }];
    function App(): ReactNode {
      const [{ value, unit }, setAll] = useState({ value: 20, unit: "f" });
      return <Stepper label="Heat" value={value} unit={unit} min={5} max={30} units={units} onChange={(value, unit) => setAll({ value: value ?? Number.NaN, unit })} ref={ref} />;
    }
    const shown = show(<App />);
    expect(shown.stage.registry.list()[1]).toMatchObject({ items: [{ id: "c" }, { id: "f" }], focused: 1 });
    for (let i = 0; i < 9; i++) {
      tap(screen.getByRole("button", { name: "Heat +1" }));
    }
    expect([ref.current?.shown(), ref.current?.value()]).toEqual([77, 25]);
  });

  it("a PIN is in no document, in no attribute and in no log, and neither is how much of it there is", () => {
    const logs = (["log", "info", "warn", "error", "debug"] as const).map((name) => vi.spyOn(console, name).mockImplementation(() => {}));
    const [done, ref] = [vi.fn(), createRef<PinPadHandle>()];
    const shown = show(<PinPad label="Door" digits={6} onDone={done} ref={ref} />);
    const heard = () => [...document.querySelectorAll(".arx-keypad *")].filter((one) => !one.closest("[aria-hidden=true]")).map((one) => one.outerHTML.replace(/ (?:data-arx-mark|tabindex)="[^"]*"/g, "")).join();
    const [before, document_] = [heard(), JSON.stringify(shown.stage.registry.document())];
    fireEvent.keyDown(screen.getByRole("button", { name: "1" }), { key: "4" });
    for (const digit of "8071") {
      fireEvent.keyDown(screen.getByRole("button", { name: "1" }), { key: digit });
    }
    expect(heard()).toBe(before);
    expect(JSON.stringify(shown.stage.registry.document())).toBe(document_);
    expect(document.documentElement.outerHTML).not.toContain("48071");
    // Nothing that goes through the object finds it, as React's own tools do
    const seen = JSON.stringify(Object.entries(ref.current ?? {}).filter(([, value]) => typeof value !== "object" && typeof value !== "function"));
    expect(seen).not.toContain("48071");
    expect(Object.keys(ref.current ?? {}).some((name) => /enter|code|digit/i.test(name))).toBe(false);
    expect("entered" in (ref.current ?? {})).toBe(false);
    fireEvent.keyDown(screen.getByRole("button", { name: "1" }), { key: "5" });
    expect(done).toHaveBeenCalledExactlyOnceWith("480715", by);
    for (const log of logs) {
      expect(log).not.toHaveBeenCalled();
      log.mockRestore();
    }
  });
});

describe("a gradient", () => {
  it("moves a colour under a finger as far as its neighbours, and opens the one that is held already", () => {
    const change = vi.fn();
    const shown = show(<GradientField label="Sky" defaultValue="#f00 0%, #0f0 50%, #00f 60%" onChange={change} />);
    place(query(".arx-gradient-way"), { x: 0, width: 200, height: 26 });
    const handles = [...document.querySelectorAll<HTMLElement>("[data-stop]")];
    [0, 100, 120].forEach((x, i) => place(handles[i] ?? null, { x: x - 17, width: 34, height: 34 }));
    drag(handles[1] as HTMLElement, [[100, 17], [90, 17], [199, 17]]);
    expect(change).toHaveBeenLastCalledWith("#ff0000 0%, #00ff00 60%, #0000ff 60%", by);
    tap(handles[1] as HTMLElement, 100, 17);
    expect(shown.ids()).toContain("sky-take-away");
    shown.operate("sky-picker-hue", { op: "set", value: 0 });
    expect(change).toHaveBeenLastCalledWith("#ff0000 0%, #ff0000 60%, #0000ff 60%", by);
    shown.operate("sky-take-away", { op: "invoke" });
    expect(labelOf(shown, "sky")).toBe("Sky: #ff0000 0%, #0000ff 60%");
    expect(shown.stage.isCovered()).toBe(false);
  });
});

describe("words", () => {
  it("what stands between two parts is one, and nothing else is written there", () => {
    show(<><Stat label="Outside" value="7" unit="°" change="+2" /><Countdown label="Tea" length={90000} at={0} /></>, { words: { joined: "{after} ← {before}" } });
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("+2 ← 7° ← Outside");
    expect(screen.getByRole("timer").getAttribute("aria-label")).toBe("30 seconds ← 1 minute left ← Tea");
    expect(words.joined).toBe("{before}, {after}");
  });
  it("a server draws all of it without a clock or a page", () => {
    const html = renderToString(<Stage><HoldToConfirm label="Erase" /><Countdown length={1000} /><DateField label="Day" /><PinPad label="Door" /></Stage>);
    expect(html).toContain("0:01");
  });
});

beforeEach(() => void vi.restoreAllMocks());
