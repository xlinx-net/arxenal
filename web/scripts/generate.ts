// Writes src/generated from the catalogue: node scripts/generate.ts
// What a component is called, what it takes and what an app can call is only written there, never here by hand.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
// Only types: what it does is imported further down, as that itself needs a file that this writes
import type { Skin } from "../src/core/theme.ts";
import { folder } from "./where.ts";

export interface Field {
  name: string;
  type: string;
  summary?: string;
  default?: unknown;
  required?: boolean;
  /** It can be null, which is not known, or not said. */
  nullable?: boolean;
  /** False: null in an agent's data is no null here, but that nobody has filled it in. */
  null_for_agents?: boolean;
  /** A number that can be none as well, which is the empty text. */
  can_be_none?: boolean;
  /** Of a list of numbers: each of them can be null, which is a hole. */
  holes?: boolean;
  values?: string[];
  fields?: Field[];
  /** What the things in a list are called. */
  record?: string;
  args?: Field[];
  returns?: string;
  of?: string;
  /** False: an agent can't say it, so A2UI's catalog hasn't got it. */
  agents?: false;
  /** What can be given in place of a function. */
  as_data?: { name: string; type?: string; summary: string };
}
interface Method {
  name: string;
  summary: string;
  args: Field[];
  returns?: string;
  /** Of what it gives, too. */
  nullable?: boolean;
  can_be_none?: boolean;
  /** Of what it gives: the fields of a record, and the values of an enum. */
  fields?: Field[];
  values?: string[];
}
/** One of the app's components as the pages, cases and operations have it. */
export type Entry = { component: string; children?: Entry[]; pages?: { label: string; children?: Entry[] }[] } & Record<string, unknown>;
export type Group = "control" | "value" | "field" | "sensor" | "range" | "parts";
export interface Component {
  name: string;
  group: string;
  summary: string;
  is: string | string[];
  /** The round in which it came. */
  since?: number;
  dial: { stops: number | "per item" | "per item but the last" | "per letter"; holds: boolean; note?: string; entry?: Entry; counted?: { entry: Entry; stops: number }[] };
  /** It lies over other things. */
  over: boolean;
  /** Which of the common options it has too. */
  also?: Group[];
  options: Field[];
  methods: Method[];
  parts?: Parts[];
  operations: Operations[];
}
/** What one of its affordances answers, by what it is given. */
export interface Operations {
  of: string;
  kind: string;
  when?: Record<string, unknown>;
  /** The component that was asked. */
  entry: Entry;
  /** The answers, by the operation and by what it was given. */
  takes: Record<string, Record<string, string>>;
  /** Exactly what it was given. `from`: it was set to that first. */
  tried: Record<string, Record<string, Record<string, unknown>>>;
}
interface Part {
  label: string;
  /** Which word its label is, and what goes into that. */
  word: string;
  with?: Record<string, string | { word: string }>;
  characters?: string;
  min?: number;
  max?: number;
  choices?: string[];
}
export interface Parts {
  when?: Record<string, unknown>;
  each: Part[];
}

const read = (name: string): unknown => JSON.parse(readFileSync(join(folder, name), "utf8"));
export interface Catalogue {
  /** Which round it is. */
  v: number;
  common_options: Record<Group, Field[]>;
  common_methods: Method[];
  value_methods: Method[];
  field_methods: Method[];
  sensor_methods: Method[];
  range_methods: Method[];
  components: Component[];
}
export const catalogue = read("components.json") as Catalogue;
export const skins = (read("skins.json") as { skins: Skin[] }).skins;

export const camel = (name: string) => name.replace(/_(\w)/g, (_, letter: string) => letter.toUpperCase());
/**
 * What an option is called here. `defaultValue` is where a value starts, as with every input in React, so what a range is put back to has
 * another name.
 */
export const prop = (name: string) => (name === "default_value" ? "resetTo" : camel(name));
export const pascal = (name: string) => camel(`_${name}`);

const enums: Record<string, string[]> = {
  Tone: ["primary", "neutral", "success", "warning", "danger"],
  Variant: ["solid", "soft", "outline", "ghost"],
  Size: ["small", "medium", "large"],
  Align: ["left", "center", "right"],
};
const enumOf = (values: string[] = []) =>
  Object.entries(enums).find(([, known]) => known.join() === values.join())?.[0] ?? values.map((one) => JSON.stringify(one)).join(" | ");

