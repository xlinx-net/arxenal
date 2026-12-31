import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, screen } from "@testing-library/react";
import { createRef, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { specimens } from "../demo/specimens.tsx";
import {
  Button, CidrField, CodeField, type CodeFieldHandle, ColorField, HexField, HostField, Ipv4Field, type Ipv4FieldHandle, Ipv6Field, Keyboard, List, MacField, MaskField, NetworkRow,
  Page, PortField, PrefixField, SearchField, SecretField, type SecretFieldHandle, Signal, Stage, TextField, type TextFieldHandle, type Verdict,
} from "../src/index.ts";
import { by, drag, place, query, show, tap, toldTo, write } from "./help.tsx";

const press = (...keys: string[]) => {
  for (const key of keys) {
    fireEvent.keyDown(document.activeElement ?? document.body, { key });
  }
};
const come = (element: HTMLElement) => act(() => element.focus());
const part = (name: string) => screen.getByLabelText<HTMLInputElement>(name);

describe("typing into a field of parts", () => {
  it.each([
    ["10.20.30.40", "10.20.30.40"],
    ["172.16.0.1", "172.16.0.1"], // Goes on by itself after 172, and its dot is behind already
    ["1.2.3.4", "1.2.3.4"],
    ["255255255255", "255.255.255.255"],
    ["10a.b2.3.4", "10.2.3.4"],
  ])("an IPv4 address, %s", (typed, is) => {
    const ref = createRef<Ipv4FieldHandle>();
    show(<Ipv4Field label="Address" ref={ref} />);
    come(part("part 1"));
    write(typed);
    expect(ref.current?.value()).toBe(is);
  });

  it.each([
    [<Ipv6Field label="X" key="a" />, "2001:db8:0:1::7", "X: 2001:db8:0:1::7"],
    [<Ipv6Field label="X" key="b" />, "1:2:3:4:5:6:7:8", "X: 1:2:3:4:5:6:7:8"],
    [<Ipv6Field label="X" key="c" />, "::1", "X: ::1"],
    [<CidrField label="X" key="d" />, "172.16.0.0/12", "X: 172.16.0.0/12"],
    [<CidrField label="X" key="e" />, "fd00::/8", "X: fd00::/8"],
    [<MacField label="X" key="f" />, "AA-bb-cc-dd-ee-ff", "X: aa:bb:cc:dd:ee:ff"],
    [<MacField label="X" key="g" />, "aabbccddeeff", "X: aa:bb:cc:dd:ee:ff"],
    [<PortField label="X" key="h" />, "8080", "X"],
    [<HexField label="X" key="i" />, "de ad be ef", "X: deadbeef"],
    [<ColorField label="X" key="j" />, "#00ff7f", "X: #00ff7f"],
    [<CodeField label="X" key="k" letters />, "ab12cd", "X: AB12CD"],
  ])("any other, %#", (ui, typed, label) => {
    const shown = show(ui);
    come(query(".arx-field-input"));
    write(typed);
    expect(shown.stage.registry.list()[0]?.label).toBe(label);
    if (typed === "8080") {
      expect(shown.offered("x")).toMatchObject({ value: 8080 });
    }
  });

  it("a number, or a mask, that is the only part", () => {
    const shown = show(<><PrefixField label="Prefix" /><MaskField label="Mask" /></>);
    come(part("Prefix"));
    write("/16");
    expect(shown.offered("prefix")).toMatchObject({ value: 16 });
    come(part("Mask"));
    write("255.255.");
    expect(document.querySelectorAll(".arx-field-text")[1]?.textContent).toBe("255.255."); // Not one yet, but it is seen
    expect(shown.offered("mask")).toMatchObject({ value: 24 });
    write("0.0");
    expect(shown.offered("mask")).toMatchObject({ value: 16, label: "Mask: 255.255.0.0" });
  });

  it("all of it at once, also a digit that is there already, and nothing that isn't one", () => {
    const change = vi.fn();
    const shown = show(<Ipv4Field label="Address" onChange={change} />);
    fireEvent.paste(part("part 3"), { clipboardData: { getData: () => " 10.1.2.3\n" } });
    expect(change).toHaveBeenCalledExactlyOnceWith("10.1.2.3", true, by);
    fireEvent.paste(part("part 3"), { clipboardData: { getData: () => "nothing" } });
    expect(shown.offered("address")).toMatchObject({ label: "Address: 10.1.2.3" });
  });

  it("from the browser itself, as a code from a message", () => {
    const done = vi.fn();
    show(<CodeField label="Code" onDone={done} />);
    expect(part("box 1").autocomplete).toBe("one-time-code");
    fireEvent.input(part("box 1"), { target: { value: "407815" } });
    expect(done).toHaveBeenCalledExactlyOnceWith("407815", by);
  });

  it("goes back with Backspace, and between the parts with the arrows", () => {
    const shown = show(<><Ipv4Field label="Address" defaultValue="1.2.3.4" /><Button label="Ok" /></>);
    come(part("part 3"));
    write("25");
    press("Backspace");
    expect(shown.offered("address")).toMatchObject({ label: "Address: 1.2.2.4" });
    press("Backspace", "Backspace");
    expect(document.activeElement).toBe(part("part 2"));
    expect(shown.offered("address")).toMatchObject({ label: "Address: 1.2.0.4" });
    press("ArrowLeft");
    expect(document.activeElement).toBe(part("part 1"));
    press("ArrowUp", "ArrowUp");
    expect(shown.offered("address")).toMatchObject({ label: "Address: 3.2.0.4" });
    press("End", "ArrowRight");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Ok" }));
  });

  it("starts a code over when it wasn't right", () => {
    const ref = createRef<CodeFieldHandle>();
    const shown = show(<CodeField label="Code" digits={3} ref={ref} onDone={() => ref.current?.wrong()} />);
    come(part("box 1"));
    write("123");
    expect(ref.current?.whyNot()).toEqual({ id: "not_right", words: "Not right" });
    expect(document.activeElement).toBe(part("box 1"));
    write("4");
    expect(ref.current?.whyNot()?.id).toBe("incomplete");
    expect(shown.offered("code")).toMatchObject({ label: "Code: 4--" });
  });

  it("is one group with a name, and says what is wrong", () => {
    show(<><Ipv4Field label="Router" kind="private" defaultValue="8.8.8.8" required /><Ipv4Field /></>);
    const group = screen.getByRole("group", { name: "Router" });
    expect(group.getAttribute("aria-describedby")).toBeTruthy();
    expect(document.getElementById(group.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Not private");
    const [first] = group.querySelectorAll("input");
    expect([first?.getAttribute("role"), first?.getAttribute("aria-valuenow"), first?.getAttribute("aria-valuemax")]).toEqual(["spinbutton", "8", "255"]);
    expect([first?.getAttribute("aria-invalid"), first?.getAttribute("aria-required")]).toEqual(["true", "true"]);
    expect(screen.getByRole("group", { name: "Address" })).toBeTruthy();
  });

  it("keeps the part that has the page's focus when the address is opened", () => {
    show(<Ipv6Field label="Router" defaultValue="fe80::1" />);
    expect(query(".arx-field-parts").textContent).toBe("fe80::1");
    const group = part("group 5");
    come(group);
    expect(document.activeElement).toBe(group); // One that "::" stood for
    expect(query(".arx-field-parts").textContent).toBe("fe80:0000:0000:0000:0000:0000:0000:0001");
  });
});

describe("a finger on a field", () => {
  it("holds the part that it taps, and turns it up and down", () => {
    const shown = show(<Ipv4Field label="Address" defaultValue="1.2.3.4" />);
    const cell = query('[data-part="2"]');
    tap(cell);
    expect([shown.stage.focusedStop(), shown.stage.held()]).toEqual([2, true]);
    drag(cell, [[0, 100], [0, 80], [0, 40]]);
    expect(shown.offered("address-part-3")).toMatchObject({ value: 6 });
  });
  it("goes to the digit that it taps", () => {
    const shown = show(<HexField label="Bytes" />);
    const cell = query('[data-part="1"]');
    place(cell, { width: 100, height: 40 });
    tap(cell, 80, 10);
    shown.turn(1);
    expect(shown.offered("bytes")).toMatchObject({ label: "Bytes: 00010000" });
  });
});

describe("a field for text", () => {
  it("is the platform's own input", () => {
    const [change, done] = [vi.fn(), vi.fn()];
    const ref = createRef<TextFieldHandle>();
    show(<><TextField label="Name" placeholder="How you are called" onChange={change} onDone={done} ref={ref} /><TextField label="Mail" kind="email" /></>);
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });
    expect(input.placeholder).toBe("How you are called");
    expect(ref.current?.typing()).toBe(false);
    come(input);
    expect(ref.current?.typing()).toBe(true);
    write("Zoë L");
    expect(change).toHaveBeenLastCalledWith("Zoë L", by);
    press("Enter");
    expect(done).toHaveBeenCalledExactlyOnceWith("Zoë L", by);
    const mail = screen.getByRole<HTMLInputElement>("textbox", { name: "Mail" });
    expect([mail.inputMode, mail.autocomplete]).toEqual(["email", "email"]);
    press("ArrowDown");
    expect(document.activeElement).toBe(mail);
  });

  it("doesn't take more than it may have, and nothing that isn't text", () => {
    const shown = show(<TextField label="Name" maxLength={3} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "a🙂b\tcd" } });
    expect(shown.offered("name")).toMatchObject({ label: "Name: a🙂b" });
    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("a🙂b");
  });

  it("isn't done while it isn't valid, and says why, in the app's words or the kit's", () => {
    const done = vi.fn();
    const validate = (text: string): Verdict => (text === "x" ? { valid: false, why: "Not x" } : text === "y" ? { valid: false, id: "incomplete" } : {});
    show(<TextField label="Name" required validate={validate} onDone={done} />);
    const input = screen.getByRole("textbox");
    const aside = () => query(".arx-field-aside").textContent;
    come(input);
    expect(aside()).toBe("Required");
    expect(query(".arx-field").dataset.arxWrong).toBeUndefined(); // Not wrong yet
    press("Enter");
    expect(query(".arx-field").dataset.arxWrong).toBe("true");
    write("x");
    expect(aside()).toBe("Not x");
    fireEvent.change(input, { target: { value: "y" } });
    expect(aside()).toBe("Not complete");
    fireEvent.change(input, { target: { value: "z" } });
    expect(aside()).toBe("");
    press("Enter");
    expect(done).toHaveBeenCalledExactlyOnceWith("z", by);
  });

  it("shows its letters while the dial is on one, and itself again once somebody types", () => {
    const shown = show(<><TextField label="Name" defaultValue="ab" /><Button label="Ok" /></>);
    const input = screen.getByRole<HTMLInputElement>("textbox");
    expect(document.querySelector(".arx-letters")).toBeNull();
    shown.turn(1);
    expect(query(".arx-letters").textContent).toBe("ab_");
    expect(input.dataset.arxUnseen).toBe("true");
    come(input);
    expect(document.querySelector(".arx-letters")).toBeNull();
    shown.turn(1);
    expect(shown.stage.focusedStop()).toBe(1);
    expect(query(".arx-letters [data-arx-mark]").textContent).toBe("b");
  });

  it("leaves what a person typed only if the app draws it", () => {
    function App(): ReactNode {
      const [name, setName] = useState("ab");
      return <TextField label="Name" value={name} onChange={(text) => setName(text.replaceAll("x", ""))} />;
    }
    const shown = show(<App />);
    const input = screen.getByRole<HTMLInputElement>("textbox");
    fireEvent.change(input, { target: { value: "abxc" } });
    expect(input.value).toBe("abc");
    expect(shown.offered("name")).toMatchObject({ label: "Name: abc" });
  });

  it("a host is in small letters, and says what it is", () => {
    const change = vi.fn();
    show(<HostField label="Server" onChange={change} />);
    const input = screen.getByRole<HTMLInputElement>("textbox");
    fireEvent.change(input, { target: { value: "NAS." } });
    expect(input.value).toBe("nas.");
    expect(change).toHaveBeenLastCalledWith("nas.", false, by);
    fireEvent.change(input, { target: { value: "10.0.0.7" } });
    expect(change).toHaveBeenLastCalledWith("10.0.0.7", true, by);
    expect(query(".arx-field-aside").textContent).toBe("IPv4");
  });

  it("a search says how many it found, also when the list gets others, and shows all again when it goes", () => {
    const list = createRef<import("../src/index.ts").ListHandle>();
    const ui = (rooms: string[], searching = true) => (
      <>
        {searching && <SearchField list={list} />}
        <List title="Rooms" items={rooms.map((label) => ({ label }))} ref={list} />
      </>
    );
    const shown = show(ui(["Bathroom", "Kitchen", "Living room"]));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "ROOM" } });
    expect(query(".arx-field-aside").textContent).toBe("2 found");
    expect(shown.offered("rooms")).toMatchObject({ total: 2, items: [{ id: "bathroom" }, { id: "living-room" }] });
    shown.again(ui(["Bathroom", "Bedroom", "Kitchen", "Living room"]));
    expect(query(".arx-field-aside").textContent).toBe("3 found");
    shown.again(ui(["Bathroom", "Kitchen"], false));
    expect(shown.offered("rooms")).toMatchObject({ total: 2 });
  });
});

