// What the first review asked for beyond its own tests, and what was found in the files that it hadn't read.
import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Accordion, Breadcrumb, Button, type ButtonHandle, Calendar, Carousel, type CarouselHandle, CarouselPage, Chooser, ColorPicker, Dial, Dialog, errorKey, Hint, Keypad, List, Menu,
  NowPlaying, Number as NumberField, type Operation, Popover, Radial, Radio, RangeSlider, Rating, Row, Segmented, Select, Sheet, Slider, type SliderHandle, Tabs, TimePicker, Toast,
  Toggle, Transport, Wheel,
} from "../src/index.ts";
import { by, place, query, show, tap, toldTo } from "./help.tsx";

const key = (name: string, on: Element = document.activeElement ?? document.body) => fireEvent.keyDown(on, { key: name });
const mainKey = (shown: ReturnType<typeof show>) => shown.stage.registry.document().contexts[0]?.key;
const items = (shown: ReturnType<typeof show>, id: string) => {
  const one = shown.offered(id);
  return one.kind === "list" || one.kind === "choice" ? one.items.map((item) => item.id) : [];
};

describe("a press with nothing in focus", () => {
  it("shows where the dial is, and the next one holds", () => {
    const change = vi.fn();
    const shown = show(<Slider label="Level" defaultValue={50} onChange={change} />);
    shown.press();
    expect(shown.stage.focused()?.id()).toBe("level");
    expect([shown.stage.held(), shown.stage.showsFocus()]).toEqual([false, true]);
    shown.press();
    expect(shown.stage.held()).toBe(true);
    expect(change).not.toHaveBeenCalled();
  });
});

