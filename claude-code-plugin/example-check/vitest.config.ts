import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { verdux: fileURLToPath(new URL("../../src/index.ts", import.meta.url)) },
  },
  test: {
    // The two testing-skill examples are named *Test.ts (referenced by name in that skill's prose).
    include: [
      "../skills/testing/examples/*Test.ts",
      "../skills/**/examples/*.test.ts",
      "*.test.ts",
    ],
  },
});
