// What the cases of the catalogue can't say: what is drawn, an app that does something while it is told, and messages that nobody would write
import { act, cleanup, render } from "@testing-library/react";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { folder } from "../scripts/where.ts";
import { weigh } from "../scripts/weigh.ts";
import { A2uiRenderer, A2uiSurface, type Entry, type Outgoing } from "../src/a2ui.ts";
import { catalogs, errors as told, functions } from "../src/generated/a2ui.ts";
import { Agent, type Case } from "./a2ui.tsx";
import { hasItsOwn, operationsOf, unlikeNew } from "./made.tsx";

const create = (components: unknown[], dataModel: unknown = {}, more: object = {}) => ({ version: "1.0", createSurface: { surfaceId: "main", catalogId: catalogs.arxenal, components, dataModel, ...more } });
const page = (...children: string[]) => ({ id: "root", component: "Page", children });
const update = (...components: unknown[]) => ({ version: "1.0", updateComponents: { surfaceId: "main", components } });
const button = (id: string, name = id) => ({ id, component: "Button", label: id, onPress: { event: { name } } });

afterEach(cleanup);

describe("a surface on the web", () => {
  it("draws words as words", () => {
    const agent = new Agent();
    const words = '<img src=x onerror="alert(1)"><a href="javascript:alert(1)">Go</a>';
    agent.step({ send: create([page("a", "b", "c"), { id: "a", component: "Text", text: words }, { id: "b", component: "Button", label: words }, { id: "c", component: "CodeBlock", text: words }]) });
    const root = agent.stage("main").root;
    expect(root?.querySelector("img, a, script")).toBeNull();
    expect(root?.textContent).toContain(words);
  });

  it("stays the same element while its options change, and wherever its thing goes in a list", () => {
    const agent = new Agent();
    agent.step({ send: create([{ id: "root", component: "Page", children: { componentId: "one", path: "/all" } }, { id: "one", component: "Button", label: { "@path": "name" } }], { all: [{ name: "A" }, { name: "B" }] }) });
    const second = [...(agent.stage("main").root?.querySelectorAll("button") ?? [])].at(-1);
    agent.step({ send: { version: "1.0", updateDataModel: { surfaceId: "main", path: "/all", value: [{ name: "B" }] } } });
    const [only] = agent.stage("main").root?.querySelectorAll("button") ?? [];
    expect(only).toBe(second);
    agent.step({ send: { version: "1.0", updateDataModel: { surfaceId: "main", path: "/all/0/name", value: "C" } } });
    expect(only?.textContent).toBe("C");
  });

  it("takes messages that an app hands in while it is told of an action", () => {
    const sent: Outgoing[] = [];
    const renderer: A2uiRenderer = new A2uiRenderer({
      now: () => 0,
      send: (message) => {
        sent.push(message);
        if ("action" in message) {
          renderer.receive([update({ id: "x", component: "Nothing" }), { version: "1.0", deleteSurface: { surfaceId: "main" } }]);
          expect(sent).toHaveLength(1); // One after the other
        }
      },
    });
    render(<StrictMode><A2uiSurface renderer={renderer} surfaceId="main" /></StrictMode>);
    act(() => renderer.receive(create([page("go"), button("go")])));
    act(() => document.querySelector<HTMLElement>("button")?.click());
    expect(sent.map((one) => Object.keys(one)[1])).toEqual(["action", "error"]);
    expect(document.querySelector(".arx-stage")).toBeNull();
  });

  it("does nothing for a press on what was something else when it was drawn", () => {
    const agent = new Agent();
    agent.step({ send: create([page("go"), button("go", "old")]) });
    const old = agent.entry("main", "go").on_press as () => void;
    agent.step({ send: update(button("go", "new")) });
    act(old);
    expect(agent.sent).toEqual([]);
  });

  it("says that a list is bound to no place once a person changes it, and goes on", () => {
    const agent = new Agent();
    agent.step({ send: create([page("steps"), { id: "steps", component: "StepSequencer", steps: 4, rows: [{ id: "kick", label: "Kick" }], on: { "@path": "/a~" } }]) });
    const [one] = agent.stage("main").registry.list();
    agent.sent.length = 0;
    act(() => void agent.stage("main").operate(one?.id ?? "", { op: "flip", on: true }));
    expect(agent.sent.map(({ message }) => Object.keys(message)[1])).toContain("error");
  });

  it("gives the app's own stage around it nothing, and takes nothing from it", () => {
    const agent = new Agent();
    agent.step({ send: [create([page("go", "ask"), button("go"), { id: "ask", component: "Dialog", title: "Pay?", buttons: [{ label: "Yes" }] }]), { version: "1.0", createSurface: { surfaceId: "other", catalogId: catalogs.arxenal, components: [page("go"), button("go")] } }] });
    expect(agent.stage("main").isCovered()).toBe(true);
    expect(agent.stage("other").isCovered()).toBe(false);
    expect(agent.stage("other").registry.list().map(({ id }) => id)).toEqual(["go"]);
  });
});

