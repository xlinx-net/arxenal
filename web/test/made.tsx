// Whether what is on a stage now is what would be there if it was made anew from the same options (262)
import { render } from "@testing-library/react";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Field } from "../scripts/generate.ts";
import { folder } from "../scripts/where.ts";
import { type Entry as A2uiEntry, A2uiSurface } from "../src/a2ui.ts";
import * as tables from "../src/generated/a2ui.ts";
import * as arx from "../src/index.ts";
import type { Agent } from "./a2ui.tsx";
import { type Entry, near, offersOf, wayOf } from "./entries.tsx";

export type Values = Record<string, unknown>;

const every = { has: () => true } as unknown as ReadonlySet<unknown>;
export const offered = (stage: arx.StageCore): Values[] => JSON.parse(JSON.stringify(offersOf(stage, every).map((one, i) => ({ ...one, ...wayOf(stage.registry.list()[i] as arx.Affordance) })))) as Values[];
/** Everything that others can do to one of these. */
export function operationsOf(one: arx.Affordance, mayBeEmpty = false): arx.Operation[] {
  const none: arx.Operation[] = mayBeEmpty ? [{ op: "set", option: "" }] : [];
  return [...operations(one), ...none];
}
function operations(one: arx.Affordance): arx.Operation[] {
  switch (one.kind) {
    case "range":
      return [...[0, 0.5, 1].map((at): arx.Operation => ({ op: "set", value: one.min + (one.max - one.min) * at })), { op: "nudge", delta: -1 }];
    case "toggle":
      return [{ op: "flip", on: true }, { op: "flip", on: false }];
    case "choice":
    case "list":
      return one.items.length ? [{ op: "select", option: one.items.at(-1)?.id ?? "" }] : [];
    default:
      return [];
  }
}

/** Two that are the same, but for the last digits of numbers that were written in another unit, and for where a dial was turned to in a list if it was used: nobody tells that. */
export function other(now: readonly Values[], made: readonly Values[], used: boolean): string | null {
  // The lines of a log go on with their numbers when others are there, so that nothing that was meant for one that is gone is done to another
  const lines = (items: unknown) => (Array.isArray(items) && /^line-\d+$/.test(String(items[0])) ? items.map((_, i) => `line ${i}`) : items);
  const plain = (all: readonly Values[]) => all.map((one) => ({ ...one, ...("items" in one ? { items: lines(one.items) } : {}), ...(used && one.kind === "list" ? { focused: null } : {}) }));
  const [is, wanted] = [plain(now), plain(made)];
  const at = Math.max(is.length, wanted.length);
  for (let i = 0; i < at; i++) {
    if (JSON.stringify(near(is[i], wanted[i])) !== JSON.stringify(near(wanted[i], is[i])) && JSON.stringify(near(is[i], wanted[i])) !== JSON.stringify(wanted[i])) {
      return `${JSON.stringify(is[i])} and not ${JSON.stringify(wanted[i])}, ${is.length} of ${wanted.length}`;
    }
  }
  return null;
}

/** What only the component knows, as the agent never asked for it: the octave of keys, or which way a surface is used. One that is new begins anew. */
export const hasItsOwn = (all: readonly A2uiEntry[]): boolean =>
  all.some((one) => (tables.writes[one.component] ?? []).some(({ on, only_if_said: only }) => only && !(on in one) && one.component !== "time_picker") || hasItsOwn(one.children ?? []));
/** The same surface of an agent, drawn once more from nothing: what differs, or null. */
function besideNew(agent: Agent, surface: string, look: (now: arx.StageCore, made: arx.StageCore) => string | null): string | null {
  let stage: arx.StageCore | null = null;
  const { unmount } = render(<A2uiSurface renderer={agent.renderer} surfaceId={surface} motion="none" width={466} height={466} round ref={(one) => void (stage = one ?? stage)} />);
  const differs = look(agent.stage(surface), stage as unknown as arx.StageCore);
  unmount();
  return differs;
}
/** What others are offered there. `used`: somebody was at it. */
export const unlikeNew = (agent: Agent, surface = "main", used = true): string | null => besideNew(agent, surface, (now, made) => other(offered(now), offered(made), used));
/** What is seen there. */
export const drawnUnlikeNew = (agent: Agent, surface: string): string | null =>
  besideNew(agent, surface, (stage, anew) => {
    const [now, made] = [drawnOf(stage), drawnOf(anew)];
    return now === made ? null : firstOther(now, made);
  });

