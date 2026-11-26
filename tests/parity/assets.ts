// The original design package's files behind image addresses, through design-system/vendor/MANIFEST.json. The
// original's templates write the demo's /_blob/<id> addresses; a React component writes a static import's address or,
// through next/image's optimizer, /_next/image?url=<that address>. Both name the same file, which is how images
// compare.
import { join } from "node:path";
import manifest from "../../design-system/vendor/MANIFEST.json";
import { VENDOR_DIR } from "../../scripts/ds-verify.ts";
import { measureImage, type ImageSize } from "../vitest/image-size.ts";

export type VendoredAsset = (typeof manifest.assets)[number];

const OPTIMIZER = "/_next/image?";
const BLOB = /^\/_blob\/([0-9a-f]{32})$/;
/** The content hash a Next.js build adds to a static import's file name: name.165p7_cnc_2b2.svg. */
const BUILD_HASH = /^(.+)\.[0-9a-z_-]{8,}(\.[0-9a-z]+)$/i;

function indexBy(key: "id" | "name"): ReadonlyMap<string, VendoredAsset> {
  const index = new Map(manifest.assets.map((asset) => [asset[key], asset] as const));
  if (index.size !== manifest.assets.length) throw new Error(`MANIFEST.json: two assets share one ${key}`);
  return index;
}

const BY_ID = indexBy("id");
const BY_NAME = indexBy("name");
const SIZES = new Map<string, ImageSize>();

/** The address an image address points to: next/image's optimizer address unwrapped to the file it serves. */
export function imageTarget(url: string): string {
  if (!url.startsWith(OPTIMIZER)) return url;
  return new URLSearchParams(url.slice(OPTIMIZER.length)).get("url") ?? url;
}

function fileName(url: string): string {
  const [path = ""] = url.split(/[?#]/, 1);
  return decodeURIComponent(path.slice(path.lastIndexOf("/") + 1));
}

/**
 * The vendored file an image address shows: a demo /_blob/<id>, or any address ending in a vendored file's name, as
 * Vitest serves it or, with its content hash, as a Next.js build does.
 */
export function assetForUrl(url: string): VendoredAsset | undefined {
  const target = imageTarget(url);
  const blob = BLOB.exec(target);
  if (blob) return BY_ID.get(blob[1]);
  const name = fileName(target);
  const unhashed = BUILD_HASH.exec(name);
  return BY_NAME.get(name) ?? (unhashed ? BY_NAME.get(`${unhashed[1]}${unhashed[2]}`) : undefined);
}

/** The vendored file's path on disk. */
export function assetFile(asset: VendoredAsset): string {
  return join(VENDOR_DIR, ...asset.path.split("/"));
}

/** The vendored image's intrinsic size, measured once, as Next.js measures it. */
export function assetSize(asset: VendoredAsset): ImageSize {
  const known = SIZES.get(asset.id);
  if (known) return known;
  const size = measureImage(assetFile(asset));
  SIZES.set(asset.id, size);
  return size;
}
