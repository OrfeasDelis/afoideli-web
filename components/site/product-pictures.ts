// What a product's view hands the gallery and the finish group (SITE_PLAN.md 3.6, item 13 and M-13). The view's gallery
// may hold a photograph the record declares without a file (null); the system's gallery takes only images, so such a
// photograph has no frame, and the positions that finishes name are moved up to match. A finish whose own photograph
// has no file shows none. Pure, so each rule is proved without a page.
import type { GalleryImage } from "@/components/ui/Gallery/types";
import type { SwatchOption } from "@/components/ui/Swatch";
import type { ImageView, OptionView } from "@/lib/content";
import type { FinishChoice } from "./finish-link";

/** A swatch chip's image size in pixels: next/image needs one, and the system's CSS sizes the chip (SITE_PLAN.md 4.1, Images). */
export const SWATCH_PIXELS = 96;

export interface ProductPictures {
  /** The gallery's images, in the record's order, without the photographs that have no file. */
  readonly images: readonly GalleryImage[];
  /** The finishes as the link takes them, each with its photograph's position among `images`. */
  readonly finishes: readonly FinishChoice[];
  /** The finishes as the swatch group takes them. */
  readonly swatches: readonly SwatchOption[];
}

function galleryImage(image: ImageView): GalleryImage {
  const shown = image.shown?.map(({ role, product, size, href }) => ({ role, product, size, ...(href === undefined ? {} : { href }) }));
  return {
    image: { src: image.src, width: image.width, height: image.height, alt: image.alt, ...(image.position === undefined ? {} : { position: image.position }) },
    ...(shown === undefined ? {} : { shown }),
  };
}

function swatchOption(finish: OptionView): SwatchOption {
  return {
    value: finish.id,
    name: finish.name,
    swatch: finish.swatch === null ? null : { src: finish.swatch, width: SWATCH_PIXELS, height: SWATCH_PIXELS, alt: "" },
    status: finish.status,
    ...(finish.note === undefined ? {} : { note: finish.note }),
  };
}

export function productPictures(gallery: readonly (ImageView | null)[], finishes: readonly OptionView[]): ProductPictures {
  // The position each declared photograph takes once those without a file are gone.
  const moved = new Map<number, number>();
  const images: GalleryImage[] = [];
  gallery.forEach((image, position) => {
    if (image === null) return;
    moved.set(position, images.length);
    images.push(galleryImage(image));
  });
  return {
    images,
    finishes: finishes.map(({ id, name, status, image }) => {
      const position = image === undefined ? undefined : moved.get(image);
      return { id, name, status, ...(position === undefined ? {} : { image: position }) };
    }),
    swatches: finishes.map(swatchOption),
  };
}
