// What a person set in their system or browser: less motion, more contrast, other colours, larger things, and a page from right to left
import { look } from "./eyes.ts";
import { expect, still, test } from "./stage.ts";

const desk = ({ place }: { place: string }) => place !== "desktop";

test.describe("less motion", () => {
  test.skip(desk, "Once is enough");
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("nothing glides, and holding fills in quarters", async ({ page, open }) => {
    await open("confirm");
    expect(await page.locator(".arx-stage").getAttribute("data-arx-still")).toBe("true");
    await page.locator(".arx-hold").focus();
    const shares = new Set<string | null>();
    await page.keyboard.down("Space");
    await expect.poll(async () => {
      const ring = page.locator(".arx-hold-share");
      if (await ring.count()) {
        shares.add(await ring.getAttribute("stroke-dasharray"));
      }
      return page.evaluate(() => window.told.length);
    }).toBe(1);
    await page.keyboard.up("Space");
    for (const share of shares) {
      expect(["0.25 2", "0.5 2", "0.75 2", "1 2"]).toContain(share);
    }
    await open("sliders");
    await page.locator(".arx-slider input").first().focus();
    await page.keyboard.press("ArrowRight");
    expect(await page.evaluate(() => document.getAnimations().filter((one) => one.effect?.getComputedTiming().duration !== 0).length)).toBe(0);
  });
});

test.describe("more contrast", () => {
  test.skip(desk, "Once is enough");
  test.use({ contextOptions: { contrast: "more" } });
  test("all of it is still there", async ({ page, open }) => {
    await open("A form");
    expect(await page.evaluate(() => matchMedia("(prefers-contrast: more)").matches)).toBe(true);
    expect((await look(page)).beyond).toEqual([]);
  });
});

test.describe("the system's own colours", () => {
  test.skip(desk, "Once is enough");
  test.use({ contextOptions: { forcedColors: "active" } });
  for (const name of ["button", "toggle", "slider", "checkbox", "segmented", "A form", "level_meter", "line_chart", "hold_to_confirm", "weekdays", "fader", "piano_roll", "scale_chooser", "waveform", "reading", "marquee", "Readings", "What nobody knows"]) {
    test(name, async ({ page, open, engine }) => {
      await open(name);
      test.skip(!(await page.evaluate(() => matchMedia("(forced-colors: active)").matches)), `${engine} has no forced colours`);
      await still(page);
      await page.screenshot({ path: `out/look/${engine}/forced/${name}.png`, animations: "disabled", caret: "hide" });
      // What is filled can be told from what isn't: both have colours of the system, and not the same one
      if (name === "slider") {
        const [fill, track] = await page.evaluate(() => [".arx-track-fill", ".arx-track"].map((one) => getComputedStyle(document.querySelector(one) as Element).backgroundColor));
        expect(fill).not.toBe(track);
      }
      if (name === "fader") {
        expect((await page.locator(".arx-track").first().boundingBox())?.height).toBeGreaterThan(80);
      }
      if (name === "piano_roll") {
        const [note, behind] = await page.evaluate(() => [getComputedStyle(document.querySelector(".arx-roll-note") as Element, "::before").backgroundColor, getComputedStyle(document.querySelector(".arx-stage") as Element).backgroundColor]);
        expect(note).not.toBe(behind);
      }
    });
  }
});

test.describe("from right to left", () => {
  for (const name of ["sliders", "date_field", "duration_field", "Text and codes", "Addresses and networks", "Charts", "segmented", "breadcrumb", "steps", "tree", "time_picker", "reading", "What nobody knows"]) {
    test(`${name} is the same picture`, async ({ page, open }) => {
      const pictures: Buffer[] = [];
      for (const dir of [undefined, "rtl"] as const) {
        await open(name, { dir });
        await still(page);
        pictures.push(await page.screenshot({ animations: "disabled", caret: "hide" }));
      }
      expect(pictures[0]?.equals(pictures[1] as Buffer)).toBe(true);
    });
  }
  test("an arrow, a finger and what is shown agree", async ({ page, open, told, place }) => {
    test.skip(place !== "desktop", "With a mouse");
    await open("sliders", { dir: "rtl" });
    const track = await page.locator(".arx-slider .arx-track").first().boundingBox();
    if (!track) {
      throw new Error("There is no track");
    }
    await page.mouse.click(track.x + track.width * 0.8, track.y + 3);
    expect(await told()).toEqual([["level", 80]]);
    await page.keyboard.press("ArrowRight");
    expect((await told()).at(-1)).toEqual(["level", 81]);
    await still(page);
    const [thumb, fill] = [await page.locator(".arx-slider .arx-thumb").first().boundingBox(), await page.locator(".arx-slider .arx-track-fill").first().boundingBox()];
    expect((thumb?.x ?? 0) + (thumb?.width ?? 0) / 2).toBeCloseTo((fill?.x ?? 0) + (fill?.width ?? 0), -1);
  });
  test("words go by their own script", async ({ page, open }) => {
    await open("hebrew", { dir: "rtl" });
    for (const at of [".arx-button .arx-line", ".arx-dialog .arx-text"]) {
      const [first, mark] = await page.locator(at).filter({ hasText: "?" }).first().evaluate((one) => {
        const walk = document.createTreeWalker(one, NodeFilter.SHOW_TEXT);
        const text = walk.nextNode() as Text;
        return [0, text.data.indexOf("?")].map((i) => {
          const range = document.createRange();
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          return range.getBoundingClientRect().left;
        });
      });
      expect(mark).toBeLessThan(first ?? 0);
    }
  });
});

test.describe("twice as large", () => {
  test.skip(desk, "Once is enough");
  // As Command and plus does: half as many pixels, each twice as large
  test.use({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 2 });
  for (const name of ["A form", "keyboard", "sliders", "dialog", "drawer", "pin_pad", "calendar", "color_picker"]) {
    test(`${name} in the browser`, async ({ page, open }) => {
      await open(name);
      await still(page);
      expect((await look(page)).beyond).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
    test(`${name} without a size of its own`, async ({ page, open }) => {
      await open(name, { fluid: true });
      await still(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  }
  test("a finger's place is right inside of what is zoomed by CSS", async ({ page, open, told }) => {
    await open("sliders", { fluid: true });
    await still(page); // It goes by the width of the window, and has to know that first
    await page.evaluate(() => {
      document.body.style.zoom = "1.5";
    });
    await still(page);
    const track = await page.locator(".arx-slider .arx-track").first().boundingBox();
    if (!track) {
      throw new Error("There is no track");
    }
    await page.mouse.click(track.x + track.width * 0.25, track.y + 3);
    expect(await told()).toEqual([["level", 25]]);
  });
});
