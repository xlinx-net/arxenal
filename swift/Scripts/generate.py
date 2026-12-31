#!/usr/bin/env python3
"""Writes Sources/Arxenal/Generated, Sources/ArxenalMath/Generated, Sources/Arxenal/Resources and Sources/ArxenalA2UI/Resources from ../catalogue: the options of every component, its view, the factory, the
skins with all their colours, the sizes, the kinds of dials, which catalogue it is, the units and zones of what sensors measure, and all words that the kit says itself. In Translations it writes the same words as String Catalogs, for an app
to copy and translate.

    python3 Scripts/generate.py            # write
    python3 Scripts/generate.py --check    # only say whether something would change

What missing.json says is missing is left out. Needs nothing but Python. The files it writes are checked in, so a build needs neither this nor the catalogue.
"""
import json
import os
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
CATALOGUE = Path(os.environ.get("ARXENAL_CATALOGUE") or HERE.parent / "catalogue")
OUT = HERE / "Sources/Arxenal/Generated"
MATH = HERE / "Sources/ArxenalMath/Generated"
RESOURCES = HERE / "Sources/Arxenal/Resources"
A2UI = HERE / "Sources/ArxenalA2UI/Resources"
TRANSLATIONS = HERE / "Translations"
HEAD = "// Written by Scripts/generate.py from the catalogue. Change that and run it again, never this file.\n"

# Records that have a name of their own in the kit, by the component and option that has them
RECORDS = {
    ("segmented", "choices"): "Choice", ("radio", "choices"): "Choice", ("tabs", "choices"): "Choice",
    ("select", "choices"): "Choice", ("breadcrumb", "path"): "Choice", ("gauge", "bands"): "Band",
    ("timeline", "moments"): "Moment", ("list", "item"): "ListItem", ("radial", "items"): "ListItem",
    ("menu", "items"): "MenuItem", ("dialog", "buttons"): "DialogButton", ("swatches", "colors"): "Swatch",
    ("text_field", "validate"): "Verdict", ("secret_field", "validate"): "Verdict", ("unseen_field", "validate"): "Verdict",
    ("line_chart", "points"): "ChartPoint", ("line_chart", "series"): "ChartSeries", ("bar_chart", "points"): "ChartPoint", ("level_meter", "bands"): "Band", ("key_values", "rows"): "KeyValue",
    ("badge_row", "badges"): "BadgeOptions", ("tree", "nodes"): "TreeNode", ("transfer_list", "items"): "TransferItem", ("combo_box", "choices"): "Choice",
    ("stepper", "units"): "ArxUnit", ("donut", "shares"): "Share", ("usage_bar", "shares"): "Share",
}
# The same by what the catalogue calls such a thing, where it says so
BY_RECORD = {"choice": "Choice", "zone": "Zone", "sample": "Sample", "tank_mark": "TankMark", "band": "Band", "share": "Share", "mark": "RangeMark", "grid_cell": "GridCell",
             "envelope_stage": "EnvelopeStage", "sequencer_step": "SequencerStep", "roll_note": "RollNote", "clip": "Clip", "midi_event": "MIDIEvent", "lane_note": "LaneNote", "xy_target": "XyTarget",
             "surface_pad": "SurfacePad", "surface_fader": "SurfaceFader", "hand_card": "HandCard", "disabled_part": "DisabledPart", "part_name": "PartName"}
# What a callback is handed, or a list of that, by the component and the callback
RECORD_ARGS = {("piano_roll", "on_change"): "RollNote", ("piano_roll", "on_edit"): "RollEdit", **{("mpe_keys", name): "MPENote" for name in ("on_start", "on_move", "on_end")},
               **{("xyz_surface", name): "SurfaceTouch" for name in ("on_start", "on_move", "on_end")}}
# Those that are the options of a component as well
SHARED = {"BadgeOptions": "badge"}
RECORD_DOCS = {
    "Choice": "One of a few things to choose from.", "Band": "A part of a gauge's scale with a colour.",
    "Moment": "Something that happened, or is still to come.", "ListItem": "One item of a list or a radial menu.",
    "MenuItem": "One thing to do in a menu.", "DialogButton": "One answer of a dialog.",
    "Swatch": "One colour of a few.", "Verdict": "Whether a text will do, and if it won't, why.",
    "ChartPoint": "One value of a chart, and what it stands for.", "ChartSeries": "One of several lines of a chart.", "KeyValue": "A name, and what stands across from it.", "TreeNode": "One row of a tree.",
    "TransferItem": "One thing that can be in either of two lists.", "ArxUnit": "One of the units that a number can be shown in.",
    "Zone": "A part of a scale with a word and a colour. What is beyond all of them belongs to the nearest.", "Sample": "What a sensor said at some time.",
    "TankMark": "A line at the side of a vessel.", "Share": "One part of a whole.", "RangeMark": "A value of a range that matters.",
    "GridCell": "What one pad of a grid has.", "EnvelopeStage": "One stage of an envelope, such as its attack.", "SequencerStep": "What one step of a pattern has.",
    "RollNote": "One note of a piano roll.", "Clip": "One clip, by its track and its scene.", "MIDIEvent": "One message that came in by MIDI.",
    "LaneNote": "One note that comes down on the keys.", "XyTarget": "Something that an axis of a field can be for.", "SurfacePad": "One pad of a surface.",
    "SurfaceFader": "One fader of a surface.", "HandCard": "One card that somebody holds.", "RollEdit": "All that a hand did to notes until it let go of them.",
    "MPENote": "What one finger plays on keys that bend.", "SurfaceTouch": "One finger on a surface.",
    "DisabledPart": "One part of a component that can't be changed now, while its others can.",
    "PartName": "What an app calls one part of a component, in place of the kit's own word for it.",
}
ENUMS = {
    ("natural",): "ArxWidth", ("solid", "soft", "outline", "ghost"): "Variant",
    ("primary", "neutral", "success", "warning", "danger"): "Tone", ("small", "medium", "large"): "ArxSize",
    ("none", "chevron", "switch", "check"): "Trailing", ("line", "circle", "box"): "SkeletonShape",
    ("left", "center", "right"): "ArxAlign", ("ring", "square", "sliders"): "PickerLayout", ("any", "host", "private"): "AddressKind",
    ("v4", "v6"): "AddressFamily", ("rgb", "hsv", "hsl"): "ColorSpace", ("text", "email", "url", "number", "hex", "digits"): "KeyLayout",
    ("letters", "numbers", "signs"): "KeyPage", ("none", "up", "down"): "Trend", ("low", "medium", "quartile", "high"): "QRLevel",
    ("day_month_year", "month_day_year", "year_month_day"): "DateOrder",
    ("c", "f", "k"): "TemperatureUnit", ("hpa", "kpa", "inhg", "mmhg"): "PressureUnit", ("m", "cm", "ft", "in"): "LengthUnit", ("ms", "kmh", "mph", "kn"): "SpeedUnit",
    ("g", "kg", "oz", "lb"): "MassUnit", ("l", "m3", "gal", "impgal"): "VolumeUnit", ("wh", "kwh", "kj"): "EnergyUnit",
    ("acceleration", "rotation", "magnetism"): "AxesKind", ("co2", "voc", "particles"): "AirKind", ("lux", "uv"): "LightKind",
    ("voltage", "current", "power", "energy"): "PowerPart", ("unknown", "none", "two", "three"): "PlaceFix", ("decimal", "minutes", "seconds"): "PlaceForm",
    ("left", "right"): "DrawerSide", ("zero", "start", "none"): "FillFrom", ("none", "sine", "triangle", "saw", "saw_down", "square"): "WaveShape", ("c3", "c4"): "MiddleC",
    ("none", "c", "all"): "KeyNames", ("empty", "stopped", "queued", "playing", "recording"): "ClipState",
    ("none", "left", "right"): "LaneHand", ("waiting", "due", "hit", "missed"): "LaneState", ("pads", "faders", "drums", "free"): "SurfaceMode",
    ("pickup", "jump", "scaled"): "TakesHold",
    ("note_on", "note_off", "poly_pressure", "control", "program", "pressure", "bend", "clock", "start", "continue", "stop", "sysex", "other"): "MIDIEventKind",
}
PLAIN = {"string": "String", "bool": "Bool", "int": "Int", "float": "Double", "width": "ArxWidth", "icon": "ArxIcon?",
         "picture": "ArxPicture?", "color": "ArxRGB", "date": "ArxDate", "component": "Component",
         "list<string>": "[String]", "list<float>": "[Double]", "list<list<string>>": "[[String]]",
         "list<date>": "[ArxDate]", "list<int>": "[Int]", "scale": "RangeScale"}
