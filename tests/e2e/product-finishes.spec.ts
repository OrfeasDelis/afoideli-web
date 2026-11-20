// SITE_PLAN.md 3.6, item 13, in Chromium, Firefox and WebKit against the production build: on the product sheet (every
// product's page since round 14, task E) built from a content record, a finish chosen shows its photograph, a thumbnail
// chosen selects its finish, and a finish with no photograph says so and leaves the stage as it is. The pages are the
// installed Zucchetti ZOX564, whose six finishes each have a photograph, and the Ceramica Cielo Itaca oval washbasin, whose
// finishes mostly have none. The gallery steps with the arrow keys. On Octo X, whose choices are its configurator's in the
// sheet's slot, a «Στη φωτογραφία» row sets the configurator through the address, and the address restores it. The
// prototype is Greek only, so the pages are Greek. No page logs a console error or a page error, and none scrolls
// sideways. The words come from the site's messages. No colour or font literal appears in this file: npm run verify scans it.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import * as z from "zod";
import { openHydrated } from "./hydration.ts";

const Messages = z.object({ site: z.object({ finishLink: z.object({ shown: z.string(), none: z.string() }) }) });
const words = Messages.parse(
  JSON.parse(readFileSync(fileURLToPath(new URL("../../messages/el.json", import.meta.url)), "utf8")),
).site.finishLink;
const shown = (finish: string): string => words.shown.replace("{finish}", finish);
const none = (finish: string): string => words.none.replace("{finish}", finish);

const ZUCCHETTI = "/products/zucchetti-zox564";
const CIELO = "/products/ceramica-cielo-itaca-oval-washbasin";
/** Octo X's configurator stands on its collection page (D-09); the product address leads there. */
const OCTO_X = "/collections/zucchetti-octo-x";

/** The page's console errors and page errors from now on. */
function errorsOf(page: Page): readonly string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => errors.push(`page: ${error.message}`));
  return errors;
}

/** The file the stage shows, whatever address the image optimizer gives it. */
async function stageFile(page: Page): Promise<string> {
  const src = (await page.locator(".ad-gallery__stage > img").getAttribute("src")) ?? "";
  return decodeURIComponent(src);
}

/** The finishes' status line, in the sheet's options block; the site's search field has a status line of its own. */
const status = (page: Page) => page.locator("[data-block=options] p[role=status]");

test.describe("a product page's finishes and photographs", () => {
  test("show a finish's photograph when it is chosen, and say which finish it shows", async ({ page }) => {
    const errors = errorsOf(page);
    await openHydrated(page, ZUCCHETTI);
    expect(await stageFile(page)).toContain("zox564-x.webp");
    await page.getByRole("radio", { name: /PVD Brushed Chocolate/ }).click();
    await expect.poll(() => stageFile(page)).toContain("zox564-xp21.webp");
    await expect(page.getByRole("radio", { name: /PVD Brushed Chocolate/ })).toHaveAttribute("aria-checked", "true");
    await expect(status(page)).toHaveText(shown("PVD Brushed Chocolate"));
    expect(errors).toEqual([]);
  });

  test("select the finish whose photograph a thumbnail shows", async ({ page }) => {
    await openHydrated(page, ZUCCHETTI);
    await page.locator(".ad-gallery__thumb").nth(3).click();
    await expect(page.getByRole("radio", { name: /PVD Brushed Gold/ })).toHaveAttribute("aria-checked", "true");
    expect(await stageFile(page)).toContain("zox564-xp41.webp");
  });

  test("follow the arrow keys of the finish group, which choose as they move", async ({ page }) => {
    await openHydrated(page, ZUCCHETTI);
    await page.getByRole("radio", { name: /Ανοξείδωτο ατσάλι βουρτσισμένο/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => stageFile(page)).toContain("zox564-xp21.webp");
  });

  test("step through the photographs with the arrow keys once the gallery has focus, and select the finish shown", async ({ page }) => {
    await openHydrated(page, ZUCCHETTI);
    const thumbs = page.locator(".ad-gallery__thumb");
    await thumbs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(thumbs.nth(1)).toHaveAttribute("aria-current", "true");
    await expect(thumbs.first()).toHaveAttribute("aria-current", "false");
    await expect.poll(() => stageFile(page)).toContain("zox564-xp21.webp");
    await expect(page.getByRole("radio", { name: /PVD Brushed Chocolate/ })).toHaveAttribute("aria-checked", "true");
  });

  test("say that a finish has no photograph, and leave the stage as it is", async ({ page }) => {
    const errors = errorsOf(page);
    await openHydrated(page, CIELO);
    const before = await stageFile(page);
    await page.getByRole("radio", { name: /Fumo/ }).first().click();
    await expect(status(page)).toHaveText(none("Fumo"));
    expect(await stageFile(page)).toBe(before);
    await page.getByRole("radio", { name: /Λευκό γυαλιστερό/ }).first().click();
    await expect(status(page)).toHaveText(shown("Λευκό γυαλιστερό"));
    expect(errors).toEqual([]);
  });

  for (const width of [390, 1440]) {
    test(`do not scroll the page sideways at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openHydrated(page, ZUCCHETTI);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("the Octo X configurator, on its collection page (D-09)", () => {
  /** The model the configurator's summary names. */
  const model = (page: Page) => page.locator("#configurator .site-config__id .type-h2");

  test("is where the product address leads, keeps a choice in the address, and restores it from the address", async ({ page }) => {
    const errors = errorsOf(page);
    await openHydrated(page, "/products/zucchetti-octo-x");
    await expect(page).toHaveURL(/\/collections\/zucchetti-octo-x#configurator$/u);
    // A choice in the configurator enters the collection page's address, and the address restores it.
    await page.locator("#configurator [role=radio]:not([aria-disabled=true])").nth(2).click();
    await expect(page).toHaveURL(/\/collections\/zucchetti-octo-x\?.*m=[A-Z0-9]+/u);
    const chosen = await model(page).innerText();
    const address = new URL(page.url());
    await openHydrated(page, `${address.pathname}${address.search}`);
    await expect(model(page)).toHaveText(chosen);
    expect(errors).toEqual([]);
  });
});

