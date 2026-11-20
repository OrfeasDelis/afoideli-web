// The breadcrumb trails of the pages with a hero (round 13, task 4): every ancestor is a link, «Αρχική» first. The current page
// is given to PageHero as text. Addresses come from nav.ts, never assembled here; every trail is in the page's language
// (round 17), its words the site.common messages the caller passes (useTranslations("site.common"), or siteTranslator).
import type { Trail } from "@/components/floor-bath/PageHero";
import type { Translate } from "@/components/site/i18n";
import type { Locale } from "@/lib/content/constants";
import { CATEGORY_IDS, categoryHref, categoryLabel, hasCollectionPage, isSoon, pageHref, subCategoryHref, subCategoryLabel } from "./nav";

/** The trail's words: the site.common messages (home, brands, showrooms, collections). */
export type TrailWords = Translate;

/** Home alone: the trail of a page directly under Home. */
export function homeTrail(locale: Locale, t: TrailWords): Trail {
  return [{ href: pageHref("home", locale), label: t("home") }];
}

/** Home, then Brands: the trail of a brand's page. */
export function brandsTrail(locale: Locale, t: TrailWords): Trail {
  return [...homeTrail(locale, t), { href: pageHref("brands", locale), label: t("brands") }];
}

/** Home, then Showrooms: the trail of a showroom's page. */
export function showroomsTrail(locale: Locale, t: TrailWords): Trail {
  return [...homeTrail(locale, t), { href: pageHref("showrooms", locale), label: t("showrooms") }];
}

/** Home, then the category: the trail of a sub-category's page. */
export function categoryTrail(id: string, locale: Locale, t: TrailWords): Trail {
  return [...homeTrail(locale, t), { href: categoryHref(id, locale), label: categoryLabel(id, locale) }];
}

/** «3 συλλογές»: a real count with its unit (count-label.ts, which imports nothing, so client components can use it). */
export { countLabel } from "./count-label";

/** Home, the category page, then any ancestors between it and the page: the trail of a collection or product page. */
export function detailTrail(locale: Locale, t: TrailWords, category: { readonly href: string; readonly label: string }, ...between: Trail): Trail {
  return [...homeTrail(locale, t), { href: category.href, label: category.label }, ...between];
}

/** A collection page's trail and the place its kicker names, both read from the category and sub-category of its record. */
export interface CollectionTrail {
  readonly trail: Trail;
  /** The deepest page of the trail below Home: the sub-category, else the category; none when the category is unknown. */
  readonly place?: string;
}

/** A sub-category's label as the demo dataset's category list writes it, when it has a page. */
function subLabel(category: string, sub: string, locale: Locale): string | undefined {
  const label = subCategoryLabel(category, sub, locale);
  return label === undefined || isSoon(subCategoryHref(category, sub, locale)) ? undefined : label;
}

/**
 * Home, the category's page, then the sub-category's page where the prototype has one: the trail of every collection
 * page, read from the record so that a new collection needs no code. A category the prototype does not list leads
 * through the Collections index instead.
 */
export function collectionTrail(category: string | null, sub: string | null, locale: Locale, t: TrailWords): CollectionTrail {
  if (category === null || !(CATEGORY_IDS as readonly string[]).includes(category)) {
    return { trail: [...homeTrail(locale, t), { href: pageHref("collections", locale), label: t("collections") }] };
  }
  const parent = { href: categoryHref(category, locale), label: categoryLabel(category, locale) };
  const label = sub === null ? undefined : subLabel(category, sub, locale);
  if (label === undefined || sub === null) return { trail: detailTrail(locale, t, parent), place: parent.label };
  return { trail: detailTrail(locale, t, parent, { href: subCategoryHref(category, sub, locale), label }), place: label };
}

/** The trail of a product page: Home, where the page leads back to, then its collection when the prototype has a page for it. */
export function productTrail(
  back: { readonly href: string; readonly label: string },
  collection: { readonly slug: string; readonly name: string; readonly href: string } | null,
  locale: Locale,
  t: TrailWords,
): Trail {
  const between: Trail = collection !== null && hasCollectionPage(collection.slug) && collection.href !== back.href ? [{ href: collection.href, label: collection.name }] : [];
  return detailTrail(locale, t, back, ...between);
}
