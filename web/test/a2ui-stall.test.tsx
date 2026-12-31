// What an agent could send so that a page stands still, and what it could find out by what it is told. The bounds of time are generous: what counts is what is counted
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "@testing-library/react";
import { A2uiRenderer, type Entry, type Limits } from "../src/a2ui.ts";
import { BadPattern, isFound, Patterns } from "../src/a2ui/pattern.ts";
import { limits } from "../src/generated/a2ui.ts";
import { catalogs } from "../src/generated/a2ui.ts";
import { Agent, written } from "./a2ui.tsx";

afterEach(cleanup);

const LONG = "a".repeat(4096);
/** Letters that are in none of these texts, for a class with much to look at. */
const others = "bcdefghijklmnopqrstuvwxyzBCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const took = (doing: () => void): number => {
  const from = performance.now();
  doing();
  return performance.now() - from;
};

describe("a pattern that means to take long", () => {
  const nothing = [
    "(?:(?:(?:){5000}){5000}){5000}", "(((){5000}){5000}){5000}", "(?:(?:(?:a{5000}){0}){5000}){5000}", "(?:(?:(?:(?:)*)*)*)*", `${"(?:".repeat(40)}${")*".repeat(40)}`,
  ];
  it.each(nothing)("%s is nothing, however often", (pattern) => {
    const all = new Patterns({ ...limits, patterns_work: limits.pattern_work });
    expect(all.find(pattern, "")).toBe(true);
    expect(limits.pattern_work - all.left).toBeLessThan(1000);
  });

  const slow: [string, string][] = [
    ["(?=(?:a?){2490})".repeat(14) + "b", LONG],
    ["^(?:(?=[^x]{900})a){900}b", LONG],
    ["(?:(?=(?:a?){2400})a){1000}b", LONG],
    [`(?!${"(?:a|a)?".repeat(20)}b)` + "(?:a?){2000}b", LONG],
    ["(?:a?){2499}b", LONG],
    ["(?:(?:a*)*)*b", LONG],
    ["(?:(?:a+)+){1000}b", LONG],
    ["(?:(?:|){2}){1200}b", LONG],
    ["(?:(?:(?:|){50}){50}){50}", ""],
    ["(?:a|a|a|aa|aaa){400}b", LONG],
    [`(?:[${others.repeat(3)}a]?){2490}#`, LONG],
    [`(?:[${others.repeat(3)}a]?){2490}#`, "ab".repeat(2048)],
    [`${"[^b]?".repeat(50)}b`, "😀".repeat(4096)],
    ["(?:\\ba?\\B|){800}b", "a ".repeat(2048)],
    [`${"(?:".repeat(60)}a${")".repeat(60)}{4900}b`, LONG],
    [`(?:${"()".repeat(110)}a){4900}b`, LONG],
  ];
  it.each(slow)("%s ends", (pattern, text) => {
    const all = new Patterns({ ...limits, patterns_work: 100 * limits.pattern_work });
    const time = took(() => {
      try {
        all.find(pattern, text);
      } catch (error) {
        expect(error).toBeInstanceOf(BadPattern);
      }
    });
    // It may go beyond by the one thing that was too much: one class
    expect(100 * limits.pattern_work - all.left).toBeLessThanOrEqual(limits.pattern_work + 256);
    expect(time).toBeLessThan(1000);
  });

  it("counts what looks ahead in the same steps, once for all its copies", () => {
    expect(isFound("(?=a{4000}|a)a", "aa")).toBe(true);
    expect(() => isFound("(?=a{2600}|a)(?=a{2600}|a)a", "aa")).toThrow(BadPattern);
    expect(isFound("^(?:(?=a{100})a){1000}", LONG)).toBe(true);
  });

  it("does no more than so much for all together, and what is known counts again", () => {
    const all = new Patterns({ ...limits, patterns_work: 10_000 });
    expect(all.find("a+b", "aab")).toBe(true);
    const took = 10_000 - all.left;
    expect(all.find("a+b", "aab")).toBe(true);
    expect(all.left).toBe(10_000 - 2 * took);
    expect(all.find("a+b", "aab", true)).toBe(true); // Who draws it asks the same once more
    expect(all.left).toBe(10_000 - 2 * took);
    expect(() => all.find("a{5000}", "a")).toThrow(BadPattern);
    expect(all.left).toBe(10_000 - 2 * took); // What is too long has taken nothing
    expect(() => all.find("(?:a?){2000}b", LONG)).toThrow(BadPattern);
    expect(all.left).toBe(0);
    expect(() => all.find("a", "a")).toThrow(BadPattern); // Nothing is left
    expect(() => all.find("a+b", "aab")).toThrow(BadPattern);
    expect(all.find("a+b", "aab", true)).toBe(true);
  });

  it("finds what the engine's own finds", () => {
    let seed = 7;
    const next = (below: number) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return Math.floor((seed / 2 ** 32) * below);
    };
    const pick = (all: readonly string[]) => all[next(all.length)] ?? "";
    const row = (depth: number, ahead: boolean): string => Array.from({ length: next(4) }, () => item(depth, ahead)).join("");
    const either = (depth: number, ahead: boolean): string => Array.from({ length: 1 + next(2) }, () => row(depth, ahead)).join("|");
    const item = (depth: number, ahead: boolean): string => {
      const count = pick(["", "", "*", "+", "?", "{2}", "{0}", "{1,3}", "{0,2}", "{2,}", "*?"]);
      const kind = next(depth > 0 ? 8 : 5);
      return kind < 3 ? pick(["a", "b", ".", "[ab]", "[^a]", "\\w", "\\s"]) + count : kind < 5 ? pick(["^", "$", "\\b", "\\B"]) : kind === 7 && !ahead ? `${pick(["(?=", "(?!"])}${either(depth - 1, true)})` : `(?:${either(depth - 1, ahead)})${count}`;
    };
    let found = 0;
    for (let i = 0; i < 3000; i++) {
      const [pattern, text] = [either(3, false), Array.from({ length: next(7) }, () => pick(["a", "b", " ", "\n"])).join("")];
      const own = new RegExp(pattern, "u").test(text);
      expect([pattern, text, isFound(pattern, text)]).toEqual([pattern, text, own]);
      found += own ? 1 : 0;
    }
    expect(found).toBeGreaterThan(500);
    expect(found).toBeLessThan(2900);
  });
});

