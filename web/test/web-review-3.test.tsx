// What a reviewer who hadn't seen this library found in it: ../../docs/review/web-review-3.md. Each has its number there. Those that only a real engine shows are in
// browsers/tests/review.spec.ts
import { act, cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import { createRef, type ReactNode, useState } from "react";
import { createPortal } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Accordion, Alert, Button, type ButtonHandle, Checkbox, Chip, ColorPicker, ComboBox, Countdown, Dialog, Fader, Gauge, Hint, HoldToConfirm, Keypad, Keys, LevelMeter, List, LogView, type LogViewHandle, MaskField, Menu, MixerStrip, Number as NumberInput, Page, Pager, PinPad, PrefixField,
  RangeBar, ReorderList, Row, ScaleChooser, SecretField, type SecretFieldHandle, Select, SlideToConfirm, Slider, Sparkline, Stage, type StageCore, Stopwatch, StepSequencer, TagField, TextField, Toast, Toggle, Transport, Tree, Waveform,
} from "../src/index.ts";
import { drag, place, query, show, tap, toldTo, write } from "./help.tsx";

const finger = { pointerId: 1, button: 0, clientX: 20, clientY: 20 };
/** An event of a finger, at a moment that whoever saw it says. */
const at = (kind: "pointerDown" | "pointerUp" | "keyDown" | "keyUp", on: Element, ms: number, more: object = finger) => {
  const event = createEvent[kind](on, more);
  Object.defineProperty(event, "timeStamp", { value: ms });
  fireEvent(on, event);
};
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const slideOf = (): Element => {
  const slide = query(".arx-slide");
  place(slide, { width: 340, height: 60 });
  return slide;
};

describe("A1: how long something was held lies between the two events", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  /** The page is busy for that long: its clock goes on, and what was due runs once, late. */
  const block = (ms: number) => {
    const until = performance.now() + ms;
    const now = vi.spyOn(performance, "now").mockReturnValue(until);
    act(() => void vi.runOnlyPendingTimers());
    return () => now.mockRestore();
  };
  it("a short tap never confirms, however late the page hears of it", () => {
    const done = vi.fn();
    show(<HoldToConfirm label="Erase" ms={1000} onConfirm={done} />);
    at("pointerDown", button("Erase"), 5000);
    const free = block(1500);
    at("pointerUp", button("Erase"), 5080);
    free();
    expect(done).not.toHaveBeenCalled();
    at("keyDown", button("Erase"), 9000, { key: " " });
    const freed = block(1500);
    at("keyUp", button("Erase"), 9080, { key: " " });
    freed();
    expect(done).not.toHaveBeenCalled();
  });
  it("and a long one does, also if nobody drew its ring", () => {
    const done = vi.fn();
    show(<HoldToConfirm label="Erase" ms={1000} onConfirm={done} />);
    at("pointerDown", button("Erase"), 5000);
    at("pointerUp", button("Erase"), 6000);
    expect(done).toHaveBeenCalledOnce();
  });
  it("a tempo is tapped when the finger came down, and not when the page had time", () => {
    const tempo = vi.fn();
    // The app's clock is what the page's is when it is asked
    show(<Transport tempo={100} onTempo={tempo} clock={() => new Event("now").timeStamp} />);
    const now = new Event("now").timeStamp;
    for (const ms of [-2000, -1500, -1000, -500]) {
      at("pointerDown", button("Tap"), now + ms); // All of them are heard of now
    }
    expect(toldTo(tempo).at(-1)?.[0]).toBeCloseTo(120, 0);
  });
});

