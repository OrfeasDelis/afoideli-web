// Pixel sizes the collector did not record (round 17, wave 3: SensiTerre's 205 files). Pure: the shell measures each listed
// file and hands the sizes in; a size the collector recorded is kept as it is (the shell checks it against the file when
// the picture is written), and a file that was not measured keeps its missing size, which the digest refuses where it needs one.

interface Sized {
  readonly file: string;
  readonly width?: number | null;
  readonly height?: number | null;
}

interface WithImages {
  readonly collection: { readonly images: readonly Sized[] };
  readonly products?: readonly { readonly images: readonly Sized[] }[];
}

export type PixelSizes = Readonly<Record<string, { readonly width: number; readonly height: number }>>;

/** A picture scaled to fit a box on its longest side, never enlarged: the size sharp writes with fit "inside". */
export function fitInside(width: number, height: number, max: number): { readonly width: number; readonly height: number } {
  if (width <= max && height <= max) return { width, height };
  const scale = max / Math.max(width, height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

const allImages = (collected: WithImages): readonly Sized[] => [...collected.collection.images, ...(collected.products ?? []).flatMap((product) => product.images)];

/** The files whose pixel size the collector did not record, each once, in order. */
export function unmeasured(collected: WithImages): readonly string[] {
  return [...new Set(allImages(collected).filter((image) => image.width == null || image.height == null).map((image) => image.file))];
}

/** The collected data with each missing size filled from `sizes`; a new value, the old one untouched. */
export function withPixelSizes<T extends WithImages>(collected: T, sizes: PixelSizes): T {
  const fill = <I extends Sized>(image: I): I => {
    const measured = sizes[image.file];
    return (image.width == null || image.height == null) && measured !== undefined ? { ...image, width: measured.width, height: measured.height } : image;
  };
  return {
    ...collected,
    collection: { ...collected.collection, images: collected.collection.images.map(fill) },
    ...(collected.products === undefined ? {} : { products: collected.products.map((product) => ({ ...product, images: product.images.map(fill) })) }),
  };
}
