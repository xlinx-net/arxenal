import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Finger, StageCore } from "../src/index.ts";
import { camel } from "../scripts/generate.ts";
import { ListModel, wheelPitch } from "../src/components/choose.tsx";
import { Field } from "../src/core/field.ts";
import { App, type Entry, near, offersOf, type Operate, type Told, topOf } from "./entries.tsx";
import { backspace, drag, layOut, paste, place, write } from "./help.tsx";
import { folder } from "../scripts/where.ts";

interface Step {
  do?: {
    turn?: number;
    press?: true;
    back?: true;
    tap?: "beside";
    wait?: number;
    set?: { id: string; option: string; to: unknown; also?: Record<string, unknown> };
    add?: { to: string; entries: Entry[] };
    remove?: string;
    open?: Entry[];
    page?: Entry[];
    operate?: Operate;
    remember_key?: string;
    press_down?: true | { at: number };
    press_up?: true | { at: number };
    stall?: number;
    pull?: { id: string; to: number; stays?: boolean };
    rows?: { id: string; rows: number; rests: number };
    call?: { id: string; method: string; with: unknown[] };
    type?: string;
    backspace?: number;
    paste?: string;
    tab?: number;
    return?: true;
    drag?: { id: string; through: number[] };
    finger?: { id: string; stop: number; down: boolean };
    point?: { id: string; from: [number, number]; to?: [number, number]; stays?: true; mouse?: true };
    lift?: true;
    lost?: true;
    click?: { id: string; stop: number };
    slide_off?: { id: string; stop: number };
    way?: { id: string; from: number; to: number; over?: number[] };
    touch?: { id: string; finger: number; is: "down" | "move" | "up"; x?: number; y?: number; pressure?: number; speed?: number };
  };
  /** What the app does as soon as it is called in this step, inside of the first callback. */
  inside?: NonNullable<Step["do"]>;
  /** Whether anybody else could notice that something changed. */
  noticed?: boolean;
  led_to?: Record<string, unknown>;
  places?: Record<string, number>;
  refused?: Record<string, string>;
  gives?: string | boolean;
  focus: { id: string; stop: number; shown: boolean } | null;
  held: boolean;
  /** Whether anybody sees where the dial is. Only on a stage without one. */
  marked?: boolean;
  /** The field that a letter, or what is pasted, goes into, wherever the dial is (313). */
  into?: string;
  /** The parts that somebody else marked, by the ids of their components. */
  marks?: Record<string, { part: string; held: boolean }>;
  told?: Told[];
  another_key?: true;
  offers: Record<string, unknown>[];
  entered?: string;
}
interface Case {
  name: string;
  why: string;
  stage?: { dial_turns_only?: boolean; dial?: "none" };
  own_values?: true;
  options: Entry[];
  steps: Step[];
}
const { cases } = JSON.parse(readFileSync(join(folder, "cases/stage.json"), "utf8")) as { cases: Case[] };

/** Puts the page's own focus into this field, as a finger does: into the place that the dial is on, if it is there. */
function toField(app: App, id: string): void {
  const { stage } = app.shown;
  const now = stage.focused();
  const field = now?.id() === id ? now : app.find(id); // What a combo box opens is none of the app's own
  const all = [...(field.obj()?.querySelectorAll<HTMLInputElement>("input[type=text], input[type=search], input[type=password]") ?? [])];
  const own = stage.focused() === field ? all.find((one) => one === field.stopElement(stage.focusedStop())) ?? all.at(-1) : null;
  const input = own ?? all[0]; // Who comes to it begins at the first part
  if (input && document.activeElement !== input) {
    fireEvent.pointerDown(input);
    act(() => input.focus());
  }
}

/** To the next place of a keyboard, as a browser goes there. */
function tab(stage: StageCore): void {
  const all = [...(stage.root?.querySelectorAll<HTMLElement>("button, input, [tabindex]") ?? [])].filter((one) => one.tabIndex >= 0 && !one.matches(":disabled"));
  const at = all.indexOf(document.activeElement as HTMLElement);
  act(() => all[at + 1]?.focus());
}

