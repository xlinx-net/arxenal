// The catalogue's eighteenth round: where the dial stays, pickers that can have none, a calendar's first and last day, and lengths of time in steps. What the catalogue has as a case isn't here again
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { createRef, type ReactNode, type RefObject } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { folder } from "../scripts/where.ts";
import * as dates from "../src/dates.ts";
import * as arx from "../src/index.ts";
import { App, walk } from "./entries.tsx";
import { drag, query, show, tap, toldTo, write } from "./help.tsx";
import { drawnOf } from "./made.tsx";

type Values = Record<string, unknown>;
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
/** What an engine reads that draws values with a type. */
const { typed } = JSON.parse(readFileSync(join(folder, "shown_as.json"), "utf8")) as { typed: Record<string, { begins_with_one?: true; without_first?: string; without_last?: string; takes: Record<string, unknown> }> };
const control = (ref: RefObject<unknown>) => ref.current as arx.Control;

describe("whatever the app says while somebody is at a field, nobody is taken to its eye or to its place for none", () => {
  const texts = ["", "a", "ab", "abc", "abcdef"];
  const fields: [string, (more: Values) => ReactNode, number][] = [
    ["a text that may be empty", (more) => <arx.TextField label="Name" allowEmpty {...more} />, 0],
    ["a text", (more) => <arx.TextField label="Code" {...more} />, 0],
    ["a password", (more) => <arx.SecretField label="Password" allowEmpty {...more} />, 1],
  ];
  describe.each(fields)("%s", (_, draw, eye) => {
    it.each(["by its ref", "by its option"])("%s", (how) => {
      const ref = createRef<arx.TextFieldHandle>();
      const shown = show(draw({ ref, value: "" }), { motion: "none" });
      const say = (value: string) => (how === "by its ref" ? act(() => ref.current?.holdValue(value)) : shown.again(draw({ ref, value })));
      if (how === "by its ref") {
        shown.again(draw({ ref }));
      }
      const [field, { stage }] = [control(ref), shown];
      for (const before of texts) {
        for (const after of texts) {
          say(before);
          const [letters, places] = [before.length + 1, field.stops()];
          for (let stop = 0; stop < places; stop++) {
            say(before);
            act(() => void stage.focus(field, stop));
            say(after);
            const now = stage.focusedStop();
            const own = after.length + 1;
            const wanted = stop < letters ? Math.min(stop, own - 1) : eye && stop === letters ? own : after === "" ? own - 1 : own + eye;
            expect([now, now < field.stops()], `${before} to ${after}, from ${stop}`).toEqual([wanted, true]);
          }
        }
      }
    });
  });
  it("also under what is open over it", () => {
    const ref = createRef<arx.TextFieldHandle>();
    const page = (value: string, open: boolean) => <><arx.TextField label="Name" allowEmpty value={value} ref={ref} />{open && <arx.Dialog title="Sure?" buttons={[{ label: "Yes" }]} />}</>;
    const { again, stage } = show(page("abcdef", false), { motion: "none" });
    act(() => void stage.focus(control(ref), 5));
    again(page("abcdef", true));
    again(page("a", true));
    again(page("a", false));
    expect([stage.focused(), stage.focusedStop()]).toEqual([ref.current, 1]);
  });
});

