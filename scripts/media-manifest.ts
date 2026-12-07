// npm run media:manifest: writes the picture list, generated/media-manifest.json (lib/content/sources/media-manifest.ts),
// from the files under public/media and the rights the records in content/ give them. Run it after every digest or
// any other change to public/media, then commit the list with the records: integrity rule 4 reads the list, never
// public/, so a picture it does not hold fails npm run content:check and every page, wherever the site runs. Writing an
// unchanged list changes no byte.
//
// With --check it writes nothing: it compares the list with the files and the records and exits 1 on any difference,
// naming each. Where public/media is not on this disk (a fresh clone; Vercel), it can compare the rights alone, and
// says so; it never fails for the files' absence.
//
// Usage: node scripts/media-manifest.ts [--check]        npm run media:manifest [-- --check]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { readContentDir } from "../lib/content/sources/files.ts";
import { formatMediaManifest, MEDIA_MANIFEST_PATH, MediaManifestError, readMediaManifest } from "../lib/content/sources/media-manifest.ts";
import {
  buildMediaManifest,
  compareMediaManifests,
  currentMediaManifest,
  hasMediaFolder,
  manifestTotals,
  MediaScanError,
  recordRights,
  scanMediaFolder,
} from "./lib/media/manifest.ts";

export const ROOT = join(import.meta.dirname, "..");

const USAGE = "usage: node scripts/media-manifest.ts [--check]   (npm run media:manifest [-- --check])";

export interface Folders {
  readonly contentDir: string;
  readonly publicDir: string;
  readonly manifestFile: string;
}

export const PROJECT: Folders = {
  contentDir: join(ROOT, "content"),
  publicDir: join(ROOT, "public"),
  manifestFile: join(ROOT, MEDIA_MANIFEST_PATH),
};

const count = (n: number): string => n.toLocaleString("en-US");

function leftOutLine(leftOut: readonly string[]): string[] {
  return leftOut.length === 0 ? [] : [`  left out, not a picture or a document of the site: ${leftOut.join(", ")}`];
}

/** Writes the list from the disk and the records; returns the lines to print. */
export async function writeManifest(folders: Folders = PROJECT): Promise<{ readonly code: number; readonly lines: readonly string[] }> {
  if (!hasMediaFolder(folders.publicDir)) {
    return { code: 1, lines: [`media:manifest: no public/media folder at ${folders.publicDir}: the list is made from the pictures on this disk`] };
  }
  const scan = scanMediaFolder(folders.publicDir);
  const manifest = buildMediaManifest(scan.files, recordRights(await readContentDir(folders.contentDir)));
  const text = formatMediaManifest(manifest);
  let before: string | null = null;
  try {
    before = readFileSync(folders.manifestFile, "utf8");
  } catch {
    before = null;
  }
  const totals = manifestTotals(manifest);
  if (before === text) {
    return { code: 0, lines: [`media:manifest: ${count(totals.files)} files, ${count(totals.bytes)} bytes: ${MEDIA_MANIFEST_PATH} unchanged`, ...leftOutLine(scan.leftOut)] };
  }
  mkdirSync(dirname(folders.manifestFile), { recursive: true });
  writeFileSync(folders.manifestFile, text, "utf8");
  return {
    code: 0,
    lines: [`media:manifest: ${count(totals.files)} files, ${count(totals.bytes)} bytes: ${MEDIA_MANIFEST_PATH} written; commit it with the records`, ...leftOutLine(scan.leftOut)],
  };
}

/** Compares the list with the disk (where public/media is on it) and the records; returns the lines to print. */
export async function checkManifest(folders: Folders = PROJECT): Promise<{ readonly code: number; readonly lines: readonly string[] }> {
  const kept = await readMediaManifest(folders.manifestFile);
  const { manifest, filesOnDisk, leftOut } = currentMediaManifest(folders.publicDir, await readContentDir(folders.contentDir), kept);
  const differences = compareMediaManifests(kept, manifest, filesOnDisk);
  const totals = manifestTotals(kept);
  const scope = filesOnDisk ? "public/media and the records' rights" : "the records' rights; public/media is not on this disk, so the files were not compared";
  if (differences.length === 0) {
    return { code: 0, lines: [`media:manifest --check: the list (${count(totals.files)} files, ${count(totals.bytes)} bytes) matches ${scope}`, ...leftOutLine(leftOut)] };
  }
  return {
    code: 1,
    lines: [
      `media:manifest --check: the list and ${filesOnDisk ? "the disk or the records" : "the records"} disagree (${differences.length}); run npm run media:manifest and commit the list`,
      ...differences.map((line) => `  ${line}`),
      ...leftOutLine(leftOut),
    ],
  };
}

export async function main(argv: readonly string[] = process.argv.slice(2), folders: Folders = PROJECT): Promise<number> {
  const unknown = argv.filter((arg) => arg !== "--check");
  if (unknown.length > 0) {
    console.error(`media:manifest: unknown argument ${unknown.join(" ")}\n${USAGE}`);
    return 1;
  }
  try {
    const result = argv.includes("--check") ? await checkManifest(folders) : await writeManifest(folders);
    for (const line of result.lines) (result.code === 0 ? console.log : console.error)(line);
    return result.code;
  } catch (error) {
    if (error instanceof MediaManifestError || error instanceof MediaScanError) {
      console.error(`media:manifest: ${error.message}`);
      return 1;
    }
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
