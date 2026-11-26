// Against the production build, in Greek and in English (in Chromium; in Firefox and WebKit too under npm run e2e:all):
// what the original design package's previews do by script as they load, the route does once the page has hydrated
// (components/ds-preview/PreviewScripts.tsx). The SiteHeader preview's second header has «Προϊόντα» clicked open and
// shows its products panel; the FilterBar preview's second listing has «Χρήση» clicked open and shows its popover; each
// is the one control of its page left expanded. The CollectionCard preview saves SensiTerre, so both of its SensiTerre
// cards show the pressed toggle, and the Shortlist preview saves three items, which its open drawer lists, so its
// «Saved» toggle is pressed, and its «Not saved» toggle adds a fourth (tests/app/shortlist-preview.test.tsx). The words
// come from the site's messages. tests/app/preview-scripts.test.tsx proves the same replays click and save once under
// React's Strict Mode, as next dev mounts the page. No colour or font literal appears in this file: npm run verify
// scans it.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";
import * as z from "zod";
import { openHydrated } from "./hydration.ts";

const LANGUAGES = [
  { lang: "el", prefix: "" },
  { lang: "en", prefix: "/en" },
] as const;

const Messages = z.object({
  ds: z.object({
    products: z.string(),
    removeFrom: z.string(),
    facets: z.object({ app: z.string() }),
  }),
});
type Words = z.infer<typeof Messages>["ds"];

/** The site's words in the page's language, from messages/<lang>.json. */
function words(lang: "el" | "en"): Words {
  const file = fileURLToPath(new URL(`../../messages/${lang}.json`, import.meta.url));
  return Messages.parse(JSON.parse(readFileSync(file, "utf8"))).ds;
}

/** The element a control names in its aria-controls. */
async function controlledBy(page: Page, control: Locator): Promise<Locator> {
  const id = await control.getAttribute("aria-controls");
  if (id === null) throw new Error("The expanded control names nothing in aria-controls");
  return page.locator(`[id="${id}"]`);
}

const PRODUCTS_EXPANDED = '.ad-header__nav button.ad-navlink[aria-expanded="true"]';
const FACET_EXPANDED = '.ad-filterbar__facets .ad-filterbtn[aria-expanded="true"]';

for (const { lang, prefix } of LANGUAGES) {
  test.describe(`the previews' load-time scripts (${lang})`, () => {
    const ds = words(lang);

    test("SiteHeader: the second header's products panel is clicked open, and nothing else", async ({ page }) => {
      await openHydrated(page, `${prefix}/ds-preview/site-header`);
      const expanded = page.locator(PRODUCTS_EXPANDED);
      await expect(expanded).toHaveCount(1);
      await expect(page.locator("header.ad-header").nth(1).locator(PRODUCTS_EXPANDED)).toHaveCount(1);
      await expect(expanded).toHaveText(ds.products);
      await expect(await controlledBy(page, expanded)).toBeVisible();
    });

    test("FilterBar: the second listing's «Χρήση» popover is clicked open, and nothing else", async ({ page }) => {
      await openHydrated(page, `${prefix}/ds-preview/filter-bar`);
      const expanded = page.locator(FACET_EXPANDED);
      await expect(expanded).toHaveCount(1);
      await expect(page.locator(".ad-filterbar").nth(1).locator(FACET_EXPANDED)).toHaveCount(1);
      await expect(expanded).toContainText(ds.facets.app);
      const popover = await controlledBy(page, expanded);
      await expect(popover).toBeVisible();
      await expect(popover).toHaveAttribute("aria-label", ds.facets.app);
    });

    test("CollectionCard: SensiTerre is saved, so both of its cards show the pressed toggle", async ({ page }) => {
      await openHydrated(page, `${prefix}/ds-preview/collection-card`);
      const pressed = page.locator('.ad-savebtn[aria-pressed="true"]');
      await expect(pressed).toHaveCount(2);
      for (const toggle of await pressed.all()) await expect(toggle).toHaveAttribute("aria-label", `${ds.removeFrom}: SensiTerre`);
    });

    test("Shortlist: three items are saved, the open drawer lists them, and the toggles beside it work", async ({ page }) => {
      await openHydrated(page, `${prefix}/ds-preview/shortlist`);
      const items = page.locator(".ad-shortlist__item");
      await expect(items).toHaveCount(3);
      const toggle = (label: string): Locator =>
        page.locator(".ad-state").filter({ has: page.locator(".ad-state__label").getByText(label, { exact: true }) }).locator(".ad-savebtn");
      // The server writes «Saved» unpressed; it is pressed once the page has saved Highline.
      await expect(toggle("Saved")).toHaveAttribute("aria-pressed", "true");
      await expect(toggle("Saved")).toHaveAttribute("aria-label", `${ds.removeFrom}: Dave Cabinet Highline`);
      await toggle("Not saved").click();
      await expect(items).toHaveCount(4);
      await expect(toggle("Not saved")).toHaveAttribute("aria-pressed", "true");
    });
  });
}
