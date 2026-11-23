// Wave 8, the search (RD-02, CD-02, BR-09), in the browser against the production build. No page carries the search list:
// the header's field loads it from its own address the first time it is opened, once for the visit, and the browser may
// keep the answer, which names its version. The queries come from the list itself, so no record is named here, and the
// words a visitor reads come from the site's messages. No colour or font literal appears in this file (npm run verify).
import { expect, test, type Page, type Response } from "@playwright/test";
import { openHydrated } from "./hydration.ts";

const DESKTOP = { width: 1440, height: 900 } as const;
const INDEX_PATH = /\/search\/index\/[0-9a-f]{16}$/u;

interface Entry {
  readonly kind: "brand" | "collection" | "product";
  readonly name: string;
  readonly meta: string;
  readonly href: string;
  readonly extra: string;
}

const isIndex = (response: Response): boolean => INDEX_PATH.test(new URL(response.url()).pathname);

/** Every answer the page receives for a search document, in order. */
function indexAnswers(page: Page): Response[] {
  const seen: Response[] = [];
  page.on("response", (response) => {
    if (isIndex(response)) seen.push(response);
  });
  return seen;
}

/** Opens the header's search field, which loads the list the first time; the list's entries. */
async function openSearch(page: Page): Promise<readonly Entry[]> {
  const loaded = page.waitForResponse(isIndex);
  await page.locator("button.hbtn--search").click();
  const document = (await (await loaded).json()) as { readonly entries: readonly Entry[] };
  return document.entries;
}

test.describe("the search list leaves the pages", () => {
  test.use({ viewport: DESKTOP });

  for (const path of ["/contact", "/en/contact"]) {
    test(`${path} carries no search list; the field loads it once, when first opened`, async ({ page, request }) => {
      const html = await (await request.get(path)).text();
      expect(html.match(/\\"kind\\":\\"(?:brand|collection|product)\\"/gu) ?? []).toHaveLength(0);
      const answers = indexAnswers(page);
      await openHydrated(page, path);
      expect(answers).toHaveLength(0);
      const entries = await openSearch(page);
      const named = entries.find((entry) => entry.kind === "collection" && entry.name.length >= 3);
      expect(named).toBeDefined();
      await page.locator("#header-search").pressSequentially(named?.name.slice(0, 3) ?? "", { delay: 20 });
      await expect(page.locator(".header-picks [role=option]").first()).toBeVisible();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await page.locator("button.hbtn--search").click();
      await page.locator("#header-search").pressSequentially(named?.name.slice(0, 3) ?? "", { delay: 20 });
      await expect(page.locator(".header-picks [role=option]").first()).toBeVisible();
      expect(answers).toHaveLength(1);
      expect(answers[0]?.status()).toBe(200);
      expect(answers[0]?.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");
      expect(answers[0]?.headers()["set-cookie"]).toBeUndefined();
    });
  }
});

/** The site's words in a language, from messages/<lang>.json. */
async function words(lang: "el" | "en"): Promise<{ readonly none: string; readonly all: string; readonly brand: string }> {
  const { readFileSync } = await import("node:fs");
  const messages = JSON.parse(readFileSync(new URL(`../../messages/${lang}.json`, import.meta.url), "utf8")) as {
    site: { shell: { searchNone: string; searchAll: string; kindBrand: string } };
  };
  return { none: messages.site.shell.searchNone, all: messages.site.shell.searchAll, brand: messages.site.shell.kindBrand };
}

/** A word of the products' lines that finds more products than the picks show, read from the loaded list. */
function manyWord(entries: readonly Entry[]): string {
  const counts = new Map<string, number>();
  for (const entry of entries.filter((item) => item.kind === "product")) {
    for (const word of new Set(entry.meta.toLowerCase().split(/[\s·,]+/u))) if (word.length >= 6) counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (best === undefined || best[1] <= 8) throw new Error("no word of the products' lines is in more than eight of them");
  return best[0];
}

test.describe("the search's answers (BR-02)", () => {
  test.use({ viewport: DESKTOP });

  test("a query that finds nothing says so on screen", async ({ page }) => {
    await openHydrated(page, "/contact");
    await openSearch(page);
    await page.locator("#header-search").pressSequentially("zqxjw", { delay: 20 });
    const line = page.locator(".header-search-field .fb-search-none");
    await expect(line).toBeVisible();
    await expect(line).toHaveText((await words("el")).none);
    await expect(line).toHaveAttribute("role", "status");
  });

  test("a query with more matches than picks shows eight, the true count, and leads to every match", async ({ page }) => {
    await openHydrated(page, "/contact");
    const entries = await openSearch(page);
    const query = manyWord(entries);
    await page.locator("#header-search").pressSequentially(query, { delay: 20 });
    const options = page.locator(".header-picks [role=option]");
    await expect(options).toHaveCount(9);
    const all = options.nth(8);
    await expect(all).toContainText((await words("el")).all);
    const total = Number((await all.locator("small").textContent()) ?? "0");
    expect(total).toBeGreaterThan(8);
    await expect(page.locator(".header-search-field [role=status]")).toContainText(String(total));
    await all.click();
    await page.waitForURL(/\/search\?q=/u);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator(".fb-page-hero .kicker")).toContainText(String(total));
    const links = await page.locator("main section .ad-grid a[href], main .brand-directory a[href]").count();
    expect(links).toBe(total);
  });

  for (const width of [390, 1440]) {
    test(`the results page has no sideways scroll at ${width}px, in Greek and English`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/search?q=%CE%BD%CE%B9%CF%80%CF%84%CE%AE%CF%81%CE%B1%CF%82", "/en/search?q=basin"]) {
        await openHydrated(page, path);
        const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(sideways, path).toBeLessThanOrEqual(0);
      }
    });
  }
});

