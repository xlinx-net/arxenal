import { mkdirSync } from "node:fs";
import { defineConfig } from "@playwright/test";

export const engines = ["chromium", "firefox", "webkit"] as const;
/** A phone with a finger, a round screen on a wall, a window on a desk. */
export const screens = {
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, deviceScaleFactor: 1 },
  round: { viewport: { width: 466, height: 466 }, hasTouch: true, deviceScaleFactor: 1 },
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
} as const;

/**
 * Firefox gets a home folder of its own on a Mac. On macOS 27 this build ends at once with "Could not find profile folder" otherwise, and it has
 * nothing to look for in anybody's Library.
 */
const home = `${import.meta.dirname}/out/home`;
mkdirSync(home, { recursive: true });
const environment = Object.fromEntries(Object.entries({ ...process.env, CFFIXED_USER_HOME: home }).filter((one): one is [string, string] => one[1] !== undefined));

const port = 4179;
const demo = 4180;

export default defineConfig({
  testDir: "tests",
  outputDir: "out/results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: 2,
  timeout: 60_000,
  reporter: [["list"], ["json", { outputFile: "out/results.json" }]],
  // Firefox knows no `isMobile`, and says so by failing
  projects: engines.flatMap((engine) =>
    (Object.keys(screens) as (keyof typeof screens)[]).map((screen) => ({
      name: `${engine}-${screen}`,
      metadata: { engine, screen },
      use: { browserName: engine, baseURL: `http://localhost:${port}`, ...screens[screen], isMobile: screen === "phone" && engine !== "firefox", launchOptions: engine === "firefox" ? { env: environment } : {} },
    })),
  ),
  webServer: [
    { command: `NODE_ENV=development ../node_modules/.bin/vite build && ../node_modules/.bin/vite preview --port ${port} --strictPort`, port, reuseExistingServer: false },
    { command: `../node_modules/.bin/vite build .. --config ../vite.config.ts --outDir browsers/out/demo && ../node_modules/.bin/vite preview .. --config ../vite.config.ts --outDir browsers/out/demo --port ${demo} --strictPort`, port: demo, reuseExistingServer: false },
  ],
  metadata: { demo },
});
