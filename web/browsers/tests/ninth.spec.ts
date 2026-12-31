// The catalogue's ninth round in the engines: several fingers that press, a drag that is one edit, and cards that nobody may know. Fingers that press are sent by DevTools, so only
// to Chromium. A mouse plays the same in all three, and nobody knows how hard
import type { Page } from "@playwright/test";
import { boxOf, Finger, hasRealFinger } from "./finger.ts";
import { expect, still, test } from "./stage.ts";

interface Touch {
  x: number;
  y: number;
  id: number;
  force?: number;
}
type Heard = [what: string, note: { finger: number; note: number; channel: number; bend: number; pressure: number | null }];
const fingers = async (page: Page) => {
  const session = await page.context().newCDPSession(page);
  return (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: Touch[]) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
};

test.describe("by touch", () => {
  test.skip(({ place }) => place === "desktop", "without a touch screen");

  test("two fingers are two notes, each with a bend and a pressure of its own", async ({ page, open, told, engine }) => {
    test.skip(engine !== "chromium", "Only DevTools can send two fingers, and how hard they press");
    await open("keybed");
    const board = await boxOf(page.locator(".arx-keybed"));
    const key = (white: number) => board.at((white + 0.5) / 7, 0.9);
    const send = await fingers(page);
    const [one, two] = [{ ...key(0), id: 0, force: 0.3 }, { ...key(4), id: 1, force: 0.7 }];
    await send("touchStart", [one]);
    await send("touchStart", [one, two]);
    await expect.poll(async () => (await told()).length).toBe(2);
    await expect(page.locator(".arx-press")).toHaveCount(2);
    const further = { ...key(1), id: 0, force: 0.9 };
    await send("touchMove", [further, two]);
    await send("touchEnd", [further]);
    await send("touchEnd", []);
    await expect.poll(async () => ((await told()) as Heard[]).filter(([what]) => what === "end").length).toBe(2);
    const all = (await told()) as Heard[];
    const [first, second] = all.filter(([what]) => what === "start").map(([, is]) => is);
    expect([first?.note, second?.note, first?.channel, second?.channel]).toEqual([60, 67, 2, 3]);
    expect(first?.pressure).toBeCloseTo(0.3, 2);
    expect(second?.pressure).toBeCloseTo(0.7, 2);
    const moved = all.findLast(([what, is]) => what === "move" && is.finger === first?.finger)?.[1];
    expect(moved?.bend).toBeCloseTo(2, 1);
    expect(moved?.pressure).toBeCloseTo(0.9, 2);
    expect(all.filter(([what, is]) => what === "move" && is.finger === second?.finger)).toEqual([]);
    await expect(page.locator(".arx-press")).toHaveCount(0);
  });

  test("a finger on a surface is the pad's that it came down on, and the page stays where it is", async ({ page, open, told, engine }) => {
    test.skip(!hasRealFinger(engine), "Playwright can't send Firefox a finger that moves");
    await open("surface");
    const finger = await Finger.on(page, engine);
    const surface = await boxOf(page.locator(".arx-xyz-in").first());
    await finger.drag(surface.at(0.25, 0.75), surface.at(0.75, 0.1));
    const all = (await told()) as [string, { on: string }][];
    expect(all[0]?.[0]).toBe("start");
    expect(all.at(-1)?.[0]).toBe("end");
    expect(new Set(all.map(([, is]) => is.on))).toEqual(new Set(["pad-3"]));
    expect(await page.locator(".arx-page").evaluate((one) => one.scrollTop)).toBe(0);
  });
});

