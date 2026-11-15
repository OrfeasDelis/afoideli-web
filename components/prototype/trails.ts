// The breadcrumb trails of the pages with a hero (round 13, task 4): every ancestor is a link, «Αρχική» first. The current page
// is given to PageHero as text. Addresses come from nav.ts, never assembled here.
import type { Trail } from "@/components/floor-bath/PageHero";
import { categoryHref, categoryLabel, HREF } from "./nav";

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
