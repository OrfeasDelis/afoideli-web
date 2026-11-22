import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { staticImages } from "./tests/vitest/static-images.ts";

export default defineConfig({
  // staticImages: an image import gives next/image's StaticImageData, as in Next.js (tests/vitest/static-images.ts).
  plugins: [react(), staticImages()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    environment: "node",
    // Half the machine's threads. With Vitest's default, all but one, the main thread that serves every worker its
    // modules chokes while the workers start together, and the heaviest files' first tests ran past the 5 s timeout
    // (FilterBar's first behaviour test took 5.7 s, against 0.5 s alone). Vitest caps its browser pool at 12 for this.
    maxWorkers: "50%",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "tests/e2e/**", "design-system/vendor/**", ".agents/**"],
    // Wave 8 (CD-13): content/ is read and checked once for the run, before any test file starts, and each test file's
    // JSON source of it serves that checked set; any other folder or stage is read as before (tests/vitest/content-snapshot.ts).
    globalSetup: ["tests/vitest/content-snapshot-global.ts"],
    setupFiles: ["tests/vitest/content-snapshot-setup.ts"],
    // next-intl's middleware (proxy.ts, tests/security/proxy.test.ts) imports "next/server" with no file extension, which
    // Node's own ESM loader cannot resolve, since next has no exports map; Next.js's bundler and Vite resolve it. Only those
    // files go through Vite; the rest of next-intl loads as before.
    server: { deps: { inline: [/next-intl[\\/]dist[\\/]esm[\\/].*middleware/u] } },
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