/** The three, each with a day or a colour, and how else they can be. */
interface Picker extends arx.Handle {
  value(): string;
  known(): boolean;
  isEmpty(): boolean;
  setUnknown(): void;
  clear(): void;
  setAllowEmpty(allow: boolean): void;
}
const pickers: [string, string, (more: Values) => ReactNode][] = [
  ["color_well", "#3d9bff", ({ is, begins, ...more }) => <arx.ColorWell label="Lamp" allowEmpty {...(is === undefined ? {} : { value: is as string })} {...(begins === undefined ? {} : { defaultValue: begins as string })} {...more} />],
  ["date_picker", "2027-03-31", ({ is, begins, ...more }) => <arx.DatePicker label="Day" allowEmpty today="2027-03-05" {...(is === undefined ? {} : { value: is as string })} {...(begins === undefined ? {} : { defaultValue: begins as string })} {...more} />],
  ["calendar", "2027-03-31", ({ is, begins, ...more }) => <arx.Calendar label="Day" allowEmpty today="2027-03-05" {...(is === undefined ? {} : { date: is as string })} {...(begins === undefined ? {} : { defaultDate: begins as string })} {...more} />],
];
describe.each(pickers)("%s that can have none", (name, value, draw) => {
  it("looks another way for a value, for none and for what nobody knows, and as one that is made so", () => {
    const ref = createRef<Picker>();
    for (const skin of arx.skinIds) {
      const { stage, unmount } = show(draw({ begins: value, ref }), { motion: "none", skin });
      const look = () => drawnOf(stage);
      const full = look();
      act(() => ref.current?.clear());
      const none = look();
      expect([ref.current?.known(), ref.current?.isEmpty(), ref.current?.value()]).toEqual([true, true, ""]);
      act(() => ref.current?.setUnknown());
      const lost = look();
      expect([ref.current?.known(), ref.current?.isEmpty(), ref.current?.value()]).toEqual([false, false, ""]);
      expect(new Set([full, none, lost]).size).toBe(3);
      unmount();
      for (const [is, wanted] of [["", none], [null, lost], [value, full]] as const) {
        const anew = show(draw({ is, ref }), { motion: "none", skin });
        expect(drawnOf(anew.stage), `${skin} ${is}`).toBe(wanted);
        anew.unmount();
      }
    }
  });
  it("is none by one press at its place, told once and done with, and the dial is on it", () => {
    const [change, done] = [vi.fn(), vi.fn()];
    const ref = createRef<Picker>();
    const { stage, turn, press } = show(<>{draw({ begins: value, ref, onChange: change, onDone: done })}<arx.Button label="Next" /></>, { motion: "none" });
    const place = screen.getByRole("button", { name: /, None$/ });
    tap(place);
    expect([change.mock.calls.length, change.mock.lastCall?.[0], done.mock.calls.length, done.mock.lastCall?.[0]]).toEqual([1, "", 1, ""]);
    expect([stage.held(), ref.current?.isEmpty(), screen.queryByRole("button", { name: /, None$/ })]).toEqual([false, true, null]);
    expect(stage.focused() === control(ref) || stage.focused()?.partOf?.whole === control(ref)).toBe(true);
    turn(9);
    expect(stage.focused()?.id()).toBe("next"); // No dial finds that place while there is none
    press();
    expect(change).toHaveBeenCalledTimes(1);
  });
  it("has what the app put back while it is told, and nobody is done with it", () => {
    const [ref, done] = [createRef<Picker>(), vi.fn()];
    const again = (): void => (ref.current as unknown as { set?: (date: string) => void; setValue?: (text: string) => void })[name === "calendar" ? "set" : "setValue"]?.(value);
    const { unmount } = show(draw({ begins: value, ref, onChange: again, onDone: done }), { motion: "none" });
    tap(screen.getByRole("button", { name: /, None$/ }));
    expect([ref.current?.value(), done.mock.calls.length]).toEqual([value, 0]);
    unmount();
    show(draw({ is: value, ref, onChange: () => {}, onDone: done }), { motion: "none" }); // By drawing the same
    tap(screen.getByRole("button", { name: /, None$/ }));
    expect([ref.current?.value(), done.mock.calls.length]).toEqual([value, 0]);
  });
  it("is what it begins with once there may be none no more, and takes none by nothing", () => {
    const ref = createRef<Picker>();
    show(draw({ begins: "", ref }), { motion: "none" });
    const beginning = name === "color_well" ? "#000000" : "2027-03-05";
    act(() => ref.current?.setAllowEmpty(false));
    expect([ref.current?.value(), ref.current?.isEmpty()]).toEqual([beginning, false]);
    act(() => ref.current?.clear());
    expect(ref.current?.value()).toBe(beginning);
    act(() => ref.current?.setUnknown()); // That can be so whether or not there may be none
    expect(ref.current?.known()).toBe(false);
    expect(document.querySelector(".arx-none, .arx-field-none")).toBeNull();
  });
  it("can't be taken away while it is disabled", () => {
    const [ref, change] = [createRef<Picker>(), vi.fn()];
    show(draw({ begins: value, ref, disabled: true, onChange: change }), { motion: "none" });
    const place = screen.getByRole("button", { name: /, None$/ }) as HTMLButtonElement;
    expect(place.disabled).toBe(true);
    tap(place);
    expect([ref.current?.value(), change.mock.calls.length]).toEqual([value, 0]);
  });
});

