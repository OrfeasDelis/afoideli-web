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
    // modules chokes while the workers start together, and the heaviest files' first tests run past the 5 s timeout
    // (FilterBar's first behaviour test took 5.7 s, against 0.5 s alone). Vitest caps its browser pool at 12 for this.
    maxWorkers: "50%",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "tests/e2e/**", "design-system/vendor/**", ".agents/**"],
    // content/ is read and checked once for the run, before any test file starts, and each test file's JSON source of
    // it serves that checked set: read and checked in every file, the catalogue made the first test that asked for it
    // outlast its 5-second limit on a busy machine. Any other folder or stage is read from disk
    // (tests/vitest/content-snapshot.ts).
    globalSetup: ["tests/vitest/content-snapshot-global.ts"],
    setupFiles: ["tests/vitest/content-snapshot-setup.ts"],
    // next-intl's middleware (proxy.ts, tests/security/proxy.test.ts) imports "next/server" with no file extension, which
    // Node's own ESM loader cannot resolve, since next has no exports map; Next.js's bundler and Vite resolve it. Only those
    // files go through Vite; the rest of next-intl is loaded by Node.js.
    server: { deps: { inline: [/next-intl[\\/]dist[\\/]esm[\\/].*middleware/u] } },
    // Coverage of the server-side code is a step of the gate, by the owner's decision: npm run check runs the suite as
    // npm run test:coverage. The server-side code: the proxy, the server's start hook, lib/, the agent API's route, the
    // request's language setup, the owner's scripts and the enquiry's server action. Each folder's threshold is what
    // the whole suite measured for it when the threshold was set, each figure rounded down, so that no folder can fall
    // below it and none is asked for more than it has. Those under the owner's 80% rule (app/api, i18n, the scripts'
    // own files, scripts/lib's own files' branches, scripts/lib/verify) are to be raised as their tests are written.
    coverage: {
      provider: "v8",
      include: ["proxy.ts", "instrumentation.ts", "lib/**", "app/api/**", "i18n/**", "scripts/**", "components/pages/enquiry-action.ts"],
      // json-summary (coverage/coverage-summary.json) gives each file's counts, to measure a folder again.
      reporter: ["text-summary", "text", "json-summary"],
      // So that a failing test does not hide the report.
      reportOnFailure: true,
      thresholds: {
        "proxy.ts": { statements: 97, branches: 100, functions: 100, lines: 97 },
        "instrumentation.ts": { statements: 100, branches: 100, functions: 100, lines: 100 },
        // lib/agent-api/check-worker.ts counts too: the coverage tool sees no worker thread, so its test runs the
        // module on the test's own thread (tests/agent-api/check-worker.test.ts).
        "lib/agent-api/**": { statements: 99, branches: 95, functions: 98, lines: 100 },
        "lib/content/**": { statements: 98, branches: 94, functions: 99, lines: 99 },
        "lib/mail/**": { statements: 96, branches: 90, functions: 96, lines: 97 },
        "lib/security/**": { statements: 99, branches: 96, functions: 100, lines: 100 },
        "lib/search/**": { statements: 98, branches: 94, functions: 100, lines: 100 },
        "lib/*.ts": { statements: 98, branches: 97, functions: 100, lines: 99 },
        "app/api/**": { statements: 0, branches: 100, functions: 0, lines: 0 },
        "i18n/**": { statements: 16, branches: 0, functions: 0, lines: 16 },
        "scripts/*.ts": { statements: 50, branches: 53, functions: 45, lines: 51 },
        "scripts/lib/*.ts": { statements: 85, branches: 75, functions: 94, lines: 92 },
        "scripts/lib/agent/**": { statements: 95, branches: 80, functions: 96, lines: 95 },
        "scripts/lib/digest/**": { statements: 97, branches: 87, functions: 99, lines: 100 },
        // The picture list from disk, the upload to the picture store and the pull from it (npm run media:manifest,
        // npm run media:upload, npm run media:pull).
        "scripts/lib/media/**": { statements: 99, branches: 95, functions: 98, lines: 99 },
        "scripts/lib/serve/**": { statements: 94, branches: 85, functions: 88, lines: 96 },
        "scripts/lib/verify/**": { statements: 65, branches: 58, functions: 53, lines: 69 },
        "components/pages/enquiry-action.ts": { statements: 96, branches: 100, functions: 85, lines: 96 },
        // The formatter and the environment's validation, each held on its own to what it measures.
        "lib/format.ts": { statements: 100, branches: 100, functions: 100, lines: 100 },
        "lib/env.ts": { statements: 100, branches: 98, functions: 100, lines: 100 },
      },
    },
  },
});
