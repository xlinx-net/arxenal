// What came with the catalogue's sixth and seventh rounds, where its cases can't say it or only a browser has it: fingers, several of them, a computer's keys,
// what a screen reader gets, and what an app says anew each time that it draws
import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AlphaSlider, Button, Cell, CellGrid, type CellGridHandle, type CellHandle, Dial, type DialHandle, Dialog, Envelope, Fader, type FaderHandle, Keys, type KeysHandle, MidiMonitor, MixerStrip, type MixerStripHandle, Number, Page, PianoRoll, ProgressRing, type RollNote,
  skins, Slider, type SliderHandle, StepSequencer, Stepper, StereoMeter, TextField, Toast, type ToastHandle, Transport, Waveform,
} from "../src/index.ts";
import { cellLook } from "../src/core/cells.ts";
import { by, drag, place, query, show, tap, toldTo } from "./help.tsx";

const down = (element: Element, id = 1, x = 0, y = 0) => fireEvent.pointerDown(element, { pointerId: id, button: 0, clientX: x, clientY: y });
const move = (element: Element, id = 1, x = 0, y = 0) => fireEvent.pointerMove(element, { pointerId: id, clientX: x, clientY: y });
const up = (element: Element, id = 1, x = 0, y = 0) => fireEvent.pointerUp(element, { pointerId: id, button: 0, clientX: x, clientY: y });

describe("a range with a scale", () => {
  const cutoff = { label: "Cutoff", min: 20, max: 20000, scale: "log", unit: "Hz" } as const;

  it("takes a value as it is, also between two steps, and goes on from the nearest one", () => {
    const change = vi.fn();
    const shown = show(<Slider {...cutoff} defaultValue={440} onChange={change} />);
    expect(shown.offered("cutoff")).toMatchObject({ value: 440, at: 89, steps: 200 });
    expect(query(".arx-head-value").textContent).toBe("440 Hz");
    let answer = {};
    act(() => {
      answer = shown.stage.answer("cutoff", { op: "set", value: 1000 });
    });
    expect(answer).toEqual({ result: "done", at: 113 });
    expect(change).toHaveBeenLastCalledWith(1000, by);
    shown.operate("cutoff", { op: "nudge", delta: 1 });
    expect(change.mock.lastCall?.[0]).toBeCloseTo(20 * 1000 ** (114 / 200), 3);
    expect(shown.operate("cutoff", { op: "set", at: 3, value: 40 })).toBe("bad_arguments");
    expect(shown.operate("cutoff", { op: "set" })).toBe("bad_arguments");
  });
  it("stays where the app says it is, drawing after drawing", () => {
    function Lamp() {
      const [value, setValue] = useState(440);
      return <Slider {...cutoff} value={value} onChange={setValue} />;
    }
    const shown = show(<Lamp />);
    shown.operate("cutoff", { op: "set", value: 1234 });
    expect(shown.offered("cutoff")).toMatchObject({ value: 1234 });
    expect(query(".arx-head-value").textContent).toBe("1234 Hz");
  });
  it("gives a screen reader its steps, as those lie evenly, with the value in words", () => {
    const change = vi.fn();
    show(<Slider {...cutoff} defaultValue={20} onChange={change} />);
    const slider = screen.getByRole<HTMLInputElement>("slider");
    expect([slider.min, slider.max, slider.step, slider.value, slider.getAttribute("aria-valuetext")]).toEqual(["0", "200", "1", "0", "20 Hz"]);
    fireEvent.change(slider, { target: { value: "100" } });
    expect(change.mock.lastCall?.[0]).toBeCloseTo(632.4555, 3);
  });
  it("has methods for its step, its marks, its words and its default", () => {
    const [ref, change] = [createRef<SliderHandle>(), vi.fn()];
    const shown = show(<Slider {...cutoff} resetTo={200} defaultValue={2000} onChange={change} ref={ref} />);
    act(() => ref.current?.setAt(0));
    expect([ref.current?.value(), ref.current?.at()]).toEqual([20, 0]);
    expect(change).not.toHaveBeenCalled();
    act(() => ref.current?.reset());
    expect(change.mock.lastCall?.[0]).toBe(200); // As it was written, though no step has that
    act(() => ref.current?.setMarks([{ at: 3, word: "Low" }]));
    act(() => ref.current?.setSays([{ value: 20, text: "Shut" }]));
    act(() => ref.current?.setValue(20));
    expect(shown.offered("cutoff")).toMatchObject({ marks: [{ at: 3, word: "Low" }], says: "Shut" });
    expect(query(".arx-rail-word").textContent).toBe("Low");
  });
});

