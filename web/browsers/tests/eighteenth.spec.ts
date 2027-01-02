// The catalogue's eighteenth round in the engines: three pickers with a place for none, with none and with what nobody knows, and what is only half typed
import { look } from "./eyes.ts";
import { boxOf } from "./finger.ts";
import { expect, still, tab, test } from "./stage.ts";

const skins = ["graphite", "paper", "hairline", "bubble", "ink", "console", "xlinx"] as const;
const name = "pickers that may be empty";

test("each picker is whole with a value, with none and with what nobody knows, and nothing moves from one to the next", async ({ page, open, place }) => {
  for (const skin of skins) {
    for (const px of place === "desktop" ? [466, 240, 127] : [undefined]) {
      await open(name, { skin, ...(px ? { px, round: px !== 127 } : {}) });
      await still(page);
      const places = () =>
        page.evaluate(() =>
          [".arx-well-row", ".arx-well", ".arx-well-row > .arx-field-none", ".arx-well .arx-line", ".arx-date-picker", ".arx-date-head > :first-child", ".arx-wheel", ".arx-none-row", ".arx-calendar", ".arx-calendar-head", ".arx-calendar tbody"].map((one) =>
            [...document.querySelectorAll(one)].map((each) => {
              const { x, y, width, height } = each.getBoundingClientRect();
              return [one, ...[one.endsWith(".arx-line") ? 0 : width, x, y, height].map(Math.round)].join(" ");
            }),
          ),
        );
      const before = await places();
      const seen = [await page.locator(".arx-page").screenshot()];
      for (const is of ["value", "clear", "setUnknown"] as const) {
        if (is !== "value") {
          await page.evaluate((how) => window.pickers.forEach((one) => one?.[how]()), is);
          await still(page);
          seen.push(await page.locator(".arx-page").screenshot());
        }
        const { cut, beyond } = await look(page);
        // On a tiny screen a label gives way to what is across from it
        expect([...cut.filter((one) => !(px === 127 && one.startsWith("span.arx-line"))), ...beyond], `${skin} ${px} ${is}`).toEqual([]);
        expect(await places(), `${skin} ${px} ${is}`).toEqual(before);
      }
      expect(new Set(seen.map((one) => one.toString("base64"))).size, `${skin} ${px}: three that look different`).toBe(3);
    }
  }
});

test("the places for none are as large as a finger, and lie on no day", async ({ page, open }) => {
  for (const skin of skins) {
    await open(name, { skin });
    await still(page);
    const least = await page.evaluate(() => Math.trunc(48 * (window.stage?.metrics.scale ?? 1)));
    for (const one of await page.locator(".arx-well-row > .arx-field-none, .arx-date-picker .arx-none").all()) {
      const box = await one.boundingBox();
      expect(Math.min(box?.width ?? 0, box?.height ?? 0), skin).toBeGreaterThanOrEqual(least - 1);
    }
    // Every month that there can be ends before it, also one of six weeks
    const over = await page.evaluate(() => {
      const none = document.querySelector(".arx-calendar .arx-none")?.getBoundingClientRect() ?? new DOMRect();
      const table = document.querySelector(".arx-calendar table")?.getBoundingClientRect() ?? new DOMRect();
      const row = document.querySelector(".arx-calendar tbody tr")?.getBoundingClientRect() ?? new DOMRect();
      const sixth = document.querySelector(".arx-calendar thead")?.getBoundingClientRect().bottom ?? 0;
      return { left: none.left - table.left - (table.width / 7) * 2, top: none.top - (sixth + 5 * row.height), bottom: sixth + 6 * row.height - none.bottom };
    });
    expect(Math.min(...Object.values(over)), `${skin} ${JSON.stringify(over)}`).toBeGreaterThanOrEqual(-1);
  }
});

test("a tap there says none, and a tap on a day says that one", async ({ page, open, told, place }) => {
  test.skip(place === "desktop", "By a finger");
  await open(name, { dial: "none" });
  const at = async (selector: string) => {
    const one = page.locator(selector).first();
    await one.scrollIntoViewIfNeeded();
    const { middle } = await boxOf(one);
    await page.touchscreen.tap(middle.x, middle.y);
  };
  await at("button.arx-field-none");
  await at(".arx-date-picker button.arx-none");
  await at(".arx-calendar button.arx-none");
  expect(await told()).toEqual([["flag", ""], ["leaves", ""], ["booked", ""]]);
  await at(".arx-calendar button[aria-label='9 March']");
  expect((await told()).at(-1)).toEqual(["booked", "2027-03-09"]);
  await expect(page.locator(".arx-calendar button.arx-none")).toBeVisible();
});

test("a keyboard gets to each of these places, and Enter there says none", async ({ page, open, told, engine, place }) => {
  test.skip(place !== "desktop", "By a keyboard");
  await open(name);
  const focused = page.locator("*:focus");
  const names = ["Flag: #3d9bff", "Flag, None", "Hull: #ffc93c", "Hull, None", "Leaves, day", "Leaves, month", "Leaves, year", "Leaves, None"];
  for (const one of names) {
    await page.keyboard.press(tab(engine));
    await expect(focused).toHaveAccessibleName(one);
  }
  await page.keyboard.press("Enter");
  expect(await told()).toEqual([["leaves", ""]]);
  await expect(focused).toHaveAccessibleName("Leaves, day");
  await expect(focused).toHaveAttribute("aria-valuetext", "not set");
  // From none a hand begins with today
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  expect((await told()).at(-1)).toEqual(["leaves", "2027-01-06"]);
});

test("what is half typed is given to nobody", async ({ page, open, told, place }) => {
  test.skip(place !== "desktop", "By a keyboard");
  await open("half a value");
  await page.locator(".arx-field input").first().focus();
  await page.keyboard.type("255.");
  await page.keyboard.press("Enter");
  await expect(page.locator(".arx-field").first()).toContainText("Not complete");
  expect(await told()).toEqual([]);
  await page.keyboard.type("0.0.0");
  await page.keyboard.press("Enter");
  expect(await told()).toEqual([["mask", "255.0.0.0"]]);
});

test("the dial isn't taken to an eye or a cross by a text that got shorter", async ({ page, open, place }) => {
  test.skip(place !== "desktop", "By a keyboard");
  await open("a shorter text");
  for (const [i, id] of ["name", "password"].entries()) {
    const input = page.locator(".arx-field input").nth(i);
    await input.focus();
    await page.keyboard.press("ArrowRight"); // Behind the text, which Tab marks
    for (let left = (await input.inputValue()).length; left > 0; left--) {
      await page.keyboard.press("Backspace");
      await expect.poll(async () => (await input.inputValue()).length).toBe(left - 1);
      expect(await page.evaluate(() => [window.stage?.focused()?.id(), window.stage?.focusedStop()])).toEqual([id, left - 1]);
      await expect(input).toBeFocused();
    }
  }
});
