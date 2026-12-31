// The catalogue's cases for A2UI, all of them. A2UI_RECORD=1 pnpm vitest run test/a2ui-cases.test.tsx writes down what comes of each step, for a person to read before it counts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { folder } from "../scripts/where.ts";
import * as tables from "../src/generated/a2ui.ts";
import { BadPattern, isFound, lookFor } from "../src/a2ui/pattern.ts";
import { Agent, type Case, type Step } from "./a2ui.tsx";
import { near } from "./entries.tsx";

const record = process.env.A2UI_RECORD === "1";
const place = join(folder, "a2ui/cases");
const read = (name: string): unknown => JSON.parse(readFileSync(join(place, name), "utf8"));
const files = readdirSync(place).filter((name) => name.endsWith(".json") && !["functions.json", "patterns.json"].includes(name));

/** JSON with what fits on a line on one line, so that a person can read a change to it. */
function laidOut(value: unknown, indent = ""): string {
  const flat = JSON.stringify(value, null, 1).replace(/\n\s*/g, " ").replace(/([[{]) | (?=[\]}])/g, (_, open: string | undefined) => open ?? "");
  const text = JSON.stringify(value);
  if (typeof value !== "object" || value === null || text.length + indent.length <= 180) {
    return typeof value === "object" && value !== null ? spaced(value) : flat;
  }
  const more = `${indent}  `;
  const inside = Array.isArray(value) ? value.map((one) => more + laidOut(one, more)) : Object.entries(value).map(([key, one]) => `${more}${JSON.stringify(key)}: ${laidOut(one, more)}`);
  return Array.isArray(value) ? `[\n${inside.join(",\n")}\n${indent}]` : `{\n${inside.join(",\n")}\n${indent}}`;
}
const spaced = (value: unknown): string =>
  Array.isArray(value) ? `[${value.map(spaced).join(", ")}]` : typeof value === "object" && value !== null ? `{${Object.entries(value).map(([key, one]) => `${JSON.stringify(key)}: ${spaced(one)}`).join(", ")}}` : JSON.stringify(value);
const write = (name: string, value: unknown) => writeFileSync(join(place, name), `${laidOut(value)}\n`);

afterEach(cleanup);

describe.each(files)("A2UI: %s", (file) => {
  const all = read(file) as { about: string; cases: Case[] };
  it.each(all.cases.map((one) => [one.name, one] as const))("%s", (_, one) => {
    vi.spyOn(console, "error").mockImplementation((...words) => {
      throw new Error(words.join(" "));
    });
    const agent = new Agent(one.app);
    let [shows, offers]: [Step["shows"], Step["offers"]] = [{}, {}];
    for (const [i, step] of one.steps.entries()) {
      const { gives, sends, opened, another_key: another, ...now } = agent.step(step);
      if (record) {
        const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
        const { send, do: doing } = step;
        one.steps[i] = {
          ...(send === undefined ? {} : { send }),
          ...(doing ? { do: doing } : {}),
          ...(gives === undefined ? {} : { gives }),
          ...(sends.length ? { sends } : {}),
          ...(opened.length ? { opened } : {}),
          ...(another.length ? { another_key: another } : {}),
          ...(same(now.shows, shows) ? {} : { shows: now.shows }),
          ...(same(now.offers, offers) ? {} : { offers: now.offers }),
        };
        ({ shows, offers } = now);
        continue;
      }
      shows = step.shows ?? shows;
      offers = step.offers ?? offers;
      const said = `step ${i}. ${one.why}`;
      const came = { gives: step.gives, sends: step.sends ?? [], opened: step.opened ?? [], another_key: step.another_key ?? [] };
      expect(near({ gives, sends, opened, another_key: another }, came), said).toEqual(came);
      expect(near(now.shows, shows), said).toEqual(shows);
      expect(near(now.offers, offers), said).toEqual(offers);
    }
    vi.restoreAllMocks();
    if (record) {
      write(file, all);
    }
  });
});

interface Functions {
  data: Record<string, unknown>;
  calls: { call: unknown; gives?: unknown; error?: string }[];
}
describe("A2UI: functions.json", () => {
  const all = read("functions.json") as Functions;
  it.each(all.calls.map((one) => [JSON.stringify(one.call).slice(0, 120), one] as const))("%s", (_, one) => {
    const agent = new Agent();
    const { basic, arxenal } = tables.catalogs;
    agent.step({ send: { version: "1.0", createSurface: { surfaceId: "main", catalogId: basic, dataModel: all.data, components: [{ id: "root", "@catalogId": arxenal, component: "Page", children: ["go"] }, { id: "words", component: "Text", text: "Go" }, { id: "go", component: "Button", child: "words", action: { event: { name: "is", context: { is: one.call } } } }] } } });
    const { sends } = agent.step({ do: { on: "main", operate: { id: "go", op: "invoke" } } });
    const message = sends[0]?.message as { action?: { context: { is: unknown } }; error?: { message: string } };
    expect(sends).toHaveLength(1);
    if (record) {
      Object.assign(one, message.action ? { gives: message.action.context.is } : { error: message.error?.message });
      write("functions.json", all);
      return;
    }
    expect(message.action ? { gives: message.action.context.is } : { error: message.error?.message }).toEqual("error" in one ? { error: one.error } : { gives: one.gives });
  });
});

describe("A2UI: patterns.json", () => {
  const all = read("patterns.json") as { patterns: { pattern: string; found: string[]; not_found: string[]; work: { found: number[]; not_found: number[] } }[]; none: string[] };
  it.each(all.patterns.map((one) => [one.pattern, one] as const))("%s", (pattern, one) => {
    const { found, not_found: others } = one;
    expect(found.filter((text) => !isFound(pattern, text))).toEqual([]);
    expect(others.filter((text) => isFound(pattern, text))).toEqual([]);
    // The engine's own agrees, where a pattern can't make it slow
    const own = new RegExp(pattern, "u");
    expect([...found, ...others].filter((text) => text.length < 20 && own.test(text) !== found.includes(text))).toEqual([]);
    const took = (texts: string[]) => texts.map((text) => lookFor(pattern, text).work);
    if (record) {
      one.work = { found: took(found), not_found: took(others) };
      write("patterns.json", all);
    }
    // Counted alike everywhere, to the last one (263). With just as much it is found, and with one less it isn't looked for
    expect({ found: took(found), not_found: took(others) }).toEqual(one.work);
    for (const text of [...found, ...others]) {
      const { found: is, work } = lookFor(pattern, text);
      const most = (all: number) => ({ pattern_work: all, pattern_steps: tables.limits.pattern_steps });
      expect(lookFor(pattern, text, most(work))).toEqual({ found: is, work });
      expect(lookFor(pattern, text, most(work - 1))).toEqual({ found: null, work: work - 1 });
    }
  });
  it.each(all.none)("%s can't be read", (pattern) => {
    expect(() => isFound(pattern, "")).toThrow(BadPattern);
    expect(lookFor(pattern, "").work).toBe(0);
  });
});
