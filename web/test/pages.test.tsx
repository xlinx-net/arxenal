import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "@testing-library/react";
import Ajv from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { camel } from "../scripts/generate.ts";
import type { Affordance, AffordanceDocument, DocumentGroup } from "../src/index.ts";
import { App, asWritten, type Entry, expectNear, moreOf, type Operate, placeOf, walk, wayOf } from "./entries.tsx";
import { folder } from "../scripts/where.ts";

interface PageFile {
  name: string;
  options: Entry[];
  after?: { operate?: Operate; gives?: string; call?: { id: string; method: string } }[];
  /** The sections that the app says. */
  groups?: DocumentGroup[];
  affordances: AffordanceDocument;
  more: Record<string, Record<string, unknown>>;
  reads?: Record<string, string>;
  dial: { starts_at?: string; held?: boolean; stops: string[] };
}
const read = (path: string): unknown => JSON.parse(readFileSync(join(folder, path), "utf8"));
const pages = readdirSync(join(folder, "pages"))
  .filter((name) => name.endsWith(".json"))
  .map((name) => read(`pages/${name}`) as PageFile);

/** What the registry knows besides, and which items are chosen. */
function allOf(one: Affordance): Record<string, unknown> {
  const chosen = one.kind === "list" ? one.items.filter((item) => item.chosen).map((item) => item.id) : [];
  return { ...moreOf(one), ...wayOf(one), ...(chosen.length ? { chosen } : {}) };
}

const withoutNumbers = (document: AffordanceDocument) => ({ ...document, seq: 0, contexts: document.contexts.map((one) => ({ ...one, key: one.key.replace(/\d+$/, "") })) });

describe("a page from the catalogue", () => {
  const schema = read("catalogue.schema.json") as { $defs: object };
  const valid = new Ajv({ strict: false }).compile({ $defs: schema.$defs, $ref: "#/$defs/document" });

  it.each(pages.map((one) => [one.name, one] as const))("%s gives its document, says more, and has its dial", (name, { options, after = [], groups, affordances, more, reads = {}, dial }) => {
    const app = new App(options, { app: name, title: affordances.title, keyboard: "arx", motion: "none", groups });
    const { stage } = app.shown;
    for (const { operate, gives, call } of after) {
      if (operate) {
        const gave = app.operate(operate);
        if (gives) {
          expect(gave).toBe(gives);
        }
      }
      if (call) {
        const one = app.find(call.id) as unknown as Record<string, () => void>;
        act(() => one[camel(call.method)]?.());
      }
    }
    const document = asWritten(JSON.parse(JSON.stringify(stage.registry)) as AffordanceDocument, stage.registry.list()) as AffordanceDocument;
    expect(valid(document), JSON.stringify(valid.errors)).toBe(true);
    expectNear(withoutNumbers(document), withoutNumbers(affordances));
    expectNear(Object.fromEntries(stage.registry.list().map((one) => [one.id, allOf(one)] as const).filter(([, all]) => Object.keys(all).length)), more);
    expect(app.reads()).toEqual(reads);
    expect(placeOf(stage)).toBe(dial.starts_at ?? null);
    expect(stage.held()).toBe(dial.held ?? false);
    expect(walk(app)).toEqual(dial.stops);
  });
});
