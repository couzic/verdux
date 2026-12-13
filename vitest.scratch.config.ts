import { defineConfig } from "vitest/config";

// Runs throwaway repros (*.scratch.test.ts), which the main config excludes.
export default defineConfig({
  test: {
    include: ["src/**/*.scratch.test.ts"],
  },
});