describe("a secret", () => {
  const all = (shown: ReturnType<typeof show>) => JSON.stringify([shown.stage.registry.document(), shown.stage.registry.list()]) + document.documentElement.outerHTML;

  it("is never said, neither to others nor in the page itself, on a server or here", () => {
    const logs = (["log", "info", "warn", "error", "debug"] as const).map((name) => vi.spyOn(console, name).mockImplementation(() => {}));
    const shown = show(<><SecretField label="Password" defaultValue="hunter2" now="hunter1" required /><Button label="Ok" /></>);
    const input = query("input") as HTMLInputElement;
    expect([input.type, input.autocomplete, input.value]).toEqual(["password", "current-password", "hunter2"]);
    expect(shown.offered("password")).toEqual({ kind: "action", id: "password", label: "Password: set", enabled: true, required: true });
    expect(shown.operate("password", { op: "set", option: "x" })).toBe("unsupported");
    expect(all(shown)).not.toContain("hunter2");
    fireEvent.change(input, { target: { value: "correct horse" } });
    shown.turn(-2); // From where the caret is
    expect(query(".arx-letters").textContent).toBe(`${"•".repeat(13)}_`);
    expect(all(shown)).not.toContain("correct");
    expect(renderToString(<Stage><SecretField label="Password" defaultValue="hunter2" /></Stage>)).not.toContain("hunter2");
    for (const log of logs) {
      expect(log).not.toHaveBeenCalled();
      log.mockRestore();
    }
  });

  it("is shown by its eye, which the dial comes to after the letters", () => {
    const ref = createRef<SecretFieldHandle>();
    const shown = show(<><SecretField label="Password" defaultValue="ab" ref={ref} /><Button label="Ok" /></>);
    shown.turn();
    shown.turn(3);
    shown.press();
    expect([ref.current?.shows(), shown.stage.held()]).toEqual([true, false]);
    expect((query("input") as HTMLInputElement).type).toBe("text");
    const eye = screen.getByRole("button", { name: "Hide" }); // What a press does now
    tap(eye);
    expect(ref.current?.shows()).toBe(false);
    come(query("input"));
    write("c");
    come(eye); // It is another place by now
    press("Enter");
    expect(ref.current?.shows()).toBe(true);
  });

  it("offers nothing but back while the kit's keyboard is open for it", () => {
    const shown = show(<SecretField label="Password" defaultValue="ab" />, { keyboard: "arx" });
    tap(query(".arx-text-input"));
    expect(shown.ids()).toEqual(["back"]);
    expect(query(".arx-typed-text").textContent).toBe("set••"); // The dots are for the eye, and only that there is something is heard
    tap(screen.getByRole("button", { name: "c" }));
    expect(query(".arx-typed-text").textContent).toBe("set•••");
    expect(query(".arx-typed").outerHTML).not.toContain("abc");
  });
});

