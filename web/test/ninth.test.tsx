// What came with the catalogue's ninth round, beside its cases: several fingers and what a browser says of pressure, a roll that edits, a field for two things, cards that
// nobody may know, and what is owed when something is taken away
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, createEvent, fireEvent, screen } from "@testing-library/react";
import { createRef, type ReactNode, StrictMode, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button, CardHand, type CardHandHandle, CardPile, type CardPileHandle, Cell, type CellHandle, Chip, type DocumentGroup, Fader, type FaderHandle, HoldToConfirm, MpeKeys, type MpeKeysHandle, NoteLanes, type LaneNote, PianoRoll, type PianoRollHandle, PlayingCard,
  type PlayingCardHandle, Pressures, type RollEdit, type RollNote, Segmented, skinIds, SlideToConfirm, StepSequencer, Toggle, type ToggleHandle, XyField, type XyFieldHandle, type XyTarget, XyzSurface, type XyzSurfaceHandle,
} from "../src/index.ts";
import { deck, parseCard } from "../src/decks.ts";
import { by, drag, lastTo, place, query, show, tap, toldTo } from "./help.tsx";
import { folder } from "../scripts/where.ts";

const read = <T,>(name: string) => JSON.parse(readFileSync(join(folder, "cases", name), "utf8")) as T;

interface Pointer {
  id?: number;
  x: number;
  y: number;
  type?: string;
  pressure?: number;
}
/** As a browser sends it: jsdom's own events know neither a pressure nor what kind of pointer it is. */
function pointer(phase: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel", on: Element, { id = 1, x, y, type = "touch", pressure = 0.5 }: Pointer): void {
  const event = createEvent[phase](on, { bubbles: true });
  for (const [name, value] of Object.entries({ pointerId: id, clientX: x, clientY: y, pointerType: type, pressure, button: 0, width: 20, height: 20 })) {
    Object.defineProperty(event, name, { value });
  }
  fireEvent(on, event);
}

afterEach(() => vi.restoreAllMocks());

// --- Fingers -------------------------------------------------------------------------------------------------------------------------------------

describe("what a browser says of pressure", () => {
  it("is nothing of a mouse, whatever it says", () => {
    const all = new Pressures();
    expect([0.5, 0, 0.7].map((pressure) => all.of({ pointerType: "mouse", pressure }))).toEqual([null, null, null]);
  });
  it("isn't known of a screen that only says what is said where nobody measures it, and that isn't 0", () => {
    const all = new Pressures();
    expect([0.5, 0, 1, 0.5].map((pressure) => all.of({ pointerType: "touch", pressure }))).toEqual([null, null, null, null]);
  });
  it("counts from the first number on that somebody must have measured, for that kind of pointer", () => {
    const all = new Pressures();
    expect([0.5, 0.31, 0.5, 0, 1].map((pressure) => all.of({ pointerType: "pen", pressure }))).toEqual([null, 0.31, 0.5, 0, 1]);
    expect(all.of({ pointerType: "touch", pressure: 0.5 })).toBeNull();
  });
});

