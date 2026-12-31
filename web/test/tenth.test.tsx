// What came with the catalogue's tenth round, beside its cases: how a control in the hand takes hold, values that nobody knows, and files of skins
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  type Affordance, Button, CardHand, type CardHandHandle, Dial, type DialHandle, type DocumentGroup, Envelope, Fader, type FaderHandle, loadSkins, MixerStrip, type MixerStripHandle, PianoRoll, type PianoRollHandle,
  type Skin, StepSequencer, Wheel,
} from "../src/index.ts";
import { folder } from "../scripts/where.ts";
import { query, show, toldTo } from "./help.tsx";

const rangeOf = (shown: ReturnType<typeof show>, id: string) => shown.stage.registry.list().find((one) => one.id === id) as Extract<Affordance, { kind: "range" }>;
const has = (selector: string) => document.querySelector(selector) !== null;

describe("a control in the hand", () => {
  it("shows its way only where it has to go one", () => {
    const one = (takesHold: "pickup" | "jump" | "scaled") => <><Fader label="Volume" defaultValue={70} pickup={20} takesHold={takesHold} /><Dial label="Mix" defaultValue={70} pickup={20} takesHold={takesHold} /></>;
    const shown = show(one("pickup"));
    expect([has(".arx-fader-hand"), has(".arx-arc-hand"), rangeOf(shown, "volume").control]).toEqual([true, true, 20]);
    for (const how of ["jump", "scaled"] as const) {
      shown.again(one(how));
      expect([has(".arx-fader-hand"), has(".arx-arc-hand"), rangeOf(shown, "volume").control]).toEqual([false, false, undefined]);
    }
    shown.again(one("pickup"));
    expect(rangeOf(shown, "volume").control).toBe(20);
  });

  it("has to be moved again if the app says something else because of it", () => {
    const ref = createRef<FaderHandle>();
    const change = vi.fn((value: number) => ref.current?.setValue(Math.min(value, 50)));
    show(<Fader label="V" defaultValue={40} pickup={10} takesHold="jump" onChange={change} ref={ref} />);
    const to = (at: number) => act(() => ref.current?.controlAt(at));
    to(30);
    to(70);
    expect([toldTo(change), ref.current?.value()]).toEqual([[[30], [70]], 50]);
    to(71);
    expect(change).toHaveBeenCalledTimes(2);
    to(80);
    expect(change).toHaveBeenCalledTimes(3);
  });

  it("goes with an app that takes every value, and one that is said again changes nothing", () => {
    const change = vi.fn();
    function Mine({ pickup }: { pickup: number }) {
      const [value, setValue] = useState(25);
      return <Fader label="V" value={value} pickup={pickup} takesHold="scaled" onChange={(to, by) => { change(to, by); setValue(to); }} />;
    }
    const shown = show(<Mine pickup={50} />);
    for (const at of [75, 75, 25]) {
      shown.again(<Mine pickup={at} />);
    }
    expect(toldTo(change)).toEqual([[63], [13]]);
  });

  it("changes nothing in the drawing that disables or hides it, nor in the one that ends that", () => {
    const change = vi.fn();
    const one = (pickup: number, more = {}) => <Fader label="V" defaultValue={40} pickup={pickup} takesHold="jump" onChange={change} {...more} />;
    for (const more of [{ disabled: true }, { hidden: true }]) {
      const shown = show(one(40));
      shown.again(one(80, more));
      shown.again(one(20));
      shown.again(one(21));
      expect(change).not.toHaveBeenCalled();
      shown.again(one(23));
      expect(toldTo(change)).toEqual([[23]]);
      change.mockClear();
      shown.unmount();
    }
  });

  it("changes nothing in what is hidden with all around it", () => {
    const change = vi.fn();
    const one = (at: number, hidden: boolean) => <div hidden={hidden}><Fader label="V" defaultValue={40} pickup={at} takesHold="jump" onChange={change} /></div>;
    const shown = show(one(40, true));
    shown.again(one(80, true));
    expect(change).not.toHaveBeenCalled();
  });

  it("of an envelope neither, while that is disabled", () => {
    const change = vi.fn();
    const one = (at: number, disabled = false) => <Envelope label="Amp" stages={[{ id: "sustain", level: 0.5 }]} pickup={{ sustain: at }} disabled={disabled} onChange={change} />;
    const shown = show(one(0.5));
    shown.again(one(0.5, true));
    shown.again(one(0.9, true));
    expect(change).not.toHaveBeenCalled();
    shown.again(one(0.9));
    shown.again(one(0.4));
    expect(toldTo(change)).toEqual([["sustain", "level", 0.4]]);
  });
});

