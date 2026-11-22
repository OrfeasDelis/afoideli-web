// The design system's demo data in the catalogue, in one place (round 17, R-11 and D-03). Highline, Backwall and Flow stay
// until launch, by the owner's word of 2026-11-22; until then every listing, count, menu presence, search entry and route
// reads them here and nowhere else. They are no records: no source on the page, no status, no publish gate (SITE_PLAN.md
// 2.10), so they are served in the review stage only, and the production stage, which serves published records alone,
// never shows them (R-17). Since wave 8 (RD-06, CN-07, CN-04; his answer: review shows what launches) the Kronos and
// Florim brand pages are their records' and Home's tiles show their records' photographs in the review stage too, so no
// page calls demoBrandIds, demoBrandName or demoCategoryPhoto any longer, nor BrandViews.tsx's BrandView: they are left
// for the cleanup's second phase, which removes dead code.
//
// Removing the demo is one change: delete this module, demo-addresses.ts, demo-collection-view.ts, demo-product-view.ts,
// cards.ts, shown-links.ts and BrandViews.tsx's BrandView, and the calls of this module's functions in the files that import
// it (catalogue-records.ts, collection-pages.ts, product-pages.ts, Shell.tsx); each call adds the demo to what the records
// give, so the records alone are left. Or, before that, make demoShown() answer false.
import { createElement, type ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { demo, localize } from "@/components/ds-preview/demo/data";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { ModelCard } from "@/components/ds/ModelCard";
import type { SearchEntry } from "@/components/ds/Search";
import type { ImageView } from "@/components/ds/types";
import { getStage, type CollectionView, type ProductView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { modelCardFor } from "./cards";
import { BRAND_IDS, COLLECTION_IDS, collectionHref, modelHref, searchHref } from "./demo-addresses";
import { demoCollectionPage, type DemoCollectionPage } from "./demo-collection-view";
import { DEMO_PRODUCT_SLUGS, demoProductPage } from "./demo-product-view";

/** Whether the demo is served: in the review stage only. */
export function demoShown(): boolean {
  return getStage() === "review";
}

/** A list of the demo, or none when the demo is not served. */
const shown = <T>(list: () => readonly T[]): readonly T[] => (demoShown() ? list() : []);

// ---------------------------------------------------------------- collections

/** A demo collection as the listings take it: its view (what facets, counts and spaces read) and its own card. */
export interface DemoCollectionEntry {
  readonly view: CollectionView;
  readonly card: (eager: boolean) => ReactElement;
}

/** The demo collections that have a page (Pierre Vive, SensiTerre), in the dataset's order. */
export function demoCollections(locale: Locale): readonly DemoCollectionEntry[] {
  return shown(() =>
    COLLECTION_IDS.flatMap((id) => {
      const page = demoCollectionPage(id, locale);
      const entry = demo.collections.find((candidate) => candidate.id === id);
      if (page === null || entry === undefined) return [];
      const card = (eager: boolean): ReactElement =>
        createElement(CollectionCard, { key: id, ...collectionCardProps([entry, { lang: locale, href: collectionHref(id, locale), eager }]) });
      return [{ view: page.view, card }];
    }),
  );
}

/** The slugs of the demo collection pages the route serves. */
export function demoCollectionSlugs(): readonly string[] {
  return shown(() => COLLECTION_IDS);
}

/** A demo collection's page in a language, or null (also whenever the demo is not served). */
export function demoCollection(slug: string, locale: Locale): DemoCollectionPage | null {
  return demoShown() ? demoCollectionPage(slug, locale) : null;
}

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

/** The slugs of the demo product pages the route serves (the three models, then the decors). */
export function demoProductSlugs(): readonly string[] {
  return shown(() => DEMO_PRODUCT_SLUGS);
}

/** A demo product's page in a language, or null (also whenever the demo is not served). */
export function demoProduct(slug: string, locale: Locale): ProductView | null {
  return demoShown() ? demoProductPage(slug, locale) : null;
}

// ---------------------------------------------------------------- brands

/** The brands whose page is the demo's (Kronos, Florim); none when the demo is not served, and their records' pages stand. */
export function demoBrandIds(): readonly string[] {
  return shown(() => BRAND_IDS);
}

/** A demo brand's name, for its page's title; undefined for any other brand. */
export function demoBrandName(id: string): string | undefined {
  if (!demoBrandIds().includes(id)) return undefined;
  const brands: Readonly<Record<string, { readonly name: string } | undefined>> = demo.brands;
  return brands[id]?.name;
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

// ---------------------------------------------------------------- the categories' photographs

/** The photograph of the demo model Highline at a position of its gallery, or null. */
function highlinePhoto(index: number, locale: Locale): ImageView {
  const model = demo.models.find((entry) => entry.id === "highline" && "gallery" in entry);
  const photo = model !== undefined && "gallery" in model ? model.gallery?.[index] : undefined;
  return photo === undefined ? null : demoImage(photo.src, localize(photo.alt, locale));
}

/**
 * The photograph the demo gives a category's tile (Πλακάκια: SensiTerre's still life of its tile shapes, else Pierre Vive's
 * hero; Έπιπλα μπάνιου: Highline's vanity), or undefined when the demo gives none or is not served.
 */
export function demoCategoryPhoto(id: string, locale: Locale): ImageView | undefined {
  if (!demoShown()) return undefined;
  if (id === "tiles") {
    const sensiTerre = demo.collections.find((entry) => entry.id === "sensiterre")?.media.configurations;
    if (sensiTerre !== undefined) return demoImage(sensiTerre.src, localize(sensiTerre.alt, locale));
    const hero = demo.collections.find((entry) => entry.id === "pierre-vive")?.media.hero;
    return hero === undefined || hero === null ? undefined : demoImage(hero.src, localize(hero.alt, locale), "50% 62%");
  }
  if (id === "furniture") return highlinePhoto(3, locale) ?? highlinePhoto(0, locale);
  return undefined;
}
