// The catalogue's eleventh round in the engines: what is in the pixels of a line with holes and of lines with breaks, words that go by, and fingers on what nobody knows or can use
import type { Locator, Page } from "@playwright/test";
import { PNG } from "pngjs";
import { boxOf, Finger, hasRealFinger } from "./finger.ts";
import { expect, offered, still, tab, test } from "./stage.ts";

/** How many pixels of each row and column aren't as the first one is. */
async function drawn(page: Page, one: Locator): Promise<{ columns: number[]; rows: number[] }> {
  await one.scrollIntoViewIfNeeded();
  const box = await one.boundingBox();
  if (!box) {
    throw new Error("It isn't there");
  }
  const clip = { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) };
  const { data, width, height } = PNG.sync.read(await page.screenshot({ clip, animations: "disabled", caret: "hide" }));
  const [columns, rows] = [Array<number>(width).fill(0), Array<number>(height).fill(0)];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      if ([0, 1, 2].some((i) => Math.abs((data[at + i] ?? 0) - (data[i] ?? 0)) > 60)) {
        columns[x] = (columns[x] ?? 0) + 1;
        rows[y] = (rows[y] ?? 0) + 1;
      }
    }
  }
  return { columns, rows };
}

test("no line goes through a hole, and a value alone is a dot", async ({ page, open }) => {
  await open("lines", { fluid: true, round: false });
  await still(page);
  const { columns } = await drawn(page, page.locator(".arx-spark"));
  const inside = await page.locator(".arx-spark-in").evaluate((one) => [one.getBoundingClientRect().left - (one.parentElement?.getBoundingClientRect().left ?? 0), one.getBoundingClientRect().width] as const);
  const at = (point: number) => (columns[Math.round(inside[0] + (inside[1] * point) / 10)] ?? 0) > 0;
  expect([0.7, 1, 1.5, 2, 4, 7, 8.5, 10].filter((point) => !at(point))).toEqual([]);
  expect([2.5, 3, 3.5, 4.5, 5, 6, 6.5].filter(at)).toEqual([]);
});

test("four lines in one colour can be told apart", async ({ page, open }) => {
  await open("lines", { fluid: true, round: false });
  await still(page);
  const lit: number[] = [];
  for (const chart of await page.locator(".arx-chart-in").all()) {
    const { rows, columns } = await drawn(page, chart);
    lit.push(Math.max(...rows) / columns.length); // The row that the line lies in
  }
  const [whole = 0, long = 0, dots = 0, both = 0] = lit;
  expect(whole).toBeGreaterThan(0.95);
  expect(long).toBeGreaterThan(0.5);
  expect(long).toBeLessThan(0.75);
  expect(dots).toBeGreaterThan(0.1);
  expect(dots).toBeLessThan(0.4);
  expect(both).toBeGreaterThan(0.45);
  expect(both).toBeLessThan(0.9);
  expect(Math.abs(both - long)).toBeGreaterThan(0.03);
});

test("the line of a reading stands beside its words, or below them without room", async ({ page, open, engine }) => {
  await open("room");
  await still(page);
  const [room, door] = [page.locator(".arx-readout").first(), page.locator(".arx-readout").last()];
  await expect(door).toHaveAttribute("data-arx-below");
  const parts = async (one: Locator) => {
    const [label, past, value] = [await boxOf(one.locator(".arx-readout-label")), await boxOf(one.locator(".arx-readout-past")), await boxOf(one.locator(".arx-readout-value"))];
    return { label, past, value };
  };
  const below = await parts(door);
  expect(below.past.y).toBeGreaterThanOrEqual(below.value.y + below.value.height - 1);
  if ((await room.getAttribute("data-arx-below")) === null) {
    const beside = await parts(room);
    expect(beside.past.x).toBeGreaterThan(beside.label.x);
    expect(beside.past.x + beside.past.width).toBeLessThanOrEqual(beside.value.x);
    expect(beside.past.middle.y).toBeCloseTo(beside.value.middle.y, 0);
  }
  // Tab goes past them, and who can't see them has them as a text
  await page.keyboard.press(tab(engine));
  expect(await page.evaluate(() => document.activeElement?.textContent)).toBe("Next");
  await expect(page.getByText("Room: 21.5°C, lately from 19.0 to 21.5°C")).toHaveCount(1);
});