describe("A2: what a finger has ends when it is covered, hidden or off", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const later = () => act(() => void vi.advanceTimersByTime(5000));
  const dialog = <Dialog title="Help" buttons={[{ label: "Ok" }]} />;

  it("a hold, while a second finger opens a dialog", () => {
    const done = vi.fn();
    function App(): ReactNode {
      const [open, setOpen] = useState(false);
      return <><HoldToConfirm label="Erase" ms={1000} onConfirm={done} /><Button label="Help" onPress={() => setOpen(true)} />{open && dialog}</>;
    }
    show(<App />);
    fireEvent.pointerDown(button("Erase"), finger);
    fireEvent.pointerDown(button("Help"), { ...finger, pointerId: 2 });
    fireEvent.pointerUp(button("Help"), { ...finger, pointerId: 2 });
    fireEvent.click(button("Help"), { detail: 1 });
    later();
    expect(done).not.toHaveBeenCalled();
  });
  it("a hold, while the dial has gone elsewhere and the app opens a dialog", () => {
    const done = vi.fn();
    const ui = (open: boolean) => <><HoldToConfirm label="Erase" ms={1000} onConfirm={done} /><Button label="Help" />{open && dialog}</>;
    const shown = show(ui(false));
    fireEvent.pointerDown(button("Erase"), finger);
    shown.turn();
    shown.turn();
    shown.again(ui(true));
    later();
    expect(done).not.toHaveBeenCalled();
  });
  it("a hold in something of the app's own that is hidden", () => {
    const done = vi.fn();
    const ui = (hidden: boolean) => <div hidden={hidden}><HoldToConfirm label="Erase" ms={1000} onConfirm={done} /></div>;
    const shown = show(ui(false));
    fireEvent.pointerDown(button("Erase"), finger);
    shown.again(ui(true));
    later();
    expect(done).not.toHaveBeenCalled();
  });
  it("keys that sound end their notes, and the finger plays none after that", () => {
    const note = vi.fn();
    const ui = (open: boolean) => <><Keys from={60} to={64} onNote={note} />{open && dialog}</>;
    const shown = show(ui(false));
    const key = query('[data-arx-key="0"]');
    fireEvent.pointerDown(key, finger);
    shown.again(ui(true));
    expect(toldTo(note)).toEqual([[60, 100, true], [60, 0, false]]);
    fireEvent.pointerMove(query('[data-arx-key="2"]'), finger);
    fireEvent.pointerUp(key, finger);
    expect(note).toHaveBeenCalledTimes(2);
  });
  it.each([
    ["a slider", (told: () => void) => <Slider label="Volume" onChange={told} />, ".arx-slider", ".arx-track", [[0, 6], [60, 6]], [150, 6]],
    ["a fader", (told: () => void) => <Fader label="Level" onChange={told} />, ".arx-fader", ".arx-track", [[6, 200], [6, 150]], [6, 60]],
  ] as [string, (told: () => void) => ReactNode, string, string, [number, number][], [number, number]][])("a drag of %s, also once nothing covers it any more", (_, one, on, track, points, further) => {
    const told = vi.fn();
    const ui = (open: boolean) => <>{one(told)}{open && dialog}</>;
    const shown = show(ui(false));
    place(query(track), on === ".arx-fader" ? { width: 12, height: 300 } : { width: 300, height: 12 });
    drag(query(on), points, false);
    const count = told.mock.calls.length;
    expect(count).toBeGreaterThan(0);
    shown.again(ui(true));
    shown.again(ui(false));
    fireEvent.pointerMove(query(on), { ...finger, clientX: further[0], clientY: further[1] });
    fireEvent.pointerUp(query(on), { ...finger, clientX: further[0], clientY: further[1] });
    fireEvent.click(query(on), { clientX: further[0], clientY: further[1], detail: 1 });
    expect(told).toHaveBeenCalledTimes(count);
  });
});

describe("A3: what was interrupted begins again from its start", () => {
  it("a slide needs all of its way", () => {
    const done = vi.fn();
    const ui = (disabled: boolean) => <SlideToConfirm label="Power off" onConfirm={done} disabled={disabled} />;
    const shown = show(ui(false));
    const slide = slideOf();
    drag(slide, [[30, 30], [226, 30]], false);
    shown.again(ui(true));
    shown.again(ui(false));
    fireEvent.pointerMove(slide, { ...finger, clientX: 310 });
    expect(done).not.toHaveBeenCalled();
    fireEvent.pointerUp(slide, { ...finger, clientX: 310 });
    drag(slide, [[30, 30], [310, 30]]);
    expect(done).toHaveBeenCalledOnce();
  });
  it("an item that somebody carried isn't another one afterwards", () => {
    const told = vi.fn();
    const ui = (disabled: boolean) => <ReorderList label="Sources" defaultItems={["Radio", "Phone", "Tape"].map((label) => ({ label }))} onChange={told} disabled={disabled} />;
    const shown = show(ui(false));
    const rows = [...document.querySelectorAll(".arx-order-row")];
    rows.forEach((one, i) => place(one, { y: i * 50, width: 300, height: 50 }));
    const list = query(".arx-order");
    drag(list, [[290, 20], [290, 75]], false);
    expect(told).toHaveBeenCalledOnce();
    shown.again(ui(true));
    shown.again(ui(false));
    fireEvent.pointerMove(list, { ...finger, clientX: 290, clientY: 140 });
    fireEvent.pointerUp(list, { ...finger, clientX: 290, clientY: 140 });
    expect(told).toHaveBeenCalledOnce();
  });
});