describe("a value that nobody knows", () => {
  it("is drawn as nothing, and said to be unknown", () => {
    const [fader, dial] = [createRef<FaderHandle>(), createRef<DialHandle>()];
    const shown = show(<><Fader label="Heat" defaultValue={null} min={10} ref={fader} says={() => "word"} /><Dial label="Mix" value={null} ref={dial} marks={[{ value: 0 }]} /></>);
    expect([fader.current?.known(), fader.current?.value(), fader.current?.reads()]).toEqual([false, 10, "Heat: not known"]);
    expect([has(".arx-fader-cap"), has(".arx-arc-thumb > *"), has(".arx-arc-fill"), has("[data-arx-on]")]).toEqual([false, false, false, false]);
    expect([query(".arx-fader-value").textContent, query(".arx-dial-value").textContent]).toEqual(["--", "--"]);
    expect(screen.getAllByRole("slider").map((one) => one.getAttribute("aria-valuetext"))).toEqual(["not known", "not known"]);
    expect(rangeOf(shown, "heat")).toMatchObject({ value: null, min: 10 });
    expect("says" in rangeOf(shown, "heat")).toBe(false);
    act(() => fader.current?.setValue(10));
    expect([fader.current?.known(), query(".arx-fader-value").textContent, has(".arx-fader-cap")]).toEqual([true, "word", true]);
    act(() => fader.current?.setUnknown());
    act(() => fader.current?.setValue(Number.NaN));
    expect(fader.current?.known()).toBe(false);
  });

  it("isn't turned by an arrow of a screen reader, and can be set by one", () => {
    const change = vi.fn();
    show(<Fader label="Heat" defaultValue={null} onChange={change} />);
    const input = screen.getByRole("slider");
    fireEvent.change(input, { target: { value: "1" } });
    fireEvent.change(input, { target: { value: "10" } });
    expect(change).not.toHaveBeenCalled();
    fireEvent.change(input, { target: { value: "50" } });
    expect(toldTo(change)).toEqual([[50]]);
  });

  it("turns the knob of an endless dial, and nothing else", () => {
    const change = vi.fn();
    const ref = createRef<DialHandle>();
    const shown = show(<><Dial label="Mix" defaultValue={null} endless scale="even" steps={10} onChange={change} ref={ref} /><Button label="Next" /></>);
    shown.turn(1);
    shown.press();
    shown.turn(3);
    expect([change.mock.calls.length, ref.current?.known(), (ref.current?.place() ?? 0) > 0]).toEqual([0, false, true]);
    expect(rangeOf(shown, "mix")).toMatchObject({ value: null, at: null, steps: 10 });
    expect(shown.stage.registry.document().affordances[0]?.state).toMatchObject({ value: null, at: null });
  });

  it("isn't put back by a spring", () => {
    const change = vi.fn();
    const shown = show(<><Fader label="Bend" min={-2} max={2} defaultValue={null} sprung onChange={change} /><Button label="Next" /></>);
    shown.turn(1);
    shown.press();
    shown.press();
    expect(change).not.toHaveBeenCalled();
  });

  it("is said of a strip", () => {
    const ref = createRef<MixerStripHandle>();
    const shown = show(<MixerStrip label="Drums" defaultLevel={null} ref={ref} />);
    expect([ref.current?.known(), ref.current?.level(), ref.current?.reads(), query(".arx-strip-value").textContent]).toEqual([false, -60, "Drums: not known", "--"]);
    act(() => ref.current?.setLevel(-3));
    act(() => ref.current?.setTakesHold("scaled"));
    expect([ref.current?.known(), ref.current?.reads(), ref.current?.takesHold()]).toEqual([true, "Drums: -3 dB", "scaled"]);
    act(() => ref.current?.setUnknown());
    expect([ref.current?.known(), rangeOf(shown, "drums-level").value]).toEqual([false, null]);
  });
});

