# /// script
# requires-python = ">=3.11"
# dependencies = ["jsonschema[format]>=4.23", "referencing>=0.35", "regex"]
# ///
"""Holds the cases of cases/ to A2UI's own schemas: uv run a2ui/check.py <directory of A2UI's v1_0 schemas>

- Every message that a case says is sent to the agent is one by renderer_to_agent.json, and the data beside it by renderer_data_model.json.
- A message or a component that the cases take is right by agent_to_renderer.json and by the catalog that it is from, and one that they refuse with VALIDATION_FAILED isn't.
- renderer.json and the cases are as a2ui.schema.json says, and no case has the name of another.
- renderer.json names every component and property of A2UI's basic catalog, its arguments of functions, its icons, and what each message has.

The schemas are in @a2ui/web_core under src/v1_0/schemas."""

import json
import sys
from pathlib import Path
from typing import Any

import regex
from jsonschema import Draft202012Validator, ValidationError
from jsonschema.exceptions import best_match
from jsonschema.validators import extend
from referencing import Registry, Resource
from referencing.jsonschema import DRAFT202012

HERE = Path(__file__).resolve().parent
# What is refused although A2UI's schemas say nothing against it, or can't: by the words of the error. The README says why
OURS = ("would be in itself.", "a colour such as #3D9BFF.", "Nobody called c5.")


