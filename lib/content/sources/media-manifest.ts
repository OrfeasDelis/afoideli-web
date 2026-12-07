// The picture list, generated/media-manifest.json: every file under public/media, by the address the records name it
// by, with its size in bytes, its pixel size, its SHA-256 and the rights the records give it. npm run media:manifest
// writes it from the files on disk and the records (scripts/lib/media/manifest.ts), and git keeps it; the files
// themselves need not be on the server's disk: on Vercel they are in the Blob store (MEDIA_BASE_URL), and a checkout
// without public/media builds and serves the same pages. Integrity rule 4 reads public/ through the list
// (mediaManifestFiles), in every stage, at build time and at request time: a record naming a file the list does not
// hold, or stating another pixel or byte size than the list's, fails as it failed when the check read the files.
// npm run content:check holds the list to public/media wherever the folder is on disk, and to the records' rights.
//
// The format is the one formatMediaManifest writes, so that writing an unchanged list changes no byte: an object with
// a fixed `about` sentence and `files`, one entry per line, sorted by address in code-unit order, each entry's keys in a
// fixed order. One line per picture keeps a git diff to the pictures an import adds or removes.
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { IMAGE_RIGHTS } from "../constants.ts";
import type { ImageRights } from "../constants.ts";
import type { PublicFiles } from "../integrity/files.ts";

/** Where the list lies, from the project's root. */
export const MEDIA_MANIFEST_PATH = "generated/media-manifest.json";

/** The folder of public/ the list holds, as the records' addresses begin. */
export const MEDIA_PREFIX = "/media/";

/** What the list says of itself, the first key of the file. */
export const MEDIA_MANIFEST_ABOUT =
  "Every file under public/media: its address, its size in bytes, its pixel size, its SHA-256 and the rights the records give it. " +
  "Written by npm run media:manifest from the files and the records; never edited by hand.";

/** The rights one or more records give a file: a status and who cleared it (null where the status names no one). */
export interface ManifestRights {
  readonly status: ImageRights;
  readonly source: string | null;
}

export interface ManifestEntry {
  /** The file's address, as the records name it: "/media/kronos/kronos-kore/kore-p4-1.webp". */
  readonly path: string;
  readonly bytes: number;
  /** The pixel size its header declares; null for a file that is no image this check reads (a PDF). */
  readonly width: number | null;
  readonly height: number | null;
  /** Lowercase hexadecimal. */
  readonly sha256: string;
  /**
   * The rights the records' pictures that name the file give it, each pair once, sorted; empty where only a swatch or a
   * close-up names it, whose record carries no rights.
   */
  readonly rights: readonly ManifestRights[];
}

export interface MediaManifest {
  readonly files: readonly ManifestEntry[];
}

/** The list is missing or does not read as one: the site cannot check a picture, and fails closed. */
export class MediaManifestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaManifestError";
  }
}

/** A name of a folder or a file under public/media: letters, digits, dot, underscore and hyphen; no dot segment. */
const SEGMENT = /^[A-Za-z0-9._-]+$/u;

/** Whether an address names a file under public/media, each segment a plain name. */
export function isMediaPath(path: string): boolean {
  if (!path.startsWith(MEDIA_PREFIX)) return false;
  const segments = path.slice(MEDIA_PREFIX.length).split("/");
  return segments.every((segment) => SEGMENT.test(segment) && segment !== "." && segment !== "..");
}

const PixelSize = z.number().int().positive().nullable();

const RightsSchema = z.strictObject({ status: z.enum(IMAGE_RIGHTS), source: z.string().min(1).nullable() });

const EntrySchema = z
  .strictObject({
    path: z.string().refine(isMediaPath, { error: "must be an address under /media/, each segment a plain name" }),
    bytes: z.number().int().nonnegative(),
    width: PixelSize,
    height: PixelSize,
    sha256: z.string().regex(/^[0-9a-f]{64}$/u, { error: "must be 64 lowercase hexadecimal digits" }),
    rights: z.array(RightsSchema),
  })
  .refine((entry) => (entry.width === null) === (entry.height === null), { error: "width and height are both numbers, or both null" });

const ManifestSchema = z.strictObject({ about: z.string(), files: z.array(EntrySchema) });

