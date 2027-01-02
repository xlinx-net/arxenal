// The catalogue's sixteenth round in the engines: names that fit, values of full length, a finger beside a small part, what a field is called, and an app whose own rule for `svg` comes last
import { look } from "./eyes.ts";
import { boxOf } from "./finger.ts";
import { specimens } from "./names.ts";
import { expect, still, test } from "./stage.ts";

test("what fits says is what is drawn", async ({ page, open, place }) => {
  test.skip(place !== "desktop", "It makes its own screens");
  await open("fitting", { round: false });
  const { wrong, yes, no } = await page.evaluate(() => window.fitting(600, 16));
  expect(wrong).toEqual([]);
  expect(Math.min(yes, no), `${yes} yes, ${no} no`).toBeGreaterThan(80);
});

test("the parts of a segmented control are as wide as each other, and what is lit lies on the one that is chosen", async ({ page, open }) => {
  await open("segmented");
  await still(page);
  const places = await page.locator(".arx-segmented").evaluateAll((all) =>
    all.map((one) => {
      const box = (at: Element | null | undefined) => at?.getBoundingClientRect() ?? new DOMRect();
      const parts = [...one.querySelectorAll(".arx-segment")].map(box);
      const [lit, chosen] = [box(one.querySelector(".arx-segment-lit")), box(one.querySelector("[aria-checked=true]"))];
      return { apart: Math.max(...parts.map((part) => part.width)) - Math.min(...parts.map((part) => part.width)), beside: Math.abs(lit.left - chosen.left), edges: Math.abs(box(parts.length ? one : null).left - (parts[0]?.left ?? 0)) };
    }),
  );
  expect(places.length).toBeGreaterThan(0);
  for (const { apart, beside, edges } of places) {
    expect(apart).toBeLessThan(0.1);
    expect(beside).toBeLessThan(0.5);
    expect(edges).toBeLessThan(10);
  }
});

const skins = ["graphite", "paper", "hairline", "bubble", "ink", "console", "xlinx"] as const;
for (const page_ of ["rows", "addresses", "dates"]) {
  for (const px of [466, 240]) {
    test(`${page_} of full length are whole on a round screen of ${px}, in every skin`, async ({ page, open, place }) => {
      test.skip(place !== "desktop", "It says itself how large its screen is");
      for (const skin of skins) {
        await open(`full ${page_}`, { round: true, px, skin });
        await still(page);
        const cut = async (where: string) => {
          const seen = await look(page);
          // Of the longest host the dial goes through all, and others hear it
          expect(seen.cut.filter((one) => !/www|mmm|nnn|aaa|arx-letters|the circle/.test(one)), `${skin}, ${where}`).toEqual([]);
        };
        await cut("as it is");
        // Each part of a field as well, and held
        const stops = await page.evaluate(() => {
          let count = 0;
          while (window.stage?.turn(1) && count < 60) {
            count++;
          }
          window.stage?.turn(-1000);
          return count;
        });
        for (let i = 0; i < Math.min(stops, page_ === "rows" ? 0 : 44); i++) {
          await page.evaluate(() => {
            window.stage?.press();
          });
          await cut(`held, ${i}`);
          await page.evaluate(() => {
            window.stage?.back();
            window.stage?.turn(1);
          });
        }
      }
    });
  }
}

test("a value goes below its name, whole, where there is no room for both", async ({ page, open }) => {
  await open("full rows", { px: 390, round: false });
  await still(page);
  const rows = page.locator(".arx-row");
  await expect(rows.nth(0).locator("[data-arx-below]")).toHaveCount(0);
  await expect(rows.nth(3).locator("[data-arx-below]")).toHaveCount(1);
  const [name, value, detail] = await Promise.all([".arx-row-label", ".arx-row-value", ".arx-row-detail"].map((one) => boxOf(rows.nth(3).locator(one))));
  expect(value?.y).toBeGreaterThanOrEqual((name?.y ?? 0) + (name?.height ?? 0) - 1);
  expect(detail?.y).toBeGreaterThanOrEqual((value?.y ?? 0) + (value?.height ?? 0) - 1);
  // Broken after one of its signs, and never within a number
  const lines = await rows.nth(3).locator(".arx-row-value").evaluate((one) => {
    const all = new Map<number, string>();
    for (const node of one.childNodes) {
      if (node instanceof Text) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const top = Math.round(range.getBoundingClientRect().top);
        all.set(top, (all.get(top) ?? "") + node.data);
      }
    }
    return [...all.values()];
  });
  expect(lines.length).toBeGreaterThan(1);
  expect(lines.slice(0, -1).every((line) => line.endsWith(":"))).toBe(true);
});