const create = (components: unknown[], dataModel: unknown = {}, catalogId = catalogs.arxenal) => ({ version: "1.0", createSurface: { surfaceId: "main", catalogId, components, dataModel } });
const update = (...components: unknown[]) => ({ version: "1.0", updateComponents: { surfaceId: "main", components } });
const data = (value: unknown, path = "/") => ({ version: "1.0", updateDataModel: { surfaceId: "main", path, value } });
const page = (...children: string[]) => ({ id: "root", component: "Page", children });
const text = (id: string, value: unknown) => ({ id, component: "Text", text: value });
const field = (id: string, path: string, more: object = {}) => ({ id, component: "TextField", label: id, value: { "@path": path }, ...more });
const call = (name: string, args: object) => ({ "@call": name, catalogId: catalogs.basic, args });
const matches = (value: unknown, pattern: string) => ({ condition: call("regex", { value, pattern }) });
const list = (path: string) => ({ componentId: "one", path });

function open(limits: Partial<Limits> = {}) {
  const sent: string[] = [];
  const renderer = new A2uiRenderer({ now: () => 0, limits, send: (message) => void sent.push("error" in message ? String(message.error.message) : JSON.stringify(message)) });
  const entry = (id: string): Entry => {
    const look = (all: readonly Entry[]): Entry[] => all.flatMap((one) => [one, ...look(one.children ?? [])]);
    const found = look(renderer.shown("main") ?? []).find((one) => one.id === id || one.label === id);
    if (!found) {
      throw new Error(`No ${id}`);
    }
    return found;
  };
  /** What went out by this. */
  const does = (doing: () => void): string[] => {
    sent.length = 0;
    doing();
    return [...sent];
  };
  return {
    renderer, entry,
    send: (...messages: unknown[]) => does(() => renderer.receive(messages)),
    tell: (id: string, name: string, ...given: unknown[]) => does(() => (entry(id)[name] as (...all: unknown[]) => void)(...given)),
    screen: () => JSON.stringify((renderer.shown("main") ?? []).map(written)),
  };
}

