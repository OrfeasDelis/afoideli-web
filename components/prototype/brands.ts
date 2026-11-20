// The brands the business works with, one list for the Home band and the Brands index: the data's two, the faucet brands
// the system's taxonomy lists, and those the client named. A brand is filed only under the categories that categories.ts
// names it in (nothing is inferred), and has a page only where its page exists: the demo's and the listed records' (brandHref),
// and since round 17 every brand record the content layer serves (linkedBrands). brandPageHref gives the page in a language.
import { listBrands } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { pathFor } from "@/lib/content/routes";
import { CATEGORY_BRAND_LINES } from "./category-brands";
import { brandHref, isSoon, navCategories, type NavCategoryId } from "./nav";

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

export const BRANDS: readonly BrandEntry[] = NAMES.map((name) => {
  const id = slug(name);
  return { id, name, categories: categoriesOf(name), hasPage: !isSoon(brandHref(id, "el")) };
});

/**
 * The list with a page for each brand that has a content record (round 17): a new brand record is linked from the Brands
 * index and Home's band with no code. The list's names and order stay the client's.
 */
export async function linkedBrands(): Promise<readonly BrandEntry[]> {
  const records = new Set((await listBrands("el")).items.map((card) => card.slug));
  return BRANDS.map((brand) => (brand.hasPage || !records.has(brand.id) ? brand : { ...brand, hasPage: true }));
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
