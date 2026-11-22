// The collections no sidecar under scraping/ digests are kept by hand until they are collected again (the owner's answer
// to RD-04, round 17, wave 8). Each says so in its unknown list, which no page shows, so that whoever opens the record
// knows that no script rewrites it; a digested collection does not say so.
import { describe, expect, it } from "vitest";
import { collectionRecords, handKeptCollections, sidecarSlugs } from "./hand-kept.ts";

const KEPT_BY_HAND = "Kept by hand until the collection is collected again";
const says = (unknown: readonly string[] | undefined): boolean => (unknown ?? []).some((line) => line.startsWith(KEPT_BY_HAND));

describe("a collection kept by hand", () => {
  it("is a collection record no sidecar produces, and the site has some", () => {
    const digested = sidecarSlugs();
    expect(handKeptCollections().length).toBeGreaterThan(0);
    for (const record of handKeptCollections()) expect(digested.has(record.data.slug)).toBe(false);
  });

  it.each(handKeptCollections().map((record) => [record.data.slug, record] as const))("%s says in its unknown list that it is kept by hand until collected again", (_slug, record) => {
    expect(says(record.data.unknown)).toBe(true);
  });

  it("is the only kind that says so", () => {
    const digested = sidecarSlugs();
    const saying = collectionRecords().filter((record) => says(record.data.unknown));
    expect(saying.filter((record) => digested.has(record.data.slug)).map((record) => record.data.slug)).toEqual([]);
  });
});
