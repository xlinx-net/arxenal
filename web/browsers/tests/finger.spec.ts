// By touch. Chromium and WebKit get real touch events; Firefox has no way to be sent any but a tap
import { boxOf, Finger, hasRealFinger, scrollsByFinger } from "./finger.ts";
import { expect, still, test } from "./stage.ts";

test.skip(({ place }) => place === "desktop", "without a touch screen");

test("a tap switches, and a tap on a track goes there", async ({ page, open, told }) => {
  await open("keyboard");
  const pump = await boxOf(page.getByRole("switch", { name: "Pump" }));
  await page.touchscreen.tap(pump.middle.x, pump.middle.y);
  const track = await boxOf(page.locator(".arx-slider .arx-track").first());
  await page.touchscreen.tap(track.at(0.8).x, track.at(0.8).y);
  const all = await told();
  expect(all[0]).toEqual(["pump", true]);
  expect(all).toHaveLength(2);
  expect((all[1] as [string, number])[1]).toBeCloseTo(80, -0.5);
});

test("on a stage without a keyboard a field opens the kit's own", async ({ page, open, told }) => {
  await open("fields", { keyboard: "arx" });
  const input = page.locator(".arx-text-input").first();
  await expect(input).toHaveAttribute("inputmode", "none");
  const { middle } = await boxOf(input);
  await page.touchscreen.tap(middle.x, middle.y);
  const keyboard = page.locator(".arx-keyboard");
  await expect(keyboard).toBeVisible();
  await still(page);
  for (const letter of ["k", "i", "t"]) {
    const key = await boxOf(keyboard.getByRole("button", { name: letter, exact: true }));
    await page.touchscreen.tap(key.middle.x, key.middle.y);
  }
  expect((await told()).at(-1)).toEqual(["text", "kit"]);
});

