import { act, render } from "@testing-library/react";
import { StrictMode, useState, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Button, Dialog, List, Slider, Stage, Toggle, type StageCore } from "../src/index.ts";

function show(node: ReactNode) {
  let stage: StageCore | null = null;
  const all = (inner: ReactNode) => <Stage width={466} height={466} ref={(one) => { if (one) stage = one; }}>{inner}</Stage>;
  const seen = render(all(node));
  return { ...seen, stage: () => stage as unknown as StageCore, again: (inner: ReactNode) => seen.rerender(all(inner)) };
}
const doc = (s: StageCore) => s.registry.document();

describe("suspicions", () => {
  it("A: a press before anything has the focus changes no value", () => {
    const told = vi.fn();
    const { stage } = show(<Slider label="Volume" value={50} onChange={told} />);
    act(() => stage().press());
    expect(told).not.toHaveBeenCalled();
  });
  it("B: what is held and becomes disabled is not turned", () => {
    const told = vi.fn();
    const page = (off: boolean) => <><Slider label="Volume" value={50} onChange={told} disabled={off} /><Button label="Ok" /></>;
    const { stage, again } = show(page(false));
    act(() => { stage().turn(1); stage().press(); });
    expect(stage().held()).toBe(true);
    again(page(true));
    act(() => { stage().turn(1); });
    expect(told).not.toHaveBeenCalled();
  });
  it("B2: nor by a press", () => {
    const told = vi.fn();
    const page = (off: boolean) => <><Slider label="Volume" value={50} onChange={told} disabled={off} /><Button label="Ok" /></>;
    const { stage, again } = show(page(false));
    act(() => { stage().turn(1); stage().press(); });
    again(page(true));
    act(() => { stage().press(); });
    expect(told).not.toHaveBeenCalled();
  });
  it("EE: a second press on a button that is busy changes nothing else", () => {
    const told = vi.fn();
    function Page() {
      const [busy, setBusy] = useState(false);
      return <><Slider label="Volume" value={50} onChange={told} /><Button label="Save" loading={busy} onPress={() => setBusy(true)} /></>;
    }
    const { stage } = show(<Page />);
    act(() => { stage().turn(1); });
    act(() => { stage().turn(1); });
    expect(stage().focused()?.label()).toBe("Save");
    act(() => stage().press());
    act(() => stage().press());
    expect(told).not.toHaveBeenCalled();
  });
  it("AA: a dialog that can't be left offers no Back, and says so", () => {
    const { stage } = show(<Dialog title="Update" canLeave={false} buttons={[{ label: "Go on" }]} />);
    expect(doc(stage()).affordances.map((a) => a.id)).not.toContain("back");
    expect(stage().registry.operate("back", { op: "invoke" })).not.toBe("done");
  });
  it("E: ids on a page are unique, also 'back'", () => {
    const told = vi.fn();
    const { stage } = show(<Dialog title="Setup" buttons={[{ label: "Back", onPress: told }, { label: "Next" }]} />);
    const ids = doc(stage()).affordances.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("F: what the app told the registry survives a render", () => {
    const { stage, again } = show(<Button label="A" />);
    stage().registry.options = { ...stage().registry.options, boot: "b7" };
    again(<Button label="A" />);
    expect(doc(stage()).contexts[0]?.key).toContain("b7");
  });
  it("F2: another page has another key", () => {
    const { stage, again } = show(<Button key="a" label="Delete" />);
    const before = doc(stage()).contexts[0]?.key;
    again(<Button key="b" label="Delete" />);
    expect(doc(stage()).contexts[0]?.key).not.toBe(before);
  });
  it("G: reset to the value it began with", () => {
    let slider: { value(): number } | null = null;
    function Page() {
      const [, again] = useState(0);
      return <><Slider label="V" value={5} max={10} ref={(o) => { slider = o; }} /><Button label="Reset" onPress={() => again((n) => n + 1)} /></>;
    }
    const { stage } = show(<Page />);
    act(() => { stage().registry.operate("v", { op: "set", value: 8 }); });
    act(() => { stage().registry.operate("reset", { op: "invoke" }); });
    expect(slider!.value()).toBe(5);
  });
  it("G2: an app that refuses a value", () => {
    let slider: { value(): number } | null = null;
    function Page() {
      const [v, set] = useState(5);
      return <Slider label="V" value={v} max={10} ref={(o) => { slider = o; }} onChange={(n) => set(Math.min(n, 5))} />;
    }
    const { stage } = show(<Page />);
    act(() => { stage().registry.operate("v", { op: "set", value: 8 }); });
    expect(slider!.value()).toBe(5);
  });
  it("H: a nudge by nothing sensible is refused", () => {
    const { stage } = show(<Slider label="V" value={5} max={10} />);
    let r: string = "";
    act(() => { r = stage().registry.operate("v", { op: "nudge", delta: Number.NaN }); });
    expect([r, JSON.stringify(doc(stage()).affordances[0]?.state)]).toEqual(["bad_arguments", expect.stringContaining('"value":5')]);
  });
  it("H2: a toggle set to a word", () => {
    const told = vi.fn();
    const { stage } = show(<Toggle label="Pump" onChange={told} />);
    act(() => { stage().registry.operate("pump", { op: "set", value: "false" as never }); });
    expect(told).not.toHaveBeenCalled();
  });
  it("O: two rows with one name are two", () => {
    const picked = vi.fn();
    const { stage } = show(<List title="Songs" count={2} item={() => ({ label: "Intro" })} onPick={picked} />);
    const items = doc(stage()).affordances[0]?.state.items ?? [];
    expect(new Set(items.map((i) => i.id)).size).toBe(2);
  });
  it("GG: rows follow the app's data", () => {
    const page = (words: string[]) => <List title="Songs" count={words.length} item={(i) => ({ label: words[i] ?? "" })} />;
    const { container, again } = show(page(["One", "Two"]));
    again(page(["Three", "Four"]));
    expect(container.textContent).toContain("Three");
  });
  it("GG2: and the document says so", () => {
    const page = (words: string[]) => <List title="Songs" count={words.length} item={(i) => ({ label: words[i] ?? "" })} />;
    const { stage, again } = show(page(["One", "Two"]));
    const told = vi.fn(); stage().registry.onChange(told);
    const seq = stage().registry.seq;
    again(page(["Three", "Four"]));
    expect(stage().registry.seq).toBeGreaterThan(seq);
  });
  it("D: focused names something that is there", () => {
    const { stage, again } = show(<Button label="Add to" />);
    stage().registry.entered = "gone";
    expect(doc(stage()).contexts[0]?.focused).toBe(null);
    void again; void StrictMode;
  });
});
