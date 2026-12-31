// What the components on the screen can do, as plain data, so that something else can offer the same. Nothing in here knows
// about React or how a component looks. The words are those of xlinx's affordance documents.
import type { RangeScale } from "../scales.ts";
import type { Reason } from "./reasons.ts";
import { tidy } from "./text.ts";

export interface Item {
  id: string;
  label: string;
  chosen?: boolean;
}

interface Offered {
  id: string;
  label: string;
  enabled: boolean;
  // What xlinx's documents have no place for: only the registry's list() has it, but for `together`
  /** Why it is disabled, for a person. */
  why?: string;
  /** What a field says: that it needs a value, that this wasn't sent yet, why it won't do, and what it is elsewhere by now. */
  required?: boolean;
  changed?: boolean;
  whyNot?: Reason;
  now?: string;
  /**
   * The same id on all that is one component where several are one thing: a pad's switch and its amount, the stages of an envelope, the parts of a strip. It names nothing
   * and has no label. This is the kit's own word: `group` in xlinx's documents is a section of a page, of which a device looks at one. Only an app knows those: see `DocumentGroup`.
   */
  together?: string;
  /** It waits to be given a control somewhere else, and which one it has. */
  learning?: boolean;
  assigned?: string;
}
/** What a person has to do for what can't be undone: hold it, slide it, or read all of its text. */
export type Confirming = "hold" | "slide" | "read";
export interface ActionAffordance extends Offered {
  kind: "action";
  primary?: boolean;
  /** Only `confirm` does it, and never `invoke`. */
  confirm?: Confirming;
  /** All that a person has to have read before. */
  readFirst?: string;
  /** The list its option comes from. */
  chooseFrom?: string;
  /** Somebody has it in the hand now, as a pad that is only held. */
  held?: boolean;
}
export interface ToggleAffordance extends Offered {
  kind: "toggle";
  /** Null: nobody knows it. It can be set by who says which way, and a press does nothing. A document has no `on` then. */
  on: boolean | null;
  primary?: boolean;
  /** Somebody has it in the hand now. */
  held?: boolean;
  /** What it is put back to. */
  default?: boolean;
  /** It is of the moment. Who keeps how a page is leaves it out. */
  passing?: boolean;
}
/** A value that matters, always on a step: `at` on a range with a scale, and `value` on one without. */
export interface RangeMark {
  value?: number;
  at?: number;
  word?: string;
}
export interface RangeAffordance extends Offered {
  kind: "range";
  /** Null: nobody knows it. It can be set, and not turned. */
  value: number | null;
  min: number;
  max: number;
  /** How far one step goes. With a scale it only says how exact a value is written. */
  step: number;
  unit: string;
  /** What is written in place of the number and its unit. "": the app has words for it, but none yet for this value, so nobody should write a number. */
  says?: string;
  /** What it is put back to. */
  default?: number;
  /** With a scale: how many whole steps there are, the one that it is on, and that of its default. */
  steps?: number;
  at?: number | null;
  defaultAt?: number;
  marks?: readonly RangeMark[];
  /** The value of each of its marks, also with a scale, where a mark itself only has its step. */
  markValues?: readonly number[];
  // What xlinx's documents have no place for
  scale?: RangeScale;
  /** It goes back when a hand lets go of it. */
  sprung?: boolean;
  /** It is of the moment, such as how far a song is. What springs back is so by itself. Who keeps how a page is leaves it out. */
  passing?: boolean;
  /**
   * A jump would do harm, as with a heater: whoever has a control with a place of its own has to reach the value before that changes it, whatever anybody has chosen for that one. The
   * document says it as `takes_hold: "pickup"`.
   */
  mustReach?: boolean;
  /** Where the control in the hand stands, while that is somewhere else than the value. */
  control?: number;
}
export interface ListAffordance extends Offered {
  kind: "list";
  /** All of them, or a part around the focus. */
  items: Item[];
  itemsStart: number;
  /** In the whole list. -1 for none. */
  focused: number;
  total: number;
  /** What a component says of a list of which one is what is set, as with radio buttons. The registry says `choice` in its place, where all of them are there to be said. */
  sets?: boolean;
  /** The id of the one that it is put back to. */
  default?: string;
}
/** Several things of which one is what is set, and not only a list to go through or to pick from. */
export interface ChoiceAffordance extends Omit<ListAffordance, "kind" | "sets"> {
  kind: "choice";
  /** The id of the one that is set, or null. */
  selected: string | null;
}
/** A value to look at. Nobody can do anything with it, so it is as true in something that is disabled. */
export interface ReadingAffordance extends Offered {
  kind: "reading";
  /** As people are to read it. Null: nobody knows it. */
  value: number | string | null;
  unit: string;
}
export type Affordance = ActionAffordance | ToggleAffordance | RangeAffordance | ListAffordance | ChoiceAffordance | ReadingAffordance;