def once(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    """A name that is there twice is one too many, and most readers say nothing."""
    names = [name for name, _ in pairs]
    if len(set(names)) != len(names):
        raise ValueError(f"{sorted(name for name in set(names) if names.count(name) > 1)} is there twice")
    return dict(pairs)


def read(path: Path) -> Any:
    return json.loads(path.read_text(), object_pairs_hook=once)


def schema_of(path: Path) -> Any:
    """Without `$schema`: with it a schema is read by the plain validator, which doesn't know \\p{XID_Start}."""
    return {key: one for key, one in read(path).items() if key != "$schema"}


def pattern(_: Any, wanted: str, instance: Any, __: Any) -> Any:
    if isinstance(instance, str) and not regex.search(wanted, instance):
        yield ValidationError(f"{instance!r} does not match {wanted!r}")


def names(validator: Any, wanted: Any, instance: Any, _: Any) -> Any:
    if isinstance(instance, dict):
        for each, sub in wanted.items():
            for name, value in instance.items():
                if regex.search(each, name):
                    yield from validator.descend(value, sub, path=name)


Validator = extend(Draft202012Validator, {"pattern": pattern, "patternProperties": names})


class Schemas:
    def __init__(self, folder: Path) -> None:
        self.catalogs = {one["catalogId"]: one for one in (schema_of(HERE / "arxenal.catalog.json"), schema_of(folder / "catalogs/basic/catalog.json"))}
        self.named = {path.name: schema_of(path) for path in folder.glob("*.json")}
        found = list(self.named.values())
        common = next(one for one in found if one.get("$id", "").endswith("common_types.json"))
        resources = [(one["$id"], Resource.from_contents(one, default_specification=DRAFT202012)) for one in [*found, *self.catalogs.values()] if "$id" in one]
        beside = [(f"{one['$id'].rsplit('/', 1)[0]}/common_types.json", Resource.from_contents(common, default_specification=DRAFT202012)) for one in self.catalogs.values()]
        self.registry: Any = Registry().with_resources([*resources, *beside])
        self.base = common["$id"].rsplit("/", 1)[0]

    def wrong(self, name: str, value: Any) -> list[str]:
        return [f"{one.json_path}: {one.message[:160]}" for one in Validator({"$ref": name if "://" in name else f"{self.base}/{name}"}, registry=self.registry, format_checker=Draft202012Validator.FORMAT_CHECKER).iter_errors(value)]

    def message(self, name: str) -> Any:
        """What the body of a message may have."""
        found = self.named["agent_to_renderer.json"]["$defs"][name[0].upper() + name[1:] + "Message"]["properties"][name]
        while "$ref" in found:
            file, _, at = found["$ref"].partition("#")
            found = self.named[file.split("/")[-1] or "agent_to_renderer.json"]
            for part in at.strip("/").split("/"):
                found = found[part]
        return found

    def component(self, one: Any, default: str | None) -> list[str]:
        """By the message's schema, and then by the catalog that it is from."""
        wrong = self.wrong("agent_to_renderer.json#/$defs/Component", one)
        if wrong:
            return wrong
        catalog = self.catalogs.get(one.get("@catalogId", default))
        schema = catalog["components"].get(one["component"]) if catalog else None
        if not catalog or not schema:
            return ["no such component"]
        known = {name for part in [schema, *schema.get("allOf", [])] for name in part.get("properties", {})} | {"id", "@catalogId", "@accessibility", "@metadata"}
        if any("Checkable" in part.get("$ref", "") for part in schema.get("allOf", [])):
            known.add("@checks")
        return self.wrong(f"{catalog['$id']}#/components/{one['component']}", one) + [f"no property {name}" for name in one if name not in known] + self.calls(one, default)

    def calls(self, value: Any, default: str | None) -> list[str]:
        """Every call in it, by the catalog that it is from."""
        if isinstance(value, list):
            return [each for one in value for each in self.calls(one, default)]
        if not isinstance(value, dict):
            return []
        wrong = [each for one in value.values() for each in self.calls(one, default)]
        name = value.get("@call")
        if name and name != "@index":
            catalog = self.catalogs.get(value.get("catalogId", default))
            if not catalog or name not in catalog["functions"]:
                return [*wrong, f"no function {name}"]
            wrong += self.wrong(f"{catalog['$id']}#/functions/{name}", value) if "catalogId" not in value else self.wrong(f"{catalog['$id']}#/functions/{name}", {key: one for key, one in value.items() if key != "catalogId"})
        return wrong


def messages(send: Any) -> list[Any]:
    return send if isinstance(send, list) else [send]


def check(schemas: Schemas) -> tuple[list[str], int, int]:
    wrong: list[str] = []
    sent = taken = 0
    for path in sorted((HERE / "cases").glob("*.json")):
        for case in read(path).get("cases", []):
            surfaces: dict[str, str | None] = {}
            for i, step in enumerate(case["steps"]):
                where = f"{path.name}, {case['name']}, step {i}"
                for one in step.get("sends", []):
                    sent += 1
                    wrong += [f"{where}: to the agent: {each}" for each in schemas.wrong("renderer_to_agent.json", one["message"])]
                    if "data_model" in one:
                        wrong += [f"{where}: the data: {each}" for each in schemas.wrong("renderer_data_model.json", one["data_model"])]
                if "send" not in step:
                    continue
                errors = [one["message"]["error"] for one in step.get("sends", []) if "error" in one["message"]]
                refused = [one for one in errors if one["code"] in ("VALIDATION_FAILED", "CATALOG_NOT_FOUND", "INVALID_RESERVED_KEY", "INVALID_FUNCTION_CALL") and not one["message"].endswith(OURS)]
                for message in messages(step["send"]):
                    taken += 1
                    body = next((value for key, value in message.items() if key != "version" and isinstance(value, dict)), {}) if isinstance(message, dict) else {}
                    components = body.get("components")
                    parts = isinstance(components, list) and components
                    # The components are looked at one by one, as they are taken one by one
                    plain = {key: ({**value, "components": [{"id": "x", "component": "X"}]} if parts and isinstance(value, dict) and "components" in value else value) for key, value in message.items()} if isinstance(message, dict) else message
                    found = schemas.wrong("agent_to_renderer.json", plain)
                    whole = [one for one in refused if not one.get("path", "/").startswith("/components/")]
                    if bool(found) != bool([one for one in whole if one["code"] != "CATALOG_NOT_FOUND"]) and "limits" not in case.get("app", {}):
                        wrong.append(f"{where}: A2UI says {found or 'nothing'}, and the case {[one['message'] for one in whole] or 'nothing'}")
                    if "createSurface" in (message if isinstance(message, dict) else {}):
                        surfaces.setdefault(body.get("surfaceId", ""), body.get("catalogId"))
                    if not parts or found or body.get("surfaceId") not in surfaces or "limits" in case.get("app", {}):
                        continue
                    for n, one in enumerate(components):
                        theirs = schemas.component(one, surfaces[body["surfaceId"]])
                        ours = [each["message"] for each in refused if each.get("path", "").split("/")[:3] == ["", "components", str(n)]]
                        if bool(theirs) != bool(ours):
                            wrong.append(f"{where}, component {n}: A2UI says {theirs or 'nothing'}, and the case {ours or 'nothing'}")
    return wrong, sent, taken


def tables(schemas: Schemas) -> list[str]:
    ours = read(HERE / "renderer.json")
    basic = schemas.catalogs[ours["catalogs"]["basic"]]
    wrong = []
    for name, schema in basic["components"].items():
        parts = [schema, *schema.get("allOf", [])]
        has = {key for part in parts for key in part.get("properties", {})} - {"component"} | ({"@checks"} if any("Checkable" in part.get("$ref", "") for part in parts) else set())
        needs = {key for part in parts for key in part.get("required", [])} - {"component"}
        table = ours["basic"].get(name, [])
        if {one["key"] for one in table} != has or {one["key"] for one in table if one.get("required")} != needs:
            wrong.append(f"renderer.json, {name}: has {sorted(has)}, needs {sorted(needs)}")
    for name, schema in basic["functions"].items():
        args = schema["properties"]["args"]
        table = ours["functions"].get(name, [])
        if {one["key"] for one in table} != set(args["properties"]) or {one["key"] for one in table if one.get("required")} != set(args.get("required", [])):
            wrong.append(f"renderer.json, {name}: takes {sorted(args['properties'])}")
    icons = next(one["enum"] for one in basic["components"]["Icon"]["properties"]["name"]["oneOf"] if "enum" in one)
    if sorted([*ours["icons"], *ours["icons_without_a_picture"]]) != sorted(icons):
        wrong.append(f"renderer.json: other icons than {sorted(set(icons) ^ {*ours['icons'], *ours['icons_without_a_picture']})}")
    for name, table in ours["messages"].items():
        body = schemas.message(name)
        if {one["key"] for one in table} != set(body["properties"]) or {one["key"] for one in table if one.get("required")} != set(body.get("required", [])):
            wrong.append(f"renderer.json, {name}: has {sorted(body['properties'])}, needs {body.get('required')}")
    if set(ours["basic"]) != set(basic["components"]) or set(ours["functions"]) != set(basic["functions"]):
        wrong.append("renderer.json hasn't the components and functions of the basic catalog")
    return wrong


def forms() -> list[str]:
    own = Validator(read(HERE / "a2ui.schema.json"))
    files = [HERE / "renderer.json", *sorted((HERE / "cases").glob("*.json"))]
    wrong = [f"{path.name}: {best_match([one]).json_path}: {best_match([one]).message[:200]}" for path in files for one in own.iter_errors(read(path))]
    every = [case["name"] for path in files for case in read(path).get("cases", [])]
    return wrong + [f"two cases are called {name}" for name in sorted(set(every)) if every.count(name) > 1]


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    schemas = Schemas(Path(sys.argv[1]))
    wrong, sent, taken = check(schemas)
    wrong += tables(schemas) + forms()
    print("\n".join(wrong) if wrong else f"The cases go by A2UI's schemas: {taken} messages from an agent, {sent} to it. renderer.json has the basic catalog.")
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