// The records, by their fields: segmented, radio, tabs, select and breadcrumb all have the same choices
const records = new Map<string, { name: string; fields: Field[] }>();
const names: Record<string, string> = {
  "id,label,icon": "Choice",
  "id,label,detail,icon,tone,chosen": "ListItem",
  "label,icon,tone,on_press,id": "MenuItem",
  "label,tone,on_press,id": "DialogButton",
  "to,tone": "Band",
  "title,detail,time,tone,done": "Moment",
  "valid,why,id": "Verdict",
  "color,name": "Swatch",
  "label,value:float,id": "Point",
  "label,value:string,id": "KeyValue",
  "text,tone,variant": "BadgeItem",
  "id,label,parent,icon,detail": "TreeNode",
  "id,label": "TransferItem",
  "label,id,factor,offset,step": "Unit",
  "version,size,mask,dots": "QrDots",
  "at,rgba": "GradientStop",
  "from,to,word,tone": "Zone",
  "at,value:float": "Sample",
  "at,label": "TankMark",
  "value,text": "ValueText",
  "ids,before,after": "RollEdit",
  "id,x,y,pressure,speed": "Finger",
  "finger,note,channel,velocity,bend,slide,pressure,lift": "MpeNote",
  "finger,on,note,x,y,pressure,speed": "SurfaceTouch",
};
/** Those that the catalogue names itself. A method has the same fields as the option, and doesn't repeat the name. */
const named = new Map<string, string>();
const keyOf = (fields: Field[] = []) => fields.map((field) => (field.name === "value" ? `value:${field.type}` : field.name)).join(); // A value is a number or a text
for (const { options } of catalogue.components) {
  for (const { fields, record } of options) {
    if (fields && record && !named.has(keyOf(fields))) {
      named.set(keyOf(fields), pascal(record));
    }
  }
}
for (const { fields, record } of Object.values(catalogue.common_options).flat()) {
  if (fields && record) {
    named.set(keyOf(fields), pascal(record));
  }
}
/** Those that an app is only told: everything is in them. */
const toldWhole = new Set(["RollEdit", "MpeNote", "SurfaceTouch"]);
/** `of`: the option that has them. Parts of a whole have what the points of a chart have, and are something else. */
function recordOf(fields: Field[] = [], of = ""): string {
  const key = keyOf(fields);
  if (key === "id,words") {
    return "Reason";
  }
  const name = of === "shares" ? "Share" : (names[key] ?? names[key.replace("value:float,text", "value,text")] ?? named.get(key));
  if (!name) {
    throw new Error(`Give the record of ${key} a name in scripts/generate.ts`);
  }
  records.set(name, records.get(name) ?? { name, fields });
  return name;
}

/** An app's own words for a value: what is asked for them, or a list of them. */
const areWords = ({ fields = [], returns }: Field): boolean => returns === "string" && fields.map((one) => one.name).join() === "value,text";

function typeOf(field: Field): string {
  const simple: Record<string, string> = {
    string: "string",
    bool: "boolean",
    int: "number",
    float: "number",
    width: "Width",
    icon: "Icon | null",
    picture: "string | null",
    color: "string",
    date: "string",
    component: "About",
    container: "HTMLElement | null",
    stage: "StageCore",
    scale: "RangeScale",
    record: field.fields ? recordOf(field.fields, field.name) : "never",
  };
  if (field.name === "says" && field.type === "list<record>" && field.nullable) {
    return "Says"; // What a method is given for it
  }
  const list = /^list<(.+)>$/.exec(field.type)?.[1];
  if (list) {
    const one = typeOf({ ...field, type: list, ...(field.holes ? { nullable: true } : {}) });
    return `${one.includes("|") ? `(${one})` : one}[]${field.default === null ? " | null" : ""}`;
  }
  if (field.type === "enum") {
    return enumOf(field.values) + (field.nullable ? " | null" : "");
  }
  if (field.type === "options") {
    return `${pascal(field.of ?? "")}Options`;
  }
  if (field.type === "callback") {
    if (areWords(field)) {
      recordOf(field.fields);
      return "Says"; // Of one part, or of all: the same function or data everywhere
    }
    const data = field.as_data?.name === field.name ? `${typeOf({ ...field, default: undefined, type: field.as_data.type ?? `list<${field.args?.[0]?.type}>` })} | ` : "";
    // Last comes who did it, but only where something is told, so that what takes nothing is still called with nothing
    const by = field.args?.length && !field.returns && field.name.startsWith("on_") ? ", by: By" : "";
    return `${data}((${argsOf(field.args)}${by}) => ${field.returns ? typeOf({ ...field, default: undefined, type: field.returns }) : "void"}) | null`;
  }
  const type = simple[field.type];
  if (!type) {
    throw new Error(`No type for ${field.type}`);
  }
  const one = field.can_be_none ? `${type} | ""` : type;
  return (field.nullable || (field.default === null && type === "number")) && !type.endsWith("null") ? `${one} | null` : one;
}

const argsOf = (args: Field[] = []) => args.map((one) => `${camel(one.name)}${"default" in one ? "?" : ""}: ${typeOf(one)}`).join(", ");

/**
 * What a person changes too. On the web `value` is what the app says it is, and `defaultValue` is where it starts if the
 * app leaves it at that. A list's `focused` isn't here, as nobody tells an app where a list was turned to.
 */
