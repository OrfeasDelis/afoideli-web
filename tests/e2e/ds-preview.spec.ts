// Against the production build (in Chromium; in Firefox and WebKit too under npm run e2e:all): every page of the preview
// route, the index and the 24 component previews (and the overlays fixture), shows no console error and no page error,
// and overflows sideways nowhere, at 390, 768 and 1440px, in Greek and in English: the document does not scroll
// sideways (document.documentElement.scrollWidth > clientWidth), and no box in it cuts off or scrolls sideways content
// wider than itself (tests/e2e/overflow-probe.ts), outside the containers built to scroll sideways and a card image's
// hover zoom. A frame clips what runs past it, so a panel that scrolls sideways inside a frame never widens the
// document and only the probe finds it: narrowed to its column at 390px, the FilterBar preview's phone frame would make
// its sheet scroll so, which is why the frame keeps its 390px.
// Each width is a fresh load: every test has a page of its own, opened at its width, hydrated, then scrolled to its end
// so that what loads below the fold loads too, and the network has settled. A page resized from one width to the next
// would carry its first load into the second: the navigation cuts short the link prefetches the resize starts, and
// WebKit reports each one as a page error. Every page carries robots noindex, nofollow, and none sends the asset
// store's /_blob/<id> address, neither in its markup nor in the props it gives its client components: images are the
// vendored files at their served addresses. The route is on in this build, and a server whose environment turns it
// off refuses to serve the build, since the switch is the build's (ds-preview-off.spec.ts proves the other way). The
// pages are listed from the route's own catalogue, so a page added there is checked here. No colour or font literal appears in this file: npm run verify scans it.
import { expect, test, type Page } from "@playwright/test";
import { PREVIEW_CATALOGUE } from "../../components/ds-preview/catalogue.ts";
import { openHydrated } from "./hydration.ts";
import { sidePort, startServer } from "./next-server.ts";
import { SIDEWAYS_SCROLLERS, wideBoxes, type WideBox } from "./overflow-probe.ts";
import { previewRouteBuilt } from "./preview-build.ts";

test.describe.configure({ mode: "parallel" });

/** The three widths every preview page is checked at: a phone, a tablet, a desktop. */
const WIDTHS = [390, 768, 1440] as const;
const HEIGHT = 900;

interface PageReport {
  readonly errors: readonly string[];
  readonly overflow: { readonly scrollWidth: number; readonly clientWidth: number } | null;
  readonly wide: readonly WideBox[];
  readonly robots: string | null;
}

/**
 * Opens the page in the test's own window, as a visitor would, and reports its errors, the document's sideways
 * overflow, the boxes that cut off or scroll content wider than themselves, and its robots line.
 */
async function visit(page: Page, path: string): Promise<PageReport> {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => {
    errors.push(`page: ${error.message}`);
  });
  await openHydrated(page, path);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForLoadState("networkidle");
  const overflow = await page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth > clientWidth ? { scrollWidth, clientWidth } : null;
  });
  const wide = await page.evaluate(wideBoxes, SIDEWAYS_SCROLLERS);
  const robots = await page.locator('meta[name="robots"]').getAttribute("content");
  return { errors: [...errors], overflow, wide, robots };
}

const PAGES = [{ name: "index", segment: "" }, ...PREVIEW_CATALOGUE.map(({ name }) => ({ name, segment: `/${name}` }))];

const LANGUAGES = [
  { lang: "el", prefix: "" },
  { lang: "en", prefix: "/en" },
] as const;

for (const width of WIDTHS) {
  test.describe(`at ${width}px`, () => {
    // The window each test's page opens in.
    test.use({ viewport: { width, height: HEIGHT } });

    for (const { lang, prefix } of LANGUAGES) {
      for (const { name, segment } of PAGES) {
        const path = `${prefix}/ds-preview${segment}`;
        test(`${name} (${lang}): no console error and no sideways overflow`, async ({ page }) => {
          const report = await visit(page, path);
          expect(report.errors, `${path} at ${width}px`).toEqual([]);
          expect(report.overflow, `${path} at ${width}px`).toBeNull();
          expect(report.wide, `${path} at ${width}px`).toEqual([]);
          expect(report.robots, `${path} at ${width}px`).toBe("noindex, nofollow");
        });
      }
    }
  });
}

