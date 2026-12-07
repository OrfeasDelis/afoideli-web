// A picture store in memory, for the upload's tests: what scripts/lib/media/upload.ts asks of Vercel Blob (list, put,
// head, a read of a public address), with no network and no token. It lists in small pages, refuses to replace a file
// unless asked, as the store does, can be told to fail a call, and has no way to delete anything.
import { createHash } from "node:crypto";
import { contentTypeOf, StoreError, type BlobClient, type PutOptions } from "../../../scripts/lib/media/upload.ts";

export const BASE = "https://abc123.public.blob.vercel-storage.com";

export interface StoredFile {
  readonly bytes: Uint8Array;
  readonly contentType: string;
  readonly cacheControl: string;
  readonly etag: string;
}

export interface FakeStore {
  readonly files: Map<string, StoredFile>;
  readonly client: BlobClient;
  readonly calls: { list: number; put: number; head: number; download: number; puts: { pathname: string; options: PutOptions }[] };
  /** The next call of that kind throws this error, once. */
  failNext(kind: "list" | "put" | "head" | "download", error: Error): void;
  /** Every read of an address answers these bytes instead of the file's. */
  serveInstead(pathname: string, bytes: Uint8Array): void;
}

const etagOf = (bytes: Uint8Array): string => `"${createHash("md5").update(bytes).digest("hex")}"`;

export function fakeStore(initial: Readonly<Record<string, Uint8Array>> = {}, pageSize = 2): FakeStore {
  const files = new Map<string, StoredFile>(
    Object.entries(initial).map(([pathname, bytes]) => [pathname, { bytes, contentType: contentTypeOf(pathname) ?? "application/octet-stream", cacheControl: "public, max-age=31536000", etag: etagOf(bytes) }]),
  );
  const calls: FakeStore["calls"] = { list: 0, put: 0, head: 0, download: 0, puts: [] };
  const failures = new Map<string, Error>();
  const instead = new Map<string, Uint8Array>();
  const failing = (kind: string): void => {
    const error = failures.get(kind);
    if (error !== undefined) {
      failures.delete(kind);
      throw error;
    }
  };
  const client: BlobClient = {
    async list(cursor) {
      calls.list += 1;
      failing("list");
      const names = [...files.keys()].sort();
      const start = cursor === undefined ? 0 : Number(cursor);
      const page = names.slice(start, start + pageSize);
      const next = start + pageSize;
      return {
        blobs: page.map((pathname) => {
          const file = files.get(pathname) as StoredFile;
          return { pathname, size: file.bytes.length, url: `${BASE}/${pathname}`, etag: file.etag };
        }),
        hasMore: next < names.length,
        ...(next < names.length ? { cursor: String(next) } : {}),
      };
    },
    async put(pathname, body, options) {
      calls.put += 1;
      calls.puts.push({ pathname, options });
      failing("put");
      if (files.has(pathname) && !options.allowOverwrite) throw new StoreError("exists", "This blob already exists, use `allowOverwrite: true` if you want to overwrite it.");
      const bytes = new Uint8Array(body);
      files.set(pathname, { bytes, contentType: options.contentType, cacheControl: `public, max-age=${options.cacheControlMaxAge}`, etag: etagOf(bytes) });
      return { url: `${BASE}/${pathname}`, etag: etagOf(bytes) };
    },
    async head(pathname) {
      calls.head += 1;
      failing("head");
      const file = files.get(pathname);
      if (file === undefined) throw new StoreError("item", "The requested blob does not exist");
      return { size: file.bytes.length, contentType: file.contentType, url: `${BASE}/${pathname}`, etag: file.etag, cacheControl: file.cacheControl };
    },
    async download(url) {
      calls.download += 1;
      failing("download");
      const pathname = url.slice(BASE.length + 1);
      const file = files.get(pathname);
      if (file === undefined) throw new StoreError("item", "the store's address answered 404");
      return instead.get(pathname) ?? file.bytes;
    },
  };
  return {
    files,
    client,
    calls,
    failNext: (kind, error) => void failures.set(kind, error),
    serveInstead: (pathname, bytes) => void instead.set(pathname, bytes),
  };
}
