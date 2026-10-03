// End-to-end tests (SITE_PLAN.md 4.1, Tests): tests/e2e on Chromium, Firefox and WebKit, against the production
// build. Run `npm run build` first, then `npm run e2e`. Playwright starts `next start` on port 3100 for the run and
// stops it afterwards; a server already listening there is never reused, so a pass always describes this build.
import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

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
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: false,
  },
});
