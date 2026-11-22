// Round 17, wave 5 (drafts awaiting the owner): bathroom furniture and mirrors in the browser. Each collection takes the
// fittings layout by its category, has one h1 and does not scroll sideways on a phone, in Greek and in English; Inda
// Testadura's washbasin renders stand in the wide frame, each trimmed of its own white ground; a washbasin's page opens on
// the washbasin, its finishes' samples in their chips; Zebis Smile's models say no shared type line, and a model's drawing
// is contained on its page's stage; Antonio Lupi Street's columns that tell no configuration apart are said once above its
// table, which scrolls in its own region on a phone;
// Antonio Lupi Collage's codes stand as a list of names while their photographs wait. No colour literal appears in this
// file (npm run verify scans it).
import { expect, test } from "@playwright/test";
import { openHydrated } from "./hydration.ts";

const COLLECTIONS: readonly string[] = ["/collections/inda-testadura", "/collections/zebis-smile", "/collections/antonio-lupi-street", "/collections/antonio-lupi-collage"];

for (const path of COLLECTIONS) {
  for (const address of [path, `/en${path}`]) {
    test(`${address} takes the fittings layout, has one h1 and does not scroll sideways at 390px`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await openHydrated(page, address);
      await expect(page.locator("main.fb-collection--fittings")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test("Testadura's washbasin renders stand in the wide frame, each trimmed of its own ground, the product whole", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/inda-testadura");
  // The first eight, before «Εμφάνιση όλων (21)».
  const cells = page.locator("#products .fb-fit-grid--wide > .fb-fit-cell:visible");
  await expect(cells).toHaveCount(8);
  const pictures = page.locator("#products .fb-fit-grid--wide .ad-media--contain > img");
  for (let index = 0; index < 8; index++) {
    const picture = pictures.nth(index);
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toHaveAttribute("data-trim", "");
    await expect(picture).toHaveCSS("object-fit", "cover");
  }
  const frame = await page.locator("#products .fb-fit-grid--wide .ad-media").first().boundingBox();
  expect((frame?.width ?? 0) / (frame?.height ?? 1)).toBeCloseTo(1.5, 1);
});

// Round 17, wave 6 (w5-layouts-fittings.md 6.1): each Testadura finish's swatch is its own 512×512 sample, so a cell shows the
// finishes as dots with their samples; a washbasin whose finishes have no sample still names how many it comes in.
test("Testadura's cells show each washbasin's finishes as dots with their samples, and a count where none has one", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/inda-testadura");
  await expect(page.locator("#inda-testadura-alicudi .fb-fit-dot img")).toHaveCount(2);
  await expect(page.locator("#inda-testadura-caravaggio-free .fb-fit-dot img")).toHaveCount(4);
  await expect(page.locator("#inda-testadura-caravaggio-free .fb-fit-dots__more")).toContainText("+6");
  await expect(page.locator("#inda-testadura-dharma .fb-fit-dots--count")).toHaveText("38 φινιρίσματα");
});

test("a washbasin's page opens on the washbasin, its finishes' samples in their chips; a finish shows its sample", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/products/inda-testadura-alicudi");
  const counter = page.locator(".ad-gallery__counter");
  await expect(counter).toHaveText("1 / 7");
  await expect(page.locator(".ad-gallery__stage > img")).toHaveAttribute("alt", /^ALICUDI: ο πάγκος/u);
  await expect(page.locator("[data-block=options] .ad-swatch__chip img")).toHaveCount(2);
  await page.getByRole("radio", { name: /White matt ceramic/u }).click();
  await expect(counter).toHaveText("7 / 7");
});

test("Smile's head holds its room photograph, and no model's cell repeats the type line all twenty share", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/zebis-smile");
  await expect(page.locator(".fb-fit-head__figure img")).toHaveCount(1);
  await expect(page.locator("#photos")).toHaveCount(0);
  await expect(page.locator("#products .fb-fit-cell:visible")).toHaveCount(8);
  await expect(page.locator("#products")).not.toContainText("Έπιπλα μπάνιου");
});

