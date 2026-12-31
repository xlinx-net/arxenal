// The dial's rule by a real keyboard: Tab comes to a control and holds a range at once, the arrows turn, Enter presses, Escape goes back
import { expect, inMiddle, offered, still, tab, test } from "./stage.ts";

test.skip(({ place }) => place !== "desktop", "A keyboard is on a desk");

test("through a page with a slider, a switch, a text and a dialog", async ({ page, open, told, engine }) => {
  await open("keyboard");
  const focused = page.locator("*:focus");
  await page.keyboard.press(tab(engine));
  await expect(focused).toHaveAccessibleName("Level");
  await expect(page.locator(".arx-slider [data-arx-mark=held], .arx-slider[data-arx-mark=held]")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowLeft");
  expect(await told()).toEqual([["level", 41], ["level", 42], ["level", 41]]);
  await page.keyboard.press(tab(engine));
  await expect(focused).toHaveAccessibleName("Pump");
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  expect((await told()).slice(3)).toEqual([["pump", true], ["pump", false]]);
  await page.keyboard.press(tab(engine));
  await expect(focused).toHaveAccessibleName("Name");
  await page.keyboard.press("ArrowRight"); // Behind the text, which Tab marks. End does nothing here on a Mac
  await page.keyboard.type(" 2");
  await page.keyboard.press("Enter");
  expect((await told()).slice(5)).toEqual([["name", "Attic "], ["name", "Attic 2"], ["name done", "Attic 2"]]);
  await page.keyboard.press(tab(engine));
  await expect(focused).toHaveAccessibleName("Delete");
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleName("Delete it?");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => dialog.locator("*:focus").count()).toBe(1);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(focused).toHaveAccessibleName("Delete");
  await page.keyboard.press(tab(engine));
  await expect(focused).toHaveAccessibleName("Brew");
  await page.keyboard.press("ArrowDown");
  expect((await told()).at(-1)).toEqual(["brew", 2]);
  await page.keyboard.press(`Shift+${tab(engine)}`);
  await expect(focused).toHaveAccessibleName("Delete");
});

test("nothing behind a dialog can be reached", async ({ page, open, engine }) => {
  await open("keyboard");
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press(tab(engine));
    expect(await page.evaluate(() => document.querySelector(".arx-screen")?.contains(document.activeElement) ?? true)).toBe(false);
  }
});

test("a list by its arrows, and Enter picks", async ({ page, open, told, engine }) => {
  await open("rooms");
  await page.keyboard.press(tab(engine));
  await expect(page.getByRole("listbox")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  expect(await told()).toEqual([["room", 2]]);
});

test("Space holds to confirm, and letting go early doesn't", async ({ page, open, told, engine }) => {
  await open("confirm");
  await page.keyboard.press(tab(engine));
  await page.keyboard.down("Space");
  await expect(page.locator(".arx-hold-share")).toBeVisible();
  await page.keyboard.up("Space");
  expect(await told()).toEqual([]);
  await page.keyboard.down("Space");
  await expect.poll(told).toEqual([["held"]]);
  await page.keyboard.up("Space");
  await page.keyboard.press(tab(engine));
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("ArrowRight");
  }
  expect(await told()).toEqual([["held"], ["slid"]]);
});

test("an order: Enter takes, the arrows move, Enter leaves it there", async ({ page, open, told, engine }) => {
  await open("order");
  await page.keyboard.press(tab(engine));
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  expect((await told()).at(-1)).toEqual(["order", ["phone", "turntable", "radio", "television"]]);
  await expect(page.locator("*:focus")).toContainText("Radio");
});

test("the arrows go where they point on a pad", async ({ page, open, told, engine }) => {
  await open("pad");
  await page.keyboard.press(tab(engine));
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowUp");
  expect((await told()).at(-1)).toEqual(["pad", 51, 51]);
});

test("a mouse: a click, the keys after it, a drag that marks no words, and a wheel", async ({ page, open, told }) => {
  await open("keyboard");
  const button = page.getByRole("switch", { name: "Pump" });
  await button.click();
  // Safari doesn't give a button the focus that is clicked. The dial has it all the same, and the arrows go on from there
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => page.evaluate(() => window.stage?.focused()?.id())).toBe("name");
  await inMiddle(page, ".arx-text-input"); // The page goes along with the dial
  const track = await page.locator(".arx-slider .arx-track").boundingBox();
  const words = await page.locator(".arx-field-head", { hasText: "Name" }).boundingBox();
  if (!track || !words) {
    throw new Error("There is no track, or no words below it");
  }
  await page.mouse.move(track.x + track.width * 0.4, track.y + 3);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * 0.7, words.y + words.height, { steps: 12 }); // Past the words of what is below it
  await page.mouse.up();
  expect((await offered(page, "level"))?.state.value).toBe(70);
  expect(await page.evaluate(() => `${getSelection()}`)).toBe("");
  const wheel = page.locator(".arx-wheel");
  await wheel.scrollIntoViewIfNeeded();
  await still(page);
  await wheel.click();
  const row = await page.locator(".arx-wheel-row").first().boundingBox();
  await page.mouse.wheel(0, Math.ceil((row?.height ?? 0) * 1.2));
  await expect.poll(async () => (await told()).at(-1)).toEqual(["brew", 2]);
});
