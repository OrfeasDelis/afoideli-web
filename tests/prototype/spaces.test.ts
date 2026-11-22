// The four spaces (round 9, task 5): browse by space as well as by type. Pure data: every category id is a real one, every
// category sits in a space, the labels and order are the user's, and the collections of a space follow the data.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { siteTranslator } from "@/components/prototype/messages";
import { spaceCollections, spaceLabel, SPACES, type SpaceCollection } from "@/components/prototype/spaces";
import { navCategoryIds, spaceHref } from "@/components/prototype/nav";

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
    const known: readonly string[] = navCategoryIds();
    for (const entry of SPACES) for (const id of entry.categoryIds) expect(known).toContain(id);
  });

  it("hold every category in at least one space (none fits nowhere)", () => {
    const placed = new Set(SPACES.flatMap((entry) => entry.categoryIds));
    expect(navCategoryIds().filter((id) => !placed.has(id))).toEqual([]);
  });

  it("map the categories as the user approved", () => {
    expect(space("bathroom").categoryIds).toEqual(["sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "accessories"]);
    expect(space("kitchen").categoryIds).toEqual(["kitchens"]);
    // Wave 6: Terrazzo is no longer an entry of its own; real terrazzo is under Natural materials.
    expect(space("floors-walls").categoryIds).toEqual(["tiles", "natural-materials", "parquet", "wall-panels"]);
    expect(space("outdoor").categoryIds).toEqual(["shading"]);
  });

  it("have an address under /spaces built by nav.ts", () => {
    expect(SPACES.map((entry) => spaceHref(entry.id, "el"))).toEqual(["/spaces/bathroom", "/spaces/kitchen", "/spaces/floors-walls", "/spaces/outdoor"]);
    expect(SPACES.map((entry) => spaceHref(entry.id, "en"))).toEqual(["/en/spaces/bathroom", "/en/spaces/kitchen", "/en/spaces/floors-walls", "/en/spaces/outdoor"]);
  });
});

describe("the collections of a space", () => {
  /** The catalogue's collections with the categories their records name, as catalogue-records.ts lists them (round 17). */
  const COLLECTIONS: readonly SpaceCollection[] = [
    { id: "pierre-vive", category: "tiles", outdoor: true },
    { id: "sensiterre", category: "tiles", outdoor: true },
    { id: "kronos-crush", category: "tiles", outdoor: false },
    { id: "kronos-giant", category: "tiles", outdoor: false },
    { id: "kronos-kore", category: "tiles", outdoor: true },
    { id: "ceramica-cielo-itaca", category: "sanitary", outdoor: false },
    { id: "zucchetti-octo-x", category: "taps", outdoor: false },
    { id: "fantini-nostromo", category: "taps", outdoor: false },
    { id: "scavolini-poetica", category: "kitchens", outdoor: false },
  ];
  const ids = (id: string, collections: readonly SpaceCollection[] = COLLECTIONS) => spaceCollections(space(id), collections).map((entry) => entry.id);
  const TILES = ["pierre-vive", "sensiterre", "kronos-crush", "kronos-giant", "kronos-kore"];

  it("follow the categories: the bathroom has Itaca, Octo X and Nostromo, the kitchen Poetica, floors and walls the tiles", () => {
    expect(ids("bathroom")).toEqual(["ceramica-cielo-itaca", "zucchetti-octo-x", "fantini-nostromo"]);
    // Kover Kitchen Outdoor, the demo's programme, is retired (round 17, A-22).
    expect(ids("kitchen")).toEqual(["scavolini-poetica"]);
    expect(ids("floors-walls")).toEqual(TILES);
  });

  it("take in a new collection by the category its record names, with no code", () => {
    const collections = [...COLLECTIONS, { id: "new-tile-collection", category: "tiles", outdoor: false }];
    expect(ids("floors-walls", collections)).toEqual([...TILES, "new-tile-collection"]);
    expect(ids("bathroom", collections)).not.toContain("new-tile-collection");
  });

  it("are, outdoors, only those whose data states outdoor use (applications)", () => {
    expect(ids("outdoor")).toEqual(["pierre-vive", "sensiterre", "kronos-kore"]);
  });

  it("leave out a collection whose record names no category, but outdoors where it states outdoor use", () => {
    const loose = [{ id: "loose", category: null, outdoor: true }];
    expect(ids("bathroom", loose)).toEqual([]);
    expect(ids("outdoor", loose)).toEqual(["loose"]);
  });
});