describe("a keybed", () => {
  const setUp = (more: object = {}) => {
    const [start, move, end] = [vi.fn(), vi.fn(), vi.fn()];
    const ref = createRef<MpeKeysHandle>();
    const ui = (props: object = {}) => <><MpeKeys label="Keys" onStart={start} onMove={move} onEnd={end} ref={ref} {...more} {...props} /><Button label="Next" /></>;
    const shown = show(ui());
    const board = query(".arx-keybed");
    place(board, { width: 300, height: 100 });
    return { start, move, end, ref, ui, shown, board };
  };
  it("plays a note for each finger, each on a channel of its own, and with a pressure where there is one", () => {
    const { start, move, end, ref, board } = setUp();
    pointer("pointerDown", board, { id: 4, x: 10, y: 90, pressure: 0.3 });
    pointer("pointerDown", board, { id: 5, x: 50, y: 90, pressure: 0.6 });
    expect(toldTo(start).map(([one]) => one)).toEqual([expect.objectContaining({ finger: 4, note: 48, channel: 2, bend: 0, pressure: 0.3, velocity: 100 }), expect.objectContaining({ finger: 5, note: 52, channel: 3, pressure: 0.6 })]);
    pointer("pointerMove", board, { id: 4, x: 30, y: 90, pressure: 0.8 });
    expect(lastTo(move)).toEqual([expect.objectContaining({ finger: 4, note: 48, bend: 2, pressure: 0.8 })]);
    expect(ref.current?.sounding().map((one) => one.finger)).toEqual([4, 5]);
    expect(document.querySelectorAll(".arx-press")).toHaveLength(2);
    pointer("pointerUp", board, { id: 4, x: 30, y: 90 });
    pointer("pointerCancel", board, { id: 5, x: 50, y: 90 });
    expect(toldTo(end).map(([one]) => (one as { finger: number }).finger)).toEqual([4, 5]);
    pointer("pointerUp", board, { id: 4, x: 30, y: 90 });
    expect(end).toHaveBeenCalledTimes(2);
  });
  it("says of a mouse that its pressure isn't known, and draws a ring", () => {
    const { start, board, end, shown } = setUp();
    pointer("pointerDown", board, { x: 10, y: 90, type: "mouse" });
    expect(lastTo(start)).toEqual([expect.objectContaining({ pressure: null })]);
    expect(query(".arx-press").dataset.arxUnknown).toBe("true");
    pointer("pointerUp", board, { x: 10, y: 90, type: "mouse" });
    expect(end).toHaveBeenCalledTimes(1);
    expect(shown.stage.focused()?.id()).toBe("keys"); // The dial is on the key now
  });
  it("ends what sounds when it is taken away, once, and once nothing is being taken away any more", () => {
    const { end, board, shown } = setUp();
    pointer("pointerDown", board, { x: 10, y: 90 });
    const during = vi.fn();
    end.mockImplementation(() => during(document.querySelector(".arx-keybed")));
    shown.again(<Button label="Next" />);
    expect(toldTo(end)).toEqual([[expect.objectContaining({ note: 48, lift: 64 })]]);
    expect(during).toHaveBeenCalledWith(null);
  });
  it("ends a pad that was held as well, and all of several fingers", () => {
    const [hold, end] = [vi.fn(), vi.fn()];
    const shown = show(<><MpeKeys onEnd={end} /><Cell label="Kick" onHold={hold} /></>);
    const board = query(".arx-keybed");
    place(board, { width: 300, height: 100 });
    pointer("pointerDown", board, { id: 1, x: 10, y: 90 });
    pointer("pointerDown", board, { id: 2, x: 50, y: 90 });
    pointer("pointerDown", screen.getByRole("button", { name: "Kick" }), { id: 3, x: 0, y: 0 });
    shown.unmount(); // All of the stage, so nothing of it is drawn after that
    return Promise.resolve().then(() => {
      expect(toldTo(end)).toHaveLength(2);
      expect(toldTo(hold)).toEqual([[true], [false]]);
    });
  });
  it("ends nothing twice where React makes everything twice", () => {
    const end = vi.fn();
    const shown = show(<StrictMode><MpeKeys onEnd={end} /></StrictMode>);
    const board = query(".arx-keybed");
    place(board, { width: 300, height: 100 });
    pointer("pointerDown", board, { x: 10, y: 90 });
    shown.again(<StrictMode />);
    expect(end).toHaveBeenCalledTimes(1);
  });
  it("ends those on the channels of a zone that is another one now", () => {
    const { board, end, start, ui, shown } = setUp();
    pointer("pointerDown", board, { x: 10, y: 90 });
    shown.again(ui({ upper: true, members: 3 }));
    expect(end).toHaveBeenCalledTimes(1);
    pointer("pointerDown", board, { x: 10, y: 90 });
    expect(lastTo(start)).toEqual([expect.objectContaining({ channel: 15 })]);
  });
});

