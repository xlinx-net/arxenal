// What each component answers to others, as `operations` in components.json says
import { describe, expect, it } from "vitest";
import { catalogue } from "../scripts/generate.ts";
import { App, type Entry } from "./entries.tsx";

/** Makes it, and gives what its ids and those of its buttons are. */
function make(entry: Entry): { app: App; idOf: (of: string) => string } {
  // What it is about has to be there, and is called after what it is
  const about = typeof entry.about === "string" ? [{ component: entry.about }] : [];
  const app = new App([...about, entry], { motion: "none" });
  const id = app.last().id();
  const transport = (entry.transport as { id?: string } | undefined)?.id ?? "player";
  return { app, idOf: (of) => of.replace("<id>", id).replace("<transport.id>", transport) };
}

describe("what others can do", () => {
  const tried = (operations: (typeof catalogue.components)[number]["operations"]) =>
    operations.flatMap((one) => Object.entries(one.takes).flatMap(([op, answers]) => Object.entries(answers).map(([given, wanted]) => ({ one, op, given, wanted }))));

  it.each(catalogue.components.map((one) => [one.name, one] as const))("%s answers as the catalogue says", (_, { operations }) => {
    for (const { one, op, given, wanted } of tried(operations)) {
      const { app, idOf } = make(one.entry);
      const id = idOf(one.of);
      const said = `${id} ${op} ${given}`;
      expect(app.shown.offered(id).kind, said).toBe(one.kind);
      const { from, ...more } = one.tried[op]?.[given] ?? {};
      if (from !== undefined) {
        app.operate({ id, op: "set", value: from });
      }
      const key = more.key === "now" ? app.shown.stage.registry.document().contexts.filter((context) => !context.owner).at(-1)?.key : undefined;
      expect(app.operate({ id, op, ...more }, key), said).toBe(wanted);
      app.shown.unmount();
    }
  });
  it.each(catalogue.components.map((one) => [one.name, one] as const))("%s offers nothing else", (_, { operations }) => {
    for (const entry of new Set(operations.map((one) => JSON.stringify(one.entry)))) {
      const { app, idOf } = make(JSON.parse(entry) as Entry);
      expect(app.shown.ids().sort()).toEqual(operations.filter((one) => JSON.stringify(one.entry) === entry).map((one) => idOf(one.of)).sort());
      app.shown.unmount();
    }
  });
  it("is tried with every operation", () => {
    const all = catalogue.components.flatMap(({ operations }) => tried(operations));
    expect(new Set(all.map(({ op }) => op))).toEqual(new Set(["invoke", "set", "flip", "nudge", "move", "select", "focus", "blur", "confirm", "choose"]));
  });
});