export type Operation =
  | { op: "invoke"; option?: string }
  /** A number, or `at`, a step of a range with a scale, or a text as `option`. */
  | { op: "set"; value?: number | boolean; at?: number; option?: string }
  /** To `on`, by what the sender saw. It never only turns a switch over: somebody else may have done that meanwhile. */
  | { op: "flip"; on: boolean }
  | { op: "nudge"; delta: number }
  | { op: "move"; delta: number }
  | { op: "select"; option?: string }
  /** Only for a choice, and it has to say which one. */
  | { op: "choose"; option: string }
  | { op: "focus"; index?: number }
  | { op: "blur" }
  /** A person wants what can't be undone. It has to have the key of what they saw. */
  | { op: "confirm" };

/** "stale": it was meant for a page or a dialog that isn't there any more. */
export type Result = "done" | "unsupported" | "unknown" | "bad_arguments" | "unknown_option" | "no_effect" | "stale";

/** What came of an operation. After a range was moved also where that led: the step that it is on, and the mark, if it is on one. */
export interface Answer {
  result: Result;
  at?: number;
  mark?: RangeMark;
}

const errors: Record<Result, string | null> = {
  done: null,
  unsupported: "op.unsupported",
  unknown: "op.unknown_affordance",
  bad_arguments: "op.bad_args",
  unknown_option: "op.unknown_option",
  no_effect: "op.no_effect",
  stale: "op.stale_context",
};

/** Further than anybody turns at once. What goes from day to day has to walk there. */
export const FAR = 1_000_000;

/** What is wrong with an operation, or null. It may come from outside, where nobody has checked its types. */
function wrongIn(operation: unknown): Result | null {
  if (typeof operation !== "object" || !operation) {
    return "bad_arguments";
  }
  const { op, value, at, delta, option, index, on } = operation as Record<string, unknown>;
  let fine = true;
  switch (op) {
    case "choose":
      fine = typeof option === "string";
      break;
    case "invoke":
    case "select":
      fine = option === undefined || typeof option === "string";
      break;
    case "set":
      fine = (value === undefined || typeof value === "boolean" || Number.isFinite(value)) && (at === undefined || Number.isSafeInteger(at)) && (option === undefined || typeof option === "string");
      break;
    case "nudge":
    case "move":
      fine = typeof delta === "number" && Number.isInteger(delta) && Math.abs(delta) <= FAR;
      break;
    case "focus":
      fine = index === undefined || Number.isSafeInteger(index);
      break;
    case "flip":
      fine = on === undefined || typeof on === "boolean"; // What is no switch says so. A switch refuses it without `on`
      break;
    case "blur":
    case "confirm":
      break;
    default:
      return "unsupported";
  }
  return fine ? null : "bad_arguments";
}

/** As xlinx names it, or null for "done". */
export const errorKey = (result: Result): string | null => errors[result];

/** "Living room" becomes living-room. */
export function makeId(label: string): string {
  let id = "";
  for (const letter of label) {
    const lower = letter >= "A" && letter <= "Z" ? letter.toLowerCase() : letter;
    if (/^[a-z0-9_-]$/.test(lower)) {
      id += lower;
    } else if (id !== "" && !id.endsWith("-")) {
      id += "-";
    }
    if (id.length === 48) {
      break;
    }
  }
  return id.replace(/-+$/, "");
}

const bytes = new TextEncoder();
/** An id that is made of several can get too long. Then it ends with a hash of all of it, as what makes two different is often at their end. */
export function fittedId(id: string): string {
  if (id.length <= 21) {
    return id; // Short enough whatever its letters are
  }
  const all = bytes.encode(id);
  if (all.length <= 64) {
    return id;
  }
  const hash = all.reduce((now, one) => Math.imul(now ^ one, 16777619) >>> 0, 2166136261); // FNV-1a
  let start = "";
  let room = 55;
  for (const letter of id) {
    room -= bytes.encode(letter).length;
    if (room < 0) {
      break; // Never half a letter
    }
    start += letter;
  }
  return `${start}-${hash.toString(16).padStart(8, "0")}`;
}

