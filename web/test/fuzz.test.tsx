// Every component with callbacks that do what an app may do at any moment, and hands that do anything, by a seed (101). As ../../lvgl/test/fuzz.cpp does it for the
// original. Nothing may be thrown or written to the console, what is gone may tell nobody anything, and after each step the stage has to agree with itself.
//   FUZZ_SEED=7 FUZZ_STEPS=400 pnpm vitest run test/fuzz.test.tsx -t 'slider$'
import { act, fireEvent } from "@testing-library/react";
import { createElement, type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { camel, catalogue, type Component } from "../scripts/generate.ts";
import { Button, Card, Dialog, Fader, type Handle, type Operation, Page, Sheet, type SkinId, skinIds, SlideToConfirm, type StageCore, Text, Toast } from "../src/index.ts";
import { Control } from "../src/core/control.ts";
import { componentOf, filled } from "./entries.tsx";
import { layOut, show, type Shown } from "./help.tsx";

const SEEDS = process.env.FUZZ_SEED ? [Number(process.env.FUZZ_SEED)] : [1, 2, 3];
const STEPS = Number(process.env.FUZZ_STEPS ?? 60);

/** Numbers by a seed (mulberry32), so that what fails once fails again. */
function dice(seed: number): (sides: number) => number {
  let state = seed >>> 0;
  return (sides) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % sides;
  };
}

type Says = { gone: boolean; disabled: boolean; hidden: boolean; open: "" | "dialog" | "sheet" | "toast"; label: string; skin: SkinId; around: boolean };
const quiet: Says = { gone: false, disabled: false, hidden: false, open: "", label: "Some", skin: "graphite", around: false };

class Trial {
  readonly log: string[] = [];
  readonly #roll: (sides: number) => number;
  readonly #one: Component;
  shown!: Shown;
  say: (more: Partial<Says>) => void = () => {};
  #deep = 0;
  /** The component is drawn. A callback from one that isn't is a fault. */
  isThere = false;

  constructor(one: Component, seed: number) {
    this.#one = one;
    this.#roll = dice(seed);
  }
  get stage(): StageCore {
    return this.shown.stage;
  }
  #any(): Control | undefined {
    const all = this.stage.registry.list().flatMap(() => []) as Control[];
    const found = this.#controls.filter((one) => one.onStage.has(one));
    return [...all, ...found][this.#roll(Math.max(1, found.length))];
  }
  readonly #controls: Control[] = [];
  keep = (one: Handle | null): void => {
    if (one instanceof Control) {
      this.#controls.push(one);
    }
  };

  /** What the component is in: what becomes of that becomes of it (148). */
  #card: Handle | null = null;
  keepCard = (one: Handle | null): void => {
    this.#card = one ?? this.#card;
  };

