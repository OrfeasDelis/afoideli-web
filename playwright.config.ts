// End-to-end tests (SITE_PLAN.md 4.1, Tests): tests/e2e against the production build. Run `npm run build` first, then
// `npm run e2e`, which runs the Chromium projects, chromium and controls, as npm run check does (the owner, 2026-11-23:
// "Chrome only is enough"); `npm run e2e:all` runs every project, Firefox and WebKit too, on a machine that has them
// (`npx playwright install`). Playwright starts `next start` on port 3100 for the run and stops it afterwards; a server
// already listening there is never reused, so a pass always describes this build.
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

/**
 * The run's servers ignore the site password and the agent API's keys that .env.local may hold, as npm run verify's
 * server does (scripts/lib/verify/site.ts; the owner, 2026-11-23: "The tests ignore the password, as the site check
 * does"): with a password there, every page answered with the password's challenge and every spec failed. Given empty,
 * a setting counts as unset (lib/env.ts), and Next.js leaves it so instead of taking .env.local's (@next/env sets only
 * what the environment lacks). Set on the run's environment too, they reach every server a spec starts with that
 * environment (tests/e2e/next-server.ts); a spec that wants a password or keys gives its own.
 */
const IGNORED_LOCAL_SETTINGS = { SITE_ACCESS_PASSWORD_SHA256: "", AGENT_API_KEY_SHA256: "", OWNER_API_KEY_SHA256: "" } as const;
Object.assign(process.env, IGNORED_LOCAL_SETTINGS);

/**
 * The preview route's controls check (step 1.10): it acts on every control of every preview page, loading its pages
 * hundreds of times, in one engine, since what a control does is the page's code. It runs in a Chromium project of its
 * own with at most three workers: with as many of its tests at once as the run has workers, the other specs, which
 * share the machine and the server, ran past their timeouts.
 */
const CONTROLS_SPEC = /ds-preview-controls\.spec\.ts$/;
const CONTROLS_WORKERS = 3;

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  forbidOnly: true,
  reporter: "list",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, testIgnore: CONTROLS_SPEC },
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, testIgnore: CONTROLS_SPEC },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, testIgnore: CONTROLS_SPEC },
    { name: "controls", use: { ...devices["Desktop Chrome"] }, testMatch: CONTROLS_SPEC, workers: CONTROLS_WORKERS },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: false,
    env: { ...IGNORED_LOCAL_SETTINGS },
  },
});
