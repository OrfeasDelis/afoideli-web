// The English site (round 17), against the production build: every page type answers under /en in English, with
// lang="en", one h1, its canonical address and both language versions; its links stay in English (the import of round 17
// included: its collections, products, brands and families); the footer's switch
// leads to the same page in the other language and back; the header's search finds an English label and opens its
// English page; the saved list and the enquiry form work in English; and no English page scrolls sideways at a desktop
// or a phone width. The words are read from messages/en.json. The two demo collection pages, Pierre Vive and SensiTerre,
// are left out of the no-Greek check: their technical values and source notes exist in Greek only (the round's report).
// No colour or font literal appears in this file: npm run verify scans it.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import * as z from "zod";
import { openHydrated } from "./hydration.ts";

const Messages = z.object({
  ds: z.object({ search: z.string(), searchLabel: z.string(), save: z.string(), shortlist: z.string(), sendList: z.string() }),
  tpl: z.object({
    enquiryForm: z.object({ submit: z.string(), errorSummaryTitle: z.string(), name: z.string(), email: z.string() }),
    header: z.object({ langNameEl: z.string(), langNameEn: z.string() }),
  }),
  site: z.object({ notFound: z.object({ title: z.string() }), enquiry: z.object({ notSentTitle: z.string(), unconfigured: z.string() }) }),
});
const EN = Messages.parse(JSON.parse(readFileSync(fileURLToPath(new URL("../../messages/en.json", import.meta.url)), "utf8")));

/** One page of each type the Greek site serves, at its English address. */
const PAGES = [
  "/en",
  "/en/brands",
  "/en/brands/kronos",
  "/en/brands/zucchetti",
  "/en/collections",
  "/en/collections/kronos-kore",
  "/en/collections/fantini-nostromo",
  "/en/collections/ceramica-cielo-itaca",
  "/en/collections/scavolini-poetica",
  "/en/categories/tiles",
  "/en/categories/tiles/bricklane",
  "/en/categories/sanitary/washbasins",
  "/en/categories/mirrors",
  "/en/spaces/bathroom",
  "/en/products/zucchetti-zox564",
  "/en/collections/zucchetti-octo-x",
  "/en/products/dave-cabinet-highline",
  "/en/categories/kitchens",
  "/en/showrooms",
  "/en/showrooms/kolonaki",
  "/en/contact",
  "/en/credits",
  // The import of round 17: the eight collections, a product of each that has products, the new brands and families.
  "/en/collections/effe-yoku",
  "/en/collections/tubes-terre",
  "/en/collections/decor-walther-brownie",
  "/en/collections/ceramica-cielo-enjoy",
  "/en/collections/ceramica-flaminia-app",
  "/en/collections/treemme-aurelia",
  "/en/collections/florim-glam-luxe",
  "/en/collections/mutina-din",
  "/en/products/effe-yoku-h",
  "/en/products/tubes-terre-bathroom-electric-h140-coloured-towel-rail",
  "/en/products/decor-walther-accessories-brownie-sbg",
  "/en/products/ceramica-cielo-enjoy-ejbs",
  "/en/products/ceramica-flaminia-app-ap117rg",
  "/en/products/treemme-aurelia-it-2c11-cc-au-zz",
  "/en/products/florim-glam-luxe-groove",
  "/en/brands/effe",
  "/en/brands/tubes",
  "/en/brands/decor-walther",
  "/en/brands/ceramica-flaminia",
  "/en/brands/treemme",
  "/en/brands/mutina",
  "/en/categories/accessories",
  "/en/categories/radiators",
  "/en/categories/wellness",
] as const;

const GREEK = /[Ͱ-Ͽἀ-῿]/u;
const WINDOWS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
] as const;

/** The page's Greek address: /en/contact gives /contact, /en gives /. */
const greekOf = (path: string): string => path.replace(/^\/en(?=\/|$)/u, "") || "/";

/**
 * The page's links to its own site that leave English, but for the language switch's own link to the Greek page (it
 * names its language, hreflang): a file (a catalogue's PDF) has one address in both languages.
 */
async function linksOutOfEnglish(page: Page): Promise<string[]> {
  const hrefs = await page.locator("a[href^='/']:not([hreflang])").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  return hrefs.filter((href) => {
    const path = href.split(/[?#]/u, 1)[0] ?? "";
    return !/\.[a-z0-9]{2,5}$/iu.test(path) && path !== "/en" && !path.startsWith("/en/");
  });
}

for (const path of PAGES) {
  test(`${path} answers in English, with its language versions, and links in English`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("link[rel='canonical']")).toHaveAttribute("href", path);
    await expect(page.locator("link[rel='alternate'][hreflang='en']")).toHaveAttribute("href", path);
    await expect(page.locator("link[rel='alternate'][hreflang='el']")).toHaveAttribute("href", greekOf(path));
    await expect(page.locator("link[rel='alternate'][hreflang='x-default']")).toHaveAttribute("href", greekOf(path));
    expect(await linksOutOfEnglish(page)).toEqual([]);
    const text = await page.locator("body").innerText();
    expect(text.split("\n").filter((line) => GREEK.test(line))).toEqual([]);
  });
}

