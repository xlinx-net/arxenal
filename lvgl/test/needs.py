"""Writes into ../README.md what the kit calls that isn't its own: run.sh needs. <nm> <the kit's library> <README.md>

It comes from the built objects, so nothing is forgotten. Where a compiler has put one function in place of others, the ones that the code calls are written."""

import re
import subprocess
import sys
from pathlib import Path

INSTEAD = {"__exp10": ["pow"], "exp10": ["pow"], "exp2": ["pow"], "__sincos_stret": ["sin", "cos"], "__sincosf_stret": ["sinf", "cosf"], "sincos": ["sin", "cos"], "sincosf": ["sinf", "cosf"], "bzero": ["memset"]}
# What comes with every C++ compiler, and only stands for something in the language
LANGUAGE = {"__cxa_atexit", "__cxa_guard_acquire", "__cxa_guard_release", "__cxa_pure_virtual", "__dso_handle", "__stack_chk_fail", "__stack_chk_guard"}
MATHS = {"acos", "asin", "atan", "atan2", "cos", "exp", "fmod", "hypot", "log", "log10", "pow", "sin", "sqrt", "ceil", "floor", "round", "lround", "llround", "fmax", "fmin", "ldexp", "tan"}


def symbols(nm: str, library: str, flag: str) -> set[str]:
    out = subprocess.run([nm, flag, library], capture_output=True, text=True, check=True).stdout
    return {line.split()[-1] for line in out.splitlines() if line.strip() and not line.endswith(":") and (flag == "-u" or len(line.split()) == 3)}


def main() -> int:
    nm, library, readme = sys.argv[1], sys.argv[2], Path(sys.argv[3])
    needed = sorted(symbols(nm, library, "-u") - symbols(nm, library, "-g"))
    if sys.platform == "darwin":                # Which puts a _ before each
        needed = [one.removeprefix("_") for one in needed]
    plain = [one for one in needed if not one.startswith(("_Z", "lv_"))]
    wide = [one for one in needed if one.startswith("_Z")]
    names = sorted({each for one in plain for each in INSTEAD.get(one, [one])})
    maths = [one for one in names if one in MATHS or one.rstrip("f") in MATHS]
    language = [one for one in names if one in LANGUAGE]
    rest = [one for one in names if one not in maths and one not in language]
    readable = subprocess.run(["c++filt"], input="\n".join(wide), capture_output=True, text=True, check=True).stdout.splitlines()
    cplusplus = []
    for one in readable:
        one = re.sub(r"std::__\w+::", "std::", one).replace(", std::char_traits<char>, std::allocator<char>", "").replace("std::basic_string<char>", "std::string")
        one = one.replace("vtable for ", "").replace("typeinfo for ", "")
        one = re.sub(r"^std::string std::operator\+.*", "std::operator+(char const*, std::string const&)", one)
        name = re.sub(r"\((?!\*).*$", "", one).split(" ")[-1] if "operator" not in one else one
        cplusplus.append(re.sub(r"\[abi:\w+\]", "", name))
    lists = {"Mathematics": maths, "The C library": rest, "The C++ library": sorted(set(cplusplus)), "What a C++ compiler brings itself": language}
    text = "\n".join(f"- **{what}:** " + ", ".join(f"`{one}`" for one in each) for what, each in lists.items())
    found = re.sub(r"(<!-- needs: run.sh needs -->\n).*?(\n<!-- /needs -->)", lambda at: at.group(1) + text + at.group(2), readme.read_text(), flags=re.S)
    readme.write_text(found)
    print(text)
    return 0


if __name__ == "__main__":
    sys.exit(main())
