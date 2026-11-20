// The four spaces (round 9, task 5): browse by space as well as by type. Pure data: every category id is a real one, every
// category sits in a space, the labels and order are the user's, and the collections of a space follow the data.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { siteTranslator } from "@/components/prototype/messages";
import { spaceCollectionRefs, spaceLabel, SPACES, type RecordCollectionRef } from "@/components/prototype/spaces";
import { NAV_CATEGORY_IDS, spaceHref } from "@/components/prototype/nav";

const space = (id: string) => {
  const found = SPACES.find((entry) => entry.id === id);
  if (found === undefined) throw new Error(`no space ${id}`);
  return found;
};

describe("the spaces", () => {
  it("are four, in the user's order, with their Greek labels and their English ones (round 17)", () => {
    const el = siteTranslator("el", "site.spaces");
    const en = siteTranslator("en", "site.spaces");
    expect(SPACES.map((entry) => [entry.id, spaceLabel(entry, el)])).toEqual([
      ["bathroom", "Μπάνιο"],
      ["kitchen", "Κουζίνα"],
      ["floors-walls", "Δάπεδα και τοίχοι"],
      ["outdoor", "Εξωτερικοί χώροι"],
    ]);
    expect(SPACES.map((entry) => spaceLabel(entry, en))).toEqual(["Bathroom", "Kitchen", "Floors and walls", "Outdoors"]);
  });

  it("name only categories of the one category list", () => {
    const known: readonly string[] = NAV_CATEGORY_IDS;
    for (const entry of SPACES) for (const id of entry.categoryIds) expect(known).toContain(id);
  });

  it("hold every category in at least one space (none fits nowhere)", () => {
    const placed = new Set(SPACES.flatMap((entry) => entry.categoryIds));
    expect(NAV_CATEGORY_IDS.filter((id) => !placed.has(id))).toEqual([]);
  });

  it("map the categories as the user approved", () => {
    expect(space("bathroom").categoryIds).toEqual(["sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "accessories"]);
    expect(space("kitchen").categoryIds).toEqual(["kitchens"]);
    expect(space("floors-walls").categoryIds).toEqual(["tiles", "terrazzo", "parquet"]);
    expect(space("outdoor").categoryIds).toEqual(["shading"]);
  });

  it("have an address under /spaces built by nav.ts", () => {
    expect(SPACES.map((entry) => spaceHref(entry.id, "el"))).toEqual(["/spaces/bathroom", "/spaces/kitchen", "/spaces/floors-walls", "/spaces/outdoor"]);
    expect(SPACES.map((entry) => spaceHref(entry.id, "en"))).toEqual(["/en/spaces/bathroom", "/en/spaces/kitchen", "/en/spaces/floors-walls", "/en/spaces/outdoor"]);
  });
});

describe("the collections of a space", () => {
  /** The collection records with the categories their records name, as CollectionCards.loadRecordCollectionRefs reads them. */
  const RECORDS: readonly RecordCollectionRef[] = [
    { id: "kronos-crush", category: "tiles", outdoor: false },
    { id: "kronos-giant", category: "tiles", outdoor: false },
    { id: "kronos-kore", category: "tiles", outdoor: true },
    { id: "ceramica-cielo-itaca", category: "sanitary" },
    { id: "zucchetti-octo-x", category: "taps" },
    { id: "fantini-nostromo", category: "taps" },
    { id: "scavolini-poetica", category: "kitchens" },
  ];
  const ids = (id: string, records: readonly RecordCollectionRef[] = RECORDS) => spaceCollectionRefs(space(id), records).map((ref) => `${ref.kind}:${ref.id}`);
  const TILES = ["tile:pierre-vive", "tile:sensiterre", "record:kronos-crush", "record:kronos-giant", "record:kronos-kore"];

  it("follow the categories: the bathroom has Itaca, Octo X and Nostromo, the kitchen the Kover kitchen and Poetica, floors and walls the tiles", () => {
    expect(ids("bathroom")).toEqual(["record:ceramica-cielo-itaca", "record:zucchetti-octo-x", "record:fantini-nostromo"]);
    expect(ids("kitchen")).toEqual(["kitchen:kover-kitchen-outdoor", "record:scavolini-poetica"]);
    // The demo collections that keep a demo page, then the tile records (Kore, Giant and Crush since round 13, task D).
    expect(ids("floors-walls")).toEqual(TILES);
  });

  it("take in a new record by the category its record names, with no code", () => {
    const records = [...RECORDS, { id: "new-tile-collection", category: "tiles" as const }];
    expect(ids("floors-walls", records)).toEqual([...TILES, "record:new-tile-collection"]);
    expect(ids("bathroom", records)).not.toContain("record:new-tile-collection");
  });

  it("are, outdoors, only those whose data states outdoor use (applications, or the kitchen's summary)", () => {
    expect(ids("outdoor")).toEqual(["tile:pierre-vive", "tile:sensiterre", "record:kronos-kore", "kitchen:kover-kitchen-outdoor"]);
  });
});
