# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""Looks for a press that cases/stage.json doesn't tell of: uv run tools/stage.py --check

`told` has every callback that was called, and none that isn't there may be called. So a case in which something is pressed that
has `on_press` says so, or every platform that does it right fails there. This looks at every press of the dial, a finger, a
mouse, a click and `operate`. It knows nothing of other callbacks: `run.sh stage` stops at any that is called and not listened to.
It writes nothing, and fails if a case leaves a press out. With --in <directory> it looks at another copy of the catalogue."""

import json
import re
import sys
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent.parent
Table = dict[str, Any]


def to_press(value: Any) -> list[Table]:
    """Everything in it that has `on_press`, also what is inside of something else, such as the buttons of a dialog."""
    if isinstance(value, list):
        return [found for one in value for found in to_press(one)]
    if not isinstance(value, dict):
        return []
    own = [value] if value.get("on_press") is True else []
    return own + [found for one in value.values() for found in to_press(one)]


def is_called(one: Table, name: str) -> bool:
    """Whether this is its id: the one it was given, or the one that its label makes, with a number if that was taken."""
    if "id" in one:
        return one["id"] == name
    made = re.sub(r"[^a-z0-9]+", "-", str(one.get("label", "")).lower()).strip("-")
    return bool(made) and re.fullmatch(re.escape(made) + r"(-\d+)?", name) is not None


def pressed(step: Table, before: Table, down: str | None) -> str | None:
    """The id of what this step presses. The first press of the dial only shows where it is. What a finger moved or stayed on isn't pressed yet, or at all."""
    (what, how), focus = next(iter(step["do"].items())), before["focus"]
    if what in ("press", "press_down", "return"):
        return focus["id"] if focus and focus["shown"] else None
    if what == "click" or (what == "operate" and step.get("gives") == "done") or (what == "finger" and not how["down"] and down == how["id"]) or (what == "point" and "to" not in how and "stays" not in how):
        return how["id"]
    return None


def look(case: Table) -> tuple[list[str], int]:
    """What it leaves out, and how many presses had to be told."""
    wrong, had, down, there = [], 0, None, to_press(case["options"])
    for i, step in enumerate(case["steps"][1:], 1):
        before = case["steps"][i - 1]
        what, how = next(iter(step["do"].items()))
        name = pressed(step, before, down)
        down = how["id"] if what == "finger" and how["down"] else None
        there += to_press(how)
        # `back` is the stage's own. What the app does inside of another callback may take away what is under the finger
        if name in (None, "back") or "inside" in step or name in step.get("refused", {}) or not any(one["id"] == name and one.get("enabled", True) for one in before["offers"]):
            continue
        one = next((one for one in there if is_called(one, name)), None)
        if not one or (what == "press_down" and one.get("component") == "cell"):          # A pad is pressed when it is let go
            continue
        had += 1
        if {"id": name, "call": "on_press"} not in [{"id": each["id"], "call": each["call"]} for each in step.get("told", [])]:
            wrong.append(f"{case['name']}, step {i}: {name} has on_press and is pressed, and `told` doesn't have it")
    return wrong, had


def main() -> int:
    arguments = sys.argv[1:]
    where = HERE
    if arguments[1:2] == ["--in"] and len(arguments) == 3:
        where = Path(arguments[2])
        arguments = arguments[:1]
    if arguments != ["--check"]:
        print(__doc__)
        return 2
    looked = [look(case) for case in json.loads((where / "cases/stage.json").read_text())["cases"]]
    wrong = [one for each, _ in looked for one in each]
    print("\n".join(wrong) if wrong else f"The {len(looked)} cases of the stage tell of every press: {sum(had for _, had in looked)}")
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
