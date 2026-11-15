// The breadcrumb trails of the pages with a hero (round 13, task 4): every ancestor is a link, «Αρχική» first. The current page
// is given to PageHero as text. Addresses come from nav.ts, never assembled here.
import type { Trail } from "@/components/floor-bath/PageHero";
import { demo } from "@/components/ds-preview/demo/data";
import { CATEGORY_IDS, categoryHref, categoryLabel, cleanLabel, hasCollectionPage, HREF, subCategoryHref } from "./nav";

export const HOME_TRAIL: Trail = [{ href: HREF.home, label: "Αρχική" }];

/** Home, then Brands: the trail of a brand's page. */
export const BRANDS_TRAIL: Trail = [...HOME_TRAIL, { href: HREF.brands, label: "Brands" }];

/** Home, then Showrooms: the trail of a showroom's page. */
export const SHOWROOMS_TRAIL: Trail = [...HOME_TRAIL, { href: HREF.showrooms, label: "Showrooms" }];

/** Home, then the category: the trail of a sub-category's page. */
export function categoryTrail(id: string): Trail {
  return [...HOME_TRAIL, { href: categoryHref(id), label: categoryLabel(id) }];
}

/** «3 συλλογές»: a real count with its unit. */
export function countLabel(value: number, unit: { readonly one: string; readonly other: string }): string {
  return `${value} ${value === 1 ? unit.one : unit.other}`;
}

/** Home, the category page, then any ancestors between it and the page: the trail of a collection or product page. */
export function detailTrail(category: { readonly href: string; readonly label: string }, ...between: Trail): Trail {
  return [...HOME_TRAIL, { href: category.href, label: category.label }, ...between];
}

/** A collection page's trail and the place its kicker names, both read from the category and sub-category of its record. */
export interface CollectionTrail {
  readonly trail: Trail;
  /** The deepest page of the trail below Home: the sub-category, else the category; none when the category is unknown. */
  readonly place?: string;
}

/** A sub-category's label as the demo dataset's category list writes it, when it has a page. */
function subLabel(category: string, sub: string): string | undefined {
  const label = demo.categories.find((entry) => entry.id === category)?.subs.find((entry) => entry.id === sub)?.el;
  return label === undefined || subCategoryHref(category, sub) === HREF.soon ? undefined : cleanLabel(label);
}

/**
 * Home, the category's page, then the sub-category's page where the prototype has one: the trail of every collection
 * page, read from the record so that a new collection needs no code. A category the prototype does not list leads
 * through the Collections index instead.
 */
export function collectionTrail(category: string | null, sub: string | null): CollectionTrail {
  if (category === null || !(CATEGORY_IDS as readonly string[]).includes(category)) {
    return { trail: [...HOME_TRAIL, { href: HREF.collections, label: "Συλλογές" }] };
  }
  const parent = { href: categoryHref(category), label: categoryLabel(category) };
  const label = sub === null ? undefined : subLabel(category, sub);
  if (label === undefined || sub === null) return { trail: detailTrail(parent), place: parent.label };
  return { trail: detailTrail(parent, { href: subCategoryHref(category, sub), label }), place: label };
}

/** The trail of a product page: Home, where the page leads back to, then its collection when the prototype has a page for it. */
export function productTrail(back: { readonly href: string; readonly label: string }, collection: { readonly slug: string; readonly name: string; readonly href: string } | null): Trail {
  const between: Trail = collection !== null && hasCollectionPage(collection.slug) && collection.href !== back.href ? [{ href: collection.href, label: collection.name }] : [];
  return detailTrail(back, ...between);
}
