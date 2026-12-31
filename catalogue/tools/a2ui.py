# /// script
# requires-python = ">=3.11"
# dependencies = ["jsonschema[format]>=4.23", "referencing>=0.35", "regex"]
# ///
"""Writes a2ui/arxenal.catalog.json from components.json: uv run tools/a2ui.py

    uv run tools/a2ui.py --check <directory of A2UI's v1_0 schemas>

also holds it to A2UI's own schema (catalog_definition.json), checks that every page of pages/ can be said with it, and that
a2ui/basic.json names only what there is. The schemas are in @a2ui/web_core under src/v1_0/schemas."""

import json
import re
import sys
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent.parent
ID = "https://arxenal.net/a2ui/arxenal.catalog.json"
COMMON = "common_types.json#/$defs/"
Schema = dict[str, Any]


def camel(name: str) -> str:
    first, *rest = name.split("_")
    return first + "".join(part.capitalize() for part in rest)


def pascal(name: str) -> str:
    return "".join(part.capitalize() for part in name.split("_"))


def common(name: str) -> Schema:
    return {"$ref": COMMON + name}


def or_bound(schema: Schema) -> Schema:
    """A list or a word that may also come from the data model."""
    return {"oneOf": [schema, common("DataBinding")]}


class Catalog:
    def __init__(self, components: dict[str, Any], icons: list[str]) -> None:
        self.by_name = {one["name"]: one for one in components["components"]}
        self.common = components["common_options"]
        self.icons = icons

    def options(self, one: dict[str, Any]) -> list[dict[str, Any]]:
        return one["options"] + [each for group in one.get("also", []) for each in self.common[group]]

    def property(self, option: dict[str, Any]) -> tuple[str, Schema] | None:
        name, kind, says = camel(option["name"]), option["type"], option["summary"]
        schema: Schema
        if option.get("null_for_agents") is False:
            says = says.split(" Null: ")[0] + " While nothing is in the data there it is as if this were left out."
        if option.get("agents") is False:
            return None                     # The mark of the dial says to a person what a press is for
        if kind == "callback":
            if "returns" in option:
                if "as_data" not in option:
                    return None             # Only code can answer this. @checks stands in for validate
                data = option["as_data"]
                if option["returns"] in ("int", "float"):
                    schema = common("DynamicNumber")
                elif data["name"] == "marked":
                    schema = common("DynamicStringList")
                else:
                    schema = or_bound({"type": "array", "items": self.record(option["fields"])}) if "fields" in option else common("DynamicStringList")
                return camel(data["name"]), schema | {"description": data["summary"]}
            args = ", ".join(camel(each["name"]) for each in option["args"])
            says += f" The context of the event gets {args} besides what is written here." if args else ""
            schema = common("Action")
        elif kind == "enum":
            schema = {"type": "string", "enum": option["values"]}
        elif kind == "scale":
            point = {"type": "object", "properties": {"at": {"type": "number", "minimum": 0, "maximum": 1}, "value": {"type": "number"}}, "required": ["at", "value"], "additionalProperties": False}
            schema = {"oneOf": [{"type": "string", "enum": ["even", "log"]}, {"type": "array", "items": point, "minItems": 1}, common("DataBinding")]}
        elif kind == "width":
            schema = common_width()
        elif kind == "icon":
            schema = {"$ref": "#/$defs/Icon"}
        elif kind == "component":
            schema = common("ComponentId")
        elif kind == "options":
            schema = {"type": "object", "properties": self.properties(self.by_name[option["of"]]), "additionalProperties": False}
        elif kind == "record":
            schema = self.record(option["fields"])
        elif kind == "list<record>":
            schema = or_bound({"type": "array", "items": self.record(option["fields"])})
        elif kind == "list<enum>":
            schema = {"type": "array", "items": {"type": "string", "enum": option["values"]}}
        elif kind == "list<list<string>>":
            schema = or_bound({"type": "array", "items": {"type": "array", "items": {"type": "string"}}})
        elif kind == "list<float>":
            schema = or_bound({"type": "array", "items": {"type": ["number", "null"] if option.get("holes") else "number"}})
        elif kind == "list<int>":
            schema = or_bound({"type": "array", "items": {"type": "integer"}})
        elif kind == "list<string>":
            schema = common("DynamicStringList")
        elif kind == "picture":
            schema = common("DynamicString") | {"x-a2ui-url-context": "media"}
        else:
            if kind == "int" and option.get("can_be_none"):
                says += " The empty text says that there is none."
            schema = common({"string": "DynamicString", "bool": "DynamicBoolean", "int": "DynamicNumber", "float": "DynamicNumber", "color": "DynamicString", "date": "DynamicString"}[kind])
        if kind == "int" and option.get("can_be_none"):
            schema = {"anyOf": [schema, {"const": ""}]}
        schema = schema | {"description": says}
        if option.get("default") not in (None, [], {}):
            schema["default"] = option["default"]
        return name, schema

    def record(self, fields: list[dict[str, Any]]) -> Schema:
        found = dict(each for each in map(self.property, fields) if each)
        return {"type": "object", "properties": found, "required": [camel(each["name"]) for each in fields if each.get("required")], "additionalProperties": False}

    def properties(self, one: dict[str, Any]) -> Schema:
        found: Schema = {}
        data = {each["as_data"]["name"] for each in self.options(one) if "as_data" in each and "fields" in each}
        for option in self.options(one):
            if option["name"] == "id" or (option["name"] == "count" and (data or "items" in found)):
                continue                    # A2UI's own id is its id, and items are counted
            made = self.property(option)
            if made and made[0] not in found:
                found[made[0]] = made[1]
        return found

    def component(self, one: dict[str, Any]) -> Schema:
        properties: Schema = {"component": {"const": pascal(one["name"])}} | self.properties(one)
        if one["children"] == "any":
            properties["children"] = common("ChildList") | {"description": "What is in it, below each other."}
        elif one["children"] == "pages":
            page = {"type": "object", "properties": {"label": common("DynamicString"), "children": common("ChildList")}, "required": ["label"], "additionalProperties": False}
            properties["pages"] = {"type": "array", "items": page, "description": "Beside each other."}
        required = ["component"] + [camel(each["name"]) for each in one["options"] if each.get("required")]
        body: Schema = {"type": "object", "properties": properties, "required": required}
        made: Schema = {"type": "object", "description": one["summary"]}
        made |= {"allOf": [common("Checkable"), body]} if "field" in one.get("also", []) else body
        if one["name"] == "page":
            made["allowedParents"] = ["Surface"]
        return made

    def write(self) -> Schema:
        components = {pascal(name): self.component(one) for name, one in self.by_name.items()}
        return {
            "$schema": "https://json-schema.org/draft/2020-12/schema",
            "$id": ID,
            "protocolVersion": "1.0",
            "title": "Arxenal",
            "description": "Written by tools/a2ui.py from components.json. The same components on the web, Apple's systems, Android and LVGL.",
            "catalogId": ID,
            "instructions": INSTRUCTIONS,
            "components": components,
            "functions": {},
            "$defs": {
                "anyComponent": {"oneOf": [{"$ref": f"#/components/{name}"} for name in components], "discriminator": {"propertyName": "component"}},
                "anyFunction": {"not": {}},
                "Width": {"description": "Pixels, as wide as what is in it, or as wide as what it is in.", "oneOf": [{"type": "integer", "minimum": 1}, {"type": "string", "enum": ["natural", "fill"]}]},
                "Icon": {"description": "One of the kit's icons.", "oneOf": [{"type": "string", "enum": self.icons}, common("DataBinding")]},
            },
        }


