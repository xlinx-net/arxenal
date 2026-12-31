// The digits of a PIN are nowhere in the page: in no attribute, no property of an input, no text, and nothing that a screen reader gets
import { expect, tab, test } from "./stage.ts";

for (const by of ["keys", "taps"] as const) {
  test(`by ${by}`, async ({ page, open, told, place, engine }) => {
    test.skip(by === "taps" && place === "desktop", "without a touch screen");
    test.skip(by === "keys" && place !== "desktop", "A keyboard is on a desk");
    await open("pin");
    /** The keys have digits on them, and no others may come. */
    const digits = async () => (await page.locator("body").innerText()).replace(/\D/g, "");
    const before = await digits();
    const pad = page.locator(".arx-pin, .arx-keypad, [class*=pin]").first();
    if (by === "keys") {
      await page.keyboard.press(tab(engine));
    }
    for (const digit of "739") {
      if (by === "keys") {
        await page.keyboard.press(digit);
      } else {
        const box = await pad.getByRole("button", { name: digit, exact: true }).boundingBox();
        await page.touchscreen.tap((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2);
      }
    }
    const [html, tree, values] = [await page.content(), await page.locator("body").ariaSnapshot(), await page.locator("input").evaluateAll((all) => all.map((one) => (one as HTMLInputElement).value))];
    for (const trace of ["739", "7 3 9", "7,3,9", "7, 3, 9", "7-3-9"]) {
      expect(html).not.toContain(trace);
      expect(tree).not.toContain(trace);
      expect(values.join("|")).not.toContain(trace);
      expect(await page.evaluate(() => JSON.stringify(window.stage?.registry))).not.toContain(trace);
    }
    expect(await digits()).toBe(before);
    expect(await told()).toEqual([]);
    if (by === "keys") {
      await page.keyboard.press("1");
    } else {
      const box = await pad.getByRole("button", { name: "1", exact: true }).boundingBox();
      await page.touchscreen.tap((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2);
    }
    expect(await told()).toEqual([["pin", 4]]);
  });
}
