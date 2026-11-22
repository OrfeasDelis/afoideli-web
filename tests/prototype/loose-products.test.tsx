// @vitest-environment jsdom
// Products that belong to no collection (round 17, wave 8, BR-06; the owner's answer of 2026-11-22: list the nineteen
// Zucchetti accessories under «Αξεσουάρ» and on Zucchetti's brand page). No collection page lists such a product, so its
// record names its category, its category's page lists it after the collections, and its brand's page leads to it: a
// brand whose products lie in several categories, some of them in no collection, shows each category's first products
// with a link to that category's page. Read from the records, for every brand and category, in both languages.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: (): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  },
  permanentRedirect: vi.fn(),
  redirect: vi.fn(),
  usePathname: (): string | null => null,
}));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { CategoryView } from "@/components/prototype/CategoryViews";
import { categoryHref, categoryIds } from "@/components/prototype/nav";
import { listProducts, listSlugs, type ProductCard } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { renderClient } from "../behaviour/render-client.tsx";

beforeAll(() => {
  vi.stubGlobal("IntersectionObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
});
afterEach(cleanup);

/** A category's page, rendered alone: its frame is an async server component, called first. */
async function categoryPage(id: string, locale: Locale): Promise<HTMLElement> {
  cleanup();
  const element = (await CategoryView({ id, locale })) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale }).container;
}

/** A brand's page, rendered alone. */
async function brandPage(slug: string, locale: Locale): Promise<HTMLElement> {
  cleanup();
  const page = await BrandRecordView({ id: slug, locale });
  if (page === null) throw new Error(`no page for ${slug}`);
  return renderClient(page, { locale }).container;
}

const hrefs = (container: HTMLElement): ReadonlySet<string> => new Set([...container.querySelectorAll("a")].map((link) => link.getAttribute("href") ?? ""));

/** Every product record the stage serves that belongs to no collection. */
async function looseProducts(locale: Locale): Promise<readonly ProductCard[]> {
  return (await listProducts(locale)).items.filter((card) => card.collection === null);
}

describe("products that belong to no collection (BR-06)", () => {
  it("name a category, each of them", async () => {
    const loose = await looseProducts("el");
    expect(loose.length).toBeGreaterThan(0);
    const categorised = new Set<string>();
    for (const category of categoryIds()) for (const card of (await listProducts("el", { category })).items) categorised.add(card.slug);
    expect(loose.filter((card) => !categorised.has(card.slug)).map((card) => card.slug)).toEqual([]);
  });

  it("are listed on their category's page, each at its own page, in both languages", async () => {
    for (const locale of ["el", "en"] as const) {
      for (const category of categoryIds()) {
        const own = (await listProducts(locale, { category })).items.filter((card) => card.collection === null);
        if (own.length === 0) continue;
        const links = hrefs(await categoryPage(category, locale));
        expect(own.filter((card) => !links.has(card.href)).map((card) => card.slug), `${category} ${locale}`).toEqual([]);
      }
    }
  }, 60_000);

  it("are reached from their brand's page: the page links each one's category, or the product itself", async () => {
    for (const locale of ["el", "en"] as const) {
      const loose = await looseProducts(locale);
      for (const slug of await listSlugs("brand")) {
        const own = loose.filter((card) => card.brand.slug === slug);
        if (own.length === 0) continue;
        const links = hrefs(await brandPage(slug, locale));
        for (const card of own) {
          const categories = categoryIds().filter((category) => category !== "");
          const reached = links.has(card.href);
          const inCategory = [];
          for (const category of categories) if ((await listProducts(locale, { category })).items.some((item) => item.slug === card.slug)) inCategory.push(category);
          expect(reached || inCategory.some((category) => links.has(categoryHref(category, locale))), `${slug} ${locale}: ${card.slug}`).toBe(true);
        }
      }
    }
  }, 60_000);
});
