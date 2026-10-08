// Which supplier pictures the importer converts, and to what: the pictures the mapped records name, no others. Pure: the
// plan only lists files; scripts/import-scraped.ts reads and writes them.
import { collectionPicturePath, PRODUCT_MAX, productImagePath, SWATCH_SIDE, swatchPath } from "./paths.ts";
import { shownColours } from "./colours.ts";
import type { ScrapedCollection, ScrapedFinish, ScrapedProduct, SupplierCopy } from "./types.ts";

export interface MediaJob {
  /** The file inside the supplier folder. */
  readonly from: string;
  /** The public path it is written to, such as /media/fantini/finishes/02-chrome.webp. */
  readonly to: string;
  /** "inside" keeps the whole picture and fits it to `width` on its longest side; "cover" fills exactly width by height. */
  readonly fit: "inside" | "cover";
  readonly width: number;
  readonly height: number;
  readonly position?: string;
}

function swatchJobs(brand: string, finishes: readonly ScrapedFinish[]): MediaJob[] {
  return finishes.flatMap((finish) =>
    finish.swatchFile === null ? [] : [{ from: finish.swatchFile, to: swatchPath(brand, finish), fit: "cover" as const, width: SWATCH_SIDE, height: SWATCH_SIDE }],
  );
}

/** The picture roles a product's gallery is made of: its photographs, or a composition's scene photograph. */
export const productImageRoles = (copy: SupplierCopy): readonly string[] => (copy.composition === undefined ? ["product"] : ["ambient"]);

function productJobs(product: ScrapedProduct, roles: readonly string[]): MediaJob[] {
  const files = [...new Set(product.images.filter((image) => roles.includes(image.role)).map((image) => image.file))];
  return files.map((file) => ({ from: file, to: productImagePath(product.brand, product.slug, file), fit: "inside" as const, width: PRODUCT_MAX, height: PRODUCT_MAX }));
}

/** Every conversion for a collection, sorted by target. Two sources for one target stop the import. */
export function planMedia(collection: ScrapedCollection, products: readonly ScrapedProduct[], copy: SupplierCopy): MediaJob[] {
  const { brand } = collection;
  const pictures = (["card", "hero"] as const).map((name): MediaJob => {
    const picture = copy.collection[name];
    return { from: picture.file, to: collectionPicturePath(brand, collection.slug, name), fit: "cover", width: picture.width, height: picture.height, position: picture.position };
  });
  const editorial = copy.collection.editorial;
  const extra: MediaJob[] =
    editorial === undefined
      ? []
      : [
          {
            from: editorial.picture.file,
            to: collectionPicturePath(brand, collection.slug, "editorial"),
            fit: "cover",
            width: editorial.picture.width,
            height: editorial.picture.height,
            position: editorial.picture.position,
          },
        ];
  const roles = productImageRoles(copy);
  const colours = shownColours(collection.colours, copy);
  const jobs = [
    ...pictures,
    ...extra,
    ...swatchJobs(brand, colours),
    ...products.flatMap((product) => [...swatchJobs(brand, product.finishes), ...productJobs(product, roles)]),
  ];
  const byTarget = new Map<string, MediaJob>();
  for (const job of jobs) {
    const earlier = byTarget.get(job.to);
    if (earlier !== undefined && earlier.from !== job.from) throw new Error(`Import: ${job.to} would be written from both ${earlier.from} and ${job.from}`);
    byTarget.set(job.to, job);
  }
  return [...byTarget.values()].sort((a, b) => a.to.localeCompare(b.to));
}
