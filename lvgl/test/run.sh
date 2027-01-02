#!/bin/sh
# Builds LVGL and the kit for this computer and runs the tests. No board. Needs a C++20 compiler, cmake and ninja.
#   run.sh                      the tests. Needs uv for three looks: whether each source includes what it uses, whether shown_as.json is what components.json says, and does what its cases say, and whether stage.json tells of every press
#   run.sh fuzz [steps [seed [name]]]   only the one that has callbacks do anything, with more steps for each example than the tests have
#                               XLINX_PROTOCOL=xlinx/protocol run.sh also checks what json.hpp writes. Needs uv
#   run.sh pictures [name]      also draws ../pictures, or one of them. Needs uv
# What the catalogue has from the kit. Each writes there, and all need uv:
#   run.sh catalogue            all of the following, in this order
#   run.sh skins                skins.json, with the colours that the kit makes of each skin's
#   run.sh icons                icons.json
#   run.sh metrics              metrics.json
#   run.sh pages                pages/
#   run.sh reasons              cases/reasons.json
#   run.sh words                cases/words.json
#   run.sh ids                  cases/ids.json
#   run.sh stage                cases/stage.json
#   run.sh network_cases        cases/ of the network fields
#   run.sh colour_cases         the same for colours
#   run.sh entry_cases          the same for text and codes, what is kept elsewhere, and none.json for every field
#   run.sh date_cases           the same for dates and lengths of time, and series.json
#   run.sh more_cases           gradient_field.json, gradients.json, qr.json and units.json
#   run.sh sense_cases          measures.json, air.json, motion.json, places.json and clocks.json
#   run.sh panel_cases          scales.json, ranges.json, drawn.json and fits.json
#   run.sh music_cases          music.json, shapes.json and note_field.json
#   run.sh card_cases           cards.json
#   run.sh example              seeds/examples/harbour.skin.json and harbour.tokens.json: what arxenal-skin makes of the seed beside them
#   run.sh check                writes nothing, and fails if what is there isn't what these would write, whether the compiler joins a multiplication and an addition or not
#   run.sh components           the parts of components.json that the kit knows itself, into the file that is there: components.py. And shown_as.json of that
# What the kit has from the catalogue:
#   run.sh a2ui                 ../src/a2ui_table.cpp, a2ui_words.hpp and a2ui_making.cpp: what a renderer of A2UI goes by, and what makes a component from its name. After every change of a component. Needs uv
# What an app has to have for the kit:
#   run.sh stack                how much stack it uses, measured on this computer
#   run.sh needs                which functions it calls that aren't its own, into ../README.md. Needs uv
# With these set to absolute paths:
#   LVGL                        a copy of LVGL that is there. Otherwise the first run downloads it
#   ARXENAL_BUILD               where to build
#   ARXENAL_PICTURES,
#   ARXENAL_CATALOGUE           where to write instead. The catalogue is ../../catalogue, or its next round while there is one
set -e
cd "$(dirname "$0")"
font=fonts/Poppins.ttf
build=${ARXENAL_BUILD:-${TMPDIR:-/tmp}/arxenal-lvgl-test}
catalogue=../../catalogue
if [ -d "$catalogue/next" ]; then
    catalogue=$catalogue/next
fi
seeds=$catalogue/seeds
tools=$catalogue/tools
catalogue=${ARXENAL_CATALOGUE:-$catalogue}
mkdir -p "$build"
export ASAN_OPTIONS=detect_leaks=0      # LVGL keeps what it has until the end
if [ "$1" = a2ui ]; then
    exec uv run --quiet --no-project python a2ui_table.py "$catalogue" ../src
fi
build_it() {        # <directory> <on or off>: whether a multiplication and an addition may become one, which rounds otherwise
    mkdir -p "$1"
    cmake -S . -B "$1" -G Ninja -DLVGL="$LVGL" -DARXENAL_CONTRACT="$2" > "$1/cmake.log"
    ninja -C "$1" > "$1/ninja.log" || { grep -E "error|Error" -A6 "$1/ninja.log" | head -60; exit 1; }
}
build_it "$build" on
apart=$build/apart
build_apart() {
    [ -n "$LVGL" ] || [ ! -d "$build/_deps/lvgl_source-src" ] || LVGL=$(cd "$build/_deps/lvgl_source-src" && pwd)
    build_it "$apart" off
}