describe("a fader", () => {
  const lane = () => place(query(".arx-track"), { x: 100, y: 50, width: 10, height: 200 });

  it("follows a finger on its lane, and leaves one beside it to the page", () => {
    const change = vi.fn();
    show(<Fader label="Level" onChange={change} />);
    lane();
    const fader = query(".arx-fader");
    drag(fader, [[105, 250], [105, 200], [105, 150]]);
    expect(change.mock.calls.map(([value]) => value)).toEqual([25, 50]);
    change.mockClear();
    show(<Fader label="Other" onChange={change} />);
    place(document.querySelectorAll(".arx-track")[1] ?? null, { x: 100, y: 50, width: 10, height: 200 });
    drag(document.querySelectorAll(".arx-fader")[1] as Element, [[200, 250], [200, 150]]);
    expect(change).not.toHaveBeenCalled();
  });
  it("jumps to a tap on its way, and a spring doesn't", () => {
    const change = vi.fn();
    show(<Fader label="Level" onChange={change} />);
    lane();
    tap(query(".arx-fader"), 105, 100);
    expect(change).toHaveBeenLastCalledWith(75, by);
    change.mockClear();
    const { stage } = show(<Fader label="Bend" min={-100} sprung onChange={change} />);
    place(document.querySelectorAll(".arx-track")[1] ?? null, { x: 100, y: 50, width: 10, height: 200 });
    const bend = document.querySelectorAll(".arx-fader")[1] as Element;
    tap(bend, 105, 100);
    expect(change).not.toHaveBeenCalled();
    act(() => stage.letGo());
    drag(bend, [[105, 150], [105, 100]]);
    expect(change.mock.calls.map(([value]) => value)).toEqual([50, 0]); // It goes back as soon as the finger is up
  });
  it("shows where the control in the hand is, and says so to who doesn't see it", () => {
    const ref = createRef<FaderHandle>();
    show(<Fader label="Volume" defaultValue={70} pickup={20} ref={ref} />);
    expect(query(".arx-fader-hand").style.getPropertyValue("--at")).toBe("0.2");
    const about = screen.getByRole("slider").getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(about.map((id) => document.getElementById(id)?.textContent)).toEqual(["its control is at 20, move it up"]);
    expect(ref.current?.reads()).toBe("Volume: 70, its control is at 20, move it up");
    act(() => ref.current?.controlAt(71));
    expect(document.querySelector(".arx-fader-hand")).toBeNull();
    expect([ref.current?.value(), ref.current?.reads()]).toEqual([71, ""]);
  });
  it("stands for a screen reader, too", () => {
    show(<Fader label="Level" />);
    expect(screen.getByRole("slider").getAttribute("aria-orientation")).toBe("vertical");
  });
  it("writes the numbers of its points beside it, but for those that run into a mark", () => {
    show(<Fader label="Volume" ruler scale={[{ at: 0, value: -60 }, { at: 0.79, value: -1 }, { at: 0.8, value: 0 }, { at: 1, value: 6 }]} marks={[{ value: 0, word: "0 dB" }]} />);
    expect([...document.querySelectorAll(".arx-fader-texts > :not(.arx-fader-widest)")].map((one) => one.textContent)).toEqual(["0 dB", "-60", "6"]);
  });
});

describe("an endless dial", () => {
  it("turns with a finger from the value that is there, and nothing jumps", () => {
    const [change, ref] = [vi.fn(), createRef<DialHandle>()];
    show(<Dial label="Tune" endless size={200} defaultValue={50} onChange={change} ref={ref} />);
    const dial = query(".arx-dial");
    place(dial, { width: 200, height: 200 });
    // From the right to below, a quarter of a turn: 90 of 270 degrees
    drag(dial, [[180, 100], [156, 156], [100, 180]]);
    expect(change.mock.lastCall?.[0]).toBe(83);
    expect(ref.current?.place()).toBeCloseTo(90, 1);
    tap(dial, 20, 100);
    expect(change).toHaveBeenCalledTimes(2);
  });
});