const held: Record<string, string[]> = {
  segmented: ["chosen"],
  toggle: ["on"],
  checkbox: ["on"],
  radio: ["chosen"],
  chip: ["on"],
  slider: ["value"],
  fader: ["value"],
  cell: ["on", "amount"],
  cell_grid: ["cells"],
  envelope: ["stages"],
  waveform: ["start", "end", "loop_from", "loop_to"],
  keys: ["octave"],
  step_sequencer: ["on", "length"],
  piano_roll: ["notes", "selected", "zoom", "view", "zoom_notes", "view_notes"],
  mpe_keys: ["octave"],
  xy_field: ["targets", "x", "y"],
  xyz_surface: ["mode", "faders"],
  card_hand: ["picked"],
  scale_chooser: ["root", "mode"],
  mixer_strip: ["level", "pan", "mute", "solo", "arm"],
  note_field: ["value"],
  range_slider: ["low", "high"],
  dial: ["value"],
  number: ["value"],
  rating: ["value"],
  row: ["on"],
  tabs: ["chosen"],
  carousel: ["chosen"],
  wheel: ["chosen"],
  select: ["chosen"],
  accordion: ["open"],
  time_picker: ["hour", "minute", "second"],
  color_picker: ["hue", "saturation", "light", "alpha"],
  calendar: ["date"],
  ipv4_field: ["value"],
  ipv6_field: ["value"],
  prefix_field: ["value"],
  mask_field: ["value"],
  cidr_field: ["value"],
  port_field: ["value"],
  mac_field: ["value"],
  host_field: ["value"],
  color_field: ["value"],
  alpha_slider: ["value"],
  channels: ["value"],
  swatches: ["value"],
  color_well: ["value"],
  line_chart: ["point"],
  bar_chart: ["point"],
  tree: ["open", "chosen"],
  transfer_list: ["chosen"],
  tag_field: ["tags"],
  combo_box: ["chosen"],
  stepper: ["value", "unit"],
  date_field: ["value"],
  date_range: ["value"],
  duration_field: ["value"],
  time_field: ["value"],
  unseen_field: ["entered", "value"],
  gradient_field: ["value"],
  text_field: ["value"],
  secret_field: ["value"],
  search_field: ["value"],
  code_field: ["value"],
  hex_field: ["value"],
  weekdays: ["days"],
  date_picker: ["value"],
  altimeter: ["reference"],
  pad: ["x", "y"],
  reorder_list: ["items"],
  pager: ["page"],
  bottom_bar: ["chosen"],
  transport: ["playing", "record", "loop", "metronome", "tempo", "loop_from", "loop_to"],
  now_playing: ["at"],
};
const startOf = (name: string) => camel(`default_${name}`);

/** What an app can call is written as it is here, also where another summary names it. */
const doc = (text: string | undefined, indent = "") => (text ? `${indent}/** ${text.replace(/\b[a-z]+(?:_[a-z]+)+(?=\()/g, camel).replaceAll("default_value", prop("default_value"))} */\n` : "");
/** Its options, and the data that it takes in place of a function where that has a name of its own. */
export const optionsOf = (component: Component): Field[] =>
  component.options.flatMap((given) => {
    // A callback that tells records tells those of the option with that name
    const option = given.args ? { ...given, args: given.args.map((arg) => ({ ...component.options.find((other) => other.name === arg.name && /record/.test(arg.type)), ...arg, summary: arg.summary, default: undefined, required: true })) } : given;
    for (const arg of option.args ?? []) {
      delete arg.default;
    }
    const data = option.as_data;
    if (!data || component.options.some((other) => other.name === data.name)) {
      return [option];
    }
    const { args: _, as_data: __, ...rest } = option;
    return [option, { ...rest, name: data.name, type: option.args?.length ? `list<${option.returns}>` : (option.returns ?? ""), summary: data.summary, default: null }];
  });
const member = (field: Field) => `${doc(field.summary, "  ")}  ${prop(field.name)}${field.required ? "" : "?"}: ${typeOf(field)};\n`;
/** An option, and what it starts with where a person changes it too. */
function optionOf(component: string, option: Field): string {
  if (!held[component]?.includes(option.name)) {
    return member(option);
  }
  const now = (option.summary ?? "").replace(/^(The \w+(?: and prefix)?|What) it starts with/, (_, what: string) => (what === "What" ? "What is in it" : what)).replace(" at first", "");
  const summary = `${now} While it is given it is so: what a person changes stays only if the app draws that.`;
  const start = `What \`${camel(option.name)}\` is at first, for an app that leaves the rest to the component.`;
  return member({ ...option, summary }) + member({ ...option, name: startOf(option.name), summary: start });
}
function methodOf(component: string, method: Method): string {
  const options = catalogue.components.find((other) => other.name === component)?.options ?? [];
  const optionOf = (name: string) => options.find((other) => other.name === name);
  const returns = (): string => {
    const { returns: type, fields, values } = method;
    switch (type) {
      case undefined:
        return "void";
      case "list<record>":
        return `Required<${recordOf(fields)}>[]`;
      case "record":
        return `${recordOf(fields)} | null`;
      default:
        return typeOf({ name: "", type, values, nullable: method.nullable, can_be_none: method.can_be_none });
    }
  };
  const args = method.args.map((one) => (one.nullable && one.summary?.endsWith("Null: as it was.") ? { ...one, default: null } : one)).map((one) => (one.type === "callback" && !one.fields ? { ...optionOf(one.name), ...one } : one));
  const whole = component && method.name === "why_not" && !args.some((one) => "default" in one) ? args : args.map((one) => (method.name === "why_not" ? { ...one, default: "" } : one));
  return `${doc(method.summary, "  ")}  ${camel(method.name)}(${argsOf(whole)}): ${returns()};\n`;
}

/** What is asked before there is one, so it is a function of the package here and nothing that a ref has: src/react/fits.ts. */
export const beforeItIs: ReadonlySet<string> = new Set(["fits"]);
/** An age may be null as an option and says so there, though its methods only say it in words. */
const mayBeUnknown = (method: Method): Method => ({ ...method, nullable: method.returns === "int", args: method.args.map((one) => (one.type === "int" ? { ...one, nullable: true } : one)) });

const header = "// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.\n";