/**
 * An id for each row, and no id twice: its own, or one from its label, or its number. The second "Intro" is intro-2, so
 * that whoever chooses by an id gets the one that was meant.
 */
export function idsOf(count: number, row: (index: number) => { id?: string; label?: string }): string[] {
  const taken = new Set<string>();
  const next = new Map<string, number>();
  return Array.from({ length: Math.max(0, count) }, (_, i) => {
    const { id: own, label = "" } = row(i);
    const wanted = own || makeId(label) || `item-${i + 1}`;
    let id = wanted;
    for (let n = next.get(wanted) ?? 2; taken.has(id); n++) {
      id = `${wanted}-${n}`;
      next.set(wanted, n + 1);
    }
    taken.add(id);
    return id;
  });
}

/** As `idsOf`, for parts that have a name of their own where the app gives neither an id nor a label: `fader-1`. */
export const namedAs = (all: readonly { id?: string; label?: string }[], what: string): string[] => idsOf(all.length, (i) => ({ id: all[i]?.id || makeId(all[i]?.label ?? "") || `${what}-${i + 1}` }));

/** As many as a document takes of what one can be set to. */
export const MOST_CHOICES = 256;
/** The items an affordance has room for: those around the one that matters now. `sets`: of a choice others have all, or it is none. */
export function windowOf(count: number, now: number, item: (index: number) => Item, sets = false) {
  const all = sets && count <= MOST_CHOICES;
  const from = all ? 0 : Math.max(0, now - 50);
  const to = all ? count : Math.min(count, from + 101);
  const items: Item[] = [];
  for (let i = from; i < to; i++) {
    items.push(item(i));
  }
  return { items, itemsStart: from, focused: count ? now : -1, total: count };
}

/** Something open over the rest, such as a dialog. */
export interface Context {
  id: string;
  /** This appearance of it. */
  key: number;
  /** The affordance that opened it for its own use, or empty. */
  owner: string;
  /** Whether "back" closes it. */
  canLeave: boolean;
}

/** What the registry asks of whoever holds the components. */
export interface Offering {
  /** Of what is on top now, in order. */
  sources(): Source[];
  contexts(): Context[];
  /** Closes what is on top. */
  back(): boolean;
  /** What that is called. */
  backLabel(): string;
  /** What something is called that nobody gave a name, by what it is. */
  nameless(kind: Affordance["kind"]): string;
}

export interface Source {
  describe(): Affordance[];
  operate(id: string, operation: Operation): Result;
}

/**
 * A section of a page, such as "Filter". Only the document says it, as `groups` and `group`. On the page, for a screen reader and in list() a control keeps its
 * whole name, such as "Filter, Cutoff": whoever hears it there has nothing else to go by.
 */
export interface DocumentGroup {
  id: string;
  /** Empty: it is called by its id. */
  label: string;
  /** What is in it: the id of each, and what it is called there, without the section: `{ cutoff: "Cutoff" }`. Empty: as everywhere else. */
  has: Readonly<Record<string, string>>;
}

export interface DocumentOptions {
  /** The app's id. */
  app?: string;
  title?: string;
  version?: number;
  /** Makes the keys of contexts differ from those before a restart. */
  boot?: string;
  /** Marks the chosen items of lists with "on": true. xlinx's schema doesn't describe that yet, though it allows it. */
  chosen?: boolean;
  /** The sections of the page, in their order. One is left out while nothing that it has is there. */
  groups?: readonly DocumentGroup[];
}

