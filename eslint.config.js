import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/**", "node_modules/**", "coverage/**", "reports/**"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    files: ["examples/**/*.mjs", "test/**/*.mjs"],
    languageOptions: { globals: { process: "readonly", console: "readonly" } },
  },
  {
    files: ["site/vite.config.js"],
    languageOptions: { globals: { performance: "readonly" } },
  },
);
