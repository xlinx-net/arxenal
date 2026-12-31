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

**Never built.** There was no Emscripten on the machine where this was written. `wasm.cpp` is compiled and tested as C++ by `run.sh`, but
neither the build below nor the page's side was tried. With Emscripten's SDK active:

```sh
emcmake cmake -S . -B build-wasm -G Ninja && cmake --build build-wasm       # arxenal-skin.mjs and arxenal-skin.wasm
```

```js
import load from "./arxenal-skin.mjs";
const arx = await load();
const made = JSON.parse(arx.ccall("arxenal_skin_make", "string", ["string", "number"], [JSON.stringify(seed), 0]));
// { file: as arxenal-skin make writes it, or null, wrong: [what isn't a seed], unread: [which colours are too weak] }
```

LVGL is linked with it, as the kit's colours are in the same files as its drawing. How large that gets is unknown.