describe("words and marks", () => {
  it("a number has the word of the mark that it is on, and what a value is called", () => {
    const shown = show(<Number label="Wave" max={3} says={(value) => (value === 1 ? "Saw" : "")} marks={[{ value: 0, word: "first" }]} />);
    expect(query(".arx-number-mark:not(.arx-number-widest)").textContent).toBe("first");
    shown.turn();
    expect(screen.getByRole("spinbutton").getAttribute("aria-valuetext")).toBe("Saw");
    expect(shown.offered("wave")).toMatchObject({ says: "Saw" });
  });
});

describe("lit pads", () => {
  const rows = [{ label: "A" }, { label: "B" }];

  it("are held by several fingers, each its own, and the dial is for the last", () => {
    const [hold, amount, change] = [vi.fn(), vi.fn(), vi.fn()];
    const shown = show(<><CellGrid label="Matrix" rows={rows} columns={[{ label: "X" }]} onHold={hold} onAmount={amount} onChange={change} /><Button label="Next" /></>);
    const [a, b] = [...document.querySelectorAll(".arx-cell")] as [Element, Element];
    down(a, 1);
    down(b, 2);
    expect(toldTo(hold)).toEqual([["a", "x", true], ["b", "x", true]]);
    shown.turn(2);
    expect(amount).toHaveBeenLastCalledWith("b", "x", 0.1, by);
    up(b, 2);
    expect(change).not.toHaveBeenCalled();
    shown.turn(1);
    expect(amount).toHaveBeenLastCalledWith("a", "x", 0.05, by);
    up(a, 1);
    expect(hold).toHaveBeenCalledTimes(4);
    expect(change).not.toHaveBeenCalled();
    shown.turn(1);
    expect(shown.stage.showsFocus()).toBe(true); // Nobody holds one, so it goes from place to place again
  });
  it("aren't switched by a finger that goes elsewhere, nor by one that the page takes away", () => {
    const change = vi.fn();
    show(<Cell label="Kick" onChange={change} />);
    const pad = query(".arx-cell");
    place(pad, { width: 80, height: 80 });
    down(pad, 1, 40, 40);
    up(pad, 1, 200, 40);
    down(pad, 1, 40, 40);
    fireEvent.pointerCancel(pad, { pointerId: 1 });
    expect(change).not.toHaveBeenCalled();
    down(pad, 1, 40, 40);
    up(pad, 1, 41, 40);
    expect(change).toHaveBeenCalledExactlyOnceWith(true, by);
  });
  it("let go when something opens over them", () => {
    const hold = vi.fn();
    const pad = <Cell label="Kick" onHold={hold} />;
    const shown = show(pad);
    down(query(".arx-cell"));
    shown.again(<>{pad}<Dialog title="Stop?" buttons={[{ label: "Ok" }]} /></>);
    expect(toldTo(hold)).toEqual([[true], [false]]);
  });
  it("take a held key and the arrows of a keyboard", () => {
    const [amount, change] = [vi.fn(), vi.fn()];
    show(<><Cell label="Kick" onAmount={amount} onChange={change} /><Button label="Next" /></>);
    const pad = query(".arx-cell");
    act(() => pad.focus());
    fireEvent.keyDown(pad, { key: " " });
    fireEvent.keyDown(pad, { key: "ArrowUp" });
    fireEvent.keyUp(pad, { key: " " });
    expect(amount).toHaveBeenCalledExactlyOnceWith(0.05, by);
    expect(change).not.toHaveBeenCalled();
    fireEvent.keyDown(pad, { key: " " });
    fireEvent.keyUp(pad, { key: " " });
    expect(change).toHaveBeenCalledExactlyOnceWith(true, by);
  });
  it("can be used by who can't hold and turn: a switch, and a range for how much", () => {
    const [amount, change, ref] = [vi.fn(), vi.fn(), createRef<CellHandle>()];
    show(<Cell label="Kick" onAmount={amount} onChange={change} ref={ref} />);
    fireEvent.click(screen.getByRole("button", { name: "Kick" }), { detail: 0 });
    expect(change).toHaveBeenCalledExactlyOnceWith(true, by);
    fireEvent.change(screen.getByRole("slider", { name: "Kick, amount" }), { target: { value: "0.4" } });
    expect(amount).toHaveBeenCalledExactlyOnceWith(0.4, by);
    expect(ref.current?.reads()).toBe("Kick: on, 40%");
  });
  it("say what they have by the ids of their rows, whoever changed it", () => {
    const ref = createRef<CellGridHandle>();
    const shown = show(<CellGrid label="Matrix" rows={rows} columns={[{ label: "X" }]} defaultCells={[{ row: "a", column: "x", amount: 0.2 }]} ref={ref} />);
    shown.operate("matrix-b-x", { op: "flip", on: true });
    expect(ref.current?.cells()).toEqual([{ row: "a", column: "x", on: false, amount: 0.2, color: null, held: false }, { row: "b", column: "x", on: true, amount: 0, color: null, held: false }]);
    act(() => ref.current?.setCells([]));
    expect(ref.current?.reads()).toBe("Matrix: all off");
  });
  it("have the catalogue's colours, and one of the app's own is made as those were", () => {
    for (const skin of Object.values(skins).filter((one) => !one.one_bit)) {
      for (const ground of ["background", "surface", "raised"] as const) {
        for (const [tone, color] of [["primary", skin.colors.primary.color], ["success", skin.colors.success.color], ["danger", skin.colors.danger.color]] as const) {
          for (const amount of [0, 0.3, 1]) {
            expect(cellLook(skin, ground, "neutral", color, true, amount), `${skin.id} ${ground} ${tone} ${amount}`).toEqual(cellLook(skin, ground, tone, null, true, amount));
          }
        }
      }
    }
  });
});

