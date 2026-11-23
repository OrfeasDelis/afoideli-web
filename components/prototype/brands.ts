// The brands the business works with, one list for the Home band and the Brands index: the seventeen the client named, in
// the client's order, then (the owner's answer S-02, round 17) each brand that has a record and is not among them, in the
// content layer's order. A brand is filed under the categories that category-brands.ts names it in and those its served
// records are filed in (nothing else is inferred), and has a page only where its page is served (R-11): a brand record the
// content layer serves at this stage, or in the review stage a demo brand page (Kronos, Florim); a brand the publish gate
// holds back has none, and is written by name. brandPageHref gives the page in a language.
import { cache } from "react";
import { listBrands, listCollections, listProducts } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { pathFor } from "@/lib/content/routes";
import { brandPageSlugs } from "./brand-pages";
import { categoryCollections, recordProducts } from "./catalogue-records";
import { CATEGORY_BRAND_LINES } from "./category-brands";
import { categoryIds, navCategories, navCategoryIds, type NavCategoryId } from "./nav";

export interface BrandEntry {
  /** The brand's slug: its name in lower case, accents left off, with hyphens. */
  readonly id: string;
  /** The brand's name as the business writes it. */
  readonly name: string;
  /** The categories the business carries it in, in the category list's order; none for a brand no category names. */
  readonly categories: readonly NavCategoryId[];
  /** Whether the brand has a page of its own. */
  readonly hasPage: boolean;
}

const NAMES = [
  "Zucchetti", "Ceramica Cielo", "Kronos", "Florim", "Antonio Lupi", "Fantini", "Fima", "Quadro", "Treemme", "Nicolazzi",
  "Effe", "Scavolini", "Original Parquet", "Euval", "Inda", "Tubes", "Ceràmica Ferrés",
] as const;

/**
 * A brand's id: its name in lower case, accents left off, words joined by hyphens (Ceràmica Ferrés: ceramica-ferres), as a
 * record's slug is written (SLUG_PATTERN), so that a listed maker's brand record joins its entry; and as its logo file is
 * named (lib/brand-logos.ts), since a file's address carries no escape (proxy.ts answers one 400).
 */
const slug = (name: string): string =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, "-");

function categoriesOf(name: string): readonly NavCategoryId[] {
  return (Object.entries(CATEGORY_BRAND_LINES) as readonly [NavCategoryId, string][])
    .filter(([, line]) => line.split(" · ").includes(name))
    .map(([id]) => id);
}

/** The client's seventeen brands, in the client's order; none has a page until linkedBrands finds it served. */
export const BRANDS: readonly BrandEntry[] = NAMES.map((name) => ({ id: slug(name), name, categories: categoriesOf(name), hasPage: false }));

/** The literal of seed copy, which no list shows. */
const PLACEHOLDER = "[PLACEHOLDER]";

/** The categories each brand's served records are filed in (its collections' and its products'), in the taxonomy's order. */
export const recordCategories = cache(async (): Promise<ReadonlyMap<string, readonly NavCategoryId[]>> => {
  const held = await Promise.all(
    categoryIds().map(async (category) => {
      const [collections, products] = await Promise.all([listCollections("el", { category }), listProducts("el", { category })]);
      return { category, brands: new Set([...collections.items, ...products.items].map((card) => card.brand.slug)) };
    }),
  );
  const byBrand = new Map<string, NavCategoryId[]>();
  for (const { category, brands } of held) for (const brand of brands) byBrand.set(brand, [...(byBrand.get(brand) ?? []), category]);
  return byBrand;
});

/** The owner's categories of a brand, then those its records add, in the category list's order. */
function withRecordCategories(named: readonly NavCategoryId[], records: readonly NavCategoryId[]): readonly NavCategoryId[] {
  const order = navCategoryIds();
  const rank = (id: NavCategoryId): number => (order.includes(id) ? order.indexOf(id) : order.length);
  return [...named, ...records.filter((id) => !named.includes(id)).sort((a, b) => rank(a) - rank(b))];
}

/**
 * The list: the client's seventeen, each with a page where its page is served at this stage, then each served brand record
 * the seventeen lack (S-02), in the content layer's order, with its page. A new brand record is linked from the Brands index
 * and Home's band with no code, and a hidden one is not. Each brand's categories are its named ones and its records'.
 */
export const linkedBrands = cache(async (): Promise<readonly BrandEntry[]> => {
  const [pages, records, served] = await Promise.all([brandPageSlugs(), recordCategories(), listBrands("el")]);
  const withPage = new Set(pages);
  const owner = BRANDS.map((brand) => ({ ...brand, categories: withRecordCategories(brand.categories, records.get(brand.id) ?? []), hasPage: withPage.has(brand.id) }));
  const named = new Set(BRANDS.map((brand) => brand.id));
  const added = served.items
    .filter((card) => !named.has(card.slug) && !card.name.includes(PLACEHOLDER))
    .map((card) => ({ id: card.slug, name: card.name, categories: withRecordCategories([], records.get(card.slug) ?? []), hasPage: withPage.has(card.slug) }));
  return [...owner, ...added];
});

/** One brand of the list, or undefined for a brand it does not hold. */
export async function brandEntry(id: string): Promise<BrandEntry | undefined> {
  return (await linkedBrands()).find((brand) => brand.id === id);
}

/**
 * The brands of a category, as its tiles name them (round 17, wave 8, BR-04; the owner's answer of 2026-11-22: only brands
 * with published collections; wave 9, his «Name those brands too»: and those with products of no collection there, which
 * the category's page lists after its collections): the brands of the collections and of the product records of no
 * collection its page lists at this stage, in the list's order, «Kronos · Florim · Mutina»; "" when it lists none. Read
 * from the records alone, never the demo's samples, so a brand is named with its first collection or its first product of
 * no collection; the brands the client named per category (category-brands.ts) file a brand in the Brands index only.
 */
export async function categoryBrandLine(category: NavCategoryId): Promise<string> {
  const [collections, products] = await Promise.all([categoryCollections(category, "el"), recordProducts(category, "el")]);
  const listed = new Set([
    ...collections.map(({ view }) => view.brand.slug),
    ...products.filter((product) => product.collection === null).map((product) => product.brand.slug),
  ]);
  return (await linkedBrands())
    .filter((brand) => listed.has(brand.id))
    .map((brand) => brand.name)
    .join(" · ");
}

/** A brand's page in the page's language (every brand page stands at /brands/<slug>), only when it has one. */
export function brandPageHref(brand: BrandEntry, locale: Locale): string | undefined {
  return brand.hasPage ? pathFor("brand", brand.id, locale) : undefined;
}

/** The brand's categories as one line in the page's language, «Πλακάκια · Terrazzo», or "" when none is named. */
export function brandCategoryLine(brand: BrandEntry, locale: Locale): string {
  const labels = new Map(navCategories(locale).map((entry) => [entry.id, entry.label]));
  return brand.categories.map((id) => labels.get(id) ?? id).join(" · ");
}