def common_width() -> Schema:
    return {"$ref": "#/$defs/Width"}


INSTRUCTIONS = """Everything has to work on a small round screen and with a dial that only turns and presses.

- The root is a Page, or one component that fills the screen: List, NowPlaying, Keypad, Calendar or Dial.
- A Page is one column. Put one thing below the other, the most important first, and not more than a person wants to turn through.
- Notes are played with Keys, and a tempo is part of Transport. An Envelope is one component, and not four sliders. A mixer is a row of MixerStrip.
- Give every control a label, also where it isn't drawn: it is what others see.
- Take the field that is made for a value: Ipv4Field for an address, not a TextField.
- A level or the stage of an envelope is a Fader, and what has no place of its own an endless Dial. Give a frequency or a length of time the scale log, and a value that matters a mark.
- Make at most one Button primary. Tone danger is for what can't be undone: take a HoldToConfirm or a SlideToConfirm for that, and ReadFirst if there is something to know before.
- A value that nobody can set is a Reading. Take the component of a sensor if there is one for it, and a Stat for one large number. In past, values and points null is a hole: say it, and don't make up a value.
- A control whose jump would do harm, such as a heater, says mustReach.
- Say with whyDisabled why something can't be used, and with disabledParts which part of an Envelope, a RangeSlider or a Transport can't, with why for each.
- Where only a place is known, such as step 89 of 200, give the words with it: says, timeSays, lowSays and the like have texts, each with the value that it is for. Say them anew with every value, or nothing is written for it."""


