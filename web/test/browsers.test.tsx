// What Safari's, Firefox's and Chrome's engines showed, as far as jsdom can show it too. The rest is in browsers/tests
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { Avatar, Badge, Breadcrumb, Button, Carousel, CarouselPage, Dialog, Drawer, Page, ProgressRing, Stage, StepProgress, Tabs, Text } from "../src/index.ts";

const show = (node: ReactNode, round = false) => render(<Stage width={466} height={466} round={round}>{node}</Stage>).container;
const at = (inside: HTMLElement, one: string) => inside.querySelector(one)?.getAttribute("tabindex") ?? null;

describe("what scrolls is no stop for Tab", () => {
  it("a page with controls", () => expect(at(show(<Page title="Lamp"><Button label="Save" /></Page>), ".arx-page")).toBe("-1"));
  it("but one with text only keeps the way to it that the browser gives", () => expect(at(show(<Page title="Lamp"><Text text="Read this" /></Page>), ".arx-page")).toBeNull());
  it("also when its last control goes", () => {
    const page = (off: boolean) => <Stage width={466} height={466}><Page><Button label="Save" disabled={off} /></Page></Stage>;
    const { container, rerender } = render(page(false));
    expect(at(container, ".arx-page")).toBe("-1");
    rerender(page(true));
    expect(at(container, ".arx-page")).toBeNull();
  });
  const choices = [{ label: "One" }, { label: "Two" }];
  it.each<[string, ReactNode, boolean]>([
    [".arx-carousel-track", <Carousel label="Rooms"><CarouselPage label="Attic" /></Carousel>, false],
    [".arx-tabs", <Tabs label="View" choices={choices} />, false],
    [".arx-breadcrumb ol", <Breadcrumb label="Folder" path={choices} />, false],
    [".arx-drawer-panel", <Drawer title="House" choices={choices} />, false],
    [".arx-dialog-card", <Dialog title="Delete?" buttons={choices} />, false],
    [".arx-disc > .arx-column", <Dialog title="Delete?" buttons={choices} />, true],
  ])("%s", (one, node, round) => expect(at(show(node, round), one)).toBe("-1"));
});

describe("names", () => {
  it("a picture that nobody named isn't one", () => {
    const page = show(<><Badge /><Avatar icon="person" /></>);
    expect(page.querySelectorAll("[role=img]")).toHaveLength(0);
    expect(page.querySelectorAll(".arx-badge-dot[aria-hidden=true], .arx-avatar[aria-hidden=true]")).toHaveLength(2);
  });
  it("and one with a name is", () => expect(show(<Avatar name="Ada Byron" />).querySelector("[role=img]")?.getAttribute("aria-label")).toBe("Ada Byron"));
  it("what is named through its ref says that", () => {
    const page = show(<><ProgressRing value={0.7} ref={(one) => one?.name("Water")} /><StepProgress steps={["Copy", "Check"]} ref={(one) => one?.name("Backup")} /></>);
    expect([...page.querySelectorAll("[role=progressbar]")].map((one) => one.getAttribute("aria-label"))).toEqual(["Water", "Backup"]);
  });
});

describe("the stylesheet", () => {
  const styles = readFileSync(join(import.meta.dirname, "../src/styles.css"), "utf8");
  it("keeps a stage from left to right on every page", () => expect(/^\.arx-stage \{[^}]*direction: ltr;/m.test(styles)).toBe(true));
  it("names no pseudo-element in :is(), where browsers leave it out without a word", () => expect(styles.match(/:(?:is|where|not)\([^)]*::[^)]*\)/g)).toBeNull());
  it("has the prefix that older versions of Safari need", () => expect(styles.match(/-webkit-user-select: none;\n\s*user-select: none;/g)?.length).toBe(styles.match(/^\s*user-select: none;/gm)?.length));
});