function options(): { types: string; defaults: string } {
  let types = "";
  let handles = "";
  let defaults = "";
  for (const component of catalogue.components) {
    const name = pascal(component.name);
    const said = component.also?.filter((one) => one !== "control") ?? [];
    const more = said.length ? ` extends ${said.map((one) => `${pascal(one)}Options`).join(", ")}` : "";
    const handle = said.filter((one) => one !== "parts").map((one) => `${pascal(one)}Handle`).join(", ") || "Handle";
    types += `${doc(component.summary)}export interface ${name}Options${more} {\n${optionsOf(component).map((one) => optionOf(component.name, one)).join("")}}\n\n`;
    const methods = component.methods.filter((one) => !beforeItIs.has(one.name));
    handles += methods.length
      ? `/** What an app can call on ${component.name}. */\nexport interface ${name}Handle extends ${handle} {\n${methods.map((one) => methodOf(component.name, one)).join("")}}\n\n`
      : `export type ${name}Handle = ${handle.replaceAll(", ", " & ")};\n\n`;
    const own = [...optionsOf(component).filter((one) => !one.required), ...said.flatMap((one) => catalogue.common_options[one])].map((one) => `    ${prop(one.name)}: ${JSON.stringify(one.default)},\n`);
    defaults += `export const ${component.name} = {\n${own.join("").replace(/^ {4}/gm, "  ")}} as const;\n`;
  }
  const range = catalogue.common_options.range.map(member).join(""); // It has records, too
  const parts = catalogue.common_options.parts.map(member).join("");
  const shapes = [...records.values()].map(({ name, fields }) => `export interface ${name} {\n${fields.map((one) => member(toldWhole.has(name) ? { ...one, required: true } : one)).join("")}}\n\n`).join("");
  const text = `${header}import type { About, Icon, Width } from "../core/types.ts";
import type { Says } from "../core/ranges.ts";
import type { Reason } from "../core/reasons.ts";
import type { By, StageCore } from "../core/stage.ts";
import type { RangeScale } from "../scales.ts";

${Object.entries(enums).map(([name, values]) => `export type ${name} = ${values.map((one) => JSON.stringify(one)).join(" | ")};\n`).join("")}
${shapes}/** What every control takes besides its own options. */
export interface ControlOptions {
${catalogue.common_options.control.map(member).join("")}}

/** What everything that a person sets to a value takes besides its own options, unless it is a field. */
export interface ValueOptions {
${catalogue.common_options.value.map(member).join("")}}

/** What every field takes besides its own options. */
export interface FieldOptions {
${catalogue.common_options.field.map(member).join("")}}

/** What everything that shows what a sensor says takes besides its own options. */
export interface SensorOptions {
${catalogue.common_options.sensor.map(member).join("")}}

/** What everything that is several controls together takes besides its own options. */
export interface PartsOptions {
${parts}}

/** What every range between two ends takes besides its own options: how its values lie, and which of them matter. */
export interface RangeOptions {
${range}}

${types}/** What an app can call on every component. */
export interface Handle {
${catalogue.common_methods.map((one) => methodOf("", one)).join("")}}

/** What an app can call on everything with a value. */
export interface ValueHandle extends Handle {
${catalogue.value_methods.map((one) => methodOf("", one)).join("")}}

/** What an app can call on every field. */
export interface FieldHandle extends Handle {
${catalogue.field_methods.map((one) => methodOf("", one)).join("")}}

/** What an app can call on everything that shows what a sensor says. */
export interface SensorHandle extends Handle {
${catalogue.sensor_methods.map((one) => methodOf("", mayBeUnknown(one))).join("")}}

/** What an app can call on every range between two ends. */
export interface RangeHandle extends Handle {
${catalogue.range_methods.map((one) => methodOf("", one)).join("")}}

${handles}`;
  return { types: text, defaults };
}

/** One by one and not in one object, so that a page only ships those of the components that it uses. */
const oneByOne = (what: string, all: string) => `${header}/** ${what} \`import * as\` keeps only what is named. */\n${all}`;
const defaultsText = () => oneByOne("What each component has where the app says nothing.", options().defaults);
const beginsText = () =>
  oneByOne(
    "The options that a person changes too, and the names of those for where they start.",
    Object.entries(begins())
      .map(([name, all]) => `export const ${name} = ${JSON.stringify(all)} as const;\n`)
      .join(""),
  );

function begins(): Record<string, Record<string, string>> {
  return Object.fromEntries(
    Object.entries(held).map(([component, names]) => {
      const options = catalogue.components.find((one) => one.name === component)?.options ?? [];
      const gone = names.filter((name) => !options.some((option) => option.name === name));
      if (gone.length) {
        throw new Error(`${component} has no ${gone.join(", ")} in the catalogue`);
      }
      return [component, Object.fromEntries(names.map((name) => [camel(name), startOf(name)]))];
    }),
  );
}

// --- Icons, sizes and words -----------------------------------------------------------------------------------------------

/** Lines through points, arcs and dots on a grid of 24 x 24. `wide`: it is drawn thick, to fill a shape. */
type Stroke = { line: [number, number][]; wide?: true } | { arc: number[]; wide?: true } | { dot: number[] };
const iconFile = read("icons.json") as { icons: Record<string, Stroke[]>; wide: number };
const { icons } = iconFile;
const iconsText = () => `${header}import type { Stroke } from "../core/types.ts";

export const icons = {
${Object.entries(icons).map(([name, strokes]) => `  ${name}: ${JSON.stringify(strokes)},\n`).join("")}} as const satisfies Record<string, readonly Stroke[]>;
`;