/** Code-unit order, the same on every machine and in every locale. */
export function byCodeUnits(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function rightsKey(rights: ManifestRights): string {
  return `${rights.status}\u0000${rights.source ?? ""}`;
}

/** Rights pairs each once, in the order the list keeps them. */
export function sortedRights(rights: readonly ManifestRights[]): ManifestRights[] {
  const unique = new Map(rights.map((pair) => [rightsKey(pair), pair]));
  return [...unique.entries()].sort(([a], [b]) => byCodeUnits(a, b)).map(([, pair]) => ({ status: pair.status, source: pair.source }));
}

/** The list as read: its files sorted by address and each address once, every pair of rights once and in order. */
export function parseMediaManifest(text: string, file: string = MEDIA_MANIFEST_PATH): MediaManifest {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^﻿/u, ""));
  } catch (error) {
    // JSON.parse throws a SyntaxError, whose message says where the text stops being JSON.
    throw new MediaManifestError(`${file} is not valid JSON (${(error as SyntaxError).message}): write it again with npm run media:manifest`);
  }
  const parsed = ManifestSchema.safeParse(data);
  if (!parsed.success) {
    const issues = parsed.error.issues.slice(0, 5).map((issue) => `${issue.path.join(".") || "(the file)"}: ${issue.message}`);
    throw new MediaManifestError(`${file} is not a picture list (${issues.join("; ")}): write it again with npm run media:manifest`);
  }
  const files = parsed.data.files;
  files.reduce<string | null>((before, entry) => {
    if (before !== null && byCodeUnits(before, entry.path) >= 0) {
      throw new MediaManifestError(`${file}: ${entry.path} is out of order or listed twice: write it again with npm run media:manifest`);
    }
    return entry.path;
  }, null);
  for (const entry of files) {
    const sorted = sortedRights(entry.rights);
    if (sorted.length !== entry.rights.length || sorted.some((pair, i) => rightsKey(pair) !== rightsKey(entry.rights[i] as ManifestRights))) {
      throw new MediaManifestError(`${file}: the rights of ${entry.path} are out of order or listed twice: write it again with npm run media:manifest`);
    }
  }
  return { files };
}

/** Reads the list from disk; a missing or unreadable list is a MediaManifestError that says how to make it. */
export async function readMediaManifest(file: string): Promise<MediaManifest> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch (error) {
    const missing = typeof error === "object" && error !== null && (error as { code?: unknown }).code === "ENOENT";
    throw new MediaManifestError(missing ? `no picture list at ${file}: make it with npm run media:manifest` : `the picture list at ${file} cannot be read (${String(error)})`);
  }
  return parseMediaManifest(text, file);
}

/** One entry as the list writes it: its keys always in this order. */
function entryLine(entry: ManifestEntry): string {
  return JSON.stringify({
    path: entry.path,
    bytes: entry.bytes,
    width: entry.width,
    height: entry.height,
    sha256: entry.sha256,
    rights: entry.rights.map((pair) => ({ status: pair.status, source: pair.source })),
  });
}

/** The list's text: deterministic, so that the same files and records always give the same bytes. */
export function formatMediaManifest(manifest: MediaManifest): string {
  const files = [...manifest.files].sort((a, b) => byCodeUnits(a.path, b.path));
  const lines = files.map((entry, i) => `    ${entryLine({ ...entry, rights: sortedRights(entry.rights) })}${i < files.length - 1 ? "," : ""}`);
  const list = files.length === 0 ? "[]" : `[\n${lines.join("\n")}\n  ]`;
  return `{\n  "about": ${JSON.stringify(MEDIA_MANIFEST_ABOUT)},\n  "files": ${list}\n}\n`;
}

/** Where a missing file is looked for, as rule 4's message says it. */
export const MEDIA_MANIFEST_PLACE = `in the picture list (${MEDIA_MANIFEST_PATH})`;

/**
 * public/ as integrity rule 4 reads it through the list: a file's size and pixel size are the list's, and a file the
 * list does not hold is no file, whatever the server's disk holds.
 */
export function mediaManifestFiles(manifest: MediaManifest): PublicFiles {
  const byPath = new Map(manifest.files.map((entry) => [entry.path, entry]));
  return {
    place: MEDIA_MANIFEST_PLACE,
    size: (path) => byPath.get(path)?.bytes ?? null,
    dimensions: (path) => {
      const entry = byPath.get(path);
      return entry === undefined || entry.width === null || entry.height === null ? null : { width: entry.width, height: entry.height };
    },
  };
}
