// Whether arxenal-skin as WebAssembly makes what the one for this computer makes, of the same seeds, to the byte:
//   node test_wasm.mjs <arxenal-skin.mjs> <arxenal-skin> <catalogue>
// Needs only Node. run.sh doesn't call it, as the build needs Emscripten; CI does: ../desktop/skin/README.md
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [built, tool, catalogue] = process.argv.slice(2);
if (!catalogue) {
  console.error("node test_wasm.mjs <arxenal-skin.mjs> <arxenal-skin> <catalogue>");
  process.exit(2);
}
const { default: load } = await import(pathToFileURL(resolve(built)).href);
const arx = await load();
const make = (seed, force = 0) => JSON.parse(arx.ccall("arxenal_skin_make", "string", ["string", "number"], [seed, force]));
const out = mkdtempSync(join(tmpdir(), "arxenal-skin-"));
let checks = 0;
let failed = 0;
const check = (is, what) => {
  checks++;
  if (!is) {
    failed++;
    console.error(`Not the same: ${what}`);
  }
};
const text = (path) => readFileSync(join(catalogue, "seeds", path), "utf8");
const same = (name, seed, force) => {
  const path = join(out, "seed.json");
  writeFileSync(path, seed);
  const desktop = spawnSync(tool, ["make", path, "-o", "-", ...(force ? ["--force"] : [])], { encoding: "utf8" });
  const made = make(seed, force ? 1 : 0);
  check((desktop.status === 0) === (made.file !== null), `${name}, whether it makes one`);
  if (made.file) {
    // With all that is derived, in the same order
    check(JSON.stringify(made.file) === JSON.stringify(JSON.parse(desktop.stdout)), `${name}, what it makes`);
  }
  const said = spawnSync(tool, ["check", path], { encoding: "utf8" }).stderr;
  const words = [...made.wrong, ...made.unread];
  check((said === "") === (words.length === 0), `${name}, whether it can be read`);
  for (const one of words) {
    check(said.includes(one), `${name}, "${one}"`);
  }
  return made;
};

const seeds = ["graphite", "paper", "hairline", "bubble", "ink", "console", "xlinx", "examples/harbour", "examples/variables.seed"];
for (const name of seeds) {
  check(same(name, text(`${name}.json`)).file?.skins.length > 0, `${name} makes a skin`);
}
// Any page and accent in any shape: what follows from them is worked out with fractions, which a compiler may round otherwise
const hex = (number) => `#${number.toString(16).padStart(6, "0").toUpperCase()}`;
const shapes = ["filled", "paper", "hairline", "bubble", "console"];
for (let i = 0; i < 60; i++) {
  const page = (i * 0x2f35a7 + 0x0b1f2a) % 0x1000000;
  const accent = (i * 0x6b43a9 + 0xff9466) % 0x1000000;
  const seed = { v: 1, id: "any", name: "Any", shape: shapes[i % shapes.length], [i % 2 ? "light" : "dark"]: { page: hex(page), accent: hex(accent) } };
  check(same(`seed ${i}`, JSON.stringify(seed), true).file !== null || make(JSON.stringify(seed), 1).wrong.length > 0, `seed ${i} is answered`);
}
// What can't be read, and what is no seed
const weak = text("examples/harbour.json").replace('"accent": "#FF9466"', '"accent": "#FF9466", "text": "#445566"');
check(same("a weak text", weak).unread.length > 0, "a weak text is refused");
check(same("a weak text by force", weak, true).file !== null, "it is made by force");
check(same("no seed", '{"v":1}').wrong.length > 0, "no seed is refused");
rmSync(out, { recursive: true });
console.log(`${checks} checks of arxenal-skin as WebAssembly, ${failed} failed`);
process.exit(failed ? 1 : 0);
