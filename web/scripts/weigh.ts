// What a page ships that uses only a little of the kit, built as an app would: pnpm build && pnpm weigh. `weigh()` is for the test that holds it to that
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { build, type Rolldown } from "vite";

const web = join(import.meta.dirname, "..");

export interface Weight {
  /** Of the kit alone, without React, in bytes: as it is sent, and as it is. */
  js: number;
  jsZipped: number;
  css: number;
  cssZipped: number;
  /** All of the JavaScript, to look for what shouldn't be in it. */
  code: string;
}

/** `lines`: a program that uses `@xlinx/arxenal`. `from`: where that is, the source or what was built of it. */
export async function weigh(lines: string, from = join(web, "src")): Promise<Weight> {
  const folder = mkdtempSync(join(web, "node_modules/.weigh-"));
  try {
    writeFileSync(join(folder, "page.tsx"), lines);
    const isSource = from.endsWith("src");
    const result = await build({
      root: folder,
      configFile: false,
      logLevel: "error",
      resolve: {
        alias: isSource
          ? [
              { find: /^@xlinx\/arxenal\/skins\/([a-z]+)$/, replacement: `${from}/generated/skins/$1.ts` },
              { find: /^@xlinx\/arxenal$/, replacement: `${from}/index.ts` },
            ]
          : [
              { find: /^@xlinx\/arxenal\/(.+\.css)$/, replacement: `${from}/$1` },
              { find: /^@xlinx\/arxenal\/skins\/([a-z]+)$/, replacement: `${from}/skins/$1.js` },
              { find: /^@xlinx\/arxenal$/, replacement: `${from}/index.js` },
            ],
      },
      build: { write: false, minify: true, rollupOptions: { input: join(folder, "page.tsx"), external: [/^react($|\/)/, /^react-dom($|\/)/] } },
    });
    const output = (Array.isArray(result) ? result : [result]).flatMap((one) => (one as Rolldown.RolldownOutput).output);
    const code = output.flatMap((one) => (one.type === "chunk" ? [one.code] : [])).join("\n");
    const css = output.flatMap((one) => (one.type === "asset" && one.fileName.endsWith(".css") ? [String(one.source)] : [])).join("\n");
    return { js: Buffer.byteLength(code), jsZipped: gzipSync(code).length, css: Buffer.byteLength(css), cssZipped: css ? gzipSync(css).length : 0, code };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

const render = (inside: string) => `import { createRoot } from "react-dom/client";\ncreateRoot(document.body).render(${inside});\n`;
export const pages = {
  "one button": `import "@xlinx/arxenal/styles.css";\nimport { Button, Stage } from "@xlinx/arxenal";\n${render('<Stage><Button label="Save" /></Stage>')}`,
  "one button and one skin": `import "@xlinx/arxenal/base.css";\nimport { Button, SkinStage } from "@xlinx/arxenal";\nimport { paper } from "@xlinx/arxenal/skins/paper";\n${render('<SkinStage skin={paper}><Button label="Save" /></SkinStage>')}`,
};

if (import.meta.main) {
  const from = process.argv[2] ?? join(web, "dist");
  for (const [name, lines] of Object.entries(pages)) {
    try {
      const { js, jsZipped, css, cssZipped } = await weigh(lines, from);
      const kb = (bytes: number) => `${Math.round(bytes / 1000)} kB`;
      console.log(`${name}: ${kb(js)} of JavaScript, ${kb(jsZipped)} zipped, and ${kb(css)} of styles, ${kb(cssZipped)} zipped`);
    } catch (error) {
      console.log(`${name}: can't be built (${String(error).split("\n")[0]})`);
    }
  }
}