describe("A4: what the app has in a page keeps its keys", () => {
  it.each([
    ["a button that isn't one", <div key="a" role="button" tabIndex={0} data-testid="own" />],
    ["a player", <audio key="a" controls tabIndex={0} data-testid="own" />],
    ["something to write in", <div key="a" contentEditable suppressContentEditableWarning tabIndex={0} data-testid="own" />],
    ["a list of its own", <div key="a" role="listbox" tabIndex={0} data-testid="own" />],
  ])("%s", (_, own) => {
    const press = vi.fn();
    const shown = show(<><Button label="Save" onPress={press} />{own}<Button label="Next" /></>);
    shown.turn();
    const element = screen.getByTestId("own");
    act(() => element.focus());
    for (const key of [" ", "Enter", "ArrowDown", "ArrowRight"]) {
      expect(fireEvent.keyDown(element, { key }), `${key} isn't taken`).toBe(true);
      fireEvent.keyUp(element, { key });
    }
    expect(press).not.toHaveBeenCalled();
    expect(shown.stage.focused()?.id()).toBe("save");
  });
});

describe("A5 and A6: an input method", () => {
  it("has all the keys while it is at work", () => {
    const done = vi.fn();
    const shown = show(<><TextField label="Name" defaultValue="Ada" onDone={done} /><TagField label="Tags" /><Button label="Next" /></>);
    for (const input of document.querySelectorAll<HTMLInputElement>(".arx-text-input, .arx-tag-input")) {
      act(() => input.focus());
      const before = [shown.stage.focused()?.id(), shown.stage.focusedStop()];
      fireEvent.compositionStart(input);
      for (const key of ["Enter", " ", "ArrowDown", "ArrowUp"]) {
        expect(fireEvent.keyDown(input, { key, isComposing: true }), key).toBe(true);
        expect(fireEvent.keyDown(input, { key, keyCode: 229 }), key).toBe(true);
      }
      expect([shown.stage.focused()?.id(), shown.stage.focusedStop()]).toEqual(before);
    }
    expect(done).not.toHaveBeenCalled();
  });
  const compose = (on: Element, steps: string[]) => {
    fireEvent.compositionStart(on);
    for (const data of steps) {
      fireEvent(document.activeElement ?? on, new InputEvent("input", { bubbles: true, data, inputType: "insertCompositionText", isComposing: true }));
    }
    fireEvent.compositionEnd(on, { data: steps.at(-1) ?? "" });
  };
  it("gives each letter of a part once", () => {
    const told = vi.fn();
    show(<PrefixField label="Prefix" defaultValue={8} onChange={told} />);
    const input = query("input");
    act(() => input.focus());
    compose(input, ["2", "24"]);
    expect(toldTo(told)).toEqual([[2], [24]]);
  });
  it("takes one back with it", () => {
    const told = vi.fn();
    show(<PrefixField label="Prefix" defaultValue={8} onChange={told} />);
    const input = query("input");
    act(() => input.focus());
    compose(input, ["1", "12", "1"]);
    expect(toldTo(told).at(-1)).toEqual([1]);
  });
});

describe("A7: a control that can't be used has nothing open", () => {
  it("the keys of a field type nothing any more, and are closed", () => {
    const told = vi.fn();
    const ui = (disabled: boolean) => <><TextField label="Name" onChange={told} disabled={disabled} /><Button label="Next" /></>;
    const shown = show(ui(false), { keyboard: "arx" });
    tap(query(".arx-text-input"));
    const letter = button("k");
    shown.again(ui(true));
    expect(document.querySelector(".arx-keyboard")).toBeNull();
    fireEvent.click(letter, { detail: 1 });
    expect(told).not.toHaveBeenCalled();
    expect(shown.stage.isCovered()).toBe(false);
  });
  it("a select closes its list with what is around it", () => {
    const ui = (hidden: boolean) => <><Page hidden={hidden}><Select label="Sort" choices={[{ label: "Name" }, { label: "Size" }]} /></Page><Button label="Next" /></>;
    const shown = show(ui(false));
    shown.operate("sort", { op: "invoke" });
    expect(shown.stage.isCovered()).toBe(true);
    shown.again(ui(true));
    expect([shown.stage.isCovered(), shown.ids()]).toEqual([false, ["next"]]);
  });
});

describe("A8: what an app did in a callback counts from then on", () => {
  function App({ press, then }: { press: () => void; then: "off" | "gone" | "hidden" | "covered" }): ReactNode {
    const [is, setIs] = useState(false);
    return (
      <>
        <Fader label="Bend" min={-100} sprung onChange={(value) => value === 0 && setIs(true)} />
        {!(is && then === "gone") && <Button label="Next" onPress={press} disabled={is && then === "off"} hidden={is && then === "hidden"} />}
        {is && then === "covered" && <Dialog title="Stop" buttons={[{ label: "Ok" }]} />}
      </>
    );
  }
  it.each(["off", "gone", "hidden", "covered"] as const)("a tap on what is %s by then does nothing", (then) => {
    const press = vi.fn();
    const shown = show(<App press={press} then={then} />);
    shown.turn();
    shown.press();
    shown.turn(5);
    tap(button("Next"));
    expect(press).not.toHaveBeenCalled();
  });
});

