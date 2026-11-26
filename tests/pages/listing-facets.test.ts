// A listing's filters from what its items hold (components/pages/listing-facets.ts): the options are the values the
// records hold, in the order they first appear, and a facet is offered only when the listing holds two values or more
// for it, as the content rules ask.
import { describe, expect, it } from "vitest";
import { facetsFrom, optionId, textOption, valuesFrom } from "@/components/pages/listing-facets";

const NAMES = [
  { id: "brand", label: "Brand" },
  { id: "finish", label: "Φινίρισμα" },
  { id: "look", label: "Όψη" },
];

describe("facetsFrom", () => {
  it("offers a facet's options in the order they first appear, each once", () => {
    const facets = facetsFrom(NAMES, [
      { brand: [{ id: "kronos", label: "Kronos" }], finish: [textOption("Matt Black"), textOption("Chrome")] },
      { brand: [{ id: "florim", label: "Florim" }], finish: [textOption("Chrome"), textOption("matt black")] },
      { brand: [{ id: "kronos", label: "Kronos" }], finish: [] },
    ]);
    expect(facets).toEqual([
      { id: "brand", label: "Brand", options: [{ id: "kronos", label: "Kronos" }, { id: "florim", label: "Florim" }] },
      { id: "finish", label: "Φινίρισμα", options: [{ id: "matt black", label: "Matt Black" }, { id: "chrome", label: "Chrome" }] },
    ]);
  });

  it("leaves out a facet the listing holds fewer than two values for, and keeps the facets' order as named", () => {
    const facets = facetsFrom(NAMES, [
      { look: [{ id: "stone", label: "Όψη πέτρας" }], brand: [{ id: "kronos", label: "Kronos" }] },
      { look: [{ id: "wood", label: "Όψη ξύλου" }], brand: [{ id: "kronos", label: "Kronos" }] },
    ]);
    expect(facets.map((facet) => facet.id)).toEqual(["look"]);
    expect(facetsFrom(NAMES, [])).toEqual([]);
  });
});

describe("valuesFrom", () => {
  it("gives the option ids an item holds, by facet", () => {
    expect(valuesFrom({ brand: [{ id: "kronos", label: "Kronos" }], finish: [textOption("Ανοξείδωτο ατσάλι"), textOption("PVD Gold")] })).toEqual({
      brand: ["kronos"],
      finish: ["ανοξειδωτο ατσαλι", "pvd gold"],
    });
  });
});

describe("optionId", () => {
  it("reads one option whatever the accents, the case, the final sigma or the spaces", () => {
    expect(optionId("ΜΑΤ  Μαύρο")).toBe(optionId("ματ μαυρο"));
    expect(optionId("Λευκός")).toBe("λευκοσ");
    expect(optionId(" Brushed Copper ")).toBe("brushed copper");
  });
});
