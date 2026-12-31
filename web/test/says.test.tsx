// What the web had before the catalogue's thirteenth round, and what of it no case has: an app's own words for each part, stages that are places, the ends of a pan,
// and what a mouse and a card that lies face down leave behind.
import { act, fireEvent } from "@testing-library/react";
import { createRef, type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Button, CardHand, Dial, Envelope, type EnvelopeControl, type EnvelopeStage, Fader, MixerStrip, type MixerStripHandle, PlayingCard, RangeSlider, type Says, Slider, type MixerStripOptions, Transport, XyField,
  type XyTarget,
} from "../src/index.ts";
import { drag, lastTo, place, query, show, type Shown, toldTo } from "./help.tsx";

const range = (shown: Shown, id: string) => {
  const one = shown.offered(id);
  if (one.kind !== "range") {
    throw new Error(`${id} is no range`);
  }
  return one;
};
const state = (shown: Shown, id: string) => shown.stage.registry.document().affordances.find((one) => one.id === id)?.state as Record<string, unknown>;
const heard = (name: string) => query(`input[type=range][aria-label="${name}"]`).getAttribute("aria-valuetext");
const head = () => query(".arx-head-value").textContent;

/** Each part in the same way: how it is drawn with a value and words, what it is called, its id, and what is written on the page. */
interface Part {
  ui: (value: number, says: Says, told: (value: number) => void) => ReactNode;
  id: string;
  name: string;
  from: number;
  /** One step on. */
  to: number;
  /** What the kit writes itself for both. */
  own: [string, string];
  /** All that is written of it. */
  seen: () => string;
}
const stagesOf = (more: EnvelopeStage): EnvelopeStage[] => [{ id: "decay", level: 0, fixed: true, ...more }];
const text = (selector: string) => () => query(selector).textContent ?? "";
const parts: Record<string, Part> = {
  "the time of a stage": {
    ui: (time, timeSays, told) => <Envelope label="Amp" steps={40} stages={stagesOf({ time, timeSays })} onChange={(_, __, value) => told(value)} />,
    id: "amp-decay", name: "Amp, Decay", from: 100, to: 125.8925412, own: ["100 ms", "126 ms"], seen: text(".arx-envelope .arx-head-value"),
  },
  "the place of a stage": {
    ui: (at, timeSays, told) => <Envelope label="Amp" stages={stagesOf({ place: at, steps: 200, timeSays })} onChange={(_, __, value) => told(value)} />,
    id: "amp-decay", name: "Amp, Decay", from: 0.445, to: 0.45, own: ["44.5%", "45.0%"], seen: text(".arx-envelope .arx-head-value"),
  },
  "the level of a stage": {
    ui: (level, levelSays, told) => <Envelope label="Amp" stages={[{ id: "sustain", level, levelSays }]} onChange={(_, __, value) => told(value)} />,
    id: "amp-sustain", name: "Amp, Sustain", from: 0.5, to: 0.51, own: ["50%", "51%"], seen: text(".arx-envelope .arx-head-value"),
  },
  "an axis of a field": {
    ui: (value, says, told) => <XyField label="Filter" canChoose={false} targets={[{ label: "Cutoff", value, max: 200, says }, { label: "Peak", says: [] }]} onChange={(_, now) => told(now)} />,
    id: "filter-x", name: "Filter, Cutoff", from: 89, to: 90, own: ["89", "90"], seen: text(".arx-xy .arx-head-value"),
  },
  "the lower end of two": {
    ui: (low, lowSays, told) => <RangeSlider label="Band" low={low} high={150} max={200} lowSays={lowSays} highSays={[]} onChange={(now) => told(now)} />,
    id: "band-low", name: "Band from", from: 89, to: 90, own: ["89", "90"], seen: text(".arx-slider .arx-head-value"),
  },
  "a level": {
    ui: (level, levelSays, told) => <MixerStrip label="Drums" level={level} levelSays={levelSays} onLevel={(now) => told(now)} />,
    id: "drums-level", name: "Drums, level", from: 0, to: 0.12, own: ["0 dB", "0.1 dB"], seen: () => query(".arx-strip-value").textContent?.trim() ?? "",
  },
  "a pan": {
    ui: (pan, panSays, told) => <MixerStrip label="Drums" pan={pan} panSays={panSays} onPan={(now) => told(now)} />,
    id: "drums-pan", name: "Drums, pan", from: -20, to: -19, own: ["20L", "19L"], seen: text(".arx-strip .arx-dial"),
  },
  "a tempo": {
    ui: (tempo, tempoSays, told) => <Transport tempo={tempo} tempoSays={tempoSays} onTempo={(now) => told(now)} />,
    id: "player-tempo", name: "Tempo", from: 100, to: 101, own: ["100 bpm", "101 bpm"], seen: text(".arx-transport-value"),
  },
};

