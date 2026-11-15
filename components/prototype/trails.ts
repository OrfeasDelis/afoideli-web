// The breadcrumb trails of the pages with a hero (round 13, task 4): every ancestor is a link, «Αρχική» first. The current page
// is given to PageHero as text. Addresses come from nav.ts, never assembled here.
import type { Trail } from "@/components/floor-bath/PageHero";
import { categoryHref, categoryLabel, hasCollectionPage, HREF } from "./nav";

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

/** The trail of a product page: Home, where the page leads back to, then its collection when the prototype has a page for it. */
export function productTrail(back: { readonly href: string; readonly label: string }, collection: { readonly slug: string; readonly name: string; readonly href: string } | null): Trail {
  const between: Trail = collection !== null && hasCollectionPage(collection.slug) && collection.href !== back.href ? [{ href: collection.href, label: collection.name }] : [];
  return detailTrail(back, ...between);
}