/** Numbers that are the same each time. */
function numbers(seed: number): (below: number) => number {
  let now = seed;
  return (below) => {
    now = (Math.imul(now, 1664525) + 1013904223) >>> 0;
    return Math.floor((now / 2 ** 32) * below);
  };
}
describe("messages that nobody would write", () => {
  const cases = readdirSync(join(folder, "a2ui/cases")).flatMap((name) => (JSON.parse(readFileSync(join(folder, "a2ui/cases", name), "utf8")) as { cases?: Case[] }).cases ?? []);
  const all = cases.flatMap((one) => one.steps.flatMap(({ send }) => (send === undefined ? [] : [send])));
  const odd = [null, 0, -1, 1e308, "", "root", "\u0000", [], {}, true, { "@path": "/" }, { "@path": "" }, { "@call": "formatString", args: {} }, { "@call": "@index" }, { componentId: "root", path: "/" }, "${", "/a~", ["a", "a"], { "@@path": 1 }];

  /** A2UI_SEEDS=600 pnpm vitest run test/a2ui.test.tsx -t "break nothing" */
  const seeds = Number(process.env.A2UI_SEEDS ?? 40);
  /** These are rounded where they are told, are in the middle of something, or know more than they were asked for: see `set-is-made.test.tsx`. */
  const knowsMore = (all: readonly Entry[]): boolean =>
    hasItsOwn(all) || all.some((one) => ["now_playing", "color_picker", "date_picker"].includes(one.component) || (one.component === "date_field" && String(one.value ?? "").length !== 10) || knowsMore([...(one.children ?? []), ...(one.pages ?? []).flatMap(({ children }) => children)]));
  it.each(Array.from({ length: seeds }, (_, i) => i + 1))("break nothing: %i", (seed) => {
    const next = numbers(seed);
    const bend = (value: unknown): unknown => {
      if (next(90) === 0) {
        return odd[next(odd.length)];
      }
      if (Array.isArray(value)) {
        return value.map(bend);
      }
      return typeof value === "object" && value ? Object.fromEntries(Object.entries(value).map(([key, one]) => [next(400) === 0 ? "odd" : key, ["version", "surfaceId", "catalogId"].includes(key) ? one : bend(one)])) : value;
    };
    const errors = vi.spyOn(console, "error");
    const agent = new Agent();
    let drawn = 0;
    const unlike: string[] = [];
    for (let i = 0; i < 60; i++) {
      if (i % 6 === 5) {
        agent.step({ send: { version: "1.0", deleteSurface: { surfaceId: "main" } } }); // Room for another one
      }
      const { shows } = agent.step({ send: bend(all[next(all.length)]) });
      drawn += JSON.stringify(shows).split('"component"').length - 1;
      for (const id of agent.renderer.surfaces()) {
        const list = agent.stage(id).registry.list();
        const one = list[next(Math.max(1, list.length))];
        if (one) {
          const operations = [{ op: "invoke" } as const, ...operationsOf(one)];
          act(() => void agent.stage(id).operate(one.id, operations[next(operations.length)] ?? { op: "invoke" }));
        }
        // What a person did is there, and nothing else is another than if it was made now
        if (agent.renderer.surfaces().includes(id) && !agent.stage(id).isCovered() && !knowsMore(agent.renderer.shown(id) ?? [])) {
          unlike.push(...[unlikeNew(agent, id)].filter((each) => each !== null).map((each) => `message ${i}, ${id}, ${one?.id}: ${each}`));
        }
      }
      for (const { message } of agent.sent) {
        expect(Object.keys(message)).toHaveLength(2);
      }
    }
    expect(errors.mock.calls.map((one) => String(one[0]).slice(0, 300))).toEqual([]);
    expect(unlike).toEqual([]);
    expect(drawn).toBeGreaterThan(20); // It didn't refuse all of it
    errors.mockRestore();
  });
});