/** Without what every note has that nobody gave another one. */
function plain(told: unknown): unknown {
  if (Array.isArray(told)) {
    return told.map(plain);
  }
  if (typeof told !== "object" || !told) {
    return told;
  }
  return Object.fromEntries(Object.entries(told).filter(([key, value]) => !(key === "velocity" && value === 100 && "at" in told)).map(([key, value]) => [key, plain(value)]));
}
const toldOf = (told: readonly Told[]): Told[] => told.map((one) => ({ ...one, with: one.with.map(plain) }));

const at = (when: true | { at: number } | undefined): number | undefined => (typeof when === "object" ? when.at : undefined);

/** Time goes by, and nothing runs meanwhile: the page is busy. */
function stall(ms: number): void {
  const until = performance.now() + ms;
  const now = vi.spyOn(performance, "now").mockImplementation(() => until);
  vi.runOnlyPendingTimers(); // What was due runs once, late
  now.mockRestore();
}

/** The finger that is down: what it came down on, and where it is. */
interface Down {
  id: string;
  on: Element;
  clientX: number;
  clientY: number;
  pointerId: number;
  pointerType?: string;
}
let down: Down | null = null;
/** What it is over once that is gone. */
const behind = (stage: StageCore): Element => stage.root?.querySelector(".arx-page-column") ?? (stage.root as Element);
/** It comes up, on whatever is there by now. A click comes in any case, as the worst that a browser could do. */
function lift(stage: StageCore): void {
  if (down) {
    const { on, id: _, ...at } = down;
    const there = on.isConnected ? on : behind(stage);
    down = null;
    fireEvent.pointerUp(there, { ...at, button: 0 });
    fireEvent.click(there, { ...at, button: 0, detail: 1 });
  }
}

/** Where the parts of a component are, as far as a finger goes by that, for one of this size. jsdom knows no places. */
function arrange(one: Element): { width: number; height: number } {
  const all = (selector: string) => [...one.querySelectorAll(selector)];
  const at = (selector: string, box: { x: number; y: number; width: number; height: number }) => all(selector).forEach((each) => place(each, box));
  const sized = (width: number, height: number) => {
    place(one, { width, height });
    return { width, height };
  };
  if (one.matches(".arx-pad")) {
    at(".arx-pad-surface", { x: 0, y: 40, width: 300, height: 300 });
    return sized(300, 340);
  }
  if (one.matches(".arx-order")) {
    const rows = all(".arx-order-row");
    rows.forEach((row, i) => place(row, { x: 0, y: 60 * i, width: 300, height: 60 }));
    return sized(300, 60 * rows.length);
  }
  if (one.matches(".arx-roll")) {
    at(".arx-roll-plot", { x: 34, y: 40, width: 332, height: 260 });
    return sized(400, 400);
  }
  if (one.matches(".arx-color")) {
    at(".arx-color-square", { x: 0, y: 0, width: 200, height: 200 });
    at("[data-row='0']", { x: 220, y: 0, width: 20, height: 200 });
    return sized(200, 200);
  }
  return sized(200, one.matches(".arx-hand") ? 120 : 200);
}
/** Whether something of it is there. One without `letsThrough` is all there. README.md of the catalogue, "In somebody else's scene". */
function isDrawn(one: Element, x: number, y: number): boolean {
  if (!one.hasAttribute("data-arx-through")) {
    return true;
  }
  const away = Math.hypot(x - 100, y - 100) / 100;
  return one.matches(".arx-dial") ? away >= 0.68 && away <= 1 : x > 40 && x < 160; // Two cards beside each other
}
/** A finger, or a mouse, on any place of a component. */
function point(app: App, { id, from, to, stays, mouse }: NonNullable<NonNullable<Step["do"]>["point"]>): void {
  const { stage } = app.shown;
  const one = app.find(id).obj() as Element;
  const { width, height } = arrange(one);
  const there = ([x, y]: readonly [number, number]) => ({ clientX: x * width, clientY: y * height });
  if (!down) {
    const first = there(from);
    const on = isDrawn(one, first.clientX, first.clientY) ? (one.querySelector(".arx-pad-surface") ?? one) : behind(stage);
    down = { id, on, ...first, pointerId: 1, ...(mouse ? { pointerType: "mouse" } : {}) };
    fireEvent.pointerDown(on, { ...first, pointerId: 1, button: 0, pointerType: down.pointerType });
  }
  const start = { x: down.clientX, y: down.clientY };
  const end = to && there(to);
  for (let i = 1; end && i <= 10; i++) {
    arrange(one); // What moved is somewhere else by now
    Object.assign(down, { clientX: start.x + ((end.clientX - start.x) * i) / 10, clientY: start.y + ((end.clientY - start.y) * i) / 10 });
    const { on, id: _, ...at } = down;
    fireEvent.pointerMove(on, { ...at, button: 0 });
  }
  if (!stays) {
    lift(stage);
  }
}

