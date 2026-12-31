// Typing, and pasting by the keyboard from the engine's own clipboard, into every kind of field
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./stage.ts";

test.skip(({ place }) => place !== "desktop", "A keyboard is on a desk");

interface Kind {
  label: string;
  role?: "searchbox" | "textbox";
  typed: string;
  /** What the app has after that. */
  has: string;
  pasted: string;
  hasPasted: string;
  /** What is no value of it, so that nothing changes. */
  refused?: string;
}
const kinds: Record<string, Kind> = {
  text: { label: "Text", typed: "Zoë's room", has: "Zoë's room", pasted: "Attic", hasPasted: "Attic" },
  secret: { label: "Secret", typed: "hunter 2", has: "hunter 2", pasted: "battery staple", hasPasted: "battery staple" },
  search: { label: "Search", typed: "kit", has: "kit", pasted: "chen", hasPasted: "chen" },
  host: { label: "Host", typed: "nas.home", has: "nas.home", pasted: "a.example", hasPasted: "a.example", refused: "no host" },
  ipv4: { label: "IPv4", typed: "10.0.12.7", has: "10.0.12.7", pasted: "192.168.1.20", hasPasted: "192.168.1.20", refused: "1.2.3.4/24" },
  ipv6: { label: "IPv6", typed: "fe80::1", has: "fe80::1", pasted: "2001:db8::7", hasPasted: "2001:db8::7", refused: "1.2.3.4" },
  network: { label: "Network", typed: "10.8.0.0/16", has: "10.8.0.0/16", pasted: "192.168.0.0/24", hasPasted: "192.168.0.0/24", refused: "hello" },
  port: { label: "Port", typed: "8080", has: "8080", pasted: "443", hasPasted: "443", refused: "70000" },
  mac: { label: "MAC", typed: "021a2b3c4d5e", has: "02:1a:2b:3c:4d:5e", pasted: "aa-bb-cc-dd-ee-ff", hasPasted: "aa:bb:cc:dd:ee:ff", refused: "zz" },
  color: { label: "Color", typed: "3d9bff", has: "#3d9bff", pasted: "#ffc93c", hasPasted: "#ffc93c", refused: "bluish" },
  code: { label: "Code", typed: "1234", has: "1234", pasted: "9876", hasPasted: "9876", refused: "12345678" },
  hex: { label: "Hex", typed: "c0ffee00", has: "c0ffee00", pasted: "deadbeef", hasPasted: "deadbeef", refused: "xyz" },
  date: { label: "Date", typed: "24122026", has: "2026-12-24", pasted: "2027-01-02", hasPasted: "2027-01-02", refused: "tomorrow" },
};

/** What a page beside the stage would copy: a text area of its own, and the system's own keys. */
async function copy(page: Page, text: string): Promise<void> {
  await page.evaluate((words) => {
    const from = document.createElement("textarea");
    from.id = "from";
    from.value = words;
    document.body.append(from);
    from.focus();
    from.select();
  }, text);
  await page.keyboard.press("ControlOrMeta+c");
  await page.evaluate(() => document.getElementById("from")?.remove());
}
const field = (page: Page, label: string): Locator => page.locator(".arx-field").filter({ has: page.locator(".arx-field-label, .arx-line", { hasText: new RegExp(`^${label}$`) }) });
const last = (all: unknown[], what: string) => all.filter((one): one is unknown[] => Array.isArray(one) && one[0] === what).at(-1);
const written = (value: unknown) => `${value}`.toLowerCase();

for (const [what, kind] of Object.entries(kinds)) {
  test(`${what}: typed, pasted and refused`, async ({ page, open, told }) => {
    await open("fields");
    const first = (what === "search" ? page.locator("input[type=search]") : field(page, kind.label).locator("input").first());
    await first.focus();
    await page.keyboard.type(kind.typed);
    await expect.poll(async () => written(last(await told(), what)?.[1])).toBe(kind.has.toLowerCase());

    await copy(page, `  ${kind.pasted}\n`);
    await first.focus();
    if (["text", "secret", "search", "host"].includes(what)) {
      await page.keyboard.press("ControlOrMeta+a");
    }
    await page.keyboard.press("ControlOrMeta+v");
    await expect.poll(async () => written(last(await told(), what)?.[1])).toBe(kind.hasPasted.toLowerCase());

    if (kind.refused) {
      const before = (await told()).length;
      await copy(page, kind.refused);
      await first.focus();
      await page.keyboard.press("ControlOrMeta+v");
      await expect(field(page, kind.label)).toHaveAttribute("data-arx-wrong", "true");
      expect(await told()).toHaveLength(before);
    }
  });
}

test("tags: a comma, Enter, Backspace, and several pasted at once", async ({ page, open, told }) => {
  await open("fields");
  const input = page.locator(".arx-field").last().locator("input");
  await input.focus();
  await page.keyboard.type("Jazz,Dub");
  await page.keyboard.press("Enter");
  expect(last(await told(), "tags")).toEqual(["tags", ["Jazz", "Dub"]]);
  await page.keyboard.press("Backspace");
  expect(last(await told(), "tags")).toEqual(["tags", ["Jazz"]]);
  await copy(page, "Folk, Soul");
  await input.focus();
  await page.keyboard.press("ControlOrMeta+v");
  await expect.poll(async () => last(await told(), "tags")).toEqual(["tags", ["Jazz", "Folk", "Soul"]]);
});

test("what was pasted into a text can be taken back", async ({ page, open, engine }) => {
  await open("fields");
  const input = field(page, "Text").locator("input");
  await input.focus();
  await page.keyboard.type("Attic");
  await copy(page, " and Cellar");
  await input.focus();
  await page.keyboard.press("End");
  await page.keyboard.press("ControlOrMeta+v");
  await expect(input).toHaveValue("Atticand Cellar");
  await page.keyboard.press("ControlOrMeta+z");
  // WebKit takes what was typed before along with it, also in an input that isn't the kit's
  await expect(input).toHaveValue(engine === "webkit" ? "" : "Attic");
});

test("a secret isn't in the page", async ({ page, open }) => {
  await open("fields");
  const input = field(page, "Secret").locator("input");
  await input.focus();
  await page.keyboard.type("hunter 2");
  await expect(input).toHaveAttribute("type", "password");
  expect(await page.content()).not.toContain("hunter 2");
  expect(await page.evaluate(() => JSON.stringify(window.stage?.registry))).not.toContain("hunter 2");
});
