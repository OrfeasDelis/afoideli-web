// Names the digest derives from printed ones: a slug, a collection's short name, a lowered first letter. Pure. (Round 17,
// wave 8: here since the old importer that first held them, scripts/import-scraped.ts, was deleted; same behaviour.)

/** A slug: lower-case letters and digits, every other run of characters a hyphen, none at either end. */
export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** A collection's short name: its slug without the brand's prefix (fantini-nostromo is nostromo). */
export function collectionShort(brand: string, collectionSlug: string): string {
  return collectionSlug.startsWith(`${brand}-`) ? collectionSlug.slice(brand.length + 1) : collectionSlug;
}

/** The text with its first letter in lower case. */
export function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}