# --- Checking -----------------------------------------------------------------------------------------------------


def as_surface(catalog: Catalog, entries: list[dict[str, Any]], made: list[dict[str, Any]]) -> list[str]:
    """The entries of a page file as A2UI's flat list of components."""
    ids = []
    for entry in entries:
        one = catalog.by_name[entry["component"]]
        # A2UI's ids are identifiers, so a kit's id with a hyphen gets another one
        name = f"c{len(made)}"
        found: dict[str, Any] = {"id": name, "component": pascal(one["name"])}
        made.append(found)
        found |= values(catalog, catalog.options(one), {key: value for key, value in entry.items() if key not in ("component", "children", "pages")})
        if "children" in entry:
            found["children"] = as_surface(catalog, entry["children"], made)
        if "pages" in entry:
            found["pages"] = [{"label": page["label"]} | ({"children": as_surface(catalog, page["children"], made)} if "children" in page else {}) for page in entry["pages"]]
        ids.append(name)
    return ids


def values(catalog: Catalog, options: list[dict[str, Any]], given: dict[str, Any]) -> dict[str, Any]:
    found = {}
    for name, value in given.items():
        option = next(each for each in options if name in (each["name"], each.get("as_data", {}).get("name")))
        kind = option["type"]
        if name == "id":
            continue
        if value is None and option.get("null_for_agents") is False:
            continue                                        # Nothing in the data is a field that nobody has filled in yet
        if value is None and option.get("nullable"):        # A2UI has no null for a number or a switch, so what nobody knows is bound to data that isn't there
            value = {"@path": "/unknown"}
        elif kind == "callback" and value is True:
            value = {"event": {"name": name}}
        elif kind == "component":
            value = re.sub(r"\W", "_", value)
        elif "fields" in option:
            value = [values(catalog, option["fields"], each) for each in value]
        elif kind == "options":
            value = values(catalog, catalog.options(catalog.by_name[option["of"]]), value)
        found[camel(name)] = value
    return found


