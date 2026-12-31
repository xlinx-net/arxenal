// Compares what look.spec.ts kept: each engine with Chromium at the same size, and the words that are cut in one and not in another.
// Each engine draws letters and edges a little differently. So a pixel differs if nothing like it is within three pixels of it in the other
// picture, and a place only if that is so for most of 6 x 6 pixels.
//   node compare.ts [places]     lists where at least so many differ (2), and writes the pictures beside each other
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { PNG } from "pngjs";

const kept = `${import.meta.dirname}/out/look`;
const out = `${import.meta.dirname}/out/differs`;
const least = Number(process.argv[2] ?? 2);
const near = 3;
/** They go on while they are looked at. */
const moving = new Set(["countdown", "stopwatch", "marquee"]);
const read = (file: string) => PNG.sync.read(readFileSync(file));

const block = 6;
/** How many places of `a` have nothing like them around there in `b`. They become red in `marks`. */
function lost(a: PNG, b: PNG, marks: PNG): number {
  const blocks = new Map<number, number>();
  const across = Math.ceil(a.width / block);
  const apart = (i: number, j: number) => Math.abs((a.data[i] ?? 0) - (b.data[j] ?? 0)) + Math.abs((a.data[i + 1] ?? 0) - (b.data[j + 1] ?? 0)) + Math.abs((a.data[i + 2] ?? 0) - (b.data[j + 2] ?? 0));
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      const i = (y * a.width + x) * 4;
      let found = apart(i, i) < 60;
      for (let v = Math.max(0, y - near); v <= Math.min(a.height - 1, y + near) && !found; v++) {
        for (let u = Math.max(0, x - near); u <= Math.min(a.width - 1, x + near) && !found; u++) {
          found = apart(i, (v * a.width + u) * 4) < 60;
        }
      }
      if (!found) {
        const at = Math.floor(y / block) * across + Math.floor(x / block);
        blocks.set(at, (blocks.get(at) ?? 0) + 1);
        marks.data.set([255, 0, 0, 255], i);
      }
    }
  }
  return [...blocks.values()].filter((count) => count > (block * block) / 2).length;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const found: { count: number; what: string }[] = [];
for (const place of ["phone", "round", "desktop", "sheet"]) {
  for (const file of readdirSync(`${kept}/chromium/${place}`)) {
    const name = file.replace(/\.(png|json)$/, "");
    for (const engine of ["firefox", "webkit"]) {
      const [one, other] = [`${kept}/chromium/${place}/${file}`, `${kept}/${engine}/${place}/${file}`];
      if (!existsSync(other)) {
        console.log(`missing: ${engine} ${place} ${file}`);
      } else if (file.endsWith(".json")) {
        const sizes = (text: string) => text.replace(/ \d+ in \d+.*$/, "");
        const [a, b] = [one, other].map((path) => new Set<string>((JSON.parse(readFileSync(path, "utf8")) as { cut: string[] }).cut.map(sizes)));
        const only = [...(b ?? [])].filter((words) => !a?.has(words));
        const gone = [...(a ?? [])].filter((words) => !b?.has(words));
        if (only.length || gone.length) {
          console.log(`cut: ${place} ${name}: only ${engine}: ${only.join(" | ") || "-"}; only chromium: ${gone.join(" | ") || "-"}`);
        }
      } else if (!moving.has(name)) {
        const [a, b] = [read(one), read(other)];
        const apart = new PNG({ width: a.width, height: a.height });
        const count = lost(a, b, apart) + lost(b, a, apart);
        if (count >= least) {
          found.push({ count, what: `${engine} ${place} ${name}` });
          const sheet = new PNG({ width: a.width * 3, height: a.height });
          [a, b, apart].forEach((picture, i) => PNG.bitblt(picture, sheet, 0, 0, a.width, a.height, a.width * i, 0));
          writeFileSync(`${out}/${engine} ${place} ${name}.png`, PNG.sync.write(sheet));
        }
      }
    }
  }
}
for (const { count, what } of found.sort((a, b) => b.count - a.count)) {
  console.log(`${count} places  ${what}`);
}