it("the three are those that the catalogue says begin with one of their own", () => {
  expect(Object.entries(typed).filter(([, one]) => one.begins_with_one).map(([name]) => name).sort()).toEqual(pickers.map(([name]) => name).sort());
  const ref = createRef<Picker>();
  for (const [name, , draw] of pickers) {
    const { unmount } = show(draw({ begins: "", allowEmpty: false, ref }));
    expect(ref.current?.value(), name).not.toBe("");
    unmount();
  }
});

describe("a colour well", () => {
  it("says why the empty text won't do, and is seen through while there is none", () => {
    const ref = createRef<arx.ColorWellHandle>();
    const { again } = show(<arx.ColorWell label="Lamp" defaultValue="#ff0000" ref={ref} />);
    expect([ref.current?.whyNot("")?.id, ref.current?.setValue(""), ref.current?.value()]).toEqual(["required", false, "#ff0000"]);
    again(<arx.ColorWell label="Lamp" defaultValue="#ff0000" allowEmpty ref={ref} />);
    expect([ref.current?.whyNot(""), ref.current?.rgba()]).toEqual([null, 0xff0000ff]);
    act(() => void ref.current?.setValue(""));
    expect([ref.current?.isEmpty(), ref.current?.rgba()]).toEqual([true, 0]);
  });
});

