import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { skinIds } from "./src/generated/skins.ts";

const entries = ["index", "net", "colour", "letters", "dates", "sensors", "qr", "scales", "music", "decks", "a2ui"];

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    minify: false,
    lib: {
      entry: { ...Object.fromEntries(entries.map((name) => [name, `src/${name}.ts`])), ...Object.fromEntries(skinIds.map((id) => [`skins/${id}`, `src/generated/skins/${id}.ts`])) },
      formats: ["es"],
    },
    rollupOptions: { external: [/^react($|\/)/, /^react-dom($|\/)/] },
  },
});
