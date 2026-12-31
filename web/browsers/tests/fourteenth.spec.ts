// The catalogue's fourteenth round in the engines: what a finger beside a ring comes to, what goes away under a hand, marks that somebody else gives, names in a ring, and whole pixels
import type { Page } from "@playwright/test";
import { PNG } from "pngjs";
import { boxOf, Finger, hasRealFinger } from "./finger.ts";
import { expect, offered, still, test } from "./stage.ts";

type Hooks = { take: (one: string) => void; mark: (one: string, part: string, held?: boolean) => void };

test("a finger beside what is drawn comes to what is behind, and one on it doesn't", async ({ page, open, told }) => {
  await open("scene", { round: false });
  const names = async () => (await told()).map((one) => (one as unknown[])[0]);
  const click = async (selector: string, x: number, y: number) => {
    const at = (await boxOf(page.locator(selector).first())).at(x, y);
    await page.evaluate(() => void (window.told.length = 0));
    await page.mouse.click(at.x, at.y);
    return names();
  };
  const [ring, knob] = [".arx-dial:not([data-arx-endless])", ".arx-dial[data-arx-endless]"];
  for (const [x, y] of [[0.5, 0.5], [0.03, 0.03], [0.97, 0.97], [0.5, 0.3]] as const) {
    expect(await click(ring, x, y), `${x} ${y}`).toEqual(["behind"]);
  }
  expect(await click(ring, 0.5, 0.05)).toEqual(["mix"]);
  await click(ring, 0.5, 0.97); // Where it is open belongs to it as well
  expect(await names()).not.toContain("behind");
  expect(await click(knob, 0.03, 0.03)).toEqual(["behind"]);
  expect(await click(knob, 0.5, 0.5)).toEqual([]); // All of a knob is there
  expect(await click(".arx-radial", 0.5, 0.5)).toEqual(["behind"]);
  expect(await click(".arx-radial", 0.03, 0.03)).toEqual(["behind"]);
  expect(await click(".arx-radial-one", 0.5, 0.5)).toEqual(["pick"]);
  expect(await click(".arx-hand", 0.03, 0.6)).toEqual(["behind"]);
  expect(await click(".arx-hand-card", 0.3, 0.5)).toEqual(["play"]);
});

test("a drag that began on the ring stays with it over its middle", async ({ page, open, told }) => {
  await open("scene", { round: false });
  const ring = await boxOf(page.locator(".arx-dial").first());
  await page.mouse.move(ring.at(0.5, 0.06).x, ring.at(0.5, 0.06).y);
  await page.mouse.down();
  await page.mouse.move(ring.at(0.5, 0.5).x, ring.at(0.5, 0.5).y, { steps: 4 });
  await page.mouse.move(ring.at(0.94, 0.5).x, ring.at(0.94, 0.5).y, { steps: 4 });
  await page.mouse.up();
  const all = (await told()) as [string, number][];
  expect(all.map(([name]) => name)).not.toContain("behind");
  expect(all.at(-1)?.[1]).toBeGreaterThan(75);
});

/** Where a hand takes each, and where it goes, in shares of it. */
const holds: Record<string, { on: string; from: [number, number]; to: [number, number] }> = {
  slider: { on: ".arx-track", from: [0.1, 0.5], to: [0.6, 0.5] },
  dial: { on: ".arx-dial", from: [0.5, 0.06], to: [0.94, 0.5] },
  pad: { on: ".arx-pad-surface", from: [0.5, 0.5], to: [0.8, 0.2] },
  fader: { on: ".arx-track", from: [0.5, 0.8], to: [0.5, 0.2] },
  cell: { on: ".arx-cell", from: [0.5, 0.5], to: [0.6, 0.6] },
  order: { on: ".arx-order-row", from: [0.95, 0.5], to: [0.95, 1.7] },
};
for (const [name, { on, from, to }] of Object.entries(holds)) {
  for (const by of ["mouse", "finger"] as const) {
    test(`${name}: taken away under a ${by} it tells nothing but an end, and what comes in its place isn't touched`, async ({ page, open, told, engine, place }) => {
      test.skip(by === "mouse" ? place !== "desktop" : place === "desktop" || !hasRealFinger(engine), "A mouse is on a desk, and this engine may have no real finger");
      await open("taken");
      const box = await boxOf(page.locator(`#${name} ${on}`).first());
      const [begin, end] = [box.at(...from), box.at(...to)];
      const finger = by === "finger" ? await Finger.on(page, engine) : null;
      await (finger ? finger.down(begin.x, begin.y) : page.mouse.move(begin.x, begin.y).then(() => page.mouse.down()));
      await (finger ? finger.to(end.x, end.y) : page.mouse.move(end.x, end.y, { steps: 6 }));
      const before = await told();
      expect(before.length).toBeGreaterThan(0);
      await page.evaluate((one) => (window as unknown as Hooks).take(one), name);
      await expect(page.locator(`#${name}`)).toHaveCount(0);
      await (finger ? finger.to(end.x + 10, end.y - 10, 3) : page.mouse.move(end.x + 10, end.y - 10, { steps: 3 }));
      await (finger ? finger.up() : page.mouse.up());
      await still(page);
      expect((await told()).slice(before.length)).toEqual(name === "cell" ? [["held", false]] : []);
      expect(await page.evaluate(() => [window.stage?.held(), window.stage?.focused()])).toEqual([false, null]);
      await page.getByRole("button", { name: "Next" }).click();
      expect((await told()).at(-1)).toEqual(["next"]);
    });
  }
}

