// Every page of the catalogue, said by an agent: the same components with the same options, and the same document but for its ids. So all that a page can say can be said in A2UI
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { pascal } from "../scripts/generate.ts";
import { folder } from "../scripts/where.ts";
import * as tables from "../src/generated/a2ui.ts";
import { propertiesOf } from "../src/a2ui/check.ts";
import type { AffordanceDocument } from "../src/index.ts";
import { Agent, surfaceOf, written } from "./a2ui.tsx";
import { about, type Entry, near } from "./entries.tsx";

type Values = Record<string, unknown>;
const read = (path: string): unknown => JSON.parse(readFileSync(join(folder, path), "utf8"));
const pages = readdirSync(join(folder, "pages")).map((name) => read(`pages/${name}`) as { name: string; options: Entry[]; after?: unknown; affordances: AffordanceDocument });
const catalog = read("a2ui/arxenal.catalog.json") as { components: Record<string, { properties?: Values; required?: string[]; allOf?: { properties?: Values; required?: string[]; $ref?: string }[] }> };

/** What the page says, and what became of it, without ids and without what a renderer adds to keep what a person changes. */
function plain(entry: Values, wanted: Values | undefined): Values {
  return Object.fromEntries(
    Object.entries(entry)
      // An empty list of what is in it is none, and the end of a countdown is nobody's action (164)
      .filter(([key, value]) => !["id", "about", "transport"].includes(key) && !(entry.component === "chooser" && key === "list") && !(key === "children" && (value as Values[]).length === 0) && !(entry.component === "countdown" && key === "on_done") && (!key.startsWith("on_") || (wanted && key in wanted)))
      .map(([key, value]) => [key, key === "children" ? (value as Values[]).map((one, i) => plain(one, (wanted?.children as Values[] | undefined)?.[i])) : key === "pages" ? (value as Values[]).map((page, i) => ({ label: page.label, children: ((page.children ?? []) as Values[]).map((one, k) => plain(one, ((wanted?.pages as Values[] | undefined)?.[i]?.children as Values[] | undefined)?.[k])) })) : value]),
  );
}
const withoutIds = (document: AffordanceDocument) => document.affordances.map((one) => Object.fromEntries(Object.entries(one).filter(([key]) => !["id", "together", "group", "context", "choose_from"].includes(key))));

afterEach(cleanup);

describe("a page from the catalogue, as an agent says it", () => {
  // Without what isn't a page for one root: a list with its search beside it. And without one about what an agent can't say: that nobody knows what is in a field or a picker (309, 319). What an app says of sections has no place in A2UI, so the names there are the whole ones
  it.each(pages.filter(({ name, options }) => !["none_or_unknown", "picked_or_unknown"].includes(name) && (options[0]?.component === "page" || options.length === 1)).map((one) => [one.name, one] as const))("%s", (_, { options, after, affordances }) => {
    const agent = new Agent({ pictures: [""] }, { keyboard: "arx" });
    const { sends } = agent.step({ send: { version: "1.0", createSurface: { surfaceId: "main", catalogId: tables.catalogs.arxenal, components: surfaceOf(options) } } });
    expect(sends).toEqual([]);
    const shown = (agent.renderer.shown("main") ?? []).map(written);
    expect(shown.map((one, i) => plain(one, options[i]))).toEqual(options.map((one) => plain(one, one)));
    const says = JSON.parse(JSON.stringify(agent.stage("main").registry)) as AffordanceDocument;
    if (!after && !affordances.groups) {
      const wanted = withoutIds(affordances);
      expect(near(withoutIds(says), wanted)).toEqual(wanted);
    }
  });
});

describe("the tables that the renderer goes by", () => {
  it.each(Object.entries(tables.components))("%s has what A2UI's catalog of the kit has", (name) => {
    const schema = catalog.components[pascal(name)];
    const parts = [schema ?? {}, ...(schema?.allOf ?? [])];
    const wanted = new Set(parts.flatMap((one) => Object.keys(one.properties ?? {})).filter((one) => one !== "component"));
    const ours = propertiesOf(name);
    expect(new Set(ours.map(({ key }) => key))).toEqual(new Set([...wanted, ...(parts.some((one) => "$ref" in one) ? ["@checks"] : [])]));
    expect(new Set(ours.filter(({ required }) => required).map(({ key }) => key))).toEqual(new Set(parts.flatMap((one) => one.required ?? []).filter((one) => one !== "component")));
  });
  it("names only options and callbacks that there are", () => {
    for (const [name, writes] of Object.entries(tables.writes)) {
      const { options } = about(name);
      for (const { on, puts = {}, into, where = {}, orders, in_or_out: ways } of writes) {
        const args = options.find((one) => one.name === on)?.args?.map((one) => one.name) ?? [];
        const kept = into ? options.find((one) => one.name === into)?.fields?.map((one) => one.name) : options.map((one) => one.name);
        expect(kept, name).toEqual(expect.arrayContaining([...Object.keys(puts), ...Object.keys(where), ...(orders ? [orders.option] : []), ...(ways ? [ways.option] : [])]));
        expect(args, name).toEqual(expect.arrayContaining([...Object.values(puts), ...Object.values(where), ...(orders ? [orders.ids] : []), ...(ways ? [ways.id, ways.in] : [])]));
      }
    }
  });
});