describe.each(Object.entries(parts))("%s", (_, { ui, id, name, from, to, own, seen }) => {
  /** The dial holds this part. */
  const hold = (shown: Shown) => {
    act(() => query(`input[aria-label="${name}"]`).focus());
    if (!shown.stage.held()) {
      shown.press();
    }
  };

  it("is written and spoken in the app's words", () => {
    const shown = show(ui(from, [{ value: from, text: "5 ms" }], vi.fn()));
    hold(shown);
    expect(seen()).toContain("5 ms");
    expect(seen()).not.toContain(own[0]);
    expect(heard(name)).toBe("5 ms");
    expect(range(shown, id).says).toBe("5 ms");
    expect(state(shown, id).says).toBe("5 ms");
  });

  it("says nothing after a hand has moved it, until the app has words for where it is now", () => {
    const told = vi.fn();
    const first = [{ value: from, text: "5 ms" }];
    const shown = show(ui(from, first, told));
    hold(shown);
    shown.turn(1);
    const now = lastTo(told)[0] as number;
    expect(now).toBeCloseTo(to, 1);
    // The app has taken the value over, but its words are still those of before
    shown.again(ui(now, first, told));
    for (const words of ["5 ms", ...own]) {
      expect(seen()).not.toContain(words);
    }
    expect(heard(name)).toBe("not known"); // And no number that a browser makes up
    expect(range(shown, id)).toMatchObject({ value: now, says: "" });
    expect(state(shown, id).says).toBe("");
    shown.again(ui(now, [{ value: now, text: "5.3 ms" }], told));
    expect(seen()).toContain("5.3 ms");
    expect(heard(name)).toBe("5.3 ms");
    expect(range(shown, id).says).toBe("5.3 ms");
    expect(told).toHaveBeenCalledTimes(1);
  });

  it("asks a function, also another one that says something else", () => {
    const shown = show(ui(from, () => "Dry", vi.fn()));
    hold(shown);
    expect(seen()).toContain("Dry");
    shown.again(ui(from, () => "Wet", vi.fn()));
    expect(seen()).toContain("Wet");
    expect(heard(name)).toBe("Wet");
    expect(range(shown, id).says).toBe("Wet");
    shown.again(ui(from, () => "", vi.fn()));
    expect(seen()).not.toContain("Wet");
    expect(heard(name)).toBe("not known");
  });

  it("is a number of the kit's without them, as ever", () => {
    const shown = show(ui(from, null, vi.fn()));
    hold(shown);
    expect(seen()).toContain(own[0]);
    expect(heard(name)).toContain(own[0]);
  });
});

