import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Accordion, Button, Card, Dialog, List, Page, Radio, Row, Select, Sheet, Slider, Stage, type StageCore, Text, Toast, Toggle, type ToggleHandle, useStage } from "../src/index.ts";
import { by, query, show, tap } from "./help.tsx";

const key = (name: string, on: Element = document.activeElement ?? document.body) => fireEvent.keyDown(on, { key: name });

describe("the dial", () => {
  const three = (press = () => {}) => (
    <Page>
      <Button label="One" onPress={press} />
      <Slider label="Level" defaultValue={50} />
      <Button label="Three" />
    </Page>
  );

  it("shows its mark only once it was used", () => {
    const { stage, turn } = show(three());
    expect(document.querySelector("[data-arx-mark]")).toBeNull();
    turn();
    expect(stage.focused()?.id()).toBe("one");
    expect(query("[data-arx-mark]").textContent).toBe("One");
  });

  it("moves, and stops at both ends", () => {
    const { stage, turn } = show(three());
    turn();
    turn(5);
    expect(stage.focused()?.id()).toBe("three");
    turn();
    expect(stage.focused()?.id()).toBe("three");
    turn(-9);
    expect(stage.focused()?.id()).toBe("one");
  });

  it("uses what has the focus, and first shows where it is", () => {
    const press = vi.fn();
    const shown = show(three(press));
    shown.press();
    expect(press).not.toHaveBeenCalled();
    expect(shown.stage.showsFocus()).toBe(true);
    shown.press();
    expect(press).toHaveBeenCalledOnce();
  });

  it.each([
    ["the next press", (shown: ReturnType<typeof show>) => shown.press()],
    ["back", (shown: ReturnType<typeof show>) => shown.back()],
    ["a click beside it", () => tap(query(".arx-page"))],
  ])("holds a value until %s", (_, letGo) => {
    const shown = show(three());
    shown.turn();
    shown.turn();
    shown.press();
    expect(shown.stage.held()).toBe(true);
    shown.turn(3);
    expect(shown.offered("level")).toMatchObject({ value: 53 });
    letGo(shown);
    expect(shown.stage.held()).toBe(false);
    shown.turn();
    expect(shown.stage.focused()?.id()).toBe("three");
    expect(shown.offered("level")).toMatchObject({ value: 53 });
  });

  it("never lets go because of time", () => {
    vi.useFakeTimers();
    try {
      const shown = show(three());
      shown.turn(1);
      shown.turn(1);
      shown.press();
      act(() => void vi.advanceTimersByTime(60_000));
      expect(shown.stage.held()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("holds the only control from the first turn on, and doesn't let go", () => {
    const shown = show(<Slider label="Level" defaultValue={50} />);
    shown.turn(2);
    expect(shown.offered("level")).toMatchObject({ value: 52 });
    expect(shown.back()).toBe(false);
    tap(query(".arx-screen"));
    shown.turn();
    expect(shown.offered("level")).toMatchObject({ value: 53 });
    shown.press(); // Lets go until the next turn
    expect(shown.stage.held()).toBe(false);
  });

  it("passes by what is disabled or hidden", () => {
    const { stage, turn } = show(
      <>
        <Button label="Off" disabled />
        <Button label="Hidden" hidden />
        <Button label="On" />
        <Text text="Not for it" />
      </>,
    );
    turn();
    expect(stage.focused()?.id()).toBe("on");
  });

  it("goes in the order of the page, also for what came later", () => {
    const ui = (more: boolean) => (
      <>
        <Button key="a" label="A" />
        {more && <Button key="b" label="B" />}
        <Button key="c" label="C" />
      </>
    );
    const shown = show(ui(false));
    shown.again(ui(true));
    expect(shown.ids()).toEqual(["a", "b", "c"]);
    shown.turn();
    shown.turn();
    expect(shown.stage.focused()?.id()).toBe("b");
  });

  it("presses by a click beside everything only where that was asked for", () => {
    const press = vi.fn();
    const shown = show(three(press));
    shown.turn();
    tap(query(".arx-page"));
    expect(press).not.toHaveBeenCalled();
    shown.again(three(press), { dialTurnsOnly: true });
    tap(query(".arx-page"));
    expect(press).toHaveBeenCalledOnce();
  });

  it("forgets what is taken away", () => {
    const shown = show(three());
    shown.turn();
    shown.again(<Button label="Other" />);
    expect(shown.stage.focused()).toBeNull();
    shown.press();
    expect(shown.stage.focused()?.id()).toBe("other");
  });
});

describe("a keyboard", () => {
  const some = (press = () => {}) => (
    <>
      <Button label="One" onPress={press} />
      <Slider label="Level" defaultValue={50} />
      <a href="#there">A link</a>
      <input aria-label="Name" />
    </>
  );

  it("is the dial: arrows turn, Enter and Space press, Escape goes back", () => {
    const press = vi.fn();
    const { stage, offered } = show(some(press));
    act(() => screen.getByRole("button").focus());
    expect(stage.focused()?.id()).toBe("one");
    expect(stage.showsFocus()).toBe(true);
    key("Enter");
    key(" ");
    expect(press).toHaveBeenCalledTimes(2);
    key("ArrowDown");
    expect(document.activeElement).toBe(screen.getByRole("slider"));
    key("Enter");
    expect(stage.held()).toBe(true);
    key("ArrowRight");
    key("ArrowUp");
    key("ArrowDown");
    expect(offered("level")).toMatchObject({ value: 51 });
    key("Escape");
    expect(stage.held()).toBe(false);
  });

  it("doesn't press again while a key is held down, or with another key", () => {
    const press = vi.fn();
    show(some(press));
    const button = screen.getByRole("button");
    act(() => button.focus());
    fireEvent.keyDown(button, { key: "Enter", repeat: true });
    fireEvent.keyDown(button, { key: "Enter", metaKey: true });
    expect(press).not.toHaveBeenCalled();
  });

  it("leaves what isn't the kit's alone", () => {
    const { stage } = show(some());
    const input = screen.getByLabelText("Name");
    act(() => input.focus());
    expect(key("ArrowRight", input)).toBe(true); // Nobody prevented it
    expect(key(" ", input)).toBe(true);
    expect(key("Enter", screen.getByRole("link"))).toBe(true);
    expect(stage.focused()).toBeNull();
  });

  it("can be left out", () => {
    const { stage } = show(some(), { keys: false });
    act(() => screen.getByRole("button").focus());
    expect(key("ArrowDown")).toBe(true);
    expect(stage.focused()?.id()).toBe("one");
  });

  it("goes along with the dial, but is never taken from elsewhere on the page", () => {
    render(<input aria-label="Outside" />);
    const { turn } = show(some());
    const outside = screen.getByLabelText("Outside");
    act(() => outside.focus());
    turn();
    expect(document.activeElement).toBe(outside);
  });

  it("reaches a group once with Tab, at the one that is chosen", () => {
    const radio = <Radio label="Size" choices={[{ label: "S" }, { label: "M" }]} defaultChosen={1} />;
    const shown = show(radio);
    const tabs = () => screen.getAllByRole("radio").map((one) => one.tabIndex);
    expect(tabs()).toEqual([-1, 0]);
    shown.turn();
    expect(tabs()).toEqual([0, -1]);
    shown.again(radio, { keys: false });
    act(() => shown.stage.focused()?.notify());
    expect(tabs()).toEqual([0, 0]);
  });
});

describe("a screen reader", () => {
  it("changes a value directly, without holding it", () => {
    const change = vi.fn();
    const { offered } = show(<Slider label="Level" defaultValue={50} step={5} onChange={change} />);
    const slider = screen.getByRole("slider", { name: "Level" });
    expect(slider.getAttribute("aria-valuetext")).toBe("50");
    fireEvent.change(slider, { target: { value: "55" } });
    expect(offered("level")).toMatchObject({ value: 55 });
    expect(change).toHaveBeenCalledExactlyOnceWith(55, by);
  });
});

describe("the registry", () => {
  it("gives an id to everything, with a number when it was taken", () => {
    const { ids } = show(
      <Card title="Light" onPress={() => {}}>
        <Toggle label="Light" />
        <Toggle label="Light" />
        <Button icon="star" />
        <Text text="" />
        <Button label="Text" />
      </Card>,
    );
    expect(ids()).toEqual(["light", "light-2", "light-3", "control", "text-2"]);
  });

  it("keeps an id for another label, and follows another id", () => {
    const shown = show(<Button label="Play" id="go" />);
    shown.again(<Button label="Pause" id="go" />);
    expect(shown.offered("go").label).toBe("Pause");
    shown.again(<Button label="Pause" id="stop" />);
    expect(shown.ids()).toEqual(["stop"]);
  });

  it("refuses with xlinx's reasons", () => {
    const { operate } = show(
      <>
        <Slider label="Level" defaultValue={100} />
        <Button label="Off" disabled />
        <Select label="Theme" choices={[{ label: "Sand" }]} />
      </>,
    );
    expect(operate("nobody", { op: "invoke" })).toBe("unknown");
    expect(operate("level", { op: "flip", on: true })).toBe("unsupported");
    expect(operate("level", { op: "nudge", delta: 1 })).toBe("no_effect");
    expect(operate("level", { op: "set", value: Number.NaN })).toBe("bad_arguments");
    expect(operate("off", { op: "invoke" })).toBe("no_effect");
    expect(operate("off", { op: "blur" })).toBe("done");
    expect(operate("theme", { op: "invoke", option: "none" })).toBe("unknown_option");
  });

  it("tells once for many changes, soon after them", async () => {
    const { stage, operate } = show(<Slider label="Level" defaultValue={5} />);
    await Promise.resolve();
    const told = vi.fn();
    const end = stage.registry.onChange(told);
    const before = stage.registry.seq;
    operate("level", { op: "nudge", delta: 1 });
    operate("level", { op: "nudge", delta: 1 });
    expect(told).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(told).toHaveBeenCalledOnce();
    expect(stage.registry.seq).toBeGreaterThan(before);
    end();
    operate("level", { op: "nudge", delta: 1 });
    await Promise.resolve();
    expect(told).toHaveBeenCalledOnce();
  });

  it("has the options of a select only while someone chooses", () => {
    const { stage, operate } = show(<Select label="Theme" choices={[{ label: "Sand" }, { label: "Slate" }]} />);
    const options = () => stage.registry.document().affordances.find((one) => one.id === "theme-options")?.state;
    expect(options()?.items).toEqual([]);
    operate("theme", { op: "focus" });
    expect(options()?.items).toHaveLength(2);
    expect(stage.registry.document().contexts[0]?.focused).toBe("theme");
    operate("theme", { op: "invoke", option: "slate" });
    expect(options()?.items).toEqual([]);
    expect(stage.registry.document({ chosen: true, boot: "b1" }).contexts[0]?.key).toBe("main#b1.0");
  });

  it("doesn't offer what is closed or covered", () => {
    const ui = (open: boolean) => (
      <>
        <Accordion label="More">
          <Button label="Inside" />
        </Accordion>
        <Button label="Under" />
        {open && (
          <Sheet title="Lamp">
            <Button label="On top" />
          </Sheet>
        )}
      </>
    );
    const shown = show(ui(false));
    expect(shown.ids()).toEqual(["more", "under"]);
    shown.operate("more", { op: "flip", on: true });
    expect(shown.ids()).toEqual(["more", "inside", "under"]);
    shown.again(ui(true));
    expect(shown.ids()).toEqual(["on-top", "back"]);
    expect(shown.stage.registry.contexts().map((one) => one.id)).toEqual(["main", "sheet"]);
    shown.operate("back", { op: "invoke" });
    expect(shown.ids()).toEqual(["more", "inside", "under"]);
  });
});

describe("React", () => {
  it("can hold a value itself, and code never calls back", () => {
    const told = vi.fn();
    function Both() {
      const [level, setLevel] = useState(10);
      return (
        <>
          <Slider label="Level" value={level} max={level > 100 ? 500 : 100} onChange={(value) => { told(value); setLevel(value); }} />
          <button type="button" onClick={() => setLevel(300)}>
            Far
          </button>
        </>
      );
    }
    const { operate, offered } = show(<Both />);
    fireEvent.click(screen.getByText("Far"));
    expect(offered("level")).toMatchObject({ value: 300, max: 500 }); // Both at once: the new end first
    expect(told).not.toHaveBeenCalled();
    operate("level", { op: "set", value: 42 });
    expect(told).toHaveBeenCalledExactlyOnceWith(42);
  });

  it("isn't drawn forever when the app listens and passes new functions each time", async () => {
    const drawn = vi.fn();
    function Listening() {
      const stage = useStage();
      const [seq, setSeq] = useState(0);
      drawn();
      return (
        <>
          <button type="button" onClick={() => stage.registry.onChange(() => setSeq(stage.registry.seq))}>
            Listen
          </button>
          <Select label="Theme" choices={[{ label: "Sand" }]} onChange={() => seq} />
        </>
      );
    }
    const { operate } = show(<Listening />);
    fireEvent.click(screen.getByText("Listen"));
    operate("theme", { op: "focus" });
    await act(async () => {});
    expect(drawn.mock.calls.length).toBeLessThan(6);
  });

  it("works in StrictMode, with what lies over the rest too", () => {
    const stage = createRef<StageCore>();
    render(
      <StrictMode>
        <Stage ref={stage}>
          <Row label="Go" onPress={() => {}} />
          <Dialog title="Sure?" buttons={[{ label: "No" }, { label: "Yes" }]} />
        </Stage>
      </StrictMode>,
    );
    expect(stage.current?.registry.list().map((one) => one.id)).toEqual(["no", "yes", "back"]);
    expect(stage.current?.registry.contexts()).toHaveLength(2);
    expect(stage.current?.focused()?.id()).toBe("yes");
  });

  it("puts something over a stage from code", () => {
    const { stage, ids } = show(<Button label="Archive" />);
    act(() => void stage.show((done) => <Toast text="Archived" action="Undo" onClosed={done} />));
    expect(ids()).toEqual(["archive", "undo"]);
    fireEvent.click(screen.getByText("Undo"));
    expect(ids()).toEqual(["archive"]);
    expect(stage.shown()).toHaveLength(0);
  });

  it("takes a skin of one's own, and follows a person who wants no motion", () => {
    window.matchMedia = vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }) as unknown as MediaQueryList);
    const { stage } = show(<Button label="A" />, { skin: "bubble" });
    expect(query(".arx-stage").dataset.arxSkin).toBe("bubble");
    expect(stage.metrics.animate).toBe(false);
    expect(query(".arx-stage").dataset.arxStill).toBe("true");
    Reflect.deleteProperty(window, "matchMedia");
  });

  it("removes a component for good, and keeps what the app set until it says something else", () => {
    const ref = createRef<ToggleHandle>();
    const shown = show(<Toggle label="Fan" ref={ref} />);
    act(() => ref.current?.setLabel("Big fan"));
    act(() => ref.current?.setOn(true));
    shown.again(<Toggle label="Fan" ref={ref} />);
    expect(shown.offered("fan")).toMatchObject({ label: "Big fan", on: true });
    act(() => ref.current?.setEnabled(false));
    expect(shown.stage.registry.document().affordances[0]?.state).toEqual({ on: true, enabled: false });
    act(() => ref.current?.setHidden(true));
    expect(shown.ids()).toEqual([]);
    act(() => ref.current?.remove());
    expect(document.querySelector(".arx-toggle")).toBeNull();
  });

  it("a list keeps the dial, and back closes what it is in", () => {
    const shown = show(<List title="Songs" count={3} item={(i) => ({ label: `Song ${i}` })} />);
    shown.turn();
    expect(shown.back()).toBe(false);
    expect(shown.stage.held()).toBe(true);
  });
});
