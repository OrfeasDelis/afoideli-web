// The five families locked in round 17, in the browser: each record's collection page takes its family's layout by its
// category, has one h1 and does not scroll sideways on a phone, in Greek and in English; the parts that act once the page
// has hydrated act (the finishes past twelve, the choice of a finish named as a pair); a radiator's accessories without a
// photograph are listed by name. No colour literal appears in this file (npm run verify scans it).
import { expect, test } from "@playwright/test";
import { openHydrated } from "./hydration.ts";

/** Each family's collections, with the class of the layout its category gives it. */
const COLLECTIONS: readonly (readonly [string, string])[] = [
  ["/collections/ceramica-cielo-itaca", "fb-collection--fittings"],
  ["/collections/ceramica-cielo-enjoy", "fb-collection--fittings"],
  ["/collections/ceramica-flaminia-app", "fb-collection--fittings"],
  ["/collections/decor-walther-brownie", "fb-collection--fittings"],
  ["/collections/decor-walther-stone", "fb-collection--fittings"],
  ["/collections/decor-walther-crystal", "fb-collection--fittings"],
  ["/collections/tubes-terre", "fb-collection--tile"],
  ["/collections/effe-yoku", "fb-collection--tile"],
  ["/collections/scavolini-poetica", "fb-collection--kitchen"],
];

for (const [path, layout] of COLLECTIONS) {
  for (const address of [path, `/en${path}`]) {
    test(`${address} takes its family's layout, has one h1 and does not scroll sideways at 390px`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await openHydrated(page, address);
      await expect(page.locator(`main.${layout}`)).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test("sanitary ware lists twelve finishes in its head and shows the rest in place on «Εμφάνιση όλων»", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/ceramica-cielo-itaca");
  const rest = page.locator(".fb-fit-finishes__rest");
  const more = page.locator(".fb-fit-finishes").getByRole("button", { name: "Εμφάνιση όλων (27)" });
  await expect(rest).toBeHidden();
  await more.click();
  await expect(rest).toBeVisible();
  await expect(more).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".fb-fit-finishes li")).toHaveCount(27);
});

test("a finish named as a pair is chosen one part at a time, and a pair the maker does not list is asked for", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/products/decor-walther-accessories-kr-tab");
  const readout = page.locator(".fb-product-axes__readout");
  await expect(readout).toHaveText("Crystal clear / Chrome · 0942456");
  const [glass, handle] = [page.locator(".fb-product-axes [role='radiogroup']").nth(0), page.locator(".fb-product-axes [role='radiogroup']").nth(1)];
  await handle.getByRole("radio", { name: "Matte Black" }).click();
  await expect(readout).toHaveText("Crystal clear / Matte Black · 0942756");
  await glass.getByRole("radio", { name: /^Pink/u }).click();
  await expect(readout).toHaveText("Pink / Matte Black · Κατόπιν ερωτήματος");
  // The arrow keys move the choice within a part, as the system's radio groups do.
  await glass.getByRole("radio", { checked: true }).press("ArrowRight");
  await expect(glass.getByRole("radio", { checked: true })).toHaveText(/^Purple/u);
});

test("a radiator's products without a photograph are listed by name under their group's cells, with no empty frame", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/tubes-terre");
  const products = page.locator("#products");
  // Every product of the record is a cell with its photograph or a line of its name; no frame stands empty.
  await expect(products.locator(".ad-media--empty")).toHaveCount(0);
  await expect(products.locator(".fb-fit-cell, .fb-line")).toHaveCount(11);
  await expect(products.locator(".fb-fit-cell:not(:has(img))")).toHaveCount(0);
  // A group with some photographs: its lines stand under its cells, inside the group.
  await expect(page.locator("#products-other .fb-fit-grid + .fb-lines .fb-line").first()).toBeVisible();
});
