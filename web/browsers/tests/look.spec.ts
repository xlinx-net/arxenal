// Every specimen in every engine and on every screen: it loads without a word on the console, and is all there
import { mkdirSync, writeFileSync } from "node:fs";
import { look } from "./eyes.ts";
import { specimens } from "./names.ts";
import { expect, still, test } from "./stage.ts";

const pages = ["Addresses and networks", "Colour", "Text and codes", "For what can't be undone", "Dates and lengths of time", "Charts", "More to show", "More to choose with", "Motion and orientation", "Air and weather", "Power and place", "Near and far", "Body", "Choosing and moving", "Shaping sound", "Playing", "Mixing", "Notes and messages", "Surfaces", "Cards", "A form", "Marks and scales", "The catalogue's synth", "A roll that edits", "The catalogue's piece", "The catalogue's card table", "The catalogue's surfaces", "The catalogue's editor", "An app's own component", "Readings", "What nobody knows", "Remote", "Some of it"];

for (const name of [...specimens, ...pages]) {
  test(name, async ({ page, open, engine, place }) => {
    await open(name);
    await still(page);
    const seen = await look(page);
    const kept = `out/look/${engine}/${place}`;
    mkdirSync(kept, { recursive: true });
    await page.screenshot({ path: `${kept}/${name}.png`, animations: "disabled", caret: "hide" });
    writeFileSync(`${kept}/${name}.json`, JSON.stringify(seen));
    expect(seen.beyond).toEqual([]);
    expect(seen.cut).toEqual([]);
  });
}

// Once is enough, as the sheet says itself how large its screens are
test.describe("in all six skins and on a tiny screen", () => {
  test.use({ viewport: { width: 1398, height: 996 } });
  test.skip(({ place }) => place !== "desktop");
  for (const name of specimens) {
    test(name, async ({ page, open, engine }) => {
      await open(name, { sheet: true });
      await still(page);
      mkdirSync(`out/look/${engine}/sheet`, { recursive: true });
      await page.screenshot({ path: `out/look/${engine}/sheet/${name}.png`, animations: "disabled", caret: "hide" });
    });
  }
});
