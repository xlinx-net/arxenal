// Draws what an agent made, each surface on a stage of its own: so nothing of it can cover, press or be taken for what is beside it.
import { createElement, type FunctionComponent, type ReactNode, type RefObject, useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Control } from "../core/control.ts";
import type { StageCore } from "../core/stage.ts";
import { components as tables, writes } from "../generated/a2ui.ts";
import * as begins from "../generated/begins.ts";
import * as arx from "../index.ts";
import { type A2uiRenderer, type Entry, KEY, POINTS } from "./renderer.ts";

type Props = Record<string, unknown>;
const components = arx as unknown as Readonly<Record<string, FunctionComponent<Props> & { defaults?: Props }>>;
const starts: Readonly<Record<string, Readonly<Record<string, string>>>> = begins;
const camel = (name: string) => name.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase());
/** As the web calls it: README.md, "What the app says, and where something starts". */
const prop = (name: string) => (name === "default_value" ? "resetTo" : name === "called" ? "aria-label" : camel(name));
const given = (value: unknown): unknown =>
  Array.isArray(value) ? value.map(given) : typeof value === "object" && value !== null ? Object.fromEntries(Object.entries(value).map(([name, one]) => [prop(name), given(one)])) : value;

/**
 * What the agent doesn't say, or says no more, though the renderer keeps what a person makes of it: that is what the component has without it. Else it would stay what it was, as
 * the kit leaves alone what an app says nothing of (262).
 */
function unsaid(component: string, options: Readonly<Record<string, unknown>>): Props {
  const kept = (writes[component] ?? []).filter(({ on }) => on in options);
  const all = Object.keys(starts[component] ?? {}).filter((name) =>
    kept.some(({ puts = {}, into, in_or_out: chooses, orders, option_named_by: named }) => named || [...Object.keys(puts), into, chooses?.option, orders?.option].some((one) => one && camel(one) === name)),
  );
  const { defaults = {} } = components[camel(`_${component}`)] ?? {};
  return Object.fromEntries(all.map((name) => [name, defaults[name]]));
}

/** What a component keeps when it is told nothing for it, as an app may have cleared something for a moment. An agent that says it no more means one that never had it, and only one that is made anew is that. */
const lasting: Readonly<Record<string, readonly string[]>> = {
  color_well: ["value", "alpha"], color_field: ["value", "alpha"], color_picker: ["saturation"], hex_field: ["value", "bytes"],
  date_field: ["value"], date_range: ["value"], date_picker: ["value"], calendar: ["date"], gradient_field: ["value"], now_playing: ["transport"],
};
/** What says how a value is written, or how much of it there is. With another one the same text may be no value, or a part of one, and only what is made anew begins with what it is then (285). */
const shapes: Readonly<Record<string, string>> = { color_well: "alpha", color_field: "alpha", hex_field: "bytes", code_field: "digits", duration_field: "seconds" };
/** Those with a value that can be one that they can't show at all, such as a note that there isn't. They keep what they had then, and only one that is made anew begins as without (305). */
const canRefuse = (component: string): boolean => tables[component]?.also?.includes("field") === true || ["color_well", "channels", "date_picker", "calendar"].includes(component);
/** Which of these were there when it was drawn last, in which shape it was, how often it was made, the value that the agent said, and the one that it had until then. */
interface Made {
  said: readonly string[];
  shape: unknown;
  times: number;
  value: unknown;
  had: unknown;
}
type Mades = Map<string, Made>;
function madeOf(mades: Mades, key: string, component: string, options: Readonly<Record<string, unknown>>, had: unknown): string {
  const [said, shape] = [lasting[component]?.filter((option) => option in options) ?? [], options[shapes[component] ?? ""]];
  if (!(component in lasting || component in shapes || canRefuse(component))) {
    return key;
  }
  const before = mades.get(key);
  const value = component === "calendar" ? options.date : options.value;
  const times = (before?.times ?? 0) + (before && (before.shape !== shape || before.said.some((option) => !said.includes(option))) ? 1 : 0);
  // With another value it is looked at once it is drawn. One that is made anew has shown what it can
  mades.set(key, { said, shape, times, value, had: before && before.times === times && before.value !== value ? had : undefined });
  return times ? `${key} ${times}` : key;
}
/** What is in it, as an agent would say it. */
function valueIn(control: Control | null | undefined): unknown {
  const one = control as (Control & { value?: () => unknown; entered?: () => unknown }) | null | undefined;
  const half = one?.entered?.(); // A code has a value once it is whole
  return typeof half === "string" ? half : one?.value?.();
}
/** Whether any of them has another one now and can't show it: these are made anew in the next drawing. */
function refused(mades: Mades, places: Places): boolean {
  let any = false;
  for (const [key, one] of mades) {
    const is = valueIn(places.get(key)?.current);
    if (one.had !== undefined && one.had === is && String(one.value ?? "") !== String(is)) {
      one.times++;
      any = true;
    }
    one.had = undefined;
  }
  return any;
}

