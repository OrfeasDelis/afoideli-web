// Round 17, wave 8 (the owner's answer of 22 November: "A chart opens at full size when clicked"), in the browser: on every
// collection page whose record holds colour charts, each chart's picture is a link to the chart's own file; pressed, by the
// pointer or by the keyboard, it opens the file in the same tab at the file's size, and the browser's back button returns
// to the page. The link draws the site's 2px focus ring. The pages are derived from the records, in Greek and in English.
// No colour literal appears in this file (npm run verify scans it).
import { expect, test } from "@playwright/test";
import { openHydrated } from "./hydration.ts";
import { collectionsWithCharts } from "./records.ts";

const PAGES = collectionsWithCharts();

test("the records hold colour charts to test", () => {
  expect(PAGES.length).toBeGreaterThan(0);
});

for (const path of PAGES) {
  for (const address of [path, `/en${path}`]) {
    test(`${address}: a chart pressed opens its own file at full size, and back returns to the page`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await openHydrated(page, address);
      const links = page.locator("section#charts figure a");
      const count = await links.count();
      expect(count).toBeGreaterThan(0);
      expect(count).toBe(await page.locator("section#charts figure").count());
      const href = (await links.first().getAttribute("href")) ?? "";
      expect(href).toMatch(/\.(webp|png|jpe?g)$/u);
      await links.first().click();
      await page.waitForURL((url) => url.pathname === href);
      const natural = await page.evaluate(() => {
        const image = document.querySelector("img");
        return image === null ? null : { width: image.naturalWidth, height: image.naturalHeight };
      });
      expect(natural?.width ?? 0).toBeGreaterThan(400);
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`${address}$`, "u"));
    });
  }
}

test("on a phone a chart is reached by the keyboard, draws the 2px ring, and Enter opens it", async ({ page }) => {
  const [path] = PAGES;
  test.skip(path === undefined, "no record holds colour charts");
  await page.setViewportSize({ width: 390, height: 844 });
  await openHydrated(page, path ?? "/");
  const link = page.locator("section#charts figure a").first();
  await link.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  const ring = await link.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: style.outlineWidth };
  });
  expect(ring).toEqual({ style: "solid", width: "2px" });
  const href = (await link.getAttribute("href")) ?? "";
  await page.keyboard.press("Enter");
  await page.waitForURL((url) => url.pathname === href);
});