export interface AffordanceState {
  enabled?: boolean;
  /** Left out for a toggle that nobody knows. */
  on?: boolean;
  /** Null: nobody knows it, and `at` neither. A text only of a reading. */
  value?: number | string | null;
  min?: number;
  max?: number;
  step?: number;
  steps?: number;
  at?: number | null;
  /** What it is put back to: a number, whether it is on, or the id of a choice. */
  default?: number | boolean | string;
  default_at?: number;
  /** Where a dial stops. */
  marks?: { value: number; at?: number; word?: string }[];
  says?: string;
  unit?: string;
  /** Whoever has a control with a place of its own has to reach the value first: a jump would do harm. */
  takes_hold?: "pickup";
  /** Of a choice: all that there is to choose from, and the id of the one that is set. */
  options?: { id: string; label: string }[];
  selected?: string | null;
  items?: { id: string; label: string; on?: boolean }[];
  items_start?: number;
  focused_index?: number | null;
  total?: number;
  more?: boolean;
}
export interface AffordanceDocument {
  v: 1;
  seq: number;
  title?: string;
  source: { kind: "app"; id: string; version?: number };
  contexts: { id: string; key: string; owner?: string; primary?: string; focused?: string | null }[];
  groups?: { id: string; label: string; context: string }[];
  affordances: {
    id: string;
    kind: Affordance["kind"];
    context: string;
    /** The section that it is in. */
    group?: string;
    /** The same on all that is one component. xlinx leaves out what it doesn't know: see `Affordance`. */
    together?: string;
    label?: string;
    emphasis?: "primary";
    choose_from?: string;
    /** A toggle or a range that is of the moment. */
    passing?: true;
    state: AffordanceState;
  }[];
}

const keyOf = (context: Context, boot = "") => `${context.id}#${boot ? `${boot}.` : ""}${context.key}`;

const finite = (value: number) => (Number.isFinite(value) ? tidy(value) : 0);

export class Registry {
  /** Rises with every change. */
  seq = 0;
  /** The action someone is choosing for. */
  entered = "";
  options: DocumentOptions = {};
  readonly #from: Offering;
  readonly #told = new Set<() => void>();
  /** What documents were made with, so that a key from one of them is known again. */
  readonly #boots = new Set<string>();
  #telling = false;
  #operating = 0;

  constructor(from: Offering) {
    this.#from = from;
  }

  /** What is offered now. What a dialog covers isn't. */
  list(): Affordance[] {
    const found = this.#from.sources().flatMap((source) => source.describe().map((one) => this.#named(one)));
    if (this.#canGoBack()) {
      found.push({ kind: "action", id: "back", label: this.#from.backLabel(), enabled: true });
    }
    return found;
  }

  /** Who hears of it has nothing else to go by than its label and its id. */
  #named(given: Affordance): Affordance {
    const one = isChoice(given) ? asChoice(given) : given;
    return {
      ...one,
      id: fittedId(one.id),
      label: one.label || this.#from.nameless(one.kind),
      ...(one.together === undefined ? {} : { together: fittedId(one.together) }),
      ...(one.kind === "action" && one.chooseFrom ? { chooseFrom: fittedId(one.chooseFrom) } : {}),
    };
  }

  #canGoBack(): boolean {
    const contexts = this.#from.contexts();
    return contexts.length > 1 && contexts.at(-1)?.canLeave === true;
  }

