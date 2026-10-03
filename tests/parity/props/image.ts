// A demo image as a view gives it to a component (SITE_PLAN.md 2.11, step 1.7): the system's /_blob/<id> address
// becomes the vendored file it names, as a static import of that file gives it (its /_next/static/media/ address and
// its intrinsic size), with the alt text in the page's language and the frame's object-position. Every props adapter
// that passes an image uses this.
import type { ImageView } from "@/components/ds/types";
import { staticImageData } from "../../vitest/static-images.ts";
import { assetFile, assetForUrl } from "../assets.ts";

/** The view of a demo image; a demo src of "" is a missing image, which a view gives as null. */
export function demoImage(src: string, alt: string, position?: string): ImageView {
  if (src === "") return null;
  const asset = assetForUrl(src);
  if (!asset) throw new Error(`${src} names no file of design-system/vendor/MANIFEST.json`);
  const file = staticImageData(assetFile(asset));
  return position === undefined ? { ...file, alt } : { ...file, alt, position };
}