/** Where each component is, for those that are about another one. */
type Places = Map<string, RefObject<Control | null>>;
function placeOf(places: Places, key: string): RefObject<Control | null> {
  const place = places.get(key) ?? { current: null };
  places.set(key, place);
  return place;
}

function draw(entry: Entry, places: Places, mades: Mades): ReactNode {
  const { component, children, pages, [KEY]: key, [POINTS]: points, ...options } = entry as Entry & { [POINTS]?: Readonly<Record<string, string>> };
  const inside = children?.map((one) => draw(one, places, mades)) ?? [];
  if (component === "in_a_row" || component === "in_a_column") {
    return createElement(component === "in_a_row" ? arx.InARow : arx.InAColumn, { key }, ...inside);
  }
  const props = { ...unsaid(component, options), ...(given(options) as Props) };
  // The options of what is a part of it, such as the buttons of what is playing
  for (const { option = "", of = "" } of tables[component]?.properties.filter(({ type }) => type === "options") ?? []) {
    const own = options[option] as Readonly<Record<string, unknown>> | undefined;
    if (own) {
      props[prop(option)] = { ...unsaid(of, own), ...(given(own) as Props) };
    }
  }
  for (const [option, to] of Object.entries(points ?? {})) {
    props[prop(option)] = placeOf(places, to);
  }
  const drawn = pages ? pages.map((page, i) => createElement(arx.CarouselPage, { key: i, label: page.label }, ...page.children.map((one) => draw(one, places, mades)))) : inside;
  return createElement(components[camel(`_${component}`)] ?? "i", { ...props, key: madeOf(mades, key, component, options, valueIn(places.get(key)?.current)), ref: placeOf(places, key) }, ...drawn);
}

export interface A2uiSurfaceProps extends Omit<arx.StageProps, "children" | "boot" | "page"> {
  renderer: A2uiRenderer;
  /** Which of its surfaces. Nothing is drawn while there is none with that id. */
  surfaceId: string;
}

/** One surface of an agent. How large it is, its skin and the like are the app's to say, as for every `Stage`. */
export function A2uiSurface({ renderer, surfaceId, ...props }: A2uiSurfaceProps): ReactNode {
  useSyncExternalStore(renderer.subscribe, renderer.version, renderer.version);
  const entries = renderer.shown(surfaceId);
  // Another surface with the same id is another stage, and what was meant for the one before isn't done on it
  return entries && <Drawn key={renderer.made(surfaceId)} renderer={renderer} surfaceId={surfaceId} entries={entries} {...props} />;
}
function Drawn({ renderer, surfaceId, entries, ref, ...props }: A2uiSurfaceProps & { entries: readonly Entry[] }): ReactNode {
  const [places] = useState<Places>(() => new Map());
  const [mades] = useState<Mades>(() => new Map());
  const [, drawAgain] = useState(0);
  useLayoutEffect(() => {
    if (refused(mades, places)) {
      drawAgain((times) => times + 1);
    }
  });
  const stage = useRef<StageCore | null>(null);
  const reach = useCallback(
    (one: StageCore | null) => {
      stage.current = one;
      if (typeof ref === "function") {
        return ref(one);
      }
      if (ref) {
        ref.current = one;
      }
    },
    [ref],
  );
  return (
    <arx.Stage {...props} ref={reach} page={surfaceId} boot={String(renderer.made(surfaceId))}>
      <Asked renderer={renderer} />
      {entries.map((entry) => draw(entry, places, mades))}
    </arx.Stage>
  );
}
/** Before what opens in this drawing is there: whether a person asked for it. Its effect runs before those of what comes after it. */
function Asked({ renderer }: { renderer: A2uiRenderer }): null {
  const stage = arx.useStage();
  useLayoutEffect(() => {
    stage.asked = renderer.changedByPerson();
  }); // The stage says yes again by itself as soon as a person does something there
  return null;
}

/** All surfaces that there are, one below the other. An app that has places of its own for them takes `A2uiSurface`. */
export function A2uiSurfaces({ renderer, ...props }: Omit<A2uiSurfaceProps, "surfaceId">): ReactNode {
  useSyncExternalStore(renderer.subscribe, renderer.version, renderer.version);
  return renderer.surfaces().map((id) => <A2uiSurface key={id} renderer={renderer} surfaceId={id} {...props} />);
}
