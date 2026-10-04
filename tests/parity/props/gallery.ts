// tpl.gallery's arguments as Gallery's props (step 1.9). The template takes the system's Image list (components/index.d.ts:
// src, a Localized alt, and the «Στη φωτογραφία» rows) and the language; the gallery takes each image as a view gives
// it (image.ts), with its alt text in the page's language and its rows as Shown's items (shown.ts).
import * as z from "zod";
import type { GalleryImage, GalleryProps } from "@/components/ds/Gallery";
import { localize } from "../component-parity.ts";
import { demoImage } from "./image.ts";
import { LangOption, SystemImage, type Lang } from "./schemas.ts";
import { ShownRows, shownItems } from "./shown.ts";

/** An image of a model's gallery: the system's Image with its rows. */
export const DemoGalleryImage = SystemImage.extend({ shown: ShownRows.nullable().optional() });
export type DemoGalleryImage = z.infer<typeof DemoGalleryImage>;

const GalleryArgs = z.tuple([z.array(DemoGalleryImage), LangOption]);

/** One image as the gallery takes it, in lang; a gallery image is never missing, so an empty src fails. */
export function galleryImage(image: DemoGalleryImage, lang: Lang): GalleryImage {
  const view = demoImage(image.src, localize(image.alt, lang));
  if (view === null) throw new Error("A gallery image has no src");
  return image.shown ? { image: view, shown: shownItems(image.shown) } : { image: view };
}

/** Gallery's props for one call of tpl.gallery(images, { lang }). */
export function galleryProps(args: readonly unknown[]): GalleryProps {
  const [images, { lang }] = GalleryArgs.parse(args);
  return { images: images.map((image) => galleryImage(image, lang)) };
}
