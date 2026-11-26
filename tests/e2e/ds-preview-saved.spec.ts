// Against the production build, in Greek and in English (in Chromium; in Firefox and WebKit too under npm run e2e:all):
// what a visitor saves on one preview breaks no other. The InfoPanel and RangeExplorer previews' save toggles save their
// items in the route's form, as the cards' toggles and the previews' load-time saves do: they link to "#" and show their
// image at the address its vendored file is served at, never the asset store's /_blob/<id>, which the image optimizer
// answers with a 400. The saved list keeps across pages only items that name a path of the site
// (components/ui/behaviour/saved-list.ts), so it keeps such an item for the page's lifetime only, and the Shortlist
// preview, loaded next, lists its own three items, the first reading «Loire · Noble · 120×280 cm · 6 mm», and the
// overlays page's saved list is empty; no page logs a console error or a page error. A visit that moves between
// previews by their links keeps its list in memory, and the Shortlist preview's own items take the place of those
// saved under the same ids. The network settles before each new page, so that no link prefetch is cut short (WebKit
// reports one as a page error; ds-preview.spec.ts). The words come from the site's messages. No colour or font literal
// appears in this file: npm run verify scans it.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import * as z from "zod";
import { SAVED_LIST_KEY } from "../../components/ui/behaviour/saved-list.ts";
import { openHydrated } from "./hydration.ts";

const LANGUAGES = [
  { lang: "el", prefix: "" },
  { lang: "en", prefix: "/en" },
] as const;

const Messages = z.object({ ds: z.object({ save: z.string(), saved: z.string(), shortlist: z.string() }) });
type Words = z.infer<typeof Messages>["ds"];

/** The site's words in the page's language, from messages/<lang>.json. */
function words(lang: "el" | "en"): Words {
  const file = fileURLToPath(new URL(`../../messages/${lang}.json`, import.meta.url));
  return Messages.parse(JSON.parse(readFileSync(file, "utf8"))).ds;
}

/** The Shortlist preview's own first item: Pierre Vive's exact selection, each unit after a non-breaking space. */
const OWN_FIRST_SELECTION = /^Loire · Noble · 120×280\scm · 6\smm$/;
/** Where a static import serves a vendored image. */
const SERVED_IMAGE = /^\/_next\/static\/media\//;

/**
 * The browser asks every site for /favicon.ico, and the site has none: the owner is to supply it (docs/launch-list.md).
 * It goes at app/favicon.ico, with "/favicon.ico" added to ROUTE_FILES in lib/security/paths.ts (tests/security/proxy.test.ts
 * asks for both); then the browser's 404 for it ends, and so can this exception.
 */
const FAVICON = "/favicon.ico";

/** Whether a console message is the browser's report of the missing favicon. */
function isFaviconMiss(url: string): boolean {
  return URL.canParse(url) && new URL(url).pathname === FAVICON;
}

/** The page's console errors and page errors from now on, but the missing favicon's. */
function errorsOf(page: Page): readonly string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && !isFaviconMiss(message.location().url)) errors.push(`console: ${message.text()} (${message.location().url})`);
  });
  page.on("pageerror", (error) => {
    errors.push(`page: ${error.message}`);
  });
  return errors;
}

/** What the saved list holds in the browser's storage. */
async function stored(page: Page): Promise<unknown> {
  return page.evaluate((key): unknown => JSON.parse(window.localStorage.getItem(key) ?? "null"), SAVED_LIST_KEY);
}

/** An item as the route saves it: its id, linking to "#", its image at its served address. */
function inRouteForm(id: string): unknown {
  return expect.objectContaining({ id, href: "#", image: expect.stringMatching(SERVED_IMAGE) });
}

/** Opens a preview, clicks its first save toggle, and waits until `pressed` toggles show the item saved. */
async function saveOn(page: Page, path: string, ds: Words, pressed: number): Promise<void> {
  await openHydrated(page, path);
  await page.getByRole("button", { name: ds.save, exact: true }).first().click();
  await expect(page.getByRole("button", { name: ds.saved, exact: true })).toHaveCount(pressed);
  await page.waitForLoadState("networkidle");
}

/** The Shortlist preview's open drawer: three items, the preview's own first, every thumbnail loaded from a served address. */
async function expectOwnShortlist(page: Page): Promise<void> {
  const items = page.locator(".ad-shortlist__item");
  await expect(items).toHaveCount(3);
  await expect(items.first().locator(".ad-caption")).toHaveText(OWN_FIRST_SELECTION);
  await items.last().scrollIntoViewIfNeeded();
  const thumbnails = await items.locator("img").evaluateAll((images) => images.map((image) => image.getAttribute("src") ?? ""));
  expect(thumbnails).toHaveLength(3);
  expect(thumbnails.filter((src) => src.includes("_blob"))).toEqual([]);
  await page.waitForLoadState("networkidle");
}

for (const { lang, prefix } of LANGUAGES) {
  test.describe(`what a preview saves (${lang})`, () => {
    const ds = words(lang);

    test("InfoPanel's and RangeExplorer's items last for their page, and the Shortlist and overlays pages show no error", async ({
      page,
    }) => {
      const errors = errorsOf(page);
      await saveOn(page, `${prefix}/ds-preview/info-panel`, ds, 2);
      expect(await stored(page)).toEqual([inRouteForm("highline")]);
      await saveOn(page, `${prefix}/ds-preview/range-explorer`, ds, 1);
      // The panel's item links to "#", so this page's load dropped it before the explorer's selection was saved.
      expect(await stored(page)).toEqual([inRouteForm("pierre-vive-loire-noble")]);

      await openHydrated(page, `${prefix}/ds-preview/shortlist`);
      await expectOwnShortlist(page);

      await openHydrated(page, `${prefix}/ds-preview/overlays`);
      await page.getByRole("button", { name: ds.shortlist, exact: true }).click();
      const list = page.getByRole("dialog", { name: ds.shortlist, exact: true });
      await expect(list).toBeVisible();
      await expect(list.locator(".ad-shortlist__item")).toHaveCount(0);
      await expect(list.locator(".ad-shortlist__empty")).toBeVisible();
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
    });

    test("a visit that moves between previews by their links keeps the Shortlist preview's own items", async ({ page }) => {
      const errors = errorsOf(page);
      await saveOn(page, `${prefix}/ds-preview/range-explorer`, ds, 1);
      // A mark on this document: the pages that follow come by their links, so the mark is still there on the Shortlist.
      await page.evaluate(() => Reflect.set(window, "previewVisit", true));
      await page.getByRole("link", { name: "Previews", exact: true }).click();
      await page.waitForURL(`**${prefix}/ds-preview`);
      await page.getByRole("link", { name: "Shortlist", exact: true }).click();
      await page.waitForURL(`**${prefix}/ds-preview/shortlist`);
      expect(await page.evaluate(() => Reflect.get(window, "previewVisit"))).toBe(true);
      await expectOwnShortlist(page);
      expect(errors).toEqual([]);
    });
  });
}
