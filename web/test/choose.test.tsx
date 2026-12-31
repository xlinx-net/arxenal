import { act, fireEvent, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Accordion, type AccordionHandle, Button, Carousel, type CarouselHandle, CarouselPage, Dots, type DotsHandle, List, type ListHandle, Menu, Radial, Select,
  type SelectHandle, Tabs, type TabsHandle, Wheel, type WheelHandle,
} from "../src/index.ts";
import { by, drag, query, show, tap, toldTo } from "./help.tsx";

const three = [{ label: "One" }, { label: "Two" }, { label: "Three" }];

describe("tabs", () => {
  it("chooses by pointer, dial and registry", () => {
    const change = vi.fn();
    const ref = createRef<TabsHandle>();
    const shown = show(<Tabs label="Room" choices={three} onChange={change} ref={ref} />);
    fireEvent.click(screen.getByRole("tab", { name: "Two" }));
    shown.turn();
    shown.press();
    shown.operate("room", { op: "select", option: "one" });
    expect(toldTo(change).flat()).toEqual([1, 2, 0]);
    expect(screen.getByRole("tab", { selected: true }).textContent).toBe("One");
    act(() => ref.current?.choose(2));
    expect(change).toHaveBeenCalledTimes(3);
  });
});

describe("dots", () => {
  it("draws at most nine, around the one that is on", () => {
    const ref = createRef<DotsHandle>();
    show(<Dots count={20} now={19} ref={ref} />);
    const dots = () => [...document.querySelectorAll<HTMLElement>(".arx-dot")].map((one) => one.dataset.arxOn !== undefined);
    expect(dots()).toHaveLength(9);
    expect(dots()[8]).toBe(true);
    act(() => ref.current?.set(10));
    expect(dots()[4]).toBe(true);
    act(() => ref.current?.setCount(3));
    act(() => ref.current?.set(0));
    expect(dots()).toEqual([true, false, false]);
  });
});

describe("carousel", () => {
  it("goes from page to page by a tap on its dots, the dial and the registry", () => {
    const change = vi.fn();
    const ref = createRef<CarouselHandle>();
    const shown = show(
      <Carousel label="Rooms" onChange={change} ref={ref}>
        <CarouselPage label="Kitchen" />
        <CarouselPage label="Attic" />
      </Carousel>,
    );
    fireEvent.click(document.querySelectorAll(".arx-dot")[1] as Element);
    expect(change).toHaveBeenLastCalledWith(1, by);
    shown.turn(-1);
    expect(change).toHaveBeenLastCalledWith(0, by);
    shown.turn(-1);
    expect(change).toHaveBeenCalledTimes(2);
    expect(shown.operate("rooms", { op: "select", option: "attic" })).toBe("done");
    expect(shown.operate("rooms", { op: "select", option: "page-2" })).toBe("unknown_option");
    expect(shown.offered("rooms")).toMatchObject({ focused: 1, total: 2, items: [{ id: "kitchen", label: "Kitchen" }, { id: "attic", label: "Attic" }] });
    expect(screen.getByRole("slider").getAttribute("aria-valuetext")).toBe("Attic");
    act(() => {
      ref.current?.addPage("Garden")?.append("Roses");
    });
    expect(shown.offered("rooms")).toMatchObject({ total: 3 });
    expect(query(".arx-carousel").textContent).toBe("Roses");
    act(() => ref.current?.show(2));
    expect(ref.current?.now()).toBe(2);
    expect(change).toHaveBeenCalledTimes(3);
  });

  it("follows a finger, but doesn't choose the pages that it only passes", () => {
    const change = vi.fn();
    const ref = createRef<CarouselHandle>();
    show(
      <Carousel label="Rooms" onChange={change} ref={ref}>
        {three.map((one) => (
          <CarouselPage key={one.label} label={one.label} />
        ))}
      </Carousel>,
    );
    const track = query(".arx-carousel-track");
    Object.defineProperty(track, "clientWidth", { value: 100 });
    const scroll = (left: number) => {
      track.scrollLeft = left;
      fireEvent.scroll(track);
    };
    act(() => ref.current?.show(2));
    scroll(100);
    expect(ref.current?.now()).toBe(2);
    scroll(200);
    expect(change).not.toHaveBeenCalled();
    scroll(110);
    expect(change).toHaveBeenCalledExactlyOnceWith(1, by);
  });

  it("shows the page of a control that the dial comes to", () => {
    const ref = createRef<CarouselHandle>();
    const shown = show(
      <Carousel label="Rooms" ref={ref}>
        <CarouselPage label="A" />
        <CarouselPage label="B">
          <Button label="Inside" />
        </CarouselPage>
      </Carousel>,
    );
    shown.turn();
    expect(shown.stage.focused()?.id()).toBe("rooms"); // Before what is in its pages
    shown.turn();
    expect(shown.stage.focused()?.id()).toBe("inside");
    expect(ref.current?.now()).toBe(1);
  });
});

