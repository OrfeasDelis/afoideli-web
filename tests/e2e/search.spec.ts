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
