import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/testing/**", "src/types.ts", "src/cli.ts"],
      reporter: ["text", "lcov"],
      thresholds: { statements: 95, branches: 90, functions: 95, lines: 95 },
    },
  },
});
