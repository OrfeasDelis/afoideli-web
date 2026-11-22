// The design system's demo data in the catalogue, in one place (round 17, R-11 and D-03). Highline, Backwall and Flow stay
// until launch, by the owner's word of 2026-11-22; until then every listing, count, menu presence, search entry and route
// reads them here and nowhere else. They are no records: no source on the page, no status, no publish gate (SITE_PLAN.md
// 2.10), so they are served in the review stage only, and the production stage, which serves published records alone,
// never shows them (R-17). They are the demo's only pages: its collections and decors are their makers' records (round 17,
// wave 3), and since wave 8 (RD-06, CN-07, CN-04; his answer: review shows what launches) the Kronos and Florim brand
// pages are their records' and Home's tiles show their records' photographs in the review stage too.
//
// Removing the demo is one change: delete this module, demo-addresses.ts, demo-product-view.ts, cards.ts and
// shown-links.ts, and the calls of this module's functions in the files that import it (catalogue-records.ts,
// product-pages.ts, search-results.ts, site-search.ts); each call adds the demo to what the records give, so the records
// alone are left. Or, before that, make demoShown() answer false.
import { createElement, type ReactElement } from "react";
import { demo, localize } from "@/components/ds-preview/demo/data";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { ModelCard } from "@/components/ds/ModelCard";
import type { SearchEntry } from "@/components/ds/Search";
import { getStage, type ProductView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { modelCardFor } from "./cards";
import { modelHref, searchHref } from "./demo-addresses";
import { DEMO_PRODUCT_SLUGS, demoProductPage } from "./demo-product-view";

/** Whether the demo is served: in the review stage only. */
export function demoShown(): boolean {
  return getStage() === "review";
}

/** A list of the demo, or none when the demo is not served. */
const shown = <T>(list: () => readonly T[]): readonly T[] => (demoShown() ? list() : []);

// ---------------------------------------------------------------- products

/** A demo model as a listing takes it: what the facets and groups read, and its card. */
export interface DemoModelEntry {
  readonly id: string;
  readonly name: string;
  readonly brand: { readonly slug: string; readonly name: string };
  readonly type: string;
  readonly card: ReactElement;
}

/** The demo models the dataset files under a category (Highline and Backwall: furniture; Flow: sanitary ware). */
export function demoModels(category: string, locale: Locale): readonly DemoModelEntry[] {
  return shown(() =>
    demo.models
      .filter((model) => model.category === category)
      .map((model) => ({
        id: model.id,
        name: model.name,
        brand: { slug: model.brand, name: demo.brands[model.brand as keyof typeof demo.brands]?.name ?? model.brand },
        type: localize(model.type, locale),
        card: createElement(ModelCard, { key: model.id, ...modelCardFor(model, modelHref(model.id, locale), locale) }),
      })),
  );
}

/** The slugs of the demo product pages the route serves (the three models). */
export function demoProductSlugs(): readonly string[] {
  return shown(() => DEMO_PRODUCT_SLUGS);
}

/** A demo product's page in a language, or null (also whenever the demo is not served). */
export function demoProduct(slug: string, locale: Locale): ProductView | null {
  return demoShown() ? demoProductPage(slug, locale) : null;
}

// ---------------------------------------------------------------- the search

/** The demo's entries that lead to a demo page, in the page's language; none leads to the shared page. */
export function demoSearchEntries(locale: Locale): readonly SearchEntry[] {
  return shown(() =>
    demoSearchIndex(locale).flatMap((entry) => {
      const href = searchHref(entry.name, locale);
      return href === undefined ? [] : [{ ...entry, href }];
    }),
  );
}
