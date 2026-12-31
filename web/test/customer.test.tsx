// What a whole synthesizer's panel, made with the kit, found wrong or missing here. What has to be measured is in ../browsers/tests/customer.spec.ts
import { act, cleanup, fireEvent } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as arx from "../src/index.ts";
import {
  Cell, CellGrid, type CellGridHandle, Chip, computerKeys, Dial, type DialHandle, Envelope, Fader, Radio, Segmented, StepSequencer, StereoMeter,
} from "../src/index.ts";
import { drag, place, query, show, tap } from "./help.tsx";

const down = (element: Element, id = 1, x = 0, y = 0) => fireEvent.pointerDown(element, { pointerId: id, button: 0, clientX: x, clientY: y });
const up = (element: Element, id = 1, x = 0, y = 0) => fireEvent.pointerUp(element, { pointerId: id, button: 0, clientX: x, clientY: y });
const stateOf = (shown: ReturnType<typeof show>, id: string) => shown.stage.registry.document().affordances.find((one) => one.id === id)?.state;

describe("what was wrong", () => {
  it("a: a value and where its control stands are taken together, and the app isn't told what it said", () => {
    const change = vi.fn();
    const one = (value: number, pickup: number | null) => <Fader label="Decay" min={5} max={10_000} scale="log" value={value} pickup={pickup} onChange={change} />;
    const shown = show(one(400, null));
    shown.again(one(2200, 400));
    expect(change).not.toHaveBeenCalled();
    expect(shown.offered("decay")).toMatchObject({ value: 2200, control: expect.closeTo(395.42, 1) }); // The control stands on a step;
  });

  it("b: a pad that was held for its amount isn't switched when the hand goes", () => {
    const [change, amount] = [vi.fn(), vi.fn()];
    const ref = createRef<CellGridHandle>();
    show(<CellGrid label="Matrix" rows={[{ id: "a" }]} columns={[{ id: "x" }]} defaultCells={[{ row: "a", column: "x", on: true, amount: 0.5 }]} onChange={change} onAmount={amount} ref={ref} />);
    const cell = query(".arx-cell");
    down(cell);
    act(() => void ref.current?.nudge("a", "x", 2));
    up(cell);
    fireEvent.click(cell, { detail: 1 });
    expect(amount).toHaveBeenCalled();
    expect(change).not.toHaveBeenCalled();
  });

  it("c: an envelope keeps the times that the app says, also between its steps", () => {
    const stages = [{ id: "attack", time: 893, level: 1, fixed: true }, { id: "decay", time: 400 }, { id: "sustain", level: 0.5 }];
    const change = vi.fn();
    const shown = show(<Envelope label="Filter" stages={stages} onChange={change} />);
    expect(shown.offered("filter-attack")).toMatchObject({ value: 893 });
    expect(shown.offered("filter-decay")).toMatchObject({ value: 400 });
    expect(change).not.toHaveBeenCalled();
  });
});

describe("what goes by xlinx's rules", () => {
  it("the step of a mark has the mark's very value", () => {
    const change = vi.fn();
    const shown = show(<Dial label="Cutoff" min={20} max={20_000} scale="log" marks={[{ value: 1000, word: "1k" }]} defaultValue={950} onChange={change} />);
    for (let i = 0; i < 12; i++) {
      shown.operate("cutoff", { op: "nudge", delta: 1 });
    }
    expect(change.mock.calls.map(([value]) => value)).toContain(1000);
    expect(stateOf(shown, "cutoff")?.marks).toEqual([expect.objectContaining({ value: 1000, word: "1k" })]);
  });

  it("a reset goes to the default as it is written", () => {
    const change = vi.fn();
    const ref = createRef<DialHandle>();
    const shown = show(<Dial label="Cutoff" min={20} max={20_000} scale="log" resetTo={900} defaultValue={5000} onChange={change} ref={ref} />);
    expect(stateOf(shown, "cutoff")?.default).toBe(900);
    act(() => ref.current?.reset());
    expect(change.mock.calls.map(([value]) => value)).toEqual([900]);
  });

  it("a choice is told as a choice, with its options", () => {
    const shown = show(<><Radio label="Wave" choices={[{ label: "Sine" }, { label: "Saw" }]} defaultChosen={1} /><Segmented label="Grid" id="grid" choices={[{ label: "Steps" }, { label: "Keys" }]} /></>);
    const all = shown.stage.registry.document().affordances;
    expect(all.map((one) => one.kind)).toEqual(["choice", "choice"]);
    expect(all[0]?.state).toMatchObject({ options: [{ id: "sine", label: "Sine" }, { id: "saw", label: "Saw" }], selected: "saw" });
  });

  it("what is one component says so with `together`, and nothing says `group`, which is a section of a page to xlinx", () => {
    const shown = show(
      <>
        <CellGrid label="Matrix" id="matrix" rows={[{ label: "LFO 1" }, { label: "LFO 2" }]} columns={[{ label: "Pitch" }, { label: "Cutoff" }]} cellId={(row, column) => `${row}_to_${column}`} />
        <Envelope label="Filter" /><Fader label="Volume" />
      </>,
    );
    const all = shown.stage.registry.document().affordances;
    const cells = all.filter((one) => one.id.includes("_to_"));
    expect(cells).toHaveLength(8);
    for (const cell of cells.filter((one) => !one.id.endsWith("-amount"))) {
      const amount = cells.find((one) => one.id === `${cell.id}-amount`);
      expect(cell.together).toBeTruthy();
      expect(amount?.together).toBe(cell.together);
    }
    const stages = all.filter((one) => one.id.startsWith("filter-"));
    expect(stages.length).toBeGreaterThan(3);
    expect(new Set(stages.map((one) => one.together))).toEqual(new Set(["filter"]));
    expect(all.find((one) => one.id === "volume")).not.toHaveProperty("together");
    expect(JSON.stringify(shown.stage.registry)).not.toContain('"group"');
  });
});

