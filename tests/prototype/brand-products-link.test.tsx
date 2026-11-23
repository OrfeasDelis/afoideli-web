// @vitest-environment jsdom
// The link of a brand page's products section is named for what it opens (round 17, wave 9; the owner's «Name the link for
// what it opens»): «Όλα τα προϊόντα» / "All products" led to one collection's page for some brands and to a whole
// category of every brand for others. It now reads the collection's name where it opens one collection, as its maker
// writes it, the category's name where it opens a category, and the interface's own words for the Collections page where
// it opens that, each in the page's language. Read from the records: every brand page the stage serves, every products
// section on it, in both languages; nothing is named.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: vi.fn(), permanentRedirect: vi.fn(), redirect: vi.fn(), usePathname: (): string | null => null }));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { siteTranslator } from "@/components/prototype/messages";
import { categoryHref, categoryIds, categoryLabel, collectionPageHref, pageHref } from "@/components/prototype/nav";
import { listCollections, listSlugs } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

/** The links of a brand page's products sections: their words (without the mark) and their address. */
async function productLinks(slug: string, locale: "el" | "en"): Promise<readonly { readonly text: string; readonly href: string }[]> {
  const page = await BrandRecordView({ id: slug, locale });
  if (page === null) throw new Error(`no page for ${slug}`);
  const { container } = renderClient(page, { locale });
  return [...container.querySelectorAll('section[aria-labelledby^="brand-products"] .fb-section-heading__link')].map((link) => ({
    text: (link.textContent ?? "").trim(),
    href: link.getAttribute("href") ?? "",
  }));
}

describe("a brand page's products link (the owner's «Name the link for what it opens»)", () => {
  it("reads the collection's name, the category's name or the Collections page's, as it opens, in both languages", async () => {
    const kinds = { collection: 0, category: 0, index: 0 };
    for (const locale of ["el", "en"] as const) {
      const collections = new Map((await listCollections(locale)).items.map((card) => [collectionPageHref(card.slug, locale), card.name]));
      const categories = new Map(categoryIds().map((id) => [categoryHref(id, locale), categoryLabel(id, locale)]));
      const index = pageHref("collections", locale);
      for (const slug of await listSlugs("brand")) {
        for (const link of await productLinks(slug, locale)) {
          const where = `${locale} ${slug} → ${link.href}`;
          if (collections.has(link.href)) {
            expect(link.text, where).toBe(collections.get(link.href));
            kinds.collection += 1;
          } else if (categories.has(link.href)) {
            expect(link.text, where).toBe(categories.get(link.href));
            kinds.category += 1;
          } else {
            expect(link.href, where).toBe(index);
            expect(link.text, where).toBe(siteTranslator(locale, "site.nav")("allCollections"));
            kinds.index += 1;
          }
          expect(link.text, where).not.toBe(locale === "el" ? "Όλα τα προϊόντα" : "All products");
        }
        cleanup();
      }
    }
    expect(kinds.collection, "a brand page's link opens one collection").toBeGreaterThan(0);
    expect(kinds.category, "a brand page's link opens a category").toBeGreaterThan(0);
  }, 60_000);
});