describe("words for some of the parts", () => {
  it("a component that keeps its values shows none after a turn, and those of before once it is back", () => {
    const shown = show(<Envelope label="Amp" defaultStages={stagesOf({ place: 0.5, timeSays: [{ value: 0.5, text: "80 ms" }] })} />);
    shown.turn(1);
    expect(head()).toBe("Decay");
    shown.turn(-1);
    expect(head()).toBe("Decay 80 ms");
  });

  it("an envelope is read out with them", () => {
    const shown = show(
      <Envelope label="Amp" stages={[{ id: "attack", place: 0.1, level: 1, fixed: true, timeSays: [{ value: 0.1, text: "5 ms" }] }, { id: "decay", place: 0.4, timeSays: [] }, { id: "sustain", level: 0.7, levelSays: [{ value: 0.7, text: "-3 dB" }] }]} />,
    );
    expect(query(".arx-envelope").getAttribute("aria-label")).toBe("Amp: Attack 5 ms, Decay not known, Sustain -3 dB");
    expect(shown.offered("amp-decay")).toMatchObject({ says: "" });
  });

  it("of two that stand beside each other the one that has some says which it is", () => {
    const targets = (says: Says): XyTarget[] => [{ label: "Cutoff", value: 89, says: [] }, { label: "Peak", value: 3, says }];
    const shown = show(<XyField canChoose={false} targets={targets([{ value: 3, text: "3 dB" }])} />);
    expect(head()).toBe("Peak 3 dB");
    expect(query(".arx-xy").getAttribute("aria-label")).toBe("Field: Cutoff not known, Peak 3 dB");
    shown.again(<XyField canChoose={false} targets={targets([])} />);
    expect(head()).toBe("");
    shown.again(<RangeSlider label="Band" low={10} high={20} lowSays={[]} highSays={[{ value: 20, text: "1 kHz" }]} />);
    expect(head()).toBe("to 1 kHz");
    shown.again(<RangeSlider label="Band" low={10} high={20} lowSays={[{ value: 10, text: "80 Hz" }]} highSays={[{ value: 20, text: "1 kHz" }]} />);
    expect(head()).toBe("80 Hz - 1 kHz");
  });

  it("what the first cases of it said without `offers`", () => {
    const amp = (at: number) => <Envelope label="Amp" stages={[{ id: "attack", place: at, steps: 100, level: 1, fixed: true, timeSays: [{ value: 0.5, text: "80 ms" }] }, { id: "sustain", level: 0.7, levelSays: [{ value: 0.7, text: "-3 dB" }] }, { id: "release", time: 300, level: 0, fixed: true }]} />;
    const shown = show(amp(0.51));
    expect(query(".arx-envelope").getAttribute("aria-label")).toBe("Amp: Attack not known, Sustain -3 dB, Release 300 ms");
    const filter = (at: number) => <XyField label="Filter" canChoose={false} targets={[{ label: "Cutoff", value: at, max: 1, scale: "even", says: [{ value: 0.445, text: "1.2 kHz" }] }, { label: "Peak", value: 10, step: 5, unit: "dB" }]} />;
    shown.again(filter(0.445));
    expect(head()).toBe("1.2 kHz, 10 dB");
    shown.again(filter(0.45));
    expect(head()).toBe("Peak 10 dB");
    shown.again(<RangeSlider low={41} high={160} max={200} label="Band" lowSays={[{ value: 41, text: "82 Hz" }]} highSays={[]} />);
    expect(head()).toBe("from 82 Hz");
  });

  it("a tempo in the app's words is no number for the time that went by", () => {
    const shown = show(<Transport tempo={120} position={1920} />);
    expect(query(".arx-transport").textContent).toContain("0:02");
    shown.again(<Transport tempo={89} tempoSays={[{ value: 89, text: "120.0" }]} position={1920} />);
    expect(query(".arx-transport").textContent).not.toContain("0:0");
    expect(query(".arx-transport-plain").textContent).toBe("120.0");
    shown.again(<Transport tempo={89} tempoSays={[{ value: 89, text: "120.0" }]} onTempo={() => {}} />);
    expect(range(shown, "player-tempo").unit).toBe("");
  });

  it("a dial and a fader have the same rule, if they are told to", () => {
    const one = (onlySays: boolean) => <><Dial label="A" value={3} says={[{ value: 2, text: "Two" }]} onlySays={onlySays} /><Fader label="B" value={3} says={[{ value: 2, text: "Two" }]} onlySays={onlySays} /></>;
    const shown = show(one(false));
    expect([heard("A"), heard("B")]).toEqual(["3", "3"]);
    expect(shown.offered("a")).not.toHaveProperty("says");
    shown.again(one(true));
    expect([heard("A"), heard("B")]).toEqual(["not known", "not known"]);
    expect(shown.offered("b")).toMatchObject({ value: 3, says: "" });
  });
});

