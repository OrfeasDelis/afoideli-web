// Each picture once: a digested collection's records name one file for one picture, however many of them show it
// (scripts/lib/digest/share.ts), since each copy takes room of its own and an entry of its own in the image optimizer's
// cache. The collections kept by hand are not digested, and keep the files their records name; a picture two
// collections show is written by each digest, in its own folder.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectionRecords, recordsOf, sidecarSlugs } from "./hand-kept.ts";

/** Every picture path a value names. */
function paths(value: unknown): readonly string[] {
  if (typeof value === "string") return value.startsWith("/media/") ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(paths);
  if (value !== null && typeof value === "object") return Object.values(value).flatMap(paths);
  return [];
}

const bytesOf = (path: string): string => createHash("sha256").update(readFileSync(join("public", path))).digest("hex");

const digested = collectionRecords().filter((record) => sidecarSlugs().has(record.data.slug));

describe("a digested collection's pictures", () => {
  it("are some", () => {
    expect(digested.length).toBeGreaterThan(0);
  });

  it.each(digested.map((record) => [record.data.slug, record] as const))("of %s are each held by one file", (_slug, collection) => {
    const named = [...new Set(recordsOf(collection).flatMap((record) => paths(record.data)))].sort();
    const byBytes = new Map<string, readonly string[]>();
    for (const path of named) byBytes.set(bytesOf(path), [...(byBytes.get(bytesOf(path)) ?? []), path]);

    expect([...byBytes.values()].filter((group) => group.length > 1)).toEqual([]);
  });
});