describe("keys", () => {
  const board = () => {
    place(query(".arx-piano-board"), { width: 700, height: 100 });
    return query(".arx-piano-board");
  };
  /** The first white key, the black one after it, and the next white one of seven. */
  const [c, sharp, d] = [[50, 90], [100, 20], [150, 90]] as const;

  it("play a note for each finger, and a slide goes to the next one", () => {
    const note = vi.fn();
    const shown = show(<Keys from={60} to={71} onNote={note} />);
    const keys = board();
    const { seq } = shown.stage.registry;
    down(keys, 1, ...c);
    down(keys, 2, 350, 90);
    expect(toldTo(note)).toEqual([[60, 100, true], [65, 100, true]]);
    move(keys, 1, ...sharp);
    move(keys, 1, 101, 21);
    move(keys, 1, ...d);
    move(keys, 1, 150, 400); // Beside them the last one goes on
    up(keys, 2, 350, 90);
    up(keys, 1, 150, 400);
    expect(toldTo(note).slice(2)).toEqual([[60, 0, false], [61, 100, true], [61, 0, false], [62, 100, true], [65, 0, false], [62, 0, false]]);
    expect(shown.stage.registry.seq).toBe(seq); // Nothing of it goes to others
    expect(shown.ids()).toEqual(["keys-octave"]);
  });
  it("are louder further down, if the app wants that", () => {
    const note = vi.fn();
    show(<Keys from={60} to={71} byPlace onNote={note} />);
    const keys = board();
    down(keys, 1, 50, 0);
    down(keys, 2, 150, 100);
    down(keys, 3, 100, 60);
    expect(note.mock.calls.map(([number, velocity]) => [number, velocity])).toEqual([[60, 1], [62, 127], [61, 127]]);
  });
  it("end each note that began, whatever becomes of them", () => {
    const note = vi.fn();
    const ref = createRef<KeysHandle>();
    const ui = (more: object) => <Keys from={60} to={71} onNote={note} ref={ref} {...more} />;
    const shown = show(ui({}));
    const keys = board();
    down(keys, 1, ...c);
    act(() => ref.current?.setOctave(1));
    expect(ref.current?.sounding()).toBe(60);
    shown.again(ui({ hidden: true }));
    expect(toldTo(note)).toEqual([[60, 100, true], [60, 0, false]]);
    up(keys, 1, ...c);
    shown.again(ui({ hidden: false }));
    down(board(), 1, ...c);
    down(board(), 2, ...d);
    shown.again(<Button label="Gone" />);
    expect(toldTo(note).slice(2)).toEqual([[72, 100, true], [74, 100, true], [72, 0, false], [74, 0, false]]);
  });
  it("take a computer's keys only when asked, by where they are, and not while somebody types", () => {
    const note = vi.fn();
    const shown = show(<><Keys from={60} to={71} onNote={note} computerKeys /><input aria-label="Name" /></>);
    const press = (code: string, more: object = {}) => fireEvent.keyDown(document.body, { code, key: "x", ...more });
    press("KeyA");
    press("KeyA", { repeat: true });
    press("KeyW");
    fireEvent.keyUp(document.body, { code: "KeyA" });
    press("KeyS", { metaKey: true });
    expect(toldTo(note)).toEqual([[60, 100, true], [61, 100, true], [60, 0, false]]);
    fireEvent.blur(window);
    expect(note).toHaveBeenLastCalledWith(61, 0, false, by);
    act(() => screen.getByRole("textbox").focus());
    press("KeyD");
    shown.again(<Keys from={60} to={71} onNote={note} />);
    press("KeyD");
    expect(note).toHaveBeenCalledTimes(4);
  });
  it("has a name for each key, and a click of a screen reader has both ends", () => {
    const note = vi.fn();
    show(<Keys from={60} to={64} flats middleC="c4" onNote={note} />);
    fireEvent.click(screen.getByRole("button", { name: "Db4" }), { detail: 0 });
    expect(toldTo(note)).toEqual([[61, 100, true], [61, 0, false]]);
  });
});