describe("a message that means to take long", () => {
  const ids = Array.from({ length: 999 }, (_, i) => `f${i}`);
  // Each another one, so that nothing is known from before
  const slow = (i: number) => `(?:a?){${2000 + (i % 400)}}b${i}`;

  it("has an end, however many patterns are in it, and so has each letter that is typed after it", () => {
    const { send, tell, renderer, entry } = open();
    const all = [page(...ids), ...ids.map((id, i) => field(id, `/${id}`, { "@checks": [matches({ "@path": "/long" }, slow(i)), matches({ "@path": `/${id}` }, "^a*$")] }))];
    expect(took(() => void send(create(all, { long: LONG })))).toBeLessThan(3000);
    expect(took(() => void tell("f0", "on_change", "aaa"))).toBeLessThan(3000);
    // Drawing asks each field again what is wrong with what is there
    expect(took(() => (renderer.shown("main")?.[0]?.children ?? []).forEach((one) => (one.validate as (text: string) => unknown)("")))).toBeLessThan(3000);
    expect(took(() => void (entry("f1").validate as (text: string) => unknown)("other"))).toBeLessThan(1000);
  });
  it("has an end with many patterns in one component", () => {
    const { send } = open();
    const some = ids.map((_, i) => call("regex", { value: { "@path": "/long" }, pattern: slow(i) }));
    const either = { condition: call("or", { values: some }) };
    expect(took(() => void send(create([page("x", "y"), field("x", "/x", { "@checks": [either] }), text("y", call("formatString", { value: ids.map((_, i) => `\${regex(value: /long, pattern: '${slow(i)}')}`).join("") }))], { long: LONG })))).toBeLessThan(3000);
  });
  it("looks through 1000 fields as people write them", () => {
    const { send, renderer } = open();
    const mail = { condition: call("email", { value: { "@path": "/mail" } }) };
    expect(send(create([page(...ids), ...ids.map((id, i) => field(id, "/mail", { "@checks": [mail, matches({ "@path": "/mail" }, `^(?=.*[a-z])(?!.*x${i}x)[^\\s]{8,64}$`)] }))], { mail: "ada.lovelace@mail.example.com" }))).toEqual([]);
    for (const one of renderer.shown("main")?.[0]?.children ?? []) {
      expect((one.validate as (text: string) => unknown)("ada.lovelace@mail.example.com")).toEqual({ valid: true });
    }
  });
  it("says that it can't be read what takes too long, and not that nothing was found", () => {
    const { send, entry } = open();
    expect(send(create([page("x"), field("x", "/x", { "@checks": [matches({ "@path": "/x" }, "(?:a?){2400}b")] })], { x: LONG }))).toEqual(["x.@checks: The pattern can't be read."]);
    expect((entry("x").validate as (text: string) => unknown)(LONG)).toEqual({ valid: false, why: "The pattern can't be read." });
    expect((entry("x").validate as (text: string) => unknown)("ab")).toEqual({ valid: true });
  });
  it("reads a long row of digits once", () => {
    const { send } = open();
    expect(took(() => void send(create([page("x"), { id: "x", component: "Slider", label: "x", value: { "@path": "/x" } }], { x: `${"1".repeat(200_000)}x` })))).toBeLessThan(1000);
  });
  it("doesn't go through a text of millions for each pattern", () => {
    const { send } = open();
    expect(took(() => void send(create([page(...ids), ...ids.map((id) => field(id, `/${id}`, { "@checks": [matches({ "@path": "/long" }, "a")] }))], { long: "a".repeat(5_000_000) })))).toBeLessThan(3000);
  });
  it("tells nothing by how much there was to do for what was typed", () => {
    const after = (typed: string) => {
      const { send, tell } = open();
      // Whatever `x` is, what `y` has to look for is the same
      send(create([page("x", "y"), field("x", "/x", { "@checks": [{ condition: call("or", { values: Array.from({ length: 8 }, (_, i) => call("regex", { value: { "@path": "/x" }, pattern: `(?:a?){2400}b${i}` })) }) }] }), field("y", "/y")]));
      return [tell("x", "on_change", typed), send(update(field("y", "/y", { "@checks": [matches({ "@path": "/long" }, "^(?:a?){300}$"), matches({ "@path": "/z" }, "^$")] })))];
    };
    expect(after("a".repeat(1000))).toEqual(after("b"));
    expect(after("b")).toEqual([[], []]);
  });
});