test("an English address that names no page answers Not found, in English", async ({ page }) => {
  const response = await page.goto("/en/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(EN.site.notFound.title);
});

test("the footer's switch leads to the same page in Greek and back to English", async ({ page }) => {
  await openHydrated(page, "/en/collections/kronos-kore");
  const footer = page.getByRole("contentinfo");
  await expect(footer.getByRole("link", { name: EN.tpl.header.langNameEn })).toHaveAttribute("aria-current", "true");
  await footer.getByRole("link", { name: EN.tpl.header.langNameEl }).click();
  await expect(page).toHaveURL(/\/collections\/kronos-kore$/u);
  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kore");
  await page.getByRole("contentinfo").getByRole("link", { name: EN.tpl.header.langNameEn }).click();
  await expect(page).toHaveURL(/\/en\/collections\/kronos-kore$/u);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("the header's search finds an English category word and opens the English page", async ({ page }) => {
  await openHydrated(page, "/en/contact");
  await page.getByRole("button", { name: EN.ds.search }).click();
  const field = page.getByRole("combobox", { name: EN.ds.searchLabel });
  await field.fill("tiles");
  await expect(page.getByRole("option").first()).toBeVisible();
  // Wave 9 (the owner's "Open the results page"): Enter with no pick chosen opens the results page, so the first pick is
  // chosen with the arrow before Enter opens it.
  await field.press("ArrowDown");
  await field.press("Enter");
  await expect(page).toHaveURL(/\/en\/collections\/[a-z-]+$/u);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("the header's search finds an imported record by an English word of its text and opens its English page", async ({ page }) => {
  await openHydrated(page, "/en/contact");
  await page.getByRole("button", { name: EN.ds.search }).click();
  const field = page.getByRole("combobox", { name: EN.ds.searchLabel });
  await field.fill("sauna");
  await expect(page.getByRole("option").first()).toBeVisible();
  await field.press("ArrowDown");
  await field.press("Enter");
  // The first pick is Effe's brand page, whose text names the sauna; its collection and products follow it.
  await expect(page).toHaveURL(/\/en\/(?:brands\/effe|collections\/effe-yoku|products\/effe-yoku-[a-z-]+)$/u);
});

test("the saved list holds a product saved on an English page and leads to the English enquiry form", async ({ page }) => {
  await openHydrated(page, "/en/products/dave-cabinet-highline");
  await page.getByRole("button", { name: new RegExp(`^${EN.ds.save}`, "u") }).first().click();
  await page.getByRole("button", { name: `${EN.ds.shortlist} (1)` }).click();
  const list = page.getByRole("dialog", { name: EN.ds.shortlist });
  await expect(list).toContainText("Highline");
  await expect(list.getByRole("link", { name: EN.ds.sendList })).toHaveAttribute("href", "/en/contact#enquiry");
});

// Playwright's server has no mail settings (tests/e2e/enquiry.spec.ts has its own, with a fake mail server): the form
// goes through the Server Action and says, in English, that sending is not set up and nothing was sent.
test("the enquiry form explains its errors in English and says, in English, that nothing was sent", async ({ page }) => {
  await openHydrated(page, "/en/contact");
  const form = page.locator("#enquiry form");
  await form.getByRole("button", { name: EN.tpl.enquiryForm.submit }).click();
  await expect(page.getByText(EN.tpl.enquiryForm.errorSummaryTitle)).toBeVisible();
  await form.getByLabel(EN.tpl.enquiryForm.name).fill("Test Visitor");
  await form.getByLabel(EN.tpl.enquiryForm.email, { exact: true }).fill("visitor@example.com");
  await form.locator("input[name='consent']").check();
  await form.getByRole("button", { name: EN.tpl.enquiryForm.submit }).click();
  // The form waits out its minimum time (lib/mail/rules.ts) before it sends.
  await expect(page.getByText(EN.site.enquiry.notSentTitle)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(EN.site.enquiry.unconfigured)).toBeVisible();
});

for (const size of WINDOWS) {
  test(`no English page scrolls sideways (${size.name}, ${size.width}px)`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    const wide: string[] = [];
    for (const path of PAGES) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (overflow > 0) wide.push(`${path}: ${overflow}px`);
    }
    expect(wide).toEqual([]);
  });
}
