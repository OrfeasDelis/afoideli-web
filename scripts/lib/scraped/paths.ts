// Where the importer puts a scraped supplier's pictures under public/: one folder per brand, the same layout as
// public/media/zucchetti (a folder per product, one shared folder of finish swatches, one per collection for its card and hero).
import { slugify } from "./translate.ts";

/** The longest side of a product photograph, as in public/media/zucchetti. */
export const PRODUCT_MAX = 1200;
/** The side of a finish swatch, as in public/media/zucchetti/finishes. */
export const SWATCH_SIDE = 300;

const base = (file: string): string => (file.split("/").pop() ?? file).replace(/\.[^.]+$/, "");

/** A collection's short name: its slug without the brand's prefix (fantini-nostromo is nostromo). */
export function collectionShort(brand: string, collectionSlug: string): string {
  return collectionSlug.startsWith(`${brand}-`) ? collectionSlug.slice(brand.length + 1) : collectionSlug;
}

export function productImagePath(brand: string, productSlug: string, file: string): string {
  return `/media/${brand}/${productSlug}/${slugify(base(file))}.webp`;
}

export function swatchPath(brand: string, finish: { readonly id: string; readonly optionCode: string | null }): string {
  return `/media/${brand}/finishes/${slugify(finish.optionCode ?? finish.id)}-${finish.id}.webp`;
}

export function collectionPicturePath(brand: string, collectionSlug: string, name: "card" | "hero" | "editorial"): string {
  return `/media/${brand}/${collectionShort(brand, collectionSlug)}/${name}.webp`;
}
