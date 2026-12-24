import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    // Loading an AI provider's own library takes a while on a busy computer.
    testTimeout: 20_000,
    include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  },
});