/** A finger that drags a slider or a slide to a share of its way, and may stay down. */
function pull(app: App, { id, to, stays = false }: { id: string; to: number; stays?: boolean }): void {
  const root = app.find(id).obj();
  const slide = root?.querySelector(".arx-slide");
  const [on, from, way] = slide ? [slide, 30, 280] : [root as Element, 0, 300];
  place(slide ?? root?.querySelector(".arx-track") ?? null, slide ? { width: 340, height: 60 } : { width: 300, height: 12 });
  const there = { clientX: from + way * to, clientY: 30, pointerId: 1 };
  if (!down) {
    drag(on, [[from, 30], [from + way * to, 30]], false);
  } else {
    fireEvent.pointerMove(on, { ...there, button: 0 });
  }
  down = { id, on, ...there };
  if (!stays) {
    lift(app.shown.stage);
  }
}

/** Does it, and gives what came of it. */
function perform(app: App, step: NonNullable<Step["do"]>, keys: Map<string, string>, into = ""): string | boolean | { gives: string; led_to?: unknown } | undefined {
  const { shown } = app;
  if (step.turn !== undefined) {
    shown.turn(step.turn);
  } else if (step.press) {
    shown.press();
  } else if (step.back) {
    return shown.back();
  } else if (step.tap) {
    act(() => shown.stage.tappedBeside());
  } else if (step.wait) {
    act(() => void vi.advanceTimersByTime(step.wait ?? 0));
  } else if (step.set) {
    app.set(step.set.id, step.set.option, step.set.to, step.set.also);
  } else if (step.add) {
    app.add(step.add.to, step.add.entries);
  } else if (step.remove) {
    app.remove(step.remove);
  } else if (step.open) {
    app.open(step.open);
  } else if (step.page) {
    app.page(step.page);
  } else if (step.operate) {
    return app.answer(step.operate, step.operate.key && (keys.get(step.operate.key) ?? "unknown"));
  } else if (step.press_down) {
    act(() => shown.stage.pressDown(at(step.press_down)));
  } else if (step.press_up) {
    act(() => shown.stage.pressUp(at(step.press_up)));
  } else if (step.stall) {
    stall(step.stall);
  } else if (step.pull) {
    pull(app, step.pull);
  } else if (step.rows) {
    const { id, rows, rests } = step.rows;
    const one = app.find(id);
    const pitch = one instanceof ListModel ? one.onStage.px(one.pitch()) : wheelPitch(one.onStage);
    const on = one.obj() as Element;
    drag(on, [[50, 200], [50, 200 - (rows * pitch) / 2], [50, 200 - rows * pitch]], false);
    act(() => void vi.advanceTimersByTime(rests));
    down = { id, on, clientX: 50, clientY: 200 - rows * pitch, pointerId: 1 };
    lift(shown.stage);
  } else if (step.call) {
    const { id, method, with: given } = step.call;
    act(() => (app.find(id) as unknown as Record<string, (...given: unknown[]) => void>)[camel(method)]?.(...given));
  } else if (step.type !== undefined || step.backspace || step.paste !== undefined) {
    toField(app, into);
    write(step.type ?? "");
    backspace(step.backspace ?? 0);
    if (step.paste !== undefined) {
      paste(step.paste);
    }
  } else if (step.tab) {
    for (let i = 0; i < step.tab; i++) {
      tab(shown.stage);
    }
  } else if (step.return) {
    if (!shown.stage.root?.contains(document.activeElement)) {
      act(() => shown.stage.focused()?.stopElement(shown.stage.focusedStop())?.focus()); // A keyboard is at something
    }
    const to = document.activeElement ?? document.body;
    fireEvent.keyDown(to, { key: "Enter" });
    fireEvent.keyUp(to, { key: "Enter" });
  } else if (step.drag) {
    const slide = app.find(step.drag.id).obj()?.querySelector(".arx-slide") ?? null;
    place(slide, { width: 340, height: 60 }); // Its handle goes 280 of that
    drag(slide as Element, [[30, 30], ...step.drag.through.map((share): [number, number] => [30 + 280 * share, 30])]);
  } else if (step.finger) {
    const { id, stop } = step.finger;
    const one = app.find(id);
    const on = one.stopElement(stop) as Element;
    const picker = one.obj()?.matches(".arx-color") ?? false; // What a tap sets there goes by its place
    const { width, height } = picker ? arrange(one.obj() as Element) : { width: 0, height: 0 };
    const at = { pointerId: 7, clientX: width / 2, clientY: height / 2 };
    if (step.finger.down) {
      down = { id, on, ...at };
      fireEvent.pointerDown(on, { ...at, button: 0 });
    } else {
      down = { id, on, ...at };
      lift(shown.stage);
    }
  } else if (step.point) {
    point(app, step.point);
  } else if (step.lift) {
    lift(shown.stage);
  } else if (step.lost) {
    if (down) {
      const { on, id: _, ...at } = down;
      down = null;
      fireEvent.pointerCancel(on, at);
    }
  } else if (step.click) {
    fireEvent.click(app.find(step.click.id).stopElement(step.click.stop) ?? document.createElement("i"), { detail: 0 }); // One that isn't there any more is clicked by nobody
  } else if (step.slide_off) {
    const { id, stop } = step.slide_off;
    const on = app.find(id).stopElement(stop) as Element;
    const at = { pointerId: 7, button: 0, clientX: 10, clientY: 10, bubbles: true };
    fireEvent.pointerDown(on, at);
    fireEvent.pointerMove(on, { ...at, clientY: -20 });
    fireEvent.pointerUp(on.parentElement as Element, { ...at, clientY: -40 });
    fireEvent.click(on.parentElement as Element, { ...at, clientY: -40, detail: 1 }); // A browser clicks what both are in
  } else if (step.way) {
    const { id, from, to, over = [] } = step.way;
    const places = [from, ...over, to];
    const root = app.find(id).obj() as Element;
    place(root.querySelector(".arx-track"), { x: 0, y: 0, width: 12, height: 240 }); // As long as a fader is: where a drag begins is a matter of pixels
    drag(root, [[6, 240 - 240 * from], ...places.slice(1).flatMap((end, leg) => Array.from({ length: 10 }, (_, i): [number, number] => [6, 240 - 240 * ((places[leg] ?? 0) + ((end - (places[leg] ?? 0)) * (i + 1)) / 10)]))]);
  } else if (step.touch) {
    const { id, finger, is, x = 0, y = 0, pressure = null, speed = null } = step.touch;
    const one = app.find(id) as unknown as Touched;
    act(() => (is === "up" ? one.fingerUp(finger, speed) : is === "down" ? one.fingerDown({ id: finger, x, y, pressure, speed }) : one.fingerMove({ id: finger, x, y, pressure, speed })));
  } else if (step.remember_key) {
    keys.set(step.remember_key, topOf(shown.stage)?.key ?? "");
  } else {
    throw new Error(`Can't do ${JSON.stringify(step)}`);
  }
}