  /** Whether `key` is what the document says now for what this acts on. */
  #isNow(id: string, key: string): boolean {
    const contexts = this.contexts();
    const meant = [contexts.filter((context) => !context.owner).at(-1), id === "back" ? contexts.at(-1) : undefined];
    const boots = new Set([this.options.boot ?? "", ...this.#boots]);
    return meant.some((context) => context && [...boots].some((boot) => keyOf(context, boot) === key));
  }

  contexts(): Context[] {
    return this.#from.contexts().map((one) => ({ ...one, id: fittedId(one.id), owner: fittedId(one.owner) }));
  }

  /**
   * What somebody else wants done. `key` is that of the context which they saw, as the document says it: if another page
   * or dialog is there by now, the answer is "stale" and nothing changes. Leave it out only where nobody saw anything; `confirm`
   * is refused without it.
   */
  operate(id: string, operation: Operation, key?: string): Result {
    this.#operating++;
    try {
      return this.#operate(id, operation, key);
    } finally {
      this.#operating--;
    }
  }
  /** Something is done by another program now. */
  isOperating(): boolean {
    return this.#operating > 0;
  }
  #operate(id: string, operation: Operation, key?: string): Result {
    if (key !== undefined && !this.#isNow(id, key)) {
      return "stale";
    }
    // Without a key nobody can know what was seen, so that makes no sense, whatever it is sent to
    const wrong = wrongIn(operation) ?? (operation.op === "confirm" && key === undefined ? "bad_arguments" : null);
    const withStep = !wrong && operation.op === "set" && operation.at !== undefined; // Only a range with a scale has steps
    if (id === "back" && this.#canGoBack()) {
      // As every other action: what it can't do without comes first
      return wrong ?? (withStep ? "bad_arguments" : operation.op !== "invoke" ? "unsupported" : operation.option !== undefined ? "bad_arguments" : this.#from.back() ? "done" : "no_effect");
    }
    for (const source of this.#from.sources()) {
      const one = source.describe().find((own) => own.id === id || fittedId(own.id) === id);
      if (!one) {
        continue;
      }
      const named = fittedId(one.id);
      if (!wrong && operation.op === "blur") {
        if (this.entered === named) {
          this.entered = "";
          this.changed();
        }
        return "done";
      }
      if (!one.enabled) {
        return "no_effect";
      }
      if (wrong ?? (withStep && !(one.kind === "range" && one.steps))) {
        return wrong ?? "bad_arguments";
      }
      if ((operation.op === "nudge" || operation.op === "move") && operation.delta === 0) {
        return "no_effect";
      }
      if (one.kind === "action" && one.chooseFrom && operation.op === "focus") {
        this.entered = named;
        this.changed();
        return "done";
      }
      if ((operation.op === "confirm") !== (one.kind === "action" && one.confirm !== undefined)) {
        return "unsupported"; // Also an invoke: who sends that may not know what it does
      }
      if (operation.op === "choose" && !isChoice(one)) {
        return "unsupported";
      }
      if (this.entered === named) {
        this.entered = "";
        this.changed();
      }
      return source.operate(one.id, operation.op === "choose" ? { ...operation, op: "select" } : operation);
    }
    return typeof operation === "object" && operation ? "unknown" : "bad_arguments";
  }

  /**
   * As operate(), and says where a nudge or a set led on a range: the step, with a scale, and the mark that it is on now. So a dial somewhere
   * else can stop there by itself.
   */
  answer(id: string, operation: Operation, key?: string): Answer {
    const result = this.operate(id, operation, key);
    const moved = result === "done" && (operation.op === "nudge" || operation.op === "set");
    const one = moved ? this.list().find((other) => other.id === fittedId(id)) : undefined;
    if (one?.kind !== "range") {
      return { result };
    }
    const mark = one.marks?.find((other) => (one.at !== undefined ? other.at === one.at : Math.abs((other.value ?? Number.NaN) - (one.value ?? Number.NaN)) <= one.step * 1e-3));
    return { result, ...(typeof one.at === "number" ? { at: one.at } : {}), ...(mark ? { mark } : {}) };
  }

  /** Called soon after something changed, once for many changes together. Gives a function that ends it. */
  onChange(told: () => void): () => void {
    this.#told.add(told);
    return () => this.#told.delete(told);
  }

  /** For the stage and its components. */
  changed(): void {
    this.seq++;
    if (!this.#telling) {
      this.#telling = true;
      queueMicrotask(() => {
        this.#telling = false;
        for (const told of [...this.#told]) {
          told();
        }
      });
    }
  }

  /**
   * An xlinx affordance document (protocol/schemas/affordances.schema.json). It says one thing more than the documents in the catalogue's pages: what something is a
   * part of, which they have beside it.
   */
  document(given: DocumentOptions = {}): AffordanceDocument {
    const options = { ...this.options, ...given };
    if (options.boot) {
      this.#boots.add(options.boot);
    }
    const all = this.list();
    const contexts = this.contexts();
    const top = contexts.filter((context) => !context.owner).at(-1)?.id ?? "main";
    const leads = (one: Affordance) => (one.kind === "action" || one.kind === "toggle") && one.primary === true;
    const primary = all.find(leads);
    const choosing = all.find((one) => one.id === this.entered);
    const wanted = choosing?.kind === "action" ? choosing.chooseFrom : undefined;
    const sections = new Map((options.groups ?? []).flatMap(({ id, has }) => Object.entries(has).map(([one, label]) => [fittedId(one), { group: fittedId(id), ...(label ? { label } : {}) }] as const)));
    const there = new Set(all.map((one) => sections.get(one.id)?.group));
    const groups = (options.groups ?? []).map(({ id, label }) => ({ id: fittedId(id), label: label || fittedId(id), context: top })).filter(({ id }) => there.has(id));
    const forChoosing = new Set(all.map((one) => (one.kind === "action" ? one.chooseFrom : undefined)));
    return {
      v: 1,
      seq: this.seq,
      ...(options.title ? { title: options.title } : {}),
      source: { kind: "app", id: options.app ?? "", ...(options.version ? { version: options.version } : {}) },
      contexts: contexts.map((context) => ({
        id: context.id,
        key: keyOf(context, options.boot),
        ...(context.owner ? { owner: context.owner } : {}),
        ...(context.id === top ? { ...(primary ? { primary: primary.id } : {}), focused: choosing?.id ?? null } : {}),
      })),
      ...(groups.length ? { groups } : {}),
      affordances: all.map((one) => ({
        id: one.id,
        kind: one.kind,
        context: top,
        ...(one.together ? { together: one.together } : {}),
        ...(one.label ? { label: one.label } : {}),
        ...sections.get(one.id),
        ...(leads(one) ? { emphasis: "primary" as const } : {}),
        ...(one.kind === "action" && one.chooseFrom ? { choose_from: one.chooseFrom } : {}),
        ...((one.kind === "toggle" || one.kind === "range") && one.passing ? { passing: true as const } : {}),
        state: stateOf(one, one.id === wanted || !forChoosing.has(one.id), options.chosen ?? false),
      })),
    };
  }

  /** So that JSON.stringify(registry) is the document. */
  toJSON(): AffordanceDocument {
    return this.document();
  }
}

/** Which one is set, where all of them are there to be said. */
const isChoice = (one: Affordance): one is ListAffordance => one.kind === "list" && one.sets === true && one.total > 0 && one.items.length === one.total && one.total <= MOST_CHOICES;
function asChoice({ sets: _, default: standard, ...one }: ListAffordance): ChoiceAffordance {
  return { ...one, kind: "choice", selected: one.items.find((item) => item.chosen)?.id ?? null, ...(one.items.some((item) => item.id === standard) ? { default: standard } : {}) };
}
/** As many as a document takes. */
const MOST_MARKS = 16;

function stateOf(one: Affordance, entered: boolean, chosen: boolean): AffordanceState {
  const disabled = one.enabled ? {} : { enabled: false };
  switch (one.kind) {
    case "action":
      return { enabled: one.enabled };
    case "toggle":
      return { ...(one.on === null ? {} : { on: one.on }), ...(one.default === undefined ? {} : { default: one.default }), ...disabled };
    case "range":
      return {
        value: one.value === null ? null : finite(one.value),
        min: finite(one.min),
        max: finite(one.max),
        ...(one.steps === undefined ? { step: finite(one.step > 0 ? one.step : 1) } : { steps: one.steps, at: one.value === null ? null : (one.at ?? 0) }),
        ...(one.default === undefined ? {} : { default: finite(one.default), ...(one.defaultAt === undefined ? {} : { default_at: one.defaultAt }) }),
        ...(one.marks?.length
          ? { marks: one.marks.slice(0, MOST_MARKS).map(({ value, at, word }, i) => ({ value: finite(value ?? one.markValues?.[i] ?? 0), ...(at === undefined ? {} : { at }), ...(word ? { word } : {}) })) }
          : {}),
        ...(one.says === undefined ? {} : { says: one.says }),
        ...(one.unit ? { unit: one.unit } : {}),
        ...(one.mustReach ? { takes_hold: "pickup" as const } : {}),
        ...disabled,
      };
    case "reading":
      return { value: typeof one.value === "number" ? finite(one.value) : one.value, ...(one.unit ? { unit: one.unit } : {}) };
    case "choice":
      return { options: one.items.map(({ id, label }) => ({ id, label: label || id })), selected: one.selected, ...(one.default === undefined ? {} : { default: one.default }), ...disabled };
    case "list": {
      const items = entered ? one.items : [];
      const start = entered ? one.itemsStart : 0;
      return {
        items: items.map((item) => ({ id: item.id, label: item.label, ...(chosen && item.chosen ? { on: true } : {}) })),
        items_start: start,
        focused_index: entered && one.focused >= 0 ? one.focused : null,
        total: one.total,
        more: start + items.length < one.total,
        ...disabled,
      };
    }
  }
}
