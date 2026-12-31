// The stage as one page of files. With React's own checks, and the stylesheet as it was written, as an app gets it: a prefix that a
// build tool adds would hide that it is missing.
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: `${import.meta.dirname}/stage`,
  base: "./",
  mode: "development",
  define: { "process.env.NODE_ENV": JSON.stringify("development") },
  plugins: [react()],
  build: { outDir: "../out/stage", emptyOutDir: true, minify: false, cssMinify: false, target: "esnext" },
});
