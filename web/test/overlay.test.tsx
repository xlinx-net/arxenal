import { act, fireEvent, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Button, type ButtonHandle, Chooser, Dialog, type DialogHandle, Hint, Popover, type PopoverHandle, Sheet, type SheetHandle, Slider, Toast, Toggle,
} from "../src/index.ts";
import { place, query, show } from "./help.tsx";

describe("dialog", () => {
  const ui = (keep = vi.fn(), remove = vi.fn(), more: Partial<React.ComponentProps<typeof Dialog>> = {}) => (
    <>
      <Button label="Behind" />
      <Dialog title="Delete it?" text="It is gone." buttons={[{ label: "Keep", onPress: keep }, { label: "Delete", tone: "danger", onPress: remove }]} {...more} />
    </>
  );

  it.each([true, false])("starts on the first when the last is dangerous, and answers; round %s", (round) => {
    const [keep, remove, closed] = [vi.fn(), vi.fn(), vi.fn()];
    const shown = show(ui(keep, remove, { onClosed: closed }), { round });
    expect(shown.stage.focused()?.id()).toBe("keep");
    expect(document.activeElement?.textContent).toBe("Keep");
    expect(query(".arx-screen").hasAttribute("inert")).toBe(true);
    expect(shown.ids()).toEqual(["keep", "delete", "back"]);
    expect(shown.stage.registry.document().contexts.at(-1)).toMatchObject({ id: "dialog", key: "dialog#1" });
    shown.turn();
    shown.press();
    expect(remove).toHaveBeenCalledOnce();
    expect(closed).toHaveBeenCalledOnce();
    expect(keep).not.toHaveBeenCalled();
    expect(shown.ids()).toEqual(["behind"]);
    expect(query(".arx-screen").hasAttribute("inert")).toBe(false);
  });

  it("marks the last as primary unless it is dangerous", () => {
    const shown = show(<Dialog title="Go?" buttons={[{ label: "No" }, { label: "Yes" }]} />);
    expect(shown.offered("yes")).toMatchObject({ primary: true });
    expect(shown.stage.focused()?.id()).toBe("yes");
  });

  it("is closed by a click beside it and by back, but not with can_leave false", () => {
    const shown = show(ui());
    fireEvent.click(screen.getByRole("alertdialog"));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    shown.unmount();
    const ref = createRef<DialogHandle>();
    const other = show(ui(vi.fn(), vi.fn(), { canLeave: false, ref }));
    fireEvent.click(screen.getByRole("alertdialog"));
    other.back();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(other.ids()).toEqual(["keep", "delete"]);
    expect(other.operate("back", { op: "invoke" })).toBe("unknown");
    const closed = vi.fn();
    act(() => ref.current?.onClosed(closed));
    act(() => ref.current?.close());
    expect(closed).toHaveBeenCalledOnce();
  });
});

describe("sheet", () => {
  it("lets go first, and then closes", () => {
    const [closed, ref] = [vi.fn(), createRef<SheetHandle>()];
    const shown = show(
      <Sheet title="Lamp" onClosed={closed} ref={ref}>
        <Slider label="Brightness" defaultValue={5} />
        <Toggle label="Sun" />
      </Sheet>,
    );
    expect(ref.current?.content()?.querySelector(".arx-slider")).toBeTruthy();
    shown.turn();
    shown.press();
    shown.turn(2);
    expect(shown.offered("brightness")).toMatchObject({ value: 7 });
    expect(shown.back()).toBe(true);
    expect(closed).not.toHaveBeenCalled();
    expect(shown.back()).toBe(true);
    expect(closed).toHaveBeenCalledOnce();
    expect(shown.back()).toBe(false);
  });
});

