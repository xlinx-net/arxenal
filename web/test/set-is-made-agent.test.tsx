// What is set is what would be made (262): every component of the catalogue's pages by itself, with each of its options taken away and put back, each list in it empty, and each number, switch and choice at others (285). After each
// of these, and after everything that others can do to it, it offers what one offers that is made anew from the same options. Once as an agent says it, and once as an app does
import { act, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Agent, optionsOf, surfaceOf } from "./a2ui.tsx";
import * as tables from "../src/generated/a2ui.ts";
import { about } from "./entries.tsx";
import { drawnUnlikeNew, entries, hasItsOwn, operationsOf, unlikeNew, type Values, waysOf } from "./made.tsx";
import { camel } from "../scripts/generate.ts";

afterEach(cleanup);

/** Of these the parts are finer than what is told of them. */
const rounded = new Set(["color_picker"]);
const isRounded = (name: string, what: string) => rounded.has(name) || (name === "channels" && / space "hs[lv]"/.test(what));

describe("as an agent says it", () => {
  it.each([...entries])("%s", (name, entry) => {
    const said = surfaceOf([entry]);
    const whole = said[0] as Values;
    const wrong: string[] = [];
    const send = (agent: Agent, root: Values, makes: boolean) =>
      agent.step({ send: { version: "1.0", [makes ? "createSurface" : "updateComponents"]: { surfaceId: "main", ...(makes ? { catalogId: tables.catalogs.arxenal } : {}), components: [root, ...said.slice(1)] } } });
    const asIfNew = (agent: Agent, where: string, used: boolean) => {
      if (used && (hasItsOwn(agent.renderer.shown("main") ?? []) || isRounded(name, where))) {
        return;
      }
      const differs = unlikeNew(agent, "main", used);
      if (differs) {
        wrong.push(`${where}: ${differs}`);
      }
    };
    /** What is drawn, where nobody was at it. */
    const looks = (agent: Agent, where: string) => {
      const differs = name === "countdown" && where.startsWith(" without at") ? null : drawnUnlikeNew(agent, "main"); // That is the time itself, and it went on
      if (differs) {
        wrong.push(`${where}, drawn: ${differs}`);
      }
    };
    const use = (agent: Agent, each: ((where: string) => void) | null) => {
      for (const one of agent.stage("main").registry.list()) {
        for (const operation of operationsOf(one, whole.allowEmpty === true)) {
          const stage = agent.stage("main");
          if (stage.registry.contexts().length > 1) {
            act(() => void stage.back());
          }
          act(() => void stage.operate(one.id, operation));
          each?.(`${one.id} ${JSON.stringify(operation)}`);
        }
      }
    };
    for (const [what, root] of waysOf(whole, optionsOf(about(name)), camel)) {
      for (const used of [false, true]) {
        const agent = new Agent({ pictures: [""] });
        if (send(agent, root, true).sends.length === 0) {
          if (used) {
            use(agent, what ? null : (where) => asIfNew(agent, `after ${where}`, true));
            asIfNew(agent, `used${what}`, true);
          }
          if (what && !used) {
            looks(agent, what);
          }
          if (what) {
            send(agent, whole, false);
            asIfNew(agent, `${what}, and then as it was`, used);
            if (!used) {
              looks(agent, `${what}, and then as it was`);
            }
            send(agent, root, false);
            asIfNew(agent, `${what}, and then so again`, used);
            if (!used) {
              looks(agent, `${what}, and then so again`);
            }
          }
        }
        cleanup();
      }
    }
    expect([...new Set(wrong)]).toEqual([]);
  });
});
