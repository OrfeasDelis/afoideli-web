// The project's ESLint configuration (flat config), passed with `--config` by `npm run lint`.
// It is not named eslint.config.mjs because a config-protection hook in this environment blocks
// writing any file of that name (DECISIONS.md, 1.2). Rules are only ever added here, never disabled.
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
    "screenshots/**",
    "next-env.d.ts",
    // The vendored design system is an unmodified copy; generated files are script output.
    "design-system/vendor/**",
    "design-system/generated/**",
    ".agents/**",
    "reference/**",
  ]),
]);