it("A9: the switches of a tree have an id each, however alike and long their names are", () => {
  const nodes = [2023, 2024].flatMap((year) => [{ id: `holidays-by-the-sea-in-the-year-${year}`, label: `${year}` }, { id: `${year}`, label: "One", parent: `holidays-by-the-sea-in-the-year-${year}` }]);
  const opened = vi.fn();
  const shown = show(<Tree label="Pictures from all of our holidays" nodes={nodes} onOpen={opened} />);
  const ids = shown.ids().filter((id) => id.includes("-open-"));
  expect(new Set(ids).size).toBe(2);
  expect(ids.every((id) => id.length <= 64)).toBe(true);
  shown.operate(ids[1] ?? "", { op: "flip", on: true });
  expect(toldTo(opened)).toEqual([["holidays-by-the-sea-in-the-year-2024", true]]);
});

describe("A10: a secret", () => {
  it("doesn't draw what it is elsewhere, only that it is another one", () => {
    const shown = show(<SecretField label="Password" now="hunter2" />);
    expect(document.body.innerHTML).not.toContain("hunter2");
    expect(query(".arx-field-aside").textContent).toBe("Is another one now");
    expect(JSON.stringify(shown.stage.registry.list())).not.toContain("hunter2");
  });
  it("is only shown until something happens from outside", () => {
    const ref = createRef<SecretFieldHandle>();
    const ui = (value: string, more: object = {}) => <><SecretField label="Password" value={value} ref={ref} {...more} /><Button label="Next" /></>;
    const shown = show(ui("one"));
    const reveal = () => act(() => ref.current?.show(true));
    reveal();
    shown.again(ui("another"));
    expect(ref.current?.shows()).toBe(false);
    reveal();
    act(() => ref.current?.setValue("third"));
    expect(ref.current?.shows()).toBe(false);
    shown.turn();
    reveal();
    shown.turn(20);
    expect([shown.stage.focused()?.id(), ref.current?.shows()]).toEqual(["next", false]);
    reveal();
    shown.again(ui("another", { disabled: true }));
    expect(ref.current?.shows()).toBe(false);
  });
  it("tells nobody that a letter came, by whichever keys", () => {
    const shown = show(<SecretField label="Password" />, { keyboard: "arx" });
    tap(query(".arx-text-input"));
    fireEvent.click(button("a"));
    const { seq } = shown.stage.registry;
    const heard = [...document.querySelectorAll("[role=status], [aria-live]")].map((one) => one.textContent);
    for (const key of ["b", "Shift", "C", "Delete"]) {
      fireEvent.click(button(key));
    }
    expect(shown.stage.registry.seq).toBe(seq);
    expect([...document.querySelectorAll("[role=status], [aria-live]")].map((one) => one.textContent)).toEqual(heard);
    expect([...document.querySelectorAll(".arx-typed-text [data-letter]")].every((one) => one.getAttribute("aria-hidden") === "true")).toBe(true);
  });
  it("that is filled in and too long is refused with words, and not cut", () => {
    const told = vi.fn();
    show(<SecretField label="Password" maxLength={4} onChange={told} />);
    const input = query("input") as HTMLInputElement;
    act(() => input.focus());
    fireEvent.change(input, { target: { value: "hunter2" } });
    expect(told).not.toHaveBeenCalled();
    expect(query(".arx-field-aside").textContent).toBe("Too long");
    expect(input.value).toBe("");
  });
});

it("A11: a keypad for a secret tells no document where the dial is", () => {
  const shown = show(<Keypad label="Code" />);
  const said = new Set<unknown>();
  for (let i = 0; i < 6; i++) {
    shown.turn();
    said.add(shown.stage.registry.document().affordances[0]?.state.focused_index);
  }
  expect([...said]).toEqual([null]);
  cleanup();
  const open = show(<Keypad label="Code" secret={false} />);
  open.turn();
  expect(open.stage.registry.document().affordances[0]?.state.focused_index).toBe(0);
});

