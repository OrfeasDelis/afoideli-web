// The demo dataset's collections as the content layer's CollectionView (round 13, task B). Since round 17, wave 3 the demo
// serves no collection page: Pierre Vive and SensiTerre are their makers' records (kronos-pierre-vive, florim-sensiterre), as
// Kore, Giant and Crush were before them, and their old addresses lead there (collection-routing.test.tsx).
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { DEMO_COLLECTION_IDS, demoCollectionPage } from "@/components/prototype/demo-collection-view";

describe("demoCollectionPage", () => {
  it("serves no demo collection: every collection the demo had a page for is a record now", () => {
    expect(DEMO_COLLECTION_IDS).toEqual([]);
    for (const moved of ["pierre-vive", "sensiterre", "kore", "giant", "crush"]) expect(demoCollectionPage(moved, "el")).toBeNull();
    expect(demoCollectionPage("pierre-vive", "en")).toBeNull();
    expect(demoCollectionPage("no-such", "el")).toBeNull();
  });
});
