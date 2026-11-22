// Which collection records are kept by hand (the owner's answer to RD-04, round 17, wave 8): those no sidecar under
// scraping/ digests. Read from the files, never named: tests of the hand-kept records derive their subjects here.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface RecordFile {
  readonly file: string;
  readonly data: { readonly id: string; readonly slug: string; readonly collection?: string | null; readonly unknown?: readonly string[]; readonly sources: readonly { readonly file: string | null }[] };
}

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

const recordsIn = (folder: string): readonly RecordFile[] =>
  readdirSync(join("content", folder))
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => ({ file: join("content", folder, name), data: readJson(join("content", folder, name)) as RecordFile["data"] }));

/** The slug each sidecar of scraping/<BRAND>/<COLLECTION>/data gives its record. */
export function sidecarSlugs(): ReadonlySet<string> {
  const folders = readdirSync("scraping", { withFileTypes: true })
    .filter((brand) => brand.isDirectory())
    .flatMap((brand) => readdirSync(join("scraping", brand.name), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => join("scraping", brand.name, entry.name, "data")));
  return new Set(
    folders.filter((data) => existsSync(data)).flatMap((data) => readdirSync(data).filter((name) => /^site(\.[a-z0-9-]+)?\.json$/.test(name)).map((name) => (readJson(join(data, name)) as { slug: string }).slug)),
  );
}

export const collectionRecords = (): readonly RecordFile[] => recordsIn("collections");
export const productRecords = (): readonly RecordFile[] => recordsIn("products");

/** The collection records no sidecar produces. */
export function handKeptCollections(): readonly RecordFile[] {
  const digested = sidecarSlugs();
  return collectionRecords().filter((record) => !digested.has(record.data.slug));
}

/** A collection's record and its products' records. */
export function recordsOf(collection: RecordFile): readonly RecordFile[] {
  return [collection, ...productRecords().filter((product) => product.data.collection === collection.data.id)];
}

/** The collector's folder a record's sources name, scraping/<BRAND>/<COLLECTION>; null when they name none. */
export function collectorFolder(record: RecordFile): string | null {
  const folders = new Set(record.data.sources.flatMap((source) => (source.file?.startsWith("scraping/") ? [source.file.split("/").slice(0, 3).join("/")] : [])));
  return folders.size === 1 ? ([...folders][0] ?? null) : null;
}
