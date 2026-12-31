// The catalogue's thirteenth round in the engines: a finger that is ahead of the app, parts that can't be changed, how wide a time is, and a stage that is a part of a page
import { boxOf } from "./finger.ts";
import { expect, offered, still, test } from "./stage.ts";

type Say = { say: { heat: (value: number) => void; band: (low: number, high: number) => void } };

test("what the app says waits for a hand, and what it said before it was told something newer is dropped", async ({ page, open, place }) => {
  test.skip(place !== "desktop", "By a mouse, which all three engines have");
  await open("told");
  const heat = (value: number) => page.evaluate((now) => (window as unknown as Say).say.heat(now), value);
  const track = await boxOf(page.locator(".arx-slider .arx-track").first());
  const input = page.getByRole("slider", { name: "Heat" });
  await page.mouse.move(track.at(0.1).x, track.middle.y);
  await page.mouse.down();
  await page.mouse.move(track.at(0.6).x, track.middle.y, { steps: 5 });
  await expect(input).toHaveValue("60");
  await heat(35);
  await expect(input).toHaveValue("60");
  await page.mouse.move(track.at(0.8).x, track.middle.y, { steps: 5 });
  await page.mouse.up();
  await expect(input).toHaveValue("80"); // It was told of 80 after it said 35
  await page.mouse.down();
  await page.mouse.move(track.at(0.5).x, track.middle.y, { steps: 5 });
  await heat(35);
  await heat(40);
  await expect(input).toHaveValue("50");
  await page.mouse.up();
  await expect(input).toHaveValue("40");
});

test("the other end of a slider goes where the app says while a hand has one", async ({ page, open, place }) => {
  test.skip(place !== "desktop", "By a mouse, which all three engines have");
  await open("told");
  const track = await boxOf(page.locator(".arx-slider .arx-track").nth(1));
  await page.mouse.move(track.at(0.1).x, track.middle.y);
  await page.mouse.down();
  await page.mouse.move(track.at(0.3).x, track.middle.y, { steps: 5 });
  await page.evaluate(() => (window as unknown as Say).say.band(5, 80));
  await expect(page.getByRole("slider", { name: "Band, from" }).or(page.getByRole("slider", { name: "from" })).first()).toHaveValue("30");
  expect(await offered(page, "band-high")).toMatchObject({ state: { value: 80 } });
  await page.mouse.up();
  expect(await offered(page, "band-low")).toMatchObject({ state: { value: 5 } });
});

test("a time is as wide as its wheels, and in the middle of its page", async ({ page, open }) => {
  await open("told");
  const all = await page.locator(".arx-time").evaluate((time) => {
    const box = (one: Element | null) => one?.getBoundingClientRect() ?? new DOMRect();
    const [own, first, last, column] = [box(time), box(time.querySelector('[data-part="0"]')), box(time.querySelector('[data-part="1"]')), box(time.closest(".arx-page-column"))];
    return { beside: [first.left - own.left, own.right - last.right], off: own.left + own.width / 2 - column.left - column.width / 2, share: own.width / column.width };
  });
  for (const one of all.beside) {
    expect(Math.abs(one)).toBeLessThan(1);
  }
  expect(Math.abs(all.off)).toBeLessThan(1);
  expect(all.share).toBeLessThan(0.75);
});

test("a part that can't be changed is pale, isn't moved, and no key comes to it", async ({ page, open, told, place }) => {
  test.skip(place !== "desktop", "By a mouse, which all three engines have");
  await open("locked");
  await still(page);
  const pale = await page.locator("[data-arx-off]").evaluateAll((all) => all.map((one) => Number(getComputedStyle(one).opacity)));
  expect(pale.length).toBeGreaterThan(3);
  expect(Math.max(...pale)).toBeLessThan(0.7);
  const track = await boxOf(page.locator(".arx-slider .arx-track").first());
  await page.mouse.move(track.at(0.2).x, track.middle.y);
  await page.mouse.down();
  await page.mouse.move(track.at(0.4).x, track.middle.y, { steps: 5 });
  await page.mouse.up();
  expect((await told()).at(-1)).toEqual(["band", 20, 40]); // The end that can
  const pad = await boxOf(page.locator(".arx-pad-surface"));
  await page.mouse.move(pad.at(0.5, 0.5).x, pad.at(0.5, 0.5).y);
  await page.mouse.down();
  await page.mouse.move(pad.at(0.9, 0.1).x, pad.at(0.9, 0.1).y, { steps: 5 });
  await page.mouse.up();
  const [, x, y] = (await told()).at(-1) as [string, number, number];
  expect(x).toBe(0);
  expect(y).toBeGreaterThan(50);
  const before = (await told()).length;
  await page.locator(".arx-weekday[data-arx-off]").click({ force: true });
  expect((await told()).length).toBe(before);
  const low = page.locator(".arx-slider input").first();
  await expect(low).toBeDisabled();
  await expect(low).toHaveAttribute("aria-description", "Fixed");
});

test("what becomes one that can't be changed under a hand is let go of", async ({ page, open, told, place }) => {
  test.skip(place !== "desktop", "By a mouse, which all three engines have");
  await open("locked");
  const track = await boxOf(page.locator(".arx-slider .arx-track").first());
  await page.mouse.move(track.at(0.6).x, track.middle.y);
  await page.mouse.down();
  await page.mouse.move(track.at(0.8).x, track.middle.y, { steps: 5 });
  await page.evaluate(() => (window as unknown as { lock: (one: string, all: object[]) => void }).lock("band", [{ part: "low" }, { part: "high" }]));
  const before = (await told()).length;
  await page.mouse.move(track.at(0.9).x, track.middle.y, { steps: 5 });
  await page.mouse.up();
  expect((await told()).length).toBe(before);
  expect(await offered(page, "band-high")).toMatchObject({ state: { enabled: false, value: 80 } });
});

test("a stage that is a part of a page has the sizes of its window, however low it is", async ({ page, open }) => {
  await open("slider", { part: true, round: false });
  const { scale, tiny, height, shorter } = await page.evaluate(() => ({ ...(window.stage?.metrics ?? { scale: 0, tiny: true, height: 0 }), shorter: Math.min(window.innerWidth, window.innerHeight) }));
  expect(tiny).toBe(false);
  expect(height).toBe(96);
  expect(scale).toBeCloseTo(shorter / 466, 3);
});
