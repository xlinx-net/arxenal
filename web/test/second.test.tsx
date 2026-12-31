// Decisions 16 to 27 of docs/catalogue-round-2.md, beyond what the reviewer's own tests in web-second.test.tsx ask.
import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, type ReactNode, StrictMode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Alert, Breadcrumb, Button, Calendar, type CalendarHandle, Carousel, type CarouselHandle, CarouselPage, ColorPicker, Dialog, Dots, Gauge, Hint, type ButtonHandle, Keypad,
  type KeypadHandle, List, NowPlaying, type NowPlayingHandle, Page, Progress, Radial, RangeSlider, Segmented, Select, Sheet, Slider, Steps, Tabs, TimePicker, Toast,
  Toggle, Transport, Wheel,
} from "../src/index.ts";
import { Scope } from "../src/core/stage.ts";
import { by, drag, place, query, show, type Shown, toldTo } from "./help.tsx";

const named = (labels: string[]) => labels.map((label) => ({ label }));
const key = (shown: Shown) => shown.stage.registry.document().contexts.at(-1)?.key;
const chosen = (shown: Shown, id: string) => {
  const one = shown.offered(id);
  return one.kind === "list" || one.kind === "choice" ? one.items.find((item) => item.chosen)?.id : undefined;
};

describe("play for others (22)", () => {
  const all: [string, (playing: boolean, told: (on: boolean) => void) => ReactNode][] = [
    ["a transport", (playing, onPlay) => <Transport playing={playing} onPlay={onPlay} />],
    ["now playing", (playing, onPlay) => <NowPlaying title="A" transport={{ playing, onPlay }} />],
  ];
  it.each(all)("%s: a pause that comes late doesn't play", (_, ui) => {
    const told = vi.fn();
    const shown = show(ui(true, told));
    const seen = shown.stage.registry.document();
    expect(seen.affordances[0]).toMatchObject({ id: "player-play", kind: "toggle", label: "Play", emphasis: "primary", state: { on: true } });
    expect(seen.contexts[0]?.primary).toBe("player-play");
    shown.again(ui(false, told));
    expect(shown.operate("player-play", { op: "flip", on: false }, seen.contexts[0]?.key)).toBe("done");
    expect(shown.operate("player-play", { op: "invoke" })).toBe("unsupported");
    expect(told).not.toHaveBeenCalled();
    expect(shown.operate("player-play", { op: "flip", on: true })).toBe("done");
    expect(told).toHaveBeenCalledExactlyOnceWith(true, by);
  });
});

describe("a flip (16)", () => {
  it("says which way, and is refused if it doesn't", () => {
    const told = vi.fn();
    const shown = show(<Toggle label="Mute" defaultOn onChange={told} />);
    expect(shown.operate("mute", { op: "flip", on: true })).toBe("done");
    for (const wrong of [{ op: "flip" }, { op: "flip", on: 0 }, { op: "flip", on: "false" }]) {
      expect(shown.operate("mute", wrong as never)).toBe("bad_arguments");
    }
    expect(told).not.toHaveBeenCalled();
    shown.operate("mute", { op: "flip", on: false });
    expect(told).toHaveBeenCalledExactlyOnceWith(false, by);
  });
});

