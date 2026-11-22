// Round 17, wave 8 (BR-19), in the browser: on the listing pages a card's name no longer follows the page's h1 two levels
// down. A screen-reader user moves by heading level, and a missing level reads as a missing section (axe-core's
// heading-order, which the browser review found on six page types). Each listing of cards that stood directly under the h1
// is named by an h2 that the site already writes for the same cards elsewhere: «Συλλογές» over a grid of collection cards,
// as the taps, sanitary-ware, brand and space pages title theirs, and «Στοιχεία επικοινωνίας» over the showrooms' cards, as
// Contact titles the same cards. It is visually hidden, so nothing a visitor sees changes. The pages are derived from the
// taxonomy and the showroom records, in Greek and in English. No colour literal appears in this file (npm run verify scans it).
import { expect, test, type Page } from "@playwright/test";
import { openHydrated } from "./hydration.ts";
import { categoryIds, showroomPages } from "./records.ts";

/** The levels of the headings a screen reader finds in the page's main, in order, with their text. */
async function outline(page: Page): Promise<readonly (readonly [number, string])[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll("main :is(h1, h2, h3, h4, h5, h6)")]
      .filter((heading) => heading.closest("[hidden], [aria-hidden='true']") === null && getComputedStyle(heading).display !== "none" && getComputedStyle(heading).visibility !== "hidden")
      .map((heading) => [Number(heading.tagName.slice(1)), (heading.textContent ?? "").trim().slice(0, 40)] as const),
  );
}

const PAGES: readonly string[] = ["/collections", ...categoryIds().map((id) => `/categories/${id}`), "/showrooms", ...showroomPages()];

/** Each heading that follows the one before it more than one level down, as «h1 → h3 «name»». */
async function jumpsOf(page: Page): Promise<readonly string[]> {
  const levels = await outline(page);
  expect(levels[0]?.[0], "the page's first heading is its h1").toBe(1);
  return levels.flatMap(([level, text], index) => (index > 0 && level > (levels[index - 1]?.[0] ?? 0) + 1 ? [`h${levels[index - 1]?.[0]} → h${level} «${text}»`] : []));
}

for (const path of PAGES) {
  for (const address of [path, `/en${path}`]) {
    test(`${address}: no heading follows another more than one level down`, async ({ page }) => {
      await openHydrated(page, address);
      expect(await jumpsOf(page)).toEqual([]);
    });
  }
}

test("every sub-category page a category's tabs link to keeps its headings in order", async ({ page }) => {
  test.setTimeout(120_000);
  const subs = new Set<string>();
  for (const id of categoryIds()) {
    await openHydrated(page, `/categories/${id}`);
    const links = await page.locator(`main a[href^='/categories/${id}/']`).evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href") ?? ""));
    for (const link of links) if (link !== "") subs.add(link);
  }
  expect(subs.size).toBeGreaterThan(0);
  for (const sub of subs) {
    await openHydrated(page, sub);
    expect(await jumpsOf(page), sub).toEqual([]);
  }
});
