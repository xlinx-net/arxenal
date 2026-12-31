"""Puts what the kit knows itself into components.json: run.sh components.

The rest of that file is written by hand. From the kit come, for each component: `dial` but for its stops where they
depend on what is in it, `operations`, `parts`, `shows` and `looks`. What is by hand is compared with the headers: every option has to be
there, in its order and with its default, and has to say `since` when it is there."""

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
# Where the struct isn't called after the class
STRUCTS = {
    "toggle": "SwitchOptions", "ipv4_field": "Ipv4Options", "ipv6_field": "Ipv6Options", "prefix_field": "PrefixOptions", "mask_field": "MaskOptions",
    "cidr_field": "CidrOptions", "port_field": "PortOptions", "mac_field": "MacOptions", "host_field": "HostOptions", "time_picker": "TimeOptions",
    "color_picker": "ColorOptions",
}
ENUM = re.compile(r"^[A-Za-z0-9:]+::([A-Za-z0-9]+)$")


def records() -> dict[str, dict[tuple[str, str], str]]:
    """The names of the structs in the lists of options, by header, struct and option: points of a chart are a list of `point`."""
    found: dict[str, dict[tuple[str, str], str]] = {}
    for header in HERE.glob("*.hpp"):
        text = re.sub(r"//[^\n]*", "", header.read_text())
        for name, body in re.findall(r"struct (\w+Options) \{(.*?)\n\};", text, re.S):
            for kind, option in re.findall(r"std::vector<(?:measures::)?([A-Z]\w+)>\s+(\w+)", body):
                found.setdefault(header.name, {})[(name, option)] = re.sub(r"(?<!^)([A-Z])", r"_\1", kind).lower()
    return found


RECORDS = records()


def structs() -> dict[str, dict[str, str | None]]:
    found: dict[str, dict[str, str | None]] = {}
    for header in sorted(HERE.glob("*.hpp")):
        text = re.sub(r"//[^\n]*", "", header.read_text())
        for name, body in re.findall(r"struct (\w+Options) \{(.*?)\n\};", text, re.S):
            fields: dict[str, str | None] = {}
            for line in (one.strip() for one in body.split(";")):
                if not line:
                    continue
                # type a = x, b = y, or type a{}, b{}
                match = re.match(r"^((?:const )?[A-Za-z_:0-9]+(?:<.*>)?\s*\*?)\s*(.*)$", line, re.S)
                assert match, line
                for each in re.split(r",\s*(?![^{]*\})", match.group(2)):
                    part = re.match(r"^(\w+)\s*(?:=\s*(.*)|\{(.*)\})?$", each.strip(), re.S)
                    assert part, (name, line)
                    fields[part.group(1)] = part.group(2)
            found[name] = fields
    return found


def same(option: dict, given: str | None, zones: dict) -> bool:
    default = option.get("default")
    if option["type"] == "scale":
        return default is None and given in (None, "{}")
    if given and given.endswith("()"):          # A function gives it, and the kit said what
        return default == zones[given[:-2]]
    if given is None or given in ("{}", "nullptr"):
        return default in ("", [], {}, None) or option["type"] == "date"
    if given in ("FILL", "NATURAL"):
        return default == {"FILL": "fill", "NATURAL": "natural"}[given]
    if given in ("true", "false"):
        return default == (given == "true")
    if given.startswith('"'):
        return default == given[1:-1]
    if given.startswith("'"):
        return default == given[1:-1]
    if enum := ENUM.match(given):
        return isinstance(default, str) and default == re.sub(r"(?<!^)([A-Z])", r"_\1", enum.group(1)).lower()
    if option["type"] == "color":
        return int(str(default)[1:], 16) == int(given, 16)
    if option["name"] == "separator":
        return default == ""
    return float(default) == float(given.rstrip("f"))       # type: ignore[arg-type]


def unsaid(method: dict) -> list[str]:
    """A choice or a record that a method takes or gives has to say what it can be."""
    needs = {"enum": "values", "list<enum>": "values", "record": "fields", "list<record>": "fields"}
    wrong = []
    if (need := needs.get(method.get("returns", ""))) and need not in method:
        wrong.append(f"{method['name']}() gives a {method['returns']}, and has no {need}")
    for arg in method["args"]:
        if (need := needs.get(arg["type"])) and need not in arg:
            wrong.append(f"{method['name']}() takes {arg['name']}, a {arg['type']}, and has no {need}")
        wrong += [f"{method['name']}(): {each}" for each in unsaid({"name": arg["name"], "args": arg.get("args", []), **{key: arg[key] for key in ("returns", "values", "fields") if key in arg}})]
    return wrong


