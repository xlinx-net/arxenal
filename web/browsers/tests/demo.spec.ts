// The demo as it is built for people, with everything in it opened once, one after the other in one page
import { specimens } from "./names.ts";
import { expect, test } from "./stage.ts";

test.skip(({ place }) => place !== "desktop", "The demo is a page for a desk");

// The demo keeps the address up to date, and Safari throws at whoever changes that more than 100 times in 10 seconds. No hand is that fast, but a test is
const each = 40;
for (let from = 0; from < specimens.length; from += each) test(`opens everything without a word on the console, from ${specimens[from]}`, async ({ page, complaints }) => {
  test.setTimeout(120_000);
  await page.goto(`http://localhost:${test.info().config.metadata.demo as number}/`);
  for (const name of specimens.slice(from, from + each)) {
    await page.locator("nav").getByRole("button", { name, exact: true }).click();
    await expect(page.locator(".demo-frames .arx-stage")).toHaveCount(2);
    expect(complaints, name).toEqual([]);
  }
});

test("draws what is pasted as messages of A2UI, and says what goes back", async ({ page, complaints }) => {
  await page.goto(`http://localhost:${test.info().config.metadata.demo as number}/?one=a2ui`);
  const handIn = page.getByRole("button", { name: "Hand them in" });
  await handIn.click();
  await expect(page.locator(".arx-stage")).toHaveCount(1);
  await page.getByRole("switch", { name: "Basil" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("pre")).toContainText('"wet": true');
  await page.getByRole("button", { name: "A form in A2UI's basic catalog" }).click();
  await handIn.click();
  await expect(page.locator(".arx-stage")).toHaveCount(2);
  await page.locator("textarea").fill("{ no message");
  await handIn.click();
  await expect(page.getByRole("status")).toContainText("SyntaxError");
  expect(complaints).toEqual([]);
});
