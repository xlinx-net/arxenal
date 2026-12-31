// The catalogue's fifteenth round in the engines: when a person is done with a field on a page that has more than the stage, three wheels on narrow screens, and parts by an app's names
import { boxOf } from "./finger.ts";
import { expect, offered, tab, test } from "./stage.ts";

for (const [where, leave] of Object.entries({
  "to an input of the app's own": async (page) => page.locator("#after").click(),
  "to nothing, beside the stage": async (page) => {
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.evaluate(() => void document.body.insertAdjacentHTML("beforeend", '<div id="nothing" style="height:60px">Words</div>'));
    expect(height).toBeGreaterThan(0);
    await page.locator("#nothing").click();
  },
  "to a button of the app's own": async (page) => {
    await page.evaluate(() => void document.body.insertAdjacentHTML("beforeend", '<button id="own" type="button">Own</button>'));
    await page.locator("#own").click(); // Which gets no focus in Safari
  },
} satisfies Record<string, (page: import("@playwright/test").Page) => Promise<unknown>>)) {
  test(`a person who goes ${where} is done with a field, once`, async ({ page, open, told, place }) => {
    test.skip(place !== "desktop", "By a mouse, which all three engines have");
    await open("done", { beside: true, round: false });
    await page.locator(".arx-field-input").first().click();
    await page.keyboard.type("10");
    const before = await told();
    expect(before.map((one) => (one as unknown[])[0])).toEqual(["change", "change"]);
    await leave(page);
    expect((await told()).slice(before.length)).toEqual([["done", "10.168.1.5"]]);
    await page.locator(".arx-field-input").first().click();
    await leave(page).catch(() => {});
    expect((await told()).slice(before.length)).toHaveLength(1);
  });
}

test("Enter says it and lets go, and the next one holds it again", async ({ page, open, told, place }) => {
  test.skip(place !== "desktop", "By keys");
  await open("done", { round: false });
  await page.locator(".arx-field-input").first().click();
  await page.keyboard.type("10");
  await page.keyboard.press("Enter");
  expect((await told()).at(-1)).toEqual(["done", "10.168.1.5"]);
  expect(await page.evaluate(() => window.stage?.held())).toBe(false);
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.stage?.held())).toBe(true);
  expect((await told()).filter((one) => (one as unknown[])[0] === "done")).toHaveLength(1);
});

test("a host is done with by Tab and a text isn't, but by Enter both are", async ({ page, open, told, place, engine }) => {
  test.skip(place !== "desktop", "By keys");
  await open("done", { round: false });
  const names = async () => (await told()).map((one) => (one as unknown[])[0]);
  await page.locator(".arx-text-input").first().click();
  await page.locator(".arx-text-input").first().evaluate((input: HTMLInputElement) => input.setSelectionRange(3, 3)); // End does something else on each system
  await page.keyboard.type("2");
  await page.keyboard.press(tab(engine));
  expect(await told()).toEqual([["host", "nas2"]]);
  await page.locator(".arx-text-input").nth(1).click();
  await page.keyboard.type("a");
  await page.keyboard.press(tab(engine));
  expect(await names()).toEqual(["host"]);
  await page.locator(".arx-text-input").nth(1).click();
  await page.keyboard.press("Enter");
  expect(await names()).toEqual(["host", "text"]);
});

test("from one wheel of a date to the next is not elsewhere", async ({ page, open, told, place }) => {
  test.skip(place !== "desktop", "By a mouse, which all three engines have");
  await open("done", { round: false });
  const wheels = page.locator(".arx-date-wheels .arx-wheel");
  for (const at of [0, 1]) {
    const box = await boxOf(wheels.nth(at));
    await page.mouse.click(box.at(0.5, 0.15).x, box.at(0.5, 0.15).y); // The row above
  }
  expect(await told()).toEqual([]);
  await page.locator(".arx-button").last().click();
  expect(await told()).toEqual([["day", "2026-11-27"], ["next"]]);
});

for (const side of [180, 240, 320, 466]) {
  test(`three wheels have room on a round screen of ${side}`, async ({ page, open }) => {
    await page.setViewportSize({ width: side, height: side });
    await open("seconds", { round: true });
    const all = await page.locator(".arx-time").evaluateAll((times) =>
      times.map((time) => {
        const [own, column] = [time.getBoundingClientRect(), (time.closest(".arx-page-column") ?? time).getBoundingClientRect()];
        const wheels = [...time.querySelectorAll(".arx-wheel")].map((one) => one.getBoundingClientRect());
        const row = time.querySelector<HTMLElement>(".arx-wheel-row");
        const range = document.createRange();
        range.selectNodeContents(row as HTMLElement);
        const half = time.querySelector(".arx-time-half")?.getBoundingClientRect();
        return { left: own.left - column.left, right: column.right - own.right, gaps: wheels.slice(1).map((one, i) => one.left - (wheels[i]?.right ?? 0)), wheel: wheels[0]?.width ?? 0, digits: range.getBoundingClientRect().width, after: half ? half.left - (wheels.at(-1)?.right ?? 0) : 0, inside: own.right - Math.max(half?.right ?? 0, wheels.at(-1)?.right ?? 0) };
      }),
    );
    expect(all).toHaveLength(2);
    for (const { left, right, gaps, wheel, digits, after, inside } of all) {
      expect(left).toBeGreaterThan(-0.6);
      expect(right).toBeGreaterThan(-0.6);
      expect(Math.min(...gaps)).toBeGreaterThan(0);
      expect(wheel).toBeGreaterThanOrEqual(digits);
      expect(after).toBeGreaterThan(-0.6);
      expect(inside).toBeGreaterThan(-0.6);
    }
  });
}

test("a mouse turns the wheel of the seconds, and the native control says what it is", async ({ page, open, told, place }) => {
  test.skip(place !== "desktop", "By a mouse, which all three engines have");
  await open("seconds", { round: false });
  const wheel = await boxOf(page.locator('.arx-time [data-part="2"]').first());
  await page.mouse.click(wheel.at(0.5, 0.85).x, wheel.at(0.5, 0.85).y); // The row below
  expect(await told()).toEqual([["time", 6, 45, 31]]);
  expect(await offered(page, "start-second")).toMatchObject({ state: { value: 31 } });
  await expect(page.locator('.arx-time input[type="range"]').nth(2)).toHaveAttribute("aria-valuetext", "31");
});

test("an app's names are written, or its letters where only these have room", async ({ page, open }) => {
  await open("named");
  await expect(page.locator(".arx-letter")).toHaveText(["M", "S"]);
  const days = await page.locator(".arx-weekday").allTextContents();
  expect(days.slice(0, 3)).toEqual(["M", "T", "Mi"]);
  const names = await page.locator(".arx-envelope-name").allTextContents();
  expect([["Anschlag", "Abfall", "", "Ausklang"], ["A", "A", "S", "A"]]).toContainEqual(names);
  const wide = await page.locator(".arx-weekday").evaluateAll((all) => all.map((one) => one.scrollWidth - one.clientWidth));
  expect(Math.max(...wide)).toBeLessThanOrEqual(0);
});
