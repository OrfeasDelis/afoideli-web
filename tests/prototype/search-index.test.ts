// The header's search index (round 18): the demo dataset's entries that have a page, and every record the content layer
// serves, so that a product, collection or brand an importer or the agent API writes can be found. Before, the index
// was the demo dataset's alone, and none of the product records could be found by search.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import type { SearchEntry } from "@/components/ds/Search/search-index";
import { mergeSearchIndex, siteSearchIndex } from "@/components/prototype/search-index";

const entry = (kind: SearchEntry["kind"], name: string, href: string, extra = ""): SearchEntry => ({ kind, name, meta: "", href, image: null, extra });

describe("mergeSearchIndex", () => {
  it("keeps the kinds together, collections then products then brands, the demo's entries first in each", () => {
    const merged = mergeSearchIndex(
      [entry("collection", "Pierre Vive", "/collections/pierre-vive"), entry("product", "Flow", "/products/flow"), entry("brand", "Florim", "/brands/florim")],
      [entry("brand", "Fantini", "/brands/fantini"), entry("collection", "Nostromo", "/collections/fantini-nostromo"), entry("product", "24028436", "/products/fantini-nostromo-24028436")],
    );

    expect(merged.map((item) => item.name)).toEqual(["Pierre Vive", "Nostromo", "Flow", "24028436", "Florim", "Fantini"]);
  });

  it("lets a record stand for the demo entry of the same kind and name: the record's page is the canonical one", () => {
    const merged = mergeSearchIndex([entry("collection", "Kore", "/collections/kore")], [entry("collection", "Kore", "/collections/kronos-kore")]);

    expect(merged.map((item) => item.href)).toEqual(["/collections/kronos-kore"]);
  });

  it("lists an address once", () => {
    const merged = mergeSearchIndex([entry("brand", "Kronos", "/brands/kronos")], [entry("brand", "Kronos S.p.A.", "/brands/kronos")]);

    expect(merged).toHaveLength(1);
  });

  it("leaves a placeholder record out, and never matches on a placeholder sentence", () => {
    const merged = mergeSearchIndex(
      [],
      [entry("brand", "[PLACEHOLDER] Brand A", "/brands/brand-a"), entry("product", "24028436", "/products/fantini-nostromo-24028436", "Nostromo [PLACEHOLDER] Περιγραφή προϊόντος")],
    );

    expect(merged.map((item) => item.name)).toEqual(["24028436"]);
    expect(merged[0]?.extra).toBe("Nostromo");
  });
});

describe("the site's search index", () => {
  it("finds the product, collection and brand records beside the demo's entries", async () => {
    const index = await siteSearchIndex();
    const hrefOf = (kind: SearchEntry["kind"], name: string): readonly string[] => index.filter((item) => item.kind === kind && item.name === name).map((item) => item.href);

    expect(hrefOf("product", "24028436")).toEqual(["/products/fantini-nostromo-24028436"]);
    expect(hrefOf("collection", "Octo X")).toEqual(["/collections/zucchetti-octo-x"]);
    expect(hrefOf("collection", "Kore")).toEqual(["/collections/kronos-kore"]);
    expect(hrefOf("brand", "Zucchetti")).toEqual(["/brands/zucchetti"]);
    expect(hrefOf("collection", "Pierre Vive")).toEqual(["/collections/pierre-vive"]);
    expect(index.some((item) => item.name.includes("[PLACEHOLDER]") || item.extra.includes("[PLACEHOLDER]"))).toBe(false);
    expect(new Set(index.map((item) => item.href)).size).toBe(index.length);
    expect(index.every((item) => item.href !== "/soon" && item.href !== "#")).toBe(true);
  });
});
