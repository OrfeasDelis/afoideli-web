// SITE_PLAN.md 3.6, item 13, in Chromium, Firefox and WebKit against the production build: on a product page built from a
// content record, a finish chosen shows its photograph, a thumbnail chosen selects its finish, and a finish with no
// photograph says so and leaves the stage as it is. The pages are the installed Zucchetti ZOX564, whose six finishes each
// have a photograph, and the Ceramica Cielo Itaca oval washbasin, whose finishes mostly have none. The prototype is Greek
// only, so the pages are Greek. No page logs a console error or a page error, and none scrolls sideways. The words come
// from the site's messages. No colour or font literal appears in this file: npm run verify scans it.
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

/** The finish group's status line; the site's search drawer has a status line of its own. */
const status = (page: Page) => page.locator("#finishes p[role=status]");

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