describe("a surface", () => {
  it("ends its touches when it is taken away, and tells a pad's note", () => {
    const [start, end] = [vi.fn(), vi.fn()];
    const shown = show(<XyzSurface pads={[{ label: "Kick", note: 36 }]} columns={1} rows={1} onStart={start} onEnd={end} />);
    const surface = query(".arx-xyz-in");
    place(surface, { width: 200, height: 200 });
    pointer("pointerDown", surface, { id: 2, x: 100, y: 50, pressure: 0.2 });
    expect(lastTo(start)).toEqual([{ finger: 2, on: "kick", note: 36, x: 0.5, y: 0.75, pressure: 0.2, speed: null }]);
    shown.again(null);
    expect(toldTo(end)).toHaveLength(1);
  });
  it("has the app's faders and mode as it says them, also if it doesn't take what a person did", () => {
    const [fader, mode] = [vi.fn(), vi.fn()];
    const ref = createRef<XyzSurfaceHandle>();
    const shown = show(<XyzSurface id="s" mode="faders" modes={["faders", "pads"]} faders={[{ label: "Hall", value: 0.2 }]} onFader={fader} onMode={mode} ref={ref} />);
    shown.operate("s-hall", { op: "set", value: 0.9 });
    expect(lastTo(fader)).toEqual(["hall", 0.9]);
    expect(ref.current?.fader("hall")).toBe(0.2);
    shown.operate("s-mode", { op: "choose", option: "pads" });
    expect(lastTo(mode)).toEqual(["pads"]);
    expect(ref.current?.mode()).toBe("faders");
  });
  it("touches a pad as long as a key of a keyboard is down on it", () => {
    const [start, end] = [vi.fn(), vi.fn()];
    show(<XyzSurface columns={2} rows={1} onStart={start} onEnd={end} />);
    const pad = screen.getByRole("button", { name: "pad 1" });
    act(() => pad.focus());
    fireEvent.keyDown(pad, { key: " " });
    expect([start.mock.calls.length, end.mock.calls.length]).toEqual([1, 0]);
    fireEvent.keyUp(pad, { key: " " });
    expect(lastTo(end)).toEqual([expect.objectContaining({ finger: -2, on: "pad-1", pressure: null })]);
  });
});

// --- Lanes ----------------------------------------------------------------------------------------------------------------------------------------

describe("notes that come down", () => {
  const { lanes } = read<{ lanes: { from: number; to: number; time: number; shows: number; notes: (LaneNote & { middle?: number; from?: number; to?: number })[] }[] }>("drawn.json");
  it.each(lanes.map((one) => [one.time, one] as const))("are over their keys at %s", (_, { from, to, time, shows, notes }) => {
    show(<NoteLanes from={from} to={to} time={time} shows={shows} notes={notes.map(({ note, at, length }) => ({ id: `n${note}`, note, at, length }))} />);
    const drawn = [...document.querySelectorAll<HTMLElement>(".arx-lane-note")].map(({ style }) => [style.left, style.width, style.bottom, style.height].map(Number.parseFloat) as [number, number, number, number]).sort((a, b) => a[0] - b[0]);
    const wanted = notes.filter((one) => one.middle !== undefined).sort((a, b) => (a.middle ?? 0) - (b.middle ?? 0));
    expect(drawn).toHaveLength(wanted.length);
    for (const [i, { middle = 0, from: low = 0, to: high = 0 }] of wanted.entries()) {
      const [left, width, bottom, height] = drawn[i] ?? [0, 0, 0, 0];
      expect(left + width / 2).toBeCloseTo(100 * middle, 1);
      expect(bottom).toBeCloseTo(100 * low, 1);
      expect(bottom + height).toBeCloseTo(100 * high, 1);
    }
  });
});

// --- The roll ----------------------------------------------------------------------------------------------------------------------------------------

