import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: import.meta.dirname,
  base: "./",
  plugins: [react()],
  build: { outDir: "dist-demo" },
  server: { fs: { allow: [".."] } },
  // Only when to give up. A build machine takes about six times as long as a desk, and some tests draw every component that there is
  test: { testTimeout: 60_000, environment: "jsdom", include: ["test/**/*.test.{ts,tsx}"], setupFiles: ["test/setup.ts"] },
});
