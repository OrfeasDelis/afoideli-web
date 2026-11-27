// The listings' filters in the browser (components/ui/FilterBar, styles/components/filter-bar.css), on every listing of
// the site that draws them, among the Collections index and the category pages (records.ts). The toolbar responds to
// the page's width, not the window's. Below 1024px of page width «Φίλτρα» stands in place of the facets and opens them
// all in the sheet, a modal dialog, which Escape closes, handing focus back to «Φίλτρα». From 1024px the facets stand
// in the toolbar and «Φίλτρα» is not displayed: it cannot take focus, and Tab passes it by. A sheet open when the page
// grows to 1024px stays drawn and modal over the page and closes as before; «Φίλτρα» can no longer take focus then,
// so focus moves to the toolbar's first control, the first facet. The words come from the site's messages. No colour
// or font literal appears in this file: npm run verify scans it.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import * as z from "zod";
import { openHydrated } from "./hydration.ts";
import { categoryIds } from "./records.ts";

const Messages = z.object({ ds: z.object({ filters: z.string() }) });
const MESSAGES = fileURLToPath(new URL("../../messages/el.json", import.meta.url));
const { filters: FILTERS } = Messages.parse(JSON.parse(readFileSync(MESSAGES, "utf8"))).ds;

/** The components' wide container width, --layout-bp-lg in styles/tokens.css. */
const LG = 1024;
const HEIGHT = 900;

/** The listings that may draw filters: the Collections index and every category page. */
const CANDIDATES = ["/collections", ...categoryIds().map((id) => `/categories/${id}`)];

/** The toolbar's sheet button and first facet, found by the classes the component draws. */
const SHEET_BUTTON = ".ad-filterbar .ad-filterbar__sheetbtn";
const FIRST_FACET = ".ad-filterbar__facets .ad-filterbtn";

/**
 * Sets the window so that the page, div.ad-page, the container every component responds to, is `width` wide, a
 * scrollbar the engine draws aside; returns the page's width as drawn.
 */
async function setPageWidth(page: Page, width: number): Promise<number> {
  const pageWidth = (): Promise<number> => page.locator("body > div.ad-page").evaluate((root) => root.clientWidth);
  await page.setViewportSize({ width, height: HEIGHT });
  const drawn = await pageWidth();
  if (drawn !== width) await page.setViewportSize({ width: width + (width - drawn), height: HEIGHT });
  return pageWidth();
}

/** Whether the element takes focus when asked: an element the page does not draw cannot. */
function takesFocus(element: HTMLElement | SVGElement): boolean {
  element.focus();
  return document.activeElement === element;
}

/** The listings, among the candidates, whose toolbar draws facets and the sheet button: the first `limit` of them. */
async function listingsWithFilters(page: Page, limit = CANDIDATES.length): Promise<readonly string[]> {
  const found: string[] = [];
  for (const path of CANDIDATES) {
    if (found.length === limit) break;
    await page.goto(path, { waitUntil: "domcontentloaded" });
    if ((await page.locator(SHEET_BUTTON).count()) > 0 && (await page.locator(FIRST_FACET).count()) > 0) found.push(path);
  }
  return found;
}

test("from 1024px of page width the facets stand in the toolbar and «Φίλτρα» is not displayed, so Tab passes it by", async ({ page }) => {
  test.setTimeout(120_000);
  const listings = await listingsWithFilters(page);
  expect(listings.length, "listings that draw filters").toBeGreaterThan(0);
  for (const path of listings) {
    await openHydrated(page, path);
    const button = page.locator(SHEET_BUTTON);
    const firstFacet = page.locator(FIRST_FACET).first();
    for (const width of [LG, 1440]) {
      expect(await setPageWidth(page, width), `${path}: the page is ${width}px wide`).toBe(width);
      await expect(button, `${path} at ${width}px: «Φίλτρα» is not displayed`).toBeHidden();
      await expect(firstFacet, `${path} at ${width}px: the facets show`).toBeVisible();
      expect(await button.evaluate(takesFocus), `${path} at ${width}px: «Φίλτρα» takes no focus`).toBe(false);
      // «Φίλτρα» comes before the facets: Shift+Tab from the first facet would reach it if Tab did.
      await firstFacet.focus();
      await page.keyboard.press("Shift+Tab");
      await expect(button, `${path} at ${width}px: Tab passes «Φίλτρα» by`).not.toBeFocused();
      await expect(firstFacet).not.toBeFocused();
    }
    expect(await setPageWidth(page, LG - 1), `${path}: the page is ${LG - 1}px wide`).toBe(LG - 1);
    await expect(button, `${path} at ${LG - 1}px: «Φίλτρα» shows`).toBeVisible();
    await expect(firstFacet, `${path} at ${LG - 1}px: the facets stay in the sheet`).toBeHidden();
  }
});

test("below 1024px of page width «Φίλτρα» opens the sheet, and Escape closes it and hands focus back", async ({ page }) => {
  const [path] = await listingsWithFilters(page, 1);
  expect(path, "a listing that draws filters").toBeDefined();
  for (const width of [390, 900]) {
    await setPageWidth(page, width);
    await openHydrated(page, path ?? "");
    const opener = page.getByRole("button", { name: FILTERS, exact: true });
    await expect(opener).toBeVisible();
    await opener.click();
    const sheet = page.getByRole("dialog", { name: FILTERS, exact: true });
    await expect(sheet, `at ${width}px`).toBeVisible();
    await expect(sheet).toHaveAttribute("aria-modal", "true");
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(opener, `at ${width}px: focus returns to «Φίλτρα»`).toBeFocused();
  }
});

test("a sheet open when the page grows to 1024px stays drawn and modal, closes, and hands focus to the first facet", async ({ page }) => {
  const [path] = await listingsWithFilters(page, 1);
  expect(path, "a listing that draws filters").toBeDefined();
  await setPageWidth(page, 900);
  await openHydrated(page, path ?? "");
  const inertAtRest = await page.locator("[inert]").count();
  const opener = page.getByRole("button", { name: FILTERS, exact: true });
  await opener.click();
  const sheet = page.getByRole("dialog", { name: FILTERS, exact: true });
  await expect(sheet).toBeVisible();

  await setPageWidth(page, 1440);
  await expect(opener, "«Φίλτρα» is no longer displayed").toBeHidden();
  await expect(sheet, "the sheet is still drawn over the page").toBeVisible();
  await expect(sheet).toHaveAttribute("aria-modal", "true");
  expect(await page.locator("[inert]").count(), "the page behind is inert").toBeGreaterThan(inertAtRest);

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page.locator("[inert]"), "the page is no longer inert").toHaveCount(inertAtRest);
  await expect(page.locator(FIRST_FACET).first(), "focus moves to the first facet, not to the page").toBeFocused();
});
