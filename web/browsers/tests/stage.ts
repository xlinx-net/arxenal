// What all tests here share: a stage that says when it writes to the console, and hands and eyes for it
import { test as base, expect, type Page } from "@playwright/test";
import type { screens } from "../playwright.config.ts";

export interface Open {
  round?: boolean;
  sheet?: boolean;
  fluid?: boolean;
  /** How large the stage is, both ways. */
  px?: number;
  skin?: string;
  dir?: "rtl" | undefined;
  keyboard?: "arx";
  keys?: "off";
  dial?: "none";
  /** One control in a page of something else, 96 high. */
  part?: boolean;
  in?: "shadow" | "frame";
  beside?: boolean;
}

export interface Fixtures {
  engine: string;
  place: keyof typeof screens;
  /** What was written to the console as a warning or an error, thrown, or not loaded. Has to stay empty. */
  complaints: string[];
  open: (one: string, how?: Open) => Promise<void>;
  /** What the app on the stage was told, and nothing twice. */
  told: () => Promise<unknown[]>;
}

export const test = base.extend<Fixtures>({
  engine: async ({ browserName }, use) => use(browserName),
  place: async ({}, use, info) => use((info.project.metadata as { screen: keyof typeof screens }).screen),
  complaints: async ({ page }, use) => {
    const all: string[] = [];
    page.on("console", (message) => ["warning", "error"].includes(message.type()) && all.push(message.text()));
    page.on("pageerror", (error) => all.push(`${error}`));
    page.on("requestfailed", (request) => all.push(`${request.url()} ${request.failure()?.errorText}`));
    await use(all);
    expect(all, "written to the console").toEqual([]);
  },
  open: async ({ page, place, complaints: _ }, use) =>
    use(async (one, how = {}) => {
      const asked = new URLSearchParams({ one });
      for (const [key, value] of Object.entries<string | number | boolean | undefined>({ round: place === "round", ...how })) {
        if (value) {
          asked.set(key, value === true ? "" : String(value));
        }
      }
      await page.goto(`/?${asked}`);
      await page.waitForFunction(() => window.stage !== null && window.stage !== undefined);
      await page.evaluate(() => document.fonts.ready);
    }),
  told: async ({ page }, use) => {
    await use(() => page.evaluate(() => window.told));
  },
});
export { expect };

/** What others would see of a control now, by its id. */
export const offered = (page: Page, id: string) =>
  page.evaluate((wanted) => window.stage?.registry.document().affordances.find((one) => one.id === wanted) ?? null, id);

/** Once everything that moves by itself has come to rest. What turns for ever is left out. */
export const still = (page: Page) =>
  page.evaluate(async () => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const ends = document.getAnimations().filter((one) => Number.isFinite(one.effect?.getComputedTiming().endTime));
    await Promise.allSettled(ends.map((one) => one.finished));
  });

/** Once the page has brought it to its middle, or as near to that as it can go. A page glides there, so what is measured before that is somewhere else by the time that a mouse comes to it. */
export const inMiddle = (page: Page, selector: string) =>
  page.waitForFunction((wanted) => {
    const [one, around] = [document.querySelector(wanted), document.querySelector(".arx-page")];
    if (!one || !around) {
      return false;
    }
    const [box, room] = [one.getBoundingClientRect(), around.getBoundingClientRect()];
    const away = box.top + box.height / 2 - room.top - room.height / 2;
    const [above, below] = [around.scrollTop, around.scrollHeight - around.clientHeight - around.scrollTop];
    return Math.abs(away) < 1 || (away > 0 ? below < 1 : above < 1);
  }, selector);

/** Safari on a Mac goes only to what is typed into with Tab alone, until a person sets that. With Option it goes everywhere. */
export const tab = (engine: string) => (engine === "webkit" ? "Alt+Tab" : "Tab");
