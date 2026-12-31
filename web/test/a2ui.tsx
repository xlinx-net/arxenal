// Does what the catalogue's cases for A2UI say, and tells what came of it in their form.
import { act, render } from "@testing-library/react";
import { A2uiRenderer, type A2uiSurfaceProps, A2uiSurfaces, type Along, type Entry, type Limits, type Outgoing } from "../src/a2ui.ts";
import { KEY } from "../src/a2ui/renderer.ts";
import { camel, catalogue, type Component, type Field, pascal } from "../scripts/generate.ts";
import * as arx from "../src/index.ts";
import { about, type Entry as PageEntry, nameOf, offersOf, type Operate, topOf } from "./entries.tsx";

type Values = Record<string, unknown>;

export interface Step {
  /** A message, or several one after the other. */
  send?: unknown;
  do?: {
    on: string;
    operate?: Operate;
    /** What the component tells: for what no operation does, such as each letter that is typed. */
    tell?: { id: string; call: string; with: unknown[] };
    press?: true;
    turn?: number;
    remember_key?: string;
  };
  gives?: string;
  sends?: { message: Outgoing; data_model?: unknown }[];
  opened?: string[];
  /** Left out: as it was. */
  shows?: Record<string, unknown[]>;
  offers?: Record<string, Record<string, unknown>[]>;
  another_key?: string[];
}
export interface Case {
  name: string;
  why: string;
  decided?: number[];
  app?: { pictures?: string[]; opens_links?: boolean; limits?: Partial<Limits> };
  steps: Step[];
}
/** The clock of all cases. */
const NOW = Date.UTC(2026, 11, 29, 12);

/** Without functions, as a file has it: a callback is true, and `validate` what it says of the text that is there. */
export function written(entry: Entry): Record<string, unknown> {
  const plain = (value: unknown): unknown =>
    typeof value === "function" ? true : Array.isArray(value) ? value.map(plain) : typeof value === "object" && value !== null ? Object.fromEntries(Object.entries(value).map(([key, one]) => [key, plain(one)])) : value;
  const { children, pages, validate, ...options } = entry;
  return {
    ...(plain(options) as object),
    ...(validate ? { validate: plain((validate as (text: string) => unknown)((entry.value as string | undefined) ?? "")) } : {}),
    ...(children ? { children: children.map(written) } : {}),
    ...(pages ? { pages: pages.map((page) => ({ label: page.label, children: page.children.map(written) })) } : {}),
  } as Record<string, unknown>;
}

export class Agent {
  readonly renderer: A2uiRenderer;
  readonly sent: { message: Outgoing; data_model?: unknown }[] = [];
  readonly opened: string[] = [];
  readonly stages = new Set<arx.StageCore>();
  readonly #keys = new Map<string, string>();
  readonly #before = new Map<string, string>();

  constructor({ pictures = [], opens_links: opens = false, limits }: NonNullable<Case["app"]> = {}, props: Partial<A2uiSurfaceProps> = {}) {
    this.renderer = new A2uiRenderer({
      send: (message, { a2uiRendererDataModel: data }: Along) => void this.sent.push({ message, ...(data ? { data_model: data } : {}) }),
      now: () => NOW,
      allowsPicture: (address) => pictures.some((one) => address.startsWith(one)),
      ...(opens ? { openUrl: (address: string) => void this.opened.push(address) } : {}),
      ...(limits ? { limits } : {}),
    });
    const { renderer, stages } = this;
    render(<A2uiSurfaces renderer={renderer} motion="none" width={466} height={466} round {...props} ref={(one) => void (one && stages.add(one))} />);
  }
  stage(id: string): arx.StageCore {
    const found = [...this.stages].find((one) => one.registry.options.boot === String(this.renderer.made(id)));
    if (!found) {
      throw new Error(`No surface ${id}`);
    }
    return found;
  }
  /** By its id in A2UI, with what it has after that. */
  entry(surface: string, id: string): Entry {
    const look = (all: readonly Entry[]): Entry | undefined => {
      for (const one of all) {
        const found = one[KEY].replaceAll("/", "-") === id ? one : look([...(one.children ?? []), ...(one.pages ?? []).flatMap((page) => page.children)]);
        if (found) {
          return found;
        }
      }
    };
    const found = look(this.renderer.shown(surface) ?? []);
    if (!found) {
      throw new Error(`No component ${id} on ${surface}`);
    }
    return found;
  }

