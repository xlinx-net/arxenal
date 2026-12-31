"""Whether each source of the kit includes what it uses of the C and C++ libraries: python includes.py

Most libraries bring more with a header than they have to, so what is missing compiles here and not with another one, such as that of a chip or of a
page. No second library is needed to find it: each name is looked for with the header that has to have it. A header of the kit's own counts for what it
includes itself, and LVGL's for nothing. What isn't in NAMES isn't looked for."""

import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
# Those with `std::` before them
STD = {
    "algorithm": "sort stable_sort min max clamp find find_if find_if_not find_first_of any_of all_of none_of count count_if remove remove_if unique equal rotate reverse fill fill_n copy copy_n copy_if transform lower_bound upper_bound binary_search max_element min_element minmax_element adjacent_find search mismatch replace nth_element partial_sort is_sorted for_each generate set_difference shuffle",
    "array": "array",
    "cmath": "isfinite isnan isinf fabs floor ceil round lround trunc pow sqrt exp log log10 log2 sin cos tan asin acos atan atan2 hypot fmod nextafter nextafterf",
    "cstdlib": "abs labs llabs strtof strtod strtol strtoul atoi abort exit div",
    "cstddef": "ptrdiff_t nullptr_t byte",
    "cstdio": "snprintf printf fprintf FILE",
    "cstring": "memcpy memmove memset memcmp memchr strlen strcmp strncmp strchr strstr",
    "functional": "function hash less greater plus invoke",
    "initializer_list": "initializer_list",
    "iterator": "next prev distance advance back_inserter make_move_iterator istreambuf_iterator",
    "limits": "numeric_limits",
    "map": "map multimap",
    "memory": "unique_ptr shared_ptr weak_ptr make_unique make_shared addressof",
    "numeric": "accumulate iota gcd lcm inner_product",
    "optional": "optional nullopt nullopt_t make_optional",
    "set": "set multiset",
    "string": "string to_string getline stoi stoul stof stod char_traits basic_string",
    "string_view": "string_view",
    "tuple": "tuple tie make_tuple apply",
    "type_traits": "enable_if enable_if_t is_same is_same_v is_enum is_enum_v is_convertible_v is_base_of_v void_t true_type false_type decay_t conditional_t is_arithmetic_v is_integral_v is_floating_point_v remove_reference_t underlying_type_t",
    "unordered_map": "unordered_map",
    "utility": "move swap exchange pair make_pair forward declval",
    "vector": "vector",
}
# Without it, called as functions
PLAIN = {
    "cmath": "fabsf floorf ceilf roundf lroundf lround truncf powf sqrtf expf logf log10f log2f sinf cosf tanf asinf acosf atanf atan2f hypotf fmodf fmod cbrtf",
    "cstdlib": "strtof strtod strtol strtoul atoi abort qsort",
    "cstdio": "snprintf printf fprintf",
    "cstring": "memcpy memmove memset memcmp memchr strlen strcmp strncmp strchr strstr",
}
# And as words
WORDS = {"cstdint": "int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t uint64_t", "climits": "INT_MAX INT_MIN CHAR_BIT LONG_MAX", "cmath": "NAN INFINITY M_PI"}
# Any of these has it as well: the standard says so
ALSO = {"utility": {"map", "tuple"}, "initializer_list": {"string", "vector", "map", "set", "utility", "algorithm", "array", "optional", "functional"}}
IN = re.compile(r'^#include ["<]([^">]+)[">]', re.M)


def bare(text: str) -> str:
    """Without comments and texts."""
    return re.sub(r'R"(\w*)\(.*?\)\1"|"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\'|//[^\n]*|/\*.*?\*/', lambda one: '""' if one.group(0)[0] in "\"R" else " ", text, flags=re.S)


def given(path: Path, seen: set[Path]) -> set[str]:
    """What it includes, itself and by headers of the kit."""
    if path in seen:
        return set()
    seen.add(path)
    found: set[str] = set()
    for name in IN.findall(path.read_text()):
        own = (path.parent / name).resolve()
        found |= given(own, seen) if own.is_file() and HERE in own.parents else {name.removesuffix(".h")}
    return found


def needs(text: str) -> dict[str, str]:
    """By header the first name that is used of it."""
    found: dict[str, str] = {}
    for names, pattern in ((STD, r"\bstd::({})\b"), (PLAIN, r"(?<![\w.>:])({})\s*\("), (WORDS, r"\b({})\b")):
        for header, all_of_them in names.items():
            if one := re.search(pattern.format("|".join(all_of_them.split())), text):
                found.setdefault(header, one.group(1))
    return found


def main() -> int:
    wrong, count = 0, 0
    for path in sorted([*HERE.glob("*.hpp"), *HERE.glob("src/*.hpp"), *HERE.glob("src/*.cpp")]):
        has, count = given(path, set()), count + 1
        for header, name in needs(bare(path.read_text())).items():
            if header not in has and not ALSO.get(header, set()) & has:
                print(f"{path.relative_to(HERE)} uses {name} and doesn't include <{header}>", file=sys.stderr)
                wrong += 1
    print(f"includes: {count} files, {wrong} missing")
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