describe("a date on wheels", () => {
  const years = (props: Values) => {
    const { offered, unmount } = show(<arx.DatePicker label="Day" {...props} />);
    const year = offered("day-year") as arx.Affordance & { items: { id: string }[]; itemsStart: number; total: number };
    unmount();
    return [year.total, year.itemsStart === 0 ? year.items[0]?.id : null];
  };
  it("has years by its options, and never by its value", () => {
    expect([years({}), years({ defaultValue: "1850-01-01" })]).toEqual([[200, "1900"], [200, "1900"]]);
    expect(years({ defaultValue: "2090-01-01" })[0]).toBe(200);
    expect([years({ first: "2150-06-01" }), years({ last: "1850-06-01" })[0], years({ first: "1800-01-01" })[0]]).toEqual([[200, "2150"], 200, 300]);
    expect([years({ last: "0100-01-01" }), years({ first: "9990-01-01" })]).toEqual([[100, "1"], [10, "9990"]]);
  });
  it("is the nearest one if it is made with a date beyond them, and refuses it later", () => {
    const ref = createRef<arx.DatePickerHandle>();
    show(<arx.DatePicker defaultValue="1850-01-01" ref={ref} />);
    expect(ref.current?.value()).toBe(typed.date_picker?.without_first);
    expect(ref.current?.setValue(typed.date_picker?.without_last ?? "")).toBe(true);
    expect(ref.current?.setValue("2100-01-01")).toBe(false);
  });
  it("has a place for the dial fewer while there is none", () => {
    const places = (value: string) => {
      const app = new App([{ component: "date_picker", id: "day", value, allow_empty: true }, { component: "button", label: "Next" }], { motion: "none" });
      const all = walk(app);
      app.shown.unmount();
      return all;
    };
    expect([places("2027-03-31"), places("")]).toEqual([["day-day/1", "day-month/1", "day-year/1", "day-none/1", "next/1"], ["day-day/1", "day-month/1", "day-year/1", "next/1"]]);
  });
  it("isn't pulled, rolled or stepped by a hand while nobody knows it", () => {
    const [ref, change] = [createRef<arx.DatePickerHandle>(), vi.fn()];
    const { turn, stage } = show(<><arx.DatePicker label="Day" defaultValue={null} today="2027-01-05" onChange={change} ref={ref} /><arx.Button label="Next" /></>, { motion: "none" });
    const wheel = query(".arx-wheel");
    drag(wheel, [[10, 100], [10, 60], [10, 20]]);
    tap(wheel);
    expect(stage.held()).toBe(true);
    turn(3);
    fireEvent.wheel(wheel, { deltaY: 200 });
    fireEvent.change(query(".arx-wheel input"), { target: { value: "7" } });
    expect([change.mock.calls.length, ref.current?.known()]).toEqual([0, false]);
    expect([...document.querySelectorAll(".arx-wheel input")].map((one) => one.getAttribute("aria-valuetext"))).toEqual(["not known", "not known", "not known"]);
  });
  it("shows its rows once a finger pulls one while there is none, and hyphens again if that is taken away", () => {
    const [ref, change] = [createRef<arx.DatePickerHandle>(), vi.fn()];
    show(<arx.DatePicker label="Day" allowEmpty today="2027-01-05" onChange={change} ref={ref} />, { motion: "none" });
    const wheel = query(".arx-wheel");
    const rows = () => wheel.querySelectorAll("[data-row]").length;
    expect([rows(), wheel.textContent]).toEqual([0, "--"]);
    tap(wheel);
    expect(change).not.toHaveBeenCalled(); // That only takes hold of it
    drag(wheel, [[10, 100], [10, 60], [10, 44]], false);
    expect(rows()).toBeGreaterThan(2);
    fireEvent.pointerCancel(wheel, { pointerId: 1 });
    expect([rows(), change.mock.calls.length]).toEqual([0, 0]);
    drag(wheel, [[10, 100], [10, 60], [10, 44]]); // A row
    expect([toldTo(change), ref.current?.value()]).toEqual([[["2027-01-06"]], "2027-01-06"]);
  });
  it("shows none again when the app draws that after a turn, and the next turn begins with today as well", () => {
    const change = vi.fn();
    const { stage, turn } = show(<arx.DatePicker label="Day" value="" allowEmpty today="2027-01-05" onChange={change} />, { motion: "none" });
    const before = drawnOf(stage);
    tap(query(".arx-wheel"));
    turn(1);
    turn(1);
    expect(toldTo(change)).toEqual([["2027-01-06"], ["2027-01-06"]]);
    act(() => stage.letGo());
    expect([...document.querySelectorAll(".arx-wheel")].map((one) => one.textContent)).toEqual(["--", "--", "--"]);
    expect(before).toContain("--");
  });
  it("leaves the dial where it is on when the app says that there is none", () => {
    const ref = createRef<arx.DatePickerHandle>();
    const { stage, turn, press } = show(<><arx.DatePicker label="Day" id="day" defaultValue="2027-03-31" allowEmpty ref={ref} /><arx.Button label="Next" /></>, { motion: "none" });
    [1, 2, 3, 4].forEach(() => turn(1));
    expect(stage.focused()?.id()).toBe("day-none");
    act(() => ref.current?.clear());
    press(); // Of what isn't there any more nothing comes
    expect(ref.current?.isEmpty()).toBe(true);
    turn(1);
    expect(stage.focused()?.id()).toBe("next");
  });
});