KINDS = {"action", "toggle", "choice", "range", "list", "reading"}
REASONS = {"container", "over", "either", "repeats", "one_after_another", "input_only", "confirms", "typed", "measured", "needs_more", "message", "nameless", "decoration"}
EMPTY_BY_ITSELF = {"clock"}       # Without an option for it. test_typed tries all of them
# Never a look, whatever shown.hpp says: how large it is, what a hand does there, what the control itself says, and whether a person sees what it is
NO_LOOKS = {
    "size", "width", "height", "length", "rows", "gap", "picks", "most", "endless", "sprung", "takes_hold", "pickup", "must_reach", "loops", "by_digit", "primary", "loading", "disabled", "hidden",
    "value", "min", "max", "step", "items", "cards", "label", "id", "unit", "on", "chosen", "count", "shows_label", "shows_value", "shows_count",
}


def without_since(options: list[dict], v: int, first: int, where: str) -> list[str]:
    """What doesn't say which catalogue brought it. A device with an older one doesn't hear of it, so nobody may guess."""
    wrong = []
    for option in options:
        since, name = option.get("since"), f"{where}.{option['name']}"
        if since is None:
            wrong.append(f'{name} doesn\'t say since when it is there. A new one gets "since": {v}')
        elif not first <= since <= v:
            wrong.append(f"{name} is there since {since}, which can't be: from {first} to {v}")
        wrong += without_since(option.get("fields", []), v, since or first, name)
    return wrong


def mark_looks(options: list[dict], looks: list[str], where: str) -> list[str]:
    wrong = [f"{where} has no {name} that could be looks" for name in looks if name not in {each["name"] for each in options}]
    for option in options:
        option.pop("looks", None)
        if option["name"] in looks:
            option["looks"] = True
            if option["name"] in NO_LOOKS or option["type"] not in ("bool", "enum", "string", "icon", "color"):
                wrong.append(f"{where}.{option['name']} can't be looks")
    return wrong


def put_shows(one: dict, shows: dict) -> None:
    order = list(one)
    one["shows"] = shows
    if "shows" not in order:                        # Beside what it is to others
        for key in order[order.index("is_note" if "is_note" in one else "is") + 1:]:
            one[key] = one.pop(key)


def add_shows(one: dict, shown: list[dict]) -> list[str]:
    """`shows` of a component, and `looks` of its options, as shown.hpp has them: held to what the component says it is."""
    name = one["name"]
    if len(shown) != 1:
        return [f"{name} is in shown.hpp {len(shown)} times, and has to be there once: with its kind, or why it has none"]
    said, wrong = shown[0], []
    what = said["is"]
    offers = one["is"]
    if what in KINDS:
        # Those of one way to make it. A hand of cards gets its second one with an option that nobody can ask for
        alone = {tuple(each["kind"] for each in one["operations"] if each["entry"] == entry) for entry in (each["entry"] for each in one["operations"])}
        if offers == "none" and what != "reading" or offers != "none" and (what,) not in alone:
            wrong.append(f"{name} can't show a {what}: to others it is {offers}")
        if isinstance(offers, list) and any(len(each) == 1 and each[0] != what for each in alone):
            wrong.append(f"{name} is of several kinds, so not of one")
        if (what == "list") != ("items" in said):
            wrong.append(f"{name}: a list says which option has its items, and nothing else does")
    elif what not in REASONS:
        wrong.append(f"{name}: {what} is no kind and no reason")
    elif said["looks"]:
        wrong.append(f"{name} has no kind, so nobody can ask for its looks")
    for reason, so in (("container", one["children"] != "none" and not one["over"]), ("over", one["over"]), ("measured", "sensor" in one.get("also", []) or name == "signal")):
        if (what == reason) != so:
            wrong.append(f"{name}: {what} in shown.hpp, which doesn't go with what it is here")
    shows: dict = {"kind": what} if what in KINDS else {"none": what}
    wrong += mark_looks(one["options"], said["looks"], name)
    for option in one["options"]:
        wrong += mark_looks(option.get("fields", []), said["of_item"] if option["name"] == said.get("items") else [], f"{name}.{option['name']}")
    if "items" in said:
        if said["items"] not in {option["name"] for option in one["options"]} or said["most"] < 1:
            wrong.append(f"{name}: shown.hpp doesn't say what its items are, or how many")
        shows["items"] = {"in": said["items"], "window": said["window"], "most": said["most"]}
    if (what == "choice") != ("always_one" in said):
        wrong.append(f"{name}: a choice says how many options it takes and whether one is always chosen, and nothing else does")
    elif what == "choice":
        chosen = next(option for option in one["options"] if option["name"] == "chosen")
        shows["choices"] = {"most": said["most"]} | ({} if said["always_one"] else {"none": {"since": chosen["since"]}})
        if "fits" not in {method["name"] for method in one["methods"]}:
            wrong.append(f"{name} has no fits(), so no device can tell whether the options do")
    if "note" in said:
        shows["note"] = said["note"]
    put_shows(one, shows)
    return wrong


