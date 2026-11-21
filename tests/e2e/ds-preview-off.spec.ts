// Step 1.10 (SITE_PLAN.md 4.3 and 4.4): a build made with DS_PREVIEW off answers Not found at every address of the
// preview route, in both languages: the index, each of the catalogue's pages, and a name the route has none of; the
// site's own pages still answer. The switch is the build's (DECISIONS.md 1.10): next.config.ts hands DS_PREVIEW and
// SITE_STAGE to the build, which writes their values into the pages, so the server's environment never turns the
// route back on. The proof is a build with the route off:
//   DS_PREVIEW=false npm run build
//   npx playwright test tests/e2e/ds-preview-off.spec.ts
// Playwright's web server runs in the run's environment, whatever it holds, and one test starts a server of its own
// whose environment turns the route on, which refuses to run since round 17 (R-40); each address is asked twice, since a page rendered on demand answers the
// second request from what the first rendered. This file runs only against a build with the route off, read from the
// build itself (preview-build.ts); the other specs assume the route on. No colour or font literal appears in this
// file: npm run verify scans it.
import { expect, test, type APIRequestContext } from "@playwright/test";
import { PREVIEW_CATALOGUE } from "../../components/ds-preview/catalogue.ts";
import { sidePort, startServer } from "./next-server.ts";
import { previewRouteBuilt } from "./preview-build.ts";

test.skip(previewRouteBuilt() !== "off", "The switched-off route is checked only against a build made with DS_PREVIEW off");

const ADDRESSES = ["", ...PREVIEW_CATALOGUE.map(({ name }) => `/${name}`), "/[test]-none"].flatMap((segment) => [
  `/ds-preview${segment}`,
  `/en/ds-preview${segment}`,
]);

/** The port of the server whose environment turns the route on. */
const MISMATCHED_PORT = sidePort(3101);

/** Expects every preview address to answer Not found twice, without a preview, and the site's own pages to answer. */
async function expectRouteOff(request: APIRequestContext): Promise<void> {
  for (const address of ADDRESSES) {
    for (const attempt of ["first", "second"]) {
      const response = await request.get(address, { maxRedirects: 0 });
      expect(response.status(), `${address} (${attempt} request)`).toBe(404);
      expect(await response.text(), `${address} (${attempt} request)`).not.toContain("ad-preview");
    }
  }
  for (const address of ["/", "/en"]) {
    expect((await request.get(address)).status(), address).toBe(200);
  }
}

test(`answers Not found at all ${ADDRESSES.length} preview addresses, and the site's pages still answer`, async ({ request }) => {
  await expectRouteOff(request);
});

// Round 17 (R-40): a server whose environment turns the route on, against a build made with it off, refuses to run
// (lib/stage-guard.ts): every address answers 500, none with a preview, and its error output names the difference.
test("refuses to serve the build from a server whose environment turns the route on: the switch is the build's", async ({
  browserName,
  playwright,
}) => {
  test.skip(browserName !== "chromium", "Requests only: one server of its own is enough");
  test.setTimeout(180_000);
  const server = await startServer(MISMATCHED_PORT, { DS_PREVIEW: "true", SITE_STAGE: "review" });
  try {
    const request = await playwright.request.newContext({ baseURL: server.baseURL });
    try {
      for (const address of [...ADDRESSES, "/", "/en"]) {
        const response = await request.get(address, { maxRedirects: 0 });
        expect(response.status(), address).toBe(500);
        expect(await response.text(), address).not.toContain("ad-preview");
      }
      expect(server.errors()).toContain("The site refuses to run: the site was built with the preview route off");
    } finally {
      await request.dispose();
    }
  } finally {
    await server.stop();
  }
});