/** What takes several fingers. */
interface Touched {
  fingerDown: (finger: Finger) => void;
  fingerMove: (finger: Finger) => void;
  fingerUp: (finger: number, speed: number | null) => void;
}
/** Shares and bends depend on whole pixels there: README.md, "The rules of the stage as sequences". What isn't known is left out. */
const coarse: Record<string, number> = { x: 0.02, y: 0.02, slide: 0.02, bend: 0.05 };
function touchesOf(told: readonly Told[], wanted: readonly Told[]): Told[] {
  return told.map((one, i) => ({
    ...one,
    with: one.with.map((given, k) => {
      if (typeof given !== "object" || !given || !("finger" in given)) {
        return given;
      }
      const other = (wanted[i]?.with[k] ?? {}) as Record<string, unknown>;
      return Object.fromEntries(
        Object.entries(given)
          .filter(([key, value]) => value !== null && !(key === "note" && value === -1))
          .map(([key, value]) => [key, typeof value === "number" && Math.abs(value - Number(other[key])) <= (coarse[key] ?? 0) ? other[key] : value]),
      );
    }),
  }));
}

/** What is seen of a roll after a finger moved it goes by how wide its notes are drawn: a quarter of a beat beside it is the same. */
function roughly(told: Told, wanted: Told | undefined): Told {
  return told.call !== "on_view" ? told : { ...told, with: told.with.map((one, i) => (Math.abs(Number(one) - Number(wanted?.with[i])) <= 0.25 ? wanted?.with[i] : one)) };
}

