import { act, fireEvent, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, type Mock } from "vitest";
import { type Affordance, type Operation, type Result, Stage, type StageCore, type StageProps } from "../src/index.ts";

export interface Shown {
  stage: StageCore;
  /** The dial. */
  turn: (steps?: number) => void;
  press: () => void;
  back: () => boolean;
  operate: (id: string, operation: Operation, key?: string) => Result;
  offered: (id: string) => Affordance;
  ids: () => string[];
  again: (ui: ReactNode, props?: StageProps) => void;
  unmount: () => void;
}

/** Puts something on a round stage without motion, as most devices of the kit have. */
export function show(ui: ReactNode, props: StageProps = {}): Shown {
  let stage: StageCore | null = null;
  const all = (inside: ReactNode, more: StageProps) => (
    <Stage
      width={466}
      height={466}
      round
      {...more}
      ref={(core) => {
        stage = core ?? stage;
      }}
    >
      {inside}
    </Stage>
  );
  const { rerender, unmount } = render(all(ui, props));
  if (!stage) {
    throw new Error("No stage");
  }
  const core: StageCore = stage;
  const now = <T,>(what: () => T): T => {
    let result: { got: T } | null = null;
    act(() => {
      result = { got: what() };
    });
    return (result as unknown as { got: T }).got;
  };
  return {
    stage: core,
    turn: (steps = 1) => void now(() => core.turn(steps)),
    press: () => now(() => core.press()),
    back: () => now(() => core.back()),
    operate: (id, operation, key) => now(() => core.registry.operate(id, operation, key)),
    offered: (id) => {
      const one = core.registry.list().find((other) => other.id === id);
      if (!one) {
        throw new Error(`${id} isn't offered: ${core.registry.list().map((other) => other.id)}`);
      }
      return one;
    },
    ids: () => core.registry.list().map((one) => one.id),
    again: (inside, more = props) => rerender(all(inside, more)),
    unmount,
  };
}

/** Says where an element is, which jsdom doesn't know. */
export function place(element: Element | null, box: { x?: number; y?: number; width: number; height: number }): void {
  if (!element) {
    throw new Error("Nothing to place");
  }
  const { x = 0, y = 0, width, height } = box;
  element.getBoundingClientRect = () => new DOMRect(x, y, width, height);
}

export const query = (selector: string): HTMLElement => {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) {
    throw new Error(`No ${selector}`);
  }
  return found;
};

/** A finger that goes through these points. */
export function drag(element: Element, points: [number, number][], up = true): void {
  const at = ([clientX, clientY]: [number, number]) => ({ clientX, clientY, pointerId: 1, button: 0 });
  const [first, ...rest] = points;
  if (!first) {
    return;
  }
  fireEvent.pointerDown(element, at(first));
  for (const point of rest) {
    fireEvent.pointerMove(element, at(point));
  }
  if (up) {
    const last = points.at(-1) ?? first;
    fireEvent.pointerUp(element, at(last));
    fireEvent.click(element, { ...at(last), detail: 1 }); // As browsers do
  }
}

export const tap = (element: Element, x = 0, y = 0): void => {
  const at = { clientX: x, clientY: y, pointerId: 1, button: 0 };
  fireEvent.pointerDown(element, at);
  fireEvent.pointerUp(element, at);
  fireEvent.click(element, { ...at, detail: 1 });
};

/** As a browser does for each letter of a real keyboard. */
export function write(text: string): void {
  for (const letter of text) {
    const to = document.activeElement as HTMLInputElement;
    if (!fireEvent.keyDown(to, { key: letter }) || !to.matches("input:not([type=range]), textarea")) {
      continue; // The page took it, or there is nothing here to type into
    }
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    const [from, until] = [to.selectionStart ?? to.value.length, to.selectionEnd ?? to.value.length];
    setter?.call(to, to.value.slice(0, from) + letter + to.value.slice(until));
    to.setSelectionRange(from + 1, from + 1);
    fireEvent(to, new InputEvent("input", { bubbles: true, data: letter, inputType: "insertText" }));
  }
}

/** Backspace as a browser does it: the key, and then what it takes away, unless the page did that itself. */
export function backspace(times = 1): void {
  for (let i = 0; i < times; i++) {
    const to = document.activeElement as HTMLInputElement;
    if (fireEvent.keyDown(to, { key: "Backspace" }) && to.value) {
      const at = to.selectionStart ?? to.value.length;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(to, to.value.slice(0, Math.max(0, at - 1)) + to.value.slice(at));
      to.setSelectionRange(Math.max(0, at - 1), Math.max(0, at - 1));
      fireEvent(to, new InputEvent("input", { bubbles: true, inputType: "deleteContentBackward" }));
    }
  }
}
export const paste = (text: string): void => void fireEvent.paste(document.activeElement ?? document.body, { clipboardData: { getData: () => text } });

/**
 * How large texts that scroll are, which jsdom doesn't know: as in the original, about so many letters in a line and so many lines in view.
 * Gives how to forget it again.
 */
export function layOut({ letters = 34, lines = 4, high = 28 } = {}): () => void {
  const own = (name: "clientHeight" | "scrollHeight") => Object.getOwnPropertyDescriptor(Element.prototype, name);
  const before = { clientHeight: own("clientHeight"), scrollHeight: own("scrollHeight") };
  const scrolls = (one: Element) => one.matches(".arx-read-text, .arx-code pre");
  const linesOf = (one: Element) => (one.textContent ?? "").split("\n").reduce((all, line) => all + Math.max(1, Math.ceil(line.length / letters)), 0);
  Object.defineProperty(Element.prototype, "scrollHeight", { configurable: true, get(this: Element) { return scrolls(this) ? high * linesOf(this) : 0; } });
  Object.defineProperty(Element.prototype, "clientHeight", { configurable: true, get(this: Element) { return scrolls(this) ? high * Math.min(lines, linesOf(this)) : 0; } });
  return () => {
    for (const [name, one] of Object.entries(before)) {
      if (one) {
        Object.defineProperty(Element.prototype, name, one);
      }
    }
  };
}

/** What a callback that says something is told last: who did it. */
export const by: unknown = expect.stringMatching(/^(hand|program)$/);
/** What a callback was told, without that. */
export const toldTo = (told: Mock): unknown[][] => told.mock.calls.map(withoutBy);
export const lastTo = (told: Mock): unknown[] => withoutBy((told.mock.lastCall as unknown[] | undefined) ?? []);
function withoutBy(given: unknown[]): unknown[] {
  return given.at(-1) === "hand" || given.at(-1) === "program" ? given.slice(0, -1) : given;
}