it("A12: a digit that is held down is entered once", () => {
  const done = vi.fn();
  show(<><PinPad label="Door" digits={4} onDone={done} /><Keypad label="Code" secret={false} digits={4} /></>);
  for (const pad of document.querySelectorAll<HTMLElement>(".arx-keypad")) {
    const key = pad.querySelector("button") as HTMLElement;
    act(() => key.focus());
    fireEvent.keyDown(key, { key: "1" });
    for (let i = 0; i < 5; i++) {
      fireEvent.keyDown(key, { key: "1", repeat: true });
    }
    fireEvent.keyUp(key, { key: "1" });
    expect(pad.querySelectorAll("[data-arx-on]")).toHaveLength(1);
  }
  expect(done).not.toHaveBeenCalled();
});

describe("A13: a toast", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  it("stays under a finger, and is used when that comes up, with no click if a browser sends none", () => {
    const undo = vi.fn();
    show(<Toast text="Deleted" action="Undo" onAction={undo} ms={1000} />);
    const on = button("Undo");
    fireEvent.pointerDown(on, finger);
    act(() => void vi.advanceTimersByTime(5000));
    fireEvent.pointerUp(on, finger);
    expect(undo).toHaveBeenCalledOnce();
    expect(document.querySelector(".arx-toast")).toBeNull();
  });
  it("goes when the finger does, if that went elsewhere and its time is over", () => {
    const undo = vi.fn();
    show(<Toast text="Deleted" action="Undo" onAction={undo} ms={1000} />);
    fireEvent.pointerDown(button("Undo"), finger);
    act(() => void vi.advanceTimersByTime(5000));
    fireEvent.pointerCancel(button("Undo"), finger);
    expect([undo.mock.calls.length, document.querySelector(".arx-toast")]).toEqual([0, null]);
  });
  it("stays with what its own button made it say, for all of its time", () => {
    const closed = vi.fn();
    function App(): ReactNode {
      const [text, setText] = useState("Deleted");
      return <Toast text={text} action="Undo" onAction={() => setText("It is back")} onClosed={closed} ms={1000} />;
    }
    const shown = show(<App />);
    act(() => void vi.advanceTimersByTime(900));
    shown.operate("undo", { op: "invoke" });
    act(() => void vi.advanceTimersByTime(900));
    expect([screen.queryByText("It is back") !== null, closed.mock.calls.length]).toEqual([true, 0]);
    act(() => void vi.advanceTimersByTime(200));
    expect(closed).toHaveBeenCalledOnce();
  });
});

it("A14: a whole number stays the one that it is, however large", () => {
  const told = vi.fn();
  const shown = show(<><NumberInput label="Count" min={0} max={9007199254740991} value={12345678} onChange={told} /><Slider label="Hz" min={0} max={20_000_000} step={0.5} value={1234567.5} /></>);
  expect(shown.stage.registry.document().affordances.map((one) => [one.state.value, one.state.max])).toEqual([[12345678, 9007199254740991], [1234567.5, 20_000_000]]);
  shown.operate("count", { op: "nudge", delta: 1 });
  shown.operate("count", { op: "set", value: 9007199254740991 });
  expect(toldTo(told)).toEqual([[12345679], [9007199254740991]]);
  expect(query(".arx-number-value > span:not([aria-hidden])").textContent).toBe("12345678");
});

describe("B2: the page's focus never falls to nothing", () => {
  const settled = () => act(async () => {});
  const isInside = (stage: StageCore) => document.activeElement !== document.body && stage.root?.contains(document.activeElement);
  it("when a button turns itself off", async () => {
    function App(): ReactNode {
      const [sent, setSent] = useState(false);
      return <><Button label="Send" disabled={sent} onPress={() => setSent(true)} /><Button label="Next" /></>;
    }
    const { stage } = show(<App />);
    act(() => button("Send").focus());
    fireEvent.keyDown(button("Send"), { key: "Enter" });
    await settled();
    expect(isInside(stage)).toBe(true);
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowDown" });
    expect(document.activeElement?.textContent).toBe("Next");
  });
  it("when the yes of a dialog turns its opener off", async () => {
    function App(): ReactNode {
      const [is, setIs] = useState<"" | "asks" | "gone">("");
      return <><Button label="Delete" disabled={is === "gone"} onPress={() => setIs("asks")} /><Button label="Next" />{is === "asks" && <Dialog title="Sure?" buttons={[{ label: "Yes", onPress: () => setIs("gone") }]} />}</>;
    }
    const { stage } = show(<App />);
    act(() => button("Delete").focus());
    fireEvent.keyDown(button("Delete"), { key: "Enter" });
    fireEvent.keyDown(button("Yes"), { key: "Enter" });
    await settled();
    expect(isInside(stage)).toBe(true);
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowDown" });
    expect(document.activeElement?.textContent).toBe("Next");
  });
  it.each<[string, ReactNode, RegExp]>([
    ["an alert is closed", <Alert key="a" title="Low battery" canClose />, /Close/],
    ["a toast was used", <Toast key="a" text="Deleted" action="Undo" />, /Undo/],
  ])("when %s", async (_, one, name) => {
    const { stage } = show(<>{one}<Button label="Next" /></>);
    act(() => button(name).focus());
    fireEvent.keyDown(button(name), { key: "Enter" });
    await settled();
    expect(isInside(stage)).toBe(true);
  });
  it("when a row takes itself away, or the app does", async () => {
    function App({ without = "" }: { without?: string }): ReactNode {
      const [rows, setRows] = useState(["A", "B", "C"]);
      return rows.filter((one) => one !== without).map((one) => <Row key={one} label={one} onPress={() => setRows(rows.filter((other) => other !== one))} />);
    }
    const shown = show(<App />);
    act(() => button("A").focus());
    fireEvent.keyDown(button("A"), { key: "Enter" });
    await settled();
    expect(isInside(shown.stage)).toBe(true);
    act(() => button("C").focus());
    shown.again(<App without="C" />);
    await settled();
    expect(isInside(shown.stage)).toBe(true);
  });
  it("and never takes it from something else on the page", async () => {
    const { container } = render(<input />);
    const input = container.querySelector("input") as HTMLInputElement;
    const shown = show(<><Button label="A" /><Button label="B" /></>);
    act(() => button("A").focus());
    act(() => input.focus());
    shown.again(<Button label="B" />);
    await settled();
    expect(document.activeElement).toBe(input);
  });
});