/** The previews that fix a phone's frame at 390px, and how many such frames each shows. */
const PHONE_FRAMES = [
  { path: "/ds-preview/filter-bar", count: 1 },
  { path: "/ds-preview/mobile-nav", count: 3 },
] as const;

/** Where each phone's frame lies at a window's width: at 390px it spans the window; at 768px it keeps its place at its column's start. */
const PHONE_FRAME_BOXES = [
  { width: 390, box: { x: 0, width: 390 } },
  { width: 768, box: { x: 24, width: 390 } },
] as const;

test("keeps each phone's frame at its 390px up to the window's width (SITE_PLAN.md 4.7, Throughout)", async ({ page }) => {
  for (const { width, box } of PHONE_FRAME_BOXES) {
    await page.setViewportSize({ width, height: HEIGHT });
    for (const { path, count } of PHONE_FRAMES) {
      await openHydrated(page, path);
      const frames = await page.locator(".ad-frame").evaluateAll((elements) =>
        elements.map((element) => {
          const { x, width: frameWidth } = element.getBoundingClientRect();
          return { x, width: frameWidth };
        }),
      );
      expect(frames, `${path} at ${width}px`).toEqual(Array.from({ length: count }, () => box));
    }
  }
});

test("lists all 25 pages of the route on its index, in each language", async ({ page }) => {
  for (const { prefix } of LANGUAGES) {
    await openHydrated(page, `${prefix}/ds-preview`);
    const links = await page.locator("main section a").evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")));
    expect(links.sort()).toEqual(PREVIEW_CATALOGUE.map(({ name }) => `${prefix}/ds-preview/${name}`).sort());
  }
});

test("serves the demo's journal where the Downloads preview links it", async ({ page, request }) => {
  await openHydrated(page, "/ds-preview/downloads");
  const href = await page.locator('a[href$=".pdf"]').first().getAttribute("href");
  expect(href).toMatch(/^\/_next\/static\/media\/kronos-kore-and-more-journal-2026\.[\w-]+\.pdf$/);
  const response = await request.get(href ?? "");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("application/pdf");
});

/** Every address of the route, in both languages. */
const ADDRESSES = LANGUAGES.flatMap(({ prefix }) => PAGES.map(({ segment }) => `${prefix}/ds-preview${segment}`));

test("sends no address of the asset store with any page, in its markup or in what it gives its client components", async ({
  request,
}) => {
  for (const address of ADDRESSES) {
    const response = await request.get(address);
    expect(response.status(), address).toBe(200);
    expect(await response.text(), address).not.toContain("/_blob/");
  }
});

/** The port of the server whose environment turns the route off. */
const MISMATCHED_PORT = sidePort(3102);

// The switch is the build's, so a server whose environment says otherwise refuses to run rather than serve the build in
// another stage (lib/stage-guard.ts, instrumentation.ts). Every address answers 500, none with a page, and the server's
// error output names the difference.
test("refuses to serve the build from a server whose environment turns the route off and names another stage", async ({
  browserName,
  playwright,
}) => {
  test.skip(browserName !== "chromium", "Requests only: one server of its own is enough");
  test.setTimeout(180_000);
  expect(previewRouteBuilt(), "the build in .next has the preview route on").toBe("on");
  const server = await startServer(MISMATCHED_PORT, { DS_PREVIEW: "false", SITE_STAGE: "production", SITE_URL: "https://www.example.test" });
  try {
    const request = await playwright.request.newContext({ baseURL: server.baseURL });
    try {
      for (const address of [...ADDRESSES, "/", "/en"]) {
        const response = await request.get(address, { maxRedirects: 0 });
        expect(response.status(), address).toBe(500);
        expect(await response.text(), address).not.toContain("ad-preview");
      }
      expect(server.errors()).toContain("The site refuses to run: the site was built for the review stage and runs in the production stage");
    } finally {
      await request.dispose();
    }
  } finally {
    await server.stop();
  }
});