describe("an envelope", () => {
  it("follows a finger on a handle: to the side its time, up and down the level that it goes to", () => {
    const change = vi.fn();
    const shown = show(<Envelope label="Filter" steps={40} onChange={change} defaultStages={[{ id: "attack", time: 1, level: 1, fixed: true }, { id: "decay", time: 1 }, { id: "sustain", level: 0.5 }]} />);
    place(query(".arx-envelope-in"), { width: 300, height: 100 });
    // Each stage has a third. A time of 1 ms takes 15 percent of that
    drag(query(".arx-envelope"), [[30, 50], [100 + 15, 20]]);
    expect(toldTo(change)).toEqual([["decay", "time", expect.closeTo(10000, 0)], ["sustain", "level", 0.8]]);
    expect(shown.stage.held()).toBe(true);
    drag(query(".arx-envelope"), [[290, 5], [200, 5]]); // Nothing to take hold of there
    expect(change).toHaveBeenCalledTimes(2);
  });
  it("goes from its time to its level to its curve by presses, and by Tab", () => {
    const change = vi.fn();
    const shown = show(<><Envelope label="Pitch" curves onChange={change} defaultStages={[{ label: "Rise", time: 40, level: 0.8 }]} /><Button label="Next" /></>);
    shown.turn();
    shown.press();
    shown.press();
    shown.turn(2);
    shown.press();
    shown.turn(2);
    shown.press();
    expect(shown.stage.held()).toBe(false);
    expect(toldTo(change)).toEqual([["rise", "level", expect.closeTo(0.82)], ["rise", "curve", expect.closeTo(0.1)]]);
    act(() => screen.getByRole("slider", { name: "Pitch, Rise, level" }).focus());
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowDown" });
    expect(change).toHaveBeenLastCalledWith("rise", "level", expect.closeTo(0.81), by);
  });
});

describe("a waveform", () => {
  it("moves the mark that is near, and none past the next", () => {
    const change = vi.fn();
    show(<Waveform label="Kick" shape="sine" defaultStart={10} defaultEnd={50} onChange={change} />);
    place(query(".arx-wave"), { width: 200, height: 100 });
    drag(query(".arx-waveform"), [[22, 50], [60, 50], [180, 50]]);
    expect(toldTo(change)).toEqual([["start", 30], ["start", 50]]);
  });
});