describe("B4: without the dial's keys", () => {
  it("a list that is open is used by keys, and left", () => {
    const told = vi.fn();
    show(<Select label="Sort" choices={[{ label: "Name" }, { label: "Size" }, { label: "Age" }]} onChange={told} />, { keys: false });
    const opener = button(/Sort/);
    fireEvent.click(opener, { detail: 0 });
    const list = screen.getByRole("listbox");
    expect(button("Back").tabIndex).toBe(0);
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "Enter" });
    expect(toldTo(told)).toEqual([[2]]);
    fireEvent.click(opener, { detail: 0 });
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});

describe("B5 and B6: aria-label names it, and label is what is drawn", () => {
  const choices = [{ label: "One" }, { label: "Two" }];
  const all: [string, (props: object) => ReactNode][] = [
    ["Button", (p) => <Button {...p} />], ["Toggle", (p) => <Toggle {...p} />], ["Checkbox", (p) => <Checkbox {...p} />], ["Chip", (p) => <Chip {...p} />],
    ["Row", (p) => <Row {...p} trailing="switch" />], ["Accordion", (p) => <Accordion {...p} text="More" />], ["Slider", (p) => <Slider {...p} />], ["Fader", (p) => <Fader {...p} />], ["Number", (p) => <NumberInput {...p} />],
    ["Select", (p) => <Select {...p} choices={choices} chosen={0} />], ["ComboBox", (p) => <ComboBox {...p} choices={choices} chosen={0} />], ["Menu", (p) => <Menu {...p} items={choices} showsLabel />],
    ["PrefixField", (p) => <PrefixField {...p} />], ["MaskField", (p) => <MaskField {...p} />], ["TextField", (p) => <TextField {...p} />], ["StepSequencer", (p) => <StepSequencer {...p} steps={2} />], ["Tree", (p) => <Tree {...p} nodes={[{ label: "A" }]} />],
    ["LogView", (p) => <LogView {...p} />], ["ReorderList", (p) => <ReorderList {...p} items={choices} />], ["Keys", (p) => <Keys {...p} />], ["MixerStrip", (p) => <MixerStrip {...p} />],
  ];
  const names = () => [...document.querySelectorAll("[aria-label], [aria-labelledby]")].map((one) => one.getAttribute("aria-label") ?? document.getElementById(one.getAttribute("aria-labelledby") ?? "")?.textContent ?? "");
  const drawn = () => {
    const walk = document.createTreeWalker(query(".arx-screen"), NodeFilter.SHOW_TEXT);
    const words: string[] = [];
    for (let now = walk.nextNode(); now; now = walk.nextNode()) {
      if (!now.parentElement?.closest(".arx-heard, [hidden]")) {
        words.push(now.textContent ?? "");
      }
    }
    return words.join("|");
  };
  it.each(all)("%s", (_, one) => {
    const both = show(one({ label: "Seen", "aria-label": "Heard" }));
    expect(names().some((name) => name.includes("Heard")), names().join()).toBe(true);
    expect(drawn()).toContain("Seen");
    expect(drawn()).not.toContain("Heard");
    if (_ !== "StepSequencer") {
      expect(both.stage.registry.list()[0]?.label).toContain("Heard"); // Its steps are called by their rows
    }
    both.unmount();
    show(one({ "aria-label": "Heard" }));
    expect(names().some((name) => name.includes("Heard")), names().join()).toBe(true);
    expect(drawn()).not.toContain("Heard");
  });
});