describe("the numbers of a list", () => {
  const things = (...names: string[]) => names.map((name) => ({ name }));
  const button = { id: "one", component: "Button", label: { "@path": "name" }, onPress: { event: { name: "press", context: { name: { "@path": "name" } } } } };

  it("never go to another thing, also after more lists than are remembered", () => {
    const { send, entry, renderer } = open({ drawn: 20 });
    const all = { id: "all", component: "Card", children: list("/all") };
    send(create([page("all"), all, button], { all: things("A", "B") }));
    const press = entry("A").on_press as () => void;
    const keys = [entry("A").id, entry("B").id];
    // The list isn't shown, and ever new lists are
    send(update(page("outer"), { id: "outer", component: "Column", "@catalogId": catalogs.basic, children: { componentId: "inner", path: "/lists" } }, { id: "inner", component: "Card", children: list("in") }));
    for (let i = 0; i < 40; i++) {
      send(data([{ id: `list${i}`, in: things("X") }], "/lists"));
    }
    send(data(things("C", "D"), "/all"), update(page("all")));
    expect(keys).not.toContain(entry("C").id);
    expect(keys).not.toContain(entry("D").id);
    const sent: unknown[] = [];
    renderer.subscribe(() => sent.push(1));
    press();
    expect(sent).toEqual([]);
  });
  it("stay while not too many others were there", () => {
    const { send, entry } = open();
    send(create([page("all"), { id: "all", component: "Card", children: list("/all") }, button], { all: things("A", "B") }));
    const id = entry("B").id;
    send(update(page()), data(things("B"), "/all"), update(page("all")));
    expect(entry("B").id).toBe(id);
  });
});

describe("a place that becomes secret", () => {
  const secret = { id: "pass", component: "SecretField", label: "pass", value: { "@path": "/pass" } };
  it.each([
    ["one of ours", secret],
    ["one of the basic catalog", { id: "pass", "@catalogId": catalogs.basic, component: "TextField", label: "pass", variant: "obscured", value: { "@path": "/pass" } }],
  ])("is shown nowhere else from the first moment on: %s", (_, made) => {
    const { send, screen, renderer, tell } = open();
    const seen: string[] = [];
    renderer.subscribe(() => seen.push(screen()));
    send(create([page("before", "whole", "pass"), text("before", { "@path": "/pass" }), text("whole", call("formatString", { value: "${/}" })), made], { pass: "hunter2", name: "ada" }));
    tell("pass", "on_change", "hunter3");
    expect(seen).toHaveLength(2);
    // Once, in the field itself
    expect(seen.map((one) => one.split("hunter").length - 1)).toEqual([1, 1]);
    expect(seen[0]).toContain("ada");
  });
  it("is so for what was typed into a plain field there before", () => {
    const { send, screen, tell } = open();
    send(create([page("before", "pass"), text("before", { "@path": "/pass" }), field("pass", "/pass")]));
    tell("pass", "on_change", "hunter2");
    expect(send(update(secret))).toEqual([]);
    expect(screen().split("hunter2")).toHaveLength(2);
  });
  it("is so for each thing of a list", () => {
    const { send, screen } = open();
    send(create([{ id: "root", component: "Page", children: list("/all") }, { id: "one", component: "Card", children: ["before", "pass"] }, text("before", { "@path": "pass" }), { ...secret, value: { "@path": "pass" } }], { all: [{ pass: "hunter1" }, { pass: "hunter2" }] }));
    expect(screen().split("hunter")).toHaveLength(3);
    send(data([{ pass: "hunter1" }, { pass: "hunter2" }, { pass: "hunter3" }], "/all"));
    expect(screen().split("hunter")).toHaveLength(4);
  });
});

