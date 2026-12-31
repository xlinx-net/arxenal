// A finger that goes down, moves and comes up, as the engine itself gets it: so a page that scrolls takes a drag away, as on a phone.
// Playwright only has a tap. What is below it differs:
// - Chromium: Input.dispatchTouchEvent of its DevTools.
// - WebKit: a command of the same name of the engine, over the session that Playwright has anyway. It has no public name, so another version
//   of Playwright may call it something else. The version is pinned for that reason. This build of WebKit, for a Mac, scrolls nothing by touch
//   and so never takes a drag away: `scrollsByFinger`.
// - Firefox: has nothing like it. `hasRealFinger` is false there, and tests that need one are skipped and say so.
import type { Locator, Page } from "@playwright/test";

interface Point {
  x: number;
  y: number;
}
type Phase = "touchStart" | "touchMove" | "touchEnd";
type Send = (type: Phase, at: Point[]) => Promise<unknown>;

export const hasRealFinger = (engine: string) => engine !== "firefox";
export const scrollsByFinger = (engine: string) => engine === "chromium";

async function sender(page: Page, engine: string): Promise<Send> {
  if (engine === "chromium") {
    const session = await page.context().newCDPSession(page);
    return (type, touchPoints) => session.send("Input.dispatchTouchEvent", { type, touchPoints });
  }
  const inner = page as unknown as { _connection: { toImpl: (one: unknown) => { delegate: { _pageProxySession: { send: (what: string, how: object) => Promise<unknown> } } } } };
  const session = inner._connection.toImpl(page).delegate._pageProxySession;
  return (type, points) => session.send("Input.dispatchTouchEvent", { type, touchPoints: points.map((one) => ({ ...one, id: 1 })) });
}

export class Finger {
  readonly #page: Page;
  readonly #send: Send;
  /** WebKit wants to know which finger came up, and DevTools which are left. */
  readonly #ends: boolean;
  #at: Point = { x: 0, y: 0 };

  private constructor(page: Page, send: Send, ends: boolean) {
    this.#page = page;
    this.#send = send;
    this.#ends = ends;
  }
  static async on(page: Page, engine: string): Promise<Finger> {
    return new Finger(page, await sender(page, engine), engine === "webkit");
  }
  async down(x: number, y: number): Promise<void> {
    this.#at = { x, y };
    await this.#send("touchStart", [this.#at]);
  }
  /** In steps, each in a picture of its own, as a finger does. */
  async to(x: number, y: number, steps = 8): Promise<void> {
    const from = this.#at;
    for (let i = 1; i <= steps; i++) {
      this.#at = { x: from.x + ((x - from.x) * i) / steps, y: from.y + ((y - from.y) * i) / steps };
      await this.#send("touchMove", [this.#at]);
      await this.#page.evaluate(() => new Promise((done) => requestAnimationFrame(done)));
    }
  }
  async up(): Promise<void> {
    await this.#send("touchEnd", this.#ends ? [this.#at] : []);
  }
  async tap(x: number, y: number): Promise<void> {
    await this.#page.touchscreen.tap(x, y);
  }
  async drag(from: Point, to: Point, steps = 8): Promise<void> {
    await this.down(from.x, from.y);
    await this.to(to.x, to.y, steps);
    await this.up();
  }
}

/** Where something is, and places in it as fractions. */
export const boxOf = async (one: Locator) => {
  await one.scrollIntoViewIfNeeded();
  const box = await one.boundingBox();
  if (!box) {
    throw new Error("It isn't there");
  }
  return { ...box, middle: { x: box.x + box.width / 2, y: box.y + box.height / 2 }, at: (x: number, y = 0.5) => ({ x: box.x + box.width * x, y: box.y + box.height * y }) };
};
