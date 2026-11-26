// Guards for layout defects a designer's review found and that could come back. The id in a test's title names the
// review's item (docs/history/round-17/punch-list.json) or the owner's decision (docs/DECISIONS.md). No colour literal
// appears in this file (npm run verify scans it): blends are read as computed keywords, and positions as boxes.
import { expect, test } from "@playwright/test";
import { openHydrated } from "./hydration.ts";

test("a packshot on a white ground is multiplied onto the sheet's stage, never drawn as a white square (A-04)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/products/zucchetti-z92254");
  const stage = page.locator(".site-gallery--contain .ad-gallery__stage img").first();
  await expect(stage).toHaveCSS("mix-blend-mode", "multiply");
  const thumb = page.locator(".site-gallery--contain .ad-gallery__thumb img").first();
  await expect(thumb).toHaveCSS("mix-blend-mode", "multiply");
});

test("the sheet's action stands under the facts, in the first view, and covers none of the finishes (A-05)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // The longest column of the Nostromo records, where an action held in place would cut its finish chips in half.
  await openHydrated(page, "/products/fantini-nostromo-8702z692b-4400z692a");
  const action = page.locator(".fb-product-action");
  await expect(action).toHaveCSS("position", "static");
  const box = await action.boundingBox();
  const options = await page.locator(".fb-product-options").boundingBox();
  expect(box && options).toBeTruthy();
  expect(box!.y + box!.height).toBeLessThanOrEqual(900);
  expect(box!.y + box!.height).toBeLessThanOrEqual(options!.y);
});

test("a size that prints its own unit is listed once with it, never «cm cm»", async ({ page }) => {
  for (const path of ["/collections/florim-glam-luxe", "/en/collections/florim-glam-luxe", "/collections/kronos-kore"]) {
    await openHydrated(page, path);
    const text = await page.locator("main").innerText();
    expect(text, path).not.toMatch(/cm\s+cm/u);
  }
});

test("Kore's slabs, cut-outs on white, lie on the page's ground; DIN's full-bleed colours keep theirs (D-14)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/kronos-kore");
  const kore = page.locator("#range .ad-swatch__chip img").first();
  await kore.scrollIntoViewIfNeeded();
  await expect(kore).toHaveCSS("mix-blend-mode", "multiply");
  await openHydrated(page, "/collections/mutina-din");
  const din = page.locator("#range .ad-swatch__chip img").first();
  await din.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await expect(din).toHaveCSS("mix-blend-mode", "normal");
});