READ = {"string": "string", "bool": "bool", "int": "int", "float": "number", "width": "width", "icon": "icon",
        "picture": "picture", "date": "date", "component": "component", "list<string>": "strings",
        "list<float>": "numbers", "list<list<string>>": "rows", "color": "color", "list<int>": "ints", "scale": "scale"}
# What a view can also take as a binding, and the arguments of the callback that say so
BINDINGS = {
    "segmented": ["chosen"], "toggle": ["on"], "checkbox": ["on"], "radio": ["chosen"], "chip": ["on"],
    "slider": ["value"], "range_slider": ["low", "high"], "dial": ["value"], "number": ["value"], "rating": ["value"],
    "row": ["on"], "tabs": ["chosen"], "carousel": ["chosen"], "wheel": ["chosen"], "select": ["chosen"], "accordion": ["open"],
    "time_picker": ["hour", "minute"], "calendar": ["date"], "transport": ["playing"], "now_playing": ["at"],
    **{name: ["value"] for name in ("ipv4_field", "ipv6_field", "prefix_field", "mask_field", "cidr_field", "port_field", "mac_field", "host_field", "color_field",
                                    "alpha_slider", "channels", "swatches", "color_well", "text_field", "secret_field", "search_field", "code_field", "hex_field",
                                    "date_field", "date_range", "time_field", "duration_field", "gradient_field", "unseen_field")},
    "line_chart": ["point"], "bar_chart": ["point"], "tree": ["chosen"], "transfer_list": ["chosen"], "tag_field": ["tags"], "combo_box": ["chosen"], "stepper": ["value", "unit"],
    "altimeter": ["reference"], "weekdays": ["days"], "date_picker": ["value"], "pad": ["x", "y"], "pager": ["page"], "bottom_bar": ["chosen"],
    "fader": ["value"], "cell": ["on", "amount"], "keys": ["octave"], "scale_chooser": ["root", "mode"], "mixer_strip": ["level"], "note_field": ["value"], "piano_roll": ["notes"],
    "mpe_keys": ["octave"], "xy_field": ["targets"], "xyz_surface": ["faders"], "card_hand": ["picked"],
    "cell_grid": ["cells"], "step_sequencer": ["on"], "envelope": ["stages"], "waveform": ["start", "end", "loop_from", "loop_to"],
}
# The same with more of them, for one that has values which only some have. They are bound to what is always there
MORE_BINDINGS = {"time_picker": ["hour", "minute", "second"]}
# What the app keeps if it gives it, and the component if it doesn't
KEPT = {**BINDINGS, "color_picker": ["hue", "light", "saturation", "alpha"], "now_playing": ["at", "transport"], "tree": ["chosen", "open"], "reorder_list": ["items"],
        "transport": ["playing", "record", "loop", "metronome", "tempo", "loop_from", "loop_to"], "mixer_strip": ["level", "pan", "mute", "solo", "arm"], "step_sequencer": ["on", "length"],
        "piano_roll": ["notes", "selected", "zoom", "view", "zoom_notes", "view_notes"], "xy_field": ["targets", "x", "y"], "xyz_surface": ["faders", "mode"], "time_picker": ["hour", "minute", "second"]}
# What the app always says, also where it leaves it out: a person's change of it is only a request
ALWAYS_KEPT = {"unseen_field": ["entered"]}
# Where each value has a callback of its own
EACH_TOLD = {("cell", "on"): "on_change", ("cell", "amount"): "on_amount"}
# The callback that says a value which on_change leaves out, and where among its arguments
ALSO_TOLD = {("time_picker", "second"): "on_time"}
# Callbacks that say only what of a value was changed. The component hands all of it to the binding itself, before the app hears of it
KEEPS = {"xy_field": "$0.kept = { targets.wrappedValue = $0 }", "xyz_surface": "$0.kept = { faders.wrappedValue = $0 }",
         "cell_grid": "$0.kept = { cells.wrappedValue = $0 }", "step_sequencer": "$0.kept = { on.wrappedValue = $0 }", "envelope": "$0.kept = { stages.wrappedValue = $0 }",
         "waveform": '$0.kept = { ["start": start, "end": end, "loop_from": loopFrom, "loop_to": loopTo][$0]?.wrappedValue = $1 }'}
