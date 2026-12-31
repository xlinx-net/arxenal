// Writes the stylesheets of dist: styles.css with all skins, base.css with none, and one for each skin
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { skinIds } from "../src/generated/skins.ts";

const read = (name: string) => readFileSync(join(import.meta.dirname, "../src", name), "utf8");
const [base, all] = ['@import "./generated/base.css";', '@import "./generated/skins.css";'];
const styles = read("styles.css");
if (!styles.includes(base) || !styles.includes(all)) {
  throw new Error("styles.css doesn't import what is generated any more");
}
const skin = (id: string) => read(`generated/skins/${id}.css`);
const write = (name: string, text: string) => writeFileSync(join(import.meta.dirname, "../dist", name), text);
mkdirSync(join(import.meta.dirname, "../dist/skins"), { recursive: true });
// In functions, as a replacement in words would mean something by its dollars
const without = styles.replace(base, () => read("generated/base.css"));
write("styles.css", without.replace(all, () => skinIds.map(skin).join("\n")));
write("base.css", without.replace(all, ""));
for (const id of skinIds) {
  write(`skins/${id}.css`, skin(id));
}
