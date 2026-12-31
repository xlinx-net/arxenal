// An app's own words for parts whose values it doesn't know, and that a mouse leaves no frame behind. By a mouse and the keys of a computer, in all three engines
import { boxOf } from "./finger.ts";
import { expect, offered, test } from "./stage.ts";

test.skip(({ place }) => place !== "desktop", "A mouse is on a desk");

test("a stage that a mouse drags shows no number until there are words for where it is", async ({ page, open, told }) => {
  await open("remote");
  const release = page.getByRole("slider", { name: "Amp, Release" });
  await expect(release).toHaveAttribute("aria-valuetext", "80 ms");
  const shape = await boxOf(page.locator(".arx-envelope-in"));
  const grip = await boxOf(page.locator(".arx-grip").nth(2));
  await page.mouse.move(grip.middle.x, grip.middle.y);
  await page.mouse.down();
  await page.mouse.move(shape.at(0.95).x, grip.middle.y, { steps: 6 });
  const head = page.locator(".arx-envelope .arx-head-value");
  await expect(head).toHaveText("Release");
  await expect(release).toHaveAttribute("aria-valuetext", "not known");
  await expect(page.getByRole("slider", { name: "Amp, Attack" })).toHaveAttribute("aria-valuetext", "5 ms");
  const now = (await told()).at(-1) as [string, string, string, number];
  expect(now.slice(0, 3)).toEqual(["amp", "release", "place"]);
  expect(now[3]).toBeGreaterThan(0.6);
  expect(Math.abs(now[3] * 100 - Math.round(now[3] * 100))).toBeLessThan(1e-6); // On one of its steps
  expect(await offered(page, "amp-release")).toMatchObject({ state: { value: now[3], steps: 100, says: "" } });
  // Words for where it was on its way are for nothing any more
  await page.evaluate(() => (window as unknown as { answer: (...all: unknown[]) => void }).answer("release", 0.55, "90 ms"));
  await expect(head).toHaveText("Release");
  await page.evaluate((value) => (window as unknown as { answer: (...all: unknown[]) => void }).answer("release", value, "210 ms"), now[3]);
  await expect(head).toHaveText("Release 210 ms");
  await expect(release).toHaveAttribute("aria-valuetext", "210 ms");
  await page.mouse.up();
  await expect(page.locator("[data-arx-mark]")).toHaveCount(0);
});

test("a fader that a mouse dragged has no frame, and its keys show one", async ({ page, open, told }) => {
  await open("faders");
  const lane = page.locator(".arx-fader-lane").first();
  const frame = () => lane.evaluate((one) => {
    const { outlineStyle, boxShadow, backgroundColor } = getComputedStyle(one);
    return [outlineStyle, boxShadow, backgroundColor, getComputedStyle(one, "::after").content].join(" ");
  });
  const before = await frame();
  const track = await boxOf(page.locator(".arx-fader .arx-track").first());
  await page.mouse.move(track.middle.x, track.middle.y);
  await page.mouse.down();
  await page.mouse.move(track.middle.x, track.at(0, 0.3).y, { steps: 6 });
  expect(await frame()).toBe(before);
  await page.mouse.up();
  await expect(page.locator("[data-arx-mark]")).toHaveCount(0);
  expect(await frame()).toBe(before);
  expect((await told()).at(-1)).toEqual(["level", 70]);
  // It has the page's focus, so the keys go on from there
  await page.keyboard.press("ArrowUp");
  expect((await told()).at(-1)).toEqual(["level", 71]);
  await expect(lane).toHaveAttribute("data-arx-mark", "held");
  expect(await frame()).not.toBe(before);
});