describe("the stage does what the catalogue's cases say", () => {
  let forget: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    forget = layOut();
    down = null;
  });
  afterEach(() => {
    vi.useRealTimers();
    forget();
  });

  it.each(cases.map((one) => [one.name, one] as const))("%s", (_, one) => {
    const app = new App(one.options, { keyboard: one.steps.some((step) => step.do?.finger) && !one.steps.some((step) => step.do?.type) ? "arx" : "platform", dialTurnsOnly: one.stage?.dial_turns_only ?? false, dial: one.stage?.dial ?? null, motion: "none" }, one.own_values);
    const { stage } = app.shown;
    const keys = new Map<string, string>();
    let before: string | undefined;
    let byTab = false;
    const chosen = new Set(one.steps.flatMap((step) => step.offers.filter((offer) => "chosen" in offer).map((offer) => offer.id)));
    for (const [i, step] of one.steps.entries()) {
      app.told = [];
      const { inside, noticed } = step;
      app.meanwhile = inside ? () => void perform(app, inside, keys) : null;
      const seq = stage.registry.seq;
      const done = step.do && perform(app, step.do, keys, step.into);
      const gave = typeof done === "object" ? done : done === undefined ? {} : { gives: done };
      const knobs = app.knobs();
      const focused = stage.focused();
      const top = topOf(stage);
      const now = {
        focus: focused && { id: focused.id(), stop: stage.focusedStop(), shown: stage.showsFocus() },
        held: stage.held(),
        ...(step.marked === undefined ? {} : { marked: focused !== null && stage.marks() }),
        ...(Object.keys(app.marks()).length ? { marks: app.marks() } : {}),
        told: touchesOf(toldOf(app.told), step.told ?? []),
        ...(Object.keys(knobs).length ? { places: knobs } : {}),
        ...(Object.keys(app.refused()).length ? { refused: app.refused() } : {}),
        offers: offersOf(stage, chosen),
        ...(top?.focused ? { entered: top.focused } : {}),
        ...gave,
        ...(before !== undefined && before !== top?.key ? { another_key: true } : {}),
      };
      before = top?.key;
      const { do: doing, inside: _, noticed: __, into: ___, ...rest } = step;
      if (noticed !== undefined) {
        expect(stage.registry.seq !== seq, `step ${i}: somebody else notices`).toBe(noticed);
      }
      const wanted = { told: [], ...rest };
      byTab = Boolean(doing?.tab || (byTab && doing?.finger?.down)) && focused instanceof Field;
      if (byTab) {
        now.held &&= wanted.held; // Tab holds what it comes to here, so that the arrows change it: README.md, "The dial and the keys". What comes next is the same
      }
      if (doing?.pull || doing?.point) {
        // Of what is told on its way only the last of each counts
        const last = (all: Told[]) => all.filter((told, i) => !all.slice(i + 1).some((other) => other.id === told.id && other.call === told.call));
        [now.told, wanted.told] = [last(now.told), last(wanted.told)].map((all, _, [, other]) => all.map((told, k) => roughly(told, other?.[k]))) as [Told[], Told[]];
      }
      expect(near(now, wanted), `step ${i}: ${JSON.stringify(doing)}. ${one.why}`).toEqual(wanted);
    }
  });
});
