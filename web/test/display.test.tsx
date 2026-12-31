import { act, fireEvent, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Alert, Avatar, type AvatarHandle, Badge, type BadgeHandle, Breadcrumb, Button, Card, type CardHandle, Divider, Empty, Row, type RowHandle, Section,
  type SectionHandle, Steps, type StepsHandle, Table, type TableHandle, Text, type TextHandle, Timeline, type TimelineHandle,
} from "../src/index.ts";
import { by, query, show, toldTo } from "./help.tsx";

describe("card", () => {
  it("is a button only with on_press, and not for clicks on what is in it", () => {
    const [press, inside] = [vi.fn(), vi.fn()];
    const ref = createRef<CardHandle>();
    const shown = show(
      <Card title="Kitchen" onPress={press} ref={ref}>
        <Button label="Light" onPress={inside} />
      </Card>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Light" }));
    expect([press.mock.calls.length, inside.mock.calls.length]).toEqual([0, 1]);
    fireEvent.click(screen.getByRole("button", { name: "Kitchen" }));
    shown.press();
    shown.operate("kitchen", { op: "invoke" });
    expect(press).toHaveBeenCalledTimes(3);
    expect(shown.operate("kitchen", { op: "flip", on: true })).toBe("unsupported");
    act(() => ref.current?.setText("Two lights"));
    expect(query(".arx-card").textContent).toContain("Two lights");
    expect(ref.current?.content()?.textContent).toBe("Light");
    shown.again(<Card title="Kitchen" ref={ref} />);
    expect(shown.ids()).toEqual([]);
  });
});

describe("row", () => {
  it.each([
    ["switch", "switch"],
    ["check", "checkbox"],
  ] as const)("with a %s is switched", (trailing, role) => {
    const change = vi.fn();
    const ref = createRef<RowHandle>();
    const shown = show(<Row label="Porch" trailing={trailing} onChange={change} ref={ref} />);
    fireEvent.click(screen.getByRole(role));
    shown.press();
    shown.operate("porch", { op: "flip", on: true });
    expect(toldTo(change).flat()).toEqual([true, false, true]);
    shown.operate("porch", { op: "set", value: true });
    expect(change).toHaveBeenCalledTimes(3);
    act(() => ref.current?.setOn(false));
    expect(ref.current?.on()).toBe(false);
    expect(change).toHaveBeenCalledTimes(3);
  });

  it("is pressed with on_press, and otherwise only shows", () => {
    const press = vi.fn();
    const ref = createRef<RowHandle>();
    const shown = show(<Row label="Wi-Fi" trailing="chevron" onPress={press} ref={ref} />);
    fireEvent.click(screen.getByRole("button"));
    shown.press();
    shown.operate("wi-fi", { op: "invoke" });
    expect(press).toHaveBeenCalledTimes(3);
    act(() => {
      ref.current?.setValue("Attic");
      ref.current?.setDetail("Connected");
    });
    expect(query(".arx-row").textContent).toBe("Wi-FiConnectedAttic");
    shown.again(<Row label="Wi-Fi" ref={ref} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(shown.ids()).toEqual([]);
  });
});

describe("alert", () => {
  it("is closed by its cross, the dial or others, and then takes no room", () => {
    for (const close of [
      () => fireEvent.click(screen.getByRole("button", { name: "Close Rain" })),
      (shown: ReturnType<typeof show>) => {
        shown.turn();
        shown.press();
      },
      (shown: ReturnType<typeof show>) => shown.operate("close-rain", { op: "invoke" }),
    ]) {
      const closed = vi.fn();
      const shown = show(<Alert title="Rain" canClose onClose={closed} />);
      close(shown);
      expect(closed).toHaveBeenCalledOnce();
      expect(query(".arx-alert").hidden).toBe(true);
      expect(shown.ids()).toEqual([]);
      shown.unmount();
    }
  });
});

describe("breadcrumb", () => {
  it("leads back to its earlier parts, and the last one is here", () => {
    const choose = vi.fn();
    const shown = show(<Breadcrumb label="Where" path={[{ label: "Home", icon: "home" }, { label: "Music" }, { label: "Jazz" }]} onChange={choose} />);
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(query("[aria-current=page]").textContent).toBe("Jazz");
    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(choose).toHaveBeenLastCalledWith(0, by);
    shown.turn(5);
    shown.press();
    expect(choose).toHaveBeenLastCalledWith(1, by);
    expect(shown.offered("where")).toMatchObject({ total: 3 });
    shown.operate("where", { op: "select", option: "home" });
    expect(choose).toHaveBeenCalledTimes(3);
  });
});

describe("what only shows", () => {
  it("changes when it is told to", () => {
    const refs = {
      badge: createRef<BadgeHandle>(),
      avatar: createRef<AvatarHandle>(),
      section: createRef<SectionHandle>(),
      text: createRef<TextHandle>(),
      timeline: createRef<TimelineHandle>(),
      steps: createRef<StepsHandle>(),
      table: createRef<TableHandle>(),
    };
    const shown = show(
      <>
        <Badge text="3" ref={refs.badge} />
        <Avatar name="ada king byron" ref={refs.avatar} />
        <Section label="Home" ref={refs.section} />
        <Divider label="or" />
        <Text text="Rain" ref={refs.text} />
        <Empty icon="bell" title="All quiet" text="Nothing yet" />
        <Timeline moments={[{ title: "Ordered" }]} ref={refs.timeline} />
        <Steps steps={["A", "B"]} ref={refs.steps} />
        <Table head={["City"]} rows={[["Oslo"]]} align={["right"]} ref={refs.table} />
      </>,
    );
    expect(query(".arx-avatar").textContent).toBe("AK");
    act(() => {
      refs.badge.current?.setText("");
      refs.avatar.current?.setPicture("cat.png");
      refs.avatar.current?.setDot(true);
      refs.section.current?.setValue("4 devices");
      refs.text.current?.setText("Sun");
      refs.text.current?.setMaxLines(2);
      refs.timeline.current?.set([{ title: "Ordered" }, { title: "Here", done: false }]);
      refs.steps.current?.set(7);
      refs.table.current?.setRows([["Rome"], ["Bern"]]);
    });
    expect(document.querySelector(".arx-badge-dot")).toBeTruthy();
    expect(query(".arx-avatar img").getAttribute("src")).toBe("cat.png");
    expect(document.querySelector(".arx-avatar-dot")).toBeTruthy();
    expect(query(".arx-section").textContent).toBe("Home4 devices");
    expect(screen.getByRole("separator").textContent).toBe("or");
    expect(query(".arx-text").textContent).toBe("Sun");
    expect(refs.text.current?.lines()).toBe(0); // jsdom has no lines
    expect(query(".arx-empty").textContent).toBe("All quietNothing yet");
    expect(document.querySelectorAll(".arx-timeline [data-arx-done]")).toHaveLength(1);
    expect(refs.steps.current?.now()).toBe(2);
    expect(document.querySelectorAll('[data-arx-step="done"]')).toHaveLength(2);
    expect(screen.getAllByRole("cell").map((one) => one.textContent)).toEqual(["Rome", "Bern"]);
    expect(screen.getAllByRole("cell")[0]?.style.textAlign).toBe("right");
    expect(shown.ids()).toEqual([]);
    shown.turn();
    expect(shown.stage.focused()).toBeNull();
  });
});
