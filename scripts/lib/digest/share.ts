// One file for one picture. The digest plans each picture under its own file's name, in the folder of the record that
// shows it; a photograph that the collection and a product both show, or that two collected files hold to the pixel
// (the maker's same swatch under two finishes, one room photograph under five products, one photograph saved twice under
// other metadata), would be written once for each. Here the shell's digest of the picture each collected file holds (its
// decoded pixels as shown and its colour profile, not its bytes: scripts/digest-collected.ts's pictureDigest) groups
// the planned pictures: a group is written once,
// and every record names that one file. Its folder is the one folder the group's pictures share, else the collection's;
// its name, the name of the group's picture already in that folder, else the first in path order. The records change
// only in the paths they name, and each picture keeps the size it had, so the pages show the same pictures. Pictures
// are shared within one collection only: a digest writes no folder of another collection's. Pure.
import type { Digest } from "./digest.ts";
import type { PictureJob } from "./media.ts";
import { collectionShort } from "./names.ts";
import { refuse } from "./schemas.ts";

/** The digest of the picture a collected file holds, by the file's path in the collection folder, as the shell reads it. */
export type PictureDigests = Readonly<Record<string, string>>;

export interface SharedDigest extends Digest {
  /** Each path the digest no longer writes, and the path of the file that holds the same picture. */
  readonly shared: Readonly<Record<string, string>>;
}

const folderOf = (path: string): string => path.slice(0, path.lastIndexOf("/"));
const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1);
const byPath = (a: PictureJob, b: PictureJob): number => a.to.localeCompare(b.to);
const size = (job: PictureJob): string => `${job.sourceWidth ?? "?"}×${job.sourceHeight ?? "?"}`;

/** The planned pictures grouped by the picture they hold, each group in path order; a file given no digest is its own. */
function groupsOf(pictures: readonly PictureJob[], digests: PictureDigests): readonly (readonly PictureJob[])[] {
  const groups = new Map<string, readonly PictureJob[]>();
  for (const job of pictures) {
    const key = digests[job.from] ?? `file:${job.from}`;
    groups.set(key, [...(groups.get(key) ?? []), job]);
  }
  return [...groups.values()].map((group) => [...group].sort(byPath));
}

/** The one picture a group is written as: in the folder its pictures share, else in the collection's. */
function keptJob(group: readonly [PictureJob, ...PictureJob[]], folder: string, file: string): PictureJob {
  const [first] = group;
  for (const job of group) {
    const differs = job.sourceWidth !== null && first.sourceWidth !== null && (job.sourceWidth !== first.sourceWidth || job.sourceHeight !== first.sourceHeight);
    if (differs) refuse(file, "collection.images", `${first.from} and ${job.from} hold the same picture, but collected.json records ${size(first)} and ${size(job)} px`);
  }
  if (new Set(group.map((job) => folderOf(job.to))).size === 1) return first;
  return group.find((job) => folderOf(job.to) === folder) ?? { ...first, to: `${folder}/${nameOf(first.to)}` };
}

/** The value with every string that is a moved path replaced by the path that holds its picture. */
function renamed<T>(value: T, moved: ReadonlyMap<string, string>): T {
  if (typeof value === "string") return (moved.get(value) ?? value) as T;
  if (Array.isArray(value)) return value.map((item: unknown) => renamed(item, moved)) as T;
  if (value !== null && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, renamed(item, moved)])) as T;
  return value;
}

/** The digest with each picture written once, the records naming the files kept, and the paths it no longer writes. */
export function sharePictures(digest: Digest, digests: PictureDigests, file: string): SharedDigest {
  const folder = `/media/${digest.brand.slug}/${collectionShort(digest.brand.slug, digest.collection.slug)}`;
  const kept: PictureJob[] = [];
  const moved = new Map<string, string>();
  for (const group of groupsOf(digest.pictures, digests)) {
    const [first, ...rest] = group;
    if (first === undefined) continue;
    const job = keptJob([first, ...rest], folder, file);
    const taken = kept.find((other) => other.to === job.to) ?? digest.pictures.find((other) => other.to === job.to && !group.includes(other));
    if (taken !== undefined) refuse(file, "collection.images", `${job.to} would hold both ${taken.from} and ${job.from}, which are different pictures; give one of the collected files another name`);
    kept.push(job);
    for (const other of group) if (other.to !== job.to) moved.set(other.to, job.to);
  }
  return {
    collection: renamed(digest.collection, moved),
    brand: renamed(digest.brand, moved),
    products: digest.products.map((product) => renamed(product, moved)),
    pictures: [...kept].sort(byPath),
    shared: Object.fromEntries([...moved].sort(([a], [b]) => a.localeCompare(b))),
  };
}

/**
 * The folders a digest writes its pictures to, and so tidies on a rerun: the collection's, each of its products' (whose
 * pictures may all be shared now), and any other a planned picture names; in path order.
 */
export function pictureFolders(digest: Digest): readonly string[] {
  const collection = `/media/${digest.brand.slug}/${collectionShort(digest.brand.slug, digest.collection.slug)}`;
  const products = digest.products.map((product) => `/media/${digest.brand.slug}/${product.slug}`);
  return [...new Set([collection, ...products, ...digest.pictures.map((job) => folderOf(job.to))])].sort();
}