// Round 17, wave 6 (the owner's answer of 22 November): Zebis prints the descriptions and the type line in capitals; the
// page reads them in sentence case, Greek accents restored, the codes and names as printed (a melamine code keeps the
// Greek capital Mu the page prints).
test("a Smile model's description and type line read in sentence case, codes and names as printed, in Greek and English", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/products/zebis-smile-100");
  await expect(page.locator("main")).toContainText("Βάση με ανάκλιση/συρτάρι και καθρέπτης με ερμάριο σε χρώμα μελαμίνης Μ3800 · Νιπτήρας πορσελάνης SMILE 100");
  await expect(page.locator("main")).toContainText("Έπιπλα μπάνιου");
  await expect(page.locator("main")).not.toContainText("ΒΑΣΗ ΜΕ");
  await openHydrated(page, "/en/products/zebis-smile-100");
  await expect(page.locator("main")).toContainText("Melamine base with tilt/drawer and melamine mirror cabinet in color M3800 · SMILE 100 porcelain washbasin");
  await expect(page.locator("main")).toContainText("Bathroom furniture");
});

// Round 17, wave 6 (the owner's answer of 22 November, «Show them as a captioned row of pictures»): Smile's four colour
// charts stand after the page index, each whole in a contained 4:5 frame on its own white, its printed heading under it;
// four across at 1440, a row that scrolls with its buttons on a phone.
test("Smile's colour charts stand as a captioned row, contained, four across at 1440 and a scrolling row on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/zebis-smile");
  const figures = page.locator("#charts figure");
  await expect(figures).toHaveCount(4);
  await expect(page.locator("#charts .ad-media--contain.ad-media--4x5")).toHaveCount(4);
  await expect(page.locator("#charts figcaption").first()).toHaveText("Χρώματα λάκας επίπλων και επιφανειών σε γυαλιστερό ή ματ");
  const picture = page.locator("#charts .ad-media--contain > img").first();
  await picture.scrollIntoViewIfNeeded();
  await expect(picture).toHaveCSS("mix-blend-mode", "normal");
  await expect(picture).toHaveCSS("object-fit", "contain");
  const tops = await figures.evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
  await expect(page.locator("#charts .fb-tile-photos__nav")).toBeHidden();
  await expect(page.locator(".section-nav a").first()).toHaveText("Χρωματολόγια");
  await page.setViewportSize({ width: 390, height: 844 });
  const region = page.getByRole("region", { name: "Σειρά χρωματολογίων" });
  const scrolls = await region.evaluate((element) => element.scrollWidth > element.clientWidth);
  expect(scrolls).toBe(true);
  await expect(page.getByRole("button", { name: "Επόμενα χρωματολόγια" })).toBeVisible();
});

test("a Smile model's dimensioned drawing is contained on its stage, its room photograph left to cover it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/products/zebis-smile-100");
  const stage = page.locator(".ad-gallery__stage > img");
  await expect(page.locator(".ad-gallery__counter")).toHaveText("1 / 3");
  await expect(stage).toHaveCSS("object-fit", "cover");
  await page.locator(".ad-gallery__thumb").nth(2).click();
  await expect(page.locator(".ad-gallery__counter")).toHaveText("3 / 3");
  await expect(stage).toHaveAttribute("data-contain", "");
  await expect(stage).toHaveCSS("object-fit", "contain");
});

test("Street's columns that tell no configuration apart are said once above the table, which scrolls in its own region on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openHydrated(page, "/collections/antonio-lupi-street");
  const shared = page.locator("#configurations .fb-config-shared");
  await expect(shared.locator("dt")).toHaveText(["Υλικό", "Υπερχείλιση"]);
  await expect(shared).toContainText("Στη διαμόρφωση STREET347");
  const region = page.locator("#configurations .fb-config-table");
  await expect(region).toHaveAttribute("role", "region");
  await expect(region.locator("thead th")).toHaveCount(6);
  // Round 17, wave 6 (w5-layouts-fittings.md 6.5): the sheet's page is a reference, not a property, so it stands last, and
  // on a phone the type stands beside the articles the region pins.
  await expect(region.locator("thead th")).toHaveText(["Κωδικοί", "Τύπος", "Τοποθέτηση", "Εκδοχή", "Τροφοδοσία", "Σελίδα φύλλου"]);
  await expect(region.locator("tbody tr").first().locator("td").last()).toHaveText("1");
  await expect(region.locator("tbody tr")).toHaveCount(44);
  const scrolls = await region.evaluate((element) => element.scrollWidth > element.clientWidth);
  expect(scrolls).toBe(true);
  await expect(page.locator(".fb-fit-head__note")).not.toContainText("κωδικοί");
});

test("Collage's codes stand as a list of names while their photographs wait, with no caption of a photograph not shown", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/antonio-lupi-collage");
  await expect(page.locator("#codes .fb-code-names li")).toHaveCount(21);
  await expect(page.locator("#codes")).not.toContainText("Στη φωτογραφία");
  await expect(page.locator("#codes .fb-code-build")).toHaveCount(2);
});
