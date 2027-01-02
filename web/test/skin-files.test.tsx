// What comes of a file of skins that an app reads while it runs: cases/skin_files.json of the catalogue, which all platforms read
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { folder } from "../scripts/where.ts";
import { loadSkins } from "../src/core/load.ts";
import { type Skin, skinFor, skinProperties, stronger } from "../src/core/theme.ts";
import { Button, Page } from "../src/index.ts";
import { query, show } from "./help.tsx";

interface Cases {
  read: { name: string; file: string; only?: number; skins: string[] }[];
  file: string;
  changed: number;
  refused: { name: string; at: string; value?: unknown; refused: { skin: string; wrong: string } }[];
  no_skins: string[];
}
const read = (path: string) => JSON.parse(readFileSync(join(folder, path), "utf8")) as unknown;
const skinsOf = (path: string) => (read(path) as { skins: Record<string, unknown>[] }).skins;
const cases = read("cases/skin_files.json") as Cases;

describe("a file of skins", () => {
  it.each(cases.read.map((one) => [one.name, one] as const))("is read: %s", (_, { file, only, skins }) => {
    const wanted = only === undefined ? skinsOf(file) : skinsOf(file).slice(only, only + 1);
    const given = loadSkins(only === undefined ? read(file) : wanted[0]);
    expect(given.map(({ id }) => id)).toEqual(skins);
    expect(given).toEqual(wanted);
    // And a stage has its colours
    for (const skin of given) {
      const { unmount } = show(<Page><Button label="Ok" primary /></Page>, { skin: { ...skin, id: "mine" } });
      const style = query(".arx-stage").style;
      for (const [name, value] of Object.entries(skinProperties(skin))) {
        expect([name, style.getPropertyValue(name)]).toEqual([name, String(value)]);
      }
      unmount();
    }
  });
  it.each(cases.refused.map((one) => [one.name, one] as const))("is refused: %s", (_, one) => {
    const file = { skins: skinsOf(cases.file) };
    const way = one.at.split(".");
    const last = way.pop() ?? "";
    const place = way.reduce((all, name) => all[name] as Record<string, unknown>, file.skins[cases.changed] as Record<string, unknown>);
    if ("value" in one) {
      place[last] = one.value;
    } else {
      Reflect.deleteProperty(place, last);
    }
    let said = "";
    try {
      loadSkins(file);
    } catch (error) {
      said = String(error);
    }
    expect(said).toContain(one.refused.wrong);
    expect(said).toMatch(new RegExp(`skin 2.*${one.refused.skin}|skin ${one.refused.skin}:`));
  });
  it.each(cases.no_skins)("has skins, and isn't %j", (text) => {
    expect(() => loadSkins(JSON.parse(text))).toThrow();
  });
});

// What a system decides about a skin: cases/system.json, which all platforms read
const system = read("cases/system.json") as {
  form: { name: string; file: string; skins: string[]; dark: string; light: string }[];
  more_contrast: { as: Record<string, string>; lined: string[] };
};
const at = (from: unknown, path: string) => path.split(".").reduce<unknown>((one, name) => (one as Record<string, unknown> | null | undefined)?.[name], from);

/** A system that says yes to these, and can say something else later. */
function systemSays(...asked: string[]) {
  const all = new Map<string, EventTarget & { matches: boolean }>();
  vi.stubGlobal("matchMedia", (what: string) => {
    const query = all.get(what) ?? Object.assign(new EventTarget(), { matches: asked.some((one) => what.includes(one)) });
    all.set(what, query);
    return query;
  });
  return (what: string, matches: boolean) => {
    for (const [name, query] of all) {
      if (name.includes(what)) {
        query.matches = matches;
        query.dispatchEvent(new Event("change"));
      }
    }
  };
}

describe("the system wins", () => {
  afterEach(() => vi.unstubAllGlobals());
  const page = <Page><Button label="Ok" /></Page>;
  const shown = () => query(".arx-stage").getAttribute("data-arx-skin");

  it.each(system.form.map((one) => [one.name, one] as const))("says which form: %s", (_, { file, skins, dark, light }) => {
    const all = loadSkins(read(file));
    const given = skins.map((id) => all.find((one) => one.id === id) as Skin);
    expect([skinFor(given, true)?.id, skinFor(given, false)?.id]).toEqual([dark, light]);
    const say = systemSays("scheme: dark");
    const { unmount } = show(page, { skin: given });
    expect(shown()).toBe(dark);
    act(() => say("scheme: dark", false));
    expect(shown()).toBe(light);
    unmount();
  });
  it("leaves one skin as it is, and takes the kit's own by their names", () => {
    systemSays("scheme: dark");
    const { unmount } = show(page, { skin: "paper" });
    expect(shown()).toBe("paper");
    unmount();
    show(page, { skin: ["paper", "console"] });
    expect(shown()).toBe("console");
    expect(query(".arx-stage").style.getPropertyValue("--arx-b-ink")).toBe("");
  });
  it("has stronger lines for who asks for more contrast", () => {
    for (const skin of loadSkins(read("skins.json"))) {
      const strong = stronger(skin);
      for (const name of ["background", "surface", "raised"] as const) {
        const [was, is] = [skin.derived[name], strong.derived[name]];
        for (const [path, same] of Object.entries(system.more_contrast.as)) {
          expect([skin.id, path, at(is, path)]).toEqual([skin.id, path, at(was, same)]);
        }
        for (const path of system.more_contrast.lined.filter((one) => at(is, `${one}.fill`))) {
          expect([skin.id, path, at(is, `${path}.line`)]).toEqual([skin.id, path, was.outline]);
        }
      }
    }
    const say = systemSays("contrast: more");
    show(page, { skin: "paper" });
    const { style } = query(".arx-stage");
    const paper = loadSkins(read("skins.json"))[1] as Skin;
    expect(style.getPropertyValue("--arx-b-muted")).toBe(paper.derived.background.text);
    expect(style.getPropertyValue("--arx-primary")).toBe(paper.colors.primary.color); // The accent stays the skin's
    act(() => say("contrast: more", false));
    expect(style.getPropertyValue("--arx-b-muted")).toBe("");
  });
});