test.describe("words that go by", () => {
  const say = (page: Page, more: object) => page.evaluate((all) => (window as unknown as { say: (more: object) => void }).say(all), more);
  const left = (page: Page, copy = 0) => page.locator(".arx-marquee-way > span").nth(copy).evaluate((one) => one.getBoundingClientRect().left - (one.closest(".arx-marquee")?.getBoundingClientRect().left ?? 0));

  test("are where the clock says, and the next copy comes after them", async ({ page, open }) => {
    await open("going");
    await expect(page.locator(".arx-marquee-way")).toHaveCount(1); // Those that fit stand still
    expect(await left(page)).toBeCloseTo(0, 0);
    await say(page, { now: 4000 });
    await expect.poll(() => left(page)).toBeCloseTo(-120, 0);
    const wide = await page.locator(".arx-marquee-way > span").first().evaluate((one) => one.getBoundingClientRect().width);
    expect((await left(page, 1)) - (await left(page))).toBeGreaterThan(wide + 20);
    // At their place there is something to see, and beside it nothing
    const place = await boxOf(page.locator(".arx-marquee").first());
    const { columns } = await drawn(page, page.locator(".arx-marquee").first());
    expect(columns.some((count) => count > 0)).toBe(true);
    const clip = { x: Math.max(0, Math.round(place.x) - 30), y: Math.round(place.y), width: Math.min(29, Math.round(place.x) - 1), height: Math.round(place.height) };
    if (clip.width > 4) {
      const { data } = PNG.sync.read(await page.screenshot({ clip }));
      expect(data.every((value, i) => value === data[i % 4])).toBe(true);
    }
  });

  test("stand still as soon as the system wants less motion, and are cut then", async ({ page, open }) => {
    await open("going");
    await say(page, { now: 4000 });
    await expect.poll(() => left(page)).toBeCloseTo(-120, 0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator(".arx-marquee-way")).toHaveCount(0);
    const words = page.locator(".arx-marquee-still").first();
    expect(await words.evaluate((one) => [getComputedStyle(one).textOverflow, one.scrollWidth > one.clientWidth])).toEqual(["ellipsis", true]);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.locator(".arx-marquee-way")).toHaveCount(1);
    await say(page, { moves: false });
    await expect(page.locator(".arx-marquee-way")).toHaveCount(0);
  });

  test("stop once there is room for them", async ({ page, open, place }) => {
    test.skip(place !== "desktop", "There is only as much room on a desk");
    await open("going");
    await expect(page.locator(".arx-marquee-way")).toHaveCount(1);
    await say(page, { wide: 2000 });
    await page.addStyleTag({ content: ".arx-stage { --arx-font: Arial Narrow, sans-serif; } .arx-marquee { font-size: 9px !important; }" });
    await expect(page.locator(".arx-marquee-way")).toHaveCount(0);
  });

  test("move by themselves with the page's own clock", async ({ page, open }) => {
    await open("marquee");
    const way = page.locator(".arx-marquee-way").first();
    await expect(way).toHaveCount(1);
    await expect.poll(() => way.evaluate((one) => new DOMMatrix(getComputedStyle(one).transform).e), { timeout: 15_000 }).toBeLessThan(-20);
    await page.getByRole("button", { name: "Stop the words" }).click();
    await expect(page.locator(".arx-marquee-way")).toHaveCount(0);
  });

  test("are heard once, by the name that the engine gives them", async ({ page, open }) => {
    await open("going");
    const tree = await page.locator(".arx-page").ariaSnapshot();
    expect(tree.split("Words that are much too long").length - 1).toBe(1);
  });
});