describe("the kit's own keyboard", () => {
  const key = (name: string) => tap(screen.getByRole("button", { name }));

  it("opens where there is no other one, and types at its caret", () => {
    const [change, done] = [vi.fn(), vi.fn()];
    const ref = createRef<TextFieldHandle>();
    const shown = show(<TextField label="Name" defaultValue="ab" onChange={change} onDone={done} ref={ref} />, { keyboard: "arx" });
    expect(screen.getByRole<HTMLInputElement>("textbox").inputMode).toBe("none"); // The system's stays away
    act(() => ref.current?.type(1));
    expect(ref.current?.typing()).toBe(true);
    expect(shown.stage.registry.contexts().map((one) => one.id)).toEqual(["main", "name-keys"]);
    key("Shift");
    key("X");
    key("y");
    expect(change).toHaveBeenLastCalledWith("aXyb", by);
    key("Delete");
    expect(change).toHaveBeenLastCalledWith("aXb", by);
    fireEvent.keyDown(query(".arx-typed-text"), { key: "z" }); // A real key after all
    expect(change).toHaveBeenLastCalledWith("aXzb", by);
    expect(shown.operate("name-keyboard", { op: "select", option: "done" })).toBe("done");
    expect(done).toHaveBeenCalledExactlyOnceWith("aXzb", by);
    expect(ref.current?.typing()).toBe(false);
    expect(shown.stage.registry.contexts()).toHaveLength(1);
  });

  it("moves the caret by the dial, and stays open while the text won't do", () => {
    const ref = createRef<TextFieldHandle>();
    const shown = show(<TextField label="Name" required defaultValue="ab" ref={ref} />, { keyboard: "arx" });
    act(() => ref.current?.type());
    shown.turn(-1);
    expect(shown.stage.focused()?.id()).toBe("name-text");
    shown.press();
    shown.turn(-1);
    key("Delete");
    key("Delete");
    expect(ref.current?.value()).toBe("b");
    shown.press();
    act(() => shown.stage.turnTo(shown.stage.focused() as never, 0));
    fireEvent.keyDown(query(".arx-typed-text"), { key: "Backspace" });
    act(() => ref.current?.clear());
    key("Done");
    expect(ref.current?.typing()).toBe(true);
    expect(query(".arx-typed-head").textContent).toContain("Required");
    expect(shown.back()).toBe(true);
    expect(ref.current?.typing()).toBe(false);
  });

  it("types a code box by box and closes with the last, and bytes only when it is done", () => {
    const [done, change] = [vi.fn(), vi.fn()];
    const shown = show(<><CodeField label="Code" digits={3} onDone={done} /><HexField label="Key" bytes={2} onChange={change} /></>, { keyboard: "arx" });
    tap(query('[data-part="1"]'));
    for (const digit of ["4", "0", "7"]) {
      key(digit);
    }
    expect(done).toHaveBeenCalledExactlyOnceWith("407", by);
    expect(shown.stage.registry.contexts()).toHaveLength(1);
    const cell = document.querySelectorAll<HTMLElement>('[data-part="1"]')[1];
    tap(cell as HTMLElement);
    key("f");
    key("e");
    expect(change).not.toHaveBeenCalled();
    key("Done");
    expect(change).toHaveBeenCalledExactlyOnceWith("00fe", by);
    tap(cell as HTMLElement);
    key("1");
    shown.back();
    expect(change).toHaveBeenCalledOnce();
  });

  it("has other keys on a round, a flat and a tiny screen", () => {
    const first = () => query(".arx-keyboard-row").textContent;
    const shown = show(<Keyboard />);
    expect(first()).toBe("abcdefg");
    shown.again(<Keyboard />, { width: 800, height: 480, round: false });
    expect(first()).toBe("qwertyuiop");
    shown.again(<Keyboard />, { width: 128, height: 64, round: false });
    expect(first()).toBe("abcdefghijklm");
  });
});

