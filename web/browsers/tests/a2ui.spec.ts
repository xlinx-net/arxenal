// What an agent makes, in a page of an app: what only a browser shows. The rest is in the cases of the catalogue
import type { Locator, Page } from "@playwright/test";
import { expect, offered, test } from "./stage.ts";

const basic = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json";
const page = (...children: string[]) => ({ id: "root", component: "Page", children });
const update = (...components: unknown[]) => ({ version: "1.0", updateComponents: { surfaceId: "main", components } });
const data = (value: unknown, path = "/") => ({ version: "1.0", updateDataModel: { surfaceId: "main", path, value } });
const receive = (at: Page, ...messages: unknown[]) => at.evaluate((all) => window.receive(all), messages);
const focused = (at: Page) => at.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);

/** Not by Home, which doesn't move a caret on a Mac. */
const caretTo = (field: Locator, to: number) => field.evaluate((one, place) => (one as HTMLInputElement).setSelectionRange(place, place), to);

const ask = { id: "ask", component: "Dialog", title: "Pay?", buttons: [{ label: "No", onPress: { event: { name: "no" } } }, { label: "Yes", onPress: { event: { name: "yes" } } }] };

test("what is typed into a field that is bound is everywhere at once, with the caret where it was", async ({ page: at, open, told }) => {
  await open("a2ui");
  await receive(at, data({ name: "Ada" }), update(page("name", "says", "send"), { id: "name", component: "TextField", label: "Name", value: { "@path": "/name" } }, { id: "says", component: "Text", text: { "@call": "formatString", catalogId: basic, args: { value: "Hello ${/name}" } } }, { id: "send", component: "Button", label: "Send", onPress: { event: { name: "send", context: { name: { "@path": "/name" } } } } }));
  const field = at.locator("input[type=text]").first();
  await field.click();
  await caretTo(field, 0);
  await at.keyboard.type("Dr ");
  await expect(field).toHaveValue("Dr Ada");
  await expect(at.getByText("Hello Dr Ada")).toBeVisible();
  expect(await field.evaluate((one) => (one as HTMLInputElement).selectionStart)).toBe(3);
  expect(await told()).toEqual([]); // Nothing goes out before a person asks for it
  await receive(at, data("Grace", "/name"));
  await expect(field).toHaveValue("Grace");
  await expect(field).toBeFocused();
  await at.getByRole("button", { name: "Send" }).click();
  expect(await told()).toEqual([expect.objectContaining({ action: expect.objectContaining({ name: "send", context: { name: "Grace" } }) })]);
});

test("a list grows and shrinks around what a person is at", async ({ page: at, open }) => {
  await open("a2ui");
  const thing = (id: string) => ({ id, name: id });
  await receive(at, data({ all: [thing("b")] }), update({ id: "root", component: "Page", children: { componentId: "one", path: "/all" } }, { id: "one", component: "TextField", label: { "@path": "id" }, value: { "@path": "name" } }));
  const field = at.locator("input[type=text]").first();
  await field.click();
  await caretTo(field, 1);
  await at.keyboard.type("1");
  await receive(at, data([thing("a"), { id: "b", name: "b1" }, thing("c")], "/all"));
  await expect(at.locator("input[type=text]")).toHaveCount(3);
  await at.keyboard.type("2");
  await expect(at.locator("input[type=text]").nth(1)).toHaveValue("b12");
  await expect(at.locator("input[type=text]").nth(1)).toBeFocused();
  await receive(at, data([{ id: "b", name: "b12" }], "/all"));
  await expect(at.locator("input[type=text]")).toHaveCount(1);
  await expect(at.locator("input[type=text]")).toBeFocused();
});

test("an agent takes the focus from nobody", async ({ page: at, open, told }) => {
  await open("a2ui");
  await at.locator("#mine").focus();
  await receive(at, update(page("go"), { id: "go", component: "TextField", label: "Name" }));
  expect(await focused(at)).toBe("mine");
  await receive(at, update(page("go", "ask"), ask));
  await expect(at.getByRole("dialog")).toBeVisible();
  expect(await focused(at)).toBe("mine");
  await at.keyboard.type("mine\n");
  await expect(at.locator("#mine")).toHaveValue("mine");
  expect(await told()).toEqual([]);

  // Also where nothing had it
  await receive(at, update(page("go")));
  await at.locator("#mine").blur();
  await receive(at, update(page("go", "ask"), ask));
  await expect(at.getByRole("dialog")).toBeVisible();
  expect(await focused(at)).toBe("BODY");
});

test("Enter that comes just as a dialog does presses nothing in it", async ({ page: at, open, told, place }) => {
  test.skip(place !== "desktop", "A keyboard is on a desk");
  await open("a2ui");
  await receive(at, update(page("name"), { id: "name", component: "TextField", label: "Name" }));
  await at.locator("input[type=text]").first().click();
  await at.keyboard.type("Ada");
  await receive(at, update(page("name", "ask"), ask));
  await expect(at.getByRole("dialog")).toBeVisible();
  await at.keyboard.press("Enter");
  expect(await told()).toEqual([]);
  await expect(at.getByRole("dialog")).toBeVisible();
  await at.keyboard.press("Enter");
  await expect(at.getByRole("dialog")).toHaveCount(0);
  expect(await told()).toEqual([expect.objectContaining({ action: expect.objectContaining({ name: "yes" }) })]);
});

test("what opens covers its own surface and nothing of the app", async ({ page: at, open, told }) => {
  await open("a2ui");
  await receive(at, update(page("go", "ask"), { id: "go", component: "Button", label: "Under it" }, ask));
  await expect(at.getByRole("dialog")).toBeVisible();
  const [stage, dialog] = await Promise.all([at.locator(".arx-stage").boundingBox(), at.getByRole("dialog").boundingBox()]);
  expect(dialog && stage && dialog.x >= stage.x - 1 && dialog.y >= stage.y - 1 && dialog.x + dialog.width <= stage.x + stage.width + 1 && dialog.y + dialog.height <= stage.y + stage.height + 1).toBe(true);
  await at.locator("#after").click();
  expect(await told()).toEqual(["after"]);
  expect(await offered(at, "go")).toBeNull();
});

test("words are words, and no address is asked for", async ({ page: at, open }) => {
  await open("a2ui");
  const asked: string[] = [];
  at.on("request", (request) => void asked.push(request.url()));
  await receive(at, data({ c: "url(https://elsewhere.example/c)" }), update(page("a", "b", "c"), { id: "a", component: "Text", text: "<img src=https://elsewhere.example/a>" }, { id: "b", component: "Avatar", name: "Ada", picture: "https://elsewhere.example/b" }, { id: "c", component: "Cell", label: "Pad", color: { "@path": "/c" } }));
  await expect(at.getByText("<img src=https://elsewhere.example/a>")).toBeVisible();
  await expect(at.locator(".arx-stage img")).toHaveCount(0);
  expect(asked).toEqual([]);
});