test.describe("what nobody knows", () => {
  test("a finger that turns back takes the value along, and the next one takes the hollow cap", async ({ page, open, told, engine, place }) => {
    const touches = place !== "desktop";
    test.skip(touches && !hasRealFinger(engine), "Playwright can't send Firefox a finger that moves");
    await open("unknown");
    const track = await boxOf(page.locator(".arx-fader .arx-track"));
    const finger = touches ? await Finger.on(page, engine) : null;
    const go = async (...ys: number[]) => {
      const [first = 0, ...rest] = ys.map((y) => track.at(0.5, 1 - y));
      const from = first as { x: number; y: number };
      if (finger) {
        await finger.down(from.x, from.y);
        for (const to of rest) {
          await finger.to(to.x, to.y, 6);
        }
        await finger.up();
        return;
      }
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      for (const to of rest) {
        await page.mouse.move(to.x, to.y, { steps: 6 });
      }
      await page.mouse.up();
    };
    await go(0.5, 0.7, 0.4);
    const all = (await told()) as [string, number][];
    expect(all.every(([what]) => what === "heat")).toBe(true);
    expect(Math.max(...all.map(([, value]) => value))).toBeGreaterThan(66);
    expect(all.at(-1)?.[1]).toBeGreaterThan(36);
    expect(all.at(-1)?.[1]).toBeLessThan(44);
    await expect(page.locator(".arx-fader-hand")).toBeVisible(); // Where the control in the hand still is
    await go(0.2, 0.3);
    expect((await told()).length).toBe(all.length + 1);
    expect((await told()).at(-1)).toEqual(["control", expect.any(Number)]);
  });

  test("a toggle is no switch, and a press on it does nothing", async ({ page, open, told }) => {
    await open("unknown");
    await expect(page.getByRole("switch")).toHaveCount(1); // The other one
    await page.getByRole("button", { name: "Pump: not known" }).click();
    expect(await told()).toEqual([]);
    expect((await offered(page, "pump"))?.state).toEqual({});
    const [unknown, off] = [await boxOf(page.locator(".arx-switch-unknown")), await boxOf(page.locator(".arx-switch"))];
    expect([unknown.width, unknown.height].map(Math.round)).toEqual([off.width, off.height].map(Math.round)); // Nothing moves once somebody knows it
  });

  test("a tap on a slide says where to", async ({ page, open, told }) => {
    await open("unknown");
    await expect(page.locator(".arx-thumb")).toHaveCount(0);
    const track = await boxOf(page.locator(".arx-slider .arx-track"));
    await page.mouse.click(track.at(0.6).x, track.middle.y);
    const [what, value] = (await told())[0] as [string, number];
    expect(what).toBe("level");
    expect(Math.abs(value - 60)).toBeLessThan(3);
    await expect(page.locator(".arx-thumb")).toHaveCount(1);
  });
});

test("what is in a card that is disabled can't be used, fades once, and loses the page's focus", async ({ page, open, told, engine, place }) => {
  await open("caught");
  const light = page.locator(".arx-slider input");
  if (place === "desktop") {
    await light.focus();
  }
  await page.evaluate(() => (window as unknown as { lock: (on: boolean) => void }).lock(true));
  await expect(light).toBeDisabled();
  await still(page);
  // As much as the card, and no more
  const seen = await page.locator(".arx-slider").evaluate((one) => {
    let opacity = 1;
    for (let at: Element | null = one; at; at = at.parentElement) {
      opacity *= Number(getComputedStyle(at).opacity);
    }
    return [opacity, Number(getComputedStyle(one.closest(".arx-card") as Element).opacity)];
  });
  expect(seen[0]).toBeCloseTo(seen[1] ?? 0, 5);
  expect(seen[0]).toBeLessThan(1);
  const track = await boxOf(page.locator(".arx-slider .arx-track"));
  await page.mouse.click(track.at(0.9).x, track.middle.y);
  const fan = await boxOf(page.locator(".arx-toggle"));
  await page.mouse.click(fan.middle.x, fan.middle.y);
  expect(await told()).toEqual([]);
  if (place === "desktop") {
    await page.keyboard.press(tab(engine));
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe("Next");
  }
  await page.evaluate(() => (window as unknown as { lock: (on: boolean) => void }).lock(false));
  await expect(light).toBeEnabled();
  await page.mouse.click(fan.middle.x, fan.middle.y);
  expect(await told()).toEqual([["fan", true]]);
});