describe("list", () => {
  const item = (i: number) => ({ label: `Song ${i}`, chosen: i === 2 });

  it("turns behind its window, and a press picks", () => {
    const pick = vi.fn();
    const shown = show(<List title="Songs" count={5000} item={item} onPick={pick} />);
    shown.turn(3);
    expect(pick).not.toHaveBeenCalled();
    shown.press();
    shown.press();
    expect(toldTo(pick).flat()).toEqual([3, 3]);
    expect(shown.stage.held()).toBe(true);
    expect(document.querySelectorAll("[role=option]").length).toBeLessThan(20);
    const box = screen.getByRole("listbox", { name: "Songs" });
    expect(document.getElementById(box.getAttribute("aria-activedescendant") ?? "")?.textContent).toBe("Song 3");
  });

  it("is picked by a tap, and moved by a finger to the nearest", () => {
    const pick = vi.fn();
    const ref = createRef<ListHandle>();
    const { offered } = show(<List title="Songs" count={9} item={item} onPick={pick} ref={ref} />);
    fireEvent.click(screen.getByText("Song 2"));
    expect(pick).toHaveBeenLastCalledWith(2, by);
    const list = query(".arx-list");
    drag(list, [[200, 300], [200, 200], [200, 180]]); // 72 pixels a row
    expect(ref.current?.now()).toBe(4);
    expect(pick).toHaveBeenCalledTimes(1);
    expect(offered("songs")).toMatchObject({ focused: 4, total: 9 });
  });

  it("offers a part around the focus, and picks by an id", () => {
    const pick = vi.fn();
    const ref = createRef<ListHandle>();
    const { offered, operate } = show(<List title="Songs" count={5000} item={item} onPick={pick} ref={ref} />);
    expect(operate("songs", { op: "focus", index: 300 })).toBe("done");
    const list = offered("songs");
    expect(list).toMatchObject({ itemsStart: 250, focused: 300 });
    expect(list.kind === "list" && list.items).toHaveLength(101);
    operate("songs", { op: "move", delta: -1 });
    operate("songs", { op: "select" });
    operate("songs", { op: "select", option: "song-7" });
    expect(toldTo(pick).flat()).toEqual([299, 7]);
    act(() => ref.current?.setCount(3));
    expect(ref.current?.now()).toBe(2);
    act(() => ref.current?.show(0));
    expect(ref.current?.now()).toBe(0);
    act(() => ref.current?.setCount(0));
    expect(operate("songs", { op: "select" })).toBe("no_effect");
  });

  it("tells others when a finger leaves it exactly on a row", async () => {
    const { stage, offered } = show(<List title="Songs" count={9} item={item} />);
    await Promise.resolve();
    const told = vi.fn();
    const end = stage.registry.onChange(() => told(offered("songs")));
    drag(query(".arx-list"), [[200, 300], [200, 250], [200, 228]]);
    await Promise.resolve();
    end();
    expect(told.mock.lastCall?.[0]).toMatchObject({ focused: 1 });
  });

  it("goes with a mouse's wheel", () => {
    const ref = createRef<ListHandle>();
    show(<List title="Songs" count={9} item={item} ref={ref} />);
    act(() => void query(".arx-list").dispatchEvent(new WheelEvent("wheel", { deltaY: 150, bubbles: true, cancelable: true })));
    expect(ref.current?.now()).toBe(2);
  });
});

describe("wheel", () => {
  it("is turned by tap, finger, dial and registry", () => {
    const change = vi.fn();
    const ref = createRef<WheelHandle>();
    const shown = show(<Wheel label="Size" items={["Small", "Medium", "Large"]} defaultChosen={1} onChange={change} ref={ref} />);
    tap(document.querySelectorAll(".arx-wheel-row")[2] as Element);
    expect(change).toHaveBeenLastCalledWith(2, by);
    drag(query(".arx-wheel"), [[10, 100], [10, 140], [10, 160]]); // 56 pixels a row
    expect(change).toHaveBeenLastCalledWith(1, by);
    shown.turn(-1);
    shown.turn(-9);
    expect(change).toHaveBeenLastCalledWith(0, by);
    expect(change).toHaveBeenCalledTimes(3);
    expect(shown.operate("size", { op: "select", option: "large" })).toBe("done");
    expect(ref.current?.chosen()).toBe(2);
    act(() => ref.current?.choose(0));
    expect(change).toHaveBeenCalledTimes(4);
  });

  it("goes on after its last one if it loops", () => {
    const change = vi.fn();
    const shown = show(<Wheel label="Hour" count={12} item={(i) => `${i}`} defaultChosen={11} loops onChange={change} />);
    shown.turn(2);
    expect(change).toHaveBeenLastCalledWith(1, by);
    expect(shown.offered("hour")).toMatchObject({ focused: 1, total: 12 });
  });
});