describe("a list (23)", () => {
  const list = (all: { id?: string; label: string }[], more: object = {}) => <List title="Mail" count={all.length} item={(i) => all[i] ?? {}} {...more} />;
  const focused = (shown: Shown) => shown.offered("mail") as { focused: number };

  it("stays with a row that goes up or down, by a label and without anybody having asked for its document", () => {
    const pick = vi.fn();
    const shown = show(list(named(["a", "b", "c", "d"]), { onPick: pick }));
    shown.turn(2);
    shown.again(list(named(["new", "a", "b", "c", "d"]), { onPick: pick }));
    shown.press();
    shown.again(list(named(["c", "d"]), { onPick: pick }));
    shown.press();
    expect(toldTo(pick).flat()).toEqual([3, 0]);
    expect(query("[aria-selected=true]").textContent).toBe("c");
    expect(query(".arx-list-rows").dataset.arxGliding).toBeUndefined(); // It didn't move for a person
  });

  it("stays when an app changes its own rows behind the same function", () => {
    const rows = named(["a", "b", "c"]);
    const item = (i: number) => rows[i] ?? {};
    const ui = () => <List title="Mail" count={rows.length} item={item} />;
    const shown = show(ui());
    shown.turn(1);
    rows.unshift({ label: "new" });
    shown.again(ui());
    expect(focused(shown).focused).toBe(2);
  });

  it("stays at the number if the row is gone, and what was meant for it is stale", () => {
    const pick = vi.fn();
    const shown = show(list(named(["a", "b", "c"]), { onPick: pick }));
    shown.turn(1);
    const [before, seq] = [key(shown), shown.stage.registry.seq];
    shown.again(list(named(["a", "c"]), { onPick: pick }));
    expect(shown.stage.registry.seq).toBeGreaterThan(seq);
    expect(shown.operate("mail", { op: "select" }, before)).toBe("stale");
    expect(pick).not.toHaveBeenCalled();
    expect(focused(shown).focused).toBe(1);
    expect(shown.operate("mail", { op: "select" }, key(shown))).toBe("done");
    expect(pick).toHaveBeenLastCalledWith(1, by);
  });

  it("keeps its key while its row is there", () => {
    const shown = show(list(named(["a", "b"])));
    shown.turn(1);
    const before = key(shown);
    shown.again(list(named(["new", "a", "b"])));
    expect(key(shown)).toBe(before);
  });

  it("goes where the app says, in the rows that came with that", () => {
    const shown = show(list(named(["a", "b", "c"])));
    shown.turn(2);
    shown.again(list(named(["new", "a", "b", "c"]), { focused: 1 }));
    expect(focused(shown).focused).toBe(1);
  });

  it("stays under a finger that has it", () => {
    const shown = show(list(named(["a", "b", "c", "d", "e"])));
    drag(query(".arx-list"), [[200, 300], [200, 228], [200, 156]], false); // 72 pixels a row
    expect(focused(shown).focused).toBe(2);
    shown.again(list(named(["new", "a", "b", "c", "d", "e"])));
    expect(focused(shown).focused).toBe(3);
    fireEvent.pointerMove(query(".arx-list"), { clientX: 200, clientY: 84, pointerId: 1 });
    expect(focused(shown).focused).toBe(4);
  });

  it("starts at a row that is there", () => {
    const shown = show(list(named(["a", "b"]), { focused: 9 }));
    expect(query(".arx-list").style.getPropertyValue("--at")).toBe("1");
    expect(focused(shown).focused).toBe(1);
  });
});

