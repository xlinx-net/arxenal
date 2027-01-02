// What comes of a file of skins that an app reads while it runs: cases/skin_files.json of the catalogue, which all platforms read
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { folder } from "../scripts/where.ts";
import { loadSkins } from "../src/core/load.ts";
import { skinProperties } from "../src/core/theme.ts";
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
