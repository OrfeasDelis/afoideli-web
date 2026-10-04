// The overlays page's views (step 1.9), built from the vendored demo data, review material only (SITE_PLAN.md 2.10), as
// step 3's data layer will build a page's views: every string in the page's language, every link final. Like the
// system's previews, the page links its sections, cards and actions to "#", which is not a page of the site, so the
// saved list keeps what its cards save for the page's lifetime only. The demo's helpers are the preview route's
// (components/ds-preview/demo): brand names, images at the addresses their vendored files are served at, the showrooms'
// phones and the search index.
import type { FilterFacet } from "@/components/ds/FilterBar";
import type { HeaderLink } from "@/components/ds/SiteHeader";
import type { ImageView } from "@/components/ds/types";
import type { Locale } from "@/i18n/routing";
import { demoImage } from "./demo/assets";
import { brandName, byId, demo, localize, required } from "./demo/data";

/** The drawers' ids, which the header's buttons name, as the layout will name them (step 5). */
export const OVERLAY_IDS = { drawerId: "nav", searchId: "search", listId: "saved-list" } as const;

/** Where every link of the page leads, as the system's previews link. */
export const PREVIEW_HREF = "#";

/** This page in each language: the previews link the language switch to "#" too. */
export const PREVIEW_LANGUAGES = { el: PREVIEW_HREF, en: PREVIEW_HREF } as const;

/** The collections the page lists: one of each brand, so that the brand facet is offered. */
const LISTED: readonly string[] = ["kore", "sensiterre"];

/** A listed collection as its card shows it in the page's language. */
export interface ListedCollection {
  readonly id: string;
  readonly brandId: string;
  readonly brand: string;
  readonly name: string;
  readonly summary: string;
  readonly facts: readonly string[];
  readonly image: ImageView;
}

/** Kore (Kronos) and SensiTerre (Florim), in the page's language, each with its card image. */
export function listedCollections(locale: Locale): readonly ListedCollection[] {
  return LISTED.map((id) => {
    const record = byId(demo.collections, id, "collection");
    const card = required(record.media.card, `${id} card image`);
    return {
      id,
      brandId: record.brand,
      brand: brandName(record.brand),
      name: record.name,
      summary: localize(record.summary, locale),
      facts: record.facts[locale],
      image: demoImage(card.src, localize(card.alt, locale)),
    };
  });
}

/** Dave Cabinet Highline as its model card shows it in the page's language, with its gallery's first photograph. */
export interface ListedModel {
  readonly id: string;
  readonly brand: string;
  readonly collection?: string;
  readonly name: string;
  readonly type: string;
  readonly image: ImageView;
}

/** Dave Cabinet Highline; throws when the demo lacks it or its gallery. */
export function listedModel(locale: Locale): ListedModel {
  const record = byId(demo.models, "highline", "model");
  const photo = required(record.gallery?.[0], "highline gallery");
  return {
    id: record.id,
    brand: brandName(record.brand),
    collection: record.programme ?? undefined,
    name: record.name,
    type: localize(record.type, locale),
    image: demoImage(photo.src, localize(photo.alt, locale)),
  };
}

/** The brand facet over the listed collections: one option per brand, named as the manufacturer writes it. */
export function brandFacet(label: string, collections: readonly ListedCollection[]): FilterFacet {
  const ids = [...new Set(collections.map((listed) => listed.brandId))];
  return { id: "brand", label, options: ids.map((id) => ({ id, label: brandName(id) })) };
}

/** The header's sections as links to "#", each named by its key and its label in the page's language. */
export function sectionLinks(labels: readonly (readonly [id: string, label: string])[]): readonly HeaderLink[] {
  return labels.map(([id, label]) => ({ id, label, href: PREVIEW_HREF }));
}