describe("B7: what is open holds the focus in the stage", () => {
  const ui = <><Button label="Under" /><Dialog title="Sure?" buttons={[{ label: "No" }, { label: "Yes" }]} /></>;
  it("Tab goes around in it, both ways", () => {
    show(ui, { keys: false });
    act(() => button("Yes").focus());
    fireEvent.keyDown(button("Yes"), { key: "Tab" });
    expect(document.activeElement).toBe(button("No"));
    fireEvent.keyDown(button("No"), { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(button("Yes"));
  });
  it("and says that it is modal only where the stage is all of the page", () => {
    const shown = show(ui);
    expect(screen.getByRole("dialog").hasAttribute("aria-modal")).toBe(false);
    shown.unmount();
    show(ui, { wholePage: true });
    expect(screen.getByRole("dialog").getAttribute("aria-modal")).toBe("true");
  });
});

describe("B8: a stage somewhere else than in the page itself", () => {
  it("in a shadow root the page's focus goes along", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const root = host.attachShadow({ mode: "open" });
    const into = root.appendChild(document.createElement("div"));
    let stage: StageCore | null = null;
    render(<Stage width={300} height={300} ref={(one) => void (stage = one ?? stage)}><Button label="A" /><Button label="B" /></Stage>, { container: into });
    const [a, b] = [...root.querySelectorAll<HTMLElement>("button")];
    act(() => a?.focus());
    act(() => void (stage as StageCore | null)?.turn(1));
    expect(root.activeElement).toBe(b);
    host.remove();
  });
  it("in the page of an iframe a button is pressed", () => {
    const frame = document.body.appendChild(document.createElement("iframe"));
    const press = vi.fn();
    const inside = frame.contentDocument as Document;
    render(<>{createPortal(<Stage width={300} height={300}><Button label="Save" onPress={press} /></Stage>, inside.body)}</>);
    fireEvent.click(inside.querySelector("button") as Element, { detail: 1 });
    expect(press).toHaveBeenCalledOnce();
    fireEvent.keyDown(inside.querySelector("button") as Element, { key: "Enter" });
    expect(press).toHaveBeenCalledTimes(2);
    cleanup();
    frame.remove();
  });
});

describe("B9: who only has a click", () => {
  const yes = () => screen.queryByRole("button", { name: "Confirm: Erase" });
  it("asks for it, and says yes to what comes then", () => {
    const done = vi.fn();
    show(<HoldToConfirm label="Erase" onConfirm={done} />);
    expect(yes()).toBeNull();
    fireEvent.click(button("Erase"), { detail: 0 });
    expect([done.mock.calls.length, document.activeElement === yes()]).toEqual([0, true]);
    fireEvent.click(yes() as Element, { detail: 0 });
    expect([done.mock.calls.length, yes()]).toEqual([1, null]);
  });
  it("is asked no more once they go elsewhere, or do something else", () => {
    const done = vi.fn();
    const shown = show(<><HoldToConfirm label="Erase" onConfirm={done} /><Button label="Next" /></>);
    const ask = () => fireEvent.click(button("Erase"), { detail: 0 });
    ask();
    act(() => button("Next").focus());
    expect(yes()).toBeNull();
    ask();
    fireEvent.keyDown(yes() as Element, { key: "Escape" });
    expect(yes()).toBeNull();
    ask();
    shown.turn();
    expect(yes()).toBeNull();
    ask();
    shown.again(<><HoldToConfirm label="Erase" onConfirm={done} disabled /><Button label="Next" /></>);
    expect(yes()).toBeNull();
    expect(done).not.toHaveBeenCalled();
  });
  it("and a finger that taps isn't asked: it can hold", () => {
    const done = vi.fn();
    show(<HoldToConfirm label="Erase" onConfirm={done} />);
    tap(button("Erase"));
    tap(button("Erase"));
    expect([done.mock.calls.length, yes()]).toEqual([0, null]);
  });
});

it("B10: all sizes grow with the text size that a person set in the browser", () => {
  const real = window.getComputedStyle.bind(window);
  const styles = vi.spyOn(window, "getComputedStyle").mockImplementation((one, more) => (one.className === "arx-text-size" ? ({ fontSize: "24px" } as CSSStyleDeclaration) : real(one, more)));
  try {
    const { stage, unmount } = show(<Button label="Save" />, { width: 466, height: 466, scale: 1 });
    expect(stage.metrics.scale).toBe(1.5);
    expect(query(".arx-stage").style.getPropertyValue("--arx-scale")).toBe("1.5");
    unmount();
  } finally {
    styles.mockRestore();
  }
  expect(show(<Button label="Save" />, { scale: 1 }).stage.metrics.scale).toBe(1);
});

it("B11: only lines that come are read out, and none that is only scrolled to", () => {
  const ref = createRef<LogViewHandle>();
  const shown = show(<LogView label="Log" rows={2} lines={["1", "2", "3", "4"]} ref={ref} />);
  const heard = () => query(".arx-log [aria-live=polite]").textContent;
  expect([heard(), screen.getByRole("log").getAttribute("aria-live")]).toEqual(["", "off"]);
  act(() => ref.current?.add("5"));
  expect(heard()).toBe("5");
  shown.operate("log", { op: "focus", index: 1 });
  expect(query(".arx-log-card").textContent).toBe("12");
  expect(heard()).toBe("5");
});

describe("C1 and C2: what isn't a number", () => {
  const nothing = Number.NaN;
  it.each<[string, ReactNode]>([
    ["Pager", <Pager key="a" count={3} page={nothing} />], ["ColorPicker", <ColorPicker key="a" alpha={nothing} hue={nothing} />], ["Keys", <Keys key="a" octave={nothing} from={nothing} />], ["ScaleChooser", <ScaleChooser key="a" root={nothing} />],
    ["Slider", <Slider key="a" value={nothing} />], ["Fader", <Fader key="a" value={nothing} />], ["Number", <NumberInput key="a" value={nothing} />], ["Gauge", <Gauge key="a" value={nothing} />], ["LevelMeter", <LevelMeter key="a" value={nothing} />],
    ["RangeBar", <RangeBar key="a" value={nothing} low={nothing} high={nothing} />], ["Countdown", <Countdown key="a" length={nothing} elapsed={nothing} />], ["Stopwatch", <Stopwatch key="a" elapsed={nothing} />], ["MixerStrip", <MixerStrip key="a" level={nothing} pan={nothing} />],
    ["Waveform", <Waveform key="a" start={nothing} end={nothing} />], ["Sparkline", <Sparkline key="a" values={[1, nothing, 3]} />], ["Transport", <Transport key="a" tempo={nothing} position={nothing} onTempo={() => {}} />],
  ])("%s", (_, one) => {
    show(one);
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity/);
  });
});