describe("a roll that edits", () => {
  const some: RollNote[] = [{ id: "a", note: 60, at: 0, length: 1 }, { id: "b", note: 62, at: 1, length: 1, velocity: 80 }, { id: "c", note: 61, at: 3, length: 1 }];
  const setUp = (more: object = {}, taken: (next: RollNote[]) => RollNote[] = (next) => next) => {
    const [edit, change, select, view] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()];
    const ref = createRef<PianoRollHandle>();
    const app: { say: (notes: RollNote[]) => void } = { say: () => {} };
    function Own(): ReactNode {
      const [notes, setNotes] = useState(some);
      app.say = setNotes;
      return <PianoRoll label="Lead" from={60} to={63} length={4} snap={0.5} notes={notes} onChange={(next) => { change(next); setNotes(taken(next)); }} onEdit={edit} onSelect={select} onView={view} ref={ref} {...more} />;
    }
    const shown = show(<Own />);
    place(query(".arx-roll-plot"), { width: 400, height: 40 });
    const lane = document.querySelector(".arx-roll-lane");
    if (lane) {
      place(lane, { y: 50, width: 400, height: 127 });
    }
    return { app, edit, change, select, view, ref, shown, roll: query(".arx-roll") };
  };
  it("makes one edit of a drag, however many steps it had", () => {
    const { edit, change, roll } = setUp();
    drag(roll, [[50, 35], [80, 35], [110, 30], [150, 25]]);
    expect(change.mock.calls.length).toBeGreaterThan(1);
    expect(toldTo(edit)).toEqual([[{ ids: ["a"], before: [{ id: "a", note: 60, at: 0, length: 1, velocity: 100 }], after: [{ id: "a", note: 61, at: 1, length: 1, velocity: 100 }] }]]);
  });
  it("takes a note by its beginning, and those that are selected go with it", () => {
    const { edit, ref, roll } = setUp({ defaultSelected: ["a", "b"] });
    drag(roll, [[104, 15], [130, 15], [154, 15]]);
    expect(lastTo(edit)[0]).toMatchObject({ ids: ["a", "b"], after: [{ id: "a", at: 0.5, length: 0.5 }, { id: "b", at: 1.5, length: 0.5 }] });
    expect(ref.current?.selected()).toEqual(["a", "b"]);
  });
  it("is told what the app made of it, and an app that refuses hears of no edit", () => {
    const { edit, change, ref } = setUp({ tools: true }, () => some);
    act(() => void ref.current?.removeNotes(["a"]));
    expect(change).toHaveBeenCalledTimes(1);
    expect(ref.current?.notes()).toHaveLength(3);
    expect(edit).not.toHaveBeenCalled();
  });
  it("lets an app undo by the ids", () => {
    const { app, edit, ref, shown } = setUp({ tools: true });
    shown.operate("lead-split", { op: "invoke", option: "a b" });
    const { ids, before } = lastTo(edit)[0] as RollEdit;
    expect(ids).toEqual(["a", "b", "note-1", "note-2"]);
    expect(ref.current?.notes()).toHaveLength(5);
    const back = [...(ref.current?.notes() ?? []).filter((one) => !ids.includes(one.id)), ...before];
    act(() => app.say(back));
    expect(ref.current?.notes().map(({ id, length }) => [id, length])).toEqual([["a", 1], ["b", 1], ["c", 1]]);
  });
  it("changes how hard a note is by its bar", () => {
    const { edit, roll } = setUp({ velocities: true });
    drag(roll, [[101, 90], [101, 100], [101, 127]]);
    expect(lastTo(edit)[0]).toMatchObject({ ids: ["b"], before: [{ velocity: 80 }], after: [{ velocity: 50 }] });
  });
  it("selects what a finger goes around, and nothing else is changed", () => {
    const { select, change, ref, roll } = setUp({ tools: true });
    fireEvent.click(screen.getByRole("button", { name: "Lead, select several" }));
    drag(roll, [[230, 2], [150, 20], [20, 39]]);
    expect(lastTo(select)).toEqual([["a", "b"]]);
    expect(ref.current?.selected()).toEqual(["a", "b"]);
    expect(change).not.toHaveBeenCalled();
    tap(roll, 230, 35); // Beside all of them
    expect(ref.current?.selected()).toEqual([]);
    expect(change).not.toHaveBeenCalled();
  });
  it("moves what shows where it is closer, and leaves the drag to the page where all shows", () => {
    const { view, roll, ref } = setUp({ tools: true });
    drag(roll, [[250, 5], [220, 5]]);
    expect(view).not.toHaveBeenCalled();
    act(() => ref.current?.setView(2, 0, 1, 60));
    drag(roll, [[150, 5], [100, 5], [50, 5]]);
    expect(lastTo(view)).toEqual([2, 0.5, 1, 60]);
  });
  it("shows no more than there is, whatever the app says", () => {
    const { shown } = setUp({ tools: true, zoom: 99, view: 99, zoomNotes: 2, viewNotes: 0 });
    expect(shown.offered("lead-zoom")).toMatchObject({ value: 16, at: 8 });
    expect(document.querySelectorAll(".arx-roll-keys > span")).toHaveLength(2);
  });
  it("changes all that somebody names, or none", () => {
    const { shown, edit, ref } = setUp({ tools: true });
    const before = JSON.stringify(ref.current?.notes());
    for (const [option, result] of [["a z: at +1", "unknown_option"], ["a: note 90", "bad_arguments"], ["a: at +1, colour 3", "bad_arguments"], ["a: velocity 0", "bad_arguments"], [": at 1", "bad_arguments"], ["a b: note C3", "bad_arguments"], ["a: at +-1", "bad_arguments"]]) {
      expect(shown.operate("lead-change", { op: "invoke", option }), option).toBe(result);
    }
    expect(JSON.stringify(ref.current?.notes())).toBe(before);
    expect(shown.operate("lead-change", { op: "invoke", option: "a b: length -9, velocity +5" })).toBe("done");
    expect(ref.current?.notes().map((one) => [one.length, one.velocity])).toEqual([[0.5, 105], [0.5, 85], [1, 100]]); // It never takes one away
    expect(edit).toHaveBeenCalledTimes(1);
  });
  it("keeps notes inside when it gets shorter, and changes none for another snap", () => {
    const ref = createRef<PianoRollHandle>();
    const ui = (more: object) => <PianoRoll from={60} to={72} length={8} defaultNotes={[{ id: "a", note: 70, at: 6, length: 0.5 }]} ref={ref} {...more} />;
    const shown = show(ui({}));
    shown.again(ui({ snap: 4 }));
    expect(ref.current?.notes()).toEqual([{ id: "a", note: 70, at: 6, length: 0.5, velocity: 100 }]);
    shown.again(ui({ length: 4, to: 65 }));
    expect(ref.current?.notes()).toEqual([{ id: "a", note: 65, at: 3.5, length: 0.5, velocity: 100 }]);
  });
  it("has triplets", () => {
    const { ref } = setUp({ snap: 1 / 3 });
    act(() => void ref.current?.split(["a"], 1 / 3));
    expect(ref.current?.notes().slice(0, 2).map((one) => [one.at, one.length].map((is) => +is.toFixed(3)))).toEqual([[0, 0.333], [0.333, 0.667]]);
  });
  it("selects a note by a click that has no place", () => {
    const { select, shown } = setUp({ tools: true });
    fireEvent.click(screen.getByRole("button", { name: "Lead, select several" }));
    const [note] = document.querySelectorAll("[data-arx-note=b] input");
    fireEvent.click(note as Element, { detail: 0 });
    expect(lastTo(select)).toEqual([["b"]]);
    expect(shown.stage.held()).toBe(false);
  });
});

