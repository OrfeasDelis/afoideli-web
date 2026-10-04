// The overlays page's views (step 1.9), built from the vendored demo data, review material only (SITE_PLAN.md 2.10), as
// step 3's data layer will build a page's views: every string in the page's language, every link final. Like the
// system's previews, the page links its sections, cards and actions to "#", which is not a page of the site, so the
// saved list keeps what its cards save for the page's lifetime only. Phone links are built as the system's templates
// build them: +30 and the number's digits.
import type { StaticImageData } from "next/image";
import type { FilterFacet } from "@/components/ds/FilterBar";
import type { MobileNavShowroom } from "@/components/ds/MobileNav";
import type { SearchEntry } from "@/components/ds/Search";
import type { HeaderLink } from "@/components/ds/SiteHeader";
import type { ImageView } from "@/components/ds/types";
import demo from "@/design-system/vendor/data/catalogue-demo.json";
import type { Locale } from "@/i18n/routing";

/** The drawers' ids, which the header's buttons name, as the layout will name them (step 5). */
export const OVERLAY_IDS = { drawerId: "nav", searchId: "search", listId: "saved-list" } as const;

/** Where every link of the page leads, as the system's previews link. */
export const PREVIEW_HREF = "#";

/** This page in each language: the previews link the language switch to "#" too. */
export const PREVIEW_LANGUAGES = { el: PREVIEW_HREF, en: PREVIEW_HREF } as const;

/** The collections the page lists: one of each brand, so that the brand facet is offered. */
const LISTED: readonly string[] = ["kore", "sensiterre"];

const BRAND_NAMES: ReadonlyMap<string, string> = new Map(Object.values(demo.brands).map((brand) => [brand.id, brand.name]));

function brandName(id: string): string {
  const name = BRAND_NAMES.get(id);
  if (name === undefined) throw new Error(`The vendored demo data has no brand "${id}"`);
  return name;
}

/** A vendored image, as a static import gives it, with its alt text: the image a view gives a component. */
export function imageView(image: StaticImageData, alt: string): ImageView {
  return { src: image.src, width: image.width, height: image.height, alt };
}

/** A listed collection as its card shows it in the page's language; the page imports its image. */
export interface ListedCollection {
  readonly id: string;
  readonly brandId: string;
  readonly brand: string;
  readonly name: string;
  readonly summary: string;
  readonly facts: readonly string[];
  /** The card image's alt text. */
  readonly alt: string;
}

/** Kore (Kronos) and SensiTerre (Florim), in the page's language; throws when the demo lacks one or its card image. */
export function listedCollections(locale: Locale): readonly ListedCollection[] {
  return LISTED.map((id) => {
    const record = demo.collections.find((candidate) => candidate.id === id);
    const card = record?.media.card;
    if (record === undefined || card === undefined) throw new Error(`The vendored demo data has no collection "${id}" with a card image`);
    return {
      id,
      brandId: record.brand,
      brand: brandName(record.brand),
      name: record.name,
      summary: record.summary[locale],
      facts: record.facts[locale],
      alt: card.alt[locale],
    };
  });
}

/** Dave Cabinet Highline as its model card shows it in the page's language; the page imports its photograph. */
export interface ListedModel {
  readonly id: string;
  readonly brand: string;
  readonly collection?: string;
  readonly name: string;
  readonly type: string;
  readonly alt: string;
}

/** Dave Cabinet Highline; throws when the demo lacks it or its gallery. */
export function listedModel(locale: Locale): ListedModel {
  const record = demo.models.find((candidate) => candidate.id === "highline");
  const photo = record?.gallery?.[0];
  if (record === undefined || photo === undefined) throw new Error("The vendored demo data has no Dave Cabinet Highline with its gallery");
  return {
    id: record.id,
    brand: brandName(record.brand),
    collection: record.programme ?? undefined,
    name: record.name,
    type: record.type[locale],
    alt: photo.alt[locale],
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

/** Each showroom's name and first phone, with its tel: address, as the mobile navigation lists them. */
export function showroomPhones(locale: Locale): readonly MobileNavShowroom[] {
  return demo.showrooms.map((showroom) => {
    const [phone] = showroom.phones;
    if (phone === undefined) throw new Error(`The vendored demo data gives the showroom "${showroom.id}" no phone`);
    return { name: showroom.name[locale], phone: { href: `tel:+30${phone.replace(/\s/g, "")}`, label: phone } };
  });
}

/** The demo's collections and models as the search finds them, in the page's language, without thumbnails. */
export function searchIndex(locale: Locale): readonly SearchEntry[] {
  const collections = demo.collections.map(
    (record): SearchEntry => ({
      kind: "collection",
      name: record.name,
      meta: brandName(record.brand),
      href: PREVIEW_HREF,
      image: null,
      extra: record.summary[locale],
    }),
  );
  const models = demo.models.map(
    (record): SearchEntry => ({
      kind: "product",
      name: record.name,
      meta: `${brandName(record.brand)} · ${record.type[locale]}`,
      href: PREVIEW_HREF,
      image: null,
      extra: record.type[locale],
    }),
  );
  return [...collections, ...models];
}