describe("what was missing", () => {
  it("steps as large as the app says", () => {
    show(<StepSequencer label="Pattern" rows={[{ label: "Kick" }]} steps={8} size={18} />);
    expect(query(".arx-steps-block").getAttribute("style")).toBe("--wide: calc(18 * var(--arx-u)); --step-high: calc(18 * var(--arx-u));");
  });
  it("a chip as large as a button of the same size", () => {
    show(<Chip label="Sync" size="medium" />);
    const medium = query(".arx-chip").outerHTML;
    cleanup();
    show(<Chip label="Sync" />);
    expect(query(".arx-chip").outerHTML).not.toBe(medium);
  });

  it("cells with a gap, ids and a unit of the app's own, and names that aren't drawn but known", () => {
    const amount = vi.fn();
    const shown = show(
      <CellGrid label="Matrix" id="matrix" rows={[{ id: "env", label: "Envelope" }]} columns={[{ id: "pitch", label: "Pitch" }]} gap={{ column: 21, row: 9 }} cellId={(row, column) => `from_${row}_to_${column}`} showsNames={false} most={1200} unit="ct"
        defaultCells={[{ row: "env", column: "pitch", on: true, amount: 0.5 }]} onAmount={amount} />,
    );
    expect(shown.ids()).toEqual(["from_env_to_pitch", "from_env_to_pitch-amount"]);
    expect(shown.offered("from_env_to_pitch-amount")).toMatchObject({ value: 600, max: 1200, unit: "ct" });
    shown.operate("from_env_to_pitch-amount", { op: "set", value: 1200 });
    expect(amount).toHaveBeenLastCalledWith("env", "pitch", 1, "program");
    expect(shown.offered("from_env_to_pitch").label).toMatch(/Envelope.*Pitch/);
    expect(query(".arx-stage").textContent).not.toContain("Envelope");
    expect(query(".arx-cells").outerHTML).toContain("9px 21px");
  });

  it("a radio that looks like buttons, at the app's own places", () => {
    const change = vi.fn();
    const places = [{ left: 0, top: 0, width: 40, height: 30 }, { left: 61, top: 0, width: 40, height: 30 }];
    const shown = show(<Radio label="Wave" look="buttons" choices={[{ label: "Sine" }, { label: "Saw" }]} places={places} onChange={change} />);
    const all = [...document.querySelectorAll<HTMLElement>("[role=radio]")];
    expect(all.map((one) => [one.style.left, one.style.width])).toEqual([["0px", "40px"], ["61px", "40px"]]);
    tap(all[1] as HTMLElement);
    expect(change.mock.lastCall?.at(-1)).toBe("hand");
    expect(stateOf(shown, "wave")).toMatchObject({ selected: "saw" });
  });

  it("a pad that is only pressed and held", () => {
    const [press, hold, change] = [vi.fn(), vi.fn(), vi.fn()];
    const shown = show(<Cell label="Snap 1" momentary onPress={press} onHold={hold} onChange={change} />);
    const pad = query(".arx-cell-one button, button");
    down(pad);
    expect(hold).toHaveBeenLastCalledWith(true, "hand");
    expect(press).not.toHaveBeenCalled();
    up(pad);
    fireEvent.click(pad, { detail: 1 });
    expect(hold).toHaveBeenLastCalledWith(false, "hand");
    expect(press).toHaveBeenCalledTimes(1);
    expect(change).not.toHaveBeenCalled();
    expect(shown.offered("snap-1").kind).toBe("action");
    shown.operate("snap-1", { op: "invoke" });
    expect(press).toHaveBeenCalledTimes(2);
  });

  it("an envelope whose stages have times of their own, with controls that can't be moved, or as a picture only", () => {
    const change = vi.fn();
    const stages = [{ id: "attack", time: 10, level: 1, fixed: true }, { id: "release", time: 400, level: 0, fixed: true }];
    const one = (pickup: Record<string, number> | null, picture = false) => <Envelope label="Amp" stages={stages} ranges={{ attack: { longest: 2000 } }} pickup={pickup} picture={picture} onChange={change} />;
    const shown = show(one({ release: 100 }));
    expect(shown.offered("amp-attack")).toMatchObject({ max: 2000 });
    expect(shown.offered("amp-release")).toMatchObject({ value: 400, control: 100 });
    shown.again(one({ release: 200 }));
    expect(change).not.toHaveBeenCalled();
    shown.again(one({ release: 500 })); // It went past the value, and has it from here on
    expect(change).toHaveBeenCalled();
    shown.again(one(null, true));
    expect(shown.ids()).toEqual([]);
    expect(query(".arx-envelope").getAttribute("role")).toBe("img");
  });

  it("a finger that takes the value only where the control has it", () => {
    const change = vi.fn();
    show(<Fader label="Level" pickup={20} defaultValue={80} onChange={change} />);
    const fader = query(".arx-fader");
    for (const part of [fader, ...fader.querySelectorAll("*")]) {
      place(part, { width: 40, height: 100 });
    }
    drag(fader, [[20, 80], [20, 60], [20, 50]]);
    expect(change).not.toHaveBeenCalled();
    drag(fader, [[20, 50], [20, 30], [20, 10]]);
    expect(change).toHaveBeenCalled();
  });

  it("who it was: a hand, or another program", () => {
    const change = vi.fn();
    const shown = show(<Dial label="Level" defaultValue={50} onChange={change} />);
    shown.turn();
    shown.press();
    shown.turn();
    expect(change.mock.lastCall).toEqual([expect.any(globalThis.Number), "hand"]);
    shown.operate("level", { op: "set", value: 10 });
    expect(change).toHaveBeenLastCalledWith(10, "program");
  });

  it("what an app's own component is made of", () => {
    expect([arx.Choosing, arx.Listed, arx.Pickup, arx.Control, arx.define].every((one) => typeof one === "function")).toBe(true);
  });

  it("a fader without the words beside it, whose lines are still there, and which others still get", () => {
    const shown = show(<Fader label="Level" min={-60} max={6} marks={[{ value: 0, word: "0 dB" }]} ruler showsWords={false} defaultValue={-6} />);
    expect(document.querySelector(".arx-fader-texts")).toBeNull();
    expect(document.querySelectorAll(".arx-fader-line")).toHaveLength(1);
    expect(stateOf(shown, "level")?.marks).toEqual([expect.objectContaining({ value: 0, word: "0 dB" })]);
  });

  it("clip lamps only if the app has them", () => {
    show(<StereoMeter label="Out" left={-3} right={-3} />);
    const without = query(".arx-stage").innerHTML;
    cleanup();
    show(<StereoMeter label="Out" left={-3} right={-3} clip />);
    expect(query(".arx-stage").innerHTML).not.toBe(without);
  });

  describe("a computer's keys without a piano", () => {
    const played = vi.fn();
    beforeEach(() => played.mockClear());
    const key = (kind: "keydown" | "keyup", code: string, more: KeyboardEventInit = {}) => new KeyboardEvent(kind, { code, ...more });
    it("listen to nothing by themselves, and each note ends where it began", () => {
      let first = 60;
      const keys = computerKeys({ onNote: played, first: () => first });
      window.dispatchEvent(key("keydown", "KeyA"));
      expect(played).not.toHaveBeenCalled();
      keys.onKeyDown(key("keydown", "KeyA"));
      keys.onKeyDown(key("keydown", "KeyA", { repeat: true }));
      first = 72;
      keys.onKeyDown(key("keydown", "KeyW"));
      keys.onKeyUp(key("keyup", "KeyA"));
      keys.release();
      expect(played.mock.calls).toEqual([[60, true, "KeyA"], [73, true, "KeyW"], [60, false, "KeyA"], [73, false, "KeyW"]]);
    });
    it("leave keys with others to the browser", () => {
      computerKeys({ onNote: played }).onKeyDown(key("keydown", "KeyA", { metaKey: true }));
      expect(played).not.toHaveBeenCalled();
    });
  });
});

describe("a spring", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  it.each([[-2, 2, 0.1], [-0.9, 0.9, 0.3], [-0.7, 0.7, 0.01], [-24.5, 24.5, 0.7]])("from %d to %d by %d comes back to exactly 0", (min, max, step) => {
    const change = vi.fn();
    const shown = show(<Fader label="Bend" min={min} max={max} step={step} sprung onChange={change} />);
    for (const steps of [3, -4, 1]) {
      shown.turn();
      shown.press();
      shown.turn(steps);
      shown.press();
      act(() => void vi.advanceTimersByTime(3000));
      expect(Object.is(change.mock.lastCall?.[0], 0), `${change.mock.lastCall?.[0]}`).toBe(true);
      expect(shown.offered("bend")).toMatchObject({ value: 0 });
    }
  });
});
