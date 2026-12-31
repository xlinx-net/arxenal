// Faders, keys, pads and an envelope: by touch where an engine can be sent that, and by a mouse and the keys of a computer in all three
import { boxOf, Finger, hasRealFinger, scrollsByFinger } from "./finger.ts";
import { expect, test } from "./stage.ts";

type Note = [what: string, note: number, velocity: number, on: boolean];
/** Each note that began has ended, and none twice. */
const ended = (all: unknown[]) => {
  const sounding = new Set<number>();
  for (const [, note, , on] of all as Note[]) {
    expect(sounding.has(note), `${note} ${on ? "began twice" : "ended without a beginning"}`).toBe(!on);
    if (on) {
      sounding.add(note);
    } else {
      sounding.delete(note);
    }
  }
  return sounding.size === 0;
};
const played = (all: unknown[]) => (all as Note[]).filter(([, , , on]) => on).map(([, note]) => note);

test.describe("by touch", () => {
  test.skip(({ place }) => place === "desktop", "without a touch screen");

  test("a tap plays a note with both its ends, and switches a pad once", async ({ page, open, told }) => {
    await open("piano");
    const keys = await boxOf(page.locator(".arx-piano-board"));
    await page.touchscreen.tap(keys.at(0.5 / 7).x, keys.at(0, 0.9).y);
    expect(await told()).toEqual([["note", 60, 100, true], ["note", 60, 0, false]]);
    await open("pads");
    const pad = await boxOf(page.getByRole("button", { name: "Kick" }));
    await page.touchscreen.tap(pad.middle.x, pad.middle.y);
    expect(await told()).toEqual([["held", true], ["held", false], ["on", true]]);
  });

  test.describe("a finger that moves", () => {
    test.skip(({ engine }) => !hasRealFinger(engine), "Playwright can't send Firefox a finger that moves");

    test("moves a fader, also up and down a page that scrolls", async ({ page, open, told, engine }) => {
      await open("faders");
      const finger = await Finger.on(page, engine);
      const lane = await boxOf(page.locator(".arx-fader .arx-track").first());
      await finger.drag(lane.at(0.5, 0.5), lane.at(0.5, 0.1));
      const levels = (await told()).map((one) => (one as [string, number])[1]);
      expect(levels.length).toBeGreaterThan(3);
      expect(levels).toEqual([...levels].sort((a, b) => a - b));
      expect(levels.at(-1)).toBe(90);
      expect(await page.locator(".arx-page").evaluate((one) => one.scrollTop)).toBe(0);
    });

    test("beside a fader's lane it scrolls the page", async ({ page, open, told, engine }) => {
      test.skip(!scrollsByFinger(engine), "This build of WebKit scrolls nothing by touch");
      await open("faders");
      const finger = await Finger.on(page, engine);
      const words = await boxOf(page.locator(".arx-page-title"));
      await finger.drag({ x: words.x + 5, y: words.middle.y + 150 }, { x: words.x + 5, y: words.middle.y + 20 });
      expect(await told()).toEqual([]);
      await expect.poll(() => page.locator(".arx-page").evaluate((one) => one.scrollTop)).toBeGreaterThan(50);
    });

    test("leaves a sprung one in its middle", async ({ page, open, told, engine }) => {
      await open("faders");
      const finger = await Finger.on(page, engine);
      const lane = await boxOf(page.locator(".arx-fader .arx-track").nth(1));
      await finger.drag(lane.at(0.5, 0.5), lane.at(0.5, 0.25));
      const bends = (await told()).map((one) => (one as [string, number])[1]);
      expect(Math.abs((bends.at(-2) ?? 0) - 50)).toBeLessThan(2); // A place on the screen is a whole pixel
      expect(bends.at(-1)).toBe(0);
    });

    test("slides from key to key", async ({ page, open, told, engine }) => {
      await open("piano");
      const finger = await Finger.on(page, engine);
      const keys = await boxOf(page.locator(".arx-piano-board"));
      await finger.down(keys.at(0.5 / 7).x, keys.at(0, 0.9).y);
      await finger.to(keys.at(3.5 / 7).x, keys.at(0, 0.9).y, 12);
      expect(ended(await told())).toBe(false);
      await finger.up();
      expect(played(await told())).toEqual([60, 62, 64, 65]);
      expect(ended(await told())).toBe(true);
    });

    test("holds a pad while the dial turns, and that isn't a press", async ({ page, open, told, engine }) => {
      await open("pads");
      const finger = await Finger.on(page, engine);
      const pad = await boxOf(page.getByRole("button", { name: "A, Y" }));
      await finger.down(pad.middle.x, pad.middle.y);
      await expect.poll(told).toEqual([["held", "a", "y", true]]);
      await page.evaluate(() => window.stage?.turn(3));
      await finger.up();
      await expect.poll(told).toEqual([["held", "a", "y", true], ["amount", "a", "y", 0.15], ["held", "a", "y", false]]);
    });

    test("takes an envelope by a handle", async ({ page, open, told, engine }) => {
      await open("envelope");
      const finger = await Finger.on(page, engine);
      const shape = await boxOf(page.locator(".arx-envelope-in"));
      const decay = await boxOf(page.locator(".arx-grip").nth(1));
      // Also from beside it, as no finger is that exact
      await finger.drag({ x: decay.middle.x - 12, y: decay.middle.y + 12 }, shape.at(0.3, 0.2));
      const all = (await told()) as [string, string, string, number][];
      expect(all.findLast(([, stage]) => stage === "sustain")?.[3]).toBeCloseTo(0.8, 1);
      expect(all.findLast(([, stage]) => stage === "decay")?.[3]).toBeGreaterThan(10);
      expect(all.every(([, stage, part]) => `${stage} ${part}` === "sustain level" || `${stage} ${part}` === "decay time")).toBe(true);
    });
  });

  test("two fingers play two notes", async ({ page, open, told, engine }) => {
    test.skip(engine !== "chromium", "Only DevTools can send two fingers");
    await open("piano");
    const keys = await boxOf(page.locator(".arx-piano-board"));
    const [one, two, next] = [0.5, 4.5, 5.5].map((key, i) => ({ x: keys.at(key / 7).x, y: keys.at(0, 0.9).y, id: Math.min(i, 1) })) as [object, object, object];
    const session = await page.context().newCDPSession(page);
    const send = (type: "touchStart" | "touchMove" | "touchEnd", touchPoints: object[]) => session.send("Input.dispatchTouchEvent", { type, touchPoints: touchPoints as { x: number; y: number; id: number }[] });
    await send("touchStart", [one]);
    await send("touchStart", [one, two]);
    await send("touchMove", [one, next]);
    await send("touchEnd", [one]);
    await send("touchEnd", []);
    await expect.poll(told).toEqual([
      ["note", 60, 100, true], ["note", 67, 100, true], ["note", 67, 0, false], ["note", 69, 100, true], ["note", 60, 0, false], ["note", 69, 0, false],
    ]);
  });
});

