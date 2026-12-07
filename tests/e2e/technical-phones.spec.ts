// In the browser: on every collection page whose record holds a technical table, opening «Τεχνικά χαρακτηριστικά» on a
// phone leaves the page as wide as the window, and the table scrolls sideways inside its own labelled region, its first
// column pinned, as the accessibility rules ask of a technical table on a narrow screen. The pages are derived from the
// records, in Greek and in English, at 390px and 320px. From the first breakpoint up the open table never widens the
// page either. Every product sheet whose record holds a technical table is held to the same at five widths, its pinned
// column leaving the values in view. No colour literal appears in this file (npm run verify scans it).
import { expect, test, type Page } from "@playwright/test";
import { openHydrated } from "./hydration.ts";
import { collectionsWithTechnical, productsWithTechnical } from "./records.ts";

const PAGES = collectionsWithTechnical();
const SHEETS = productsWithTechnical();

/**
 * How long a test that walks every page, or every sheet, has for each one it opens: its limit is this times their
 * number, so that it grows with the records, where a fixed limit runs out. A page opens, hydrates and is measured well
 * within it; a wrong value still fails the test at once, and a page that never loads still fails it once the test's
 * time is spent.
 */
const PAGE_BUDGET_MS = 2_000;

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

/** The pinned first column's width and the box's, with the table scrolled to its end. */
async function pinned(page: Page): Promise<readonly { readonly box: number; readonly column: number }[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll("main .fb-collection-disclosure .ad-tablewrap")].map((region) => {
      region.scrollLeft = region.scrollWidth;
      const cell = region.querySelector("tbody th");
      return { box: region.clientWidth, column: cell === null ? 0 : cell.getBoundingClientRect().width };
    }),
  );
}

// The original table pins the first column at its longest label's width, so a label wider than the box would hide every
// value for the whole scroll. Below 1051px the column is bounded and its labels wrap, so the values always pass beside
// it.
for (const [width, room] of [
  [320, 120],
  [390, 180],
  [761, 450],
  [1024, 700],
] as const) {
  test(`at ${width}px the pinned column leaves at least ${room}px of the box to the values`, async ({ page }) => {
    test.setTimeout(PAGE_BUDGET_MS * PAGES.length);
    await page.setViewportSize({ width, height: 844 });
    for (const path of PAGES) {
      await openHydrated(page, path);
      await openTechnical(page);
      for (const { box, column } of await pinned(page)) expect(box - column, `${path} at ${width}px`).toBeGreaterThanOrEqual(room);
    }
  });
}

// 1051 to 1200px too: a table wider than the files column (one of 1,174px) would slide the page sideways there.
for (const width of [761, 1024, 1051, 1100, 1200, 1440]) {
  test(`at ${width}px the open table never widens the page either`, async ({ page }) => {
    test.setTimeout(PAGE_BUDGET_MS * PAGES.length);
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await openHydrated(page, path);
      await openTechnical(page);
      const { over, regions } = await measure(page);
      expect(over, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      for (const region of regions) expect(region.right, `${path} at ${width}px`).toBeLessThanOrEqual(width);
    }
  });
}

/** Each region's first value, with the region scrolled to its start: its cell's width and how much of it shows beside the pinned column. */
async function firstValues(page: Page): Promise<readonly { readonly cell: number; readonly shown: number }[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll("main .fb-collection-disclosure .ad-tablewrap")].map((region) => {
      region.scrollLeft = 0;
      const box = region.getBoundingClientRect();
      const column = region.querySelector("tbody th")?.getBoundingClientRect().width ?? 0;
      const cell = region.querySelector("tbody tr td")?.getBoundingClientRect();
      if (cell === undefined) return { cell: 0, shown: 0 };
      return { cell: cell.width, shown: Math.min(cell.right, box.left + region.clientWidth) - Math.max(cell.left, box.left + column) };
    }),
  );
}

test("the records hold product sheets with technical tables to test", () => {
  expect(SHEETS.length).toBeGreaterThan(0);
});

// A product sheet's technical table behaves as a collection page's. Below 1051px the pinned column takes the same bounds
// and its labels wrap, so at every width the page stays as wide as the window, the table scrolls in its labelled region
// with its first column pinned, and the first value shows whole beside that column.
for (const [width, room] of [
  [320, 120],
  [390, 180],
  [761, 450],
  [1024, 700],
  [1440, 0],
] as const) {
  for (const lang of ["el", "en"] as const) {
    test(`at ${width}px every product sheet's open technical table (${lang}) scrolls in its region and shows its first value beside the pinned column`, async ({ page }) => {
      test.setTimeout(PAGE_BUDGET_MS * SHEETS.length);
      await page.setViewportSize({ width, height: 900 });
      for (const path of SHEETS) {
        const address = lang === "el" ? path : `/en${path}`;
        await openHydrated(page, address);
        await openTechnical(page);
        const { over, regions } = await measure(page);
        expect(regions.length, address).toBeGreaterThan(0);
        expect(over, `${address} at ${width}px`).toBeLessThanOrEqual(0);
        for (const region of regions) {
          expect(region.label, address).not.toBeNull();
          expect(region.right, address).toBeLessThanOrEqual(width);
          expect(region.overflowX, address).toBe("auto");
          expect(region.pinned, address).toBe("sticky");
        }
        for (const { cell, shown } of await firstValues(page)) {
          expect(cell, address).toBeGreaterThan(0);
          expect(shown, `${address} at ${width}px: the first value beside the pinned column`).toBeGreaterThanOrEqual(cell - 1);
        }
        for (const { box, column } of await pinned(page)) expect(box - column, `${address} at ${width}px`).toBeGreaterThanOrEqual(room);
      }
    });
  }
}