// --- Two things at once --------------------------------------------------------------------------------------------------------------------------------

describe("a field for two things", () => {
  const targets: XyTarget[] = [{ label: "Cutoff", value: 20 }, { label: "Drive", value: 30 }, { label: "Pan", min: -50, max: 50 }];
  const setUp = (props: object) => {
    const [change, choose] = [vi.fn(), vi.fn()];
    const ref = createRef<XyFieldHandle>();
    const ui = (more: object = {}) => <XyField label="T" onChange={change} onChoose={choose} ref={ref} {...props} {...more} />;
    const shown = show(ui());
    place(query(".arx-xy-surface"), { width: 240, height: 240 });
    return { change, choose, ref, shown, ui };
  };
  it("tells once for each axis that a finger moved, by what it is for", () => {
    const { change } = setUp({ defaultTargets: targets });
    drag(query(".arx-xy-surface"), [[20, 220], [120, 70]]);
    expect(toldTo(change)).toEqual([["cutoff", 50], ["drive", 75]]);
  });
  it("is what the app says, also if it doesn't take what a person did", () => {
    const { change, choose, ref, shown } = setUp({ targets, x: "cutoff", y: "drive" });
    shown.operate("t-x", { op: "set", value: 90 });
    expect(lastTo(change)).toEqual(["cutoff", 90]);
    expect(ref.current?.value("cutoff")).toBe(20);
    shown.operate("t-x-target", { op: "invoke", option: "drive" });
    expect(lastTo(choose)).toEqual(["drive", "cutoff"]); // They swap
    expect([ref.current?.x(), ref.current?.y()]).toEqual(["cutoff", "drive"]);
  });
  it("is for the first that is free when a target is gone", () => {
    const { ref, shown, ui } = setUp({ targets, defaultX: "drive", defaultY: "pan" });
    shown.again(ui({ targets: targets.slice(0, 2) }));
    expect([ref.current?.x(), ref.current?.y()]).toEqual(["drive", "cutoff"]);
  });
  it("springs back to exactly its defaults, and a tap doesn't move it", () => {
    const { change, ref } = setUp({ defaultTargets: [{ id: "a", min: -7, max: 7, step: 2 }, { id: "b", resetTo: 33.3, value: 33.3, step: 10 }], sprung: true, canChoose: false });
    tap(query(".arx-xy-surface"), 200, 20);
    expect(change).not.toHaveBeenCalled();
    drag(query(".arx-xy-surface"), [[120, 120], [200, 60], [220, 20]]);
    expect([ref.current?.value("a"), ref.current?.value("b")]).toEqual([0, 33.3]);
    expect(toldTo(change).slice(-2)).toEqual([["a", 0], ["b", 33.3]]);
  });
  it("goes where the arrows point", () => {
    const { change } = setUp({ defaultTargets: targets });
    const [x] = screen.getAllByRole("slider");
    act(() => x?.focus());
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowUp" });
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowRight" });
    expect(toldTo(change)).toEqual([["drive", 31], ["cutoff", 21]]);
  });
});

