import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { AlphaSlider, Button, Channels, ColorPicker, type ColorPickerHandle, ColorWell, type ColorWellHandle, Swatches, type SwatchesHandle } from "../src/index.ts";
import { by, drag, place, query, show, tap } from "./help.tsx";

describe("tracks", () => {
  it("follow a finger, each its own", () => {
    const change = vi.fn();
    const shown = show(<Channels label="Accent" defaultValue="#000000" onChange={change} />);
    const rows = [...document.querySelectorAll<HTMLElement>(".arx-channel")];
    for (const [i, row] of rows.entries()) {
      place(row, { y: 50 * i, width: 300, height: 50 });
      place(row.querySelector(".arx-band"), { x: 13, y: 50 * i + 12, width: 281, height: 26 }); // 255 between its round ends
    }
    drag(query(".arx-tracks"), [[26, 75], [60, 75], [126, 75]]);
    expect(shown.offered("accent-green")).toMatchObject({ value: 100 });
    expect(shown.stage.focusedStop()).toBe(1);
    expect(change).toHaveBeenLastCalledWith("#006400", 0x006400ff, by);
    tap(rows[2] as HTMLElement, 281, 120);
    expect(shown.offered("accent-blue")).toMatchObject({ value: 255 });
  });
  it("are ranges for a keyboard", () => {
    const shown = show(<><AlphaSlider defaultValue={40} /><Button label="Ok" /></>);
    const range = screen.getByRole("slider", { name: "Alpha" });
    act(() => range.focus());
    fireEvent.keyDown(range, { key: "ArrowRight" });
    expect(shown.offered("alpha")).toMatchObject({ value: 42, unit: "%" });
  });
  it("keep the hue of a colour that has none", () => {
    const shown = show(<Channels label="A" space="hsv" defaultValue="#3d9bff" />);
    shown.operate("a-value", { op: "set", value: 0 });
    shown.operate("a-value", { op: "set", value: 100 });
    expect(shown.offered("a-hue")).toMatchObject({ value: 211 });
  });
});

describe("a colour picker", () => {
  it.each(["square", "sliders", "ring"] as const)("as %s, stays where the app says it is, and takes what the app draws", (layout) => {
    function App(): ReactNode {
      const [all, setAll] = useState({ hue: 210, saturation: 60, light: 40, alpha: 50 });
      return <ColorPicker label="C" layout={layout} {...all} onChange={(_, hue, saturation, light, alpha) => setAll({ hue, saturation, light, alpha })} />;
    }
    const shown = show(<App />);
    shown.operate("c-hue", { op: "nudge", delta: 5 });
    shown.operate("c-alpha", { op: "set", value: 20 });
    expect(shown.offered("c-hue")).toMatchObject({ value: 215 });
    expect(shown.offered("c-alpha")).toMatchObject({ value: 20 });
    shown.unmount();
    const fixed = show(<ColorPicker label="C" layout={layout} hue={210} saturation={60} light={40} alpha={50} />);
    fixed.operate("c-hue", { op: "nudge", delta: 5 });
    expect(fixed.offered("c-hue")).toMatchObject({ value: 210 });
  });
  it("keeps its hue and saturation in black, also in the hands of an app", () => {
    function App(): ReactNode {
      const [all, setAll] = useState({ hue: 210, saturation: 100, light: 50 });
      return <ColorPicker label="C" layout="square" {...all} onChange={(_, hue, saturation, light) => setAll({ hue, saturation, light })} />;
    }
    const shown = show(<App />);
    const before = shown.offered("c-saturation");
    shown.operate("c-value", { op: "set", value: 0 });
    shown.operate("c-value", { op: "set", value: 100 });
    expect(shown.offered("c-saturation")).toEqual(before);
    expect(shown.offered("c-hue")).toMatchObject({ value: 210 });
  });
  it("takes the square under a finger, both ways at once", () => {
    const change = vi.fn();
    const shown = show(<ColorPicker label="C" layout="square" onChange={change} />);
    place(query(".arx-color-square"), { x: 0, y: 0, width: 200, height: 200 });
    tap(query(".arx-color"), 50, 50);
    expect([shown.offered("c-saturation"), shown.offered("c-value")]).toMatchObject([{ value: 25 }, { value: 75 }]);
    expect(change).toHaveBeenCalledOnce();
  });
  it("tells the colour with its alpha too, and comes back to exactly this colour", () => {
    const told = vi.fn();
    const ref = createRef<ColorPickerHandle>();
    const shown = show(<ColorPicker label="C" layout="sliders" defaultAlpha={100} onRgba={told} ref={ref} />);
    act(() => ref.current?.setRgba(0x3d9bff80));
    expect(ref.current?.rgba()).toBe(0x3d9bff80);
    expect(told).not.toHaveBeenCalled();
    shown.operate("c-alpha", { op: "set", value: 100 });
    expect(told).toHaveBeenCalledExactlyOnceWith(0x3d9bffff, by);
  });
});

describe("swatches", () => {
  it("stay on their colour when others come, and a press on the chosen one does nothing", () => {
    const change = vi.fn();
    const shown = show(<Swatches colors={[{ color: "#f00", name: "Red" }, { color: "#0f0" }]} defaultValue="#0f0" onChange={change} />);
    expect(screen.getByRole("radio", { name: "Red" }).getAttribute("aria-checked")).toBe("false");
    shown.again(<Swatches colors={[{ color: "#00f" }, { color: "#f00", name: "Red" }, { color: "#0f0" }]} defaultValue="#0f0" onChange={change} />);
    tap(screen.getByRole("radio", { name: "#00ff00" }));
    expect(change).not.toHaveBeenCalled();
    tap(screen.getByRole("radio", { name: "Red" }));
    expect(change).toHaveBeenCalledExactlyOnceWith("#ff0000", 0xff0000ff, by);
  });
  it("show none for a colour that isn't there, if they remember none", () => {
    const ref = createRef<SwatchesHandle>();
    show(<Swatches colors={[{ color: "#f00" }]} defaultValue="#f00" ref={ref} />);
    act(() => void ref.current?.use("#123456"));
    expect([ref.current?.value(), ref.current?.chosen(), ref.current?.remembered()]).toEqual(["", -1, []]);
  });
});

describe("a colour well", () => {
  it("opens a picker that is held, and tells each step", () => {
    const change = vi.fn();
    const ref = createRef<ColorWellHandle>();
    const shown = show(<><ColorWell label="Accent" defaultValue="#ff0000" onChange={change} ref={ref} /><Button label="Ok" /></>);
    tap(screen.getByRole("button", { name: "Accent: #ff0000" }));
    expect(shown.stage.held()).toBe(true);
    shown.turn(1);
    expect(change).toHaveBeenCalledExactlyOnceWith("#ff1100", 0xff1100ff, by);
    act(() => void ref.current?.setValue("#00ff00"));
    expect(shown.offered("accent-picker-hue")).toMatchObject({ value: 120 });
    expect(shown.operate("accent-done", { op: "invoke" })).toBe("done");
    expect(shown.ids()).toEqual(["accent", "ok"]);
    expect(ref.current?.value()).toBe("#00ff00");
  });
  it("puts back what the app doesn't take", () => {
    const shown = show(<ColorWell label="Accent" value="#ff0000" />);
    shown.operate("accent", { op: "invoke" });
    shown.turn(1);
    expect(shown.offered("accent-picker-hue")).toMatchObject({ value: 0 });
  });
});