describe("what is known by what it is, and not by its number (23)", () => {
  it.each([
    ["segmented", (all: string[]) => <Segmented id="x" choices={named(all)} defaultChosen={1} />],
    ["tabs", (all: string[]) => <Tabs id="x" choices={named(all)} defaultChosen={1} />],
  ])("a choice of %s that the component keeps itself", (_, ui) => {
    const shown = show(ui(["A", "B"]));
    shown.again(ui(["New", "A", "B"]));
    expect(chosen(shown, "x")).toBe("b");
    shown.again(ui(["New", "A"]));
    expect(chosen(shown, "x")).toBeUndefined();
  });

  it("a choice that the app says is the one at that number", () => {
    const ui = (all: string[], at: number) => <Tabs id="x" choices={named(all)} chosen={at} />;
    const shown = show(ui(["A", "B"], 1));
    shown.again(ui(["New", "A", "B"], 1));
    expect(chosen(shown, "x")).toBe("a");
  });

  it("a select, and the row of its list while that is open", () => {
    const told = vi.fn();
    const ui = (all: string[], more = {}) => <Select label="Theme" choices={named(all)} onChange={told} {...more} />;
    const shown = show(ui(["Sand", "Slate", "Snow"], { defaultChosen: 1 }));
    shown.again(ui(["New", "Sand", "Slate", "Snow"], { defaultChosen: 1 }));
    expect(shown.offered("theme").label).toBe("Theme: Slate");
    shown.press();
    shown.press();
    shown.turn(1);
    shown.again(ui(["Newer", "New", "Sand", "Slate", "Snow"], { defaultChosen: 1 }));
    shown.press();
    expect(told).toHaveBeenCalledExactlyOnceWith(4, by);
    expect(shown.offered("theme").label).toBe("Theme: Snow");
  });

  it("a wheel, also one that goes around", () => {
    const ui = (items: string[]) => <Wheel label="Size" items={items} loops />;
    const shown = show(ui(["A", "B", "C"]));
    shown.turn(5);
    expect(chosen(shown, "size")).toBe("c");
    shown.again(ui(["New", "A", "B", "C"]));
    expect(chosen(shown, "size")).toBe("c");
    expect(query(".arx-wheel-row[data-arx-inside]").textContent).toBe("C");
    shown.again(ui(["A", "B"]));
    expect(query(".arx-wheel-row[data-arx-inside]").textContent).toBe("B");
  });

  it("a part of a breadcrumb", () => {
    const told = vi.fn();
    const ui = (all: string[]) => <Breadcrumb label="Where" path={named(all)} onChange={told} />;
    const shown = show(ui(["Home", "Music", "Jazz"]));
    shown.turn();
    shown.turn();
    shown.again(ui(["All", "Home", "Music", "Jazz"]));
    shown.press();
    expect(told).toHaveBeenCalledExactlyOnceWith(2, by);
  });

  it("something in a ring that is gone: what was meant for it is stale", () => {
    const pick = vi.fn();
    const ui = (all: string[]) => <Radial label="Mode" items={named(all)} onPick={pick} />;
    const shown = show(ui(["Heat", "Cool", "Dry"]));
    shown.turn();
    shown.turn(2);
    const before = key(shown);
    shown.again(ui(["Heat", "Cool"]));
    expect(shown.operate("mode", { op: "select" }, before)).toBe("stale");
    expect(pick).not.toHaveBeenCalled();
  });

  it("a button of a dialog, whose others change while it is open", () => {
    const [remove, archive] = [vi.fn(), vi.fn()];
    const ui = (more: boolean) => (
      <Dialog
        title="Old mail"
        buttons={[{ label: "Cancel" }, ...(more ? [{ label: "Archive", onPress: archive }] : []), { label: "Delete", tone: "danger" as const, onPress: remove }]}
      />
    );
    const shown = show(ui(false));
    shown.turn(1);
    shown.again(ui(true));
    expect(shown.stage.focused()?.id()).toBe("delete");
    expect(shown.ids()).toEqual(["cancel", "archive", "delete", "back"]);
    shown.press();
    expect(remove).toHaveBeenCalledOnce();
    expect(archive).not.toHaveBeenCalled();
  });

  it("keeps the dial at its place in a dialog when that button is another one", () => {
    const ui = (word: string) => <Dialog title="Wait" buttons={[{ label: "Cancel" }, { label: word }]} />;
    const shown = show(ui("Try (2)"));
    const before = key(shown);
    shown.again(ui("Try (1)"));
    expect(shown.stage.focused()?.id()).toBe("try-1");
    expect(shown.operate("try-2", { op: "invoke" })).toBe("unknown");
    expect(key(shown)).not.toBe(before);
  });
});

describe("a carousel (23)", () => {
  const ui = (labels: string[], ref?: React.Ref<CarouselHandle>, change?: (page: number) => void) => (
    <StrictMode>
      <Carousel label="Rooms" ref={ref} onChange={change}>
        {labels.map((label, i) => (
          <CarouselPage key={label || i} label={label} />
        ))}
      </Carousel>
    </StrictMode>
  );

  it("opens the page that was meant, and stays on its own when others come before it", () => {
    const ref = createRef<CarouselHandle>();
    const change = vi.fn();
    const shown = show(ui(["Kitchen", "Attic"], ref, change));
    shown.again(ui(["Hall", "Kitchen", "Attic"], ref, change));
    expect(ref.current?.now()).toBe(1); // Still the kitchen
    expect(change).not.toHaveBeenCalled();
    const track = query(".arx-carousel-track");
    Object.defineProperty(track, "clientWidth", { value: 100 });
    shown.again(ui(["Cellar", "Hall", "Kitchen", "Attic"], ref, change));
    expect(track.scrollLeft).toBe(200);
    expect(shown.operate("rooms", { op: "select", option: "attic" })).toBe("done");
    expect(change).toHaveBeenCalledExactlyOnceWith(3, by);
  });

  it("numbers pages without a label by when they came", () => {
    const pages = (keys: string[]) => (
      <Carousel label="Rooms">
        {keys.map((one) => (
          <CarouselPage key={one} />
        ))}
      </Carousel>
    );
    const shown = show(pages(["a", "b"]));
    shown.again(pages(["new", "a", "b"]));
    expect(shown.offered("rooms")).toMatchObject({ focused: 1, items: [{ id: "page-3" }, { id: "page-1" }, { id: "page-2" }] });
  });
});