from=$build
# write <verb>: into a directory of its own first, so that nothing is left half written
write() {
    written=$(mktemp -d)
    to=$catalogue
    case $1 in
    skins | icons | metrics) "$from/export_catalogue" "$1" "$font" > "$written/$1.json" ;;
    reasons | words | ids) "$from/export_catalogue" "$1" "$font" > "$written/$1.json"; to=$catalogue/cases ;;
    pages) "$from/export_catalogue" pages "$font" "$written"; to=$catalogue/pages ;;
    stage) "$from/stage_cases" "$font" > "$written/stage.json"; to=$catalogue/cases ;;
    *_cases) "$from/$1" "$font" "$written"; to=$catalogue/cases ;;
    example)
        "$from/arxenal-skin" make "$seeds/examples/harbour.json" -o "$written/made" > "$written/said" || { cat "$written/said" >&2; exit 1; }
        mv "$written/made/harbour.json" "$written/harbour.skin.json"
        "$from/arxenal-skin" to-tokens "$seeds/examples/harbour.json" -o "$written/harbour.tokens.json" > "$written/said"
        to=$catalogue/seeds/examples
        ;;
    components)
        "$from/export_catalogue" facts "$font" > "$written/facts"
        uv run --quiet --no-project python components.py "$written/facts" "$catalogue/components.json"
        uv run --quiet --script "$tools/shown_as.py" --in "$catalogue"
        ;;
    esac
    mkdir -p "$to"
    for one in "$written"/*.json; do
        if [ -e "$one" ]; then
            uv run --quiet --no-project python -m json.tool --indent 2 --no-ensure-ascii "$one" "$to/$(basename "$one")"
        fi
    done
    rm -r "$written"
}

# What is set is what would be made, and an app that says no: some minutes of work, so as many do it at once as there are processors, up to eight. Each says what it did, and any that fails fails all
set_and_made() {
    parts=$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo 2)
    [ "$parts" -le 8 ] || parts=8
    said=$(mktemp -d)
    each=0
    while [ $each -lt $parts ]; do
        { "$build/test_a2ui" "$font" "$1" --set $each $parts > "$said/$each" 2>&1 || touch "$said/failed"; } &
        each=$((each + 1))
    done
    wait
    cat "$said"/[0-9]*
    [ ! -e "$said/failed" ] || exit 1
    rm -r "$said"
}

verbs="skins icons metrics pages reasons words ids stage network_cases colour_cases entry_cases date_cases more_cases sense_cases panel_cases music_cases card_cases example components"
case $1 in
pictures)
    drawn=$(mktemp -d)
    "$build/sheets" "$font" "$drawn" $2
    uv run --quiet --with pillow python sheets.py "$drawn" "${ARXENAL_PICTURES:-../pictures}"
    rm -r "$drawn"
    ;;
catalogue)
    for verb in $verbs; do
        write $verb
    done
    ;;
stack | needs)
    # Built as an app has it: small, and without looking for mistakes
    cmake -S . -B "$build/plain" -G Ninja -DLVGL="$LVGL" -DARXENAL_SANITIZE=OFF -DCMAKE_BUILD_TYPE=MinSizeRel > "$build/plain.log"
    ninja -C "$build/plain" arxenal stack_use > "$build/plain.log" || { grep -E "error" -A6 "$build/plain.log" | head -40; exit 1; }
    if [ "$1" = stack ]; then
        "$build/plain/stack_use" "$font"
    else
        uv run --quiet --no-project python needs.py nm "$build/plain/arxenal/libarxenal.a" ../README.md
    fi
    ;;
check)
    there=$catalogue
    build_apart
    for from in "$build" "$apart"; do
        catalogue=$(mktemp -d)
        mkdir "$catalogue/cases" "$catalogue/pages"
        cp "$there/components.json" "$catalogue"
        cp "$there/cases/shown_as.json" "$there/cases/skin_files.json" "$there/cases/system.json" "$catalogue/cases"         # By hand
        for verb in $verbs; do
            write $verb
        done
        for one in components.json shown_as.json skins.json icons.json metrics.json cases pages seeds/examples/harbour.skin.json seeds/examples/harbour.tokens.json; do
            diff -r "$there/$one" "$catalogue/$one" || { echo "$one isn't what the kit in $from says: run.sh catalogue" >&2; exit 1; }
        done
        rm -r "$catalogue"
    done
    written=$(mktemp -d)
    uv run --quiet --no-project python a2ui_table.py "$there" "$written"
    for one in "$written"/*; do
        diff "../src/$(basename "$one")" "$one" || { echo "src/$(basename "$one") isn't what the catalogue says: run.sh a2ui" >&2; exit 1; }
    done
    rm -r "$written"
    uv run --quiet --script "$tools/stage.py" --check --in "$there"
    echo "The catalogue is what the kit says, compiled one way and the other"
    ;;
fuzz)
    exec "$build/fuzz" "$font" "${2:-200}" ${3:-$$} $4
    ;;
skins | icons | metrics | pages | reasons | words | ids | stage | network_cases | colour_cases | entry_cases | date_cases | more_cases | sense_cases | panel_cases | music_cases | card_cases | example | components)
    write "$1"
    ;;
"")
    there=$(cd "$catalogue" && pwd)
    uv run --quiet --no-project python includes.py
    "$build/net/test_net"
    "$build/colour/test_colour"
    "$build/letters/test_letters"
    "$build/dates/test_dates"
    "$build/qr/test_qr"
    "$build/sensing/test_sensing"
    "$build/ranges/test_ranges"
    "$build/music/test_music"
    "$build/decks/test_decks"
    [ ! -x "$build/stack/test_first_use" ] || "$build/stack/test_first_use"
    "$build/test_skin" "$there"
    ./test_tool.sh "$build/arxenal-skin" "$there"
    "$build/test_secrets" "$font"
    "$build/test_typed" "$font" "$there"
    "$build/test_a2ui" "$font" "$there"
    set_and_made "$there"
    "$build/fuzz" "$font" 40 1
    build_apart
    "$apart/ranges/test_ranges"
    "$apart/music/test_music"
    "$apart/sensing/test_sensing"
    "$apart/test_arx" "$font"
    "$apart/test_a2ui" "$font" "$there"
    uv run --quiet --script "$tools/shown_as.py" --check --in "$there"
    uv run --quiet --script "$tools/stage.py" --check --in "$there"
    if [ -z "$XLINX_PROTOCOL" ]; then
        exec "$build/test_arx" "$font"
    fi
    documents=$(mktemp -d)
    "$build/test_arx" "$font" "$documents"
    for one in "$documents"/*.json; do
        uv run --quiet --with check-jsonschema check-jsonschema --schemafile "$XLINX_PROTOCOL/schemas/affordances.schema.json" "$one"
    done
    rm -r "$documents"
    ;;
*)
    echo "There is no $1. See the top of run.sh" >&2
    exit 2
    ;;
esac
