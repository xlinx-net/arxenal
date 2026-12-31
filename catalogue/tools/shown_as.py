# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Writes shown_as.json from components.json: uv run tools/shown_as.py

What an app may ask for when it wants a control to look like one of our components: for each component that can stand for one
control its kind, and those of its options that are looks and nothing else. And for each that several controls can be together
its parts with the kind of each, and the same of its options. And for each whose value has a type of its own, such as a colour,
that type, how it is written, and what of a field's words it goes by.

    uv run tools/shown_as.py --check

writes nothing. It fails if the file isn't what this would write, or if a case of cases/shown_as.json comes out otherwise.
With --in <directory> it does that to another copy of the catalogue."""

import json
import re
import sys
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent.parent
MOST_LETTERS = 32       # Of a word, such as the name of a card
Table = dict[str, Any]


# --- Writing ------------------------------------------------------------------------------------------------------


def looks(options: list[dict[str, Any]]) -> Table:
    found = {}
    for option in options:
        if option.get("looks"):
            kind = option["values"] if option["type"] == "enum" else "bool" if option["type"] == "bool" else "word"
            found[option["name"]] = {"type": kind, "since": option["since"]}
    return found


def part_of(part: Table) -> Table:
    """What an engine and a device need of it. Which option takes its words is for who writes the device: components.json."""
    found = {key: part[key] for key in ("kind", "optional", "since", "writes", "names", "ends", "step", "takes_step", "times", "unit", "same_as") if key in part}
    for option in ("says", "takes_unit"):
        if option in part:
            found[option] = {"since": part[option]["since"]}
    return found


def rows_of(one: Table) -> Table:
    """What a dial can have in place of a field: rows, each a range that ends and is written as others are. Letters are none, and neither are numbers to the base of 16."""
    if "rows" in one["shows"]["typed"]:
        return {"rows": one["shows"]["typed"]["rows"]}
    each = [part for way in one.get("parts", []) for part in way["each"]]
    return {"rows": "parts"} if each and all("min" in part and "max" in part and "base" not in part for part in each) else {}


def typed_as(one: Table) -> Table:
    """One whose value has a type that xlinx has. Which option takes a word is in components.json."""
    said, options = one["shows"]["typed"], {option["name"]: option for option in one["options"]}

    def what(word: str, of: Table) -> object:
        if "only" in of:
            return sorted(of["only"])
        if of.get("number"):
            return "number"
        option = options.get(of["option"], {})
        return "bool" if word == "empty" or option.get("type") == "bool" else option.get("values", "value")

    found = {key: said[key] for key in ("type", "form", "least", "most", "most_letters", "empty", "unknown", "edits", "shows", "only_if", "ends", "without_first", "without_last", "begins_with_one") if key in said}
    takes = {word: {"type": what(word, of), "since": of["since"]} | ({"more": {"type": sorted(of["more"]["only"]), "since": of["more"]["since"]}} if "more" in of else {}) for word, of in said["takes"].items()}
    return found | {"takes": takes} | rows_of(one) | {"options": looks(one["options"]), "since": one["since"]}


def table(catalogue: dict[str, Any]) -> Table:
    components: Table = {}
    together: Table = {}
    typed: Table = {}
    without_type: Table = {}
    without: dict[str, list[str]] = {}
    for one in catalogue["components"]:
        shows = one["shows"]
        if "none" in shows:
            without.setdefault(shows["none"], []).append(one["name"])
            if "type" in shows.get("typed", {}):
                typed[one["name"]] = typed_as(one)
            elif "typed" in shows:
                without_type[one["name"]] = {key: shows["typed"][key] for key in ("needs", "edits", "shows")} | {"since": one["since"]}
            continue
        if "parts" in shows:
            together[one["name"]] = {"parts": {part["name"]: part_of(part) for part in shows["parts"]}, "options": looks(one["options"])}
            if "parts" in one.get("also", []):
                since = {each["name"]: {"since": each["since"]} for each in catalogue["common_options"]["parts"]}
                together[one["name"]] |= {"dim": since["disabled_parts"], "named": since["part_names"]}
            continue
        entry: Table = {"kind": shows["kind"], "options": looks(one["options"])}
        if "items" in shows:
            items = shows["items"]
            of = next(each for each in one["options"] if each["name"] == items["in"])
            entry |= {"item": looks(of.get("fields", [])), "window": items["window"], "most": items["most"]}
        entry |= shows.get("choices", {})
        components[one["name"]] = entry
    return {"v": catalogue["v"], "generated_by": "tools/shown_as.py", "components": components, "together": together, "typed": typed, "without_type": without_type, "without_kind": dict(sorted(without.items()))}


def written(made: Table) -> str:
    """One line for each component, as somebody reads what changed."""
    def lines(of: Table) -> str:
        return ",\n".join(f"    {json.dumps(name)}: {json.dumps(each)}" for name, each in of.items())

    maps = ",\n".join(f'  "{name}": {{\n{lines(made[name])}\n  }}' for name in ("components", "together", "typed", "without_type", "without_kind"))
    return f'{{\n  "v": {made["v"]},\n  "generated_by": {json.dumps(made["generated_by"])},\n{maps}\n}}\n'


# --- What a device gets -------------------------------------------------------------------------------------------


def fits(option: Table, value: object) -> bool:
    if option["type"] == "bool":
        return isinstance(value, bool)
    if not isinstance(value, str) or not 0 < len(value) <= MOST_LETTERS:
        return False
    return option["type"] == "word" or value in option["type"]


def known(asked: Table, options: Table, version: int) -> Table:
    found = {name: value for name, value in asked.items() if name in options and options[name]["since"] <= version and fits(options[name], value)}
    if asked.get("face_up") is False:       # Which one it is nobody says, also if the app did
        found.pop("card", None)
    return found


def gets(made: Table, control: Table, device: Table) -> Table:
    """What a device is told of what an app asked for. `shown_as` is null if it shows the plain kind."""
    asked, items = control["shown_as"], control.get("items", [])
    name = asked.get("component")
    one, drawn = made["components"].get(name), device.get("components", {}).get(name)
    total = control.get("total", len(items))
    plain: Table = {"shown_as": None} | ({"items": [None] * len(items)} if control["kind"] == "list" else {})
    if one is None or drawn is None or one["kind"] != control["kind"]:
        return plain
    room = min(drawn.get("items", one["most"]), one["most"]) if "most" in one else 0
    if one["kind"] == "list" and not one["window"] and total > room:
        return plain
    if one["kind"] == "choice" and "options" in control and (not 0 < control["options"] <= room or ("selected" in control and control["selected"] is None and one.get("none", {"since": device["arxenal"] + 1})["since"] > device["arxenal"])):
        return plain                        # There are too many, or none is chosen and it would show one as if it were
    found: Table = {"shown_as": {"component": name} | known(asked, one["options"], device["arxenal"])}
    if one["kind"] == "list":
        found["items"] = [known(each or {}, one["item"], device["arxenal"]) or None for each in items]
        found["at_once"] = min(total, room)
    return found


def goes_in(ends: float, each: float) -> bool:
    """Whether steps so large go in there a whole number of times."""
    times = ends / each if each > 0 else 0
    return times >= 1 - 1e-6 and abs(times - round(times)) < 1e-6


def fits_part(part: Table, way: Table, others: dict[str, Table], version: int) -> bool:
    """Whether the component can draw this range as that part, without writing a number that isn't so. `way` is what the range says of itself: min, max, step or steps, unit, and has_says if the app has words of its own for it."""
    takes_words = "says" in part and part["says"]["since"] <= version
    if part.get("same_as") in others and any(way.get(key) != others[part["same_as"]].get(key) for key in ("min", "max", "step", "steps", "scale", "unit")):
        return False
    if way.get("has_says"):
        return takes_words                      # It is a place then, whatever its ends are
    if "ends" not in part:
        return "steps" not in way or takes_words            # With a scale it is a place, and the device makes its words of the value and the unit
    if "steps" in way or [way["min"], way["max"]] not in part["ends"] or way.get("unit", "") != part.get("unit", way.get("unit", "")):
        return False
    return part.get("takes_step", False) or goes_in(part["step"], way.get("step", 1))