// --- Cards ----------------------------------------------------------------------------------------------------------------------------------------------

describe("a card that lies face down", () => {
  const words: Readonly<Record<string, string>> = { A: "Ace", J: "Jack", Q: "Queen", K: "King", S: "spades", H: "hearts", D: "diamonds", C: "clubs" };
  /** All that there is of the page and of what others get, but for the signs of the skin's own icons. */
  const everything = (shown: ReturnType<typeof show>) => document.documentElement.outerHTML + JSON.stringify(shown.stage.registry.list()) + JSON.stringify(shown.stage.registry.document()) + document.title;
  /** Nowhere is the code, the name, the suit or the sign of it. */
  function isSecret(shown: ReturnType<typeof show>, code: string): void {
    const all = everything(shown);
    expect(all).toContain("face down");
    expect(all).not.toMatch(new RegExp(`\\b${code}\\b`, "i"));
    for (const letter of code.replace("10", "")) {
      if (words[letter]) {
        expect(all, code).not.toMatch(new RegExp(`\\b${words[letter]}\\b`, "i"));
      }
    }
    expect(document.querySelectorAll(".arx-card-sign, .arx-card-letter, [data-arx-red], .arx-card-tiny")).toHaveLength(0);
  }
  it.each(["QH", "10S", "KC", "AD", "JOKER", "JOKER-RED"])("is told to nobody: %s", (code) => {
    const shown = show(
      <>
        <PlayingCard card={code} faceUp={false} onPress={() => {}} />
        <PlayingCard label="Trump" card={code} faceUp={false} />
        <CardHand label="Hand" cards={[{ card: code, faceUp: false }, { card: code, faceUp: false }]} onPlay={() => {}} />
        <CardHand label="Pick" cards={[{ card: code, faceUp: false }]} picks onPick={() => {}} defaultPicked={["card-1"]} />
        <CardPile label="Stock" count={9} top={code} onPress={() => {}} />
      </>,
    );
    isSecret(shown, code);
    shown.turn(3); // Where the dial is, the hand says which one it is on
    isSecret(shown, code);
  });
  it("is one again once it is turned over, and nothing of it is left once it lies down", () => {
    const [card, pile, hand] = [createRef<PlayingCardHandle>(), createRef<CardPileHandle>(), createRef<CardHandHandle>()];
    const shown = show(<><PlayingCard card="QH" ref={card} /><CardPile count={2} top="QH" faceUp ref={pile} /><CardHand cards={[{ card: "QH" }]} ref={hand} /></>);
    expect(screen.getAllByRole("img", { name: /Queen of hearts/ })).toHaveLength(2);
    act(() => {
      card.current?.setCard("QH", false);
      pile.current?.set(2, "QH", false);
      hand.current?.setCards([{ card: "QH", faceUp: false }]);
    });
    isSecret(shown, "QH");
  });
  it.each(["graphite", "ink"] as const)("nor on a tiny screen in %s", (skin) => {
    const shown = show(<><PlayingCard card="KS" faceUp={false} /><CardHand cards={[{ card: "KS", faceUp: false }]} /></>, { width: 128, height: 64, round: false, skin });
    isSecret(shown, "KS");
  });
  it("looks like every other one", () => {
    const backs = new Set(deck(2).map((card) => {
      const shown = show(<PlayingCard card={card} faceUp={false} />);
      const all = query(".arx-playing-card").outerHTML;
      shown.unmount();
      return all.replace(/ id="[^"]*"/g, "");
    }));
    expect(backs.size).toBe(1);
  });
});

