"""Writes what the renderer of A2UI goes by out of the catalogue, and what makes a component from its name out of the headers: run.sh a2ui.

    a2ui_table.py <the catalogue> <where to write>

a2ui_table.cpp has every component of both catalogs with its properties, a2ui_words.hpp what an agent and a person are told, and a2ui_making.cpp reads options into the
structs of the headers and makes the component. None of it is by hand, so a new component or option is there for an agent once it is in components.json."""

import json
import re
import sys
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent.parent
Json = dict[str, Any]
NOTE = "// Written by test/a2ui_table.py out of the catalogue: run.sh a2ui. Not by hand\n"
TYPES = {
    "string": "String", "float": "Number", "int": "Whole", "bool": "Bool", "enum": "Enum", "list<enum>": "Enums", "width": "Width", "icon": "Icon", "color": "Color", "date": "Date", "picture": "Picture",
    "component": "Component", "options": "Options", "scale": "Scale", "list<string>": "Strings", "list<float>": "Numbers", "list<int>": "Wholes", "list<list<string>>": "Rows", "list<record>": "Records", "list<date>": "Dates",
}
BASIC = {
    "string": "String", "number": "Number", "bool": "Bool", "strings": "Strings", "bools": "Bools", "any": "Any", "plain_string": "PlainString", "plain_number": "PlainNumber", "plain_int": "PlainWhole", "plain_bool": "PlainBool",
    "plain_records": "PlainRecords", "enum": "Enum", "child": "Child", "children": "Children", "checks": "Checks", "action": "Action", "basic_icon": "BasicIcon",
    "components": "Components", "object": "Object", "metadata": "Metadata", "anything": "Anything",
}


def camel(name: str) -> str:
    first, *rest = name.split("_")
    return first + "".join(part.capitalize() for part in rest)


def pascal(name: str) -> str:
    return "".join(part.capitalize() for part in name.split("_"))


def text(value: str | None) -> str:
    return "nullptr" if value is None else json.dumps(value, ensure_ascii=False)


class Table:
    """Lists that are the same are there once."""

    def __init__(self) -> None:
        self.out: list[str] = []
        self.there: dict[str, str] = {}

    def array(self, kind: str, prefix: str, items: list[str], end: str) -> str:
        if not items:
            return "nullptr"
        body = f"{kind}[] = {{{', '.join([*items, end])}}};"
        if body not in self.there:
            name = f"{prefix}_{len(self.there)}"
            self.there[body] = name
            self.out.append(f"static {body.replace('[]', f' {name}[]', 1)}")
        return self.there[body]

    def texts(self, all: list[str]) -> str:
        return self.array("const char *const", "texts", [text(one) for one in all], "nullptr")

    def property(self, key: str, option: str | None, kind: str, *, required: bool = False, nullable: bool = False, holes: bool = False, can_be_none: bool = False, least: int = -1, texts: list[str] | None = None, fields: list[str] | None = None, of: str | None = None) -> str:
        flags = " | ".join(name for name, on in (("REQUIRED", required), ("NULLABLE", nullable), ("HOLES", holes), ("CAN_BE_NONE", can_be_none)) if on) or "0"
        inside = f"&KINDS[{of}]" if of else "nullptr"
        return f"{{{text(key)}, {text(option)}, Type::{kind}, {flags}, {least}, {self.texts(texts or [])}, {self.array('const Property', 'fields', fields or [], '{}')}, {inside}}}"


