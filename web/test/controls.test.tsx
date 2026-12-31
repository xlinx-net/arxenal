import { act, fireEvent, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, type ButtonHandle, Checkbox, Chip, IconButton, Page, type PageHandle, Radio, type RadioHandle, Segmented, Text, Toggle, type ToggleHandle } from "../src/index.ts";
import { by, query, show } from "./help.tsx";

describe("page", () => {
  it("scrolls when the dial turns beyond what is on it", () => {
    const page = createRef<PageHandle>();
    const shown = show(
      <Page title="Lamp" ref={page}>
        <Text text="Long" />
      </Page>,
      { motion: "none" },
    );
    const element = query(".arx-page");
    Object.defineProperties(element, { scrollHeight: { value: 1000 }, clientHeight: { value: 466 } });
    shown.turn(2);
    expect(element.scrollTop).toBe(144);
    shown.turn(99);
    expect(element.scrollTop).toBe(534);
    expect(shown.stage.turn(1)).toBe(false);
    act(() => page.current?.scrollToTop());
    expect(element.scrollTop).toBe(0);
    expect(page.current?.scrollBy(-10)).toBe(false);
    act(() => page.current?.setTitle("Desk"));
    expect(screen.getByRole("heading").textContent).toBe("Desk");
    expect(page.current?.content()?.textContent).toBe("Long");
  });
});

describe("button and icon_button", () => {
  it.each([
    ["button", (press: () => void, ref: React.Ref<ButtonHandle>) => <Button label="Save" onPress={press} ref={ref} />],
    ["icon_button", (press: () => void, ref: React.Ref<ButtonHandle>) => <IconButton icon="heart" label="Save" onPress={press} ref={ref} />],
  ])("%s is pressed by pointer, dial and registry, and not while it is loading", (_, ui) => {
    const press = vi.fn();
    const ref = createRef<ButtonHandle>();
    const shown = show(ui(press, ref));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    shown.press();
    expect(shown.operate("save", { op: "invoke" })).toBe("done");
    expect(press).toHaveBeenCalledTimes(3);
    act(() => ref.current?.setLoading(true));
    expect(ref.current?.loading()).toBe(true);
    fireEvent.click(screen.getByRole("button"));
    shown.press();
    expect(shown.operate("save", { op: "invoke" })).toBe("no_effect");
    expect(press).toHaveBeenCalledTimes(3);
    expect(shown.offered("save")).toMatchObject({ kind: "action", enabled: false });
    act(() => ref.current?.setLoading(false));
    const other = vi.fn();
    act(() => ref.current?.onPress(other));
    fireEvent.click(screen.getByRole("button"));
    expect(other).toHaveBeenCalledOnce();
  });

  it("can be loading by an option", () => {
    show(<Button label="Save" loading />);
    expect(screen.getByRole("button").getAttribute("aria-busy")).toBe("true");
  });
});

describe.each([
  ["segmented", Segmented],
  ["radio", Radio],
])("%s", (_, One) => {
  it("chooses by pointer, dial and registry, and tells it also of the one that was chosen", () => {
    const change = vi.fn();
    const ref = createRef<RadioHandle>();
    const shown = show(<One label="Size" choices={[{ label: "Small" }, { id: "m", label: "Medium" }, { label: "Large" }]} defaultChosen={1} onChange={change} ref={ref} />);
    fireEvent.click(screen.getByRole("radio", { name: "Large" }));
    expect(change).toHaveBeenLastCalledWith(2, by);
    fireEvent.click(screen.getByRole("radio", { name: "Large" }));
    expect(change).toHaveBeenCalledTimes(2);
    shown.turn(-1);
    expect(ref.current?.chosen()).toBe(2); // Moving isn't choosing
    shown.press();
    expect(change).toHaveBeenLastCalledWith(1, by);
    expect(shown.operate("size", { op: "move", delta: -5 })).toBe("done");
    expect(shown.offered("size")).toMatchObject({ focused: 0 });
    expect(shown.operate("size", { op: "select" })).toBe("done");
    expect(change).toHaveBeenLastCalledWith(0, by);
    expect(shown.operate("size", { op: "select", option: "m" })).toBe("done");
    expect(shown.operate("size", { op: "select", option: "xl" })).toBe("unknown_option");
    expect(shown.operate("size", { op: "focus", index: 7 })).toBe("bad_arguments");
    expect(screen.getByRole("radio", { name: "Medium" }).getAttribute("aria-checked")).toBe("true");
    const calls = change.mock.calls.length;
    act(() => ref.current?.choose(-1));
    expect(ref.current?.chosen()).toBe(-1);
    expect(change).toHaveBeenCalledTimes(calls);
    expect(ref.current?.choices().map((one) => one.id)).toEqual(["small", "m", "large"]);
  });
});

describe.each([
  ["toggle", Toggle, "switch"],
  ["checkbox", Checkbox, "checkbox"],
  ["chip", Chip, "button"],
] as const)("%s", (_, One, role) => {
  it("switches by pointer, dial and registry", () => {
    const change = vi.fn();
    const ref = createRef<ToggleHandle>();
    const shown = show(<One label="Fan" onChange={change} ref={ref} />);
    const element = screen.getByRole(role, { name: "Fan" });
    fireEvent.click(element);
    expect(change).toHaveBeenLastCalledWith(true, by);
    expect(element.getAttribute(role === "button" ? "aria-pressed" : "aria-checked")).toBe("true");
    shown.press();
    expect(change).toHaveBeenLastCalledWith(false, by);
    expect(shown.operate("fan", { op: "set", value: false })).toBe("done");
    expect(change).toHaveBeenCalledTimes(2);
    shown.operate("fan", { op: "set", value: 1 });
    expect(shown.offered("fan")).toMatchObject({ kind: "toggle", on: true });
    shown.operate("fan", { op: "flip", on: false });
    expect(change).toHaveBeenCalledTimes(4);
    act(() => ref.current?.setOn(true));
    expect(change).toHaveBeenCalledTimes(4);
    act(() => ref.current?.flip());
    expect(change).toHaveBeenLastCalledWith(false, by);
    shown.again(<One label="Fan" disabled onChange={change} ref={ref} />);
    fireEvent.click(element);
    expect(change).toHaveBeenCalledTimes(5);
  });
});

it("a toggle without its label still says what it is", () => {
  show(<Toggle label="Fan" showsLabel={false} />);
  expect(screen.getByRole("switch", { name: "Fan" }).textContent).toBe("");
});
