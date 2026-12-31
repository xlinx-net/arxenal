// Everything that the kit says itself is from ../catalogue/cases/words.json, and can be said in another language
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { catalogue } from "../scripts/generate.ts";
import { basic } from "../src/generated/a2ui.ts";
import {
  Accordion, Alert, Button, Calendar, Channels, CidrField, CodeField, ColorPicker, HostField, Ipv6Field, Keyboard, Keypad, MacField, Menu, Page, PortField, RangeSlider, SearchField, SecretField, Select, Sheet, Text,
  TimePicker, type WordId, type Words, words, wordsFor,
} from "../src/index.ts";
import { App } from "./entries.tsx";
import { query, show } from "./help.tsx";
import { folder } from "../scripts/where.ts";

const file = JSON.parse(readFileSync(join(folder, "cases/words.json"), "utf8")) as {
  words: { id: keyof typeof words; words: string; one?: string }[];
  filled_in: { id: WordId; with: Record<string, string>; gives: string }[];
};

// --- What is written in the source ------------------------------------------------------------------------------------------------

const src = join(import.meta.dirname, "../src");
const sources = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((name) => /\.tsx?$/.test(name) && !name.startsWith("generated"));
/** Names of keys of a keyboard, of what a browser has, of notes as they are typed and sent in every language, and of the components of A2UI's basic catalog. */
const names = new Set([..."AWSEDFTGYHUJKOLP"].map((letter) => `Key${letter}`).concat("Semicolon", "Quote", "C#", "D#", "F#", "G#", "A#", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Enter", "Escape", "Backspace", "Delete", "PageUp", "PageDown", "Tab", ...Object.keys(basic)));
/** What a program says to whoever writes one isn't for a person who uses it. Neither is what a port is called: that is a name. */
const without = (text: string) =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$|\s\/\/ .*$/gm, "")
    .replace(/new (?:RangeError|Error|BadPattern)\([^\n]*\)/g, "")
    .replace(/const known: Readonly<Record<number, string>> = \{[\s\S]*?\n\};/, "");
/** All literals, and the text between tags. */
function literals(text: string): string[] {
  const plain = without(text);
  const quoted = [...plain.matchAll(/"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/g)].map((one) => one[1] ?? one[2] ?? "");
  const marks = plain.replace(/"(?:[^"\\\n]|\\.)*"/g, (one) => (one.includes("`") ? '""' : one)); // A sign on a key is no beginning of a text
  const templates = [...marks.matchAll(/`((?:[^`\\]|\\.)*)`/g)].flatMap((one) => (one[1] ?? "").split(/\$\{[^}]*\}/));
  const tagged = [...plain.matchAll(/<\/?[A-Za-z][^<>\n]*>([^<>{}\n=;()]+)<\//g)].map((one) => (one[1] ?? "").trim());
  return [...quoted, ...templates, ...tagged];
}
const isEnglish = (text: string) => !names.has(text) && (/(?:^|[ ,:])[A-Z][a-z]{2,}/.test(text) || /^[a-z]+(?: [a-z]+)+$/.test(text) || file.words.some((one) => one.words === text && /[ #]|[A-Z]{2}/.test(text)));

describe("the source", () => {
  it("has no English in it", () => {
    expect(sources.length).toBeGreaterThan(25);
    const found = sources.flatMap((name) => literals(readFileSync(join(src, name), "utf8")).filter(isEnglish).map((text) => `${name}: ${text}`));
    expect(found).toEqual([]);
  });
  it("would be caught if it had", () => {
    for (const line of ['aria-label="Close"', 'const a = "not set";', "return `Group ${n} of 8`;", "<small>Done</small>", 'a ? "IPv4" : ""', '"#+="']) {
      expect(literals(line).some(isEnglish), line).toBe(true);
    }
  });
});

// --- The words themselves ------------------------------------------------------------------------------------------------------------

describe("words.json", () => {
  it("is all here, with the form for one", () => {
    expect(Object.keys(words)).toEqual(file.words.map((one) => one.id));
    for (const { id, words: other, one } of file.words) {
      expect(words[id]).toEqual(one ? { one, other } : other);
    }
  });
  it.each(file.filled_in.map((one) => [one.gives, one] as const))("%s", (gives, { id, with: values }) => {
    expect(wordsFor(id, values)).toBe(gives);
  });
  it("knows the forms of other languages", () => {
    const polish: Words = { hosts: { one: "{n} host", few: "{n} hosty", many: "{n} hostów", other: "{n} hosta" }, found: "znaleziono: {n}" };
    const say = (n: string) => wordsFor("hosts", { n }, polish, "pl");
    expect(["1", "2", "5", "22", "254", "2^64"].map(say)).toEqual(["1 host", "2 hosty", "5 hostów", "22 hosty", "254 hosty", "2^64 hostów"]);
    expect(wordsFor("found", { n: 3 }, polish, "pl")).toBe("znaleziono: 3");
    // What it doesn't have is English, and goes by English
    expect(wordsFor("addresses", { n: "1" }, polish, "pl")).toBe("1 address");
    // One that only has a text for all, and one without the form that is asked for
    expect(wordsFor("addresses", { n: "2^64" }, { addresses: { one: "{n} Adresse", other: "{n} Adressen" } }, "de")).toBe("2^64 Adressen");
  });
});

// --- In another language ----------------------------------------------------------------------------------------------------------------

/** Each in brackets, so that whatever isn't in brackets wasn't asked for. */
const odd = Object.fromEntries(file.words.map(({ id, words: own }) => [id, `[${own}]`])) as Words;

describe("a stage with other words", () => {
  const all = catalogue.components.flatMap((one) => one.operations.map(({ entry }) => entry)).filter((entry, i, list) => list.findIndex((other) => other.component === entry.component) === i);

  it.each(all.map((entry) => [entry.component, entry] as const))("%s has the same ids", (_, given) => {
    // Neither a label nor an id, as only then a word could get into one
    const required = new Set(catalogue.components.find((one) => one.name === given.component)?.options.filter((one) => one.required).map((one) => one.name));
    const entry = Object.fromEntries(Object.entries(given).filter(([name]) => !["id", "label", "title"].includes(name) || required.has(name)));
    const about = typeof entry.about === "string" ? [{ component: entry.about }] : [];
    const ids = [{}, { words: odd }].map((props) => {
      const app = new App([...about, { ...entry, component: given.component }], { motion: "none", ...props });
      const { contexts, affordances } = app.shown.stage.registry.document();
      const found = [app.last().id(), ...contexts.map((one) => one.id), ...affordances.map((one) => one.id)];
      app.shown.unmount();
      return found;
    });
    expect(ids[1]).toEqual(ids[0]);
    expect(ids[0]?.every((one) => /^[a-z0-9_-]*$/.test(one))).toBe(true);
  });

  it("says nothing else, on the screen and to others", () => {
    const ui = (
      <Page>
        <Menu items={[{ label: "x" }]} />
        <Select id="a" choices={[{ label: "x" }]} defaultChosen={-1} />
        <Alert title="x" canClose />
        <RangeSlider id="b" label="x" defaultLow={1} defaultHigh={2} changed />
        <CidrField label="x" />
        <Ipv6Field />
        <MacField defaultValue="02:00:00:00:00:01" />
        <HostField defaultValue="nas" />
        <PortField />
        <SecretField defaultValue="x" />
        <SearchField />
        <CodeField />
        <Keypad digits={0} />
        <Keyboard />
        <TimePicker twelve />
        <Calendar defaultDate="2026-12-28" />
        <ColorPicker layout="sliders" defaultAlpha={50} />
        <Channels alpha />
        <Button label="x" loading />
      </Page>
    );
    const shown = show(ui, { words: odd });
    const heard = [...document.querySelectorAll("[aria-label], [aria-valuetext], [placeholder]")].flatMap((one) => ["aria-label", "aria-valuetext", "placeholder"].map((name) => one.getAttribute(name) ?? ""));
    const seen = [...document.querySelectorAll(".arx-stage *")].flatMap((one) => [...one.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent ?? ""));
    const told = shown.stage.registry.list().flatMap((one) => [one.label, ...(one.kind === "list" || one.kind === "choice" ? one.items.map((item) => item.label) : [])]);
    // What is in brackets, or was given, or is no word
    const plain = (text: string) => text.replace(/\[(?:[^[\]]|\[[^[\]]*\])*\]/g, "").replace(/\b(?:x|nas)\b/g, "");
    // A key is called what it types
    const left = [...heard, ...seen, ...told].filter((text) => !/^\S{1,2}$/.test(text)).map(plain).filter((text) => /[a-z]{3,}/i.test(text));
    expect(left.filter((text) => !/^#[0-9a-f]+$/.test(text))).toEqual([]);
    expect(shown.offered("time-hour").label).toBe("[Hours]");
    expect(shown.offered("x-part-1").label).toBe("[x, [part 1]]");
  });

  it("changes what it says when it gets others", () => {
    const ui = (
      <>
        <CidrField label="Netz" defaultValue="10.0.0.0/32" />
        <Sheet title="Netz" />
      </>
    );
    const shown = show(ui);
    expect(shown.offered("back").label).toBe("Back");
    expect(query(".arx-field-aside").textContent).toBe("1 host");
    const { seq } = shown.stage.registry;
    shown.again(ui, { words: { back: "Zurück", hosts: { one: "{n} Gerät", other: "{n} Geräte" } }, language: "de" });
    expect(shown.offered("back").label).toBe("Zurück");
    expect(query(".arx-field-aside").textContent).toBe("1 Gerät");
    expect(shown.stage.registry.seq).toBeGreaterThan(seq); // Others hear of it
  });

  it("leaves what the app gave as it is", () => {
    show(
      <>
        <Select id="a" hint="Pick one" choices={[{ label: "x" }]} defaultChosen={-1} />
        <SearchField placeholder="Rooms" />
        <Calendar defaultDate="2026-12-28" months={["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"]} />
        <Accordion label="More" />
        <Text text="Back" />
      </>,
      { words: { ...odd, month_and_year: "{year}, {month}" } },
    );
    expect(query(".arx-select-value").textContent).toBe("Pick one");
    expect(screen.getByRole<HTMLInputElement>("searchbox").placeholder).toBe("Rooms");
    expect(query(".arx-calendar-head span").textContent).toBe("2026, Dez");
    expect(screen.getByRole("button", { name: "More" })).toBeTruthy();
  });
});

