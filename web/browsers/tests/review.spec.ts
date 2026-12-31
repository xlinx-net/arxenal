// What only a real engine shows of the findings in ../../../docs/review/web-review-3.md. The others are in ../../test/web-review-3.test.tsx
import type { Page } from "@playwright/test";
import { PNG } from "pngjs";
import { boxOf, Finger, hasRealFinger } from "./finger.ts";
import { specimens } from "./names.ts";
import { expect, still, tab, test } from "./stage.ts";

/** The thread of the page has something else to do for so long. */
const block = (page: Page, ms: number) =>
  page.evaluate((lasts) => {
    const until = performance.now() + lasts;
    while (performance.now() < until) {
      // Busy
    }
  }, ms);
const nap = (ms: number) => new Promise((done) => setTimeout(done, ms));

test.describe("A1: a page that is busy", () => {
  test("hears late of a short tap, and it stays one", async ({ page, open, told, engine, place }) => {
    await open("confirm"); // It takes 600 ms
    const { middle } = await boxOf(page.getByRole("button", { name: "Delete the log" }));
    const finger = place !== "desktop" && hasRealFinger(engine) ? await Finger.on(page, engine) : null;
    await page.mouse.move(middle.x, middle.y);
    await (finger ? finger.down(middle.x, middle.y) : page.mouse.down());
    const busy = block(page, 1500);
    await nap(80);
    await Promise.all([busy, finger ? finger.up() : page.mouse.up()]);
    await still(page);
    expect(await told()).toEqual([]);
  });
  test("and a key that is held for a moment is one, too", async ({ page, open, told, engine, place }) => {
    test.skip(place !== "desktop", "A keyboard is on a desk");
    test.skip(engine === "firefox", "Playwright makes Firefox's keys in the page itself, so the busy page gets them with the time at which it is done. Its mouse is right");
    await open("confirm");
    await page.keyboard.press(tab(engine));
    await page.keyboard.down("Space");
    const busy = block(page, 1500);
    await nap(80);
    await Promise.all([busy, page.keyboard.up("Space")]);
    await still(page);
    expect(await told()).toEqual([]);
  });
});