describe("a fault", () => {
  const wrong = "What level.value is bound to has to be a number.";
  const start = () => {
    const all = open();
    expect(all.send(create([page("x", "level"), field("x", "/x"), { id: "level", component: "Slider", label: "level", value: { "@path": "/x" } }], { x: "no" }))).toEqual([wrong]);
    return all;
  };
  it("is told once, also if it goes by what a person typed in between", () => {
    const { send, tell } = start();
    expect(tell("x", "on_change", "nor this")).toEqual([]);
    expect(send(data("no", "/x"))).toEqual([]);
    // Right by what the agent itself said: then it is another one
    expect(send(data(1, "/x"))).toEqual([]);
    expect(send(data("no", "/x"))).toEqual([wrong]);
  });
  it("doesn't tell by that whether what was typed was right", () => {
    const after = (typed: string) => {
      const { send, tell } = start();
      return [tell("x", "on_change", typed), send(data("no", "/x"))];
    };
    expect(after("5")).toEqual(after("nor this"));
  });
  it("isn't told of a component that is only there because of what was typed", () => {
    const after = (typed: string) => {
      const { send, tell } = open();
      send(create([page("x", "dots", "last"), field("x", "/x"), { id: "dots", component: "Dots", count: { "@path": "/x" }, now: call("formatDate", { value: "zz", format: "d" }) }, text("last", "")]));
      return [tell("x", "on_change", typed), send(update(text("last", call("formatDate", { value: "zz", format: "d" }))))];
    };
    expect(after("5")).toEqual([[], ["last.text: This is no date."]]);
    expect(after("abc")).toEqual(after("5"));
  });
  it("of a list is told again once it was right, whatever was typed into what is in it", () => {
    const { send, tell } = open();
    const no = "What root.children is bound to has to be a list.";
    expect(send(create([{ id: "root", component: "Page", children: list("/all") }, field("one", "/x")], { all: 1 }))).toEqual([no]);
    send(data([1], "/all"));
    tell("one-1", "on_change", "typed");
    expect(send(data(1, "/all"))).toEqual([no]);
  });
  it("of a check is told once as well", () => {
    const { send, tell } = open();
    expect(send(create([page("x"), field("x", "/x", { "@checks": [{ condition: call("formatDate", { value: { "@path": "/x" }, format: "d" }) }] })], { x: "no" }))).toEqual(["x.@checks: This is no date."]);
    expect(tell("x", "on_change", "nor this")).toEqual([]);
    expect(send(data("no", "/x"))).toEqual([]);
  });
});

describe("a fader of a surface that has no id", () => {
  const surface = (faders: unknown) => ({ id: "play", component: "XyzSurface", label: "play", mode: "faders", faders });
  it.each([["in the data", { "@path": "/faders" }], ["written there", [{ value: 0.1 }, { label: "Mix", value: 0.2 }, { label: "!", value: 0.3 }]]])("keeps what a person changed: %s", (_, faders) => {
    const agent = new Agent();
    agent.step({ send: create([page("play"), surface(faders)], { faders: [{ value: 0.1 }, { label: "Mix", value: 0.2 }, { label: "!", value: 0.3 }] }) });
    for (const [id, value] of [["play-fader-1", 0.5], ["play-mix", 0.6], ["play-fader-3", 0.7]] as const) {
      const step = agent.step({ do: { on: "main", operate: { id, op: "set", value } } });
      expect(step.gives).toBe("done");
    }
    expect((agent.entry("main", "play").faders as { value: number }[]).map(({ value }) => value)).toEqual([0.5, 0.6, 0.7]);
  });
});