TOLD = {"transport": "on_play", "now_playing": "on_seek", "altimeter": "on_reference", "keys": "on_octave", "mpe_keys": "on_octave", "card_hand": "on_pick", "mixer_strip": "on_level"}
# Options whose default is a word of the kit, so it is that of the app's language
WORDS = {("select", "hint"): "choose", ("search_field", "placeholder"): "search", ("combo_box", "hint"): "choose"}
# Dials that have another name here. `DialKind?` is what a view takes, where `.none` would be read as nobody said it
DIALS = {"none": "noDial"}
CONTAINERS = {"page", "card", "accordion", "carousel"}
OVERLAYS = {"dialog", "sheet", "popover", "chooser", "drawer", "toast", "hint"}
KEYWORDS = {"switch", "default", "in", "is", "as", "private", "continue"}
VARIANTS, TONES, STATES = ["solid", "soft", "outline", "ghost"], ["primary", "neutral", "success", "warning", "danger"], ["normal", "pressed", "disabled"]


def camel(name):
    first, *rest = name.split("_")
    return first + "".join(part.capitalize() for part in rest)


def pascal(name):
    return "".join(part.capitalize() for part in name.split("_"))


def quoted(text):
    return json.dumps(text, ensure_ascii=False)


def case(value):
    return f".`{value}`" if value in KEYWORDS else "." + camel(value)


def record_of(option, owner):
    """What the things in a list are called here."""
    return RECORDS.get(owner) or BY_RECORD[option["record"]]


# What stands for a value that can also be none, by its type, and the plain one that it is otherwise
MAYBE_NONE = {"int": ("FieldNumber", "Int", "number"), "date": ("FieldDate", "ArxDate", "day")}


def plain_type(kind):
    """The same for who can't have none."""
    for maybe, always, _ in MAYBE_NONE.values():
        kind = kind.replace(maybe, always)
    return kind


def arg_type(arg, owner):
    if arg["type"] in ("record", "list<record>"):
        kind = RECORD_ARGS[owner]
        kind = f"[{kind}]" if arg["type"] != "record" else kind
    else:
        kind = ENUMS[tuple(arg["values"])] if arg["type"] == "enum" else MAYBE_NONE[arg["type"]][0] if arg.get("can_be_none") else PLAIN[arg["type"]]
    return kind + "?" if arg.get("nullable") else kind


def told_type(option, owner):
    args = ", ".join(f"_ {camel(a['name'])}: {arg_type(a, owner)}" for a in option["args"])
    returns = {"record": RECORDS.get(owner), "string": "String", "bool": "Bool", "int": "Int", None: "Void"}[option.get("returns")]
    return f"(@MainActor ({args}) -> {returns})?"


def swift_type(option, owner):
    kind = option["type"]
    if option.get("holes"):             # Each of them can be not known
        return "[Double?]"
    if option.get("nullable"):          # Not known, which isn't 0
        return (ENUMS[tuple(option["values"])] if kind == "enum" else MAYBE_NONE[kind][0] if option.get("can_be_none") else PLAIN[kind]) + "?"
    if kind == "callback":
        return told_type(option, owner)
    if kind in ("enum", "list<enum>"):
        name = ENUMS[tuple(option["values"])]
        return f"[{name}]" if kind.startswith("list") else name
    if kind == "list<record>":
        return f"[{record_of(option, owner)}]"
    if kind == "options":
        return pascal(option["of"]) + "Options"
    if kind == "component" and not option.get("required"):
        return "Component?"
    return PLAIN[kind]


def default(option, owner=None):
    if option.get("required"):
        return None
    kind, value = option["type"], option["default"]
    if owner in WORDS:
        assert value == ENGLISH[WORDS[owner]], owner
        return "ArxWords." + camel(WORDS[owner])
    if value is None:
        return "nil"
    if kind == "string":
        return quoted(value)
    if kind == "bool":
        return "true" if value else "false"
    if kind in ("int", "float"):
        return json.dumps(value)
    if kind in ("enum", "width"):
        return case(value) if isinstance(value, str) else f".points({value})"
    if kind == "date":
        year, month, day = map(int, value.split("-"))
        day = f"ArxDate(year: {year}, month: {month}, day: {day})"
        return f".day({day})" if option.get("can_be_none") else day
    if kind == "color":
        return "0x" + value[1:]
    if kind == "scale":
        return None if value is None else case(value)
    if kind == "options":
        assert value == {}, option
        return ".init()"
    if kind == "list<record>" and value:
        assert value == ZONES[owner[0]], owner
        return f"Zone.{camel(owner[0])}"
    assert value == [], option
    return "[]"


def in_data(options):
    """The names that an option has in data, where some functions are the data themselves. Nothing for one that data can't have."""
    names, own = {}, {o["name"] for o in options}
    for option in options:
        name = option["name"]
        if option.get("returns"):
            other = option.get("as_data", {}).get("name")
            names[name] = other if other and (other == name or other not in own) else None
        else:
            names[name] = name
    return names


def reading(option, owner, named, items=None):
    """The expression that reads an option from data. `named` is what it is called there, and `items` what can be counted instead."""
    if option["name"] == "validate":
        return "from.aid.check"         # No data has it. Who makes a component from data may have an answer of its own
    if named is None:
        return "nil"
    kind, key = option["type"], quoted(named)
    fallback = default(option, owner)
    tail = f", or: {fallback}" if fallback is not None and fallback != "nil" else ""
    if kind == "callback":
        returns = option.get("returns")
        if returns == "record":
            return f"try from.item({key}) {{ try {RECORDS[owner]}(from: $0) }}"
        if returns == "bool":
            return f"try from.days({key})"
        if returns == "int":
            return f"try from.clock({key})"
        if returns == "string":
            return f"try from.says({key})"
        names = ", ".join(f"a{i}" for i in range(len(option["args"])))
        values = ", ".join(f"ArxValue({n})" for n in names.split(", ") if n)
        head = f"{names} in " if names else ""
        return f"if try from.isGiven({key}) {{ {{}} = {{ {head}from.send({key}, [{values}]) }} }} else {{ {{}} = nil }}"
    if option.get("holes"):
        return f"try from.holed({key}{tail})"
    if option.get("nullable"):
        if option.get("can_be_none"):
            return f"try from.isLeftOut({key}) ? {fallback} : from.{MAYBE_NONE[kind][2]}OrNone({key})"
        if kind == "enum":
            return f"try from.given({key}) ? from.choice({key}) : nil"
        if fallback != "nil":           # Left out isn't the same as null: that is not known
            return f"try from.given({key}) ? from.{READ[kind]}({key}) : from.isLeftOut({key}) ? {fallback} : nil"
        return f"try from.given({key}) ? from.{READ[kind]}({key}) : nil"
    if kind == "enum":
        tail = f", or: {ENUMS[tuple(option['values'])]}{fallback}" if fallback else ""      # .none could be Optional's
        return f"try from.choice({key}{tail})"
    if kind == "list<enum>":
        return f"try from.choices({key})"
    if kind == "list<record>":
        return f"try from.records({key}{tail}) {{ try {record_of(option, owner)}(from: $0) }}"
    if kind == "options":
        return f"try {pascal(option['of'])}Options(from: from.options({key}))"
    if kind == "component" and not option.get("required"):
        return f"try from.given({key}) ? from.component({key}) : nil"
    if named == "count" and items:
        return f"try from.count({key}, of: {quoted(items)})"
    return f"try from.{READ[kind]}({key}{tail})"