test.describe("a drag", () => {
  test.skip(({ engine }) => !hasRealFinger(engine), "Playwright can't send Firefox a finger that moves");

  test("moves a slider with the finger", async ({ page, open, told, engine }) => {
    await open("sliders");
    const finger = await Finger.on(page, engine);
    const track = await boxOf(page.locator(".arx-slider .arx-track").first());
    await finger.drag(track.at(0.4), track.at(0.9));
    const levels = (await told()).map((one) => (one as [string, number])[1]);
    expect(levels.length).toBeGreaterThan(3);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(levels.at(-1)).toBe(90);
  });

  test("takes the nearer end of a range", async ({ page, open, told, engine }) => {
    await open("sliders");
    const finger = await Finger.on(page, engine);
    const track = await boxOf(page.locator(".arx-slider .arx-track").nth(1));
    await finger.drag(track.at(0.66), track.at(0.9));
    expect((await told()).at(-1)).toEqual(["comfort", 19, 28]);
  });

  test("up the page over a slider scrolls and changes nothing", async ({ page, open, told, engine }) => {
    test.skip(!scrollsByFinger(engine), "This build of WebKit scrolls nothing by touch");
    await open("sliders");
    const finger = await Finger.on(page, engine);
    const track = await boxOf(page.locator(".arx-slider .arx-track").first());
    await finger.drag(track.at(0.5), { x: track.at(0.5).x, y: track.at(0.5).y - 100 });
    expect(await told()).toEqual([]);
    await expect.poll(() => page.locator(".arx-page").evaluate((one) => one.scrollTop)).toBeGreaterThan(50);
  });

  test("over a list goes through it, and picks nothing", async ({ page, open, told, engine }) => {
    await open("rooms");
    const finger = await Finger.on(page, engine);
    const list = await boxOf(page.getByRole("listbox"));
    await finger.drag(list.at(0.5, 0.7), list.at(0.5, 0.2), 4);
    await still(page);
    const now = Number(await page.locator(".arx-list-row[data-arx-inside]").getAttribute("data-index"));
    expect(now).toBeGreaterThan(2);
    expect(await told()).toEqual([]);
    // Then a tap on the one in the window picks it
    const row = await boxOf(page.locator(".arx-list-row[data-arx-inside]"));
    await page.touchscreen.tap(row.middle.x, row.middle.y);
    expect(await told()).toEqual([["room", now]]);
  });

  test("turns the wheel, and what is in the middle is chosen", async ({ page, open, told, engine }) => {
    await open("wheel");
    const finger = await Finger.on(page, engine);
    const wheel = await boxOf(page.locator(".arx-wheel"));
    await finger.drag(wheel.middle, { x: wheel.middle.x, y: wheel.middle.y - 90 });
    await still(page);
    const all = await told();
    expect(all).toHaveLength(1);
    const chosen = (all[0] as [string, number])[1];
    expect(chosen).toBeGreaterThan(1);
    await expect(page.locator(".arx-wheel-row[data-arx-inside]")).toHaveAttribute("data-row", `${chosen}`);
  });

  test("holding confirms, and letting go early doesn't", async ({ page, open, told, engine }) => {
    await open("confirm");
    const finger = await Finger.on(page, engine);
    const hold = page.getByRole("button", { name: "Delete the log" });
    const { middle } = await boxOf(hold);
    await finger.down(middle.x, middle.y);
    await expect(page.locator(".arx-hold-share")).toBeVisible();
    await finger.up();
    expect(await told()).toEqual([]);
    await expect(page.locator(".arx-hold-share")).toHaveCount(0);
    await finger.down(middle.x, middle.y);
    await expect.poll(told).toEqual([["held"]]);
    await finger.up();
    expect(await told()).toEqual([["held"]]);
  });

  test("off the button it is held on ends that", async ({ page, open, told, engine }) => {
    await open("confirm");
    const finger = await Finger.on(page, engine);
    const { middle, y } = await boxOf(page.getByRole("button", { name: "Delete the log" }));
    await finger.down(middle.x, middle.y);
    await expect(page.locator(".arx-hold-share")).toBeVisible();
    await finger.to(middle.x, y - 30, 3);
    await expect(page.locator(".arx-hold-share")).toHaveCount(0);
    await finger.up();
    expect(await told()).toEqual([]);
  });

  test("slides to the end to confirm, and not half of the way", async ({ page, open, told, engine }) => {
    await open("confirm");
    const finger = await Finger.on(page, engine);
    const slide = await boxOf(page.locator(".arx-confirm").nth(1).locator(".arx-slide, [class*=slide]").first());
    await finger.drag(slide.at(0.1), slide.at(0.5));
    expect(await told()).toEqual([]);
    await finger.drag(slide.at(0.1), slide.at(1));
    expect(await told()).toEqual([["slid"]]);
  });

  test("by its handle puts one elsewhere in the order", async ({ page, open, told, engine }) => {
    await open("order");
    const finger = await Finger.on(page, engine);
    const rows = page.locator(".arx-order-row");
    const [first, third] = [await boxOf(rows.nth(0)), await boxOf(rows.nth(2))];
    await finger.drag(first.at(0.94), third.at(0.94));
    expect((await told()).at(-1)).toEqual(["order", ["phone", "turntable", "radio", "television"]]);
    // Elsewhere on a row a drag is for the page
    const before = (await told()).length;
    await finger.drag(third.at(0.3), first.at(0.3));
    expect(await told()).toHaveLength(before);
  });

  test("goes everywhere on a pad", async ({ page, open, told, engine }) => {
    await open("pad");
    const finger = await Finger.on(page, engine);
    const pad = await boxOf(page.locator(".arx-pad-surface"));
    await finger.drag(pad.middle, pad.at(0.99, 0.01));
    expect((await told()).at(-1)).toEqual(["pad", 100, 100]);
  });

  test("beside a drawer closes it", async ({ page, open, told, place }) => {
    test.skip(place === "round", "Nothing is beside it on a round screen");
    await open("drawer");
    await expect(page.getByRole("dialog")).toBeVisible();
    await still(page);
    const panel = await boxOf(page.locator(".arx-drawer-panel"));
    const size = page.viewportSize();
    await page.touchscreen.tap(((panel.x + panel.width) + (size?.width ?? 0)) / 2, 700);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await told()).toEqual([["closed"]]);
  });
});
