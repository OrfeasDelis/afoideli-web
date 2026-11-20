// The brands the business works with, one list for the Home band and the Brands index: the seventeen the client named, in
// the client's order. A brand is filed under the categories that category-brands.ts names it in (nothing is inferred), and
// has a page only where its page is served (round 17, R-11): a brand record the content layer serves at this stage, or in
// the review stage a demo brand page (Kronos, Florim); a brand the publish gate holds back has none, and is written by name.
// brandPageHref gives the page in a language.
import type { Locale } from "@/lib/content/constants";
import { pathFor } from "@/lib/content/routes";
import { brandPageSlugs } from "./brand-pages";
import { CATEGORY_BRAND_LINES } from "./category-brands";
import { navCategories, type NavCategoryId } from "./nav";

export interface BrandEntry {
  /** The brand's slug: its name in lower case, with hyphens. */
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

const slug = (name: string): string => name.toLowerCase().replace(/\s+/g, "-");

function categoriesOf(name: string): readonly NavCategoryId[] {
  return (Object.entries(CATEGORY_BRAND_LINES) as readonly [NavCategoryId, string][])
    .filter(([, line]) => line.split(" · ").includes(name))
    .map(([id]) => id);
}

/** The client's seventeen brands, in the client's order; none has a page until linkedBrands finds it served. */
export const BRANDS: readonly BrandEntry[] = NAMES.map((name) => ({ id: slug(name), name, categories: categoriesOf(name), hasPage: false }));

/**
 * The list with a page for each brand whose page is served at this stage: a new brand record is linked from the Brands
 * index and Home's band with no code, and a hidden one is not. The list's names and order stay the client's.
 */
export async function linkedBrands(): Promise<readonly BrandEntry[]> {
  const pages = new Set(await brandPageSlugs());
  return BRANDS.map((brand) => (pages.has(brand.id) ? { ...brand, hasPage: true } : brand));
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
