// What the first customer, a synthesizer's panel made with the kit, found that has to be measured. The rest is in ../../test/customer.test.tsx
import { boxOf } from "./finger.ts";
import { expect, still, test } from "./stage.ts";

test("the names of a pattern's rows are whole, and its steps as large as the app says", async ({ page, open, place }) => {
  await open("panel");
  await still(page);
  const names = await page.locator(".arx-steps-row > .arx-cells-beside > .arx-line").evaluateAll((all) => all.map((one) => [one.textContent, one.scrollWidth <= one.clientWidth]));
  expect(names.slice(0, 3)).toEqual([["Bb3", true], ["WWW", true], ["C1", true]]);
  if (place === "desktop") {
    const step = await boxOf(page.locator(".arx-step-place").first());
    expect([Math.round(step.width), Math.round(step.height)]).toEqual([24, 24]);
  }
});

test("the cells of a grid are as far from each other as the app says", async ({ page, open }) => {
  await open("panel");
  const cells = page.locator(".arx-cells .arx-cell");
  const [a, b] = [await boxOf(cells.nth(0)), await boxOf(cells.nth(1))];
  expect(b.x - a.x - a.width).toBeCloseTo(21, 0);
});

test("the wheel of a mouse turns the pad that it holds, and nothing else", async ({ page, open, told, place }) => {
  test.skip(place !== "desktop", "A mouse is on a desk");
  await open("panel");
  const { middle } = await boxOf(page.locator(".arx-cells .arx-cell").first());
  await page.mouse.move(middle.x, middle.y);
  await page.mouse.wheel(0, -120);
  expect(await told()).toEqual([]);
  await page.mouse.down();
  await page.mouse.wheel(0, -120);
  await expect.poll(told).not.toEqual([]);
  await page.mouse.up();
  const all = (await told()) as [string, string, string, number][];
  expect(all.every(([what]) => what === "amount")).toBe(true);
  expect(all.at(-1)?.[3]).toBeGreaterThan(0);
});

test("the number of an endless dial leaves room for its notch, wherever that is, and is never cut off", async ({ page, open }) => {
  await open("dials", { fluid: true });
  await page.addStyleTag({ content: ":root, .arx-stage { --arx-font: Verdana, sans-serif !important; }" }); // The customer's font is a wide one, too
  await still(page);
  // Beside the knob it is only where it doesn't fit in it
  expect(await page.locator(".arx-dial-value").count()).toBeGreaterThan(5);
  expect(await page.locator(".arx-dial-below").count()).toBeGreaterThan(5);
  expect(await page.locator(".arx-dial-below").evaluateAll((all) => all.filter((one) => getComputedStyle(one).overflow !== "visible" && one.scrollWidth > one.clientWidth).map((one) => one.textContent))).toEqual([]);
  const faults = await page.locator(".arx-dial[data-arx-endless]").evaluateAll((all) =>
    all.flatMap((dial) => {
      const [knob, notch, words] = [dial.querySelector(".arx-knob circle"), dial.querySelector<SVGLineElement>(".arx-knob line"), dial.querySelector(".arx-dial-value")];
      if (!knob || !notch || !words) {
        return []; // Then it stands below, or nowhere
      }
      const [round, text] = [knob.getBoundingClientRect(), words.getBoundingClientRect()];
      const unit = dial.querySelector("svg")?.getBoundingClientRect().width ?? 0;
      const scale = unit / Number(dial.querySelector("svg")?.getAttribute("viewBox")?.split(" ")[2]);
      const inner = (Number(knob.getAttribute("cy")) - Number(notch.getAttribute("y2"))) * scale; // From the middle to where the notch ends
      return round.width === 0 || text.width / 2 > inner - 1 ? [`${words.textContent}: ${text.width / 2} of ${inner}`] : [];
    }),
  );
  expect(faults).toEqual([]);
});

test("a fader's cap can be told from a white card", async ({ page, open, place }) => {
  test.skip(place !== "desktop", "Once is enough");
  await open("panel", { skin: "paper" });
  const [edge, ground] = await page.locator(".arx-fader-cap").evaluate((cap) => {
    const style = getComputedStyle(cap);
    return [style.borderTopColor, getComputedStyle(cap.closest(".arx-stage") as Element).backgroundColor];
  });
  const light = (color: string) => {
    const [r = 0, g = 0, b = 0] = (color.match(/\d+/g) ?? []).map((one) => (Number(one) / 255) ** 2.2);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [a, b] = [light(edge ?? ""), light(ground ?? "")].sort((x, y) => y - x) as [number, number];
  expect((a + 0.05) / (b + 0.05)).toBeGreaterThan(2.9);
});