describe("what a form says about a field", () => {
  it("is drawn beside its label, and told", () => {
    const ref = createRef<Ipv4FieldHandle>();
    const ui = (more: object) => <Ipv4Field label="Address" kind="private" defaultValue="10.0.0.1" ref={ref} {...more} />;
    const shown = show(ui({ changed: true, now: "10.0.0.9" }));
    const aside = () => query(".arx-field-aside").textContent;
    expect(aside()).toBe("Is 10.0.0.9 now");
    expect(screen.getByLabelText("Changed")).toBeTruthy();
    expect(shown.offered("address")).toMatchObject({ changed: true, now: "10.0.0.9" });
    act(() => void shown.operate("address-part-1", { op: "set", value: 8 }));
    expect(aside()).toBe("Not private"); // What is wrong goes first
    expect(ref.current?.isValid()).toBe(false);
    act(() => ref.current?.setNow(""));
    act(() => ref.current?.setChanged(false));
    expect(shown.offered("address")).toMatchObject({ whyNot: { id: "not_private", words: "Not private" } });
    expect(shown.offered("address")).not.toHaveProperty("changed");
  });

  it("is in the words that the stage was given", () => {
    const reasons = { not_private: "Nicht privat", changed_elsewhere: "Jetzt {now}", not_valid: "Geht nicht" };
    const ref = createRef<Ipv4FieldHandle>();
    const shown = show(<Ipv4Field label="A" kind="private" defaultValue="8.8.8.8" ref={ref} />, { reasons });
    expect(query(".arx-field-aside").textContent).toBe("Nicht privat");
    expect(ref.current?.whyNot("x")).toEqual({ id: "not_ipv4", words: "Not an IPv4 address" }); // One that they don't have
    shown.again(<Ipv4Field label="A" defaultValue="8.8.8.8" now="$& 9.9.9.9" ref={ref} />, { reasons });
    expect(query(".arx-field-aside").textContent).toBe("Jetzt $& 9.9.9.9");
  });

  it("is passed by when it is disabled, and says why", () => {
    const shown = show(<><Ipv4Field label="A" disabled whyDisabled="By your provider" /><Button label="Ok" /></>);
    expect(shown.offered("a")).toMatchObject({ enabled: false, why: "By your provider" });
    expect(shown.offered("a-part-1")).toMatchObject({ enabled: false, why: "By your provider" });
    expect(document.querySelectorAll("input:disabled")).toHaveLength(4);
    shown.turn(1);
    expect(shown.stage.focused()?.id()).toBe("ok");
  });
});