  /** What an app does inside of a callback. */
  evil(from: string): void {
    this.log.push(`${from} calls`);
    if (this.#deep > 2) {
      return;
    }
    this.#deep++;
    const what = this.#roll(24);
    const { stage } = this;
    this.log.push(`  it does ${what}`);
    try {
      switch (what) {
        case 0: return this.say({ gone: true });
        case 1: return this.say({ disabled: true });
        case 2: return this.say({ hidden: true });
        case 3: return this.say({ open: "dialog" });
        case 4: return this.say({ open: "sheet" });
        case 5: return this.say({ open: "toast" });
        case 6: return this.say({ open: "" });
        case 7: return this.say({ around: true });
        case 8: return this.say({ label: this.#roll(2) ? "Another" : "" });
        case 9: return this.say({ skin: skinIds[this.#roll(skinIds.length)] ?? "ink" });
        case 10: return this.#any()?.setEnabled(this.#roll(2) === 1);
        case 11: return this.#any()?.setHidden(this.#roll(2) === 1);
        case 12: return this.#any()?.remove();
        case 13: return stage.newPage();
        case 14: return stage.letGo();
        case 15: return stage.press();
        case 16: return void stage.turn(this.#roll(5) - 2);
        case 17: return void stage.back();
        case 18: {
          const one = this.#any();
          return one && void stage.focus(one, 0, true);
        }
        case 19: return this.#any()?.setLabel("Yet another");
        case 20: return this.say(quiet);
        case 21: return this.#card?.setEnabled(this.#roll(2) === 1);
        case 22: return this.#card?.setHidden(this.#roll(3) === 0);
        case 23: return this.#any()?.setPartNames(["attack", "x", "y", "low", "tempo", "hour", "second", "hue", "red", "monday", "on"].slice(this.#roll(9)).map((part) => ({ part, name: this.#roll(2) ? "Halten" : "", letter: this.#roll(2) ? "H" : "" })));
        default: return;
      }
    } finally {
      this.#deep--;
    }
  }

  #element(): Element {
    const all = [...document.querySelectorAll(".arx-stage button, .arx-stage input, .arx-stage [data-arx-own], .arx-stage [data-arx-stop], .arx-stage span")];
    return all[this.#roll(Math.max(1, all.length))] ?? document.body;
  }
  #finger = { pointerId: 1, button: 0, clientX: 0, clientY: 0, on: document.body as Element };
  /** What a hand, another program, the app or time does. */
  step(): void {
    const { stage } = this;
    const what = this.#roll(20);
    this.log.push(`step ${what}`);
    switch (what) {
      case 0: case 1: return void act(() => void stage.turn(this.#roll(9) - 4));
      case 2: case 3: return act(() => stage.press());
      case 4: return act(() => stage.pressDown(this.#roll(3000)));
      case 5: return act(() => stage.pressUp(this.#roll(9000)));
      case 6: return void act(() => void stage.back());
      case 7: case 8: {
        this.#finger = { pointerId: 1 + this.#roll(2), button: 0, clientX: this.#roll(300), clientY: this.#roll(300), on: this.#element() };
        return void fireEvent.pointerDown(this.#finger.on, this.#finger);
      }
      case 9: case 10: {
        Object.assign(this.#finger, { clientX: this.#roll(300), clientY: this.#roll(300) });
        return void fireEvent.pointerMove(this.#finger.on, this.#finger);
      }
      case 11: case 12: {
        fireEvent.pointerUp(this.#finger.on, this.#finger);
        return void (this.#finger.on.isConnected && fireEvent.click(this.#finger.on, { ...this.#finger, detail: 1 }));
      }
      case 13: return void fireEvent.pointerCancel(this.#finger.on, this.#finger);
      case 14: return void fireEvent.click(this.#element(), { detail: 0 });
      case 15: {
        const on = document.activeElement ?? document.body;
        const key = ["Enter", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Escape", "Tab", "1", "a", "Backspace"][this.#roll(11)] ?? "Enter";
        fireEvent.keyDown(on, { key, repeat: this.#roll(4) === 0 });
        return void (this.#roll(2) && fireEvent.keyUp(document.activeElement ?? on, { key }));
      }
      case 16: {
        const all = stage.registry.list();
        const one = all[this.#roll(Math.max(1, all.length))];
        const operations: Operation[] = [
          { op: "invoke" }, { op: "set", value: this.#roll(200) - 50 }, { op: "flip", on: this.#roll(2) === 1 }, { op: "nudge", delta: this.#roll(9) - 4 }, { op: "move", delta: this.#roll(5) - 2 }, { op: "select" },
          { op: "focus", index: this.#roll(4) }, { op: "blur" }, { op: "confirm" }, { op: "set", value: Number.NaN }, { op: "set", option: "x" }, { op: "invoke", option: "a" },
        ];
        const key = stage.registry.document().contexts.at(-1)?.key;
        return void (one && act(() => void stage.operate(one.id, operations[this.#roll(operations.length)] ?? { op: "invoke" }, this.#roll(2) ? key : undefined)));
      }
      case 17: return act(() => void vi.advanceTimersByTime(this.#roll(10) ? 300 : 9000));
      case 18: return act(() => this.element()?.focus());
      default: return act(() => this.say(this.#roll(2) ? quiet : { disabled: this.#roll(2) === 1, hidden: this.#roll(3) === 0, open: "" }));
    }
  }
  element(): HTMLElement | undefined {
    const on = this.#element();
    return on instanceof HTMLElement ? on : undefined;
  }

  App = (): ReactNode => {
    const [is, setIs] = useState<Says>(quiet);
    this.say = (more) => setIs((now) => ({ ...now, ...more }));
    this.isThere = !is.gone && !is.around;
    const props: Record<string, unknown> = filled(this.#one);
    for (const option of this.#one.options) {
      if (option.type === "callback" && !option.returns) {
        props[camel(option.name)] = (...given: unknown[]) => {
          // Closing is what makes it go. And a note, a touch or a hold that the app was told of ends, but none begins (118)
          const ends = option.name === "on_end" || (/^on_(note|hold)$/.test(option.name) && given.at(-2) === false);
          if (!this.isThere && !/^on_(closed|close)$/.test(option.name) && !ends) {
            throw new Error(`${option.name} from what is gone`);
          }
          this.evil(option.name);
        };
      }
    }
    if ("label" in props) {
      props.label = is.label;
    }
    return is.around ? null : (
      <>
        <Fader label="Bend" min={-100} sprung onChange={() => this.evil("the spring")} ref={this.keep} />
        <Card title="Around it" ref={this.keepCard}>{!is.gone && createElement(componentOf(this.#one.name), { ...props, disabled: is.disabled, hidden: is.hidden, ref: this.keep } as Record<string, unknown>, ...(this.#one.name === "carousel" ? [] : [createElement(Text, { key: "in", text: "Inside" })]))}</Card>
        <Button label="Next" onPress={() => this.evil("next")} ref={this.keep} />
        {is.open === "dialog" && <Dialog title="Sure?" buttons={[{ label: "No", onPress: () => this.evil("no") }, { label: "Yes", onPress: () => this.evil("yes") }]} onClosed={() => this.say({ open: "" })} />}
        {is.open === "sheet" && (
          <Sheet title="More" onClosed={() => this.say({ open: "" })}>
            <SlideToConfirm label="Power off" onConfirm={() => this.evil("the slide")} />
          </Sheet>
        )}
        {is.open === "toast" && <Toast text="Done" action="Undo" onAction={() => this.evil("undo")} onClosed={() => this.say({ open: "" })} ms={400} />}
      </>
    );
  };

  /** What a stage says of itself is so. */
  agrees(): void {
    const { stage } = this;
    const list = stage.registry.list();
    const ids = list.map((one) => one.id);
    expect(new Set(ids).size, `ids: ${ids}`).toBe(ids.length);
    expect(list.every((one) => one.label !== "" && one.id.length <= 64)).toBe(true);
    const focused = stage.focused();
    expect(focused === null || stage.has(focused), "the dial is on what is there").toBe(true);
    if (stage.held()) {
      expect(focused?.usable(), "what is held can be used").toBe(true);
    }
    const hand = stage.handOn();
    expect(hand === null || hand.usable(), "what a hand has can be used").toBe(true);
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity|\[object/);
    JSON.stringify(stage.registry);
  }
}

describe("callbacks that do anything, and hands that do", () => {
  const complaints: unknown[] = [];
  const caught = (event: ErrorEvent) => void complaints.push(event.error ?? event.message);
  let forget: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    forget = layOut();
    complaints.length = 0;
    vi.spyOn(console, "error").mockImplementation((...all: unknown[]) => void complaints.push(all.map(String).join(" ").slice(0, 300)));
    window.addEventListener("error", caught);
  });
  afterEach(() => {
    window.removeEventListener("error", caught);
    vi.restoreAllMocks();
    forget();
    vi.useRealTimers();
  });

  const all = catalogue.components.filter((one) => !one.options.some((option) => option.type === "component"));
  it.each(all.map((one) => [one.name, one] as const))("%s", (name, one) => {
    for (const seed of SEEDS) {
      const trial = new Trial(one, seed * 7919 + name.length * 31 + (name.codePointAt(0) ?? 0));
      const about = () => `seed ${seed}:\n${trial.log.slice(-14).join("\n")}\n${complaints.map(String).join("\n")}`;
      const within = createElement(trial.App);
      trial.shown = show(one.over ? within : <Page>{within}</Page>);
      for (let i = 0; i < STEPS; i++) {
        try {
          trial.step();
          expect(complaints, about()).toEqual([]);
          trial.agrees();
        } catch (error) {
          throw new Error(`${(error as Error).message}\n${about()}`, { cause: error });
        }
      }
      trial.isThere = false;
      act(() => trial.shown.unmount());
      expect(complaints, about()).toEqual([]);
    }
  });
});
