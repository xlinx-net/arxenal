// A component of an app's own is one of the kit's to the stage (79). The example is demo/own.tsx, and it uses only what @xlinx/arxenal exports
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { Glow, Pattern, type PatternModel } from "../demo/own.tsx";
import { Button, Page, skinIds } from "../src/index.ts";
import { by, query, show, tap } from "./help.tsx";

describe("a component of an app's own", () => {
  it("is made of what the library exports, and of nothing else", () => {
    const text = readFileSync(join(import.meta.dirname, "../demo/own.tsx"), "utf8");
    expect([...text.matchAll(/from "([^"]+)"/g)].map((one) => one[1])).toEqual(["react", "../src/index.ts"]);
  });
  it("has an id among the others, places for the dial, and answers to others", () => {
    const change = vi.fn();
    const shown = show(<Page><Pattern label="Kick" count={3} defaultOn={[1]} onChange={change} /><Pattern label="Kick" count={1} /><Button label="Next" /></Page>);
    expect(shown.ids()).toEqual(["kick-1", "kick-2", "kick-3", "kick-4-1", "next"]);
    shown.turn(); // The first one only shows where the focus is
    shown.turn();
    expect([shown.stage.focused()?.id(), shown.stage.focusedStop()]).toEqual(["kick", 1]);
    shown.press();
    expect(change).toHaveBeenLastCalledWith([1, 2], by);
    expect(shown.operate("kick-3", { op: "flip", on: true })).toBe("done");
    expect(shown.operate("kick-3", { op: "flip" } as never)).toBe("bad_arguments");
    expect(shown.operate("kick-3", { op: "invoke" })).toBe("unsupported");
    expect(change).toHaveBeenLastCalledWith([1, 2, 3], by);
    expect(change).toHaveBeenCalledTimes(2);
  });
  it("is what the app says, is passed by while it can't be used, and forgets nothing", () => {
    const ref = createRef<PatternModel>();
    const ui = (more: object) => <Page><Pattern label="Kick" count={2} on={[2]} ref={ref} {...more} /><Button label="Next" /></Page>;
    const shown = show(ui({}));
    tap(query(".arx-page button"));
    expect(ref.current?.isOn(1)).toBe(false); // The app didn't take it
    shown.again(ui({ disabled: true, whyDisabled: "Locked" }));
    expect(shown.offered("kick-1")).toMatchObject({ enabled: false, why: "Locked" });
    expect(shown.operate("kick-1", { op: "flip", on: true })).toBe("no_effect");
    shown.turn();
    expect(shown.stage.focused()?.id()).toBe("next");
    shown.again(ui({ hidden: true }));
    expect(shown.ids()).toEqual(["next"]);
    shown.again(ui({ learning: true, changed: undefined }));
    expect(shown.offered("kick-1")).toMatchObject({ learning: true, enabled: true });
  });
  it("can be a number with a scale and marks, as the kit's own are", () => {
    const change = vi.fn();
    const shown = show(<Glow label="Glow" defaultValue={80} onChange={change} />);
    expect(shown.offered("glow")).toMatchObject({ kind: "range", min: 1, max: 1000, steps: 60, unit: "lm", marks: [{ at: 40 }] });
    shown.turn(3);
    expect(change).toHaveBeenCalledOnce();
    expect(change.mock.calls[0]?.[0]).toBeCloseTo(100); // It stops on the mark
    expect(shown.stage.held()).toBe(true);
  });
  it("is drawn in every skin", () => {
    for (const skin of skinIds) {
      const { unmount } = show(<><Pattern label="Kick" /><Glow label="Glow" /></>, { skin });
      expect(document.querySelectorAll("button")).toHaveLength(8);
      unmount();
    }
  });
});