def is_whole(one: Table, its: list[Table], version: int) -> bool:
    """Whether these controls are the component: each is a part of it, of the right kind and once, none is missing that has to be there, all are in one section, and each range is one that the component can draw. One alone isn't several."""
    said = [control.get("part") for control in its]
    if len(its) < 2 or len(set(said)) != len(said) or len({control.get("group") for control in its}) != 1:
        return False
    if any(control.get("part") not in one["parts"] or one["parts"][control["part"]]["kind"] != control["kind"] for control in its):
        return False
    ways = {control["part"]: control["way"] for control in its if "way" in control}
    if any(one["parts"][name]["since"] > version for name in said) or not all(fits_part(one["parts"][name], way, ways, version) for name, way in ways.items()):
        return False
    return all(part.get("optional") or name in said for name, part in one["parts"].items())


def gets_together(made: Table, page: Table, device: Table) -> Table:
    """What a device is told of a page on which several controls are one thing. Of one that it isn't told of it has the controls, as ever."""
    found: Table = {"together": [], "controls": [{"id": control["id"]} | ({"dim": True} if control.get("can_change") is False else {}) for control in page["controls"]]}
    told = {control["id"]: control for control in found["controls"]}
    for whole in page["together"]:
        asked = whole["shown_as"]
        one = made["together"].get(asked.get("component"))
        its = [control for control in page["controls"] if control.get("together") == whole["id"]]
        if one is None or asked["component"] not in device.get("components", {}) or not is_whole(one, its, device["arxenal"]):
            continue
        found["together"].append({"id": whole["id"], "shown_as": {"component": asked["component"]} | known(asked, one["options"], device["arxenal"])})
        for control in its:
            told[control["id"]] |= {"together": whole["id"], "part": control["part"]}
    return found