describe("popover and hint", () => {
  const about = (ref: React.Ref<ButtonHandle>) => <Button label="Volume" ref={ref} />;

  it("a popover is over what it is about, or under it when there is no room", () => {
    const button = createRef<ButtonHandle>();
    const popover = createRef<PopoverHandle>();
    const shown = show(about(button));
    place(query(".arx-stage"), { width: 466, height: 466 });
    place(query(".arx-button"), { x: 183, y: 300, width: 100, height: 60 });
    const ui = (closed = vi.fn()) => (
      <>
        {about(button)}
        <Popover about={button} width={200} ref={popover} onClosed={closed}>
          <Slider label="Kitchen" />
        </Popover>
      </>
    );
    shown.again(ui());
    expect(query(".arx-popover-card").style.top).toBe("286px");
    expect(shown.stage.registry.contexts().at(-1)?.id).toBe("volume-more");
    expect(shown.ids()).toEqual(["kitchen", "back"]);
    expect(popover.current?.content()?.querySelector("input")).toBeTruthy();
    fireEvent.click(screen.getByRole("dialog", { name: "Volume" }));
    expect(shown.ids()).toEqual(["volume"]);
  });

  it("a popover goes under what is at the top", () => {
    const button = createRef<ButtonHandle>();
    const shown = show(about(button));
    place(query(".arx-stage"), { width: 466, height: 466 });
    place(query(".arx-button"), { x: 183, y: 10, width: 100, height: 60 });
    shown.again(
      <>
        {about(button)}
        <Popover about={button} />
      </>,
    );
    expect(query(".arx-popover-card").style.top).toBe("84px");
  });

  it("a hint is there for a moment, and out of the dial's way", () => {
    vi.useFakeTimers();
    try {
      const button = createRef<ButtonHandle>();
      const closed = vi.fn();
      const shown = show(about(button));
      shown.again(
        <>
          {about(button)}
          <Hint about={button} text="Only here" ms={1000} onClosed={closed} />
        </>,
      );
      expect(screen.getByRole("tooltip").textContent).toBe("Only here");
      expect(shown.ids()).toEqual(["volume"]);
      act(() => void vi.advanceTimersByTime(1000));
      expect(screen.queryByRole("tooltip")).toBeNull();
      expect(closed).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("chooser", () => {
  const items = [{ label: "Kitchen" }, { label: "Attic" }];

  it.each([false, true])("closes before it tells what was picked; radial %s", (radial) => {
    const seen: string[] = [];
    const shown = show(
      <Chooser id="places" radial={radial} list={{ title: "Go to", count: 2, item: (i) => items[i] ?? {}, onPick: (i) => void seen.push(`picked ${i}`) }} onClosed={() => void seen.push("closed")} />,
    );
    expect(shown.stage.registry.contexts().at(-1)?.id).toBe("places");
    expect(shown.stage.registry.list()[0]).toMatchObject({ kind: "list", total: 2 });
    fireEvent.click(radial ? screen.getByRole("button", { name: "Attic" }) : screen.getByText("Attic"));
    expect(seen).toEqual(["closed", "picked 1"]);
  });
});

describe("toast", () => {
  it("has an action for pointer, dial and registry", () => {
    for (const use of [
      () => fireEvent.click(screen.getByRole("button", { name: "Undo" })),
      (shown: ReturnType<typeof show>) => {
        shown.turn();
        shown.press();
      },
      (shown: ReturnType<typeof show>) => shown.operate("undo", { op: "invoke" }),
    ]) {
      const undo = vi.fn();
      const shown = show(<Toast text="Archived" action="Undo" onAction={undo} />);
      expect(screen.getByRole("status").textContent).toContain("Archived");
      use(shown);
      expect(undo).toHaveBeenCalledOnce();
      expect(screen.queryByRole("status")).toBeNull();
      shown.unmount();
    }
  });

  it("goes away by itself or by a tap, and a new one takes the place of the last", () => {
    vi.useFakeTimers();
    try {
      const shown = show(<Toast key="a" text="One" />);
      shown.again(
        <>
          <Toast key="a" text="One" />
          <Toast key="b" text="Two" tone="success" ms={500} />
        </>,
      );
      expect(screen.getAllByRole("status").map((one) => one.textContent)).toEqual(["Two"]);
      expect(shown.ids()).toEqual([]);
      act(() => void vi.advanceTimersByTime(500));
      expect(screen.queryByRole("status")).toBeNull();
      shown.again(<Toast key="c" text="Three" />);
      fireEvent.click(screen.getByRole("status"));
      expect(screen.queryByRole("status")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