describe("stages that are places", () => {
  const stages: EnvelopeStage[] = [
    { id: "attack", place: 0.1, steps: 10, level: 1, fixed: true, defaultPlace: 0.2 },
    { id: "decay", place: 0.445, steps: 200, level: 0.5 },
    { id: "release", time: 300, level: 0, fixed: true },
  ];

  it("are offered as shares with steps of their own, and nobody hears of milliseconds", () => {
    const shown = show(<Envelope label="Amp" defaultStages={stages} />);
    expect(shown.offered("amp-attack")).toMatchObject({ value: 0.1, min: 0, max: 1, unit: "", scale: "even", steps: 10, at: 1, says: "10%", default: 0.2, defaultAt: 2 });
    expect(shown.offered("amp-decay")).toMatchObject({ value: 0.445, steps: 200, at: 89, says: "44.5%" });
    expect(shown.offered("amp-decay-level")).toMatchObject({ value: 0.5 });
    expect(shown.offered("amp-release")).toMatchObject({ value: 300, unit: "ms" });
    expect(state(shown, "amp-attack")).toMatchObject({ steps: 10, at: 1 });
  });

  it("go one step with a turn, a key and a nudge", () => {
    const [change, ref] = [vi.fn(), createRef<EnvelopeControl>()];
    const shown = show(<Envelope label="Amp" defaultStages={stages} onChange={change} ref={ref} />);
    query('input[aria-label="Amp, Decay"]').focus();
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowUp" });
    expect(lastTo(change)).toEqual(["decay", "place", 0.45]);
    shown.turn(-2);
    expect(lastTo(change)).toEqual(["decay", "place", 0.44]);
    expect(shown.operate("amp-attack", { op: "nudge", delta: 3 })).toBe("done");
    expect(lastTo(change)).toEqual(["attack", "place", 0.4]);
    expect(shown.operate("amp-attack", { op: "set", at: 9 })).toBe("done");
    expect(ref.current?.stages()[0]).toMatchObject({ place: 0.9, time: null });
    fireEvent.change(query('input[aria-label="Amp, Attack"]'), { target: { value: "10" } }); // End, or a screen reader
    expect(lastTo(change)).toEqual(["attack", "place", 1]);
    expect(ref.current?.set("attack", 0.3, null)).toBe(true);
    expect(ref.current?.stages()[0]?.place).toBe(0.3);
    ref.current?.reset();
    expect(lastTo(change)).toEqual(["attack", "place", 0.2]);
  });

  it("are as wide as they say, and a finger drags one to its steps", () => {
    const change = vi.fn();
    show(<Envelope label="Amp" stages={[{ id: "attack", place: 0.5, steps: 4, level: 1, fixed: true }, { id: "release", place: 0, steps: 4, level: 0, fixed: true }]} onChange={change} />);
    place(query(".arx-envelope-in"), { width: 400, height: 100 });
    // Each has half of the width, and 0.15 of that at least
    const x = Number.parseFloat(query(".arx-grip").style.getPropertyValue("--x"));
    expect(x).toBeCloseTo(0.5 * (0.15 + 0.85 * 0.5), 6);
    drag(query(".arx-envelope"), [[x * 400, 0], [160, 0], [172, 0]]);
    expect(toldTo(change).at(-1)).toEqual(["attack", "place", 0.75]);
  });

  it("stop at the marks of `ranges`", () => {
    const change = vi.fn();
    const shown = show(<Envelope label="Amp" ranges={{ decay: { marks: [{ at: 90 }] } }} defaultStages={[stages[1] as EnvelopeStage]} onChange={change} />);
    shown.turn(1);
    shown.turn(3);
    expect(lastTo(change)).toEqual(["decay", "place", 0.46]); // Onto the mark, and with one more off it, and two on
    expect(range(shown, "amp-decay").marks).toEqual([{ at: 90 }]);
  });
});

describe("the ends of a pan", () => {
  it.each<[MixerStripOptions, number, string, number, number]>([
    [{ panMin: -1, panMax: 1, panStep: 0.01 }, 0.3, "0.30R", 0.31, 0],
    [{ panMin: -64, panMax: 63 }, -64, "64L", -63, 0],
    [{ panMin: 0, panMax: 127, panMiddle: 64 }, 64, "C", 65, 64],
    [{}, 20, "20R", 21, 0],
  ])("%o", (ends, pan, says, next, middle) => {
    const [told, ref] = [vi.fn(), createRef<MixerStripHandle>()];
    const shown = show(<MixerStrip label="Drums" defaultPan={pan} {...ends} onPan={told} ref={ref} />);
    expect(range(shown, "drums-pan")).toMatchObject({ value: pan, min: ends.panMin ?? -50, max: ends.panMax ?? 50, step: ends.panStep ?? 1, says, default: middle });
    shown.operate("drums-pan", { op: "nudge", delta: 1 });
    expect(lastTo(told)).toEqual([next]);
    expect(ref.current?.pan()).toBe(next);
  });

  it("a level that is a place is offered with its steps, and says nothing of dB", () => {
    const told = vi.fn();
    const shown = show(<MixerStrip label="Drums" min={0} max={1} levelSteps={200} defaultLevel={0.445} left={0.3} onLevel={told} />);
    const one = range(shown, "drums-level");
    expect(one).toMatchObject({ value: 0.445, min: 0, max: 1, unit: "", steps: 200, at: 89, says: "44.5%" });
    expect(one).not.toHaveProperty("default");
    expect(one).not.toHaveProperty("marks");
    shown.operate("drums-level", { op: "nudge", delta: 1 });
    expect(lastTo(told)).toEqual([0.45]);
    expect(query(".arx-strip-value").textContent).toBe("45.0%");
  });
});