def add_typed(one: dict, said: list[dict], common: dict) -> list[str]:
    """What a component with a value of a type of its own is to xlinx, beside `none: typed`: the type, and what it does with it. Or which type it would need."""
    name = one["name"]
    if (one["shows"].get("none") == "typed") != (len(said) == 1) or len(said) > 1:
        return [f"{name} is in typed() {len(said)} times, and is {one['shows']}: what is typed is there once, and nothing else"]
    if not said:
        return []
    it, wrong = said[0], []
    options = {option["name"]: option for option in [*(each for group in one.get("also", []) for each in common[group]), *one["options"]]}
    typed: dict = {key: it[key] for key in ("type", "needs", "form", "least", "most", "most_letters", "gives", "rows", "note", "only_if", "ends", "without_first", "without_last", "begins_with_one") if key in it}
    if ("type" in it) == ("needs" in it) or ("type" in it) != ("form" in it):
        wrong.append(f"{name}: a type of xlinx with its form, or the one that it would need")
    if "type" not in it and (it["looks"] or it["takes"]):
        wrong.append(f"{name} has no type, so nobody can ask for it")
    for end in (it[key] for key in ("least", "most", "without_first", "without_last") if key in it):
        if not re.fullmatch(it["form"], end, re.A):
            wrong.append(f"{name}: {end} isn't written as its form says")
    if it.get("begins_with_one") and not it["empty"]:
        wrong.append(f"{name} never has none, so it needn't say that it begins with one")
    # What offers nothing to others can't be set by them either, and by no hand
    typed |= {"edits": one["is"] != "none", "shows": it["shows"]}
    if "type" in it:
        typed |= {"empty": it["empty"]} | ({"unknown": {"since": it["unknown"]}} if "unknown" in it else {}) | {"takes": {}}
        value = options.get("entered", options.get("value"))         # What is kept elsewhere has only that in its place
        if value is not None and ("unknown" in it) != bool(value.get("nullable")):
            wrong.append(f"{name}: whether nobody may know it isn't the same in typed() and in its value")
        if it["empty"] != ("allow_empty" in options or name in EMPTY_BY_ITSELF):
            wrong.append(f"{name}: empty is {it['empty']} in typed(), which its options don't say")
    for word, take in it["takes"].items():
        option = options.get(take["option"])
        if option is None:
            wrong.append(f"{name} has no option {take['option']} for {word}")
        else:
            typed["takes"][word] = take | {"since": options[take.get("before", take["option"])]["since"]}
            if "more" in take:                  # Since the option itself is there
                typed["takes"][word]["more"] = {"only": take["more"], "since": option["since"]}
            if ("not" in take or "only" in take and option["type"] not in ("int", "enum") or word == "empty") and option["type"] != "bool":
                wrong.append(f"{name}: {take['option']} is no switch, and {word} needs one")
    if it.get("empty") and it["shows"] and typed["edits"] and "type" in it and "empty" not in it["takes"]:
        wrong.append(f"{name} can be empty, and nobody can say whether it may be")
    wrong += mark_looks(one["options"], it["looks"], name)
    one["shows"]["typed"] = typed
    return wrong


def check_types(catalogue: dict) -> list[str]:
    """All components of a type write it alike, and what makes rows of it is a component of several controls."""
    forms: dict[str, str] = {}
    whole = {one["name"] for one in catalogue["components"] if "parts" in one["shows"]}
    typed = {one["name"]: one["shows"]["typed"] for one in catalogue["components"] if "typed" in one["shows"]}
    wrong = [f"{name}: {it['type']} has another form elsewhere" for name, it in typed.items() if "type" in it and forms.setdefault(it["type"], it["form"]) != it["form"]]
    wrong += [f"{name}: {it['needs']} is a type that there is" for name, it in typed.items() if it.get("needs") in forms]
    return wrong + [f"{name}: {it['rows']} isn't several controls" for name, it in typed.items() if "rows" in it and it["rows"] not in whole]


