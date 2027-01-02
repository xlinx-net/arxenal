#!/bin/sh
# arxenal-skin as a person runs it: test_tool.sh <arxenal-skin> <catalogue>. Called by run.sh. Needs nothing but a shell
set -e
tool=$1
seeds=$2/seeds
out=$(mktemp -d)
wrong() {
    echo "arxenal-skin: $1" >&2
    exit 1
}
# gives <what it ends with> <arguments>: runs it, and keeps what it says
gives() {
    wanted=$1
    shift
    code=0
    "$tool" "$@" > "$out/said" 2>&1 || code=$?
    if [ $code != "$wanted" ]; then
        cat "$out/said" >&2
        wrong "$* ended with $code and not $wanted"
    fi
}
says() { grep -qF -- "$1" "$out/said" || { cat "$out/said" >&2; wrong "it didn't say: $1"; }; }

for id in graphite paper hairline bubble ink console xlinx; do
    gives 0 check "$seeds/$id.json"
    gives 0 make "$seeds/$id.json" -o "$out/skins"
    # The skin has to be in skins.json, line by line, with all that is derived
    awk -v id="\"id\": \"$id\"," 'index($0, id) { on = 1 } on && /^    }/ { exit } on' "$2/skins.json" > "$out/there"
    awk -v id="\"id\": \"$id\"," 'index($0, id) { on = 1 } on && /^    }/ { exit } on' "$out/skins/$id.json" > "$out/made"
    [ "$(wc -l < "$out/made")" -gt 1000 ] || wrong "$id is too short"
    cmp "$out/there" "$out/made" || wrong "$id isn't what skins.json has"
done

sed 's/"accent": "#FF9466"/"accent": "#FF9466", "text": "#445566"/' "$seeds/examples/harbour.json" > "$out/weak.json"
gives 1 check "$out/weak.json"
says "dark.text #445566 on dark.page #0B1F2A measures 2.26 and needs 4.5. The nearest that would do is #"
gives 1 make "$out/weak.json" -o "$out/no"
says "Nothing was written"
[ ! -e "$out/no" ] || wrong "it wrote a skin that it refused"
gives 0 make "$out/weak.json" -o "$out/forced" --force
grep -q '"generated_by": "arxenal-skin make --force, though these are too weak: dark.text' "$out/forced/harbour.json" || wrong "a forced skin doesn't say so"

gives 0 make "$seeds/examples/harbour.json" -o "$out/both"
says "The skin names the font Poppins, and doesn't bring it"
cmp "$out/both/harbour.json" "$seeds/examples/harbour.skin.json" || wrong "the made example isn't what comes of its seed: run.sh example"
gives 0 to-tokens "$out/both/harbour.json" -o "$out/both.tokens.json"
gives 0 from-tokens "$out/both.tokens.json" -o "$out/both.seed.json"
gives 0 make "$out/both.seed.json" -o "$out/again"
cmp "$out/both/harbour.json" "$out/again/harbour.json" || wrong "a skin isn't the same after it was tokens"
gives 0 from-tokens "$seeds/examples/variables.tokens.json" --map "$seeds/examples/variables.map.json" -o "$out/variables.json"
cmp "$out/variables.json" "$seeds/examples/variables.seed.json" || wrong "the example of tokens gives another seed"

gives 1 make "$out/nothing.json" -o "$out/no"
says "can't be read. Is it there?"
gives 2 make "$seeds/ink.json"
gives 2 paint "$seeds/ink.json" -o "$out/no"
gives 2 check "$seeds/ink.json" --force
gives 2 make "$seeds/ink.json" -o
gives 0 --help
rm -r "$out"
echo "arxenal-skin does what it says"