def check(catalog: Catalog, written: Schema, schemas: Path) -> int:
    from jsonschema import Draft202012Validator
    from referencing import Registry, Resource

    import regex

    definition = json.loads((schemas / "catalog_definition.json").read_text())
    shared = json.loads((schemas / "common_types.json").read_text())
    base = ID.rsplit("/", 1)[0]
    registry: Any = Registry().with_resources([
        (definition["$id"], Resource.from_contents(definition)), (shared["$id"], Resource.from_contents(shared)),
        (f"{base}/common_types.json", Resource.from_contents(shared)), (f"{base}/catalog.json", Resource.from_contents(written)), (ID, Resource.from_contents(written)),
    ])

    # Python's own patterns don't know \p{XID_Start}
    def pattern(validator: Any, wanted: str, instance: Any, schema: Any) -> Any:
        from jsonschema import ValidationError

        if isinstance(instance, str) and not regex.search(wanted, instance):
            yield ValidationError(f"{instance!r} does not match {wanted!r}")

    def properties(validator: Any, wanted: Any, instance: Any, schema: Any) -> Any:
        if isinstance(instance, dict):
            for each, sub in wanted.items():
                for name, value in instance.items():
                    if regex.search(each, name):
                        yield from validator.descend(value, sub, path=name)

    from jsonschema.validators import extend

    Validator = extend(Draft202012Validator, {"pattern": pattern, "patternProperties": properties})
    wrong = [f"catalog: {error.json_path}: {error.message[:200]}" for error in Validator(definition, registry=registry).iter_errors(written)]
    Draft202012Validator.check_schema(written)
    any_component = Validator({"$ref": f"{ID}#/$defs/anyComponent"}, registry=registry)
    count = 0
    for path in sorted((HERE / "pages").glob("*.json")):
        made: list[dict[str, Any]] = []
        as_surface(catalog, json.loads(path.read_text())["options"], made)
        for one in made:
            count += 1
            by_name = Validator({"$ref": f"{ID}#/components/{one['component']}"}, registry=registry)
            wrong += [f"{path.name}, {one['component']}: {error.json_path}: {error.message[:300]}" for error in by_name.iter_errors(one)]
            schema = written["components"][one["component"]]
            known = {name for part in [schema, *schema.get("allOf", [])] for name in part.get("properties", {})} | {"id"}
            if set(one) - known:
                wrong.append(f"{path.name}, {one['component']}: no such properties: {sorted(set(one) - known)}")
            if not any_component.is_valid(one):
                wrong.append(f"{path.name}, {one['component']}: isn't any component")
    basic = json.loads((HERE / "a2ui/basic.json").read_text())
    theirs = json.loads((schemas / "catalogs/basic/catalog.json").read_text())
    if [one["basic"] for one in basic["stands_for"]] != list(theirs["components"]) or basic["catalog"] != theirs["catalogId"]:
        wrong.append("basic.json doesn't have each component of the basic catalog once, in its order")
    for one in basic["stands_for"]:
        schema = theirs["components"][one["basic"]]
        has = {name for part in [schema, *schema.get("allOf", [])] for name in part.get("properties", {})} - {"component"}
        if common("Checkable") in schema.get("allOf", []):
            has.add("@checks")
        if set(one["properties"]) != has:
            wrong.append(f"basic.json, {one['basic']}: its properties are {sorted(has)}")
        if one["arx"]:
            component = catalog.by_name[one["arx"]]
            options = {each["name"] for each in catalog.options(component)} | {each["as_data"]["name"] for each in component["options"] if "as_data" in each} | {"children", "pages"}
            wrong += [f"basic.json, {one['basic']}: {one['arx']} has no {to}" for to in one["properties"].values() if to and to not in options]
    print("\n".join(wrong) if wrong else f"a2ui/arxenal.catalog.json is a catalog of A2UI: {len(written['components'])} components. {count} components of the pages can be said with it. a2ui/basic.json has all {len(basic['stands_for'])}.")
    return 1 if wrong else 0


def main() -> int:
    components = json.loads((HERE / "components.json").read_text())
    icons = list(json.loads((HERE / "icons.json").read_text())["icons"])
    catalog = Catalog(components, icons)
    written = catalog.write()
    (HERE / "a2ui").mkdir(exist_ok=True)
    (HERE / "a2ui/arxenal.catalog.json").write_text(json.dumps(written, indent=2, ensure_ascii=False) + "\n")
    if len(sys.argv) == 3 and sys.argv[1] == "--check":
        return check(catalog, written, Path(sys.argv[2]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