/** The longest entry of each, as that says most. */
export const entries = new Map<string, Entry>();
const find = (all: readonly Entry[]): void => {
  for (const one of all) {
    const longest = entries.get(one.component);
    if (!longest || Object.keys(longest).length < Object.keys(one).length) {
      entries.set(one.component, one);
    }
    find(one.children ?? []);
    one.pages?.forEach((page) => find(page.children ?? []));
  }
};
for (const name of readdirSync(join(folder, "pages")).sort()) {
  find((JSON.parse(readFileSync(join(folder, "pages", name), "utf8")) as { options: Entry[] }).options);
}

/** What is drawn: every element with what it has, in the order of their names. Without what React numbers, what only says that something moves, and what a screen reader is told of as it comes. */
export function drawnOf(stage: arx.StageCore): string {
  const all: string[] = [];
  const look = (one: Element) => {
    if (one.matches(".arx-heard, .arx-text-size")) {
      return;
    }
    if (one.matches(".arx-wheel-rows")) {
      // One that goes around may have done so any number of times: only what is in it counts, and where
      const at = Number.parseFloat((one as HTMLElement).style.getPropertyValue("--at"));
      const whole = Number.isFinite(at) ? Math.round(at) : 0;
      all.push(`<rows ${at - whole}> ${[...one.children].map((row) => `${Number((row as HTMLElement).dataset.row) - whole} ${row.className} ${(row as HTMLElement).style.getPropertyValue("--beside")} ${row.textContent}`).join("|")}`);
      return;
    }
    const has = [...one.attributes].map(({ name, value }) => `${name}=${value.replace(/_r_\w+_/g, "_").replace(/rotate\((-?[\d.]+)deg\)/g, (_, by: string) => `rotate(${Number((((Number(by) % 360) + 360) % 360).toFixed(3)) % 360}deg)`).split(/; ?/).filter(Boolean).sort().join("; ")}`).filter((each) => !/^(data-arx-gliding|data-arx-still|tabindex|style=$|data-arx-tight)/.test(each)).sort();
    all.push(`<${one.tagName.toLowerCase()} ${has.join(" ")}>${[...one.childNodes].filter((each) => each.nodeType === 3).map((each) => each.textContent).join("|")}`);
    [...one.children].forEach(look);
  };
  if (stage.root) {
    look(stage.root);
  }
  return all.join(" ");
}
export const firstOther = (now: string, made: string): string => {
  let i = 0;
  while (now[i] === made[i]) {
    i++;
  }
  return `${now.slice(Math.max(0, i - 120), i + 60)} AND NOT ${made.slice(Math.max(0, i - 20), i + 60)}`;
};

/**
 * The ways to say it: whole, without each of its options, with each of its lists empty, and with each number, switch and choice at others, also those that it says nothing of and those of the
 * first record of a list. `fields`: all that it has. `keyOf`: how an option is called there.
 */
export function waysOf(root: Values, fields: readonly Field[], keyOf: (name: string) => string): (readonly [string, Values])[] {
  const ways: (readonly [string, Values])[] = [["", root]];
  for (const [key, value] of Object.entries(root)) {
    if (["id", "component", "children", "pages"].includes(key)) {
      continue;
    }
    const { [key]: _, ...without } = root;
    ways.push([` without ${key}`, without]);
    if (Array.isArray(value) && value.length) {
      ways.push([` with an empty ${key}`, { ...root, [key]: [] }]);
    }
  }
  for (const field of fields) {
    const key = keyOf(field.name);
    const is = root[key];
    ways.push(...othersOf(field, is).map((value) => [` with ${key} ${JSON.stringify(value)}`, { ...root, [key]: value }] as const));
    if (field.fields && Array.isArray(is) && is.length) {
      const [first, ...rest] = is as Values[];
      for (const one of field.fields) {
        const part = keyOf(one.name);
        ways.push(...othersOf(one, first?.[part]).map((value) => [` with the first of ${key} ${part} ${JSON.stringify(value)}`, { ...root, [key]: [{ ...first, [part]: value }, ...rest] }] as const));
      }
    }
  }
  return ways;
}
function othersOf(field: Field, is: unknown): unknown[] {
  if (typeof is === "object" && is !== null) {
    return []; // A path or a call
  }
  switch (field.type) {
    case "bool":
      return is === undefined ? [true, false] : [!is];
    case "string":
      return field.name === "value" && field.nullable ? [""] : []; // None, also where there may be none
    case "int":
    case "float": {
      const at = typeof is === "number" ? is : 0;
      return [...(field.can_be_none ? [""] : []), at + 1, at - 1, at + 30, ...(field.type === "float" ? [5000] : []), ...(is === undefined ? [] : [0])]; // Not that many of something, as each is drawn
    }
    case "enum":
      return (field.values ?? []).filter((one) => one !== is);
    case "color":
      return ["#13A45B"];
    default:
      return [];
  }
}