describe("cards that can be seen", () => {
  const { signs } = read<{ signs: { left: number; right: number; top: number; low: number; each: { rank: string; signs: { x: number; y: number; turned: boolean }[] }[] } }>("cards.json");
  it.each(signs.each.map((one) => [one.rank, one.signs] as const))("have the signs of a %s where they lie", (rank, wanted) => {
    show(<PlayingCard card={`${rank === "ace" ? "A" : rank}H`} />);
    const drawn = [...document.querySelectorAll("svg > .arx-card-sign")].map((one) => {
      const [, x = 0, y = 0] = (/translate\(([\d.]+) ([\d.]+)\)/.exec(one.getAttribute("transform") ?? "") ?? []).map(Number);
      return { x: x / 100, y: y / 140, turned: one.getAttribute("transform")?.includes("rotate(180)") ?? false };
    });
    expect(drawn).toHaveLength(wanted.length);
    for (const [i, one] of wanted.entries()) {
      expect(drawn[i]?.x).toBeCloseTo(signs.left + one.x * (signs.right - signs.left), 2);
      expect(drawn[i]?.y).toBeCloseTo(signs.top + one.y * (signs.low - signs.top), 2);
      expect(drawn[i]?.turned).toBe(one.turned);
    }
    // The lower corner is the upper one, turned around: a 6 and a 9 are told apart by that alone
    const corners = [...document.querySelectorAll(".arx-card-letter")].map((one) => one.parentElement?.getAttribute("transform") ?? null);
    expect(corners).toEqual([null, "rotate(180 50 70)"]);
  });
  it("are all drawn, each unlike the others, in every skin", () => {
    for (const skin of skinIds) {
      const all = new Set(deck(2).map((card) => {
        const shown = show(<PlayingCard card={card} />, { skin });
        const drawn = query(".arx-card-face").outerHTML;
        shown.unmount();
        return drawn;
      }));
      expect(all.size).toBe(54);
    }
    expect(parseCard("qh")).toMatchObject({ suit: "hearts" });
  });
  it("stay with who holds them, by their ids, and the app decides what becomes of one that is played", () => {
    const play = vi.fn();
    show(<CardHand cards={[{ id: "x", card: "2S" }, { id: "y", card: "3S" }]} onPlay={play} />);
    tap(screen.getByRole("button", { name: "Three of spades, face up" }));
    expect(play).toHaveBeenCalledWith("y", by);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });
  it("says why no more can be picked, and forgets that when somebody goes on", () => {
    const ref = createRef<CardHandHandle>();
    const shown = show(<CardHand label="Hand" cards={[{ card: "2S" }, { card: "3S" }]} picks most={1} defaultPicked={["card-1"]} ref={ref} />);
    shown.operate("hand", { op: "select", option: "card-2" });
    expect(ref.current?.picked()).toEqual(["card-2"]); // One goes for the other
    expect(ref.current?.refused()).toBeNull();
  });
});

// --- What else changed --------------------------------------------------------------------------------------------------------------------------------------

describe("the breaks of the ninth round", () => {
  it("a choice is one in the registry too, and only that can be chosen from", () => {
    const shown = show(<Segmented id="wave" choices={[{ label: "Sine" }, { label: "Saw" }]} resetTo="saw" />);
    expect(shown.offered("wave")).toMatchObject({ kind: "choice", selected: "sine", default: "saw" });
    expect(shown.stage.registry.document().affordances[0]).toMatchObject({ kind: "choice", state: { selected: "sine", default: "saw" } });
  });
  it("a tap that a screen reader makes asks, as it holds nothing", () => {
    const done = vi.fn();
    show(<><HoldToConfirm label="Erase" onConfirm={done} /><SlideToConfirm label="Off" onConfirm={done} /></>);
    for (const [on, name] of [[screen.getByRole("button", { name: "Erase" }), "Erase"], [query(".arx-slide"), "Off"]] as const) {
      const told = createEvent.pointerDown(on, { bubbles: true });
      for (const [key, value] of Object.entries({ pointerId: 1, pointerType: "mouse", pressure: 0, width: 1, height: 1, button: 0 })) {
        Object.defineProperty(told, key, { value });
      }
      fireEvent(on, told);
      fireEvent.click(on, { detail: 1 });
      fireEvent.click(screen.getByRole("button", { name: `Confirm: ${name}` }), { detail: 1 });
    }
    expect(done).toHaveBeenCalledTimes(2);
  });
  it("back takes a question away before it does anything else", () => {
    const shown = show(<HoldToConfirm label="Erase" />);
    fireEvent.click(screen.getByRole("button", { name: "Erase" }), { detail: 0 });
    expect(shown.back()).toBe(true);
    expect(screen.queryByRole("button", { name: "Confirm: Erase" })).toBeNull();
  });
  it("a value and where the hand is can be said at once by code as well", () => {
    const ref = createRef<FaderHandle>();
    const change = vi.fn();
    show(<Fader label="V" defaultValue={70} pickup={20} onChange={change} ref={ref} />);
    act(() => ref.current?.setValueAndControl(40, 60));
    expect([ref.current?.value(), change.mock.calls.length]).toEqual([40, 0]);
    act(() => ref.current?.controlAt(39));
    expect(ref.current?.value()).toBe(39);
  });
  it("reset does it as a person would", () => {
    const change = vi.fn();
    const ref = createRef<ToggleHandle>();
    show(<Toggle label="Fan" defaultOn resetTo={false} onChange={change} ref={ref} />);
    act(() => ref.current?.reset());
    act(() => ref.current?.reset());
    expect(toldTo(change)).toEqual([[false]]);
  });
  it("a cell, a chip and the steps of a pattern are as large as the app says", () => {
    show(<><Cell label="Verse" width={120} height={56} /><Chip label="Hold" width={140} /><StepSequencer steps={4} gap={2} /></>);
    expect([query(".arx-cell-one").style.width, query(".arx-cell-one").style.height, query(".arx-chip").style.width, query(".arx-steps-block").style.getPropertyValue("--apart")]).toEqual(["120px", "56px", "140px", "2px"]);
  });
  it("a pad that is only held tells a screen reader so", () => {
    const ref = createRef<CellHandle>();
    show(<Cell label="Verse" momentary held ref={ref} />);
    expect(ref.current?.reads()).toBe("Verse: held");
    expect(screen.getByRole("button", { name: "Verse" }).getAttribute("aria-description")).toBe("held");
  });
});