test("a finger that comes down a little beside a small switch is on it, and between two on the nearer", async ({ page, open, told, place }) => {
  test.skip(place === "desktop", "By a finger");
  await open("small");
  const [mute, solo] = [await boxOf(page.locator(".arx-letter").nth(0)), await boxOf(page.locator(".arx-letter").nth(1))];
  const small = await page.evaluate(() => Math.trunc(Math.round(48 * (window.stage?.metrics.scale ?? 1))));
  expect(mute.height).toBeLessThan(small - 8);
  await page.touchscreen.tap(mute.middle.x, mute.y - 3);
  await page.touchscreen.tap(solo.middle.x, solo.y + solo.height + 3);
  expect(await told()).toEqual([["mute", true], ["solo", true]]);
  // Between the two there are two pixels, and an engine may round where a tap is to whole ones
  const nearer = (share: number) => page.evaluate(([x, y]) => window.stage?.smallPart(x, y)?.element.textContent, [mute.x + mute.width + (solo.x - mute.x - mute.width) * share, mute.middle.y] as const);
  expect([await nearer(0.2), await nearer(0.8)]).toEqual(["M", "S"]);
});
test("a mouse beside it is beside it", async ({ page, open, told, place }) => {
  test.skip(place !== "desktop", "By a mouse");
  await open("small");
  const mute = await boxOf(page.locator(".arx-letter").nth(0));
  await page.mouse.click(mute.middle.x, mute.y - 3);
  expect(await told()).toEqual([]);
});

for (const name of ["mixer_strip", "stereo_meter", "breadcrumb", "carousel", "weekdays", "gradient_field", "clip_grid", "step_sequencer", "piano_roll", "keys"]) {
  test(`beside every small part of ${name} a finger is for that, or for what is nearer`, async ({ page, open, place }) => {
    test.skip(place === "desktop", "By a finger");
    await open(name);
    await still(page);
    const { tried, dead } = await page.evaluate(() => {
      const stage = document.querySelector(".arx-stage") as Element;
      const least = Math.trunc(Math.round(48 * (window.stage?.metrics.scale ?? 1)));
      const all = { tried: 0, dead: [] as string[] };
      for (const one of stage.querySelectorAll("[data-arx-own]")) {
        const box = one.getBoundingClientRect();
        if (!box.width || (box.width >= least && box.height >= least) || one.querySelector("[data-arx-own]") || one.matches(":disabled")) {
          continue;
        }
        for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
          const [atX, atY] = [box.x + box.width / 2 + x * (least / 2 - 1), box.y + box.height / 2 + y * (least / 2 - 1)];
          if (atX < 0 || atY < 0 || atX >= innerWidth || atY >= innerHeight || (atX >= box.left && atX <= box.right && atY >= box.top && atY <= box.bottom)) {
            continue;
          }
          const under = document.elementFromPoint(atX, atY)?.closest("[data-arx-own], button, input");
          all.tried++;
          if (!(under && stage.contains(under)) && !window.stage?.smallPart(atX, atY)) {
            all.dead.push(`${one.className} ${x} ${y}`);
          }
        }
      }
      return all;
    });
    expect(tried > 0 || (name === "weekdays" && place === "phone")).toBe(true); // Those are large enough there
    expect(dead).toEqual([]);
  });
}

test("a field is called by its name, or by the word for its kind, and never by its prompt or what is in it", async ({ page, open, place, engine }) => {
  test.skip(place !== "desktop", "Once is enough");
  await open("prompts");
  const names = await page.locator(".arx-screen").ariaSnapshot();
  for (const line of ['textbox "Room"', 'textbox "Text"', 'textbox "Password"', 'searchbox "Songs"', 'searchbox "Search"', 'textbox "Host"']) {
    expect(names, engine).toContain(line);
  }
  expect(names).not.toMatch(/(textbox|searchbox) "(Where is it\?|Attic|At least 8|horse|Title or artist)"/);
});

test.describe("an app's own rule for every svg, after the kit's sheet", () => {
  test.use({ viewport: { width: 1398, height: 996 } });
  test.skip(({ place }) => place !== "desktop", "Once is enough");
  for (const name of [...specimens, "A form", "The catalogue's synth"]) {
    test(name, async ({ page, open }) => {
      await open(name, { sheet: true });
      await still(page);
      await page.evaluate(() => void document.getAnimations().map((one) => one.pause()));
      const sizes = () =>
        page.evaluate(() =>
          [...document.querySelectorAll(".arx-stage svg")].map((one) => {
            const { width, height } = getComputedStyle(one);
            return `${one.getAttribute("class")} ${width} ${height}`;
          }),
        );
      const before = await sizes();
      await page.evaluate(() => {
        document.body.classList.add("page");
        const sheet = document.createElement("style");
        sheet.textContent = ".page svg { width: 1.4em; height: 1.4em; max-width: 2em; min-height: 3em; padding: 2px } .page #root svg { width: 1.4em; height: 1.4em }";
        document.head.append(sheet);
        // Its own drawing is the app's, as before
        document.querySelector(".arx-page-column")?.insertAdjacentHTML("beforeend", '<svg id="own" viewBox="0 0 1 1"></svg>');
      });
      const own = await page.locator("#own").count();
      expect((await sizes()).filter((one) => !one.startsWith("null"))).toEqual(before);
      if (own) {
        expect((await page.locator("#own").evaluate((one) => getComputedStyle(one).width))).not.toBe("300px");
      }
    });
  }
});