describe("select", () => {
  const ui = (change = vi.fn(), ref = createRef<SelectHandle>()) => <Select label="Theme" choices={[{ label: "Sand" }, { label: "Slate" }]} onChange={change} ref={ref} />;

  it("opens a list, and takes what is picked there", () => {
    const change = vi.fn();
    const shown = show(ui(change));
    const button = screen.getByRole("button");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(shown.stage.registry.contexts().at(-1)).toMatchObject({ id: "theme-options", owner: "theme" });
    expect(shown.ids()).toEqual(["theme", "theme-options", "back"]); // It opened that for itself
    shown.turn();
    shown.press();
    expect(change).toHaveBeenCalledExactlyOnceWith(1, by);
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(shown.offered("theme").label).toBe("Theme: Slate");
    shown.press();
    shown.press(); // The same one
    expect(change).toHaveBeenCalledOnce();
  });

  it("is left without choosing by back, Escape or its cross", () => {
    const shown = show(ui());
    shown.press();
    shown.press();
    expect(shown.back()).toBe(true);
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.click(query(".arx-select"));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.queryByRole("listbox")).toBeNull();
    fireEvent.click(query(".arx-select"));
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(document.activeElement).toBe(query(".arx-select"));
  });

  it("is set from code without a word", () => {
    const change = vi.fn();
    const ref = createRef<SelectHandle>();
    show(ui(change, ref));
    act(() => ref.current?.choose(-1));
    expect(query(".arx-select-value").textContent).toBe("Choose");
    act(() => ref.current?.open());
    expect(screen.getByRole("listbox")).toBeTruthy();
    expect(change).not.toHaveBeenCalled();
  });
});

describe("menu", () => {
  it.each([false, true])("does what is picked, with radial %s", (radial) => {
    const [copy, remove] = [vi.fn(), vi.fn()];
    const shown = show(<Menu items={[{ label: "Copy", onPress: copy }, { label: "Delete", tone: "danger", onPress: remove }]} radial={radial} />);
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    shown.turn();
    if (radial) {
      shown.turn();
    }
    shown.press();
    expect(remove).toHaveBeenCalledOnce();
    expect(shown.stage.registry.contexts()).toHaveLength(1);
    expect(shown.operate("more", { op: "invoke", option: "copy" })).toBe("done");
    expect(copy).toHaveBeenCalledOnce();
    shown.operate("more", { op: "invoke" });
    expect(shown.stage.registry.contexts()).toHaveLength(2);
  });
});

describe("radial", () => {
  it("names the focused one in its middle, and is pressed", () => {
    const pick = vi.fn();
    const shown = show(<Radial label="Mode" items={[...three, { label: "Four", chosen: true }]} onPick={pick} />);
    expect(query(".arx-radial-words").textContent).toBe("Mode");
    shown.turn();
    shown.turn();
    expect(query(".arx-radial-words").textContent).toBe("Two");
    shown.press();
    fireEvent.click(screen.getByRole("button", { name: "Three" }));
    shown.operate("mode", { op: "select", option: "four" });
    expect(shown.operate("mode", { op: "focus", index: 0 })).toBe("done");
    shown.operate("mode", { op: "select" });
    expect(toldTo(pick).flat()).toEqual([1, 2, 3, 0]);
  });

  it("uses the first eight", () => {
    const { offered } = show(<Radial label="Many" items={Array.from({ length: 12 }, (_, i) => ({ label: `N ${i}` }))} />);
    expect(offered("many")).toMatchObject({ total: 8 });
  });
});

describe("accordion", () => {
  it("opens, and closes the others that are alone, but not when others open it", () => {
    const change = vi.fn();
    const first = createRef<AccordionHandle>();
    const shown = show(
      <>
        <Accordion label="A" text="First" defaultOpen ref={first} />
        <Accordion label="B" text="Second" onChange={change} />
        <Accordion label="C" text="Third" alone={false} defaultOpen />
      </>,
    );
    const open = () => [...document.querySelectorAll(".arx-accordion-head")].map((one) => one.getAttribute("aria-expanded"));
    fireEvent.click(screen.getByRole("button", { name: "B" }));
    expect(open()).toEqual(["false", "true", "true"]);
    expect(change).toHaveBeenCalledExactlyOnceWith(true, by);
    shown.operate("a", { op: "set", value: true });
    expect(open()).toEqual(["true", "true", "true"]);
    act(() => first.current?.setOn(false));
    expect(first.current?.on()).toBe(false);
    expect(first.current?.content()?.textContent).toBe("First");
    shown.turn(-9);
    shown.press();
    expect(first.current?.on()).toBe(true);
  });
});
