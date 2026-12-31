// What an app on a phone asked for: a ring that has room for its handle, a colon between its wheels, no mark where no dial is, and an app that answers late
import { boxOf, Finger, hasRealFinger, scrollsByFinger } from "./finger.ts";
import { expect, still, tab, test } from "./stage.ts";

/** How far what is drawn in a ring reaches beyond the component's own box, in pixels. `held`: with the line around the handle. */
const beyond = (ring: Element) => {
  const own = ring.getBoundingClientRect();
  // By points of its outline and half of its line, as each engine takes another box for something that is turned
  const all = [...ring.querySelectorAll<SVGGeometryElement>("svg circle, svg path:not(pattern path)")].flatMap((one) => {
    const [matrix, length] = [one.getScreenCTM() as DOMMatrix, one.getTotalLength()];
    const { stroke, strokeWidth } = getComputedStyle(one);
    const line = stroke === "none" ? 0 : (Number.parseFloat(strokeWidth) / 2) * Math.hypot(matrix.a, matrix.b);
    return Array.from({ length: 24 }, (_, i) => {
      const { x, y } = one.getPointAtLength((length * i) / 24).matrixTransform(matrix);
      return Math.max(own.left - x, own.top - y, x - own.right, y - own.bottom) + line;
    });
  });
  return Math.max(...all);
};

test.describe("the hand of the hue", () => {
  test("has room in the picker, wherever it is and however large that is", async ({ page, open }) => {
    await open("rings");
    for (let i = 0; i < 3; i++) {
      const ring = page.locator(".arx-color").nth(i);
      for (const hue of [0, 45, 90, 180, 270, 359]) {
        await ring.locator("input").first().evaluate((input, value) => {
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, String(value));
          input.dispatchEvent(new Event("input", { bubbles: true }));
        }, hue);
        await expect(ring.locator("input").first()).toHaveValue(String(hue));
        expect(await ring.evaluate(beyond), `${i} at ${hue}`).toBeLessThan(0.6);
      }
    }
  });

  test("isn't cut off by any stage, also while it is held", async ({ page, open }) => {
    await open("color_picker", { sheet: true });
    const rings = page.locator(".arx-color");
    await expect(rings).toHaveCount(8); // Six round ones and two tiny ones
    for (let i = 0; i < 8; i++) {
      const input = rings.nth(i).locator("input").first();
      await input.focus();
      await page.keyboard.press("ArrowUp");
      await expect(rings.nth(i).locator(".arx-color-held")).toHaveCount(1);
      await still(page);
      expect(await rings.nth(i).evaluate(beyond), `stage ${i}`).toBeLessThan(0.6);
      const [ring, stage] = await rings.nth(i).evaluate((one) => [one, one.closest(".arx-stage") as Element].map((each) => {
        const { left, top, right, bottom } = each.getBoundingClientRect();
        return { left, top, right, bottom };
      }));
      expect(ring && stage && ring.left >= stage.left - 0.5 && ring.right <= stage.right + 0.5 && ring.top >= stage.top - 0.5 && ring.bottom <= stage.bottom + 0.5, `stage ${i}`).toBe(true);
    }
  });
});

test("the colon is in the middle between the wheels, wherever those are", async ({ page, open }) => {
  for (const [name, how] of [["times", {}], ["times", { dir: "rtl" }], ["time_picker", { sheet: true }]] as const) {
    await open(name, how);
    const all = await page.locator(".arx-time").evaluateAll((times) =>
      times.map((time) => {
        const middle = (one: Element | null) => {
          const box = one?.getBoundingClientRect() ?? new DOMRect();
          return [box.left + box.width / 2, box.top + box.height / 2] as const;
        };
        const [a, b, colon] = [middle(time.querySelector('[data-part="0"]')), middle(time.querySelector('[data-part="1"]')), middle(time.querySelector(".arx-time-colon"))];
        return { off: colon[0] - (a[0] + b[0]) / 2, above: a[1] - colon[1], apart: Math.abs(a[0] - b[0]), wide: time.querySelector(".arx-wheel")?.clientWidth ?? 0, left: Math.min(a[0], b[0]) };
      }),
    );
    expect(all.length).toBeGreaterThan(2);
    for (const { off, above, apart, wide } of all) {
      expect(Math.abs(off)).toBeLessThan(0.6);
      expect(above).toBeGreaterThan(0); // The upper dot of two
      expect(apart).toBeLessThan(wide * 1.3); // It makes the gap no wider
    }
    if (name === "times") {
      expect(new Set(all.map(({ left }) => Math.round(left))).size).toBe(3); // They really are in three places
    }
  }
});

