// What the image optimizer (/_next/image) may serve: the folders of public/ that hold the site's photographs and logos,
// and the build's own media (static imports: the logo lockups, the preview route's demo images). next.config.ts builds
// images.localPatterns from them, so the optimizer refuses every other local path (a page, a future API, a script); its
// one remote pattern, when MEDIA_BASE_URL is set, is the picture store's /media/ folder (lib/media-base.ts), and it
// fetches from no other site. proxy.ts answers 400 to an optimizer request for anything else, and the saved list checks an
// image read back from the browser's storage against the same rule before it shows it
// (components/ui/behaviour/saved-list.ts). Pure data and predicates, and one pure import: the saved list runs in the
// browser.
import { builtMediaBase, MEDIA_FOLDER } from "../media-base.ts";

/** Each folder as a path prefix. A new folder of photographs in public/ is added here, or its images answer 400. */
export const IMAGE_FOLDERS: readonly string[] = ["/media/", "/categories/", "/showrooms/", "/floor-bath/", "/brands/", "/_next/static/media/"];

/**
 * The widths next/image may ask the optimizer for (images.deviceSizes and images.imageSizes); any other width answers
 * 400, so each width is one more file per photograph that anyone could make the server produce. Next.js's defaults less
 * 32 (no image is drawn that small), 750 (828 serves the same windows), and 2048 and 3840: of the site's 950 images (871
 * in public/, 79 vendored for the preview route) only two are wider than 2000px, and the optimizer never enlarges, so a
 * wider file would repeat the photograph. The small widths are the thumbnails' (48, 64), the swatches'
 * (96) and their doubles for sharp screens.
 */
export const IMAGE_DEVICE_SIZES: readonly number[] = [640, 828, 1080, 1200, 1920];
export const IMAGE_SIZES: readonly number[] = [48, 64, 96, 128, 256, 384];

/** A pattern of images.localPatterns, in Next.js's shape. */
export interface LocalImagePattern {
  pathname: string;
  search: string;
}

/** images.localPatterns: anything under each folder, with no query. Fresh objects, which next.config.ts hands to Next.js. */
export function imageLocalPatterns(): LocalImagePattern[] {
  return IMAGE_FOLDERS.map((folder) => ({ pathname: `${folder}**`, search: "" }));
}

/** A folder or file name of the site's images: letters, digits, dot, underscore and hyphen, as every one of them is. */
const NAME = /^[A-Za-z0-9._-]+$/u;

/**
 * Whether a path names a file the optimizer serves: under one of the folders, each segment a plain name. No dot segment,
 * empty segment, query, hash, backslash, space or percent sign, so that no reading of the path (the URL parser turns
 * "%2e%2e" into "..") can lead outside the folder.
 */
export function isOptimizableImagePath(path: string): boolean {
  const folder = IMAGE_FOLDERS.find((prefix) => path.startsWith(prefix));
  if (folder === undefined) return false;
  return path
    .slice(folder.length)
    .split("/")
    .every((segment) => NAME.test(segment) && segment !== "." && segment !== "..");
}

/**
 * Whether an address names a picture the optimizer serves: a file of the site's folders (isOptimizableImagePath), or,
 * with MEDIA_BASE_URL set (the build's, by default), a file of the picture store's /media/ folder, each segment a plain
 * name, as the store holds public/media. Any other site, any other folder of the store and any query are refused.
 */
export function isOptimizableImageAddress(address: string, base: string | null = builtMediaBase()): boolean {
  if (isOptimizableImagePath(address)) return true;
  if (base === null || !address.startsWith(`${base}${MEDIA_FOLDER}`)) return false;
  return isOptimizableImagePath(address.slice(base.length));
}