describe("what is called with something that it doesn't take", () => {
  const data = { yes: true, no: false, one: 1, big: 1e308, text: "a", empty: "", none: null, list: [true, 1], nothing: [], deep: [[[]]], thing: { valid: true }, date: "2026-12-29", pattern: "(a", much: "a".repeat(5000) };
  const text = (value: string) => ({ version: "1.0", createSurface: { surfaceId: "main", catalogId: catalogs.basic, components: [{ id: "root", component: "Text", text: { "@call": "formatString", args: { value } } }], dataModel: data } });
  /** What is shown, and what the agent is told. Without a page, so that thousands of them take no time. */
  const say = (message: unknown) => {
    const sent: Outgoing[] = [];
    const renderer = new A2uiRenderer({ now: () => 0, send: (one) => void sent.push(one) });
    renderer.receive(message);
    return { words: JSON.stringify(renderer.shown("main") ?? []), errors: sent.map((one) => ("error" in one ? one.error : {})) };
  };

  it.each(["and", "or"])("%s in a template needs a list, and the agent hears that", (name) => {
    for (const values of ["1", "true", "null", "'x'", "/thing", "/text", "/nowhere", "not(value: 1)"]) {
      expect(say(text(`a \${${name}(values: ${values})}`)).errors, values).toEqual([{ code: "EXPRESSION_ERROR", surfaceId: "main", message: `root.text: values of ${name} has to be a list.` }]);
    }
    expect(say(text(`is \${${name}(values: /list)}`)).words).toContain('"is true"');
    expect(say(text(`is \${${name}(values: /nothing)}`)).words).toContain(`"is ${name === "and"}"`);
  });

  /** One of the errors in the contract, with something in its gaps. */
  const known = Object.values(told).map((words) => new RegExp(`^${words.split(/\{\w+\}/).map((one) => one.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^]*")}$`));
  const written = ["1", "-1", "0.5", "1e400", "true", "null", "''", "'x'", "'${'", "'(a'", ...Object.keys(data).map((name) => `/${name}`), "/", ".", "/nowhere", "/a~", "@index()", "and(values: /list)", "regex(value: 'a', pattern: 'a')"];

  it.each([...Object.keys(functions), "@index", "nothing", "constructor", "__proto__"])("%s throws nothing, whatever it is given in a template", (name) => {
    const next = numbers(name.length * 31 + (name.codePointAt(1) ?? 0));
    const own = (Object.hasOwn(functions, name) ? (functions[name] ?? []) : []).map(({ key }) => key);
    const keys = [...own, "value", "values", "offset", "odd", "__proto__", "constructor"];
    const one = (depth: number): string => (depth < 3 && next(6) === 0 ? call(depth + 1) : (written[next(written.length)] ?? ""));
    const call = (depth: number): string => {
      const given = own.filter(() => next(8) > 0);
      const more = next(3) === 0 ? [keys[next(keys.length)] ?? ""] : [];
      return `${depth ? (Object.keys(functions)[next(Object.keys(functions).length)] ?? "") : name}(${[...given, ...more].map((key) => `${key}: ${one(depth)}`).join(", ")})`;
    };
    // Each alone in each place first, and then all at random
    const each = own.flatMap((key) => written.map((value) => `${name}(${own.map((other) => `${other}: ${other === key ? value : "'x'"}`).join(", ")})`));
    for (const expression of [`${name}()`, ...each, ...Array.from({ length: 300 }, () => call(0))]) {
      let came: ReturnType<typeof say> | null = null;
      expect(() => (came = say(text(`\${${expression}}`))), expression).not.toThrow();
      const { errors } = came as unknown as ReturnType<typeof say>;
      for (const { message } of errors) {
        expect(known.some((words) => words.test(String(message))), `${expression}: ${message}`).toBe(true);
      }
    }
  });

  it.each(Object.keys(functions))("%s throws nothing, whatever it is given where it is written out", (name) => {
    const values = [1, -1, 1e308, true, null, "", "x", "(a", [], [1], [true, true], [[]], {}, { value: 1 }, { "@path": "/list" }, { "@path": "/text" }, { "@path": "/nowhere" }, { "@call": "and", args: { values: [true, { "@path": "/list" }] } }, { "@call": "formatString", args: { value: "${and(values: 1)}" } }];
    const own = (functions[name] ?? []).map(({ key }) => key);
    for (const key of own) {
      for (const value of values) {
        for (const other of ["x", 1, { "@path": "/list" }]) {
          const args = Object.fromEntries(own.map((each) => [each, each === key ? value : other]));
          const component = { id: "root", component: "Text", text: { "@call": name, args } };
          expect(() => say({ version: "1.0", createSurface: { surfaceId: "main", catalogId: catalogs.basic, components: [component], dataModel: data } }), JSON.stringify(args)).not.toThrow();
        }
      }
    }
  });
});