test.describe("without a dial", () => {
  const marks = "[data-arx-mark], .arx-wheel-window[data-arx-held], [data-arx-strong]";

  test("a touch or a click leaves no mark, and a key shows where it is", async ({ page, open, place, engine, told }) => {
    await open("touched", { dial: "none" });
    for (const what of [".arx-slider .arx-track", "[role=switch]", '.arx-time [data-part="1"]', ".arx-weekday"]) {
      const { middle } = await boxOf(page.locator(what).first());
      await (place === "desktop" ? page.mouse.click(middle.x, middle.y) : page.touchscreen.tap(middle.x, middle.y));
      await expect(page.locator(marks), what).toHaveCount(0);
    }
    expect((await told()).length).toBeGreaterThan(2);
    await page.locator(".arx-weekday").first().focus();
    await page.keyboard.press(tab(engine));
    await expect(page.locator("[data-arx-mark]")).toHaveCount(1);
    const { middle } = await boxOf(page.locator("[role=switch]").first());
    await (place === "desktop" ? page.mouse.click(middle.x, middle.y) : page.touchscreen.tap(middle.x, middle.y));
    await expect(page.locator(marks)).toHaveCount(0);
  });

  test("a stage that says nothing has its mark as before", async ({ page, open, place }) => {
    await open("touched");
    const { middle } = await boxOf(page.locator(".arx-slider .arx-track").first());
    await (place === "desktop" ? page.mouse.click(middle.x, middle.y) : page.touchscreen.tap(middle.x, middle.y));
    await expect(page.locator("[data-arx-mark=held]")).toHaveCount(1);
  });

  test("a finger scrolls the page over a slider that it touched before", async ({ page, open, place, engine, told }) => {
    test.skip(place === "desktop" || !hasRealFinger(engine) || !scrollsByFinger(engine), "No finger here that scrolls");
    await open("touched", { dial: "none" });
    const track = await boxOf(page.locator(".arx-slider .arx-track").first());
    await page.touchscreen.tap(track.at(0.5).x, track.at(0.5).y);
    const before = await told();
    const finger = await Finger.on(page, engine);
    await finger.drag(track.at(0.8), { x: track.at(0.8).x + 2, y: track.at(0.8).y - 100 });
    expect(await told()).toEqual(before);
    await expect.poll(() => page.locator(".arx-page").evaluate((one) => one.scrollTop)).toBeGreaterThan(50);
  });
});

test("an app that answers late takes nothing from under a hand that is still down", async ({ page, open, place }) => {
  test.skip(place !== "desktop", "By a mouse, which all three engines have");
  await open("late");
  const answer = (what: "paint" | "hue", value: string | number) => page.evaluate(([name, now]) => (window as unknown as { answer: Record<string, (value: unknown) => void> }).answer[name as string]?.(now), [what, value]);
  const red = page.getByRole("slider", { name: "Paint, red" });
  const band = await boxOf(page.locator(".arx-tracks .arx-band").first());
  await page.mouse.move(band.at(0.1).x, band.middle.y);
  await page.mouse.down();
  await page.mouse.move(band.at(0.8).x, band.middle.y, { steps: 5 });
  const now = await red.inputValue();
  expect(Number(now)).toBeGreaterThan(180);
  await answer("paint", "#502030");
  await answer("paint", "#508030");
  await expect(page.getByRole("slider", { name: "Paint, green" })).toHaveValue("128");
  await expect(red).toHaveValue(now);
  await page.mouse.up();
  await expect(red).toHaveValue("80");
  const ring = await boxOf(page.locator(".arx-color"));
  await page.mouse.move(ring.at(0.5, 0.07).x, ring.at(0.5, 0.07).y);
  await page.mouse.down();
  await page.mouse.move(ring.at(0.93, 0.5).x, ring.at(0.93, 0.5).y, { steps: 5 });
  const hue = page.getByRole("slider", { name: "Lamp, hue" });
  const there = await hue.inputValue();
  expect(Math.abs(Number(there) - 90)).toBeLessThan(3);
  await answer("hue", 40);
  await expect(hue).toHaveValue(there);
  await page.mouse.up();
  await expect(hue).toHaveValue("40");
});
