// What is set is what would be made (262): every component of the catalogue's pages by itself, with each of its options taken away and put back, each list in it empty, and each number, switch and choice at others (285). After each
// of these, and after everything that others can do to it, it offers what one offers that is made anew from the same options. Once as an agent says it, and once as an app does
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { optionsOf } from "./a2ui.tsx";
import { about, App, componentOf, type Entry, starts } from "./entries.tsx";
import { drawnOf, entries, firstOther, offered, operationsOf, other, waysOf } from "./made.tsx";
import { camel } from "../scripts/generate.ts";

afterEach(cleanup);

/** Of these the parts are finer than what is told of them. */
const rounded = new Set(["color_picker"]);
/** Those that a component keeps by itself once an app says them no more, as with every input of React: README.md, "What the app says, and where something starts". */
const own = (name: string, option: string) => camel(option) in (starts[name] ?? {});

/**
 * A field that is told a value that it can't show keeps what it had, and so it does where the same text is no value any more, or more than there is room for. The play button of what is playing
 * does as well, as that is an option that a person changes too. `at` of a countdown is the time itself, and it went on. README.md, "What the app says, and where something starts".
 */
const kept: Readonly<Record<string, string>> = { color_well: "alpha", color_field: "alpha", hex_field: "bytes", code_field: "digits", duration_field: "seconds", now_playing: "transport", countdown: "at" };

/** An app that says one of these another time has to say all of it: what a person changes too, with what it is in one that nobody said anything of. */
const usual = (name: string): Record<string, unknown> => {
  const defaults = componentOf(name).defaults;
  return Object.fromEntries(about(name).options.flatMap((option) => (own(name, option.name) && defaults[camel(option.name)] !== null && defaults[camel(option.name)] !== undefined ? [[option.name, defaults[camel(option.name)]]] : [])));
};

describe("as an app says it", () => {
  it.each([...entries])("%s", (name, entry) => {
    const { children: _, pages: __, ...said } = entry;
    const { options } = about(name);
    const whole = { ...usual(name), ...said, ...(options.some((option) => option.name === "id") ? { id: "one" } : {}) } as Entry;
    const wrong: string[] = [];
    /** With what is in it, and for those that are about another one with that. */
    const page = (one: Entry): Entry[] => [
      ...("list" in whole ? [{ component: "list", id: whole.list, items: [{ label: "One" }] } as unknown as Entry] : []),
      ...("about" in whole ? [{ component: "button", id: whole.about, label: "Under" } as unknown as Entry] : []),
      { ...one, ...(entry.children ? { children: entry.children } : {}), ...(entry.pages ? { pages: entry.pages } : {}) } as Entry,
    ];
    const asIfNew = (app: App, where: string, used = false) => {
      const anew = new App(page(app.given(name)), { motion: "none" });
      anew.give(app.given(name));
      const [now, made] = [app, anew].map((one) => ({ offered: offered(one.shown.stage), reads: Object.values(one.reads()), drawn: drawnOf(one.shown.stage) }));
      const differs = other(now?.offered ?? [], made?.offered ?? [], used) ?? (used ? null : now?.reads.join() === made?.reads.join() ? null : `${now?.reads} and not ${made?.reads}`) ?? (used || now?.drawn === made?.drawn ? null : `drawn: ${firstOther(now?.drawn ?? "", made?.drawn ?? "")}`);
      anew.shown.unmount();
      if (differs) {
        wrong.push(`${where}: ${differs}`);
      }
    };
    // An app that says all of it takes what it is told, or says what it said. Without what is in it, or lies over the rest: that is another component, or is closed by then
    const saysAll = !about(name).over && !entry.children && !entry.pages && Object.keys(starts[name] ?? {}).every((one) => Object.keys(whole).some((option) => camel(option) === one));
    const used = new App(page(whole), { motion: "none" });
    used.give(whole);
    for (const one of saysAll && !rounded.has(name) ? used.shown.stage.registry.list() : []) {
      for (const operation of operationsOf(one, whole.allow_empty === true)) {
        const { stage } = used.shown;
        const under = stage.registry.contexts().length;
        used.shown.operate(one.id, operation);
        if (stage.registry.contexts().length > under) {
          used.shown.back();
        }
        asIfNew(used, `after ${one.id} ${JSON.stringify(operation)}`, true);
      }
    }
    used.shown.unmount();
    for (const [what, root] of waysOf(whole, optionsOf(about(name)), (one) => one)) {
      const [, way, option = ""] = what.split(" ");
      // What it is without is what it was, or it can't be without
      const stays = own(name, option) && (way === "without" || !(option in whole));
      // One without the word for none keeps what it had when it is told that there is none (305)
      const cantBe = option === "value" && (root as Entry)[option] === "" && !root.allow_empty && !root.required && !["text_field", "secret_field", "search_field", "code_field", "host_field"].includes(name);
      if (kept[name] === option || stays || cantBe || (way === "without" && options.some((one) => one.name === option && one.required))) {
        continue;
      }
      const app = new App(page(root as Entry), { motion: "none" });
      app.give(root as Entry);
      asIfNew(app, what);
      app.give(whole);
      asIfNew(app, `${what}, and then as it was`);
      app.give(root as Entry);
      asIfNew(app, `${what}, and then so again`);
      app.shown.unmount();
    }
    expect([...new Set(wrong)]).toEqual([]);
  });
});
