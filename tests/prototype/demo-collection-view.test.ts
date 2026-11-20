// The demo dataset's collections as the content layer's CollectionView (round 13, task B): the adapter carries each field
// an entry states into the view's field for it, formatted as the site formats it, and invents nothing.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { demo } from "@/components/ds-preview/demo/data";
import { DEMO_COLLECTION_IDS, demoCollectionPage } from "@/components/prototype/demo-collection-view";

const NB = " ";

function page(id: string) {
  const found = demoCollectionPage(id, "el");
  if (found === null) throw new Error(`no demo collection ${id}`);
  return found;
}

describe("demoCollectionPage", () => {
  it("serves the two demo collections that keep a demo page and nothing else: Kore, Giant and Crush are records now", () => {
    expect(DEMO_COLLECTION_IDS).toEqual(["pierre-vive", "sensiterre"]);
    for (const moved of ["kore", "giant", "crush"]) expect(demoCollectionPage(moved, "el")).toBeNull();
    expect(demoCollectionPage("fantini-nostromo", "el")).toBeNull();
    expect(demoCollectionPage("no-such", "el")).toBeNull();
  });

  it.each(DEMO_COLLECTION_IDS)("carries %s's own name, brand, category, facts and colour names, at its own address", (id) => {
    const entry = demo.collections.find((candidate) => candidate.id === id);
    const { view } = page(id);

    expect(view.name).toBe(entry?.name);
    expect(view.href).toBe(`/collections/${id}`);
    expect(view.category).toBe("tiles");
    expect(view.facts).toEqual(entry?.facts.el);
    expect(view.colours.map((colour) => colour.name)).toEqual((entry?.colours ?? []).map((colour) => colour.name));
    expect(view.colours.every((colour) => colour.status === "documented" && colour.swatch !== null)).toBe(true);
    expect(view.enquiry).toEqual({ types: ["samples"], href: "#enquiry" });
  });

  it("gives Pierre Vive its sizes with their codes, its material by colour and surface, its technical table, files and decors", () => {
    const { view, openIssues } = page("pierre-vive");

    expect(view.brand).toEqual({ slug: "kronos", name: "Kronos", href: "/brands/kronos" });
    expect(view.sub).toBe("stone");
    expect(view.surfaces.map((surface) => [surface.id, surface.thickness])).toEqual([
      ["noble", [`6${NB}mm`, `9${NB}mm`, `20${NB}mm`]],
      ["ancienne", [`9${NB}mm`, `20${NB}mm`]],
      ["ancienne-vintage", [`9${NB}mm`, `20${NB}mm`]],
      ["trace", [`9${NB}mm`]],
    ]);
    expect(view.formats.noble?.[0]).toEqual({ format: "120×280", thickness: `6${NB}mm`, codes: { loire: "PV001", orval: "PV002", morvan: "PV003", brionne: "PV004" } });
    expect(view.formats.noble?.filter((row) => row.grip === true)).toHaveLength(2);
    expect(view.formats.noble?.at(-1)?.label).toBe("2.0");
    expect(view.formatLegend.map((item) => item.badge)).toEqual(["9 mm", "Grip", ""]);
    // Ancienne Vintage shows the Ancienne images, as the entry's surface names them.
    expect(view.material.loire?.["ancienne-vintage"]).toEqual(view.material.loire?.ancienne);
    expect(view.material.loire?.noble?.src).toMatch(/^\/_next\/static\/media\//);
    expect(view.technical?.rows).toHaveLength(11);
    expect(view.technical?.source).toBe("Κατάλογος Pierre Vive, σ.134–135");
    expect(view.downloads.map((download) => [download.status, download.url === ""])).toEqual([
      ["request", true],
      ["available", false],
      ["request", true],
    ]);
    expect(view.products.items.map((card) => card.href)).toEqual([
      "/products/pierre-vive-vestige",
      "/products/pierre-vive-collage",
      "/products/pierre-vive-trace-mix",
      "/products/pierre-vive-papillon",
      "/products/pierre-vive-mosaico-35x15",
      "/products/pierre-vive-mosaico-3x3",
    ]);
    // Mosaico 3×3's thickness is printed two ways: its card shows its size only.
    expect(view.products.items.at(-1)?.facts).toEqual([`30×30${NB}cm`]);
    expect(view.products.items[0]?.facts).toEqual([`60×120${NB}cm`, `9${NB}mm`]);
    expect(openIssues).toHaveLength(3);
  });

  it("assigns Pierre Vive's photographs: the hero held where its page held it, two portraits, a wide one and the editorial photograph", () => {
    const { view } = page("pierre-vive");

    expect(view.media.hero?.position).toBe("50% 62%");
    expect(view.media.card).toEqual(view.media.hero);
    expect(view.media.portraits).toHaveLength(2);
    expect(view.media.wide).not.toBeUndefined();
    expect(view.editorial?.title).toBe("Loire Noble στους τοίχους, Ancienne στο δάπεδο");
    // A row of the collection's own colours leads to its range on the page it stands on.
    expect(view.editorial?.image?.shown?.map((row) => row.href)).toEqual(["#range", "#range"]);
  });

  it("carries what a thin entry states in a line of its own as key facts, and nothing it does not state", () => {
    const sensiterre = page("sensiterre").view;
    expect(sensiterre.keyFacts).toEqual([{ label: "Μεγέθη", value: demo.collections.find((entry) => entry.id === "sensiterre")?.formatsText }]);
    expect(sensiterre.formats).toEqual({});
    expect(sensiterre.material).toEqual({});
    expect(sensiterre.technical).toBeUndefined();
    expect(sensiterre.downloads).toEqual([]);
    expect(sensiterre.products.total).toBe(0);
    expect(sensiterre.surfaces.map((surface) => surface.desc)).toEqual([undefined, undefined, undefined, undefined]);
    expect(sensiterre.media.portraits).toHaveLength(2);
    expect(page("sensiterre").openIssues).toEqual([]);
  });
});

describe("demoCollectionPage in English (round 17)", () => {
  it.each(DEMO_COLLECTION_IDS)("serves %s at its English address with the entry's English facts and the same colours", (id) => {
    const entry = demo.collections.find((candidate) => candidate.id === id);
    const english = demoCollectionPage(id, "en");
    expect(english?.view.href).toBe(`/en/collections/${id}`);
    expect(english?.view.name).toBe(entry?.name);
    expect(english?.view.facts).toEqual(entry?.facts.en);
    expect(english?.view.colours.map((colour) => colour.id)).toEqual(page(id).view.colours.map((colour) => colour.id));
    expect(demoCollectionPage("no-such", "en")).toBeNull();
  });
});
