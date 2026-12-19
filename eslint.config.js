import js from "@eslint/js";
import globals from "globals";

export default [
  {
    ignores: [
      "dist/**",
      "storybook-static/**",
      "test-results/**",
      "playwright-report/**",
    ],
  },
  js.configs.recommended,
  { languageOptions: { globals: globals.browser } },
  {
    files: ["*.config.js", "tests/**/*.js", ".storybook/**/*.js"],
    languageOptions: { globals: globals.node },
  },
];