interface Screen {
  scale: number;
  control: Record<string, number>;
  icon: Record<string, number>;
  gap: number;
  pad: number;
  thumb: number;
  text: Record<string, number>;
}
/** The rule for tiny screens, in pixels. */
interface Tiny {
  below: number;
  row: { percent_of_the_shorter_side: number; least: number; most: number };
  control_is_row_and: Record<string, number>;
  icon: Record<string, number>;
  gap: number;
  pad: number;
  thumb: number;
  beside_column: number;
  words_gap: number;
  track_width: number;
  text: number;
  capitals: number;
  border: number;
  focus: { gap: number; width: number; width_held: number };
}
/** `tiny_and_capitals`: on a tiny screen it is that and as high as a capital letter, or a line of text. */
interface Size {
  pixels: number;
  tiny: number;
  tiny_and_capitals?: boolean;
}
const metrics = read("metrics.json") as {
  designed_for: number;
  screens: Screen[];
  focus: Record<string, number>;
  words_gap: number;
  rules: { round_column: number; signs: string };
  tiny: Tiny;
  parts: Record<string, Record<string, Size>>;
  dial: { turns_only: boolean; kinds: Record<string, boolean> };
};
const design = metrics.screens.find((one) => one.scale === 1);
if (!design) {
  throw new Error("metrics.json has no screen with a scale of 1");
}
const sizesText = () => {
  const { control, icon, gap, pad, thumb, text } = design;
  const { tiny, dial, parts } = metrics;
  const all = {
    designedFor: metrics.designed_for,
    control,
    icon,
    iconWide: iconFile.wide,
    gap,
    pad,
    thumb,
    text,
    wordsGap: metrics.words_gap,
    focus: metrics.focus,
    roundColumn: metrics.rules.round_column,
    signs: metrics.rules.signs,
    tiny: {
      below: tiny.below,
      row: { share: tiny.row.percent_of_the_shorter_side / 100, least: tiny.row.least, most: tiny.row.most },
      icon: tiny.icon,
      besideColumn: tiny.beside_column,
      // Those that need the height of a letter are in the stylesheet only
      parts: Object.fromEntries(
        Object.entries(parts).map(([name, sizes]) => [name, Object.fromEntries(Object.entries(sizes).flatMap(([part, size]) => (size.tiny_and_capitals ? [] : [[part, size.tiny]])))]),
      ),
    },
    parts: Object.fromEntries(Object.entries(parts).map(([name, sizes]) => [name, Object.fromEntries(Object.entries(sizes).map(([part, size]) => [part, size.pixels]))])),
  };
  return `${header}
/** In units: pixels on a screen whose shorter side has as many as it is designed for. Those in \`tiny\` are pixels. */
export const sizes = ${JSON.stringify(all, null, 2)} as const;

/** Whether a dial of this kind only turns, and can't be pressed. */
export const dialKinds = ${JSON.stringify(dial.kinds, null, 2)} as const;
/** The same if nobody says of which kind it is. */
export const dialTurnsOnly: boolean = ${dial.turns_only};
`;
};

const reasons = (read("cases/reasons.json") as { reasons: { id: string; words: string }[] }).reasons;
const reasonsText = () => `${header}
/** Why a value won't do, in English. */
export const reasonWords = ${JSON.stringify(Object.fromEntries(reasons.map((one) => [one.id, one.words])), null, 2)} as const;
`;

const wordFile = read("cases/words.json") as { words: { id: string; words: string; one?: string }[]; for_many: number };
const said = wordFile.words;
const wordsText = () => `${header}
/** Everything that the kit says itself, in English. {n} and the like are where values go. */
export const words = ${JSON.stringify(Object.fromEntries(said.map((word) => [word.id, word.one ? { one: word.one, other: word.words } : word.words])), null, 2)} as const;

/** What only the web says, from web-words.json beside the program that writes this. */
export const webWords = ${JSON.stringify(JSON.parse(readFileSync(join(import.meta.dirname, "web-words.json"), "utf8")), null, 2)} as const;

/** The number whose form stands for a count that isn't one, such as 2^64. */
export const forMany = ${wordFile.for_many};
`;

interface Zone {
  from: number;
  to: number;
  word?: string;
  tone?: string;
}
const measures = read("cases/measures.json") as { quantities: Record<string, object[]>; zones: Record<string, Zone[] | Record<string, Zone[]>> };
const measuresText = () => `${header}
/** What sensors measure, each in the units that it can be written in. What is handed in is in the first. */
export const quantities = ${JSON.stringify(measures.quantities, null, 2)} as const;

/** What a value counts as, by what shows it, where nobody says otherwise. The catalogue's README names whom each follows. */
export const zones = ${JSON.stringify(measures.zones, null, 2)} as const;
`;

const fieldParts = catalogue.components.filter((one) => one.parts && one.dial.stops !== "per letter");
const partsText = () => `${header}
/** What each part of a field is called, as a word and what goes into it, by what that depends on. */
export const parts = {
${fieldParts.map((one) => `  ${one.name}: ${JSON.stringify(one.parts?.map(({ when = {}, each }) => ({ when, words: each.map((part) => [part.word, part.with ?? {}]) })))},\n`).join("")}} as const;
`;