  /** Does a step, and gives all that a case may say of what came of it. */
  step({ send, do: doing }: Step): Required<Omit<Step, "send" | "do" | "gives">> & { gives?: string } {
    this.sent.length = this.opened.length = 0;
    let gives: string | undefined;
    act(() => {
      if (send !== undefined) {
        this.renderer.receive(send);
      }
      if (doing) {
        const stage = this.stage(doing.on);
        const { operate, tell, press, turn, remember_key: remember } = doing;
        if (operate) {
          const { id, key, ...operation } = operate;
          gives = nameOf(stage.operate(id, operation as arx.Operation, key && (this.#keys.get(key) ?? "unknown")));
        } else if (tell) {
          const [first = "", ...rest] = tell.call.split("/");
          const call = rest.reduce<unknown>((at, name) => (at as Record<string, unknown>)[name], this.entry(doing.on, tell.id)[first]);
          (call as (...given: unknown[]) => void)(...tell.with);
        } else if (press) {
          stage.press();
        } else if (turn) {
          stage.turn(turn);
        } else if (remember) {
          this.#keys.set(remember, topOf(stage)?.key ?? "");
        }
      }
    });
    const ids = this.renderer.surfaces();
    const keys = new Map(ids.map((id) => [id, topOf(this.stage(id))?.key ?? ""]));
    const another = ids.filter((id) => this.#before.has(id) && this.#before.get(id) !== keys.get(id));
    for (const [id, key] of keys) {
      this.#before.set(id, key);
    }
    const all = { has: () => true } as unknown as ReadonlySet<unknown>;
    return JSON.parse(
      JSON.stringify({
        ...(gives === undefined ? {} : { gives }),
        sends: this.sent,
        opened: this.opened,
        another_key: another,
        shows: Object.fromEntries(ids.map((id) => [id, (this.renderer.shown(id) ?? []).map(written)])),
        offers: Object.fromEntries(ids.map((id) => [id, offersOf(this.stage(id), all)])),
      }),
    );
  }
}

/** As `values()` in tools/a2ui.py of the catalogue. */
function said(options: readonly Field[], given: Values, ids: ReadonlyMap<unknown, string>): Values {
  return Object.fromEntries(
    Object.entries(given)
      // To an agent a place without data is a field that nobody has filled in yet, and it has no word for one that nobody knows (309)
      .filter(([name, value]) => !["id", "component", "children", "pages"].includes(name) && !(value === null && options.find((one) => one.name === name)?.null_for_agents === false))
      .map(([name, value]) => {
        const option = options.find((one) => one.name === name || one.as_data?.name === name) as Field;
        const is = (): unknown => {
          if (value === null && option.nullable) {
            return { "@path": "/unknown" };
          }
          if (option.type === "callback" && value === true) {
            return { event: { name } };
          }
          if (option.type === "component") {
            return ids.get(value);
          }
          if (option.fields && Array.isArray(value)) {
            return value.map((one: Values) => ({ ...("id" in one ? { id: one.id } : {}), ...said(option.fields ?? [], one, ids) }));
          }
          return option.type === "options" ? said(optionsOf(about(option.of ?? "")), value as Values, ids) : value;
        };
        return [camel(name), is()];
      }),
  );
}
export const optionsOf = (one: Component): Field[] => [...one.options, ...(one.also ?? []).flatMap((group) => catalogue.common_options[group] ?? [])];

/** The page as a flat list. */
export function surfaceOf(entries: readonly PageEntry[]): Values[] {
  const [made, ids]: [Values[], Map<unknown, string>] = [[], new Map()];
  const name = (all: readonly PageEntry[]) => {
    for (const one of all) {
      const id = `c${ids.size}`;
      ids.set(one, id);
      if (one.id !== undefined || one.label !== undefined) {
        ids.set(one.id ?? String(one.label).toLowerCase(), id);
      }
      name(one.children ?? []);
      one.pages?.forEach((page) => name(page.children ?? []));
    }
  };
  name(entries);
  const add = (one: PageEntry): string => {
    const id = one === entries[0] ? "root" : (ids.get(one) ?? "");
    const component: Values = { id, component: pascal(one.component), ...said(optionsOf(about(one.component)), one, ids) };
    made.push(component);
    const over = one === entries[0] ? entries.slice(1).map(add) : [];
    if (one.children || over.length) {
      component.children = [...(one.children ?? []).map(add), ...over];
    }
    if (one.pages) {
      component.pages = one.pages.map((page) => ({ label: page.label, children: (page.children ?? []).map(add) }));
    }
    return id;
  };
  if (entries[0]) {
    add(entries[0]);
  }
  return made;
}