describe("what was left open", () => {
  const groups = (all: DocumentGroup[]) => show(<><Fader id="cutoff" label="Filter, Cutoff" /><Button label="Save" /></>, { groups: all }).stage.registry.document();
  it("leaves the whole name where the bare one is empty, and calls a section by its id", () => {
    const document = groups([{ id: "filter", label: "", has: { cutoff: "" } }]);
    expect(document.groups).toEqual([{ id: "filter", label: "filter", context: "main" }]);
    expect(document.affordances[0]).toMatchObject({ label: "Filter, Cutoff", group: "filter" });
  });
  it("has the section that names something last", () => {
    const document = groups([{ id: "a", label: "A", has: { cutoff: "One" } }, { id: "b", label: "B", has: { cutoff: "" } }]);
    expect([document.groups?.map(({ id }) => id), document.affordances[0]?.label]).toEqual([["b"], "Filter, Cutoff"]);
  });

  it("gives cards that everybody sees their ids wherever they go, and none of those that lie face down", () => {
    const ref = createRef<CardHandHandle>();
    const down = (card: string) => ({ card, faceUp: false });
    show(<CardHand cards={[{ card: "QH" }, { card: "9S" }, down("6D"), down("KD")]} ref={ref} />);
    const ids = () => ref.current?.cards().map(({ id }) => id);
    act(() => ref.current?.setCards([down("6D"), { card: "9S" }, down("KD"), { card: "QH" }]));
    expect(ids()).toEqual(["card-3", "card-2", "card-4", "card-1"]);
    act(() => ref.current?.setCards([down("KD"), { card: "9S" }, down("6D"), { card: "QH" }]));
    expect(ids()).toEqual(["card-5", "card-2", "card-6", "card-1"]);
  });

  it("leaves a short note where it is while a hand shortens it to nothing and changes its mind", () => {
    const ref = createRef<PianoRollHandle>();
    const shown = show(<><PianoRoll label="Lead" length={4} snap={1} defaultNotes={[{ id: "a", note: 60, at: 3.75, length: 0.25 }]} ref={ref} /><Button label="Next" /></>);
    shown.turn(1);
    shown.press();
    shown.press();
    shown.press();
    shown.turn(1); // There is no room to be longer
    expect(ref.current?.notes()).toMatchObject([{ at: 3.75, length: 0.25 }]);
    shown.turn(-1);
    shown.turn(1);
    expect(ref.current?.notes()).toMatchObject([{ at: 3.75, length: 0.25 }]);
    expect(shown.operate("lead-a-length", { op: "nudge", delta: 1 })).toBe("no_effect");
    shown.operate("lead-a-length", { op: "set", value: 2 });
    expect(ref.current?.notes()).toMatchObject([{ at: 3.75, length: 0.25 }]);
  });

  it("says what each tool of a roll is while the dial is on it", () => {
    const shown = show(<PianoRoll label="Lead" tools defaultNotes={[{ id: "a", note: 60, at: 0, length: 1 }]} />);
    shown.turn(1);
    shown.turn(1);
    const said = Array.from({ length: 5 }, () => {
      shown.turn(1);
      return query(".arx-roll-aside > span").textContent;
    });
    expect(said).toEqual(["select several", "split", "remove", "zoom", "zoom of notes"]);
    expect(screen.getByRole("button", { name: "Lead, select several" })).toBeTruthy();
  });

  it("has a choice up to 256, and a list from there on", () => {
    const shown = show(<>{[102, 256, 257].map((count) => <Wheel key={count} id={`w${count}`} count={count} item={String} defaultChosen={100} />)}</>);
    expect(shown.stage.registry.list().map((one) => [one.kind, one.kind === "choice" || one.kind === "list" ? one.items.length : 0])).toEqual([["choice", 102], ["choice", 256], ["list", 101]]);
  });

  it("sets the rows of a sequencer as far apart as the app says, and otherwise as its steps", () => {
    const shown = show(<StepSequencer rows={[{ label: "A" }]} gap={9} rowGap={20} />);
    const apart = () => ["--apart", "--rows-apart"].map((name) => query(".arx-steps-block").style.getPropertyValue(name));
    expect(apart()).toEqual(["9px", "20px"]);
    shown.again(<StepSequencer rows={[{ label: "A" }]} gap={9} />);
    expect(apart()).toEqual(["9px", ""]);
  });
});

describe("a file of skins", () => {
  const read = (path: string) => JSON.parse(readFileSync(join(folder, path), "utf8")) as { skins: Skin[] };
  it("gives its skins, those of the kit and those that arxenal-skin made", () => {
    expect(loadSkins(read("skins.json"))).toHaveLength(6);
    expect(loadSkins(read("seeds/examples/harbour.skin.json")).map(({ id }) => id)).toEqual(["harbour_dark", "harbour_light"]);
  });
  it("is refused with the id of the skin and what that lacks", () => {
    const file = read("seeds/examples/harbour.skin.json");
    const light = file.skins.find(({ id }) => id === "harbour_light") as Skin;
    Reflect.deleteProperty(light.derived.surface, "cards");
    expect(() => loadSkins(file)).toThrow(/harbour_light: no derived\.surface\.cards\. .*arxenal-skin/);
    Reflect.deleteProperty(light, "derived");
    expect(() => loadSkins(file)).toThrow(/harbour_light: no derived\. /);
  });
  it("is refused if a list of colours is too short, or if there are no skins", () => {
    const file = read("skins.json");
    Object.assign(file.skins[1]?.derived.raised.wheel ?? {}, { fading: [] });
    expect(() => loadSkins(file)).toThrow("derived.raised.wheel.fading");
    expect(() => loadSkins({})).toThrow("No skins");
    expect(() => loadSkins({ skins: [null] })).toThrow("skin 1");
  });
});