class Kinds:
    def __init__(self, catalogue: Path) -> None:
        self.components: Json = json.loads((catalogue / "components.json").read_text())
        self.renderer: Json = json.loads((catalogue / "a2ui/renderer.json").read_text())
        self.icons = list(json.loads((catalogue / "icons.json").read_text())["icons"])
        for options in self.components["common_options"].values():      # What isn't for an agent
            options[:] = [each for each in options if each.get("agents") is not False]
        self.names = [one["name"] for one in self.components["components"]]
        self.table = Table()

    def of(self, option: Json) -> str | None:
        """As property() in tools/a2ui.py."""
        name, kind = option["name"], option["type"]
        flags = {"required": bool(option.get("required")), "nullable": bool(option.get("nullable")) and option.get("null_for_agents") is not False, "holes": bool(option.get("holes")), "can_be_none": bool(option.get("can_be_none"))}
        fields = [each for each in map(self.of, option.get("fields", [])) if each]
        if kind == "callback":
            if "returns" not in option:
                return self.table.property(camel(name), name, "Action", required=flags["required"], texts=[each["name"] for each in option["args"]])
            if "as_data" not in option:
                return None
            data = option["as_data"]
            return self.table.property(camel(data["name"]), data["name"], TYPES[data["type"] if fields or data["type"] != "list<record>" else "list<string>"], fields=fields)
        return self.table.property(camel(name), name, TYPES[kind], texts=option.get("values"), fields=fields, of=str(self.names.index(option["of"])) if "of" in option else None, **flags)

    def own(self, one: Json) -> list[str]:
        found: dict[str, str] = {}
        data = {each["as_data"]["name"] for each in one["options"] if "as_data" in each and "fields" in each}
        for option in one["options"]:
            if option["name"] == "id" or (option["name"] == "count" and (data or "items" in found)):
                continue                    # A2UI's own id is its id, and items are counted
            made = self.of(option)
            key = option["as_data"]["name"] if "as_data" in option else option["name"]
            if made and key not in found:
                found[key] = made
        all = list(found.values())
        if one["children"] == "any":
            all.append(self.table.property("children", None, "Children"))
        elif one["children"] == "pages":
            all.append(self.table.property("pages", None, "PlainRecords", fields=[self.table.property("label", None, "String", required=True), self.table.property("children", None, "Children")]))
        if "field" in one.get("also", []):
            all.append(self.table.property("@checks", None, "Checks"))
        return all

    def writes(self, name: str) -> str:
        made = []
        for one in self.renderer["writes"].get(name, []):
            pairs = lambda what: self.table.array("const Pair", "pairs", [f"{{{text(a)}, {text(b)}}}" for a, b in what.items()], "{}")
            adds = one.get("adds")
            assert adds in (None, {}, {"on": False}), "a2ui_renderer.cpp knows only these"
            way, order = one.get("in_or_out", {}), one.get("orders", {})
            made.append(
                f"{{{text(one['on'])}, {pairs(one.get('puts', {}))}, {text(one.get('into'))}, {pairs(one.get('where', {}))}, Adds::{'Nothing' if adds is None else 'Off' if adds else 'One'}, {text(one.get('field_named_by'))}, {text(one.get('option_named_by'))}, "
                f"{text(one.get('value'))}, {text(way.get('option'))}, {text(way.get('id'))}, {text(way.get('in'))}, {text(order.get('option'))}, {text(order.get('ids'))}, {str(bool(one.get('only_if_said'))).lower()}, {text(json.dumps(one['without']) if 'without' in one else None)}}}"
            )
        return self.table.array("const Write", "writes", made, "{}")

    def basic(self, properties: list[Json]) -> list[str]:
        return [self.table.property(one["key"], None, BASIC[one["type"]], required=bool(one.get("required")), least=one.get("least", -1), texts=one.get("values"), fields=self.basic(one.get("fields", []))) for one in properties]

    def write(self) -> str:
        r, table = self.renderer, self.table
        groups = {name: table.array("const Property", "fields", [each for each in map(self.of, options) if each], "{}") for name, options in self.components["common_options"].items()}
        kinds = []
        for one in self.components["components"]:
            name = one["name"]
            keeps = r["keeps_to_itself"].get(name, {})
            assert len(keeps.get("args", [])) <= 1 and len(r["nobody_did"].get(name, [])) <= 1
            children = {"any": "Any", "pages": "Pages"}.get(one["children"], "None")
            has_id = any(each["name"] == "id" for each in one["options"])
            flags = " | ".join(each for each, on in (("HAS_ID", has_id), ("OVER", one["over"]), ("FILLS", name in r["fills_screen" if "fills_screen" in r else "fills_the_screen"])) if on) or "0"
            kinds.append(
                f"    {{{text(pascal(name))}, {text(name)}, {table.array('const Property', 'fields', self.own(one), '{}')}, {table.array('const Property *const', 'groups', [groups[each] for each in one.get('also', [])], 'nullptr')}, {self.writes(name)}, "
                f"{flags}, Holds::{children}, {text(r['closes'].get(name))}, {text(r['secret'].get(name))}, {text((keeps.get('args') or [None])[0])}, {text(keeps.get('while'))}, {text((r['nobody_did'].get(name) or [None])[0])}}}"
            )
        basic = [f"    {{{text(name)}, nullptr, {table.array('const Property', 'fields', self.basic(properties), '{}')}, nullptr, nullptr, 0, Holds::None, nullptr, nullptr, nullptr, nullptr, nullptr}}" for name, properties in r["basic"].items()]
        functions = [f"    {{{text(name)}, {table.array('const Property', 'fields', self.basic(properties), '{}')}}}" for name, properties in r["functions"].items()]
        messages = [f"    {{{text(name)}, nullptr, {table.array('const Property', 'fields', self.basic(properties), '{}')}, nullptr, nullptr, 0, Holds::None, nullptr, nullptr, nullptr, nullptr, nullptr}}" for name, properties in r["messages"].items()]
        icons = [f"{{{text(theirs)}, {text(ours)}}}" for theirs, ours in r["icons"].items()]
        lines = [NOTE + '#include "a2ui_table.hpp"\n', "namespace arx::a2ui {\n", *table.out, ""]
        lines += [f"const Kind KINDS[] = {{\n{',\n'.join([*kinds, '    {}'])}\n}};\nconst Kind BASIC[] = {{\n{',\n'.join([*basic, '    {}'])}\n}};\nconst Function FUNCTIONS[] = {{\n{',\n'.join([*functions, '    {}'])}\n}};"]
        lines += [f"const Kind MESSAGES[] = {{\n{',\n'.join([*messages, '    {}'])}\n}};", f"const char *const ICONS_WITHOUT_A_PICTURE[] = {{{', '.join([*map(text, r['icons_without_a_picture']), 'nullptr'])}}};"]
        lines += [f"const Pair ICONS[] = {{{', '.join([*icons, '{}'])}}};\n", "} // namespace arx::a2ui\n"]
        return "\n".join(lines)

    def words(self) -> str:
        r = self.renderer
        out = [NOTE + "#pragma once\n", "// What an agent and a person are told, as catalogue/a2ui/renderer.json has it", "namespace arx::a2ui {\n"]
        for name, group in (("wrong", "errors"), ("what", "what"), ("word", "words"), ("catalog", "catalogs")):
            out += [f"namespace {name} {{", *(f"constexpr const char *{key.upper()} = {text(value)};" for key, value in r[group].items()), f"}} // namespace {name}\n"]
        out += [f"constexpr const char *PICTURES = {text(r['pictures'])}, *LINKS = {text(r['links'])}, *EMAIL = {text(r['email'])};\n", "} // namespace arx::a2ui\n"]
        return "\n".join(out)

    # --- Making them ------------------------------------------------------------------------------------------------

    # Those whose function takes no struct, or something that isn't an option: a2ui_make.cpp has them
    BY_HAND = {"icon_button", "spinner", "skeleton", "section", "divider", "timeline", "steps", "breadcrumb", "dots", "popover", "hint"}
    # What isn't read as the option of that name: a component, what a function gives, options in options. a2ui_make.cpp has these, too
    APART = {("search_field", "list"), ("list", "item"), ("list", "count"), ("wheel", "item"), ("wheel", "count"), ("marquee", "clock"), ("countdown", "clock"), ("stopwatch", "clock"), ("transport", "clock"), ("calendar", "marked"), ("chooser", "list"), ("text_field", "validate"), ("secret_field", "validate"), ("unseen_field", "validate")}

    def making(self) -> str:
        headers = {one["header"]: re.sub(r"//[^\n]*", "", (HERE / one["header"]).read_text()) for one in self.components["components"]}
        common = self.components["common_options"]
        records: dict[str, list[Json]] = {}

        def find(options: list[Json]) -> None:
            for option in options:
                find(option.get("fields", []))
                if "record" in option:
                    had = records.setdefault(option["record"], option["fields"])
                    assert [each["name"] for each in had] == [each["name"] for each in option["fields"]], option["record"]

        for one in self.components["components"]:
            find(one["options"])
        find([each for group in common.values() for each in group])
        records["said"] = next(each["fields"] for each in common["range"] if each["name"] == "says")      # What a function gives, as data
        out = [NOTE + '#include "a2ui_make.hpp"\n', "namespace arx::a2ui {\n", "#define F(name) m.read(#name, o.name)\n"]
        for name, fields in records.items():
            out.append(f"void fill(Maker &m, {'measures::' if name == 'sample' else ''}{pascal(name)} &o) {{ {' '.join(f'F({each["name"]});' for each in fields)} }}")
        makers = []
        for one in self.components["components"]:
            name = one["name"]
            options = [*one["options"], *(each for group in one.get("also", []) for each in common[group])]
            if name in self.BY_HAND:
                makers.append(f"{{&make_{name}, false}}")
                continue
            found = re.search(rf"^Ref<{one['class']}> {name}\((lv_obj_t \*parent|Stage &stage), (?:\w+::)?(\w+) options", headers[one["header"]], re.M)
            assert found, name
            struct, over = found.group(2), found.group(1).startswith("Stage")
            body = " ".join(f"F({each['name']});" for each in options if (name, each["name"]) not in self.APART)
            apart = "".join(f" m.{each['name'] if each['name'] != 'list' else 'list_of'}(o);" for each in options if (name, each["name"]) in self.APART and each["name"] != "count")
            out.append(f"static void fill_{name}(Maker &m, {struct} &o) {{ {body}{apart} }}")
            made = f"{name}({'m.stage' if over else 'm.in'}, std::move(o))"
            changes = self.changes(one, options)
            change = f"if (was) {{ auto &c = static_cast<{one['class']} &>(*was); {changes} return was; }} " if changes else ""
            out.append(f"static Component *make_{name}(Maker &m, Component *{'was' if changes else ''}) {{ {struct} o; fill_{name}(m, o); {change}return {made}.get(); }}")
            makers.append(f"{{&make_{name}, {str(bool(changes)).lower()}}}")
        out += ["\n#undef F\n", "const Making MAKING[] = {", *(f"    {one}," for one in makers), "};\n"]
        out += ["void Maker::part(TransportOptions &o) { fill_transport(*this, o); }", "void Maker::part(ListOptions &o) { fill_list(*this, o); }", "void Maker::get(const JsonValue &value, Says &to) { std::vector<Said> all; get(value, all), to = std::move(all); }\n", "} // namespace arx::a2ui\n"]
        return "\n".join(out)

    # These say something else in C++ than their arguments do, or can't be done after all
    NOT_THESE = {("transport", "set_position"), ("transport", "set_tempo"), ("transport", "set_loop_ends"), ("mixer_strip", "set_meter"), ("mixer_strip", "set_clip"), ("stereo_meter", "set"), ("stereo_meter", "set_clip"), ("keys", "set_octave"), ("mpe_keys", "set_octave"), ("now_playing", "set_track"),
                 ("signal", "set_dbm"), ("signal", "set_share"), ("signal", "set_known"), ("network_row", "set_dbm"), ("network_row", "set_share"), ("pulse", "set"), ("pulse", "set_worn"), ("scale_chooser", "set")}
    # What takes more than one method, or none that has the option's name
    MORE = {
        "list": 'if (m.changed({"items"})) { c.set_item(o.item), c.set_count(o.count); }', "toast": "c.set(std::move(o)); m.all_changed();",
        "reading": 'if (m.changed({"value", "text"})) { if (o.value && !o.text.empty()) { m.changes.emplace_back("value"); } else if (o.text.empty()) { c.set(o.value); } else { c.set_text(o.text); } }',
        "xy_field": 'if (m.changed({"targets", "x", "y"})) { c.set_targets(o.targets, o.x, o.y); }',
        "signal": 'if (m.changed({"dbm", "share", "known"})) { o.dbm ? c.set_dbm(o.dbm) : c.set_share(o.share); c.set_known(o.known && (o.dbm || std::isfinite(o.share))); }',
        "network_row": 'if (m.changed({"dbm", "share"})) { o.dbm ? c.set_dbm(o.dbm) : c.set_share(o.share); }',
        "pulse": 'if (m.changed({"worn", "rate", "oxygen"})) { c.set_worn(o.worn), c.set(o.rate, o.oxygen); }',
        "scale_chooser": 'if (m.changed({"root", "mode"}) && !c.set(o.root, o.mode)) { m.changes.emplace_back("root"); }',
        "log_view": 'if (m.changed({"lines"})) { m.lines(c, o.lines); }',
    }

    # What the rest is of: said first, and what goes by it again after that
    STRUCTURE = {"cell_grid": {"rows", "columns"}, "clip_grid": {"tracks", "scenes"}, "transfer_list": {"items"}}

    def changes(self, one: Json, options: list[Json]) -> str:
        """What can change without the component being another one: each method that sets what options of the same names say."""
        name, there = one["name"], {each["name"]: each for each in options}
        range_like, field = "range" in one.get("also", []), "field" in one.get("also", [])
        methods = [*one["methods"], *(self.components["range_methods"] if range_like else []), *(self.components["sensor_methods"] if "sensor" in one.get("also", []) else [])]
        unknown = any(each["name"] == "set_unknown" for each in methods)
        early, late = [self.MORE[name]] if name in self.MORE else [], []
        for method in methods:
            called, args = method["name"], [each["name"] for each in method["args"]]
            if (name, called) in self.NOT_THESE or not args or name == "toast" or name == "swatches" and called == "use":
                continue
            if called in ("choose", "show", "pick", "select") and len(args) == 1:
                option = {"choose": "value" if name == "swatches" else "chosen", "show": "point" if "point" in there else "chosen", "pick": "picked", "select": "selected"}[called]
                if option in there:             # A colour that isn't one of these is as in a new one: none is chosen
                    late.append(f'if (m.changed({{"{option}"}}) && !c.{called}(o.{option})) {{ m.changes.emplace_back("{option}"); }}' if name == "swatches" else f'if (m.changed({{"{option}"}})) {{ c.{called}(o.{option}); }}')
                continue
            if not called.startswith("set") or called == "set_count" and name in ("list", "wheel") or called == "set_item":
                continue
            if len(args) == 1 and called != "set":
                args = [called.removeprefix("set_")]
            if called == "set_says" and range_like:
                early.append('if (m.changed({"says", "only_says"})) { c.set_says(o.says, o.only_says); }')
                continue
            if not all(each in there for each in args) or len(args) > 1 and any(there[each]["type"] != arg["type"] for each, arg in zip(args, method["args"])):
                continue
            if name in ("reading", "xy_field") and (set(args) <= {"value", "text", "targets", "x", "y"} or called in ("set", "set_text")):
                continue
            condition = f"m.changed({{{', '.join(json.dumps(each) for each in args)}}})"
            if called == "set_value" and field and there["value"]["type"] == "string":
                late.append(f"if ({condition}) {{ m.hold(c, o.value); }}")
            elif called == "set_value" and field and there["value"]["type"] == "int":
                late.append(f"if ({condition}) {{ m.hold(c, o.value); }}")
            elif len(args) == 1 and there[args[0]].get("nullable") and method.get("returns") == "bool" and there[args[0]]["type"] in ("string", "date"):       # A picker
                late.append(f"if ({condition}) {{ m.pick(c, o.{args[0]}); }}")
            elif called == "set_value" and method.get("returns") == "bool" and there["value"]["type"] == "string":      # What it can't show leaves what was there: then it has to be a new one, as for a field
                late.append(f'if ({condition} && !c.set_value(o.value)) {{ m.changes.emplace_back("value"); }}')
            elif name in self.STRUCTURE:
                (early if set(args) <= self.STRUCTURE[name] else late).append(f"if ({condition}) {{ c.{called}({', '.join(f'o.{each}' for each in args)}); }}")
            elif called == "set_scale":
                continue
            elif there[args[0]].get("nullable") and unknown and args[0] in ("value", "level", "on"):
                late.append(f"if ({condition}) {{ o.{args[0]} ? c.{called}(*o.{args[0]}) : c.set_unknown(); }}")
            else:
                (late if args == ["value"] else early).append(f"if ({condition}) {{ c.{called}({', '.join(f'o.{each}' for each in args)}); }}")
        if not early or not late:
            return " ".join(early + late)
        # What is chosen goes by the choices, and a value by its range: said again after those
        return " ".join(["bool anew = false;", *(each.replace("{ c.", "{ anew = true, c.", 1) for each in early), *(each.replace("}))", "}) || anew)", 1) if "&&" not in each else each.replace("if (m.changed(", "if ((m.changed(", 1).replace("}) &&", "}) || anew) &&", 1) for each in late)])


def main() -> None:
    kinds, to = Kinds(Path(sys.argv[1])), Path(sys.argv[2])
    for name, what in (("a2ui_table.cpp", kinds.write()), ("a2ui_words.hpp", kinds.words()), ("a2ui_making.cpp", kinds.making())):
        (to / name).write_text(what)


if __name__ == "__main__":
    main()
