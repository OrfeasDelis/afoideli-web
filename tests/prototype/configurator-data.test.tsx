// @vitest-environment jsdom
// The two configurators read where they stand from their own data (round 17, wave 8, CN-11: no record's slug in the site's
// code): prototype-data/itaca.json and octo-x.json each name the collection record they stand on, so that collection's page
// carries the configurator and an enquiry from it is named from the data; and each washbasin of Itaca's data names its
// product record, so the listings lead that product's card to the configurator with it chosen. Read from the data and the
// records; nothing is named here.
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { categoryProducts } from "@/components/prototype/catalogue-records";
import { collectionSlots } from "@/components/prototype/collection-slots";
import { resolveItaca } from "@/components/prototype/configurator/itaca";
import { ITACA_COLLECTION, itacaData, itacaProductQueries } from "@/components/prototype/configurator/itaca-data";
import { OCTO_X_COLLECTION } from "@/components/prototype/configurator/octo-x-data";
import { collectionPageHref } from "@/components/prototype/nav";
import { ProductListing } from "@/components/prototype/ProductListing";
import { getProduct, listSlugs } from "@/lib/content";
import type { ReactElement } from "react";
import { renderClient } from "../behaviour/render-client.tsx";

describe("the configurators' places (CN-11)", () => {
  it("stand on the collections their data names, which are records, and on no other collection page", async () => {
    const slugs = await listSlugs("collection");
    expect(slugs).toContain(ITACA_COLLECTION);
    expect(slugs).toContain(OCTO_X_COLLECTION);
    for (const slug of slugs) {
      for (const locale of ["el", "en"] as const) {
        const configured = collectionSlots(slug, locale).configurator !== undefined;
        expect(configured, `${slug} ${locale}`).toBe(slug === ITACA_COLLECTION || slug === OCTO_X_COLLECTION);
      }
    }
  });

  it("lead every washbasin the Itaca data names to the configurator with it chosen, from the listing its record is in", async () => {
    const queries = itacaProductQueries();
    expect(queries.size).toBeGreaterThan(0);
    for (const locale of ["el", "en"] as const) {
      const data = itacaData(locale);
      const byCategory = new Map<string, string[]>();
      for (const [slug, query] of queries) {
        const product = await getProduct(locale, slug);
        expect(product, slug).not.toBeNull();
        expect(data.products[resolveItaca(data, Object.fromEntries(new URLSearchParams(query))).product.id], slug).toBeDefined();
        const category = product?.category ?? "";
        expect((await categoryProducts(category, locale)).some((entry) => entry.id === slug), slug).toBe(true);
        byCategory.set(category, [...(byCategory.get(category) ?? []), slug]);
      }
      for (const [category, slugs] of byCategory) {
        const { container, unmount } = renderClient((await ProductListing({ category, locale })) as ReactElement, { locale });
        const links = new Set([...container.querySelectorAll("a")].map((link) => link.getAttribute("href")));
        for (const slug of slugs) expect(links.has(`${collectionPageHref(ITACA_COLLECTION, locale)}?${queries.get(slug)}#configurator`), `${slug} ${locale}`).toBe(true);
        unmount();
      }
    }
  }, 60_000);
});