const skinIds = () => `${header}import type { Skin } from "../core/theme.ts";
${skins.map(({ id }) => `import { ${id} } from "./skins/${id}.ts";\n`).join("")}
export const skinIds = [${skins.map((skin) => JSON.stringify(skin.id)).join(", ")}] as const;
export type SkinId = (typeof skinIds)[number];
export const skins: Record<SkinId, Skin> = { ${skins.map(({ id }) => id).join(", ")} };
`;
/** What a part of a skin has to be, as core/load.ts reads it. */
type Shape = number | string | readonly string[] | { [names: string]: Shape };
/** These can be left out where nothing is drawn: the optional ones of the types in core/theme.ts. All others have to be there. */
const mayLack = /^(derived\.\w+\.(card|art|wheel|list\.window|avatar\.\w+|alert\.\w+|controls\.\w+\.\w+\.\w+)\.(fill|line|edge)|anywhere\.(toast\.line|switch\.\w+\.(fill|line)))$/;
/** All that a word can be, as the kit may know more than its six skins use. */
const skinSchema = (read("catalogue.schema.json") as { $defs: { skin: { properties: Record<"surface" | "track" | "thumb", { enum: string[] }> & { states: { properties: { focus: { enum: string[] } } } } } } }).$defs.skin.properties;
const choices: Record<string, readonly string[]> = { surface: skinSchema.surface.enum, track: skinSchema.track.enum, thumb: skinSchema.thumb.enum, "states.focus": skinSchema.states.properties.focus.enum };
function leafOf(some: readonly unknown[], path: string, none: boolean): Shape {
  const [first] = some;
  if (typeof first === "number") {
    return /percent|_mix|_opa|control_round/.test(path) ? 100 : path.startsWith("motion.") ? 65_535 : 255;
  }
  if (typeof first === "boolean") {
    return "yes";
  }
  if (path === "id" || path === "name") {
    return "text";
  }
  return choices[path] ?? (path === "anywhere.shade.color" ? "fill" : mayLack.test(path) ? "perhaps" : none ? "none" : "color");
}
function shapeOf(all: readonly unknown[], path: readonly string[] = []): Shape {
  const some = all.filter((one) => one !== null && one !== undefined);
  const first = some[0];
  if (Array.isArray(first)) {
    return `${Math.min(...some.map((one) => (one as unknown[]).length))}`;
  }
  if (typeof first !== "object" || !first) {
    return leafOf(some, path.join("."), all.includes(null));
  }
  const same = new Map<string, string[]>();
  for (const name of new Set(some.flatMap((one) => Object.keys(one as object)))) {
    const shape = JSON.stringify(shapeOf(some.map((one) => (one as Record<string, unknown>)[name]), [...path, name]));
    same.set(shape, [...(same.get(shape) ?? []), name]);
  }
  return Object.fromEntries([...[...same].map(([shape, names]) => [names.join(" "), JSON.parse(shape) as Shape]), ...(some.length < all.length ? [["?", 0]] : [])]);
}
const shapeText = () => `${header}
/**
 * What each skin has to have, for core/load.ts. A number: a whole one, up to that. "color", and "none" if it may be null, "perhaps" if it may be left out, "fill" if it may be that word. "11": a list of at least so many
 * colours. "yes": true or false. "text". A list: one of these words. Or its parts by their names, several in one key if they have the same, with "?" if all of it may be null.
 */
export const skinShape = ${JSON.stringify(shapeOf(skins))} as const;
`;

/** Each in a file of its own, for a page that only ships the one that it uses. */
const skinFiles = () =>
  Object.fromEntries(skins.map((skin) => [`skins/${skin.id}.ts`, `${header}import type { Skin } from "../../core/theme.ts";\n\nexport const ${skin.id}: Skin = ${JSON.stringify(skin, null, 2)};\n`]));

async function css(): Promise<Record<string, string>> {
  const { groundNames, skinProperties, toneParts, tones } = await import("../src/core/theme.ts");
  const block = (selector: string, all: Record<string, string>) =>
    `${selector} {\n${Object.entries(all).map(([name, value]) => `  ${name}: ${value};\n`).join("")}}\n`;
  const first = skins[0];
  if (!first || !design) {
    throw new Error("No skins");
  }
  const grounds = (letter: string) => Object.fromEntries(groundNames(first).map((name) => [`--arx-${name}`, `var(--arx-${letter}-${name})`]));
  const units = {
    ...Object.fromEntries(Object.entries(design.control).map(([size, value]) => [`control-${size}`, value])),
    ...Object.fromEntries(Object.entries(design.text).map(([name, size]) => [`text-${name}`, size])),
    gap: design.gap,
    pad: design.pad,
    thumb: design.thumb,
    "words-gap": metrics.words_gap,
    "focus-gap": metrics.focus.gap,
    "focus-width": metrics.focus.width,
    "focus-held": metrics.focus.width_held,
  };
  const { tiny } = metrics;
  const dashed = (name: string) => name.replaceAll("_", "-");
  const parts = Object.entries(metrics.parts).flatMap(([name, sizes]) => Object.entries(sizes).map(([part, size]) => [`--arx-size-${dashed(name)}-${dashed(part)}`, size] as const));
  const control = (more = 0) => `round(down, (var(--arx-tiny-row) ${more < 0 ? "-" : "+"} ${Math.abs(more)}px) * var(--arx-density) + 0.01px, 1px)`;
  const head = header.replace("// ", "/* ").replace("\n", " */\n");
  const base = [
    head,
    block(".arx-stage", {
      ...Object.fromEntries(Object.entries(units).map(([name, size]) => [`--arx-in-${name}`, String(size)])),
      "--arx-icon-wide": `${iconFile.wide}px`,
      ...Object.fromEntries(parts.map(([name, size]) => [name, size.pixels > 2 ? `round(${size.pixels} * var(--arx-u), 1px)` : `max(1px, round(${size.pixels} * var(--arx-u), 1px))`])),
    }),
    // In whole pixels. --arx-capitals is how high the capitals of its letters are
    block(".arx-stage[data-arx-tiny]", {
      "--arx-capitals": `${tiny.capitals}px`,
      ...Object.fromEntries(Object.entries(tiny.control_is_row_and).map(([size, more]) => [`--arx-${size}-control`, control(more)])),
      ...Object.fromEntries(Object.entries({ gap: tiny.gap, pad: tiny.pad, "words-gap": tiny.words_gap, line: tiny.border, "track-thick": tiny.track_width, thumb: tiny.thumb }).map(([name, size]) => [`--arx-${name}`, `${size}px`])),
      ...Object.fromEntries(Object.entries(tiny.icon).map(([size, pixels]) => [`--arx-icon-${size}`, `${pixels}px`])),
      "--arx-mark-gap": `${tiny.focus.gap}px`,
      "--arx-mark-width": `${tiny.focus.width}px`,
      "--arx-mark-held": `${tiny.focus.width_held}px`,
      ...Object.fromEntries(parts.map(([name, size]) => [name, size.tiny_and_capitals ? `calc(${size.tiny}px + var(--arx-capitals))` : `${size.tiny}px`])),
    }),
    block('[data-arx-ground="background"]', grounds("b")),
    block('[data-arx-ground="surface"]', grounds("s")),
    block('[data-arx-ground="raised"]', grounds("r")),
    ...tones.map((tone) => block(`[data-arx-tone="${tone}"]`, { ...Object.fromEntries(toneParts(first).map((part) => [`--tone-${part}`, `var(--arx-${tone}-${part})`])), "--tone-toast": `var(--arx-toast-${tone})` })),
  ].join("\n");
  return {
    "base.css": base,
    "skins.css": head + skins.map(({ id }) => `@import "./skins/${id}.css";\n`).join(""),
    ...Object.fromEntries(skins.map((skin) => [`skins/${skin.id}.css`, `${head}\n${block(`[data-arx-skin="${skin.id}"]`, skinProperties(skin))}`])),
  };
}