describe("what can't be reached", () => {
  const two = (change: () => void, more: { disabled?: boolean; hidden?: boolean }, inside = (one: ReactNode) => one) => (
    <>
      {inside(<Slider label="Level" defaultValue={50} onChange={change} {...more} />)}
      <Button label="Ok" />
    </>
  );
  it.each([
    ["disabled", (change: () => void) => two(change, { disabled: true })],
    ["hidden", (change: () => void) => two(change, { hidden: true })],
  ])("lets go when it is %s, and isn't held again by itself", (_, ui) => {
    const change = vi.fn();
    const shown = show(two(change, {}));
    shown.turn();
    shown.press();
    expect(shown.stage.held()).toBe(true);
    shown.again(ui(change));
    expect(shown.stage.held()).toBe(false);
    shown.again(two(change, {}));
    expect(shown.stage.held()).toBe(false);
    shown.again(ui(change));
    shown.turn();
    shown.press();
    expect(change).not.toHaveBeenCalled();
    expect(shown.stage.focused()?.id()).toBe("ok");
  });

  it("lets go when what it is in is hidden", () => {
    const change = vi.fn();
    const ui = (hidden: boolean) => two(change, {}, (one) => <div hidden={hidden}>{one}</div>);
    const shown = show(ui(false));
    shown.turn();
    shown.press();
    shown.again(ui(true));
    shown.turn();
    shown.press();
    expect(change).not.toHaveBeenCalled();
  });

  it("isn't dragged on once it is disabled or covered", () => {
    for (const later of [<Slider key="s" label="Level" defaultValue={50} disabled />, null]) {
      const change = vi.fn();
      const ui = (after: boolean) => (
        <>
          {after && later ? later : <Slider key="s" label="Level" defaultValue={50} onChange={change} />}
          {after && !later && <Dialog title="Sure?" buttons={[{ label: "Yes" }]} />}
        </>
      );
      const shown = show(ui(false));
      place(query(".arx-track"), { width: 100, height: 10 });
      const slider = query(".arx-slider");
      const at = (clientX: number) => ({ clientX, clientY: 5, pointerId: 1, button: 0 });
      fireEvent.pointerDown(slider, at(50));
      fireEvent.pointerMove(slider, at(70));
      expect(change).toHaveBeenCalledOnce();
      shown.again(ui(true));
      fireEvent.pointerMove(slider, at(90));
      fireEvent.pointerUp(slider, at(90));
      expect(change).toHaveBeenCalledOnce();
      shown.unmount();
    }
  });

  it("isn't pressed under a dialog, and doesn't take its focus", () => {
    const press = vi.fn();
    const shown = show(
      <>
        <Button label="Under" onPress={press} />
        <Dialog title="Sure?" buttons={[{ label: "Yes" }]} />
      </>,
    );
    fireEvent.click(screen.getByText("Under"));
    expect(press).not.toHaveBeenCalled();
    expect(shown.stage.focused()?.id()).toBe("yes");
  });

  it("isn't covered by a dialog that is hidden itself", () => {
    const ui = (hidden: boolean) => (
      <>
        <Button label="Under" />
        <Dialog title="Sure?" buttons={[{ label: "Yes" }]} hidden={hidden} />
      </>
    );
    const shown = show(ui(true));
    expect(shown.ids()).toEqual(["under"]);
    expect(query(".arx-screen").hasAttribute("inert")).toBe(false);
    shown.again(ui(false));
    expect(shown.ids()).toEqual(["yes", "back"]);
  });

  it("closes the list of a select that is disabled meanwhile", () => {
    const change = vi.fn();
    const ui = (disabled: boolean) => <Select label="Theme" choices={[{ label: "Sand" }, { label: "Slate" }]} onChange={change} disabled={disabled} />;
    const shown = show(ui(false));
    fireEvent.click(query(".arx-select"));
    shown.again(ui(true));
    expect(screen.queryByRole("listbox")).toBeNull();
    shown.again(ui(false));
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("is off in now playing with all of its buttons", () => {
    const next = vi.fn();
    const shown = show(<NowPlaying seconds={60} onSeek={() => {}} transport={{ onNext: next }} disabled />);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(shown.operate("player-next", { op: "invoke" })).toBe("no_effect");
    expect(next).not.toHaveBeenCalled();
  });

  it("does nothing for a pointer on a screen without touch", () => {
    const shown = show(
      <>
        <Slider label="Level" />
        <Button label="Ok" />
      </>,
      { input: "dial" },
    );
    shown.turn();
    shown.press();
    tap(query(".arx-screen"));
    expect(shown.stage.held()).toBe(true);
  });
});

describe("back", () => {
  it("isn't there for what can't be left, and Escape stays in the stage", () => {
    const outside = vi.fn();
    document.addEventListener("keydown", outside);
    const shown = show(<Dialog title="Update" canLeave={false} buttons={[{ label: "Go on" }]} />);
    expect(shown.stage.registry.operate("back", { op: "invoke" })).toBe("unknown");
    expect(shown.back()).toBe(true); // Used up, though nothing closed
    expect(key("Escape")).toBe(false); // Prevented
    document.removeEventListener("keydown", outside);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("closes what is open when others ask for it, also while something in it is held", () => {
    const shown = show(
      <Sheet title="Lamp">
        <Slider label="Level" />
        <Toggle label="Sun" />
      </Sheet>,
    );
    shown.turn();
    shown.press();
    expect(shown.operate("back", { op: "invoke" })).toBe("done");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("a keyboard on a range", () => {
  const change = vi.fn();
  const page = (
    <>
      <Button label="First" />
      <Slider label="Level" defaultValue={50} onChange={change} />
      <RangeSlider label="Comfort" defaultLow={20} defaultHigh={60} />
      <a href="#there">Link</a>
    </>
  );
  const level = () => screen.getByRole("slider", { name: "Level" });

  it("holds it as Tab comes, and lets go as it leaves", () => {
    const shown = show(page);
    act(() => level().focus());
    expect(shown.stage.held()).toBe(true);
    key("ArrowRight");
    key("ArrowUp");
    key("ArrowLeft");
    expect(shown.offered("level")).toMatchObject({ value: 51 });
    act(() => screen.getByRole("button", { name: "First" }).focus());
    expect(shown.stage.held()).toBe(false);
    act(() => level().focus());
    act(() => screen.getByRole("link").focus());
    expect(shown.stage.held()).toBe(false);
    shown.turn();
    expect(shown.offered("level")).toMatchObject({ value: 51 });
  });

  it("goes from one end of a range to the other", () => {
    const shown = show(page);
    act(() => screen.getByRole("slider", { name: "Comfort from" }).focus());
    key("ArrowUp");
    act(() => screen.getByRole("slider", { name: "Comfort to" }).focus());
    key("ArrowUp");
    expect([shown.offered("comfort-low"), shown.offered("comfort-high")]).toMatchObject([{ value: 21 }, { value: 61 }]);
  });

  it("keeps the dial's own rule, and never lets the browser move what isn't held", () => {
    const shown = show(<><Button label="First" /><Slider label="Level" defaultValue={50} /></>);
    act(() => screen.getByRole("button").focus());
    key("ArrowDown");
    expect(document.activeElement).toBe(level());
    expect(shown.stage.held()).toBe(false);
    expect(key("ArrowRight")).toBe(false); // Prevented, at the end of the page too
    expect(shown.offered("level")).toMatchObject({ value: 50 });
  });

  it("isn't taken for a pointer, which only holds what it presses", () => {
    const shown = show(page);
    fireEvent.pointerDown(level());
    act(() => level().focus());
    expect(shown.stage.held()).toBe(false);
  });

  it("leaves a range of the app's own alone", () => {
    const shown = show(<><Button label="First" /><input type="range" aria-label="Own" /></>);
    act(() => screen.getByLabelText("Own").focus());
    expect(key("ArrowRight")).toBe(true);
    expect(shown.stage.focused()).toBeNull();
  });

  it("goes along with the days of a calendar into the next month", () => {
    show(<Calendar defaultDate="2026-08-31" />);
    act(() => screen.getByRole("button", { name: "31 August" }).focus());
    key("ArrowRight");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "1 September" }));
    key("ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "8 September" }));
  });
});

describe("ids", () => {
  it("keeps back for what closes a dialog", () => {
    const told = vi.fn();
    const shown = show(<Dialog title="Setup" buttons={[{ label: "Back", onPress: told }, { label: "Next" }]} />);
    expect(shown.ids()).toEqual(["back-2", "next", "back"]);
    shown.operate("back-2", { op: "invoke" });
    expect(told).toHaveBeenCalledOnce();
  });

  it("gives nobody the id of a part of something else", () => {
    const shown = show(
      <>
        <Toggle label="Comfort low" />
        <RangeSlider label="Comfort" />
        <Select label="Theme" choices={[{ label: "Sand" }]} />
        <Button label="Theme options" />
        <Button label="Player play" />
        <Transport />
        <Button label="Time hour" />
        <TimePicker />
        <Button label="Color hue" />
        <ColorPicker />
      </>,
    );
    const ids = shown.ids();
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("comfort-2-low");
    expect(ids).toContain("theme-options-2");
  });

  it("tells rows with one name apart, everywhere", () => {
    const same = [{ label: "Intro" }, { label: "Intro" }, { label: "東京" }];
    const told = vi.fn();
    const shown = show(
      <>
        <Radio id="radio" choices={same} onChange={told} />
        <Tabs id="tabs" choices={same} onChange={told} />
        <Wheel id="wheel" items={["Intro", "Intro", "東京"]} onChange={told} />
        <Radial id="radial" items={same} onPick={told} />
        <List id="list" count={3} item={(i) => same[i] ?? {}} onPick={told} />
        <Select id="select" choices={same} onChange={told} />
        <Menu id="menu" items={same.map((one, i) => ({ ...one, onPress: () => told(i) }))} />
      </>,
    );
    for (const id of ["radio", "tabs", "wheel", "radial", "list"]) {
      expect(items(shown, id), id).toEqual(["intro", "intro-2", "item-3"]);
      expect(shown.operate(id, { op: "select", option: "intro-2" })).toBe("done");
      expect(told, id).toHaveBeenLastCalledWith(1, by);
    }
    for (const id of ["select", "menu"]) {
      expect(items(shown, `${id}-options`), id).toEqual(["intro", "intro-2", "item-3"]);
      shown.operate(id, { op: "invoke", option: "item-3" });
      expect(told, id).toHaveBeenLastCalledWith(...(id === "menu" ? [2] : [2, by]));
    }
  });

  it("names two sheets, and a dialog called main, apart", () => {
    const shown = show(
      <Sheet title="One">
        <Sheet title="Two" />
      </Sheet>,
    );
    expect(new Set(shown.stage.registry.contexts().map((one) => one.id)).size).toBe(3);
    shown.unmount();
    const other = show(<Dialog id="main" title="Sure?" buttons={[{ label: "Yes" }]} />);
    expect(other.stage.registry.document().contexts.map((one) => one.id)).toEqual(["main", "main-2"]);
  });
});

describe("the key of a page", () => {
  const press = vi.fn();
  const page = <Button label="Delete" onPress={press} />;

  it("is another one with another page, also if its controls stay, and what was meant for the last one is refused", () => {
    press.mockClear();
    const shown = show(page, { page: "a" });
    const before = mainKey(shown);
    expect(before).toBe("main#0");
    shown.again(page, { page: "a" });
    expect(mainKey(shown)).toBe(before);
    shown.again(page, { page: "b" });
    const { registry } = shown.stage;
    expect(shown.operate("delete", { op: "invoke" }, before)).toBe("stale");
    expect(errorKey("stale")).toBe("op.stale_context");
    expect(press).not.toHaveBeenCalled();
    expect(registry.operate("delete", { op: "invoke" }, mainKey(shown))).toBe("done");
    expect(registry.operate("delete", { op: "invoke" })).toBe("done");
    shown.again(page, { page: "a" });
    expect(mainKey(shown)).not.toBe(before); // It came again
  });

  it("is the app's word where it gives one", () => {
    const shown = show(<Button key="a" label="A" />, { page: "one" });
    shown.again(<Button key="b" label="B" />);
    expect(mainKey(shown)).toBe("main#0");
  });

  it("is another one without a page once nothing is left of it", () => {
    const shown = show(<><Button key="a" label="A" /><Button key="b" label="B" /></>);
    shown.again(<><Button key="b" label="B" /><Button key="c" label="C" /></>);
    expect(mainKey(shown)).toBe("main#0");
    shown.again(<Button key="d" label="D" />);
    expect(mainKey(shown)).not.toBe("main#0");
  });

  it("lets go of what was held on the page before", () => {
    const ui = <><Slider label="Level" /><Button label="Ok" /></>;
    const shown = show(ui, { page: "a" });
    shown.turn();
    shown.press();
    shown.again(ui, { page: "b" });
    expect(shown.stage.held()).toBe(false);
  });

  it("is refused under a dialog, whose own key counts then", () => {
    const shown = show(page);
    const before = mainKey(shown);
    shown.again(<>{page}<Dialog title="Sure?" buttons={[{ label: "Delete" }]} /></>);
    const { registry } = shown.stage;
    expect(registry.operate("back", { op: "invoke" }, before)).toBe("stale");
    expect(shown.operate("back", { op: "invoke" }, registry.document().contexts[1]?.key)).toBe("done");
  });

  it("has the app's boot, from the stage or from a document", () => {
    const shown = show(page, { boot: "b1", app: "lamp" });
    expect(mainKey(shown)).toBe("main#b1.0");
    const other = shown.stage.registry.document({ boot: "b2" }).contexts[0]?.key;
    expect(shown.stage.registry.operate("delete", { op: "invoke" }, other)).toBe("done");
    expect(shown.stage.registry.operate("delete", { op: "invoke" }, "main#b0.0")).toBe("stale");
  });
});

describe("what comes from outside", () => {
  const wrong: [string, unknown][] = [
    ["level", { op: "nudge", delta: Number.NaN }],
    ["level", { op: "nudge", delta: "1" }],
    ["level", { op: "nudge" }],
    ["level", { op: "nudge", delta: 0.5 }],
    ["level", { op: "set", value: "7" }],
    ["level", { op: "set", value: true }],
    ["fan", { op: "set", value: "false" }],
    ["fan", { op: "set", value: 2 }],
    ["fan", { op: "set" }],
    ["porch", { op: "set", value: "off" }],
    ["size", { op: "focus", index: 0.5 }],
    ["size", { op: "move", delta: Number.POSITIVE_INFINITY }],
    ["size", { op: "select", option: 1 }],
    ["songs", { op: "focus", index: "1" }],
    ["day", { op: "move", delta: 9e15 }],
    ["comfort-low", { op: "nudge", delta: Number.NaN }],
    ["day", null],
  ];
  it.each(wrong)("is refused for %s if it is %o", (id, operation) => {
    const told = vi.fn();
    const shown = show(
      <>
        <Slider label="Level" onChange={told} />
        <Toggle label="Fan" onChange={told} />
        <Row label="Porch" trailing="switch" onChange={told} />
        <Segmented label="Size" choices={[{ label: "S" }, { label: "M" }]} onChange={told} />
        <List title="Songs" count={3} item={(i) => ({ label: `${i}` })} onPick={told} />
        <Calendar id="day" onChange={told} />
        <RangeSlider label="Comfort" onChange={told} />
      </>,
    );
    const before = JSON.stringify(shown.stage.registry);
    expect(shown.operate(id, operation as Operation)).toBe("bad_arguments");
    expect(JSON.stringify(shown.stage.registry)).toBe(before);
    expect(told).not.toHaveBeenCalled();
  });

  it("doesn't take an empty id for what is there now", () => {
    const told = vi.fn();
    const shown = show(<><Keypad label="Code" onDone={told} digits={1} /><Select label="Theme" choices={[{ label: "Sand" }]} /></>);
    expect(shown.operate("code", { op: "select", option: "" })).toBe("unknown_option");
    expect(shown.operate("theme", { op: "invoke", option: "" })).toBe("unknown_option");
    expect(shown.operate("theme-options", { op: "invoke" })).toBe("unsupported");
    expect(shown.operate("theme", { op: "explode" } as unknown as Operation)).toBe("unsupported");
    expect(told).not.toHaveBeenCalled();
    expect(shown.stage.registry.contexts()).toHaveLength(1);
  });

  it("doesn't enter what is disabled, or leave what another one entered", () => {
    const shown = show(<><Select id="a" choices={[{ label: "A" }]} /><Select id="b" choices={[{ label: "B" }]} disabled /></>);
    expect(shown.operate("b", { op: "focus" })).toBe("no_effect");
    shown.operate("a", { op: "focus" });
    expect(shown.operate("b", { op: "blur" })).toBe("done");
    expect(shown.stage.registry.document().contexts[0]?.focused).toBe("a");
  });

  it("says no_effect where nothing moves, and stays where a breadcrumb is", () => {
    const choose = vi.fn();
    const shown = show(
      <>
        <RangeSlider label="Comfort" defaultLow={0} />
        <Breadcrumb label="Where" path={[{ label: "Home" }, { label: "Jazz" }]} onChange={choose} />
        <Calendar defaultDate="9999-12-31" />
        <TimePicker step={7} />
      </>,
    );
    expect(shown.operate("comfort-low", { op: "nudge", delta: -1 })).toBe("no_effect");
    expect(shown.operate("where", { op: "select", option: "jazz" })).toBe("done"); // It is here already
    expect(shown.operate("where", { op: "focus", index: 1 })).toBe("no_effect"); // In the list, and not for the dial
    expect(choose).not.toHaveBeenCalled();
    expect(shown.operate("calendar", { op: "move", delta: 1 })).toBe("no_effect");
    shown.operate("time-minute", { op: "set", value: 59 });
    expect(shown.offered("time-minute")).toMatchObject({ value: 49, max: 49 }); // Not around to 0
  });

  it("doesn't turn at all by what isn't a number", () => {
    const shown = show(<Slider label="Level" defaultValue={5} />);
    expect(shown.stage.turn(Number.NaN)).toBe(false);
    expect(shown.offered("level")).toMatchObject({ value: 5 });
  });
});

describe("what the app says", () => {
  const value = (shown: ReturnType<typeof show>, id: string): unknown => {
    const one = shown.offered(id);
    return one.kind === "range" ? one.value : one.kind === "toggle" ? one.on : one.kind === "choice" ? (one.selected ?? undefined) : one.kind === "list" ? one.items.find((item) => item.chosen)?.id : one.label;
  };
  const choices = [{ label: "A" }, { label: "B" }];
  const all: [string, ReactNode, Operation, unknown][] = [
    ["slider", <Slider id="x" value={5} />, { op: "set", value: 8 }, 5],
    ["dial", <Dial id="x" value={5} />, { op: "set", value: 8 }, 5],
    ["number", <NumberField id="x" value={5} />, { op: "set", value: 8 }, 5],
    ["rating", <Rating id="x" value={2} />, { op: "set", value: 4 }, 2],
    ["toggle", <Toggle id="x" on={false} />, { op: "flip", on: true }, false],
    ["row", <Row id="x" trailing="switch" on />, { op: "flip", on: false }, true],
    ["accordion", <Accordion id="x" open />, { op: "flip", on: false }, true],
    ["segmented", <Segmented id="x" choices={choices} chosen={0} />, { op: "select", option: "b" }, "a"],
    ["tabs", <Tabs id="x" choices={choices} chosen={0} />, { op: "select", option: "b" }, "a"],
    ["wheel", <Wheel id="x" items={["A", "B"]} chosen={0} loops />, { op: "select", option: "b" }, "a"],
    ["select", <Select id="x" label="X" choices={choices} chosen={0} />, { op: "invoke", option: "b" }, "X: A"],
    ["calendar", <Calendar id="x" date="2026-12-22" />, { op: "select", option: "2026-12-24" }, "2026-12-22"],
  ];
  it.each(all)("is so: a %s that isn't drawn otherwise goes back", (_, ui, operation, wanted) => {
    const shown = show(ui);
    expect(shown.operate("x", operation)).toBe("done");
    expect(value(shown, "x")).toBe(wanted);
  });

  it("is so for those with two numbers, and for music", () => {
    const shown = show(
      <>
        <RangeSlider id="r" low={20} high={60} />
        <TimePicker id="t" hour={6} minute={30} />
        <ColorPicker id="c" hue={10} light={50} />
        <NowPlaying seconds={100} at={40} onSeek={() => {}} transport={{ playing: true }} />
      </>,
    );
    const ids: [string, unknown][] = [["r-low", 20], ["r-high", 60], ["t-hour", 6], ["t-minute", 30], ["c-hue", 10], ["c-light", 50], ["player-position", 40]];
    for (const [id, wanted] of ids) {
      expect(shown.operate(id, { op: "nudge", delta: 1 }), id).toBe("done");
      expect(value(shown, id), id).toBe(wanted);
    }
    expect(shown.operate("player-play", { op: "flip", on: false })).toBe("done");
    expect(shown.offered("player-play")).toMatchObject({ on: true });
  });

  it("is told once for each change by a person, and never for its own", () => {
    const told = vi.fn();
    function Limited() {
      const [level, setLevel] = useState(4);
      return <Slider label="Level" value={level} max={10} onChange={(next) => { told(next); setLevel(Math.min(next, 5)); }} />;
    }
    const shown = show(<Limited />);
    shown.turn(3);
    expect(shown.offered("level")).toMatchObject({ value: 5 });
    shown.turn(1);
    shown.turn(-1);
    expect(shown.offered("level")).toMatchObject({ value: 4 });
    expect(toldTo(told).flat()).toEqual([7, 6, 4]);
  });

  it("doesn't lose a step when two come before React draws", () => {
    function Following() {
      const [level, setLevel] = useState(50);
      return <Slider label="Level" value={level} onChange={setLevel} />;
    }
    const { stage, offered } = show(<Following />);
    act(() => {
      stage.turn(1);
      stage.turn(1);
    });
    expect(offered("level")).toMatchObject({ value: 52 });
  });

  it("starts with a default and is left alone then", () => {
    const ref = createRef<SliderHandle>();
    const ui = (start: number) => <Slider label="Level" defaultValue={start} ref={ref} />;
    const shown = show(ui(5));
    shown.operate("level", { op: "set", value: 8 });
    shown.again(ui(5));
    shown.again(ui(20));
    expect(ref.current?.value()).toBe(8);
    act(() => ref.current?.setValue(9));
    shown.again(<Slider label="Level" value={3} ref={ref} />);
    expect(ref.current?.value()).toBe(3);
  });

  it("isn't drawn for ever when it isn't a number", () => {
    const shown = show(
      <>
        <Slider label="Level" value={Number.NaN} min={2} />
        <RangeSlider label="Comfort" low={Number.NaN} high={Number.NaN} />
        <TimePicker hour={Number.NaN} minute={Number.NaN} />
        <ColorPicker hue={Number.NaN} light={Number.NaN} />
      </>,
    );
    expect(shown.offered("level")).toMatchObject({ value: null }); // Nobody knows it, since the eleventh round
    expect(shown.offered("time-hour")).toMatchObject({ value: 0 });
  });

  it("can name a choice before the choices are there", () => {
    const ui = (some: { label: string }[]) => <><Tabs label="Controlled" choices={some} chosen={1} /><Tabs label="Started" choices={some} defaultChosen={1} /></>;
    const shown = show(ui([]));
    shown.again(ui(choices));
    expect([value(shown, "controlled"), value(shown, "started")]).toEqual(["b", "b"]);
  });
});

describe("functions that are data", () => {
  it("a wheel's items, a calendar's marks and a chooser's rows follow the app", () => {
    const words = (all: string[]) => (i: number) => all[i] ?? "";
    const ui = (all: string[], day: string) => (
      <>
        <Wheel label="Size" count={2} item={words(all)} />
        <Calendar defaultDate="2026-12-22" marked={(one) => one === day} />
        <Chooser list={{ title: "Go", count: 2, item: (i) => ({ label: `Go ${all[i]}` }) }} />
      </>
    );
    const shown = show(ui(["One", "Two"], "2026-12-03"));
    shown.again(ui(["Three", "Four"], "2026-12-04"));
    expect(query(".arx-wheel").textContent).toContain("Three");
    expect(query(".arx-day-mark").parentElement?.textContent).toBe("4");
    expect(screen.getByText("Go Four")).toBeTruthy();
  });

  it("doesn't say that anything changed when a new function answers the same", () => {
    const ui = () => <List title="Songs" count={3} item={(i) => ({ label: `Song ${i}` })} />;
    const shown = show(ui());
    shown.stage.registry.document();
    const { seq } = shown.stage.registry;
    shown.again(ui());
    expect(shown.stage.registry.seq).toBe(seq);
  });

  it("calls what the app drew last, not what it drew before", () => {
    const seen: string[] = [];
    const ui = (word: string) => (
      <>
        <NowPlaying seconds={0} transport={{ onNext: () => void seen.push(`next ${word}`) }} />
        <Dialog title="Save?" buttons={[{ label: "Save", onPress: () => void seen.push(`save ${word}`) }]} />
      </>
    );
    const shown = show(ui("old"));
    shown.again(ui("new"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    shown.operate("player-next", { op: "invoke" });
    expect(seen).toEqual(["save new", "next new"]);
  });
});

describe("the dial's place", () => {
  it("stays on play when there is no song before this one", () => {
    const [next, play] = [vi.fn(), vi.fn()];
    const ui = (first: boolean) => <Transport onPrevious={first ? null : () => {}} onNext={next} onPlay={play} />;
    const shown = show(ui(false));
    shown.turn();
    shown.turn();
    shown.again(ui(true));
    shown.press();
    expect(play).toHaveBeenCalledOnce();
    expect(next).not.toHaveBeenCalled();
  });

  it("stays at the last one when what it was on is gone, and nothing that was meant for that counts", () => {
    const pick = vi.fn();
    const ui = (labels: string[]) => <Radial label="Mode" items={labels.map((label) => ({ label }))} onPick={pick} />;
    const shown = show(ui(["Heat", "Cool", "Dry"]));
    shown.turn();
    shown.turn(2);
    const { key } = shown.stage.registry.document().contexts[0] ?? {};
    shown.again(ui(["Heat", "Cool"]));
    expect([shown.stage.focused()?.id(), shown.stage.focusedStop()]).toEqual(["mode", 1]);
    expect(shown.operate("mode", { op: "select" }, key)).toBe("stale");
    expect(pick).not.toHaveBeenCalled();
    shown.press();
    expect(pick).toHaveBeenCalledExactlyOnceWith(1, by);
  });

  it("holds the first part again after back", () => {
    const shown = show(<><RangeSlider label="Comfort" defaultLow={20} defaultHigh={60} /><Button label="Ok" /></>);
    shown.turn();
    shown.press();
    shown.press();
    shown.back();
    shown.press();
    shown.turn();
    expect(shown.offered("comfort-low")).toMatchObject({ value: 21 });
  });

  it("is on a page that is there, when a carousel loses some", () => {
    const ref = createRef<CarouselHandle>();
    const ui = (count: number) => (
      <Carousel label="Rooms" ref={ref}>
        {Array.from({ length: count }, (_, i) => <CarouselPage key={i} label={`${i}`} />)}
      </Carousel>
    );
    const shown = show(ui(3));
    shown.turn(2);
    shown.again(ui(2));
    expect(ref.current?.now()).toBe(1);
    expect(shown.offered("rooms")).toMatchObject({ focused: 1, total: 2 });
  });
});

describe("a toast", () => {
  it("with something to press stays while it has the focus", () => {
    vi.useFakeTimers();
    try {
      const undo = vi.fn();
      const ui = <><Button label="Archive" /><Toast text="Archived" action="Undo" onAction={undo} ms={1000} /></>;
      const shown = show(ui);
      shown.turn();
      shown.turn();
      expect(shown.stage.focused()?.id()).toBe("undo");
      act(() => void vi.advanceTimersByTime(60_000));
      shown.press();
      expect(undo).toHaveBeenCalledOnce();
      shown.unmount();
      const other = show(ui);
      other.turn();
      other.turn();
      act(() => void vi.advanceTimersByTime(60_000));
      expect(screen.getByRole("status")).toBeTruthy();
      other.turn(-1); // It was time
      expect(screen.queryByRole("status")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("can be pressed by a pointer over a dialog, and leaves the dialog its focus", () => {
    const undo = vi.fn();
    const shown = show(<><Toast text="Archived" action="Undo" onAction={undo} /><Dialog title="Next?" buttons={[{ label: "Yes" }]} /></>);
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(undo).toHaveBeenCalledOnce();
    expect(shown.stage.focused()?.id()).toBe("yes");
  });
});

describe("what a screen reader hears of what is open", () => {
  const said = (element: Element) => document.getElementById(element.getAttribute("aria-describedby") ?? "")?.textContent;

  it("a dialog's text, and a name for each", () => {
    const shown = show(<Dialog title="Delete it?" text="It is gone from all devices." buttons={[{ label: "Delete", tone: "danger" }]} />);
    const dialog = screen.getByRole("alertdialog", { name: "Delete it?" });
    expect(said(dialog)).toBe("It is gone from all devices.");
    shown.again(<Dialog key="b" text="Only words." />);
    expect(screen.getByRole("dialog", { name: "Only words." }).hasAttribute("aria-describedby")).toBe(false);
    shown.again(<Sheet key="c" />);
    expect(screen.getByRole("dialog", { name: "sheet" })).toBeTruthy();
    shown.again(<Chooser key="d" list={{ title: "Go to" }} />);
    expect(screen.getByRole("dialog", { name: "Go to" })).toBeTruthy();
  });

  it("a hint from what it is about, as long as it is there", () => {
    const button = createRef<ButtonHandle>();
    const about = <Button label="Volume" ref={button} />;
    const shown = show(about);
    shown.again(<>{about}<Hint about={button} text="Only here" /></>);
    expect(said(query(".arx-button"))).toBe("Only here");
    shown.again(<>{about}<Popover about={button} /></>);
    expect(query(".arx-button").hasAttribute("aria-describedby")).toBe(false);
    expect(screen.getByRole("dialog", { name: "Volume" })).toBeTruthy();
  });
});

describe("a tiny screen", () => {
  it("is one under 128 pixels, for a dial, with rows for four", () => {
    const list = <List title="Songs" count={4} item={(i) => ({ label: `Song ${i}`, detail: "Long" })} />;
    const shown = show(list, { width: 128, height: 64, round: false });
    expect(shown.stage.metrics).toMatchObject({ tiny: true, input: "dial" });
    expect(query(".arx-stage").style.getPropertyValue("--arx-tiny-row")).toBe("16px");
    expect(document.querySelector(".arx-list-detail")).toBeNull();
    shown.again(list, { width: 128, height: 128, round: false });
    expect(shown.stage.metrics).toMatchObject({ tiny: false, input: "touch" });
    shown.again(list, { width: 128, height: 64, input: "touch" });
    expect(shown.stage.metrics.input).toBe("touch");
  });
});
