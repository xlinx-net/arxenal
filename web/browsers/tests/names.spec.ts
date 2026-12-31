// What a screen reader would be handed: every control has a role and a name, and values are said
import { mkdirSync, writeFileSync } from "node:fs";
import { specimens } from "./names.ts";
import { expect, still, test } from "./stage.ts";

test.skip(({ place }) => place !== "desktop", "The tree is the same on every screen");

/** Without a name nobody knows what these are. */
const named = ["button", "switch", "checkbox", "radio", "slider", "spinbutton", "textbox", "searchbox", "combobox", "listbox", "option", "tab", "tablist", "menuitem", "link", "dialog", "alertdialog", "group", "radiogroup", "img", "region", "navigation", "progressbar", "meter", "tree", "treeitem", "toolbar"];

for (const name of [...specimens, "A form", "Marks and scales", "The catalogue's synth", "An app's own component"]) {
  test(name, async ({ page, open, engine }) => {
    await open(name);
    await still(page);
    // Playwright works this out by a script of its own, which is the same in each engine
    const tree = await page.locator(".arx-stage").ariaSnapshot();
    const faults = tree.split("\n").flatMap((line) => {
      const found = /^\s*- ([a-z]+)(?: "((?:[^"\\]|\\.)*)")?/.exec(line.replace(/^(\s*- )'(.*)'(:?.*)$/, "$1$2$3"));
      const [, role = "", words = ""] = found ?? [];
      if (!named.includes(role)) {
        return [];
      }
      return !words.trim() ? [`${role} without a name`] : /^[a-z0-9]+([-_][a-z0-9]+)+$/.test(words) ? [`${role} is called by an id: ${words}`] : [];
    });
    if (engine === "chromium") {
      // The browser's own, as a screen reader gets it there
      const session = await page.context().newCDPSession(page);
      const { nodes } = await session.send("Accessibility.getFullAXTree");
      for (const { ignored, role, name: called, properties } of nodes) {
        const is = `${role?.value ?? ""}`;
        const told = Object.fromEntries((properties ?? []).map((one) => [one.name, one.value.value]));
        if (!ignored && told.focusable && !`${called?.value ?? ""}`.trim() && !["RootWebArea", "generic", "none", "list"].includes(is)) {
          faults.push(`chromium's own: ${is} without a name`);
        }
      }
    }
    mkdirSync(`out/names/${engine}`, { recursive: true });
    writeFileSync(`out/names/${engine}/${name}.txt`, `${faults.map((one) => `! ${one}\n`).join("")}${tree}\n`);
    expect([...new Set(faults)]).toEqual([]);
  });
}
