// Tab comes to what the dial knows, and to nothing else: not to a box only because it scrolls, as Firefox would
import { specimens } from "./names.ts";
import { expect, tab, test } from "./stage.ts";

test.skip(({ place }) => place !== "desktop", "A keyboard is on a desk");

for (const name of [...specimens, "sliders", "Colour", "Text and codes"]) {
  test(name, async ({ page, open, engine }) => {
    await open(name);
    const strays = new Set<string>();
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press(tab(engine));
      const at = await page.evaluate(() => {
        const one = document.activeElement;
        return !one || one === document.body || window.stage?.isStop(one) || !one.closest(".arx-stage") ? "" : `${one.tagName.toLowerCase()}.${one.getAttribute("class") ?? ""} ${one.getAttribute("aria-label") ?? ""}`;
      });
      if (at) {
        strays.add(at);
      }
    }
    expect([...strays]).toEqual([]);
  });
}