def struct(name, doc, options, owner_of, conforms, component=None):
    fields = [(camel(o["name"]), swift_type(o, owner_of(o)), default(o, owner_of(o)), o) for o in options]
    named = in_data(options)
    items = next((named[o["name"]] for o in options if o.get("as_data") and named[o["name"]] != o["name"]), None)
    out = [f"/// {doc}", f"public struct {name}: {conforms} {{"]
    if component:
        out.append(f"    public static let component = {quoted(component)}")
    for field, kind, _, option in fields:
        out += [f"    /// {option['summary']}", f"    public var {field}: {kind}"]
    out += ["", f"    /// {doc}", "    public init("]
    out.append(",\n".join(f"        {f}: {k}" + (f" = {d}" if d is not None else "") for f, k, d, _ in fields))
    out.append("    ) {")
    out += [f"        self.{f} = {f}" for f, *_ in fields]
    out += ["    }", "", "    /// Reads it from data. What isn't there has its default, and what isn't known is an error.",
            "    @MainActor public init(from: OptionReader) throws {",
            f"        try from.expect([{', '.join(quoted(n) for n in named.values() if n)}])"]
    for f, _, _, o in fields:
        read = reading(o, owner_of(o), named[o["name"]], items)
        name = f"self.{f}" if f == "from" else f        # As the reader is called that, too
        out.append("        " + (read.replace("{} =", f"{name} =") if read.startswith("if ") else f"{name} = {read}"))
    out += ["    }", "",
            "    /// Callbacks can't be compared: they are the same if both are there or both are not.",
            f"    public static func == (one: Self, other: Self) -> Bool {{"]
    compared = [f"(one.{f} == nil) == (other.{f} == nil)" if o["type"] == "callback"
                else f"one.{f} {'===' if o['type'] == 'component' else '=='} other.{f}"
                for f, _, _, o in fields]
    out += ["        " + "\n            && ".join(compared), "    }", "}", ""]
    return "\n".join(out)


def all_options(component):
    """Its own, and those of the catalogue that many have."""
    return component["options"] + [o for group in component.get("also", []) for o in COMMON[group]]


def conforms(component):
    also = component.get("also", [])
    empty = next((o for o in component["options"] if o["name"] == "allow_empty"), None)
    one = ("FieldOptions" if not empty else "EmptyByItselfOptions" if empty.get("nullable") else "MaybeEmptyOptions") if "field" in also else "ValueOptions" if "value" in also else "ControlOptions" if "control" in also else "ArxOptions"
    one = one if "sensor" not in also else "SensorOptions" if one == "ArxOptions" else "SensorOptions, " + one
    return one + ", PartsOptions" if "parts" in also else one


def options_file(components):
    out, seen = [HEAD, "import ArxenalMath\nimport SwiftUI\n"], set(SHARED)
    fields = {c["name"]: [(o["name"], o["type"], o.get("default")) for o in c["options"]] for c in components}
    for component in components:
        for option in all_options(component):
            owner = (component["name"], option["name"])
            record = RECORDS.get(owner) or BY_RECORD.get(option.get("record"))
            if record in SHARED:
                assert [(o["name"], o["type"], o.get("default")) for o in option["fields"]] == fields[SHARED[record]], owner
            if record and record not in seen:
                seen.add(record)
                out.append(struct(record, RECORD_DOCS[record], option["fields"], lambda o: None, "Equatable, Sendable"))
            for arg in option.get("args", []):
                record = RECORD_ARGS.get(owner)
                if arg["type"] in ("record", "list<record>") and record not in seen:
                    seen.add(record)
                    out.append(struct(record, RECORD_DOCS[record], arg["fields"], lambda o: None, "Equatable, Sendable"))
        out.append(struct(pascal(component["name"]) + "Options", component["summary"], all_options(component),
                          lambda o, c=component: (c["name"], o["name"]), conforms(component), component["name"]))
    return "\n".join(out)


