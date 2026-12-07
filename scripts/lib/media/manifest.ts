// The picture list made from what is on disk (lib/content/sources/media-manifest.ts holds its format and what the site
// reads of it): every file under public/media with its size, pixel size and SHA-256, and the rights the records'
// pictures give it, read from content/. npm run media:manifest writes it; its --check and npm run content:check compare
// it with the disk and the records, so that the list git keeps is never a guess. The files are read whole, one at a
// time, with the same header reader as integrity rule 4 (lib/content/sources/image-size.ts).
//
// Left out of the list: hidden files and folders (a dot first, as the agent API's half-written files and .DS_Store), and
// files of another kind than the site's pictures and documents (Thumbs.db, desktop.ini), which no record can name and no
// page serves; each is named in the report. A file whose name the site cannot serve (anything but letters, digits, dot,
// underscore and hyphen) stops the list, naming it.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { walk, isImageRef } from "../../../lib/content/integrity/walk.ts";
import { imageSize } from "../../../lib/content/sources/image-size.ts";
import type { ContentFiles } from "../../../lib/content/sources/load.ts";
import { InvalidJson } from "../../../lib/content/sources/load.ts";
import {
  byCodeUnits,
  isMediaPath,
  MEDIA_PREFIX,
  sortedRights,
  type ManifestEntry,
  type ManifestRights,
  type MediaManifest,
} from "../../../lib/content/sources/media-manifest.ts";
import type { ImageRights } from "../../../lib/content/constants.ts";

/** The kinds of file the list holds: the site's photographs and the documents the agent API takes. */
export const LISTED_EXTENSIONS: ReadonlySet<string> = new Set(["jpg", "jpeg", "png", "webp", "avif", "gif", "pdf"]);

/** A file of public/media as read from disk: everything of its entry but the rights. */
export type ScannedFile = Omit<ManifestEntry, "rights">;

export interface MediaScan {
  readonly files: readonly ScannedFile[];
  /** Files left out of the list, by their address: hidden, or of another kind. */
  readonly leftOut: readonly string[];
}

/** The list cannot be made: a file under public/media has a name the site cannot serve. */
export class MediaScanError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaScanError";
  }
}

const extensionOf = (name: string): string => (name.includes(".") ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "");

/** A file's address under /media/, from its place in the folder. */
const addressIn = (folder: string, file: string): string => `${MEDIA_PREFIX}${relative(folder, file).split(sep).join("/")}`;

/** Whether an address is the list's kind of file: not hidden (no segment begins with a dot), and a picture or a document. */
const isListedKind = (path: string): boolean => !path.slice(1).split("/").some((segment) => segment.startsWith(".")) && LISTED_EXTENSIONS.has(extensionOf(path));

/**
 * Whether the pictures are on this disk: public/media holds at least one file of the list's kinds. A folder that is
 * missing, or that holds none (the agent API's store makes an empty one as it starts, in a checkout that has no
 * pictures), is no copy of the pictures: the files are not compared with the list, and no list is made from it.
 */
export function hasMediaFolder(publicDir: string): boolean {
  const folder = join(publicDir, "media");
  if (!existsSync(folder) || !statSync(folder).isDirectory()) return false;
  return readdirSync(folder, { recursive: true, withFileTypes: true }).some((entry) => entry.isFile() && isListedKind(addressIn(folder, join(entry.parentPath, entry.name))));
}

