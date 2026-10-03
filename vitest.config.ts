import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "tests/e2e/**", "design-system/vendor/**", ".agents/**"],
    coverage: {
      provider: "v8",
      include: ["lib/**", "components/**", "scripts/**", "i18n/**"],
      reporter: ["text-summary", "text"],
      // Step 3's Done-when (SITE_PLAN.md 4.4): the data layer, the formatter and the environment at 80% or more.
      thresholds: {
        "lib/content/**": { lines: 80, functions: 80, branches: 80, statements: 80 },
        "lib/format.ts": { lines: 80, functions: 80, branches: 80, statements: 80 },
        "lib/env.ts": { lines: 80, functions: 80, branches: 80, statements: 80 },
      },
    },
  },
});