def view(component):
    name = component["name"]
    arx, options, model = "Arx" + pascal(name), pascal(name) + "Options", pascal(name) + "Model"
    fields = [(camel(o["name"]), swift_type(o, (name, o["name"])), default(o, (name, o["name"])), o) for o in all_options(component)]
    holds = name in CONTAINERS
    out = [f"/// {component['summary']}", f"public struct {arx}{'<Content: View>' if holds else ''}: View {{",
           f"    private let given: Given<{options}>", f"    var configure: (@MainActor ({model}) -> Void)?"]
    kept = KEPT.get(name, [])
    if kept:
        out.append("    /// The options whose value the app keeps.\n    private let kept: Set<String>")
    if holds:
        out.append("    private let content: Content?")

    # A value that can be unknown, where leaving it out is something else. `nil` for it would be read as left out, so each has an initializer of its own
    unknown = [o["name"] for *_, o in fields if o["name"] in kept and o.get("nullable") and o.get("default") is not None]

    def may_omit(option, bound):
        return option["name"] in kept and option["name"] not in bound and option["name"] not in unknown and not option.get("required")

    # A number or a day that can also be none has two families of initializers: with plain ones, for who has always one, and with ``FieldNumber`` or ``FieldDate`` for who says `allowEmpty`. So nobody can allow none and not hear of it
    counts = any(o.get("can_be_none") for *_, o in fields)

    def init(bound=(), content=False, empty=False, whole=False, says=(), known=(), plain=False):
        """`says` are those of `unknown` that this one takes, and `known` those that it binds to a value that is always there. `plain`: with a number or a day where a ``FieldNumber`` or a ``FieldDate`` could be."""
        lines = [f"    /// {component['summary']}"]
        left = [n for n in unknown if n not in says and n not in bound]
        named = [f for f in fields if f[3]["name"] not in left and not (plain and f[3]["name"] == "allow_empty")] if not whole else []
        if plain:
            named = [(f, plain_type(k), d, o) for f, k, d, o in named]
        elif counts:
            named = [(f, k, None if o["name"] == "allow_empty" else d, o) for f, k, d, o in named]
        if whole:
            begins = " Its value is where it begins: from then on it is its own. If the app keeps it, use a binding." if kept else ""
            lines.append(f"    ///\n    /// - Parameter options: All of its options.{begins}")
        else:
            lines.append("    ///\n    /// - Parameters:")
            for f, k, d, o in named:
                own = " Given, it is so whatever a person does, until the app gives another." if o["name"] in says else ""
                if may_omit(o, bound):
                    own = " With `onPlay` in it, `playing` is so whatever a person does, until the app gives another." if o["type"] == "options" else (
                        f" Given, it is so whatever a person does, until the app gives another. Left out, it is the component's own, from {d.replace('ArxDate', '')} on.")
                lines.append(f"    ///   - {f}: {o['summary']}{own}")
            if content:
                lines.append("    ///   - content: What is put in it.")
        params = ["_ options: " + options] if whole else [
            f"{f}: Binding<{k.removesuffix('?') if o['name'] in known else k}>" if o["name"] in bound else
            f"{f}: {k}" if o["name"] in says else
            f"{f}: {k}? = nil" if may_omit(o, bound) else
            f"{f}: {k}" + (f" = {d}" if d is not None else "") for f, k, d, o in named]
        if content:
            params.append("@ViewBuilder content: () -> Content")
        where = " where Content == EmptyView" if empty else ""
        lines.append("    public init(\n        " + ",\n        ".join(params) + f"\n    ){where} {{")
        if whole:
            lines.append("        given = Given(options)")
            if kept:
                lines.append("        kept = []")
        else:
            given = []
            told = TOLD.get(name, "on_change")
            for f, k, d, o in named:
                kind = swift_type(o, (name, o["name"]))
                plainly = plain and plain_type(kind) != kind
                if plainly and o["type"] != "callback":
                    given.append(f"{f}: {MAYBE_NONE[o['type']][0]}({f}{'.wrappedValue' if o['name'] in bound else ''})")
                elif plainly:
                    names = [f"new{pascal(a['name'])}" for a in o["args"]]
                    new, always = next((n, MAYBE_NONE[a["type"]][2]) for n, a in zip(names, o["args"]) if a.get("can_be_none"))
                    if bound and o["name"] == told:
                        given.append(f"{f}: {{ {', '.join(names)} in\n                guard let {new} = {new}.{always} else {{ return }}\n                {camel(bound[0])}.wrappedValue = {new}\n                {f}?({', '.join(names)})\n            }}")
                    else:
                        given.append(f"{f}: {always}sOnly({f})")
                elif o["name"] in bound:
                    given.append(f"{f}: {f}.wrappedValue")
                elif may_omit(o, bound):
                    given.append(f"{f}: {f} ?? {d}")
                elif bound and o["name"] in [EACH_TOLD.get((name, b)) for b in bound]:
                    b = next(b for b in bound if EACH_TOLD.get((name, b)) == o["name"])
                    given.append(f"{f}: {{ new in\n                {camel(b)}.wrappedValue = new\n                {f}?(new)\n            }}")
                elif bound and o["name"] in [ALSO_TOLD.get((name, b)) for b in bound]:
                    names = [f"new{pascal(a['name'])}" for a in o["args"]]
                    sets = "\n".join(f"                {camel(a['name'])}.wrappedValue = {v}" for a, v in zip(o["args"], names) if ALSO_TOLD.get((name, a["name"])) == o["name"])
                    given.append(f"{f}: {{ {', '.join(names)} in\n{sets}\n                {f}?({', '.join(names)})\n            }}")
                elif bound and o["name"] == told and name not in KEEPS and (name, bound[0]) not in EACH_TOLD:
                    names = [f"new{pascal(a['name'])}" for a in o["args"]]
                    # What the app binds to a value that is always there hears nothing of one that nobody knows
                    sets = "\n".join(f"                if let {v} {{ {camel(b)}.wrappedValue = {v} }}" if b in known and a.get("nullable") else f"                {camel(b)}.wrappedValue = {v}"
                                     for b, v, a in zip(bound, names, o["args"]))
                    given.append(f"{f}: {{ {', '.join(names)} in\n{sets}\n                {f}?({', '.join(names)})\n            }}")
                else:
                    given.append(f"{f}: {f}")
            lines.append(f"        given = Given({options}(\n            " + ",\n            ".join(given) + "\n        ))")
            if kept:
                keeps = [quoted(k) if k in bound or k in says else f"{camel(k)} == nil ? nil : {quoted(k)}" for k in kept if k not in left] + [quoted(k) for k in ALWAYS_KEPT.get(name, [])]
                if any("nil" in one for one in keeps):
                    lines.append(f"        kept = Set([{', '.join(keeps)}].compactMap {{ $0 }})")
                else:
                    lines.append(f"        kept = [{', '.join(keeps)}]")
            if bound and name == "accordion":
                lines.append("        configure = { $0.closedByAnother = { open.wrappedValue = false } }")
            if bound and name in KEEPS:
                lines.append(f"        configure = {{ {KEEPS[name]} }}")
        if holds:
            lines.append("        self.content = " + ("content()" if content else "nil"))
        lines.append("    }\n")
        return "\n".join(lines)

    out.append("")
    variants = [()] + ([tuple(BINDINGS[name])] if name in BINDINGS else [])
    if holds:
        for bound in variants:
            out += [init(bound, content=True), init(bound, empty=True)]
        out.append(init(whole=True, empty=True))
        out.append(init(whole=True, content=True))
    else:
        for plain in [True, False] if counts else [False]:
            out += [init(bound, plain=plain) for bound in variants]
            if unknown:
                out += [init(says=unknown, plain=plain), init(tuple(BINDINGS[name]), known=unknown, plain=plain)]
        if name in MORE_BINDINGS:
            out.append(init(tuple(MORE_BINDINGS[name]), known=[b for b in MORE_BINDINGS[name] if b not in BINDINGS[name]]))
        out.append(init(whole=True))
    follows = "says: kept, " if kept else ""
    inside = "content.map { AnyView($0) }" if holds else "nil"
    out += ["    public var body: some View {",
            f"        ComponentHost(given, content: {inside}, {follows}configure: configure) {{ {model}($0) }}", "    }", "}", ""]
    return "\n".join(out)


def views_file(components):
    return "\n".join([HEAD, "import ArxenalMath\nimport SwiftUI\n"] + [view(c) for c in components if c["name"] not in OVERLAYS])


def factory_file(components):
    out = [HEAD, "extension Factory {", "    /// The names of all components it can make, as in the catalogue.",
           "    public static let names: [String] = ["]
    out += [f"        {quoted(c['name'])}," for c in components]
    out[-1] = out[-1].rstrip(",")
    holders = [c["name"] for c in components if c["children"] == "any"]
    out += ["    ]", "", "    /// Those that hold any others.", f"    static let holders: Set<String> = [{', '.join(map(quoted, holders))}]"]
    out += ["", "    static func model(_ name: String, _ from: OptionReader) throws -> Component? {", "        switch name {"]
    out += [f"        case {quoted(c['name'])}: {pascal(c['name'])}Model(try {pascal(c['name'])}Options(from: from))"
            for c in components if c["name"] not in OVERLAYS]
    out += ["        default: nil", "        }", "    }", "}", ""]
    return "\n".join(out)