describe("a field and the app", () => {
  it("shows what the app says, also when it says the same again", () => {
    const shown = show(<PortField label="Port" value={80} />);
    shown.operate("port", { op: "set", value: 443 });
    expect(shown.offered("port")).toMatchObject({ value: 80 });
  });
  it("keeps the dial on a part when the app gives the other family", () => {
    const shown = show(<><CidrField label="Net" value="fd00::/8" /><Button label="Ok" /></>);
    shown.turn();
    shown.turn(8);
    expect(shown.stage.focusedStop()).toBe(8);
    shown.again(<><CidrField label="Net" value="10.0.0.0/8" /><Button label="Ok" /></>);
    expect([shown.stage.focused()?.id(), shown.stage.focusedStop()]).toEqual(["net", 4]);
  });
  it("half a code is told, so that an app can keep it like any other", () => {
    const [change, done] = [vi.fn(), vi.fn()];
    const code = createRef<CodeFieldHandle>();
    function App(): ReactNode {
      const [value, setValue] = useState("");
      return (
        <CodeField
          label="Code"
          value={value}
          digits={3}
          ref={code}
          onChange={(text, valid) => {
            change(text, valid);
            setValue(text);
          }}
          onDone={(text) => {
            done(text);
            code.current?.wrong("Try again"); // It leaves its own value as it is
          }}
        />
      );
    }
    const shown = show(<App />);
    come(part("box 1"));
    write("12");
    expect(toldTo(change)).toEqual([["1", false], ["12", false]]);
    expect([code.current?.entered(), code.current?.value()]).toEqual(["12", ""]);
    press("ArrowRight");
    write("3");
    expect(change).toHaveBeenLastCalledWith("123", true);
    expect(done).toHaveBeenCalledExactlyOnceWith("123");
    // The app still says 123, and means nothing by it
    expect(shown.offered("code")).toMatchObject({ label: "Code: not set", whyNot: { id: "not_right", words: "Try again" } });
    write("1");
    expect(shown.offered("code")).toMatchObject({ label: "Code: 1--", whyNot: { id: "incomplete" } });
  });
  it("a code is what the app says, which may be half of one", () => {
    const shown = show(<CodeField label="Code" value="1-3" digits={3} />);
    expect(shown.offered("code")).toMatchObject({ label: "Code: 1-3" });
    come(part("box 2"));
    write("2");
    shown.again(<CodeField label="Code" value="1-3" digits={3} />);
    expect(shown.offered("code")).toMatchObject({ label: "Code: 1-3" });
    shown.again(<CodeField label="Code" value="" digits={3} />);
    expect(shown.offered("code")).toMatchObject({ label: "Code: not set" });
  });
});