describe("a value that nobody touched (24)", () => {
  it("a minute between two steps shows the row before, is told as it is, and goes to the nearest", () => {
    const told = vi.fn();
    const ui = <TimePicker label="Wake" hour={7} minute={57} step={5} onChange={told} />;
    const shown = show(ui);
    expect(shown.offered("wake-minute")).toMatchObject({ value: 57, max: 57 });
    fireEvent.click(query('[data-part="1"] [data-row="11"]')); // A press on what shows isn't a turn
    expect(told).not.toHaveBeenCalled();
    shown.operate("wake-minute", { op: "nudge", delta: -1 });
    shown.operate("wake-minute", { op: "nudge", delta: 1 });
    shown.operate("wake-minute", { op: "set", value: 55 });
    shown.turn(-1); // Held by the press, on the minutes
    expect(toldTo(told)).toEqual([[7, 55], [7, 0], [7, 55], [7, 55]]);
  });

  it("a minute after the last step of an hour, with steps that don't fit it", () => {
    const told = vi.fn();
    const shown = show(<TimePicker label="Wake" defaultHour={7} defaultMinute={58} step={7} onChange={told} />);
    shown.operate("wake-minute", { op: "nudge", delta: -1 });
    shown.operate("wake-minute", { op: "nudge", delta: -1 });
    expect(toldTo(told)).toEqual([[7, 49], [7, 42]]);
  });

  it("a hue with something behind the point", () => {
    const told = vi.fn();
    const shown = show(<ColorPicker label="Lamp" hue={210.4} light={50.6} onChange={told} />);
    expect([shown.offered("lamp-hue"), shown.offered("lamp-light")]).toMatchObject([{ value: 210 }, { value: 51 }]);
    shown.operate("lamp-light", { op: "nudge", delta: 1 });
    shown.operate("lamp-hue", { op: "nudge", delta: -1 });
    expect(toldTo(told).map(([, ...parts]) => parts)).toEqual([
      [210.4, 100, 52, 100],
      [209, 100, 50.6, 100],
    ]);
  });

  it("a number between two steps that is set to what it is", () => {
    const told = vi.fn();
    const shown = show(<><Slider label="Level" value={57} step={5} onChange={told} /><RangeSlider label="Comfort" low={12} high={57} step={5} onChange={told} /></>);
    expect(shown.operate("level", { op: "set", value: 57 })).toBe("done");
    expect(shown.operate("comfort-high", { op: "set", value: 57 })).toBe("done");
    expect(told).not.toHaveBeenCalled();
    shown.operate("comfort-low", { op: "nudge", delta: 1 });
    expect(told).toHaveBeenCalledExactlyOnceWith(15, 57, by);
  });
});

