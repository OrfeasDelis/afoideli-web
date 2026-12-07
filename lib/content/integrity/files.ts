// Integrity rule 4: a non-null src, swatch or download file exists under public/; an ImageRef's
// width and height match the file; a download with status available has a file and a size (the file's size), and
// one with status request has neither. The rule reads public/ through PublicFiles, so it stays pure: the site reads it
// through the picture list (sources/media-manifest.ts), which holds every file of public/media without the files being
// on the server's disk; sources/files.ts reads it on disk (the agent API's own store); tests read it in memory.
// Source.file names a source document, which need not be published, so it is not checked here.
import { problem } from "../problems.ts";
import type { PathSegment, Problem } from "../problems.ts";
import type { RecordEntry } from "./records.ts";
import { isDownload, isImageRef, isMaterialImage, isOption, walk } from "./walk.ts";

export interface PublicFiles {
  /** Where a file is looked for, as a missing file's message says it: "under public/" when it is not given. */
  readonly place?: string;
  /** The size in bytes of the file at a public path such as /media/x.webp, or null when public/ has no such file. */
  size(path: string): number | null;
  /** The pixel size of an image file this check can read (PNG, JPEG, WebP, GIF, AVIF), or null. */
  dimensions(path: string): { readonly width: number; readonly height: number } | null;
}

export const NO_PUBLIC_FILES: PublicFiles = { size: () => null, dimensions: () => null };

const READABLE = "PNG, JPEG, WebP, GIF or AVIF";

function missing(file: string, path: readonly PathSegment[], publicPath: string, files: PublicFiles): Problem {
  return problem(file, path, "rule-4", `${publicPath} is not a file ${files.place ?? "under public/"}`);
}

function checkImage(file: string, path: readonly PathSegment[], image: { src: string | null; width: number | null; height: number | null }, files: PublicFiles): Problem[] {
  if (image.src === null) return [];
  if (files.size(image.src) === null) return [missing(file, [...path, "src"], image.src, files)];
  const actual = files.dimensions(image.src);
  if (actual === null) return [problem(file, [...path, "src"], "rule-4", `${image.src} is not an image this check can read (${READABLE})`)];
  return (["width", "height"] as const).flatMap((key) =>
    image[key] === actual[key]
      ? []
      : [problem(file, [...path, key], "rule-4", `${String(image[key])} recorded, but the file is ${actual[key]} pixels ${key === "width" ? "wide" : "high"}`)],
  );
}

/** A swatch that is not a path is the swatch gate's problem (a colour value), not a missing file. */
function checkPath(file: string, path: readonly PathSegment[], publicPath: string | null, files: PublicFiles): Problem[] {
  if (publicPath === null || !publicPath.startsWith("/")) return [];
  return files.size(publicPath) === null ? [missing(file, path, publicPath, files)] : [];
}

function checkDownload(file: string, path: readonly PathSegment[], download: { status: string; file: string | null; sizeBytes: number | null }, files: PublicFiles): Problem[] {
  if (download.status === "request") {
    return [
      ...(download.file === null ? [] : [problem(file, [...path, "file"], "rule-4", "a request-only download has no file")]),
      ...(download.sizeBytes === null ? [] : [problem(file, [...path, "sizeBytes"], "rule-4", "a request-only download has no size")]),
    ];
  }
  const absent = [
    ...(download.file === null ? [problem(file, [...path, "file"], "rule-4", "an available download has a file under public/")] : []),
    ...(download.sizeBytes === null ? [problem(file, [...path, "sizeBytes"], "rule-4", "an available download states its size in bytes")] : []),
  ];
  if (download.file === null) return absent;
  const size = files.size(download.file);
  if (size === null) return [...absent, missing(file, [...path, "file"], download.file, files)];
  if (download.sizeBytes !== null && download.sizeBytes !== size) {
    return [...absent, problem(file, [...path, "sizeBytes"], "rule-4", `${download.sizeBytes} recorded, but the file has ${size} bytes`)];
  }
  return absent;
}

export function checkFiles(entries: readonly RecordEntry[], files: PublicFiles): Problem[] {
  return entries.flatMap((entry) =>
    [...walk(entry.data)].flatMap(({ path, value }) => {
      if (isImageRef(value)) return checkImage(entry.file, path, value, files);
      if (isMaterialImage(value)) {
        return [...checkPath(entry.file, [...path, "src"], value.src, files), ...checkPath(entry.file, [...path, "swatch"], value.swatch, files)];
      }
      if (isOption(value)) return checkPath(entry.file, [...path, "swatch"], value.swatch, files);
      if (isDownload(value)) return checkDownload(entry.file, path, value, files);
      return [];
    }),
  );
}