// --- After it ----------------------------------------------------------------------------------------------------------------------------------------------

describe("the sections of a page", () => {
  const groups: DocumentGroup[] = [
    { id: "filter", label: "Filter", has: { cutoff: "Cutoff", steep: "Steep" } },
    { id: "lfo", label: "LFO", has: { rate: "Rate" } },
    { id: "empty", label: "Not there", has: { nothing: "Nothing" } },
  ];
  const page = <><Fader id="cutoff" label="Filter, Cutoff" /><Toggle id="steep" label="Filter, Steep" /><Fader id="rate" label="LFO, Rate" /><Button id="play" label="Play" /></>;
  it("are in the document, with what each thing is called in its own", () => {
    const { stage } = show(page, { groups });
    const document = stage.registry.document();
    expect(document.groups).toEqual([{ id: "filter", label: "Filter", context: "main" }, { id: "lfo", label: "LFO", context: "main" }]);
    expect(document.affordances.map(({ id, label, group }) => [id, label, group])).toEqual([["cutoff", "Cutoff", "filter"], ["steep", "Steep", "filter"], ["rate", "Rate", "lfo"], ["play", "Play", undefined]]);
  });
  it("change nothing on the page and in list(), where each says its whole name", () => {
    const { stage } = show(page, { groups });
    expect(stage.registry.list().map(({ label }) => label)).toEqual(["Filter, Cutoff", "Filter, Steep", "LFO, Rate", "Play"]);
    expect(screen.getByRole("switch", { name: "Filter, Steep" })).toBeTruthy();
  });
  it("aren't there if nobody said any", () => {
    const document = show(page).stage.registry.document();
    expect("groups" in document || document.affordances.some((one) => "group" in one)).toBe(false);
  });
  it("find something by an id that is too long for a document, too", () => {
    const id = `a-${"long-".repeat(20)}id`;
    const [one] = show(<Toggle id={id} label="Filter, Long" />, { groups: [{ id: "filter", label: "Filter", has: { [id]: "Long" } }] }).stage.registry.document().affordances;
    expect(one).toMatchObject({ label: "Long", group: "filter" });
    expect(one?.id).not.toBe(id);
  });
  it("can become others, and the same ones said again are no change", async () => {
    const shown = show(page, { groups });
    await Promise.resolve(); // What the first drawing changed is told soon after it
    const told = vi.fn();
    shown.stage.registry.onChange(told);
    shown.again(page, { groups: structuredClone(groups) });
    await Promise.resolve();
    expect(told).not.toHaveBeenCalled();
    shown.again(page, { groups: groups.slice(1) });
    await Promise.resolve();
    expect(told).toHaveBeenCalledOnce();
    expect(shown.stage.registry.document().groups?.map(({ id }) => id)).toEqual(["lfo"]);
  });
});