def rgb(text):
    assert re.fullmatch(r"#[0-9A-F]{6}", text)
    return "0x" + text[1:]


def leaves(value, path=""):
    """Every colour in it, by where it is."""
    if isinstance(value, list):
        value = {str(at): one for at, one in enumerate(value)}
    if isinstance(value, dict):
        return {k: v for name, inner in value.items() for k, v in leaves(inner, f"{path}.{name}" if path else name).items()}
    return {path: value} if isinstance(value, str) and value.startswith("#") else {}


def ordered(all):
    """The names in all of these, each once, in the order of the file."""
    return list(dict.fromkeys(name for one in all for name in one))


def table(names, all):
    """The colours by these names for each of several, one after the other. Skin.read() takes them apart with the same names."""
    out = ["Skin.none" if name not in one else rgb(one[name]) for one in all for name in names]
    lines = [", ".join(out[i:i + 14]) for i in range(0, len(out), 14)]
    return "[\n        " + ",\n        ".join(lines) + "\n    ]"


GROUNDS = ("background", "surface", "raised")


def skins_file(skins):
    on = {s["id"]: [leaves(s["derived"][name]) for name in GROUNDS] for s in skins}
    own = {s["id"]: leaves(s["anywhere"]) for s in skins}
    names, others = ordered(g for all in on.values() for g in all), ordered(own.values())
    out = [HEAD, "extension Skin {", "    /// All skins of the kit.",
           "    public static let all: [Skin] = [" + ", ".join("." + s["id"] for s in skins) + "]", ""]
    for name, all in ("groundNames", names), ("anywhereNames", others):
        out += [f"    static let {name}: [String] = [", *(f"        {quoted(n)}," for n in all), "    ]", ""]
    for s in skins:
        c, st, m, any = s["colors"], s["states"], s["motion"], s["anywhere"]
        role = lambda r: f"Role(color: {rgb(c[r]['color'])}, on: {rgb(c[r]['on'])})"
        flag = lambda b: "true" if b else "false"
        shade = glow = thumb = shine = "nil"
        if any["shade"]:
            d = any["shade"]
            shade = f"Shade(color: {'nil' if d['color'] == 'fill' else rgb(d['color'])}, percent: {d['percent']}, width: {d['width']}, down: {d['down']})"
        if any["focus_glow"]:
            d = any["focus_glow"]
            glow = "FocusGlow(" + ", ".join(f"{camel(k)}: {rgb(v) if k == 'color' else v}" for k, v in d.items()) + ")"
        if any["thumb_shade"]:
            d = any["thumb_shade"]
            thumb = f"ThumbShade(color: {rgb(d['color'])}, percent: {d['percent']}, down: {d['down']})"
        if any["tab_shine"]:
            shine = f"TabShine(percent: {any['tab_shine']['percent']}, height: {any['tab_shine']['height']})"
        out += [f"    /// The skin called {s['name']}.", f"    public static let {s['id']} = Skin(",
                f"        id: {quoted(s['id'])}, name: {quoted(s['name'])},", "        colors: Colors("]
        out += [f"            {r}: {role(r)}," for r in ("background", "surface", "raised", "primary", "success", "warning", "danger")]
        out += [f"            muted: {rgb(c['muted'])}, outline: {rgb(c['outline'])}, focus: {rgb(c['focus'])}, trackEmpty: {rgb(s['track_empty'])}", "        ),",
                f"        grounds: read({s['id']}Colors, groundNames).map {{ Ground($0) }}, anywhere: Anywhere(read({s['id']}Anywhere, anywhereNames)[0], scrimPercent: {any['scrim']['percent']}, shade: {shade},",
                f"            focusGlow: {glow}, thumbShade: {thumb}, tabShine: {shine}),",
                f"        surface: .{s['surface']}, track: .{s['track']}, thumb: .{s['thumb']},",
                f"        states: States(focus: .{st['focus']}, heldFills: {flag(st['held_fills'])}, pressedMix: {st['pressed_mix']}, disabledOpa: {st['disabled_opa']}),",
                f"        controlRound: {s['control_round']}, cardRadius: {s['card_radius']}, stroke: {s['stroke']}, trackWidth: {s['track_width']},",
                f"        density: {s['density']}, capitals: {flag(s['capitals'])},",
                f"        motion: Motion(quick: {m['quick']}, normal: {m['normal']}, slow: {m['slow']}, springy: {flag(m['springy'])})", "    )", ""]
        out += [f"    private static let {s['id']}Colors: [UInt32] = {table(names, on[s['id']])}", "",
                f"    private static let {s['id']}Anywhere: [UInt32] = {table(others, [own[s['id']]])}", ""]
    out[-1] = "}"
    return "\n".join(out) + "\n"


