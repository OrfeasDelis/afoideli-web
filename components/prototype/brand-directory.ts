// The brands the Brands index adds to the hand-kept list (round 18): a brand record that list does not name joins the
// directory once one of its collections is listed under a category, with its page's address and the categories its
// collections are filed under. Nothing is inferred: a brand whose collections name no category (the placeholder seed's)
// stays out, as its collections stay out of the Collections index.
import type { DirectoryBrand } from "@/components/floor-bath/pages/BrandDirectory";
import { listCollections } from "@/lib/content";
import { NAV_CATEGORY_IDS, navCategories } from "./nav";

/** The record brands outside `known` that have a listed collection, in the order the category list first names them. */
export async function recordDirectoryBrands(known: readonly string[]): Promise<readonly DirectoryBrand[]> {
  const labels = new Map<string, string>(navCategories().map((entry) => [entry.id, entry.label]));
  const lists = await Promise.all(NAV_CATEGORY_IDS.map(async (category) => ({ category, items: (await listCollections("el", { category })).items })));
  const found = new Map<string, { readonly name: string; readonly href: string; readonly categories: readonly string[] }>();
  for (const { category, items } of lists) {
    for (const { brand } of items) {
      if (known.includes(brand.slug)) continue;
      const entry = found.get(brand.slug);
      const categories = entry === undefined ? [category] : entry.categories.includes(category) ? entry.categories : [...entry.categories, category];
      found.set(brand.slug, { name: brand.name, href: brand.href, categories });
    }
  }
  return [...found.entries()].map(([id, entry]) => ({
    id,
    name: entry.name,
    href: entry.href,
    line: entry.categories.map((category) => labels.get(category) ?? category).join(" · "),
  }));
}
