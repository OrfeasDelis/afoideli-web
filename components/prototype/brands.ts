// The brands the business works with, one list for the Home band and the Brands index: the data's two, the faucet brands
// the system's taxonomy lists, and those the client named. A brand is filed only under the categories that categories.ts
// names it in (nothing is inferred), and has an address only where its page exists.
import { CATEGORY_BRAND_LINES } from "./category-brands";
import { brandHref, HREF, navCategories, type NavCategoryId } from "./nav";

export interface BrandEntry {
  /** The brand's slug: its name in lower case, with hyphens. */
  readonly id: string;
  /** The brand's name as the business writes it. */
  readonly name: string;
  /** The categories the business carries it in, in the category list's order; none for a brand no category names. */
  readonly categories: readonly NavCategoryId[];
  /** The brand's page, only when it exists. */
  readonly href?: string;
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
  const href = brandHref(id);
  return { id, name, categories: categoriesOf(name), ...(href === HREF.soon ? {} : { href }) };
});

/** The brand's categories as one line, «Πλακάκια · Terrazzo», or "" when none is named. */
export function brandCategoryLine(brand: BrandEntry): string {
  const labels = new Map(navCategories().map((entry) => [entry.id, entry.label]));
  return brand.categories.map((id) => labels.get(id) ?? id).join(" · ");
}

/** A brand's photograph: the first of the candidates (a collection's hero, then a collection's card image) that exists; null shows the placeholder. */
export function pickPhotograph<T>(...candidates: readonly (T | null | undefined)[]): T | null {
  return candidates.find((candidate) => candidate !== null && candidate !== undefined) ?? null;
}
