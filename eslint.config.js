import js from "@eslint/js";
import globals from "globals";
import vue from "eslint-plugin-vue";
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
  ...vue.configs["flat/essential"],
  {
    languageOptions: { globals: globals.browser },
    rules: { "vue/multi-word-component-names": "off" },
  },
  {
    files: [
      "*.config.js",
      "server/**/*.js",
      "tests/**/*.js",
      "scripts/**/*.mjs",
      ".storybook/**/*.js",
    ],
    languageOptions: { globals: globals.node },
  },
];