it("C3: a select and a menu that are off say why", () => {
  const ui = (disabled: boolean) => <><Select label="Sort" choices={[{ label: "Name" }]} disabled={disabled} whyDisabled="Nothing is there" /><Menu id="more" items={[{ label: "Print" }]} disabled={disabled} whyDisabled="Nothing is there" /></>;
  const shown = show(ui(false));
  shown.again(ui(true));
  expect([shown.offered("sort").why, shown.offered("more").why]).toEqual(["Nothing is there", "Nothing is there"]);
});

it("C5: a hint that goes leaves what describes its control by then", () => {
  const ref = createRef<ButtonHandle>();
  const ui = (hint: boolean) => <><Button label="Save" ref={ref} />{hint && <Hint about={ref} text="Or press S" />}</>;
  const shown = show(ui(true));
  const on = button("Save");
  on.setAttribute("aria-describedby", `${on.getAttribute("aria-describedby")} later`);
  shown.again(ui(false));
  expect(on.getAttribute("aria-describedby")).toBe("later");
});

it("C6: only the main button of a mouse taps the tempo", () => {
  let now = 0;
  const tempo = vi.fn();
  show(<Transport tempo={100} onTempo={tempo} clock={() => (now += 500)} />);
  for (let i = 0; i < 4; i++) {
    fireEvent.pointerDown(button("Tap"), { ...finger, button: 2 });
  }
  expect([tempo.mock.calls.length, now]).toEqual([0, 0]);
  for (let i = 0; i < 4; i++) {
    fireEvent.pointerDown(button("Tap"), finger);
  }
  expect(tempo).toHaveBeenCalled();
});

it("a list keeps the row that is nearest to where a finger lets go, however fast that was", () => {
  const picked = vi.fn();
  const shown = show(<List title="Rooms" items={Array.from({ length: 9 }, (_, i) => ({ label: `Room ${i + 1}` }))} onFocus={picked} />);
  const list = screen.getByRole("listbox");
  const pitch = Number(list.style.getPropertyValue("--pitch")) * shown.stage.metrics.scale;
  drag(list, [[50, 200], [50, 200 - 2.4 * pitch]]);
  expect(toldTo(picked)).toEqual([[2]]);
  write("");
});