def in_order(value: str) -> tuple[int, tuple[int, ...] | str]:
    """Numbers by how large they are, also those of a time and of a length of time, and dates as they are written."""
    return (0, tuple(map(int, value.split(":")))) if re.fullmatch(r"[0-9]+(:[0-9]+)*", value) else (1, value)


def seconds_of(value: str) -> int:
    hours, minutes, seconds = map(int, value.split(":"))
    return (hours * 60 + minutes) * 60 + seconds


def as_seconds(value: str) -> int:
    """A time of a day. One without seconds is on the minute, only to compare it."""
    return seconds_of(value if value.count(":") == 2 else value + ":00")


def as_length(seconds: int) -> str:
    """A length of time as it goes over the wire: 1:30:00."""
    return f"{seconds // 3600}:{seconds // 60 % 60:02}:{seconds % 60:02}"


def written_as(one: Table, value: object) -> bool:
    """Whether it is written as a value of this type. Letters are code points, which is what Python counts."""
    if not isinstance(value, str) or value == "":
        return value == "" and one["empty"]
    return re.fullmatch(one["form"], value, re.A) is not None and len(value) <= one.get("most_letters", len(value))


def is_there(one: Table, value: object, version: int) -> bool:
    """Whether the component has a way to show it at all: a value, that there is none, which is the empty text, or that nobody knows it, which is null."""
    if value is None:
        return one.get("unknown", {"since": version + 1})["since"] <= version
    return value != "" or (one["empty"] and one["takes"].get("empty", one)["since"] <= version)


def takes_it(take: Table, limit: object, version: int) -> bool:
    """Whether a component goes by this word with what the field says of it, on a device of that round."""
    if take["since"] > version:
        return False
    if not isinstance(take["type"], list):
        return True
    more = take.get("more", {"type": [], "since": version})
    return limit in take["type"] or (limit in more["type"] and more["since"] <= version)


def has_as_many(one: Table, asked: Table, value: str | None) -> bool:
    """Of bytes there are always as many as the field says, or as its value has: without either nobody knows how many to draw."""
    has = len(value or "") // 2
    return one["type"] != "bytes" or (has or asked.get("bytes", 0) > 0) and has in (0, asked.get("bytes", has))


