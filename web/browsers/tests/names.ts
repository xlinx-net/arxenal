import { readFileSync } from "node:fs";

/** The specimens of the demo, read off its source, as a test has to have a name before there is a browser. */
const read = (file: string) => readFileSync(new URL(`../../demo/${file}`, import.meta.url), "utf8");
export const specimens = ["fourth.tsx", "fifth.tsx", "seventh.tsx", "ninth.tsx", "eleventh.tsx", "specimens.tsx"].flatMap((file) => [...read(file).matchAll(/^ {2,4}(?:\{ )?name: "([a-z0-9_]+)"/gm)].map((found) => found[1] ?? ""));