/** For the demo, so that only scripts/where.ts says which catalogue it is. */
const groupsText = () => `${header}
/** What belongs together, in the catalogue's order. Only the demo asks. */
export const groups = ${JSON.stringify(Object.fromEntries([...new Set(catalogue.components.map((one) => one.group))].map((group) => [group, catalogue.components.filter((one) => one.group === group).map((one) => one.name)])), null, 2)} as const;
`;

/** What an app tells of itself: which round it is made from, and how many items its lists may have. Read there, as a copy by hand is wrong after the next round. */
const shownAs = read("shown_as.json") as { components: Record<string, { kind: string; most?: number; none?: { since: number } }> };
const versionText = () => `${header}
/** Which round of the catalogue the kit is of. An app that tells others what it can draw says this number, and never one of its own. */
export const catalogueVersion = ${catalogue.v};

/** How many items or options one of these may be given, by the catalogue's names. One that isn't here has no end of its own. Whether the names of a choice fit says \`fits\`. */
export const mostItems = ${JSON.stringify(Object.fromEntries(Object.entries(shownAs.components).flatMap(([name, { most }]) => (most === undefined ? [] : [[name, most]]))), null, 2)} as const;

/** The components for a choice that can show that none is chosen, or that nobody knows which, and since which round. One for a choice that isn't here always shows one as chosen, as a wheel does. */
export const noneSince = ${JSON.stringify(Object.fromEntries(Object.entries(shownAs.components).flatMap(([name, { none }]) => (none ? [[name, none.since]] : []))), null, 2)} as const;
`;

