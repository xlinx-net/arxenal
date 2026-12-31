// What isn't a number is never taken for one (107): no component writes it, falls over it or is drawn for ever, whether the app begins with it or says it later. For
// every option of the catalogue that is a number, also inside of lists
import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { camel, catalogue, type Component, type Field, optionsOf, prop } from "../scripts/generate.ts";
import * as begins from "../src/generated/begins.ts";
import { componentOf, filled } from "./entries.tsx";
import { show } from "./help.tsx";

type Values = Record<string, unknown>;
const bad = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
const isNumber = (one: Field) => /^(list<)?(int|float)>?$/.test(one.type);

/** Something for a list of records, so that there is a number in it to be wrong. */
const recordOf = (fields: readonly Field[], value: number): Values =>
  Object.fromEntries(fields.flatMap((one, i): [string, unknown][] => (isNumber(one) ? [[prop(one.name), value]] : one.type === "string" ? [[prop(one.name), `${one.name}${i}`]] : one.type === "color" ? [[prop(one.name), "#336699"]] : [])));

/** Each way in which one of its options isn't a number. */
function wrongs(one: Component): [string, (value: number) => Values][] {
  const all = [...optionsOf(one), ...(one.also ?? []).flatMap((group) => (group === "control" ? [] : catalogue.common_options[group]))];
  return all.flatMap((option): [string, (value: number) => Values][] => {
    const name = prop(option.name);
    const start = (begins as unknown as Record<string, Record<string, string>>)[one.name]?.[name];
    const said = start ? [name, start] : [name];
    if (isNumber(option)) {
      return said.map((key) => [key, (value) => ({ [key]: option.type.startsWith("list") ? [1, value, 2] : value })]);
    }
    if (option.type === "list<record>" && option.fields?.some(isNumber)) {
      return said.map((key) => [key, (value) => ({ [key]: [recordOf(option.fields ?? [], 1), recordOf(option.fields ?? [], value)] })]);
    }
    return [];
  });
}

describe("no number", () => {
  /** `mayBeUnknown`: a first value that isn't a number is one that nobody knows there (147), and not the lowest one. */
  const isFine = (shown: ReturnType<typeof show>, what: string, mayBeUnknown = false) => {
    expect(document.body.innerHTML, what).not.toMatch(/NaN|Infinity/);
    for (const one of shown.stage.registry.list()) {
      if (one.kind === "range") {
        const value = one.value === null && mayBeUnknown ? 0 : one.value;
        expect([value, one.min, one.max, one.step].every(Number.isFinite), `${what}: ${one.id} is ${one.value} from ${one.min} to ${one.max} by ${one.step}`).toBe(true);
      }
    }
  };
  const all = catalogue.components.filter((one) => !one.options.some((option) => option.type === "component") && wrongs(one).length > 0);
  it("is asked of nearly all of them", () => {
    expect(all.length).toBeGreaterThan(80);
  });

  it.each(all.map((one) => [one.name, one] as const))("%s", (name, one) => {
    const props = filled(one);
    const nullable = one.options.some((option) => (option.name === "value" || option.name === "level") && option.nullable);
    const view = (more: Values): ReactNode => createElement(componentOf(name), { ...props, ...more } as Values);
    for (const [option, wrong] of wrongs(one)) {
      for (const value of bad) {
        const first = show(view(wrong(value)));
        isFine(first, `${option}={${value}}`, nullable);
        first.turn();
        first.turn(3);
        first.press();
        first.turn(-2);
        isFine(first, `${option}={${value}}, turned`, nullable);
        first.unmount();
      }
      const later = show(view({}));
      const before = JSON.stringify(later.stage.registry.list());
      later.again(view(wrong(Number.NaN)));
      isFine(later, `${option}, later`);
      const says = camel(option) in ((begins as unknown as Record<string, object>)[name] ?? {}) && !Array.isArray(wrong(1)[option]);
      if (says && !wrong(1)[option]?.toString().includes(",")) {
        expect(JSON.stringify(later.stage.registry.list()), `${option} that isn't a number changes nothing`).toBe(before);
      }
      later.unmount();
    }
  });
});