/** Two parts of each. */
const parts: Record<string, [string, string]> = {
  pad: ["x", "y"],
  xy_field: ["x", "y"],
  cell: ["on", "amount"],
  envelope: ["attack", "release"],
  range_slider: ["low", "high"],
  mixer_strip: ["pan", "level"],
  transport: ["tempo", "loop-from"],
  time_picker: ["hour", "minute"],
  weekdays: ["sunday", "monday"],
  channels: ["red", "blue"],
  ring: ["hue", "alpha"],
  square: ["saturation", "value"],
};
/** The picture of one of them and of what is right around it, wherever its page was scrolled to. */
async function picture(page: Page, name: string): Promise<PNG> {
  const one = page.locator(".arx-page-column > *").nth(Object.keys(parts).indexOf(name));
  await one.evaluate((element) => element.scrollIntoView({ block: "center" }));
  await still(page);
  const { x, y, width, height } = (await one.boundingBox()) ?? { x: 0, y: 0, width: 1, height: 1 };
  const [left, top] = [Math.max(0, Math.floor(x - 14)), Math.max(0, Math.floor(y - 14))];
  const window = page.viewportSize() ?? { width: 0, height: 0 };
  const clip = { x: left, y: top, width: Math.min(window.width - left, Math.ceil(width + 28)), height: Math.min(window.height - top, Math.ceil(height + 28)) };
  return PNG.sync.read(await page.screenshot({ animations: "disabled", clip }));
}
/** How many pixels are clearly otherwise. An engine smooths an edge a little differently from one picture to the next. */
function apart(a: PNG, b: PNG): number {
  let count = 0;
  for (let i = 0; i < Math.min(a.data.length, b.data.length); i += 4) {
    count += [0, 1, 2].some((k) => Math.abs((a.data[i + k] ?? 0) - (b.data[i + k] ?? 0)) > 48) ? 1 : 0;
  }
  return count;
}
test.describe("a mark that somebody else gives", () => {
  for (const skin of ["graphite", "ink", "console"]) {
    test(`is seen on each part in ${skin} on a stage without a dial, stronger while it is held, and is all gone afterwards`, async ({ page, open }) => {
      await open("marked", { dial: "none", skin });
      const seq = () => page.evaluate(() => window.stage?.registry.seq);
      const before = await seq();
      const mark = (name: string, part: string, held = false) => page.evaluate((all) => (window as unknown as Hooks).mark(...all), [name, part, held] as [string, string, boolean]);
      for (const [name, [first, second]] of Object.entries(parts)) {
        const none = await picture(page, name);
        await mark(name, first);
        const one = await picture(page, name);
        await mark(name, first, true);
        const held = await picture(page, name);
        await mark(name, second);
        const other = await picture(page, name);
        await mark(name, "");
        const all = { none, one, held, other };
        for (const [a, b] of [["none", "one"], ["none", "held"], ["one", "held"], ["none", "other"], ["one", "other"]] as const) {
          expect(apart(all[a], all[b]), `${name}: ${a}, ${b}`).toBeGreaterThan(15);
        }
        expect(apart(await picture(page, name), none), name).toBeLessThan(5);
      }
      expect(await seq()).toBe(before);
      expect(await page.evaluate(() => window.stage?.focused())).toBeNull();
    });
  }
});