test.describe("by a mouse", () => {
  test.skip(({ place }) => place !== "desktop", "It is on a desk");

  test("a note bends, and nobody knows how hard it is pressed", async ({ page, open, told }) => {
    await open("keybed");
    const board = await boxOf(page.locator(".arx-keybed"));
    await page.mouse.move(board.at(0.5 / 7).x, board.at(0, 0.9).y);
    await page.mouse.down();
    await expect(page.locator(".arx-press[data-arx-unknown]")).toBeVisible();
    await page.mouse.move(board.at(1.5 / 7).x, board.at(0, 0.9).y, { steps: 5 });
    await page.mouse.up();
    const all = (await told()) as Heard[];
    expect(all.map(([, is]) => is.pressure).every((one) => one === null)).toBe(true);
    expect(all.filter(([what]) => what !== "move").map(([what, is]) => [what, is.note])).toEqual([["start", 60], ["end", 60]]);
    expect(all.at(-1)?.[1].bend).toBeCloseTo(2, 1);
  });

  test("a drag in a roll makes one edit, and off a button nothing is pressed", async ({ page, open, told }) => {
    await open("roll");
    const plot = await boxOf(page.locator(".arx-roll-plot"));
    const row = (note: number) => (65 - note + 0.5) / 6;
    await page.mouse.move(plot.at(0.125).x, plot.at(0, row(60)).y);
    await page.mouse.down();
    await page.mouse.move(plot.at(0.625).x, plot.at(0, row(64)).y, { steps: 12 });
    expect(((await told()) as string[][]).some(([what]) => what === "edit")).toBe(false);
    await page.mouse.up();
    const all = (await told()) as [string, unknown][];
    expect(all.filter(([what]) => what === "change").length).toBeGreaterThan(2);
    expect(all.filter(([what]) => what === "edit")).toEqual([
      ["edit", { ids: ["a"], before: [{ id: "a", note: 60, at: 0, length: 1, velocity: 100 }], after: [{ id: "a", note: 64, at: 2, length: 1, velocity: 100 }] }],
    ]);
    // Slid off, it takes nothing away
    const remove = await boxOf(page.getByRole("button", { name: "Lead, remove" }));
    await page.mouse.move(remove.middle.x, remove.middle.y);
    await page.mouse.down();
    await page.mouse.move(remove.middle.x, remove.y + remove.height + 40, { steps: 3 });
    await page.mouse.up();
    expect(await page.locator(".arx-roll-note").count()).toBe(2);
    await page.mouse.click(remove.middle.x, remove.middle.y);
    await expect(page.locator(".arx-roll-note")).toHaveCount(1);
  });

  test("goes around notes to select them, and a bar says how hard", async ({ page, open, told }) => {
    await open("roll");
    await page.getByRole("button", { name: "Lead, select several" }).click();
    const plot = await boxOf(page.locator(".arx-roll-plot"));
    await page.mouse.move(plot.at(0.6).x, plot.at(0, 0.1).y);
    await page.mouse.down();
    await page.mouse.move(plot.at(0.02).x, plot.at(0, 0.98).y, { steps: 6 });
    await expect(page.locator(".arx-roll-around")).toBeVisible();
    await page.mouse.up();
    expect((await told()).at(-1)).toEqual(["selected", ["a", "b"]]);
    const lane = await boxOf(page.locator(".arx-roll-lane"));
    await page.mouse.move(lane.x + 3, lane.at(0, 0.5).y);
    await page.mouse.down();
    await page.mouse.move(lane.x + 3, lane.at(0, 0.75).y, { steps: 4 });
    await page.mouse.up();
    const edit = (await told()).at(-1) as [string, { ids: string[]; after: { velocity: number }[] }];
    expect(edit[1].ids).toEqual(["a", "b"]); // Both, as both are selected
    expect(edit[1].after[0]?.velocity).toBeLessThan(40);
  });

  test("moves two things at once, and the arrows go where they point", async ({ page, open, told }) => {
    await open("field");
    const field = await boxOf(page.locator(".arx-xy-surface"));
    await page.mouse.move(field.middle.x, field.middle.y);
    await page.mouse.down();
    await page.mouse.move(field.at(0.98).x, field.at(0, 0.02).y, { steps: 6 });
    await page.mouse.up();
    expect((await told()).slice(-2)).toEqual([["xy", "cutoff", 100], ["xy", "drive", 100]]);
    await page.keyboard.press("ArrowDown");
    expect((await told()).at(-1)).toEqual(["xy", "drive", 99]);
  });
});

test("a card that lies face down is nowhere in the page", async ({ page, open }) => {
  await open("table");
  await still(page);
  const all = await page.evaluate(() => {
    const names = [...document.querySelectorAll("*")].flatMap((one) => [...one.attributes].map((is) => `${is.name}=${is.value}`));
    return `${document.documentElement.outerHTML} ${document.body.innerText} ${names.join(" ")} ${JSON.stringify(window.stage?.registry.list())} ${JSON.stringify(window.stage?.registry.document())}`;
  });
  expect(all).toContain("Seven of hearts"); // That is how one would be found
  for (const secret of [/queen/i, /spades/i, /\bQS\b/, /\bking\b/i, /diamonds/i, /\bKD\b/, /\bjack\b/i, /clubs/i, /\bJC\b/]) {
    expect(all).not.toMatch(secret);
  }
  await expect(page.getByRole("button", { name: "Stock: 23 cards, face down" })).toBeVisible();
  await expect(page.getByRole("button", { name: "a card, face down", exact: true })).toBeVisible();
});