describe("a pad that a person adds to a grid", () => {
  const grid = (cells: unknown) => create([page("pads"), { id: "pads", component: "CellGrid", label: "Pads", rows: [{ id: "a" }], columns: [{ id: "1" }, { id: "2" }, { id: "3" }], cells, onAmount: { event: { name: "amount" } } }], { first: false, second: false, much: 0.2 });
  const press = (agent: Agent, column: string, on: boolean) => act(() => (agent.entry("main", "pads").on_change as (...all: unknown[]) => void)("a", column, on, "hand"));
  const turn = (agent: Agent, column: string, amount: number) => act(() => (agent.entry("main", "pads").on_amount as (...all: unknown[]) => void)("a", column, amount, "hand"));
  const shown = (agent: Agent) => JSON.parse(JSON.stringify(agent.entry("main", "pads").cells)) as unknown;
  const first = { row: "a", column: { "@path": "/where" }, on: { "@path": "/first" }, amount: { "@path": "/much" } };
  /** What the data has, as a text that is bound to it says it. */
  const has = (agent: Agent, path: string) => {
    agent.step({ send: update({ id: "root", component: "Page", children: ["pads", "says"] }, { id: "says", component: "Text", text: { "@call": "formatString", catalogId: catalogs.basic, args: { value: `\${${path}}` } } }) });
    return agent.entry("main", "says").text;
  };

  it("writes nothing to where one is bound that was left out", () => {
    const agent = new Agent();
    agent.step({ send: grid([first]) });
    expect(shown(agent)).toEqual([]);
    press(agent, "2", true);
    turn(agent, "2", 0.7);
    press(agent, "2", false);
    press(agent, "2", true);
    expect(shown(agent)).toEqual([{ row: "a", column: "2", on: true, amount: 0.7 }]);
    expect([has(agent, "/first"), has(agent, "/much")]).toEqual(["false", "0.2"]);
  });

  it("keeps what is its own when one before it comes", () => {
    const agent = new Agent();
    agent.step({ send: grid([first, { row: "a", column: "2" }]) });
    turn(agent, "2", 0.4);
    press(agent, "3", true);
    turn(agent, "3", 0.6);
    const now = [{ row: "a", column: "2", amount: 0.4 }, { row: "a", column: "3", on: true, amount: 0.6 }];
    expect(shown(agent)).toEqual(now);
    agent.step({ send: { version: "1.0", updateDataModel: { surfaceId: "main", path: "/where", value: "1" } } });
    expect(shown(agent)).toEqual([{ row: "a", column: "1", on: false, amount: 0.2 }, ...now]);
    press(agent, "1", true); // And this one is bound
    expect(has(agent, "/first")).toBe("true");
  });
});

describe("what it weighs", () => {
  it("is in no page that doesn't ask for it", { timeout: 60_000 }, async () => {
    const { code } = await weigh('import { createRoot } from "react-dom/client";\nimport { Button, Stage } from "@xlinx/arxenal";\ncreateRoot(document.body).render(<Stage><Button label="Save" /></Stage>);\n');
    expect(["updateComponents", "sourceComponentId", "INTEGRITY_ERROR"].filter((word) => code.includes(word))).toEqual([]);
  });
});