test.describe("by a mouse and a keyboard", () => {
  test.skip(({ place }) => place !== "desktop", "They are on a desk");

  test("a mouse slides from key to key, and off them the last one goes on until it is up", async ({ page, open, told }) => {
    await open("piano");
    const keys = await boxOf(page.locator(".arx-piano-board"));
    await page.mouse.move(keys.at(0.5 / 7).x, keys.at(0, 0.9).y);
    await page.mouse.down();
    await page.mouse.move(keys.at(2.5 / 7).x, keys.at(0, 0.9).y, { steps: 10 });
    await page.mouse.move(keys.at(2.5 / 7).x, keys.y + keys.height + 80, { steps: 3 });
    expect(played(await told())).toEqual([60, 62, 64]);
    expect(ended(await told())).toBe(false);
    await page.mouse.up();
    expect(ended(await told())).toBe(true);
    expect(await page.evaluate(() => `${getSelection()}`)).toBe("");
  });

  test("the keys of a computer play, two at once", async ({ page, open, told }) => {
    await open("piano");
    await page.keyboard.down("KeyA");
    await page.keyboard.down("KeyW");
    await page.keyboard.up("KeyA");
    await page.keyboard.up("KeyW");
    expect(await told()).toEqual([["note", 60, 100, true], ["note", 61, 100, true], ["note", 60, 0, false], ["note", 61, 0, false]]);
  });

  test("Space holds a pad while the arrows turn", async ({ page, open, told }) => {
    await open("pads");
    await page.getByRole("button", { name: "Kick" }).focus();
    await page.keyboard.down("Space");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.up("Space");
    expect(await told()).toEqual([["held", true], ["amount", 0.05], ["held", false]]);
    await page.keyboard.press("Space");
    expect((await told()).at(-1)).toEqual(["on", true]);
  });

  test("a mouse moves a fader, and its keys go on from there", async ({ page, open, told }) => {
    await open("faders");
    const lane = await boxOf(page.locator(".arx-fader .arx-track").first());
    await page.mouse.move(lane.middle.x, lane.middle.y);
    await page.mouse.down();
    await page.mouse.move(lane.middle.x, lane.at(0, 0.3).y, { steps: 6 });
    await page.mouse.up();
    expect((await told()).at(-1)).toEqual(["level", 70]);
    await page.getByRole("slider", { name: "Level" }).focus();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    expect((await told()).slice(-3)).toEqual([["level", 71], ["level", 70], ["level", 69]]);
  });
});
