// The catalogue's seventeenth round in the engines: a place for none, what nobody knows, a time of a day, a text that is kept elsewhere, and whether names fit without a stage
import { look } from "./eyes.ts";
import { boxOf } from "./finger.ts";
import { expect, still, tab, test } from "./stage.ts";

const skins = ["graphite", "paper", "hairline", "bubble", "ink", "console", "xlinx"] as const;
const pages = ["fields that may be empty", "fields with none", "fields that nobody knows"];
for (const name of pages) {
  test(`${name} are whole, on every screen and in every skin`, async ({ page, open, place }) => {
    for (const skin of skins) {
      for (const px of place === "desktop" ? [466, 240, 127] : [undefined]) {
        await open(name, { skin, ...(px ? { px, round: px !== 127 } : {}) });
        await still(page);
        const { cut, beyond } = await look(page);
        // On a tiny screen a label gives way to what is across from it
        expect([...cut.filter((one) => !(px === 127 && one.startsWith("span.arx-line"))), ...beyond], `${skin} ${px}`).toEqual([]);
      }
    }
  });
}

test("the place for none is as large as a finger, at the end of the box, and nothing moves once there is none", async ({ page, open, place }) => {
  for (const skin of skins) {
    await open(pages[0] ?? "", { skin });
    await still(page);
    const places = () =>
      page.evaluate(() =>
        [...document.querySelectorAll(".arx-field")].map((field) => {
          const [box, none, first] = [".arx-field-box", ".arx-field-none", "[data-part], input"].map((one) => field.querySelector(one)?.getBoundingClientRect() ?? new DOMRect());
          return { high: box?.height, none: none?.width, tall: none?.height, end: (box?.right ?? 0) - (none?.right ?? 0), inside: (none?.left ?? 0) - (box?.left ?? 0), top: field.getBoundingClientRect().top, first: first?.top };
        }),
      );
    const least = await page.evaluate(() => Math.trunc(Math.round(48 * (window.stage?.metrics.scale ?? 1))));
    const before = await places();
    expect(before).toHaveLength(20);
    for (const { none, tall, end, inside } of before) {
      expect(none, `${skin} ${place}`).toBeGreaterThanOrEqual(least - 1);
      expect(tall).toBeGreaterThanOrEqual(least * 0.85);
      expect(end).toBeGreaterThanOrEqual(0);
      expect(inside).toBeGreaterThan(0);
    }
    await page.evaluate(() => window.fields.forEach((one) => one?.clear()));
    await still(page);
    await expect(page.locator("button.arx-field-none")).toHaveCount(0);
    const after = await places();
    for (const [i, { high, none, top }] of after.entries()) {
      expect([high, none, top].map((one) => Math.round(one ?? 0)), `${skin}, ${i}`).toEqual([before[i]?.high, before[i]?.none, before[i]?.top].map((one) => Math.round(one ?? 0)));
    }
  }
});

test("a tap there says none, and brings up no keyboard", async ({ page, open, told, place }) => {
  test.skip(place === "desktop", "By a finger");
  await open("a time and a host", { dial: "none" });
  for (const [i, name] of ["leaves", "host"].entries()) {
    const field = page.locator(".arx-field").nth(i);
    const input = field.locator("input").first();
    const before = await input.getAttribute("inputmode");
    const { middle } = await boxOf(field.locator("button.arx-field-none"));
    await page.touchscreen.tap(middle.x, middle.y);
    expect((await told()).at(-1)).toEqual([name, ""]);
    await expect(input).toHaveAttribute("inputmode", "none");
    await expect(field.locator("button.arx-field-none")).toHaveCount(0);
    const at = await boxOf(field.locator(".arx-field-box"));
    await page.touchscreen.tap(at.x + at.width / 3, at.middle.y);
    await expect(input).toHaveAttribute("inputmode", before ?? "");
  }
});

