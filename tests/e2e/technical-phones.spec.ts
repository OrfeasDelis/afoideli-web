// Round 17, wave 8 (BR-05, the owner's answer of 22 November: "The table scrolls inside its own box, as on product
// pages"), in the browser: on every collection page whose record holds a technical table, opening «Τεχνικά
// χαρακτηριστικά» on a phone leaves the page as wide as the window, and the table scrolls sideways inside its own labelled
// region, its first column pinned, as CLAUDE.md 6 asks and as the product sheet already does. The pages are derived from
// the records, in Greek and in English, at 390px and 320px. From the first breakpoint up the open table never widens the
// page either. No colour literal appears in this file (npm run verify scans it).
import { expect, test, type Page } from "@playwright/test";
import { openHydrated } from "./hydration.ts";
import { collectionsWithTechnical } from "./records.ts";

const PAGES = collectionsWithTechnical();

/** The page's sideways scroll, and each technical region's box against what it holds. */
async function measure(page: Page): Promise<{ readonly over: number; readonly regions: readonly { label: string | null; right: number; client: number; scroll: number; overflowX: string; pinned: string | null }[] }> {
  return page.evaluate(() => ({
    over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    regions: [...document.querySelectorAll("main .fb-collection-disclosure .ad-tablewrap")].map((region) => ({
      label: region.getAttribute("aria-label"),
      right: region.getBoundingClientRect().right,
      client: region.clientWidth,
      scroll: region.scrollWidth,
      overflowX: getComputedStyle(region).overflowX,
      pinned: (() => {
        const cell = region.querySelector("tbody th");
        return cell === null ? null : getComputedStyle(cell).position;
      })(),
    })),
  }));
}

/** Opens every closed technical disclosure of the page's main. */
async function openTechnical(page: Page): Promise<void> {
  const buttons = page.locator("main .fb-collection-disclosure button.ad-accordion__btn");
  const count = await buttons.count();
  for (let index = 0; index < count; index += 1) {
    const button = buttons.nth(index);
    if ((await button.getAttribute("aria-expanded")) === "true") continue;
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
  }
}

test("the records hold technical tables to test", () => {
  expect(PAGES.length).toBeGreaterThan(0);
});

for (const width of [390, 320]) {
  for (const path of PAGES) {
    for (const address of [path, `/en${path}`]) {
      test(`${address}: the open technical table scrolls inside its own region at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await openHydrated(page, address);
        await openTechnical(page);
        const { over, regions } = await measure(page);
        expect(regions.length).toBeGreaterThan(0);
        expect(over).toBeLessThanOrEqual(0);
        const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
        for (const region of regions) {
          expect(region.label).not.toBeNull();
          expect(region.right).toBeLessThanOrEqual(clientWidth);
          expect(region.overflowX).toBe("auto");
          // The table is wider than a phone's column: it scrolls inside the region, the first column pinned.
          expect(region.scroll).toBeGreaterThan(region.client);
          expect(region.pinned).toBe("sticky");
        }
      });
    }
  }
}

test("from the first breakpoint up the open table never widens the page either", async ({ page }) => {
  // 1051 to 1200px: a table wider than the files column slid the page sideways there too (Sensiterre's 1,174px table).
  for (const width of [761, 1024, 1051, 1100, 1200, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await openHydrated(page, path);
      await openTechnical(page);
      const { over, regions } = await measure(page);
      expect(over, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      for (const region of regions) expect(region.right, `${path} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
});