/** One file's size, pixel size and SHA-256, read whole. */
export function scanFile(file: string, path: string): ScannedFile {
  const bytes = readFileSync(file);
  const pixels = imageSize(bytes);
  return {
    path,
    bytes: bytes.length,
    width: pixels?.width ?? null,
    height: pixels?.height ?? null,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}

/** Every file under public/media that the list holds, in the list's order, and what it leaves out. */
export function scanMediaFolder(publicDir: string): MediaScan {
  const folder = join(publicDir, "media");
  const entries = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  const listed: { readonly file: string; readonly path: string }[] = [];
  const leftOut: string[] = [];
  const unservable: string[] = [];
  for (const entry of entries) {
    const file = join(entry.parentPath, entry.name);
    const path = addressIn(folder, file);
    if (!isListedKind(path)) leftOut.push(path);
    else if (!isMediaPath(path)) unservable.push(path);
    else listed.push({ file, path });
  }
  if (unservable.length > 0) {
    throw new MediaScanError(
      `${unservable.length} file(s) under public/media have a name the site cannot serve (letters, digits, dot, underscore and hyphen only): ${unservable.sort(byCodeUnits).join(", ")}`,
    );
  }
  const files = listed.sort((a, b) => byCodeUnits(a.path, b.path)).map(({ file, path }) => scanFile(file, path));
  return { files, leftOut: leftOut.sort(byCodeUnits) };
}

/**
 * The rights each picture of the records gives the file it names, by address: every ImageRef with a src under /media/,
 * in any record, its status and its source. A swatch or a close-up carries no rights of its own and adds none.
 */
export function recordRights(files: ContentFiles): ReadonlyMap<string, readonly ManifestRights[]> {
  const found = new Map<string, ManifestRights[]>();
  for (const value of Object.values(files)) {
    if (value === null || value instanceof InvalidJson) continue;
    for (const node of walk(value)) {
      if (!isImageRef(node.value)) continue;
      const image = node.value as { readonly src: string | null; readonly rights: string; readonly rightsSource?: unknown };
      if (image.src === null || !image.src.startsWith(MEDIA_PREFIX)) continue;
      const pair: ManifestRights = { status: image.rights as ImageRights, source: typeof image.rightsSource === "string" ? image.rightsSource : null };
      found.set(image.src, [...(found.get(image.src) ?? []), pair]);
    }
  }
  return new Map([...found.entries()].map(([path, pairs]) => [path, sortedRights(pairs)]));
}

/**
 * Every address under /media/ that a record names, in any field (a picture, a swatch, a close-up, a document): the files
 * the list must hold for integrity rule 4 to pass.
 */
export function recordPictures(files: ContentFiles): ReadonlySet<string> {
  const found = new Set<string>();
  for (const value of Object.values(files)) {
    if (value === null || value instanceof InvalidJson) continue;
    for (const node of walk(value)) if (typeof node.value === "string" && node.value.startsWith(MEDIA_PREFIX)) found.add(node.value);
  }
  return found;
}

/** The list of the scanned files with the records' rights. */
export function buildMediaManifest(files: readonly ScannedFile[], rights: ReadonlyMap<string, readonly ManifestRights[]>): MediaManifest {
  return { files: files.map((file) => ({ ...file, rights: rights.get(file.path) ?? [] })) };
}

const rightsText = (rights: readonly ManifestRights[]): string =>
  rights.length === 0 ? "none" : rights.map((pair) => (pair.source === null ? pair.status : `${pair.status} (${pair.source})`)).join("; ");

const pixelsText = (entry: ScannedFile): string => (entry.width === null ? "no pixel size" : `${entry.width}×${entry.height} px`);

/**
 * How the list git keeps differs from the one the disk and the records give, one line per difference, in address
 * order; none when they agree. `filesOnDisk` false compares the rights alone: the pictures are not on this disk, so the
 * files themselves cannot be compared.
 */
export function compareMediaManifests(kept: MediaManifest, made: MediaManifest, filesOnDisk: boolean): readonly string[] {
  const keptByPath = new Map(kept.files.map((entry) => [entry.path, entry]));
  const madeByPath = new Map(made.files.map((entry) => [entry.path, entry]));
  const lines: string[] = [];
  for (const path of [...new Set([...keptByPath.keys(), ...madeByPath.keys()])].sort(byCodeUnits)) {
    const listed = keptByPath.get(path);
    const actual = madeByPath.get(path);
    if (filesOnDisk && listed === undefined) {
      lines.push(`${path}: on disk, not in the list`);
      continue;
    }
    if (filesOnDisk && actual === undefined) {
      lines.push(`${path}: in the list, not on disk`);
      continue;
    }
    if (listed === undefined || actual === undefined) continue;
    if (filesOnDisk && listed.bytes !== actual.bytes) lines.push(`${path}: the list says ${listed.bytes} bytes, the file has ${actual.bytes}`);
    if (filesOnDisk && (listed.width !== actual.width || listed.height !== actual.height)) lines.push(`${path}: the list says ${pixelsText(listed)}, the file is ${pixelsText(actual)}`);
    if (filesOnDisk && listed.sha256 !== actual.sha256) lines.push(`${path}: the file's SHA-256 is not the list's`);
    if (rightsText(listed.rights) !== rightsText(actual.rights)) lines.push(`${path}: the list gives the rights ${rightsText(listed.rights)}, the records ${rightsText(actual.rights)}`);
  }
  return lines;
}

/** The list as the disk and the records give it, for the rights alone when the pictures are not on this disk. */
export function currentMediaManifest(publicDir: string, files: ContentFiles, kept: MediaManifest): { readonly manifest: MediaManifest; readonly filesOnDisk: boolean; readonly leftOut: readonly string[] } {
  const rights = recordRights(files);
  if (!hasMediaFolder(publicDir)) {
    return { manifest: { files: kept.files.map((entry) => ({ ...entry, rights: rights.get(entry.path) ?? [] })) }, filesOnDisk: false, leftOut: [] };
  }
  const scan = scanMediaFolder(publicDir);
  return { manifest: buildMediaManifest(scan.files, rights), filesOnDisk: true, leftOut: scan.leftOut };
}

/** The list's size, for the reports: its files and their bytes. */
export function manifestTotals(manifest: MediaManifest): { readonly files: number; readonly bytes: number } {
  return { files: manifest.files.length, bytes: manifest.files.reduce((sum, entry) => sum + entry.bytes, 0) };
}