// Wave 9 (the owner's answer of 2026-11-23, «Open the results page»): Enter in a search field with no pick chosen opens the
// results page with what was typed, in the page's language; a pick the arrows chose is still what Enter opens.
test.describe("Enter in the header's field (wave 9)", () => {
  test.use({ viewport: DESKTOP });

  for (const prefix of ["", "/en"]) {
    test(`with no pick chosen opens the results page with what was typed (${prefix || "/"})`, async ({ page }) => {
      await openHydrated(page, `${prefix}/contact`);
      const query = manyWord(await openSearch(page));
      await page.locator("#header-search").pressSequentially(query, { delay: 20 });
      await expect(page.locator(".header-picks [role=option]").first()).toBeVisible();
      await page.keyboard.press("Enter");
      await page.waitForURL((url) => url.pathname === `${prefix}/search` && url.searchParams.get("q") === query);
      await expect(page.locator("#search-page-query")).toHaveValue(query);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    });
  }
});

/** Opens the menu panel, whose field takes focus and loads the list; the list's entries. */
async function openMenuSearch(page: Page): Promise<readonly Entry[]> {
  const loaded = page.waitForResponse(isIndex);
  await page.locator("#menu-toggle").click();
  await page.locator("#panel-search").focus();
  return ((await (await loaded).json()) as { readonly entries: readonly Entry[] }).entries;
}

test.describe("Enter in the menu's field below 1050px (wave 9)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const prefix of ["", "/en"]) {
    test(`opens the pick the arrows chose, and with none chosen the results page with what was typed (${prefix || "/"})`, async ({ page }) => {
      await openHydrated(page, `${prefix}/contact`);
      const query = manyWord(await openMenuSearch(page));
      const first = page.locator(".menu-search .header-picks [role=option]").first();
      await page.locator("#panel-search").pressSequentially(query, { delay: 20 });
      await expect(first).toBeVisible();
      const chosen = await first.getAttribute("href");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await page.waitForURL((url) => url.pathname === chosen);
      await expect(page.locator(".menu-panel")).toHaveCount(0);
      // The browser keeps the list it loaded (its address names its version), so the second page reads it from its cache.
      await openHydrated(page, `${prefix}/contact`);
      await page.locator("#menu-toggle").click();
      await page.locator("#panel-search").pressSequentially(query, { delay: 20 });
      await expect(first).toBeVisible();
      await page.keyboard.press("Enter");
      await page.waitForURL((url) => url.pathname === `${prefix}/search` && url.searchParams.get("q") === query);
      await expect(page.locator("#search-page-query")).toHaveValue(query);
    });
  }
});

/** Where an element stands in the window, in whole pixels. */
async function box(page: Page, selector: string): Promise<{ readonly left: number; readonly top: number; readonly right: number; readonly bottom: number }> {
  const found = await page.locator(selector).first().boundingBox();
  if (found === null) throw new Error(`${selector} is not drawn`);
  return { left: Math.round(found.x), top: Math.round(found.y), right: Math.round(found.x + found.width), bottom: Math.round(found.y + found.height) };
}

// Wave 9 (the owner's answer of 2026-11-23, «Put them under the field»): below 1050px the menu's picks and its no-results
// line stand under its field, across the field's width, where the design's flex row put them beside it in a narrow column.
test.describe("the menu's picks below 1050px (wave 9)", () => {
  for (const width of [390, 1024]) {
    test(`stand under the field at ${width}px, as does the line that says nothing was found`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openHydrated(page, "/contact");
      const query = manyWord(await openMenuSearch(page));
      await page.locator("#panel-search").pressSequentially(query, { delay: 20 });
      await expect(page.locator(".menu-search .header-picks [role=option]").first()).toBeVisible();
      const field = await box(page, "#panel-search");
      const picks = await box(page, ".menu-search .header-picks");
      expect(picks.top).toBeGreaterThanOrEqual(field.bottom);
      expect([picks.left, picks.right]).toEqual([field.left, field.right]);
      await page.locator("#panel-search").fill("");
      await page.locator("#panel-search").pressSequentially("zqxjw", { delay: 20 });
      await expect(page.locator(".menu-search .fb-search-none")).toBeVisible();
      const none = await box(page, ".menu-search .fb-search-none");
      const after = await box(page, "#panel-search");
      expect(none.top).toBeGreaterThanOrEqual(after.bottom);
      expect([none.left, none.right]).toEqual([after.left, after.right]);
    });
  }
});

// Wave 9 (the owner's answer of 2026-11-23, «Show the word «Brand» alone»): a brand among the picks shows the interface's
// word for a brand as its line, not the brand's summary. The brand is one of the list's whose line holds more than that word.
test.describe("a brand among the picks (wave 9)", () => {
  test.use({ viewport: DESKTOP });

  for (const [prefix, lang] of [["", "el"], ["/en", "en"]] as const) {
    test(`shows the word for a brand alone as its line (${prefix || "/"})`, async ({ page }) => {
      const word = (await words(lang)).brand;
      await openHydrated(page, `${prefix}/contact`);
      const brand = (await openSearch(page)).find((entry) => entry.kind === "brand" && entry.meta.length > word.length);
      expect(brand).toBeDefined();
      await page.locator("#header-search").pressSequentially(brand?.name ?? "", { delay: 20 });
      const option = page.locator(`.header-picks [role=option][href="${brand?.href ?? ""}"]`);
      await expect(option).toBeVisible();
      await expect(option.locator("small")).toHaveText(word);
    });
  }
});