def can_be(one: Table, field: Table, version: int) -> bool:
    """Whether the component can show what this field has, and lets nobody enter what the field says won't do."""
    if (one.get("only_if") == "private") != bool(field.get("private")):
        return False                        # A private one says only that there is one, and no other component can show that
    limits = {word: limit for word, limit in field.get("limits", {}).items() if one["edits"]}      # One that only shows it goes by none
    asked = limits | ({"alpha": True} if field.get("alpha") else {})
    for word, limit in asked.items():
        take = one["takes"].get(word)
        if take is None or not takes_it(take, limit, version):
            return False
    value = field.get("value")
    ends = [asked[word] for word in ("first", "last", "min", "max") if word in asked]
    own = one | ({"form": one["ends"]} if "ends" in one else {})
    if not all(written_as(own, end) for end in ends) or not (is_there(one, value, version) or field.get("mark") is not None):
        return False
    if value == "" and one.get("begins_with_one") and not asked.get("empty"):
        return False                        # It would show one of its own
    if value and not written_as(one, value):
        return False
    if value and one["type"] == "date" and one.get("begins_with_one") and not asked.get("first", one.get("without_first", value)) <= value <= asked.get("last", one.get("without_last", value)):
        return False                        # It would show the nearest day that will do
    if not has_as_many(one, asked, value) or (field["type"] == "prefix" and value and int(value) > (128 if asked.get("version") == 6 else 32)):
        return False
    ends += [value] if value else []
    if field["type"] == "duration" and any(seconds_of(end) % asked.get("step", 1) for end in ends):
        return False                        # It would be shown without its seconds
    if field["type"] == "time" and one["edits"]:
        if value and "step" in asked and (value.count(":") == 2) != (asked["step"] < 60):
            return False                    # Its seconds would go, or some would come
        if "first" in asked and "last" in asked and as_seconds(asked["last"]) < as_seconds(asked["first"]):
            return False                    # A night, which isn't a time of one day: nothing would do
    return all(("least" not in one or in_order(one["least"]) <= in_order(end)) and ("most" not in one or in_order(end) <= in_order(one["most"])) for end in ends)


def of_type(made: Table, field: Table) -> Table:
    return {name: one for name, one in made["typed"].items() if one["type"] == field["type"]}


def has_rows(made: Table, one: Table, field: Table) -> bool:
    """Whether rows of numbers have all of the value. A time with seconds needs one for them: none opens that would lose them (270)."""
    if "rows" not in one:
        return False
    with_seconds = field["type"] == "time" and str(field.get("value") or "").count(":") == 2
    return not with_seconds or "second" in made["together"][one["rows"]]["parts"]


def gets_typed(made: Table, field: Table, device: Table) -> Table:
    """What a device is told of a field. `row`: the words in a plain row, null if there are none. `enter`: how somebody changes it there: "whole", in "rows" of numbers, or not at all. `field`: its value and limits, for a device that takes or draws them."""
    those, says = of_type(made, field), field.get("says")
    if not those:                           # The value could be a secret for all that anybody here knows
        return {"row": says, "enter": None, "field": None, "shown_as": None}
    if field.get("private") and field.get("value") != "":       # An app that sends it all the same is wrong, and nobody hears of it. That there is none may be known
        field = {key: value for key, value in field.items() if key != "value"}
    can = field.get("enabled") is not False
    whole = can and field["type"] in device.get("enters", [])
    rows = can and not field.get("private") and any(has_rows(made, one, field) for one in those.values())
    asked = field.get("shown_as", {})
    name = asked.get("component")
    one = those.get(name)
    version = device["arxenal"]
    drawn = one is not None and name in device.get("components", {}) and one["since"] <= version and one["edits" if whole else "shows"] and can_be(one, field, version)
    return {
        "row": says if says is not None else field.get("value") or None,
        "enter": "whole" if whole else "rows" if rows else None,
        "field": {key: field[key] for key in ("type", "value", "alpha", "private", "mark", "limits") if key in field} if whole or drawn else None,
        "shown_as": {"component": name} | known(asked, one["options"], version) if one and drawn else None,
    }


