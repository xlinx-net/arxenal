# arxenal-skin

Makes a skin for the kit on all platforms of a small file, and says which colours can't be read on each other. What a seed can say, what comes
of it, and how design tokens become one: `../../../catalogue/README.md`.

```sh
cmake -S . -B build -G Ninja && cmake --build build         # Without a window, and without SDL
./build/arxenal-skin make ../../../catalogue/seeds/examples/harbour.json -o out/
```

It is built with the gallery too. It ends with 0 if all is well, 1 if it refused something, and 2 if it was asked wrongly. What it says to a
person goes to the error output, so `-o -` can be piped.

It has no rules of its own: `skin_of()` and `hard_to_see()` are in `../../seed.hpp`, and the colours come from the kit's own
`to_json(id, skin)` in `../../skin_json.hpp`, which also writes `skins.json`. `../../test/run.sh` tests it.

## As WebAssembly

`run.sh` compiles and tests `wasm.cpp` as C++ only. CI builds it as WebAssembly if something in `lvgl/` or the workflow changed. It was built with Emscripten 7.0.5 and run in Node, and not in
a browser yet. With Emscripten installed (`brew install emscripten`, or its SDK active):

```sh
emcmake cmake -S . -B build-wasm -G Ninja && cmake --build build-wasm       # arxenal-skin.mjs and arxenal-skin.wasm
node ../../test/test_wasm.mjs build-wasm/arxenal-skin.mjs build/arxenal-skin ../../../catalogue
```

The last line holds it to the tool for this computer: the same seeds give the same skins, with all that is derived, and the same words about
what can't be read. Run it after a change of `../../src/seed.cpp`, `theme.cpp` or `skin_json.cpp`.

```js
import load from "./arxenal-skin.mjs";
const arx = await load();
const made = JSON.parse(arx.ccall("arxenal_skin_make", "string", ["string", "number"], [JSON.stringify(seed), 0]));
// { file: as arxenal-skin make writes it, or null, wrong: [what isn't a seed], unread: [which colours are too weak] }
```

LVGL is linked with it, as the kit's colours are in the same files as its drawing, and nearly all of it is left out again: the two files have
152 kB, and 54 kB zipped. A skin with two forms takes about 3 ms in Node.