/** A property of a component in A2UI's catalog: `key` there, and the option that it is here. What tools/a2ui.py of the catalogue makes a schema of, as data for `src/a2ui`. */
interface Property {
  key: string;
  option: string;
  type: string;
  required?: true;
  nullable?: true;
  canBeNone?: true;
  holes?: true;
  values?: string[];
  fields?: Property[];
  of?: string;
  /** What a callback is given, as the catalogue calls it. */
  args?: string[];
}
const propertyTypes: Record<string, string> = {
  string: "string", date: "string", color: "color", picture: "picture", bool: "bool", int: "whole", float: "number", width: "width", icon: "icon", component: "component", enum: "enum", scale: "scale", options: "options",
  "list<record>": "records", "list<enum>": "enums", "list<list<string>>": "rows", "list<float>": "numbers", "list<int>": "wholes", "list<string>": "strings",
};
function propertyOf(option: Field): Property[] {
  const more = { ...(option.required ? { required: true as const } : {}), ...(option.nullable && option.null_for_agents !== false ? { nullable: true as const } : {}), ...(option.can_be_none ? { canBeNone: true as const } : {}), ...(option.holes ? { holes: true as const } : {}), ...(option.values ? { values: option.values } : {}), ...(option.of ? { of: option.of } : {}) };
  if (option.type === "callback") {
    const { as_data: data, fields } = option;
    if (!option.returns) {
      return [{ key: camel(option.name), option: option.name, type: "action", ...more, args: (option.args ?? []).map((one) => one.name) }];
    }
    if (!data) {
      return []; // Only code can answer it. @checks stands for `validate`
    }
    const type = /^(int|float)$/.test(option.returns) ? "number" : fields && data.name !== "marked" ? "records" : "strings";
    return [{ key: camel(data.name), option: data.name, type, ...(type === "records" ? { fields: propertiesOf(fields ?? []) } : {}) }];
  }
  const type = propertyTypes[option.type];
  if (!type) {
    throw new Error(`A2UI has no property for ${option.type}`);
  }
  return [{ key: camel(option.name), option: option.name, type, ...more, ...(option.fields ? { fields: propertiesOf(option.fields) } : {}) }];
}
const propertiesOf = (options: readonly Field[]): Property[] => options.filter((one) => one.agents !== false).flatMap(propertyOf);
const renderer = JSON.parse(readFileSync(join(folder, "a2ui/renderer.json"), "utf8")) as Record<string, unknown>;
function a2uiText(): string {
  const groups = Object.entries(catalogue.common_options).map(([name, options]) => [name, propertiesOf(options)] as const);
  const components = catalogue.components.map((component) => {
    const all = [...component.options, ...(component.also ?? []).flatMap((group) => catalogue.common_options[group])];
    const counted = all.some((one) => one.as_data && one.fields) || component.options.some((one) => one.name === "items");
    const own = component.options.filter((one) => one.name !== "id" && !(one.name === "count" && counted));
    const taken = new Set<string>();
    const properties = propertiesOf(own).filter(({ key }) => !taken.has(key) && taken.add(key));
    const { children, over } = component as Component & { children: string };
    const more = { ...(component.also ? { also: component.also } : {}), ...(component.options.some((one) => one.name === "id") ? { hasId: true } : {}), ...(children === "none" ? {} : { children }), ...(over ? { over } : {}) };
    return `  ${component.name}: ${JSON.stringify({ ...more, properties })},\n`;
  });
  return `${header}/** What A2UI's catalog of these components has, as src/a2ui needs it. Only \`@xlinx/arxenal/a2ui\` ships it. */
export interface Property {
  readonly key: string;
  /** As the catalogue calls it. What A2UI's basic catalog has is only known by its key. */
  readonly option?: string;
  readonly type: string;
  readonly required?: boolean;
  readonly nullable?: boolean;
  /** A number that the empty text says there is none of. */
  readonly canBeNone?: boolean;
  readonly holes?: boolean;
  readonly values?: readonly string[];
  readonly fields?: readonly Property[];
  readonly of?: string;
  readonly args?: readonly string[];
  readonly least?: number;
}
export interface ComponentTable {
  readonly also?: readonly string[];
  readonly hasId?: boolean;
  readonly children?: string;
  readonly over?: boolean;
  readonly properties: readonly Property[];
}
export const groups: Readonly<Record<string, readonly Property[]>> = {
${groups.map(([name, properties]) => `  ${name}: ${JSON.stringify(properties)},\n`).join("")}};
export const components: Readonly<Record<string, ComponentTable>> = {
${components.join("")}};

export interface Write {
  readonly on: string;
  readonly puts?: Readonly<Record<string, string>>;
  readonly into?: string;
  readonly where?: Readonly<Record<string, string>>;
  readonly adds?: Readonly<Record<string, unknown>>;
  /** The records that the component has where the list says none. */
  readonly without?: readonly Readonly<Record<string, unknown>>[];
  readonly field_named_by?: string;
  readonly option_named_by?: string;
  readonly value?: string;
  readonly in_or_out?: { readonly option: string; readonly id: string; readonly in: string };
  readonly orders?: { readonly option: string; readonly ids: string };
  readonly only_if_said?: boolean;
}
${Object.entries(renderer).filter(([name]) => name !== "v").map(([name, value]) => {
    const type = { writes: ": Readonly<Record<string, readonly Write[]>>", basic: ": Readonly<Record<string, readonly Property[]>>", functions: ": Readonly<Record<string, readonly Property[]>>", icons: ": Readonly<Record<string, string>>", secret: ": Readonly<Record<string, string>>", closes: ": Readonly<Record<string, string>>", nobody_did: ": Readonly<Record<string, readonly string[]>>", keeps_to_itself: ": Readonly<Record<string, { readonly args: readonly string[]; readonly while?: string }>>", fills_the_screen: ": readonly string[]", icons_without_a_picture: ": readonly string[]", messages: ": Readonly<Record<string, readonly Property[]>>" }[name] ?? "";
    return `export const ${camel(name)}${type} = ${JSON.stringify(value, null, 1)}${type ? "" : ` as const${name === "pieces" ? " satisfies Readonly<Record<string, readonly Property[]>>" : ""}`};\n`;
  }).join("")}`;
}

/** What needs nothing that this writes. */
const plain = (): Record<string, string> => ({
  "options.ts": options().types,
  "defaults.ts": defaultsText(),
  "begins.ts": beginsText(),
  "icons.ts": iconsText(),
  "metrics.ts": sizesText(),
  "reasons.ts": reasonsText(),
  "words.ts": wordsText(),
  "measures.ts": measuresText(),
  "parts.ts": partsText(),
  "groups.ts": groupsText(),
  "version.ts": versionText(),
  "a2ui.ts": a2uiText(),
  "skins.ts": skinIds(),
  "skin-shape.ts": shapeText(),
  ...skinFiles(),
});
export const generate = async (): Promise<Record<string, string>> => ({ ...plain(), ...(await css()) });

if (import.meta.main) {
  mkdirSync(join(import.meta.dirname, "../src/generated/skins"), { recursive: true });
  const write = (all: Record<string, string>) => {
    for (const [name, text] of Object.entries(all)) {
      writeFileSync(join(import.meta.dirname, "../src/generated", name), text);
    }
  };
  write(plain()); // The rest reads the sizes from there
  write(await generate());
}