def option_at(path: str, one: dict, catalogue: dict) -> dict | None:
    """An option by its path: `low_says`, `stages.time_says`, or one of another component, `xy_field.targets.says`."""
    names = path.split(".")
    others = {each["name"]: each for each in catalogue["components"]}
    options = one["options"]
    if names[0] in others:
        options = others[names.pop(0)]["options"]
    for i, name in enumerate(names):
        found = next((each for each in options if each["name"] == name), None)
        if found is None or i + 1 == len(names):
            return found
        options = found.get("fields", [])
    return None


def add_together(one: dict, whole: dict, catalogue: dict) -> list[str]:
    """The same for a component that several controls are together: its parts are held to what one offers that the kit made with all of them, and with only those that have to be there."""
    name, wrong, parts = one["name"], [], []
    if one["children"] != "none" or one["over"]:
        wrong.append(f"{name} is several controls in shown.hpp, and here it has children or lies over others")
    for part in whole["parts"]:
        ending = part.get("of", "-" + part["name"].replace("_", "-"))
        said = {"name": part["name"], "kind": part["kind"]} | ({"optional": True} if part["optional"] else {}) | {"of": "<id>" + ending, "since": part.get("since", one["since"])}
        if "says" in part:
            option = option_at(part["says"], one, catalogue)
            if option is None:
                wrong.append(f"{name}.{part['name']}: there is no option {part['says']} for its words")
            else:
                said["says"] = {"option": part["says"], "since": option["since"]}
        if "takes_unit" in part:
            option = option_at(part["takes_unit"], one, catalogue)
            if option is None:
                wrong.append(f"{name}.{part['name']}: there is no option {part['takes_unit']} for its unit")
            else:
                said["takes_unit"] = {"option": part["takes_unit"], "since": option["since"]}
        parts.append(said | {"writes": part["writes"], "names": part["names"]} | {key: part[key] for key in ("ends", "step", "takes_step", "times", "unit", "same_as") if key in part})
        if "same_as" in part and part["same_as"] not in [each["name"] for each in whole["parts"]]:
            wrong.append(f"{name}.{part['name']}: there is no part {part['same_as']} that it could be the same as")
    if len({part["name"] for part in parts}) != len(parts) or sum("optional" not in part for part in parts) < 1 or len(parts) < 2:
        wrong.append(f"{name}: two parts or more, each once, and one of them has to be there")
    for made, there in (("all", parts), ("least", [part for part in parts if "optional" not in part])):
        offered = [("<id>" + each["of"], each["kind"]) for each in whole.get(made, [])]
        if offered != (said := [(part["of"], part["kind"]) for part in there]):
            wrong.append(f"{name}: made with {made} of its parts it offers {offered}, and shown.hpp has {said}")
            continue
        for part, is_ in zip(there, whole[made]):       # The numbers come from the component
            low, high = part.get("ends", [[None, None]])[0]
            if low is not None and [round(end * part.get("times", 1), 6) for end in (low, high)] != [is_["min"], is_["max"]]:
                wrong.append(f"{name}.{part['name']} goes from {is_['min']} to {is_['max']} in the kit, and shown.hpp has {low} to {high}")
    wrong += mark_looks(one["options"], whole["looks"], name)
    for option in one["options"]:
        wrong += mark_looks(option.get("fields", []), [], f"{name}.{option['name']}")
    put_shows(one, {"parts": parts} | ({"note": whole["note"]} if "note" in whole else {}))
    return wrong