it("a network says that it is in use, how strong it is and that it needs a password", () => {
  const shown = show(<><NetworkRow name="Attic" dbm={-48} secured inUse onPress={() => {}} /><NetworkRow name="Other" share={0.1} /><Signal dbm={-70} /></>);
  expect(shown.offered("attic")).toMatchObject({ label: "Attic, in use" });
  expect(screen.getByRole("button", { name: "Attic, in use, secured, 3 of 4 bars" })).toBeTruthy();
  expect(shown.ids()).toEqual(["attic"]);
  expect(screen.getByRole("img", { name: "Signal: 2 of 4 bars" })).toBeTruthy();
});

describe("what another project can take", () => {
  it("music has more than one file, and none of them needs React or a DOM", () => {
    const seen = new Set(["music.ts"]);
    for (const file of seen) {
      const source = readFileSync(join(import.meta.dirname, "../src", file), "utf8");
      expect(source, file).not.toMatch(/from "react|document\.|window\.|HTMLElement|Date\.now|performance\./);
      for (const [, next = ""] of source.matchAll(/^(?:import|export) (?!type).*from "([^"]+)"/gm)) {
        seen.add(join(file, "..", next));
      }
    }
    expect(seen.size).toBeGreaterThan(1);
    const { exports } = JSON.parse(readFileSync(join(import.meta.dirname, "../package.json"), "utf8")) as { exports: Record<string, unknown> };
    expect(exports["./music"]).toBeTruthy();
  });

  it.each(["net", "colour", "letters", "scales"])("%s needs nothing else, and no DOM", (name) => {
    const source = readFileSync(join(import.meta.dirname, `../src/${name}.ts`), "utf8");
    expect(source).not.toMatch(/^import|\bfrom "|document\.|window\.|HTMLElement/m);
    const { exports } = JSON.parse(readFileSync(join(import.meta.dirname, "../package.json"), "utf8")) as { exports: Record<string, unknown> };
    expect(exports[`./${name}`]).toBeTruthy();
  });
});

it("everything is drawn on a tiny screen too", () => {
  for (const one of specimens) {
    const shown = show(one.screen ? one.view() : <Page>{one.view()}</Page>, { width: 128, height: 64, round: false, skin: "ink" });
    expect(document.querySelectorAll("[class*=arx-]").length, one.name).toBeGreaterThan(3);
    shown.turn(1);
    shown.press();
    shown.turn(1);
    shown.unmount();
  }
});
