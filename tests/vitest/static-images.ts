// Static image imports under Vitest, as Next.js gives them (step 1.7). Next.js turns `import logo from "….svg"` (and
// png, jpg, gif, webp, avif, ico and bmp files) into next/image's StaticImageData: the file's public address with its
// intrinsic width and height. Vite would give an address string instead, so this plugin gives the same object: the
// address under /_next/static/media/ (Next.js adds a content hash to the file name, which no test reads) and the size
// Next.js measures. The raster files Next.js also gives blur data for; the site never asks for a blur placeholder.
// An import with a query (?raw, ?url) keeps Vite's own handling.
import { basename } from "node:path";
import type { Plugin } from "vite";
import { measureImage, type ImageSize } from "./image-size.ts";

/** Where Next.js serves the files of static imports. */
export const STATIC_MEDIA_PATH = "/_next/static/media/";

const STATIC_IMAGE = /\.(?:png|jpe?g|gif|webp|avif|ico|bmp|svg)$/i;

/** What a static image import gives: next/image's StaticImageData without blur data. */
export interface StaticImage extends ImageSize {
  readonly src: string;
}

/** A file as a static import of it gives it: its address under /_next/static/media/ and its intrinsic size. */
export function staticImageData(file: string): StaticImage {
  return { src: `${STATIC_MEDIA_PATH}${basename(file)}`, ...measureImage(file) };
}

/** The Vite plugin that gives every static image import its StaticImageData (vitest.config.ts). */
export function staticImages(): Plugin {
  return {
    name: "afoideli:static-images",
    enforce: "pre",
    load(id) {
      if (id.includes("?") || !STATIC_IMAGE.test(id)) return null;
      return `export default ${JSON.stringify(staticImageData(id))};`;
    },
  };
}