def comes_of(made: Table, field: Table, entered: Table, kit: Table) -> Table | None:
    """What an engine and an app make of what somebody entered, after the kit said what it is. Null: it never left the device."""
    those = of_type(made, field)
    if not those:
        return {"refused": "op.unsupported"}
    if entered.get("unchecked"):            # By a device that sends whatever was typed
        nothing = entered["typed"] == "" and not field.get("limits", {}).get("empty")
        if "why" in kit or nothing or not all(written_as(one, entered["typed"]) for one in those.values()):
            return {"refused": "op.bad_args"}
        value = entered["typed"]
    elif "why" in kit:
        return None
    else:
        value = kit["takes"]
    if field.get("live"):                   # A turn is made for the view that it was seen in, as every turn is
        return {"set": {"value": value}}
    is_now = field.get("draft", field.get("value"))
    if field.get("private") and is_now is None:
        is_now = field.get("mark")          # That stands for the value, which nobody here has, so nobody can tell whether it is so already
    elif value == is_now:
        return {"so_already": True}
    if entered["from"] != is_now:
        return {"refused": "op.value_changed"}
    return {"set": {"value": value, "from": entered["from"]}} | ({"into": "form"} if "draft" in field else {})


def as_the_kit_writes(made: Table, where: Path) -> list[str]:
    """Whether what the kit gives back is in the form that the table says: from the cases of each component, with whatever options. A length of time it gives in seconds, and who sends that writes it."""
    wrong = []
    for name, one in made["typed"].items():
        path = where / f"cases/{name}.json"
        cases = json.loads(path.read_text()) if path.exists() else {}
        for way in [cases, *cases.get("with", [])]:
            for each in [*way.get("dial", []), *way.get("typing", [])]:
                value = as_length(int(each["value"])) if one["type"] == "duration" and each["value"] else each["value"]
                if not written_as(one, value) and way.get("options", {}).get("separator") is None:
                    wrong.append(f"{name}: the kit gives back {each['value']!r}, and its form is {one['form']}")
    return wrong


def play(made: Table, cases: Table) -> list[str]:
    wrong = []
    for case in cases["typed"]:
        if (given := gets_typed(made, case["field"], case["device"])) != case["gets"]:
            wrong.append(f"{case['name']}: {json.dumps(given)}, and it should be {json.dumps(case['gets'])}")
    for case in cases["entered"]:
        if (given := comes_of(made, case["field"], case["entered"], case["kit"])) != case["engine"]:
            wrong.append(f"{case['name']}: {json.dumps(given)}, and it should be {json.dumps(case['engine'])}")
    for case in cases["asked"] + cases["together"]:
        given = gets(made, case["control"], case["device"]) if "control" in case else gets_together(made, case["page"], case["device"])
        if given != case["gets"]:
            wrong.append(f"{case['name']}: {json.dumps(given)}, and it should be {json.dumps(case['gets'])}")
    return wrong


def main() -> int:
    arguments = sys.argv[1:]
    where = HERE
    if "--in" in arguments:
        at = arguments.index("--in")
        where = Path(arguments[at + 1])
        del arguments[at:at + 2]
    if arguments not in ([], ["--check"]):
        print(__doc__, file=sys.stderr)
        return 2
    made = table(json.loads((where / "components.json").read_text()))
    text, path = written(made), where / "shown_as.json"
    if not arguments:
        path.write_text(text)
        return 0
    wrong = [] if path.exists() and path.read_text() == text else [f"{path} isn't what components.json says: uv run tools/shown_as.py"]
    cases = json.loads((where / "cases/shown_as.json").read_text())
    wrong += as_the_kit_writes(made, where) + play(made, cases)
    if wrong:
        print("\n".join(wrong), file=sys.stderr)
        return 1
    print(f"{len(made['components'])} components for one control, {len(made['together'])} for several, {sum(map(len, made['without_kind'].values()))} for none, {sum(len(cases[of]) for of in ('asked', 'together', 'typed', 'entered'))} cases")
    print(f"Of those for none {len(made['typed'])} for a value of a type, and {len(made['without_type'])} for one of a type that there isn't yet")
    return 0


if __name__ == "__main__":
    sys.exit(main())