def sizes_file(metrics):
    """The sizes of the screen that everything is designed for, the rule for tiny ones, the parts of components, and which dials only turn."""
    one, tiny, rules = metrics["screens"][0], metrics["tiny"], metrics["rules"]
    assert one["width"] == metrics["designed_for"] and one["scale"] == 1 and tiny["below"] == rules["tiny_below"]
    three = lambda of, name: f"    static let {name} = Three(small: {of['small']}, medium: {of['medium']}, large: {of['large']})"
    row = tiny["row"]
    assert row["rounded"] == "down"
    out = [HEAD, "/// The sizes of the catalogue, in pixels of a screen of so many. Those for tiny screens are as they are.", "enum Sizes {",
           f"    static let designedFor = {metrics['designed_for']}.0",
           three(one["control"], "control"), three(one["icon"], "icon"), three(tiny["icon"], "tinyIcon"), three(tiny["control_is_row_and"], "tinyControlBeyondRow")]
    out += [f"    static let {camel(name)} = {float(value)}" for name, value in [
        ("gap", one["gap"]), ("pad", one["pad"]), ("thumb", one["thumb"]), ("round_column", rules["round_column"]), ("tiny_below", tiny["below"]),
        ("focus_gap", metrics["focus"]["gap"]), ("focus_width", metrics["focus"]["width"]), ("focus_width_held", metrics["focus"]["width_held"]), ("words_gap", metrics["words_gap"]),
        ("tiny_row_share", row["percent_of_the_shorter_side"] / 100), ("tiny_row_least", row["least"]), ("tiny_row_most", row["most"]),
        *((f"tiny_{name}", tiny[name]) for name in ("gap", "pad", "thumb", "beside_column", "words_gap", "track_width", "text", "capitals", "border")),
        ("tiny_focus_gap", tiny["focus"]["gap"]), ("tiny_focus_width", tiny["focus"]["width"]), ("tiny_focus_width_held", tiny["focus"]["width_held"])]]
    out.append(f"    /// A value without spaces goes on in the next line after one of these.\n    static let breaksAfter = {quoted(rules['signs'])}")
    out += [f"    static let {name}Text = {float(value)}" for name, value in one["text"].items()]
    out += ["", "    // The parts of components, by component or by what several share"]
    out += [f"    static let {camel(of)}{pascal(name)} = PartSize(pixels: {size['pixels']}, tiny: {size['tiny']}, andCapitals: {'true' if size.get('tiny_and_capitals') else 'false'})"
            for of, all in metrics["parts"].items() for name, size in all.items()]
    kinds = metrics["dial"]["kinds"]
    assert metrics["dial"]["turns_only"] is False
    out += ["}", "", "/// What the hand turns.", "public enum DialKind: String, CaseIterable, Hashable, Sendable {"]
    called = lambda name: DIALS.get(name, camel(name))
    out += [(f"    /// {name[0].upper() + name[1:].replace('_', ' ')}. It {'can only be turned' if turns else 'can be pressed as well'}.\n" if name != "none" else
             "    /// There is nothing to turn, as on a phone: no mark of the dial shows after a finger, and nothing waits for one. Keys have their mark all the same, from the first one on. In the catalogue it is `none`.\n")
            + f"    case {called(name)}" + (f" = {quoted(name)}" if called(name) != name else "") for name, turns in kinds.items()]
    out += ["", "    /// Whether it can't be pressed.", "    public var turnsOnly: Bool {", "        switch self {",
            f"        case {', '.join('.' + called(n) for n, turns in kinds.items() if turns)}: true",
            f"        case {', '.join('.' + called(n) for n, turns in kinds.items() if not turns)}: false", "        }", "    }", "}"]
    return "\n".join(out) + "\n"


def words_file(words, for_many):
    """All words, and a name in Swift for each, so that nobody can misspell one."""
    out = [HEAD, "extension ArxWords {", "    /// What stands for a count that isn't a number, such as 2^64, where a language has other words for some numbers.", f"    static let forMany = {for_many}", "",
           "    /// All that the kit says itself, with its English words.", "    public static let all: [ArxWord] = ["]
    for word in words:
        one = f", one: {quoted(word['one'])}" if "one" in word else ""
        read = ", isOnlyReadOut: true" if word.get("read_out") else ""
        out.append(f"        ArxWord(id: {quoted(word['id'])}, words: {quoted(word['words'])}{one}, used: {quoted(word['used'])}{read}),")
    out += ["    ]", ""]
    for word in words:
        out.append(f"    /// \"{word['words']}\": {word['used'][0].lower() + word['used'][1:]}.")
        values = word.get("values", [])
        if not values and camel(word["id"]) in KEYWORDS:
            out.append(f"    public static var `{camel(word['id'])}`: String {{ words({quoted(word['id'])}) }}")
        elif values:
            out.append(f"    public static func {camel(word['id'])}({', '.join(f'{v}: String' for v in values)}) -> String "
                       f"{{ words({quoted(word['id'])}, [{', '.join(f'{quoted(v)}: {v}' for v in values)}]) }}")
        else:
            out.append(f"    public static var {camel(word['id'])}: String {{ words({quoted(word['id'])}) }}")
    return "\n".join(out + ["}"]) + "\n"


def string_catalog(words):
    """What Xcode translates. Words that go by a number have a form for each, which has the number as {n} like all others."""
    unit = lambda value: {"stringUnit": {"state": "translated", "value": value}}
    strings = {}
    for word in words:
        entry = {"comment": word["used"], "extractionState": "manual"}
        if "one" in word:
            forms = {"one": unit(word["one"]), "other": unit(word["words"])}
            entry["localizations"] = {"en": {**unit("%#@n@"), "substitutions": {"n": {"argNum": 1, "formatSpecifier": "lld", "variations": {"plural": forms}}}}}
        else:
            entry["localizations"] = {"en": unit(word["words"])}
        strings[word["id"]] = entry
    return json.dumps({"sourceLanguage": "en", "strings": dict(sorted(strings.items())), "version": "1.0"}, ensure_ascii=False, indent=2) + "\n"


def catalogue_file(version, shown):
    """What an app tells others that it has: which round of the catalogue this is made from, and how many items a list may have."""
    most = {name: one["most"] for name, one in shown["components"].items() if "most" in one}
    none = {name: one["none"]["since"] for name, one in shown["components"].items() if "none" in one}
    assert version == shown["v"]
    out = [HEAD, "/// Which catalogue this kit is made from. An app that tells others what it can draw reads both here and never writes them down itself: copied by hand they are wrong after the next round.",
           "public enum ArxCatalogue {", "    /// The round of the catalogue.", f"    public static let version = {version}", "",
           "    /// How many items a list may have to be shown as this component, or how many options a choice: ``ShownAs/table`` says which of the two it is for, as its `kind`. A `list` shows a window of a longer one, and all others are only for one that",
           "    /// fits as a whole. Whether the names of a choice fit says `fits` of the component, such as ``ArxSegmented/fits(_:width:skin:metrics:)``.", "    public enum Most {"]
    out += [f"        /// Of {name.replace('_', ' ')}.\n        public static let {camel(name)} = {count}" for name, count in most.items()]
    out += ["    }", "    /// The same by the names that the catalogue has.", f"    public static let most: [String: Int] = [{', '.join(f'{quoted(name)}: Most.{camel(name)}' for name in most)}]", "",
            "    /// Of the components for a choice those that can show that none is chosen, or that nobody knows which, and since which round. One that isn't in here always shows something as chosen, so it is only for a choice of which one is.",
            f"    public static let none: [String: Int] = [{', '.join(f'{quoted(name)}: {since}' for name, since in none.items())}]", "}"]
    return "\n".join(out) + "\n"


def previews_file(components):
    out = [HEAD, "import SwiftUI\n", "#Preview(\"Gallery\") { Gallery() }", "#Preview(\"Gallery, round\") { Gallery(shape: .round) }"]
    for component in components:
        title = component["name"].replace("_", " ")
        out.append(f"#Preview({quoted(title[0].upper() + title[1:])}) {{ Gallery(component: {quoted(component['name'])}) }}")
    return "\n".join(out) + "\n"