test.describe("on a desk", () => {
  test.skip(({ place }) => place !== "desktop", "A mouse and a keyboard are on a desk");

  test("B3: a mouse can hold as often as it likes", async ({ page, open, told }) => {
    await open("confirm");
    const { middle } = await boxOf(page.getByRole("button", { name: "Delete the log" }));
    await page.mouse.move(middle.x, middle.y);
    for (let i = 1; i <= 4; i++) {
      await page.mouse.down();
      await expect.poll(told).toHaveLength(i);
      await page.mouse.up();
    }
  });

  test("B9: a click alone is asked once more, and that says yes", async ({ page, open, told }) => {
    await open("confirm");
    const click = (name: string) => page.getByRole("button", { name }).evaluate((one) => (one as HTMLElement).click());
    await click("Delete the log");
    const yes = page.getByRole("button", { name: "Confirm: Delete the log" });
    await expect(yes).toBeFocused();
    expect(await told()).toEqual([]);
    await yes.evaluate((one) => (one as HTMLElement).click());
    expect(await told()).toEqual([["held"]]);
    await expect(yes).toHaveCount(0);
  });

  test("B2: the page's focus stays in the stage, whatever goes from under it", async ({ page, open, told }) => {
    await open("vanishing");
    const inStage = () => page.evaluate(() => document.activeElement !== document.body && document.querySelector(".arx-stage")?.contains(document.activeElement) === true);
    const button = (name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
    const press = async (name: string | RegExp, what = async () => page.keyboard.press("Enter")) => {
      await button(name).focus();
      await what();
      await expect.poll(inStage, `${name}`).toBe(true);
      // And the dial's keys do something from there
      const before = await page.evaluate(() => `${window.stage?.focused()?.id()}`);
      await page.keyboard.press("ArrowDown");
      await expect.poll(() => page.evaluate(() => `${window.stage?.focused()?.id()}`), `${name}: a turn`).not.toBe(before);
    };
    await press("Undo");
    await press("Send");
    await press("Delete", async () => {
      await page.keyboard.press("Enter");
      await expect(button("Yes")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
    await press(/^Close/);
    await press("Radio");
    await press("Old", () => page.evaluate(() => (window as unknown as { go: (one: string) => void }).go("app")));
    expect(await told()).toEqual([]);
  });

  test("B7: Tab stays in what is open, and goes on around it once it is closed", async ({ page, open, engine }) => {
    await open("keyboard", { beside: true });
    await page.getByRole("button", { name: "Delete" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    for (const key of [tab(engine), `Shift+${tab(engine)}`]) {
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press(key);
        expect(await dialog.evaluate((one) => one.contains(document.activeElement))).toBe(true);
      }
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    for (let i = 0; i < 12 && !(await page.locator("#after").evaluate((one) => one === document.activeElement)); i++) {
      await page.keyboard.press(tab(engine));
    }
    await expect(page.locator("#after")).toBeFocused();
  });

  for (const where of ["shadow", "frame"] as const) {
    test(`B8: a stage in ${where === "shadow" ? "a shadow root" : "the page of an iframe"}`, async ({ page, open, told, engine }) => {
      await open("keyboard", { in: where });
      const inside = where === "frame" ? page.frameLocator("iframe") : page;
      const pump = inside.getByRole("switch", { name: "Pump" });
      await pump.click();
      expect(await told()).toEqual([["pump", true]]);
      await pump.focus();
      await page.keyboard.press("Enter");
      expect((await told()).at(-1)).toEqual(["pump", false]);
      await page.keyboard.press("ArrowUp"); // The page's focus goes along with the dial
      const level = inside.getByRole("slider", { name: "Level" });
      await expect(level).toBeFocused();
      await page.keyboard.press(tab(engine));
      await expect(pump).toBeFocused();
      await inside.getByRole("button", { name: "Delete" }).click();
      await expect(inside.getByRole("alertdialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(inside.getByRole("alertdialog")).toHaveCount(0);
      expect(await page.evaluate(() => window.stage?.focused()?.id())).toBe("delete");
      await expect(inside.getByRole("button", { name: "Delete" })).toBeFocused();
    });
  }
});

test.describe("A5 and A6: an input method", () => {
  test.skip(({ engine, place }) => engine !== "chromium" || place !== "desktop", "Only Chromium's DevTools can compose");

  test("types what it makes once, into texts and into parts, and none of its keys is the dial's", async ({ page, open, told }) => {
    await open("fields");
    const session = await page.context().newCDPSession(page);
    const compose = async (...steps: string[]) => {
      for (const text of steps) {
        await session.send("Input.imeSetComposition", { text, selectionStart: text.length, selectionEnd: text.length });
      }
    };
    const key = (name: string) => session.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Process", code: name, windowsVirtualKeyCode: 229 });
    await page.getByRole("textbox", { name: "Text", exact: true }).focus();
    await compose("に", "にほ", "にほん");
    for (const name of ["Space", "Enter", "ArrowDown"]) {
      await key(name);
    }
    await compose("日本");
    await session.send("Input.insertText", { text: "日本" });
    await expect(page.getByRole("textbox", { name: "Text", exact: true })).toHaveValue("日本");
    expect(await page.evaluate(() => window.stage?.focused()?.id())).toBe("text");
    expect((await told()).at(-1)).toEqual(["text", "日本"]);
    // As the keyboard of a phone does it, with every letter once more in each step
    const part = page.locator(".arx-field").filter({ hasText: "Port" }).locator("input").first();
    await part.focus();
    await compose("8", "80", "808");
    await session.send("Input.insertText", { text: "808" });
    expect((await told()).filter((one) => (one as unknown[])[0] === "port")).toEqual([["port", 8], ["port", 80], ["port", 808]]);
    const address = page.locator(".arx-field").filter({ hasText: "IPv4" }).locator("input").first();
    await address.focus();
    await compose("1", "19", "192");
    await session.send("Input.insertText", { text: "192" });
    expect((await told()).at(-1)).toEqual(["ipv4", expect.stringMatching(/^192\./), true]);
    // Tags: a composition, and Enter that ends it, add nothing
    await page.locator(".arx-tag-input").focus();
    await compose("ja", "jaz");
    await key("Enter");
    await session.send("Input.insertText", { text: "jazz" });
    await expect(page.locator(".arx-tag-input")).toHaveValue("jazz");
    expect((await told()).filter((one) => (one as unknown[])[0] === "tags")).toEqual([]);
  });
});

test("B10: a page grows with the text size of the browser, and says so in one place", async ({ page, open, engine, place }) => {
  test.skip(engine !== "chromium" || place !== "desktop", "Only Chromium's DevTools can set it");
  await open("keyboard", { fluid: true });
  const high = () => page.getByRole("switch", { name: "Pump" }).evaluate((one) => [Number.parseFloat(getComputedStyle(one).fontSize), one.getBoundingClientRect().height]);
  const [text = 0, row = 0] = await high();
  const session = await page.context().newCDPSession(page);
  await session.send("Page.setFontSizes", { fontSizes: { standard: 24 } });
  await expect.poll(async () => (await high())[0]).toBeCloseTo(text * 1.5, 0);
  expect(Math.abs(((await high())[1] ?? 0) - row * 1.5)).toBeLessThanOrEqual(1); // Both are whole pixels, each rounded by itself
});

// --- B1 -------------------------------------------------------------------------------------------------------------------------------

/** How many pixels are otherwise with the mark than without it, around what has it. 0: nobody could see where the focus is. */
async function seenOfMark(page: Page): Promise<number> {
  const clip = await page.evaluate(() => {
    const all = [...document.querySelectorAll<HTMLElement>(".arx-stage [data-arx-mark]")];
    const boxes = (all.length ? all : [...document.querySelectorAll<HTMLElement>(".arx-list:focus > .arx-list-window")]).map((one) => one.getBoundingClientRect()).filter((one) => one.width > 0 && one.height > 0);
    if (!boxes.length) {
      return null;
    }
    const [left, top] = [Math.max(0, Math.min(...boxes.map((one) => one.left)) - 16), Math.max(0, Math.min(...boxes.map((one) => one.top)) - 16)];
    const [right, bottom] = [Math.min(innerWidth, Math.max(...boxes.map((one) => one.right)) + 16), Math.min(innerHeight, Math.max(...boxes.map((one) => one.bottom)) + 16)];
    return right > left && bottom > top ? { x: left, y: top, width: right - left, height: bottom - top } : null;
  });
  if (!clip) {
    return 0;
  }
  const shoot = async () => PNG.sync.read(await page.screenshot({ clip, animations: "disabled", caret: "hide" }));
  const marked = await shoot();
  await page.evaluate(() => {
    for (const one of document.querySelectorAll<HTMLElement>(".arx-stage [data-arx-mark]")) {
      one.dataset.was = one.dataset.arxMark;
      delete one.dataset.arxMark;
    }
  });
  // The window of a list has its line by the page's focus alone
  const without = await page.addStyleTag({ content: ".arx-list-window { outline-color: transparent !important; }" });
  const plain = await shoot();
  await without.evaluate((one) => (one as Element).remove());
  await page.evaluate(() => {
    for (const one of document.querySelectorAll<HTMLElement>(".arx-stage [data-was]")) {
      one.dataset.arxMark = one.dataset.was;
      delete one.dataset.was;
    }
  });
  let differ = 0;
  for (let i = 0; i < Math.min(marked.data.length, plain.data.length); i += 4) {
    const by = Math.max(...[0, 1, 2].map((part) => Math.abs((marked.data[i + part] ?? 0) - (plain.data[i + part] ?? 0))));
    differ += Number(by > 40);
  }
  return differ;
}

test.describe("B1: whoever goes by Tab sees where they are", () => {
  test.skip(({ place }) => place !== "desktop", "A keyboard is on a desk");
  const skins = ["paper", "hairline", "bubble", "ink", "console", "graphite"];

  for (const name of specimens) {
    test(name, async ({ page, open, engine }) => {
      await open(name);
      await still(page);
      const without = new Set<string>();
      const been = new Set<string>();
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press(tab(engine));
        const at = await page.evaluate(() => {
          const one = document.activeElement;
          return one && window.stage?.isStop(one) ? `${window.stage.focused()?.id()}/${window.stage.focusedStop()}/${window.stage.focused()?.part()}` : null;
        });
        if (at === null || been.has(at)) {
          break;
        }
        been.add(at);
        // The first five by all skins, as they have three kinds of marks. Then it is the same again
        for (const skin of been.size <= 5 ? skins : ["graphite"]) {
          await page.evaluate((id) => window.wear(id), skin);
          if ((await seenOfMark(page)) < 12) {
            without.add(`${at} in ${skin}`);
          }
        }
      }
      expect([...without]).toEqual([]);
    });
  }

  test("also where a person chose the colours", async ({ page, open, engine }) => {
    test.skip(engine === "webkit", "WebKit doesn't have them");
    await page.emulateMedia({ forcedColors: "active" });
    for (const name of ["keyboard", "fields", "confirm", "order", "pads"]) {
      await open(name);
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press(tab(engine));
        if (await page.evaluate(() => document.activeElement !== null && window.stage?.isStop(document.activeElement) === true)) {
          expect(await seenOfMark(page), `${name}, ${i}`).toBeGreaterThan(12);
        }
      }
    }
  });
});