describe("a field for two ranges of an app, without choosers", () => {
  const targets: XyTarget[] = [
    { id: "cutoff", label: "Cutoff", value: 0.445, max: 1, scale: "even", steps: 200, says: [{ value: 0.445, text: "1.2 kHz" }] },
    { id: "peak", label: "Peak", value: 10, min: -20, max: 20, step: 5, unit: "dB" },
  ];

  it("offers each with its own ends, steps, unit and words, and no chooser", () => {
    const shown = show(<XyField label="Filter" canChoose={false} targets={targets} />);
    expect(shown.ids()).toEqual(["filter-x", "filter-y"]);
    expect(shown.offered("filter-x")).toMatchObject({ label: "Filter, Cutoff", value: 0.445, min: 0, max: 1, steps: 200, at: 89, says: "1.2 kHz", unit: "", together: "filter" });
    expect(shown.offered("filter-y")).toMatchObject({ label: "Filter, Peak", value: 10, min: -20, max: 20, step: 5, unit: "dB", together: "filter" });
    expect(shown.offered("filter-y")).not.toHaveProperty("says");
  });

  it("is one place for the dial, which moves one and then the other, each by its own step", () => {
    const told = vi.fn();
    const shown = show(<><XyField label="Filter" canChoose={false} defaultTargets={targets} onChange={told} /><Button label="Next" /></>);
    shown.turn(1);
    shown.press();
    shown.turn(1);
    shown.press();
    shown.turn(1);
    expect(toldTo(told)).toEqual([["cutoff", 0.45], ["peak", 15]]);
    shown.press();
    expect(shown.stage.held()).toBe(false);
    shown.turn(1);
    expect(shown.stage.focused()?.id()).toBe("next");
  });

  it("the arrows go where they point, and a finger moves both, to steps", () => {
    const told = vi.fn();
    show(<XyField label="Filter" canChoose={false} defaultTargets={targets} onChange={told} />);
    query('input[aria-label="Filter, Cutoff"]').focus();
    for (const key of ["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown"]) {
      fireEvent.keyDown(document.activeElement as Element, { key });
    }
    expect(toldTo(told)).toEqual([["cutoff", 0.45], ["peak", 15], ["cutoff", 0.445], ["peak", 10]]);
    told.mockClear();
    place(query(".arx-xy-surface"), { width: 240, height: 240 }); // 20 at each edge are for the puck
    drag(query(".arx-xy-surface"), [[100, 100], [140, 70]]);
    expect(toldTo(told)).toEqual([["cutoff", 0.6]]); // 0.75 of the way up is 10, where it is
  });
});

