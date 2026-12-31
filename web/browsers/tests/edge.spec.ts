// The frame of what the dial is on, where that is as wide as the stage: all of it is seen, and none of it comes of a mouse that dragged. In all three engines
import type { Page } from "@playwright/test";
import { boxOf } from "./finger.ts";
import { expect, still, tab, test } from "./stage.ts";

test.skip(({ place }) => place !== "desktop", "A keyboard and a mouse are on a desk");

/** One of each kind of frame: a ring, corners, and a ring that glows. */
const skins = ["graphite", "hairline", "ink", "console"];
/** What takes a drag, and where it begins and ends. */
const all: Record<string, { on: string; from: [number, number]; to: [number, number] }> = {
  "edge field": { on: ".arx-xy-surface", from: [0.5, 0.5], to: [0.7, 0.3] },
  "edge pad": { on: ".arx-pad-surface", from: [0.5, 0.3], to: [0.7, 0.2] },
  "edge band": { on: ".arx-track", from: [0.01, 0.5], to: [0.3, 0.5] },
  "edge envelope": { on: ".arx-envelope-in", from: [0.075, 0.01], to: [0.3, 0.05] },
  "edge strip": { on: ".arx-fader .arx-track", from: [0.5, 0.3], to: [0.5, 0.6] },
  "edge slider": { on: ".arx-track", from: [0.5, 0.5], to: [0.3, 0.5] },
};

/** How far lines around what is marked, or around a handle of it, go beyond the stage, in pixels. Left and right, as a page scrolls the other way. */
const beyond = (page: Page) =>
  page.evaluate(() => {
    const stage = document.querySelector(".arx-stage")?.getBoundingClientRect() ?? new DOMRect();
    const marked = [...document.querySelectorAll(".arx-stage [data-arx-mark], .arx-stage .arx-thumb[data-arx-held]")];
    const far = marked.map((one) => {
      const [box, own, after] = [one.getBoundingClientRect(), getComputedStyle(one), getComputedStyle(one, "::after")];
      const line = own.outlineStyle === "none" ? 0 : Number.parseFloat(own.outlineWidth) + Number.parseFloat(own.outlineOffset);
      const corners = after.content !== "none" && after.position === "absolute" ? -Number.parseFloat(after.left) : 0;
      const out = Math.max(line, corners);
      return Math.max(stage.left - (box.left - out), box.right + out - stage.right);
    });
    return { marked: marked.length, by: Math.max(0, ...far) };
  });

for (const [name, { on, from, to }] of Object.entries(all)) {
  test(`${name}: no frame is cut off`, async ({ page, open, engine }) => {
    await open(name);
    const found: string[] = [];
    let seen = 0;
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press(tab(engine));
      for (const skin of skins) {
        await page.evaluate((id) => window.wear(id), skin);
        await still(page);
        const { marked, by } = await beyond(page);
        seen += marked;
        if (by > 0.5) {
          found.push(`${skin}, place ${i + 1}: ${by.toFixed(1)}`);
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(found).toEqual([]);
  });

  test(`${name}: a mouse that dragged leaves none`, async ({ page, open, told }) => {
    await open(name);
    const box = await boxOf(page.locator(on).first());
    const [begin, end] = [box.at(...from), box.at(...to)];
    await page.mouse.move(begin.x, begin.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 6 });
    await page.mouse.up();
    expect((await told()).length).toBeGreaterThan(0); // It did drag
    await expect(page.locator(".arx-stage [data-arx-mark], .arx-stage [data-arx-held]")).toHaveCount(0);
  });
}
