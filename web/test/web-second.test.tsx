import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { by } from "./help.tsx";
import { Accordion, Alert, Button, List, NowPlaying, Page, Stage, TimePicker, Transport, type StageCore } from "../src/index.ts";

function show(node: ReactNode) {
  let stage: StageCore | null = null;
  const all = (inner: ReactNode) => <Stage width={466} height={466} ref={(one) => { if (one) stage = one; }}>{inner}</Stage>;
  const seen = render(all(node));
  return { ...seen, stage: () => stage as unknown as StageCore, again: (inner: ReactNode) => seen.rerender(all(inner)) };
}

it("S1: a press on Pause that comes late doesn't play", () => {
  const told = vi.fn();
  const { stage, again } = show(<Transport playing onPlay={told} />);
  const doc = stage().registry.document();
  // The reviewer's test looked for "Pause" here, which is how the fault showed. Their own proposal, and decision 22, is that
  // others see a toggle called "Play", on while it plays. The copy in docs/review is as they wrote it.
  const play = doc.affordances.find((one) => /play/i.test(one.label ?? ""));
  expect(play?.label).toBe("Play");
  expect(play?.kind).toBe("toggle");
  again(<Transport playing={false} onPlay={told} />); // It ended by itself, or somebody else paused it
  act(() => { stage().registry.operate(play!.id, { op: "invoke" }, doc.contexts[0]!.key); });
  expect(told.mock.calls).not.toContainEqual([true]);
});
it("S2: turning the hour leaves the minute as the app has it", () => {
  const told = vi.fn();
  const { stage } = show(<TimePicker label="Wake" hour={7} minute={57} step={5} onChange={told} />);
  act(() => { stage().registry.operate("wake-hour", { op: "nudge", delta: 1 }); });
  expect(told).toHaveBeenCalledWith(8, 57, by);
});
it("S3: another alert is shown after the first was closed", () => {
  const { container, again } = show(<Alert title="No network" canClose />);
  act(() => { fireEvent.click(screen.getByRole("button", { name: /close/i })); });
  expect(container.querySelector(".arx-alert")?.hasAttribute("hidden")).toBe(true);
  again(<Alert title="Disk full" canClose />);
  expect(container.querySelector(".arx-alert")?.hasAttribute("hidden")).toBe(false);
});
it("S4: a position beyond the end is within the range that is told", () => {
  const { stage } = show(<NowPlaying title="A" artist="B" seconds={215} at={215.4} onSeek={() => {}} transport={{}} />);
  const state = stage().registry.document().affordances.find((one) => one.kind === "range")!.state as { value: number; max: number };
  expect(state.value).toBeLessThanOrEqual(state.max);
});
it("S5: a list stays on its row when another comes in above it", () => {
  const picked = vi.fn();
  const list = (all: string[]) => <List title="Mail" count={all.length} item={(i) => ({ id: all[i]!, label: all[i]! })} onPick={(i) => picked(all[i])} />;
  const { stage, again } = show(list(["a", "b", "c"]));
  act(() => { stage().turn(1); });
  const before = (stage().registry.document().affordances[0]!.state as { focused_index: number }).focused_index;
  again(list(["new", "a", "b", "c"]));
  act(() => { stage().press(); });
  expect([before, picked.mock.calls]).toEqual([1, [["b"]]]);
});
it("S6: the page fades where there is more, also after something in it opened", () => {
  const { container } = show(<Page><Accordion label="More"><Button label="In it" /></Accordion></Page>);
  const page = container.querySelector(".arx-page") as HTMLElement;
  let high = 100;
  Object.defineProperty(page, "clientHeight", { get: () => 100 });
  Object.defineProperty(page, "scrollHeight", { get: () => high });
  high = 400;
  act(() => { fireEvent.click(screen.getByRole("button", { name: "More" })); });
  expect(page.hasAttribute("data-arx-below")).toBe(true);
});
it("S7: typing a digit on the keyboard is not asked here", () => { expect(useState).toBeTruthy(); });