describe("a drag with a mouse", () => {
  const byMouse = (element: Element, points: [number, number][]) => {
    const at = ([clientX, clientY]: [number, number]) => ({ clientX, clientY, pointerId: 1, button: 0, pointerType: "mouse", pressure: 0.5 });
    const [first, ...rest] = points as [[number, number], ...[number, number][]];
    fireEvent.pointerDown(element, at(first));
    rest.forEach((one) => fireEvent.pointerMove(element, at(one)));
    fireEvent.pointerUp(element, at(rest.at(-1) ?? first));
    fireEvent.click(element, { ...at(rest.at(-1) ?? first), detail: 1 });
  };
  const marks = () => document.querySelectorAll("[data-arx-mark], [data-arx-held]").length;

  it("leaves no frame, and the next key goes on from there and shows one", () => {
    const told = vi.fn();
    const shown = show(<><Fader label="Level" onChange={told} /><Button label="Next" /></>);
    place(query(".arx-track"), { width: 12, height: 240 });
    byMouse(query(".arx-fader"), [[6, 200], [6, 120]]);
    expect(lastTo(told)).toEqual([50]);
    expect(marks()).toBe(0);
    expect(shown.stage.held()).toBe(true); // The dial is there all the same
    expect(shown.stage.showsFocus()).toBe(true);
    fireEvent.keyDown(query("input[type=range]"), { key: "Shift" });
    expect(marks()).toBe(0);
    fireEvent.keyDown(query("input[type=range]"), { key: "ArrowUp" });
    expect(lastTo(told)).toEqual([51]);
    expect(marks()).toBe(1);
    byMouse(query(".arx-fader"), [[6, 120], [6, 60]]);
    expect(marks()).toBe(0);
    shown.turn(1);
    expect(marks()).toBe(1);
  });

  it("nor around the parts of what has several", () => {
    show(<><Slider label="A" /><RangeSlider label="B" /><XyField label="C" canChoose={false} defaultTargets={[{ label: "X" }, { label: "Y" }]} /></>);
    document.querySelectorAll(".arx-track").forEach((one) => place(one, { width: 100, height: 10 }));
    place(query(".arx-xy-surface"), { width: 240, height: 240 });
    for (const one of [...document.querySelectorAll(".arx-slider"), query(".arx-xy-surface")]) {
      byMouse(one, [[20, 100], [60, 100]]);
      expect(marks(), one.className).toBe(0);
    }
  });

  it("a finger and a click leave one, as the dial goes on there", () => {
    show(<Fader label="Level" />);
    place(query(".arx-track"), { width: 12, height: 240 });
    drag(query(".arx-fader"), [[6, 200], [6, 120]]);
    expect(marks()).toBe(1);
    byMouse(query(".arx-fader"), [[6, 120], [6, 60]]);
    expect(marks()).toBe(0);
    fireEvent.click(query(".arx-fader"), { clientX: 6, clientY: 100, detail: 1 });
    expect(marks()).toBe(1);
  });
});

describe("a card that lies face down", () => {
  it("is a card with a back, also if nobody says which one it is", () => {
    const shown = show(<><CardHand label="Hand" cards={[{ card: "7H" }, { faceUp: false }]} onPlay={() => {}} /><PlayingCard faceUp={false} /></>);
    const [open, back] = document.querySelectorAll(".arx-hand-card");
    expect(open?.getAttribute("aria-label")).toBe("Seven of hearts, face up");
    expect(back?.getAttribute("aria-label")).toBe("a card, face down");
    expect(document.querySelectorAll('[data-arx-is="down"] .arx-card-back')).toHaveLength(2);
    expect(query(".arx-playing-card[role=img]").getAttribute("aria-label")).toBe("a card, face down");
    expect(shown.offered("hand")).toMatchObject({ items: [{ label: "Seven of hearts, face up" }, { label: "a card, face down" }] });
  });
  it("looks as one whose code the app gave", () => {
    show(<><PlayingCard card="QS" faceUp={false} /><PlayingCard faceUp={false} /></>);
    const [one, other] = document.querySelectorAll(".arx-card-face");
    expect(one?.outerHTML).toBe(other?.outerHTML);
  });
  it("what is no card is a place for one, as ever", () => {
    show(<><PlayingCard /><PlayingCard card="ZZ" faceUp={false} /></>);
    expect(document.querySelectorAll('[data-arx-is="none"]')).toHaveLength(2);
  });
});

it("words and values that an app gets apart from each other never meet wrongly", () => {
  // The value comes back at once, and its words only when somebody far away has answered
  let answer = (_: number) => {};
  function Remote(): ReactNode {
    const [at, setAt] = useState(0.5);
    const [words, setWords] = useState([{ value: 0.5, text: "80 ms" }]);
    answer = (value) => setWords([{ value, text: `${Math.round(value * 160)} ms` }]);
    return <Envelope label="Amp" stages={stagesOf({ place: at, steps: 100, timeSays: words })} onChange={(_, __, value) => setAt(value)} />;
  }
  const shown = show(<Remote />);
  shown.turn(2);
  expect(head()).toBe("Decay");
  shown.operate("amp-decay", { op: "nudge", delta: 1 });
  shown.again(<Remote />);
  fireEvent.keyDown(document.body, { key: "Shift" });
  answer(0.52); // For where it was on its way
  shown.again(<Remote />);
  expect(head()).toBe("Decay");
  answer(0.53);
  shown.again(<Remote />);
  expect(head()).toBe("Decay 85 ms");
});