describe("what was closed (25)", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("an alert is back with another text, not with the same, and not while the app hides it", () => {
    const closed = vi.fn();
    const ui = (text: string, hidden = false) => <Alert title="No network" text={text} canClose hidden={hidden} onClose={closed} />;
    const shown = show(ui("Wi-Fi is off"));
    const there = () => !query(".arx-alert").hidden;
    fireEvent.click(screen.getByRole("button"));
    shown.again(ui("Wi-Fi is off"));
    expect([there(), closed.mock.calls.length]).toEqual([false, 1]);
    shown.again(ui("The cable is out"));
    expect(there()).toBe(true);
    shown.operate("close-no-network", { op: "invoke" });
    shown.again(ui("Both", true));
    expect(there()).toBe(false);
  });

  it("an alert with another title is the same one, and keeps its id (61)", () => {
    const shown = show(<Alert title="No network" canClose />);
    shown.again(<Alert title="Disk full" canClose />);
    expect([shown.ids(), shown.offered("close-no-network").label]).toEqual([["close-no-network"], "Close Disk full"]);
    // Another one is made anew, and then it is called after its own title
    shown.again(<Alert key="other" title="Disk full" canClose />);
    expect(shown.ids()).toEqual(["close-disk-full"]);
  });

  it("a toast is back with other words, for its own time", () => {
    const shown = show(<Toast text="Saved" ms={1000} />);
    act(() => void vi.advanceTimersByTime(1000));
    shown.again(<Toast text="Saved" ms={1000} />);
    expect(screen.queryByRole("status")).toBeNull();
    shown.again(<Toast text="Sent" ms={1000} />);
    expect(screen.getByRole("status").textContent).toBe("Sent");
    act(() => void vi.advanceTimersByTime(900));
    shown.again(<Toast text="Read" action="Undo" ms={1000} />);
    act(() => void vi.advanceTimersByTime(900));
    expect(shown.ids()).toEqual(["undo"]);
    act(() => void vi.advanceTimersByTime(100));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("a dialog and a hint too, and the dialog has its dial where one starts", () => {
    const button = createRef<ButtonHandle>();
    const ui = (word: string) => (
      <>
        <Button label="Go" ref={button} />
        <Dialog title={word} buttons={[{ label: "No" }, { label: "Yes" }]} />
        {button.current && <Hint about={button} text={word} ms={10} />}
      </>
    );
    const shown = show(ui("One"));
    shown.turn(-1);
    shown.back();
    shown.again(ui("One"));
    act(() => void vi.advanceTimersByTime(10));
    expect([screen.queryByRole("dialog"), screen.queryByRole("tooltip")]).toEqual([null, null]);
    shown.again(ui("Two"));
    expect(screen.getByRole("dialog", { name: "Two" })).toBeTruthy();
    expect(screen.getByRole("tooltip").textContent).toBe("Two");
    expect(shown.stage.focused()?.id()).toBe("yes");
  });

  it("but not what the app took away, nor a sheet, which says nothing", () => {
    const alert = createRef<React.ComponentRef<typeof Alert>>();
    const shown = show(<Alert title="A" ref={alert} />);
    act(() => alert.current?.remove());
    shown.again(<Alert title="B" ref={alert} />);
    expect(document.querySelector(".arx-alert")).toBeNull();
    shown.again(<Sheet title="1 song" />);
    shown.back();
    shown.again(<Sheet title="2 songs" />);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("a toast that comes while another has the focus (17)", () => {
  const undo = vi.fn();
  const closed = vi.fn();
  const ui = (...more: string[]) => (
    <>
      <Button label="Archive" />
      <Toast key="first" text="Archived" action="Undo" onAction={undo} />
      {more.map((text) => (
        <Toast key={text} text={text} action="Open" onClosed={() => closed(text)} />
      ))}
    </>
  );
  const words = () => screen.queryAllByRole("status").map((one) => one.querySelector(".arx-toast-text")?.textContent);
  beforeEach(() => {
    undo.mockClear();
    closed.mockClear();
  });

  it("waits until that was used, and only the last one does", () => {
    const shown = show(ui());
    shown.turn();
    shown.turn();
    shown.again(ui("Two"));
    expect([words(), shown.ids()]).toEqual([["Archived"], ["archive", "undo"]]);
    shown.again(ui("Two", "Three"));
    expect(closed).toHaveBeenCalledExactlyOnceWith("Two");
    expect(words()).toEqual(["Archived"]);
    shown.press();
    expect(undo).toHaveBeenCalledOnce();
    expect(words()).toEqual(["Three"]);
    shown.press(); // It has no focus yet, so nothing is opened by accident
    expect(words()).toEqual(["Three"]);
  });

  it("comes as soon as the dial leaves the other, or that is taken away", () => {
    const shown = show(ui());
    shown.turn();
    shown.turn();
    shown.again(ui("Two"));
    shown.turn(-1);
    expect(words()).toEqual(["Two"]);
    shown.unmount();
    const other = show(ui());
    other.turn();
    other.turn();
    other.again(ui("Two"));
    other.again(<Toast key="Two" text="Two" />);
    expect(words()).toEqual(["Two"]);
  });
});

describe("back from another program (20)", () => {
  it("says so when nothing closed", () => {
    const shown = show(<Button label="A" />);
    act(() => shown.stage.openScope(new Scope("stuck")));
    expect(shown.operate("back", { op: "invoke" })).toBe("no_effect");
    expect(shown.back()).toBe(true); // Used up, so that it doesn't leave the app
  });

  it("closes a sheet also while a value in it is held", () => {
    const shown = show(<Sheet><Slider label="Level" /><Button label="Ok" /></Sheet>);
    shown.turn();
    shown.press();
    expect(shown.stage.held()).toBe(true);
    expect(shown.operate("back", { op: "invoke" })).toBe("done");
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

it("a dial that can't be pressed picks from a list by a tap beside all controls (21)", () => {
  const pick = vi.fn();
  const ui = <><List title="Songs" count={3} item={(i) => ({ label: `${i}` })} onPick={pick} /><p>Beside</p></>;
  const shown = show(ui, { dialTurnsOnly: true });
  shown.turn(2);
  fireEvent.click(screen.getByText("Beside"));
  expect(pick).toHaveBeenCalledExactlyOnceWith(2, by);
  shown.again(ui, {});
  fireEvent.click(screen.getByText("Beside"));
  expect(pick).toHaveBeenCalledOnce();
});

describe("a value within its range (26)", () => {
  it("a position, also one that was said before the length", () => {
    const ref = createRef<NowPlayingHandle>();
    const ui = (seconds: number) => <NowPlaying seconds={seconds} defaultAt={100.5} onSeek={() => {}} transport={{}} ref={ref} />;
    const shown = show(ui(0));
    expect(shown.ids()).toEqual(["player-play"]);
    shown.again(ui(215));
    expect(shown.offered("player-position")).toMatchObject({ value: 100.5, max: 215 });
    shown.again(ui(60));
    expect(shown.offered("player-position")).toMatchObject({ value: 60, max: 60 });
    shown.operate("player-position", { op: "nudge", delta: -1 });
    expect(shown.offered("player-position")).toMatchObject({ value: 55 });
    shown.again(ui(Number.POSITIVE_INFINITY)); // As a browser says for a stream
    expect(shown.ids()).toEqual(["player-play"]);
  });

  it("what is only shown", () => {
    show(<><Progress label="P" value={Number.NaN} /><Gauge label="G" value={130} max={120} /><Dots count={3} now={9} /><Steps steps={["A", "B"]} now={-3} /></>);
    expect(screen.getByRole("progressbar").textContent).toBe("P0%");
    expect(screen.getByRole("meter").getAttribute("aria-valuenow")).toBe("120");
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("3 / 3");
    expect(query("[aria-current=step]").textContent).toContain("A");
  });
});

it("now playing's line glides on after a drag, also when the app says the position", () => {
  let play = (_at: number) => {};
  function Playing() {
    const [at, setAt] = useState(40);
    play = setAt;
    return <NowPlaying seconds={200} at={at} onSeek={setAt} />;
  }
  show(<Playing />, { round: false, height: 600 });
  const line = query(".arx-track");
  place(line, { x: 20, y: 560, width: 400, height: 12 });
  drag(query(".arx-playing"), [[100, 565], [120, 565], [140, 565]], false);
  expect(line.dataset.arxGliding).toBeUndefined();
  act(() => play(61));
  expect(line.dataset.arxGliding).toBeUndefined(); // While the finger is on it, it goes by that
  fireEvent.pointerUp(query(".arx-playing"), { clientX: 140, clientY: 565, pointerId: 1 });
  expect(line.dataset.arxGliding).toBe("");
});

describe("a page (27)", () => {
  it("looks again when something in it that isn't the kit's gets another size", () => {
    const watching: { look: () => void; at: Element[] }[] = [];
    vi.stubGlobal("ResizeObserver", class {
      at: Element[] = [];
      constructor(look: () => void) {
        watching.push({ look, at: this.at });
      }
      observe(one: Element) {
        this.at.push(one);
      }
      disconnect() {
        this.at.length = 0;
      }
    });
    try {
      show(<Page><img alt="A map" /></Page>);
      const page = query(".arx-page");
      Object.defineProperty(page, "clientHeight", { value: 100 });
      Object.defineProperty(page, "scrollHeight", { value: 400 });
      const watch = watching.find((one) => one.at.includes(query(".arx-page-column")));
      expect(watch?.at).toContain(page);
      act(() => watch?.look());
      expect(page.dataset.arxBelow).toBe("true");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("a calendar with what isn't a day", () => {
  it.each(["", "2026", "soon"])("begins with none for \"%s\" where there may be none, and a hand goes on from today", (date) => {
    const told = vi.fn();
    const ref = createRef<CalendarHandle>();
    const shown = show(<><Calendar date={date} allowEmpty today="2026-12-28" onChange={told} ref={ref} /><Button label="Ok" /></>);
    expect([ref.current?.value(), ref.current?.date(), ref.current?.isEmpty()]).toEqual(["", "2026-12-28", true]);
    expect(document.querySelector("[data-arx-on]")).toBeNull();
    expect(shown.offered("calendar")).toMatchObject({ focused: -1, total: 31, label: "Day: not set" });
    expect(shown.operate("calendar", { op: "select" })).toBe("unknown_option");
    shown.turn();
    shown.press();
    shown.turn();
    expect(told).toHaveBeenCalledExactlyOnceWith("2026-12-29", by);
  });

  it.each(["", "2026", "soon"])("has a day for \"%s\" where there has to be one", (date) => {
    const ref = createRef<CalendarHandle>();
    const shown = show(<Calendar date={date} today="2026-12-28" ref={ref} />);
    expect([ref.current?.value(), ref.current?.isEmpty()]).toEqual(["2026-12-28", false]);
    shown.again(<Calendar date="2024-02-29" ref={ref} />);
    shown.again(<Calendar date={date} ref={ref} />); // As nothing said
    expect(ref.current?.value()).toBe("2024-02-29");
  });

  it("goes to the month of today when the app empties the field", () => {
    const shown = show(<Calendar date="2024-02-29" allowEmpty today="2026-12-28" />);
    shown.again(<Calendar date="" allowEmpty today="2026-12-28" />);
    expect(query(".arx-calendar-head").textContent).toBe("December 2026");
    expect(document.querySelector("[data-arx-on]")).toBeNull();
    shown.again(<Calendar date="2024-02-29" allowEmpty today="2026-12-28" />);
    expect(query("[data-arx-on]").textContent).toBe("29");
  });
});

describe("a keypad with a real keyboard", () => {
  const type = (...keys: string[]) => {
    for (const one of keys) {
      fireEvent.keyDown(document.activeElement ?? document.body, { key: one });
    }
  };

  it("takes digits and Backspace while it has the focus, and Enter ends", () => {
    const done = vi.fn();
    const ref = createRef<KeypadHandle>();
    show(<><Keypad digits={0} onDone={done} ref={ref} /><Button label="Beside" /></>);
    act(() => screen.getByRole("button", { name: "Beside" }).focus());
    type("7");
    expect(ref.current?.entered()).toBe("");
    act(() => screen.getByRole("button", { name: "5" }).focus());
    type("1", "2", "3", "Backspace", "x", "4");
    expect(ref.current?.entered()).toBe("124");
    type("Enter");
    expect(done).toHaveBeenCalledExactlyOnceWith("124", by);
  });

  it("is done after its digits, and hears nothing while it is off or with a shortcut", () => {
    const done = vi.fn();
    const shown = show(<Keypad digits={2} onDone={done} />, { keys: false });
    const five = screen.getByRole("button", { name: "5" });
    act(() => five.focus());
    fireEvent.keyDown(five, { key: "1", metaKey: true });
    type("4", "2");
    expect(done).toHaveBeenCalledExactlyOnceWith("42", by);
    shown.again(<Keypad digits={2} onDone={done} disabled />, { keys: false });
    fireEvent.keyDown(five, { key: "4" });
    fireEvent.keyDown(five, { key: "2" });
    expect(done).toHaveBeenCalledOnce();
  });
});