describe("a piano roll", () => {
  const notes: RollNote[] = [{ id: "a", note: 60, at: 0, length: 1 }];
  function Roll({ told }: { told: (notes: RollNote[]) => void }) {
    const [all, setAll] = useState(notes);
    return <PianoRoll label="Bass" from={60} to={63} length={4} snap={0.5} notes={all} onChange={(next) => { told(next); setAll(next); }} />;
  }
  const plot = () => place(query(".arx-roll-plot"), { width: 400, height: 40 });

  it("keeps a note that is nothing while a hand has it, though the app says it without that one", () => {
    const told = vi.fn();
    const shown = show(<><Roll told={told} /><Button label="Next" /></>);
    shown.turn();
    shown.press();
    shown.press();
    shown.press();
    shown.turn(-2);
    expect(told).toHaveBeenLastCalledWith([]);
    shown.turn(1);
    expect(told.mock.lastCall?.[0]).toMatchObject([{ id: "a", length: 0.5 }]);
    shown.turn(-1);
    shown.press();
    expect(shown.ids()).toEqual(["bass", "bass-add", "bass-remove", "next"]);
  });
  it("adds one at a tap, moves one by a drag, and lengthens it by its end", () => {
    const told = vi.fn();
    const shown = show(<Roll told={told} />);
    plot();
    const roll = query(".arx-roll");
    tap(roll, 260, 5);
    expect(told.mock.lastCall?.[0]).toMatchObject([{ id: "a" }, { note: 63, at: 2.5, length: 1 }]);
    act(() => shown.stage.letGo());
    drag(roll, [[40, 35], [140, 35], [140, 15]]);
    expect(told.mock.lastCall?.[0]).toMatchObject([{ id: "a", note: 62, at: 1, length: 1 }, {}]);
    expect(shown.stage.held()).toBe(false);
    drag(roll, [[198, 15], [260, 15]]);
    expect(told.mock.lastCall?.[0]).toMatchObject([{ id: "a", at: 1, length: 1.5 }, {}]);
  });
  it("names those that have none, and the same ones each time that the app draws", () => {
    const ui = <PianoRoll label="Bass" notes={[{ note: 60 }, { note: 62, at: 1 }]} />;
    const shown = show(ui);
    const before = shown.ids();
    shown.again(<PianoRoll label="Bass" notes={[{ note: 60 }, { note: 64, at: 1 }]} />);
    expect(shown.ids()).toEqual(before);
    expect(before).toContain("bass-note-2-at");
  });
});

describe("a mixer", () => {
  it("tells which part was moved, and shows where the fader in the hand is", () => {
    const [level, solo, ref] = [vi.fn(), vi.fn(), createRef<MixerStripHandle>()];
    const shown = show(<MixerStrip label="Drums" defaultLevel={0} onLevel={level} onSolo={solo} onPan={() => {}} ref={ref} />);
    tap(screen.getByRole("button", { name: "Drums, solo" }));
    expect(solo).toHaveBeenCalledExactlyOnceWith(true, by);
    act(() => ref.current?.controlAt(-30));
    expect(shown.offered("drums-level")).toMatchObject({ value: 0, control: -30, together: "drums" });
    act(() => ref.current?.controlAt(3));
    expect(level.mock.lastCall?.[0]).toBeCloseTo(3);
    expect(ref.current?.reads()).toBe("Drums: 3 dB, pan C, solo");
  });
  it("a meter keeps nothing, and its button only asks", () => {
    const clear = vi.fn();
    show(<StereoMeter label="Out" left={-3} right={-40} peakLeft={1} clipLeft onClear={clear} />);
    expect(screen.getByRole("img", { name: "Out: left -3 dB, peak 1 dB, too loud, right -40 dB" })).toBeTruthy();
    tap(screen.getByRole("button", { name: "Out, clear" }));
    expect(clear).toHaveBeenCalledOnce();
    expect(document.querySelectorAll(".arx-stereo-lamp[data-arx-on]")).toHaveLength(1);
  });
});