describe("a calendar with a first and a last day", () => {
  const day = (name: string) => screen.getByRole("button", { name });
  const go = (by: string) => screen.queryByRole("button", { name: by });
  it("goes by a finger to those that will do, and by a month as far as there is one", () => {
    const [ref, change] = [createRef<arx.CalendarHandle>(), vi.fn()];
    show(<arx.Calendar label="Day" defaultDate="2027-03-04" allowEmpty first="2027-03-03" last="2027-04-20" onChange={change} ref={ref} />, { motion: "none" });
    const none = () => tap(screen.getByRole("button", { name: "Day, None" }));
    tap(day("2 March"));
    expect([change.mock.calls.length, (day("2 March") as HTMLButtonElement).disabled, ref.current?.value()]).toEqual([0, true, "2027-03-04"]);
    expect(go("Previous month")).toBeNull();
    tap(day("9 March"));
    tap(go("Next month") as Element);
    expect([go("Next month"), go("Previous month") === null]).toEqual([null, false]);
    drag(query(".arx-calendar"), [[200, 50], [150, 50], [100, 50]]); // Swiped on, as far as there is a day
    tap(go("Previous month") as Element);
    expect(toldTo(change)).toEqual([["2027-03-09"], ["2027-04-09"], ["2027-04-20"], ["2027-03-20"]]);
    act(() => ref.current?.setUnknown());
    expect([go("Next month"), go("Previous month"), query("thead").textContent]).toEqual([null, null, "Not known"]);
    drag(query(".arx-calendar"), [[200, 50], [150, 50], [100, 50]]);
    expect([ref.current?.known(), change.mock.calls.length]).toEqual([false, 4]);
    tap(screen.getAllByRole("button", { name: /^12 / })[0] as Element);
    expect([ref.current?.known(), change.mock.calls.length]).toEqual([true, 5]);
    none();
    expect([ref.current?.isEmpty(), toldTo(change).at(-1)]).toEqual([true, [""]]);
  });
  it("leaves those beyond out where there is only one bit", () => {
    show(<arx.Calendar label="Day" defaultDate="2027-03-04" first="2027-03-03" />, { skin: "ink" });
    expect([screen.queryByRole("button", { name: "2 March" }), day("3 March").textContent]).toEqual([null, "3"]);
  });
  it("is within them however they are changed", () => {
    const ref = createRef<arx.CalendarHandle>();
    const ui = (more: object) => <arx.Calendar label="Day" date="2027-03-04" ref={ref} {...more} />;
    const { again } = show(ui({}));
    again(ui({ first: "2027-03-10" }));
    expect([ref.current?.value(), ref.current?.set("2027-03-09"), ref.current?.set("")]).toEqual(["2027-03-10", false, false]);
    again(ui({ first: "2027-03-01" }));
    expect(ref.current?.value()).toBe("2027-03-04");
  });
});

describe("a length of time in steps", () => {
  it("goes by what goes into a minute or an hour", () => {
    for (let step = -5; step <= 4000; step++) {
      const ofAUnit = step > 0 && (step < 60 ? 60 % step === 0 && step <= 30 : step % 60 === 0 && step < 3600 && 60 % (step / 60) === 0);
      expect(dates.isStep(step), String(step)).toBe(ofAUnit);
    }
  });
  it("has those of the catalogue's table, and any other is as one", () => {
    const { type, more } = typed.duration_field?.takes.step as { type: number[]; more: { type: number[] } };
    expect([...type, ...more.type].sort((a, b) => a - b)).toEqual(Array.from({ length: 4000 }, (_, i) => i).filter(dates.isStep));
    const refs = [0, 1, 2].map(() => createRef<arx.DurationFieldHandle>());
    const { offered } = show(<><arx.DurationField label="Nap" defaultValue={5400} step={900} ref={refs[0]} /><arx.DurationField label="Odd" step={7} ref={refs[1]} /><arx.DurationField label="Whole" seconds={false} step={15} ref={refs[2]} /></>);
    const [nap, odd, whole] = refs.map((one) => one.current);
    expect([nap, odd, whole].map((one) => (one as unknown as arx.Control).stops())).toEqual([2, 3, 2]);
    expect([odd?.whyNot("0:00:08"), whole?.whyNot("0:01"), nap?.whyNot("0:20")?.id, nap?.setValue(1200), nap?.value()]).toEqual([null, null, "between_steps", false, 5400]);
    expect(offered("nap-minutes")).toMatchObject({ step: 15, max: 45, value: 30 });
    act(() => nap?.holdValue("3540")); // Beyond the last step, and a value of its range all the same
    expect(offered("nap-minutes")).toMatchObject({ max: 59, value: 59 });
    expect(query(".arx-field-aside").textContent).toBe("Between two steps");
  });
});

