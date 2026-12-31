// Options are taken together: whatever an app said before, what it says now is so as if it had said that from the start, and it isn't told what it said itself
import { cleanup } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { camel, catalogue, type Component } from "../scripts/generate.ts";
import * as begins from "../src/generated/begins.ts";
import { componentOf, filled } from "./entries.tsx";
import { show } from "./help.tsx";

type Values = Record<string, unknown>;
const controlled = (one: Component): readonly string[] => Object.keys((begins as unknown as Record<string, object>)[one.name] ?? {});
const optionsOf = (one: Component) => [...one.options, ...(one.also ?? []).flatMap((group) => (group === "control" ? [] : catalogue.common_options[group]))];

/** A setting of all that is a number, a switch or one of a few words, by a number that says which. */
function settingOf(one: Component, seed: number): Values {
  let state = seed;
  const roll = (sides: number) => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return (state >>> 8) % sides;
  };
  const all: Values = {};
  for (const option of optionsOf(one)) {
    const name = camel(option.name);
    if (name === "allowEmpty" || name === "required") {
      continue; // They decide what is there while the app says no value, and that stays then
    }
    if (option.type === "int" || option.type === "float") {
      all[name] = name === "min" ? roll(5) : name === "max" ? 40 + 10 * roll(6) : name === "step" ? [1, 2, 0.5, 5][roll(4)] : name === "pickup" || name === "resetTo" ? [null, 7, 33][roll(3)] : one.name === "duration_field" ? 60 * (1 + roll(12)) : name === "root" ? roll(12) : 1 + roll(12); // One that can't be taken changes nothing, which is something else
    } else if (option.type === "bool") {
      all[name] = roll(2) === 1;
    } else if (option.type === "enum") {
      all[name] = option.values?.[roll(option.values.length)];
    }
  }
  return all;
}

describe("options are taken together", () => {
  const all = catalogue.components.filter((one) => controlled(one).length > 0 && !one.options.some((option) => option.type === "component"));
  it("is asked of many", () => expect(all.length).toBeGreaterThan(40));

  it.each(all.map((one) => [one.name, one] as const))("%s", (name, one) => {
    const told = vi.fn();
    const props: Values = filled(one);
    for (const key of Object.keys(props)) {
      props[key] = typeof props[key] === "function" && /^on[A-Z]/.test(key) ? (...all: unknown[]) => told(key, ...all) : props[key];
    }
    const view = (seed: number) => createElement(componentOf(name), { ...props, ...settingOf(one, seed) } as Values);
    for (let seed = 1; seed <= 12; seed++) {
      const fresh = show(view(seed + 100));
      const wanted = JSON.stringify(fresh.stage.registry.list(), null, 1);
      cleanup();
      told.mockClear();
      const shown = show(view(seed));
      shown.again(view(seed + 100));
      expect(JSON.stringify(shown.stage.registry.list(), null, 1), `${seed}: ${JSON.stringify(settingOf(one, seed))} and then ${JSON.stringify(settingOf(one, seed + 100))}`).toBe(wanted);
      expect(told.mock.calls, "the app isn't told what it said").toEqual([]);
      cleanup();
    }
  });
});