describe("a transport", () => {
  it("taps the tempo by the app's clock, when the finger comes down, and once for each tap", () => {
    let now = 0;
    const tempo = vi.fn();
    const { stage } = show(<Transport defaultTempo={100} onTempo={tempo} clock={() => now} />);
    vi.spyOn(stage, "late").mockReturnValue(0); // How long this machine takes to hear of a tap is another matter
    const button = screen.getByRole("button", { name: "Tap" });
    for (now = 0; now <= 1000; now += 500) {
      tap(button);
    }
    expect(tempo).toHaveBeenCalledExactlyOnceWith(120, by);
    now = 1750;
    fireEvent.click(button, { detail: 0 }); // A screen reader's
    expect(tempo.mock.lastCall?.[0]).toBe(103);
  });
  it("has a step at each end of a number, and says where it is", () => {
    const ends = vi.fn();
    show(<Transport position={4440} defaultTempo={112} defaultLoopFrom={0} defaultLoopTo={1920} onLoopEnds={ends} />);
    expect(screen.getByRole("group").getAttribute("aria-label")).toBe("Position 3.2.120, 0:04, 112 bpm, Loop 1.1 - 2.1");
    tap(screen.getByRole("button", { name: "Loop to +" }));
    expect(ends).toHaveBeenCalledExactlyOnceWith(0, 2400, by);
  });
});

describe("steps", () => {
  it("have only an on and an off without amounts, and go on below where there is no room", () => {
    const change = vi.fn();
    const shown = show(<StepSequencer rows={[{ label: "Kick" }]} onChange={change} />);
    expect(document.querySelectorAll(".arx-steps-block").length).toBe(2);
    tap(screen.getByRole("button", { name: "Kick 3" }));
    expect(change).toHaveBeenCalledExactlyOnceWith("kick", 3, true, by);
    expect(shown.ids().some((id) => id.endsWith("-amount"))).toBe(false);
  });
});

describe("what waits to be assigned", () => {
  it("is marked, said, and used as before; assign() ends it", () => {
    const ref = createRef<SliderHandle>();
    const shown = show(<Slider label="Cutoff" learning ref={ref} />);
    expect(query(".arx-slider").dataset.arxLearning).toBe("true");
    const heard = () => document.getElementById(screen.getByRole("slider").getAttribute("aria-describedby") ?? "")?.textContent;
    expect(heard()).toBe("waiting to be assigned");
    act(() => ref.current?.assign("CC 74"));
    expect([ref.current?.learning(), ref.current?.assigned(), heard()]).toEqual([false, "CC 74", "assigned to CC 74"]);
    expect(shown.offered("cutoff")).toMatchObject({ assigned: "CC 74" });
  });
});

describe("a toast", () => {
  it("says something else by set(), with the id and the focus that it has", () => {
    const [ref, first, second] = [createRef<ToastHandle>(), vi.fn(), vi.fn()];
    const shown = show(<Page><Button label="Next" /><Toast text="Sending" action="Stop" onAction={first} ref={ref} /></Page>);
    shown.turn();
    shown.turn();
    expect(shown.stage.focused()?.id()).toBe("stop");
    act(() => ref.current?.set({ text: "Sent", action: "Open", onAction: second }));
    expect(shown.offered("stop")).toMatchObject({ label: "Open" });
    shown.press();
    expect([first.mock.calls.length, second.mock.calls.length]).toEqual([0, 1]);
  });
});

describe("words of another language", () => {
  it("are those of notes and messages, and what is typed and sent stays", () => {
    const words = { note_c: "Do", midi_note_on: "{number} an, {value}", part_octave: "Oktave" };
    const shown = show(<><Keys label="T" from={60} to={64} /><MidiMonitor events={[{ kind: "note_on", number: 60, value: 9 }]} /></>, { words });
    expect(shown.offered("t-octave")).toMatchObject({ label: "T, Oktave", says: "Do3 - E3" });
    expect(query(".arx-log-line").textContent).toBe("Do3 an, 9");
  });
});

it("has a name for what shows none", () => {
  const shown = show(<Slider aria-label="Light" />);
  expect(screen.getByRole("slider", { name: "Light" })).toBeTruthy();
  expect(document.querySelector(".arx-head")).toBeNull();
  shown.again(<Slider aria-label="Lamp" />);
  expect(screen.getByRole("slider", { name: "Lamp" })).toBeTruthy();
  shown.unmount();
  const others = show(<><TextField aria-label="Search" /><Stepper aria-label="Search" /><AlphaSlider aria-label="Search" /><ProgressRing aria-label="Search" /><Cell aria-label="Search" /></>);
  expect(document.body.textContent).not.toContain("Search");
  expect(screen.getAllByLabelText("Search").length).toBeGreaterThan(4);
  expect(others.stage.registry.list().map(({ label }) => label)).toEqual(["Search: not set", "Search", "Search", "Search", "Search, amount"]);
});