test("with two colours a mark on an edge that is white lies on a dark line of its own", async ({ page, open }) => {
  await open("edge button", { skin: "ink", round: false });
  await page.evaluate(() => window.stage?.turn(1));
  await still(page);
  const box = await boxOf(page.locator(".arx-button"));
  const seen = PNG.sync.read(await page.screenshot({ animations: "disabled" }));
  const lit = (x: number, y: number) => (seen.data[(Math.round(y) * seen.width + Math.round(x)) * 4] ?? 0) > 128;
  // From its left edge inwards near the corner, where the mark is, and in the middle of its height, where that has a gap
  const from = (y: number) => Array.from({ length: 24 }, (_, x) => (lit(box.x + x + 0.5, y) ? "#" : ".")).join("");
  const scale = await page.evaluate(() => window.stage?.metrics.scale ?? 1);
  expect(from(box.y + 12 * scale)).toMatch(/^#+\.+#+\.+#+$/); // The edge, dark, the mark, dark, and what is in it
  expect(from(box.middle.y)).toMatch(/^#+\.+#+$/);
});

test("a name in the middle of a ring is there as a whole, or not at all", async ({ page, open, place }) => {
  await open("names", { round: false });
  await still(page);
  const all = await page.locator(".arx-color").evaluateAll((rings) =>
    rings.map((ring) => {
      const middle = ring.getBoundingClientRect();
      const words = [...ring.querySelectorAll<HTMLElement>(".arx-color-words > span")].filter((one) => !one.hidden);
      return {
        name: ring.getAttribute("aria-label") ?? "",
        wide: Math.round(middle.width),
        text: words.map((one) => one.textContent).join(),
        // How far its corners are from the middle, as a share of half of the ring
        away: Math.max(0, ...words.flatMap((one) => {
          const box = one.getBoundingClientRect();
          return [box.left, box.right].flatMap((x) => [box.top + box.height * 0.15, box.bottom - box.height * 0.15].map((y) => Math.hypot(x - middle.left - middle.width / 2, y - middle.top - middle.height / 2) / (middle.width / 2)));
        })),
        lines: words.map((one) => Math.round(one.offsetHeight / Number.parseFloat(getComputedStyle(one).lineHeight))),
        cut: words.some((one) => one.scrollWidth > one.clientWidth + 1),
      };
    }),
  );
  expect(all).toHaveLength(19);
  for (const one of all) {
    expect(["", one.name], JSON.stringify(one)).toContain(one.text);
    expect(one.away, JSON.stringify(one)).toBeLessThan(0.75);
    expect(one.cut, JSON.stringify(one)).toBe(false);
    expect(Math.max(1, ...one.lines), JSON.stringify(one)).toBeLessThanOrEqual(2);
  }
  expect(all.filter(({ name, text }) => name.startsWith("Donau") && text)).toEqual([]);
  expect(all.at(-1)).toMatchObject({ name: "Empty", text: "" });
  const large = Math.max(...all.map(({ wide }) => wide));
  // On a desk everything is so large that the middle of a ring of 420 pixels has no room for four letters
  expect(place === "desktop" || all.filter(({ wide, name }) => wide === large && name === "Sofa").every(({ text }) => text === "Sofa")).toBe(true);
});

test("each size is whole, and rounded before anything is worked out from it", async ({ page, open, place }) => {
  await open("edge button", { round: false });
  const sizes = await page.evaluate(() => {
    const stage = document.querySelector(".arx-stage") as HTMLElement;
    const probe = stage.appendChild(document.createElement("i"));
    probe.style.position = "absolute";
    const names = ["gap", "pad", "words-gap", "thumb", "small-control", "medium-control", "large-control", "text-small", "text-body", "text-title", "text-display", "line", "track-thick", "mark-gap", "mark-width", "mark-held", "size-slider-head"];
    const all = Object.fromEntries(names.map((name) => {
      probe.style.width = `var(--arx-${name})`;
      return [name, probe.getBoundingClientRect().width];
    }));
    probe.remove();
    return { ...all, column: Number.parseFloat(stage.style.getPropertyValue("--arx-column")) };
  });
  for (const [name, size] of Object.entries(sizes)) {
    expect(size, name).toBe(Math.round(size));
  }
  if (place === "phone") {
    expect(sizes).toMatchObject({ column: 354, pad: 18, gap: 10, thumb: 30, "text-small": 17, "text-body": 22, "text-title": 28, "text-display": 54 }); // metrics.json, "a phone"
  }
});

test("the marks of others don't come to what others get", async ({ page, open }) => {
  await open("marked");
  await page.evaluate(() => (window as unknown as Hooks).mark("pad", "x", true));
  await still(page);
  await expect(page.locator(".arx-pad [data-arx-mark=held]")).toHaveCount(1);
  expect(await offered(page, "head-x")).toMatchObject({ state: { value: 30 } });
});
