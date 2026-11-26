// The header's search index (components/pages/search-index.ts, composed in the page frame, components/pages/PageFrame.tsx):
// the demo dataset's entries that have a page, in the review stage only, first, then each record the content layer
// serves whose page none of them leads to, once, so that a product, collection or brand an importer or the agent API
// writes can be found. A placeholder sentence is blanked by the content layer at the production stage, and the review
// stage keeps the markers.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import type { SearchEntry } from "@/components/ui/Search/search-index";
import { demoSearchEntries } from "@/components/pages/demo-catalogue";
import { mergeSearchIndex } from "@/components/pages/search-index";
import { getSearchIndex } from "@/lib/content";

const entry = (kind: SearchEntry["kind"], name: string, href: string, extra = ""): SearchEntry => ({ kind, name, meta: "", href, image: null, extra });

describe("mergeSearchIndex", () => {
  it("lists an address once", () => {
    const merged = mergeSearchIndex([entry("brand", "Kronos", "/brands/kronos")], [entry("brand", "Kronos S.p.A.", "/brands/kronos")]);

    expect(merged).toHaveLength(1);
  });

  it("leaves a placeholder record out", () => {
    const merged = mergeSearchIndex(
      [],
      [entry("brand", "[PLACEHOLDER] Brand A", "/brands/brand-a"), entry("product", "24028436", "/products/fantini-nostromo-24028436", "Nostromo")],
    );

    expect(merged.map((item) => item.name)).toEqual(["24028436"]);
  });
});

describe("the site's search index", () => {
  it("finds the product, collection and brand records beside the demo's entries", async () => {
    // The header's index, as site-search.ts composes it for a Greek page.
    const index = mergeSearchIndex(demoSearchEntries("el"), await getSearchIndex("el"));
    const hrefOf = (kind: SearchEntry["kind"], name: string): readonly string[] => index.filter((item) => item.kind === kind && item.name === name).map((item) => item.href);

    expect(hrefOf("product", "24028436")).toEqual(["/products/fantini-nostromo-24028436"]);
    expect(hrefOf("collection", "Octo X")).toEqual(["/collections/zucchetti-octo-x"]);
    expect(hrefOf("collection", "Kore")).toEqual(["/collections/kronos-kore"]);
    expect(hrefOf("brand", "Zucchetti")).toEqual(["/brands/zucchetti"]);
    // Pierre Vive is its maker's record; the demo's retired page redirects to it.
    expect(hrefOf("collection", "Pierre Vive")).toEqual(["/collections/kronos-pierre-vive"]);
    expect(index.some((item) => item.name.includes("[PLACEHOLDER]") || item.extra.includes("[PLACEHOLDER]"))).toBe(false);
    expect(new Set(index.map((item) => item.href)).size).toBe(index.length);
    expect(index.every((item) => item.href !== "/soon" && item.href !== "#")).toBe(true);
  });
});