test("a keyboard gets to that place, and Enter there says none", async ({ page, open, told, engine, place }) => {
  test.skip(place !== "desktop", "By a keyboard");
  await open("a time and a host", { keys: "off" });
  await page.locator(".arx-field input").nth(1).focus();
  await page.keyboard.press(tab(engine));
  await expect(page.getByRole("button", { name: "Leaves, None" })).toBeFocused();
  await page.keyboard.press("Enter");
  expect(await told()).toEqual([["leaves", ""]]);
  // What is typed next begins a value, in the first part
  await page.keyboard.type("0815");
  await page.keyboard.press("Enter");
  expect(await told()).toEqual([["leaves", ""], ["leaves", "08:15"]]);
});

test("what nobody knows can be typed, from the first letter on", async ({ page, open, place }) => {
  test.skip(place !== "desktop", "By a keyboard");
  await open(pages[2] ?? "");
  for (const [i, text, value] of [[0, "Ada", "Ada"], [6, "30092026", "2026-09-30"], [8, "845p", "20:45"], [10, "10.0.0.1", "10.0.0.1"], [15, "8443", "8443"], [17, "nas", "nas"]] as const) {
    await page.locator(".arx-field").nth(i).locator("input").first().focus();
    await page.keyboard.type(text);
    expect(await page.evaluate((at) => String((window.fields[at] as unknown as { value: () => unknown }).value()), i)).toBe(value);
  }
});

test("a text that is kept elsewhere is told to nobody, and what is typed is the only thing in its input", async ({ page, open, told, engine, place }) => {
  await open("kept elsewhere", { keys: "off" });
  const field = page.locator(".arx-field");
  const input = field.locator("input");
  const heard = await field.ariaSnapshot();
  expect(heard, engine).toMatch(/textbox "Search"/);
  expect(heard).not.toMatch(/textbox "Search".*:.*Entered/);
  await expect(input).toHaveAccessibleDescription(/Entered/);
  await expect(input).toHaveValue("");
  await expect(input).toHaveAttribute("autocomplete", "off");
  await expect(field.getByText("Entered")).toBeVisible();
  await input.click();
  await page.keyboard.type("harbour");
  await expect(input).toHaveValue("harbour");
  await expect(field.getByText("Entered")).toHaveCount(0);
  await page.getByRole("button", { name: "Another" }).click();
  await expect(page.getByText("There is another one by now")).toBeVisible();
  const page_ = await page.content();
  expect(page_).not.toMatch(/mark-(one|two)|harbour/);
  expect(await page.evaluate(() => JSON.stringify([window.stage?.registry, window.stage?.registry.list()]))).not.toMatch(/mark-|harbour|by now/);
  await input.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  const all = (await told()) as unknown[][];
  expect(all.map((one) => one.slice(0, 3)), place).toEqual([["harbour", "mark-one", true], ["harbour", "mark-two", true]]);
});

test("whether names fit is the same without a stage", async ({ page, open }) => {
  await open("no stage");
  const { wrong, yes, no } = await page.evaluate(() => window.withoutStage());
  expect(wrong).toEqual([]);
  expect(Math.min(yes, no)).toBeGreaterThan(20);
});

test("a control is as high as the catalogue says, rounded down after the density of the skin", async ({ page, open, place }) => {
  test.skip(place !== "desktop", "It says itself how large its screen is");
  for (const skin of skins) {
    for (const px of [466, 390, 240, 127]) {
      await open("no stage", { skin, px, round: false });
      const [is, wanted] = await page.evaluate(() => {
        const one = document.querySelector(".arx-page-column, .arx-page")?.appendChild(document.createElement("i"));
        const high = ["small", "medium", "large"].map((size) => {
          one?.setAttribute("style", `position: absolute; height: var(--arx-${size}-control)`);
          return one?.getBoundingClientRect().height ?? 0;
        });
        one?.remove();
        return [high, window.controls()];
      });
      expect(is.map((one) => Math.round(one * 1000) / 1000), `${skin} on ${px}`).toEqual(wanted);
    }
  }
});
