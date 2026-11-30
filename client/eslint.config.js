import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default [
  // Los artefactos de Playwright se crean y borran entre ejecuciones; ESLint no
  // debe intentar leerlos mientras la suite E2E los está regenerando.
  { ignores: ["dist", "node_modules", "test-results", "playwright-report", "blob-report"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  {
    // Las fixtures de Playwright usan `use` como callback, no como hook de React.
    files: ["e2e/**/*.ts", "playwright.config.ts"],
    rules: {
      "react-hooks/rules-of-hooks": "off",
      "react-hooks/exhaustive-deps": "off",
      "no-empty-pattern": "off",
    },
  },
];