def units_file(measures):
    """The units of every quantity, the first of which is the one that values come in."""
    out = [HEAD, "/// What sensors measure. A value is always handed in in the first of its units.", "public enum Quantity: String, CaseIterable, Hashable, Sendable {"]
    out += [f"    case {name}" for name in measures["quantities"]]
    out += ["", "    /// What it can be written in. Their labels are the same in every language.", "    public var units: [MeasureUnit] {", "        switch self {"]
    for name, units in measures["quantities"].items():
        out.append(f"        case .{name}: [")
        out.append(",\n".join(f"            MeasureUnit(id: {quoted(u['id'])}, label: {quoted(u['label'])}, factor: {u['factor']}, offset: {u['offset']}, step: {u['step']})" for u in units))
        out.append("        ]")
    return "\n".join(out + ["        }", "    }", "}"]) + "\n"


def zones_file(zones):
    out = [HEAD, "extension Zone {"]
    for name, all in zones.items():
        out += [f"    /// Those of {name.replace('_', ' ')}, if an app hands in no others. Whom they follow is in the catalogue.", f"    public static let {camel(name.replace(' ', '_'))}: [Zone] = ["]
        for one in all:
            word = f", word: {quoted(one['word'])}" if one.get("word") else ""
            tone = f", tone: .{one['tone']}" if one.get("tone", "neutral") != "neutral" else ""
            out.append(f"        Zone(from: {one['from']}, to: {one['to']}{word}{tone}),")
        out[-1] = out[-1].rstrip(",")
        out += ["    ]", ""]
    out[-1] = "}"
    return "\n".join(out) + "\n"


COMMON, ENGLISH, ZONES = {}, {}, {}


# How the renderer calls what an option can be. What isn't here is called as in the catalogue
A2UI_TYPES = {"float": "number", "int": "whole", "date": "string", "callback": "action", "list<string>": "strings", "list<enum>": "enums", "list<list<string>>": "rows",
              "list<float>": "numbers", "list<int>": "wholes", "list<record>": "records"}


def a2ui_property(option):
    """One option as A2UI has it, by the rules of catalogue/tools/a2ui.py. Nothing for what only code can answer, or what an agent can't say."""
    data = option.get("as_data") if "returns" in option else None
    if "returns" in option and not data or option.get("agents") is False:
        return None
    name = data["name"] if data else option["name"]
    if data:
        kind = "whole" if option["returns"] == "int" else "number" if option["returns"] == "float" else "records" if "fields" in option and name != "marked" else "strings"
    else:
        kind = A2UI_TYPES.get(option["type"], option["type"])
    one = {"key": camel(name), "option": name, "type": kind}
    one.update({key: True for key in ("required", "nullable", "holes", "can_be_none") if option.get(key)})
    if option.get("null_for_agents") is False:
        one.pop("nullable")             # Nothing in the data is a field that nobody has filled in yet
    if kind in ("enum", "enums"):
        one["values"] = option["values"]
    if kind == "records":
        one["fields"] = [each for each in map(a2ui_property, option["fields"]) if each]
    if kind == "options":
        one["of"] = option["of"]
    if kind == "action" and option["args"]:
        one["args"] = [each["name"] for each in option["args"]]
    return one


def a2ui_file(components, renderer):
    """All that a renderer of A2UI goes by: what is by hand in renderer.json, and what each component takes."""
    made = {}
    for component in components:
        properties = []
        options = all_options(component)
        counted = any("as_data" in each and "fields" in each for each in options)
        for option in options:
            one = a2ui_property(option)
            if not one or one["key"] == "id" or (one["key"] == "count" and (counted or any(each["key"] == "items" for each in properties))) or any(each["key"] == one["key"] for each in properties):
                continue            # A2UI's own id is its id, and items are counted
            properties.append(one)
        if component["children"] == "any":
            properties.append({"key": "children", "type": "children"})
        elif component["children"] == "pages":
            properties.append({"key": "pages", "type": "plain_records", "fields": [{"key": "label", "type": "string", "required": True}, {"key": "children", "type": "children"}]})
        if "field" in component.get("also", []):
            properties.append({"key": "@checks", "type": "checks"})
        made[component["name"]] = {"properties": properties, **({"over": True} if component["over"] else {}), **({"has_id": True} if any(each["name"] == "id" for each in component["options"]) else {})}
    lines = [f"  {quoted(key)}: {json.dumps(value, ensure_ascii=False)}" for key, value in renderer.items()]
    lines.append('  "components": {\n' + ",\n".join(f"    {quoted(name)}: {json.dumps(one, ensure_ascii=False)}" for name, one in made.items()) + "\n  }")
    return "{\n" + ",\n".join(lines) + "\n}\n"


def main():
    missing = json.loads((HERE / "missing.json").read_text())["components"]
    catalogue = json.loads((CATALOGUE / "components.json").read_text())
    COMMON.update(catalogue["common_options"])
    said = json.loads((CATALOGUE / "cases/words.json").read_text())
    words, reasons = said["words"], json.loads((CATALOGUE / "cases/reasons.json").read_text())["reasons"]
    ENGLISH.update({word["id"]: word["words"] for word in words})
    measures = json.loads((CATALOGUE / "cases/measures.json").read_text())
    ZONES.update(measures["zones"])
    components = [c for c in catalogue["components"] if c["name"] not in missing]
    skins = json.loads((CATALOGUE / "skins.json").read_text())["skins"]
    files = {OUT / "Options.swift": options_file(components), OUT / "Views.swift": views_file(components),
             OUT / "FactoryNames.swift": factory_file(components), OUT / "Skins.swift": skins_file(skins),
             OUT / "Sizes.swift": sizes_file(json.loads((CATALOGUE / "metrics.json").read_text())), OUT / "Previews.swift": previews_file(components),
             OUT / "Catalogue.swift": catalogue_file(catalogue["v"], json.loads((CATALOGUE / "shown_as.json").read_text())),
             OUT / "Zones.swift": zones_file(measures["zones"]), MATH / "Units.swift": units_file(measures),
             OUT / "Words.swift": words_file(words, said["for_many"]), TRANSLATIONS / "ArxWords.xcstrings": string_catalog(words),
             TRANSLATIONS / "ArxReasons.xcstrings": string_catalog([{"used": "Why a value won't do", **reason} for reason in reasons]),
             RESOURCES / "reasons.json": (CATALOGUE / "cases/reasons.json").read_text(), RESOURCES / "shown_as.json": (CATALOGUE / "shown_as.json").read_text(),
             A2UI / "a2ui.json": a2ui_file(components, json.loads((CATALOGUE / "a2ui/renderer.json").read_text()))}
    stale = [path for path, text in files.items() if not path.exists() or path.read_text() != text]
    names = ", ".join(path.name for path in stale)
    if "--check" in sys.argv:
        print("stale: " + names if stale else "up to date")
        return 1 if stale else 0
    for path in stale:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(files[path])
    print("wrote " + names if stale else "nothing to do")
    return 0


if __name__ == "__main__":
    sys.exit(main())