def main() -> int:
    facts = json.loads(Path(sys.argv[1]).read_text())
    path = Path(sys.argv[2])
    catalogue = json.loads(path.read_text())
    catalogue["v"] = facts.pop("v")             # The kit says which round it is made from, to an app as well
    given, zones, shown = facts.pop("given"), facts.pop("zones"), facts.pop("shown")
    wholes = {one["name"]: one for one in facts.pop("wholes")}
    typed = facts.pop("typed")
    headers, wrong = structs(), []
    common = catalogue["common_options"]
    names = [one["name"] for one in catalogue["components"]]
    wrong += [f"shown.hpp has {one['name']}, which there isn't" for one in [*shown, *wholes.values(), *typed] if one["name"] not in names]
    wrong += [f"{one['name']} is in shown() and in wholes()" for one in shown if one["name"] in wholes]
    for group, options in common.items():
        wrong += without_since(options, catalogue["v"], 1, group)
    if set(names) != set(facts) or len(names) != len(set(names)):
        wrong.append(f"other components than the kit has: {sorted(set(names) ^ set(facts))}")
    for one in catalogue["components"]:
        name, fact = one["name"], facts.get(one["name"], {})
        header = (HERE / one["header"]).read_text()
        if not re.search(rf"^(?:Ref<{one['class']}>) {name}\(", header, re.M):
            wrong.append(f"{name}: {one['header']} has no function of that name that makes a {one['class']}")
        struct = headers.get(STRUCTS.get(name, one["class"] + "Options"))
        by_arguments = name in ("icon_button",) or struct is None
        for option in one["options"]:               # What a list has in it is called what it is called in C++
            if "fields" in option and (kind := RECORDS.get(one["header"], {}).get((STRUCTS.get(name, one["class"] + "Options"), option["name"]))):
                option["record"] = kind
        if not by_arguments:
            assert struct
            options = one["options"] + [each for group in one.get("also", []) for each in common[group]]
            named = [each["name"] for each in options]
            for option in options:
                if option["name"] not in struct:
                    wrong.append(f"{name}.{option['name']} isn't in the header")
                elif "default" in option and not same(option, struct[option["name"]], zones):
                    wrong.append(f"{name}.{option['name']} is {option['default']!r} here and {struct[option['name']]!r} in the header")
            wrong += [f"{name}.{field} is missing here" for field in struct if field not in named]
            own = [each["name"] for each in one["options"]]
            if own != [field for field in struct if field in own]:
                wrong.append(f"{name}: its options are in another order than in the header")
        dial = one["dial"]
        if isinstance(dial["stops"], int) and dial["stops"] != fact["dial"]["stops"]:
            wrong.append(f"{name}: {dial['stops']} stops here, and {fact['dial']['stops']} in the kit")
        if isinstance(dial["stops"], str) and fact["dial"]["stops"] == 0:
            wrong.append(f"{name}: no stops in the kit")
        note = dial.get("note")
        one["dial"] = {"stops": dial["stops"], "holds": fact["dial"]["holds"], "lets_go_by_itself": fact["dial"]["lets_go_by_itself"], "goes_further_when_fast": fact["dial"]["goes_further_when_fast"]}
        if note:
            one["dial"]["note"] = note
        one["dial"]["entry"] = fact["dial"]["entry"]
        one["dial"]["counted"] = fact["dial"]["counted"]
        if not one["dial"]["counted"]:
            del one["dial"]["counted"]
        for each in one["dial"].get("counted", []):         # What the page files may say, these may say
            unknown = set(each["entry"]) - {option["name"] for option in one["options"]} - {option["as_data"]["name"] for option in one["options"] if "as_data" in option} - {"component"}
            wrong += [f"{name}: {each['entry']} has {what}" for what in sorted(unknown)]
        one["operations"] = fact["operations"]
        kinds = {each["kind"] for each in fact["operations"] if each["of"] != "back"}
        said = set([one["is"]] if isinstance(one["is"], str) else one["is"]) - {"none"}
        if kinds != said:
            wrong.append(f"{name}: says it is {sorted(said)}, and the kit offers {sorted(kinds)}")
        one.pop("parts", None)
        if "parts" in fact:
            one["parts"] = fact["parts"]
        wrong += without_since(one["options"], catalogue["v"], one["since"], name)
        wrong += add_together(one, wholes[name], catalogue) if name in wholes else add_shows(one, [each for each in shown if each["name"] == name])
        wrong += add_typed(one, [each for each in typed if each["name"] == name], common)
        wrong += [f"{name}.{what}" for method in one["methods"] for what in unsaid(method)]
        for key in ("methods", "note"):             # As they were, after what is generated
            if key in one:
                one[key] = one.pop(key)
    wrong += check_types(catalogue)
    for method in catalogue["stage"]["methods"] + catalogue["common_methods"] + catalogue["field_methods"] + catalogue["value_methods"] + catalogue["range_methods"] + catalogue["sensor_methods"]:
        wrong += unsaid(method)
    rest = {key: catalogue.pop(key) for key in ("components",)}
    catalogue["given"] = given
    catalogue.update(rest)
    if wrong:
        print("\n".join(wrong), file=sys.stderr)
        return 1
    path.write_text(json.dumps(catalogue, indent=2, ensure_ascii=False) + "\n")
    print(f"{len(names)} components, {sum(len(one['options']) for one in catalogue['components'])} options")
    return 0


if __name__ == "__main__":
    sys.exit(main())