describe("what is said and heard", () => {
  it("of AM and PM is one word", () => {
    show(<arx.TimeField label="Wake" twelve defaultValue="18:45" />);
    expect(screen.getByRole("textbox", { name: "AM or PM" })).toHaveProperty("value", "PM");
  });
  it("by the kit's key for done, of bytes as of a host", () => {
    const heard: string[] = [];
    const ref = createRef<arx.HexFieldHandle>();
    const { operate } = show(<arx.HexField label="Key" bytes={1} defaultValue="c0" onChange={(text) => heard.push(`changed ${text}`)} onDone={(text) => heard.push(`done ${text}`)} ref={ref} />, { keyboard: "arx", motion: "none" });
    tap(query(".arx-field-part"));
    operate("key-keyboard", { op: "select", option: "d" });
    operate("key-keyboard", { op: "select", option: "done" });
    expect([heard, ref.current?.value()]).toEqual([["changed d0", "done d0"], "d0"]);
  });
  it("by Enter in half a year is that something is missing, and what is typed on counts", () => {
    const [ref, done] = [createRef<arx.DateFieldHandle>(), vi.fn()];
    const { stage } = show(<arx.DateField label="Day" order="year_month_day" defaultValue="2026-12-28" onDone={done} ref={ref} />, { motion: "none" });
    act(() => (document.querySelector("input") as HTMLInputElement).focus());
    write("20");
    act(() => void stage.enter());
    expect([done.mock.calls.length, stage.held(), ref.current?.refused()?.id, ref.current?.value()]).toEqual([0, true, "incomplete", "2026-12-28"]);
    write("27");
    act(() => void stage.enter());
    expect([toldTo(done), stage.held()]).toEqual([[["2027-12-28"]], false]);
  });
});

describe("a mouse that came down on what can be dragged", () => {
  /** What Safari asks before it marks the first text that the pointer comes to. */
  const mayMark = (on: Element) => {
    let may = true;
    act(() => {
      may = on.dispatchEvent(new Event("selectstart", { bubbles: true, cancelable: true }));
    });
    return may;
  };
  const ui = <><div className="own">Words</div><arx.Slider label="Heat" defaultValue={10} /><arx.TextField label="Name" defaultValue="Ada" /></>;
  it.each(["mouse", "pen"])("marks no words until it is up, by %s", (pointerType) => {
    show(ui);
    const [words, slider] = [query(".own"), query(".arx-slider")];
    slider.style.userSelect = "none"; // As the kit's sheet has it
    expect(mayMark(words)).toBe(true);
    fireEvent.pointerDown(slider, { pointerId: 1, button: 0, pointerType });
    expect(mayMark(words)).toBe(false);
    fireEvent.pointerUp(document.body, { pointerId: 1, button: 0, pointerType }); // Wherever that is
    expect(mayMark(words)).toBe(true);
  });
  it("marks what is in a text all the same", () => {
    show(ui);
    query(".arx-field-box").style.userSelect = "none";
    const input = query(".arx-text-input");
    input.style.userSelect = "none"; // Some engines hand that on
    fireEvent.pointerDown(input, { pointerId: 1, button: 0, pointerType: "mouse" });
    expect(mayMark(input)).toBe(true);
  });
});
