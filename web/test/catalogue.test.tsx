import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { createElement, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import missing from "../missing.json" with { type: "json" };
import { beforeItIs, camel, catalogue, type Component, generate, optionsOf, pascal, prop, skins as given } from "../scripts/generate.ts";
import { specimens } from "../demo/specimens.tsx";
import { Control } from "../src/core/control.ts";
import * as begins from "../src/generated/begins.ts";
import * as arx from "../src/index.ts";
import { App, componentOf, type Entry, filled, walk } from "./entries.tsx";
import { show } from "./help.tsx";

const starts: Readonly<Record<string, Readonly<Record<string, string>>>> = begins;

const file = (path: string) => readFileSync(join(import.meta.dirname, path), "utf8");
const lacks = (name: string) => name in missing;
const there = catalogue.components.filter((one) => !lacks(one.name));
/** Options that only the web has, written down here so that no other gets in by accident. */
const own: Record<string, string[]> = {
  icon_button: ["loading"],
  keys: ["computerKeys"],
  // What the first customer needed: a synthesizer's panel made with the kit
  cell_grid: ["gap", "cellId", "showsNames", "most", "unit"],
  step_sequencer: ["size"],
  envelope: ["ranges", "pickup", "picture"],
  chip: ["size"],
  radio: ["look", "size", "gap", "across", "places"],
  fader: ["showsWords"],
  stereo_meter: ["clip"],
  ...Object.fromEntries(["toast", "hint"].map((name) => [name, ["onClosed"]])),
  ...Object.fromEntries(["text_field", "secret_field", "unseen_field", "search_field", "host_field"].map((name) => [name, ["autoComplete"]])),
};
const also = (one: Component) => one.also?.flatMap((group) => (group === "control" ? [] : catalogue.common_options[group])) ?? [];
const alsoMethods = (one: Component) => one.also?.flatMap((group) => (group === "field" ? catalogue.field_methods : group === "value" ? catalogue.value_methods : group === "sensor" ? catalogue.sensor_methods : group === "range" ? catalogue.range_methods : [])) ?? [];

describe("the catalogue", () => {
  it("has 157 components, and missing.json says which of them aren't here", () => {
    expect(catalogue.components).toHaveLength(157);
    expect(there).toHaveLength(157 - Object.keys(missing).length);
  });

  it("is what the generated files were made from", async () => {
    for (const [name, text] of Object.entries(await generate())) {
      expect(file(`../src/generated/${name}`), `${name}: run pnpm generate`).toBe(text);
    }
  });

  it("only lacks what missing.json gives a reason for", () => {
    for (const [name, reason] of Object.entries(missing)) {
      expect(catalogue.components.some((one) => one.name === name), name).toBe(true);
      expect(typeof reason === "string" && reason.length > 0, name).toBe(true);
      expect(pascal(name) in arx, `${name} exists, so it isn't missing`).toBe(false);
    }
  });

  it.each(there.map((one) => [one.name, one] as const))("%s has its options and defaults", (name, one) => {
    const { defaults } = componentOf(name);
    const wanted = Object.fromEntries([...optionsOf(one).filter((option) => !option.required), ...also(one)].map((option) => [prop(option.name), option.default]));
    const mine = Object.fromEntries(Object.entries(defaults).filter(([key]) => !own[name]?.includes(key)));
    expect(mine).toEqual(wanted);
  });

  it("says where each option starts that a person changes", () => {
    for (const [name, options] of Object.entries(starts)) {
      const known = catalogue.components.find((one) => one.name === name)?.options.map((option) => camel(option.name)) ?? [];
      for (const [option, start] of Object.entries(options)) {
        expect(known).toContain(option);
        expect(known).not.toContain(start);
      }
    }
  });

  it("has its skins", () => {
    expect(Object.values(arx.skins)).toEqual(given);
  });

  it("is all in the demo", () => {
    expect(specimens.map((one) => one.name).sort()).toEqual(there.map((one) => one.name).sort());
  });
});

// --- Methods and the dial ----------------------------------------------------------------------------------------------

describe("each component", () => {
  it.each(there.map((one) => [one.name, one] as const))("%s has its methods, and the dial finds it as the catalogue says", (name, one) => {
    const handles: { its: unknown } = { its: null };
    const about: { its: arx.Handle | null } = { its: null };
    const ref = (handle: unknown) => {
      handles.its = handle ?? handles.its;
    };
    const props = filled(one);
    const needs = one.options.some((option) => option.type === "component");
    const view = (props: Record<string, unknown>) => createElement(componentOf(name), { ...props, ref } as Record<string, unknown>);
    const ui = (inside: ReactNode) => (
      <>
        {needs && <arx.Text text="About" ref={(handle) => { about.its = handle ?? about.its; }} />}
        {inside}
      </>
    );
    const shown = show(ui(needs ? null : view(props)));
    if (needs) {
      shown.again(ui(view({ ...props, about: about.its })));
    }
    const handle = handles.its as Record<string, unknown>;
    expect(handle).toBeInstanceOf(Control);
    for (const method of [...catalogue.common_methods, ...alsoMethods(one), ...one.methods.filter((method) => !beforeItIs.has(method.name))]) {
      expect(typeof handle[camel(method.name)], `${name}.${camel(method.name)}`).toBe("function");
    }
    const control = handles.its as Control;
    // An overlay's stops are those of what is in it, and so are some of now playing, and those of what a sensor can be told
    if ((one.since ?? 0) >= 6 || name === "transport") {
      return; // Below, with what the catalogue counted
    }
    const inside = ["dialog", "chooser", "now_playing", "drawer", "date_picker"].includes(name) || (one.also?.includes("sensor") && one.dial.stops !== 0);
    const per = { "per item": { keyboard: 31, tree: 1, gradient_field: 3 }[name] ?? 2, "per item but the last": 1, "per letter": name === "secret_field" ? 2 : 1 };
    const stops = typeof one.dial.stops === "number" ? one.dial.stops : per[one.dial.stops];
    if (inside) {
      shown.turn(-9);
      const seen = new Set<string>();
      for (let i = 0; i < 9; i++) {
        seen.add(`${shown.stage.focused()?.id()} ${shown.stage.focusedStop()}`);
        if (shown.stage.held()) {
          break;
        }
        shown.turn(1);
      }
      expect(seen.size).toBe(stops);
    } else {
      expect(control.stops()).toBe(stops);
      expect(control.holds()).toBe(one.dial.holds);
    }
    const offered = () => shown.stage.registry.list().filter((each) => each.id !== "back").map((each) => each.kind);
    const kinds = offered();
    if (name === "row") {
      shown.again(ui(view({ ...props, trailing: "none" }))); // It is one or the other
      kinds.push(...offered());
    }
    const wanted = (Array.isArray(one.is) ? one.is : [one.is]).filter((kind) => kind !== "none");
    expect(new Set(kinds)).toEqual(new Set(wanted));
    for (const kind of new Set(wanted)) {
      const count = (all: string[]) => all.filter((each) => each === kind).length;
      expect(count(kinds), `${name} is ${wanted}`).toBeGreaterThanOrEqual(count(wanted)); // Two ranges are two
    }
  });

  /** Those whose places for the dial are those of what is in them. */
  const holders = ["chooser", "dialog", "now_playing", "scale_chooser", "mixer_strip", "xy_field"];
  const recent = there.filter((one) => ((one.since ?? 0) >= 6 || one.name === "transport") && one.dial.entry);
  it.each(recent.map((one) => [one.name, one] as const))("%s has its places, and is what the catalogue says to others", (name, one) => {
    const app = new App([one.dial.entry as Entry], { motion: "none" });
    const { stage } = app.shown;
    const wanted = new Set((Array.isArray(one.is) ? one.is : [one.is]).filter((kind) => kind !== "none"));
    expect([...new Set(stage.registry.list().map((each) => each.kind))].every((kind) => wanted.has(kind))).toBe(true);
    if (typeof one.dial.stops === "number") {
      expect(walk(app)).toHaveLength(one.dial.stops);
    }
    if (!holders.includes(name)) {
      expect(app.last().holds()).toBe(one.dial.holds);
      const stops = app.last().stops(); // Before the dial goes there, as in one that is alone a turn types
      expect(walk(app).length).toBe(stops);
    }
  });

  const counted = there.flatMap((one) => (one.dial.counted ?? []).map(({ entry, stops }) => [`${one.name} ${JSON.stringify(entry)}`, entry, stops] as const));
  it.each(counted)("%s has so many places for the dial", (_, entry, stops) => {
    const app = new App([entry], { motion: "none" });
    if (holders.includes(entry.component)) {
      expect(walk(app)).toHaveLength(stops); // They are those of what is in it
    } else {
      // Its own, and those of what it makes itself, also of a place that is hidden now: so the original counts them
      const own = app.last();
      expect([own, ...app.shown.stage.partsOf(own)].reduce((all, one) => all + one.stops(), 0)).toBe(stops);
    }
  });

  it.each(specimens.map((one) => [one.name, one] as const))("%s is drawn in every skin, on a round screen and on another, and twice by StrictMode", (_, one) => {
    for (const skin of arx.skinIds) {
      for (const round of [true, false]) {
        const { container, unmount } = render(
          <StrictMode>
            <arx.Stage skin={skin} width={466} height={round ? 466 : 700} round={round}>
              {one.view()}
            </arx.Stage>
          </StrictMode>,
        );
        expect(container.querySelectorAll("[class*=arx-]").length).toBeGreaterThan(3);
        unmount();
      }
    }
  });

  it("can be drawn on a server", () => {
    for (const one of specimens) {
      expect(renderToString(<arx.Stage>{one.view()}</arx.Stage>), one.name).toContain("arx-stage");
    }
  });
});

