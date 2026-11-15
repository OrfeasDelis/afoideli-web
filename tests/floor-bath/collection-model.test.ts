// The collection template's rules (round 13, task B), pure: a family by the record's category, which sections a record
// has data for, what the head states, the one action's request and the photographs of the stage.
import { describe, expect, it } from "vitest";
import {
  collectionSections,
  familyOf,
  headStatements,
  missingNote,
  primaryRequest,
  showsSizes,
  stageImages,
  thicknessValue,
} from "@/components/floor-bath/collection/model";
import type { Application } from "@/lib/content";
import { collection, FITTINGS, KITCHEN, MINIMAL, photo, TILE } from "./collection-fixtures";

const APPS: Readonly<Record<Application, string>> = { floor: "Δάπεδα", wall: "Τοίχοι", outdoor: "Εξωτερικοί χώροι", pool: "Πισίνες", worktop: "Πάγκοι και έπιπλα" };
const appLabel = (application: Application): string => APPS[application];
const NB = " ";

describe("familyOf", () => {
  it("reads the family from the record's category, the default for any other or none", () => {
    expect(familyOf("tiles")).toMatchObject({ options: "colours", products: "cards", prefers: "samples" });
    expect(familyOf("kitchens")).toMatchObject({ options: "door-types", products: "compositions", prefers: "showroom", sentences: false });
    expect(familyOf("taps")).toEqual(familyOf(null));
    expect(familyOf("radiators")).toMatchObject({ options: "finishes", products: "cards", prefers: "info", sentences: true });
  });
});

describe("collectionSections", () => {
  it("lists only what the record has data for, in the one order, with the section nav's labels", () => {
    expect(collectionSections(TILE, { configurator: false })).toEqual([
      { id: "range", label: "Χρώματα" },
      { id: "sizes", label: "Μεγέθη" },
      { id: "documents", label: "Τεχνικά και αρχεία" },
    ]);
    expect(collectionSections(FITTINGS, { configurator: true }).map((entry) => entry.label)).toEqual(["Φινιρίσματα", "Προϊόντα", "Διαμόρφωση"]);
    expect(collectionSections(KITCHEN, { configurator: false }).map((entry) => entry.label)).toEqual(["Πόρτες και υλικά", "Συνθέσεις", "Αρχεία"]);
    expect(collectionSections(MINIMAL, { configurator: false })).toEqual([]);
  });

  it("shows the size matrix for rows on two surfaces, or on one that no range explorer lists", () => {
    expect(showsSizes(TILE, familyOf("tiles"))).toBe(true);
    const oneSurface = { ...TILE, formats: { s1: TILE.formats.s1 ?? [] } };
    expect(showsSizes(oneSurface, familyOf("tiles"))).toBe(false);
    const noMaterial = { ...oneSurface, material: {} };
    expect(showsSizes(noMaterial, familyOf("tiles"))).toBe(true);
    expect(showsSizes(MINIMAL, familyOf(null))).toBe(false);
    // Rows keyed "_" are the sizes of a record without surfaces; under surfaces they key none of them.
    const flat = collection({ formats: { _: [{ format: "30×60", thickness: `8${NB}mm`, codes: {} }] } });
    expect(showsSizes(flat, familyOf(null))).toBe(true);
    expect(showsSizes({ ...flat, surfaces: [{ id: "s1", name: "Surface", thickness: [] }] }, familyOf(null))).toBe(false);
  });

  it("leaves a kitchen's range out when its finishes name no door type", () => {
    const view = { ...KITCHEN, colours: [{ id: "x", name: "Carcass", swatch: null, status: "documented" as const, group: "Σκελετός κουζίνας" }] };
    expect(collectionSections(view, { configurator: false }).map((entry) => entry.id)).not.toContain("range");
  });
});

describe("headStatements", () => {
  it("takes key facts, counted and measured fact lines, the thickness when no line gives it, the use and the product count, each label once", () => {
    const view = collection({
      keyFacts: [{ label: "Σχεδιαστής", value: "Designer Test" }, { label: "Χρώματα", value: "5" }],
      facts: ["4 χρώματα", "160×320 cm", "Χειροποίητες ακμές"],
      thickness: [`6${NB}mm`, `9${NB}mm`],
      applications: ["floor", "wall", "outdoor"],
      products: { items: [], total: 3 },
    });
    const { facts, notes } = headStatements(view, appLabel);

    expect(facts.map((fact) => [fact.label, fact.value])).toEqual([
      ["Σχεδιαστής", "Designer Test"],
      ["Χρώματα", "5"],
      ["Μέγεθος", "160×320 cm"],
      ["Πάχος", `6 / 9${NB}mm`],
      ["Προϊόντα", "3"],
      ["Χρήση", "Δάπεδα · Τοίχοι · Εξωτερικοί χώροι"],
    ]);
    expect(facts.find((fact) => fact.label === "Χρήση")?.wide).toBe(true);
    expect(notes).toEqual(["Χειροποίητες ακμές"]);
  });

  it("reads a single measure as a thickness or a size, never as a count of its unit", () => {
    const view = collection({ facts: [`20${NB}mm`, "120 cm", "8 υφές"] });
    expect(headStatements(view, appLabel).facts.map((fact) => [fact.label, fact.value])).toEqual([
      ["Πάχος", `20${NB}mm`],
      ["Μέγεθος", "120 cm"],
      ["Υφές", "8"],
    ]);
  });

  it("drops a sentence that only repeats a stated use, and keeps a kitchen's sentences off the page", () => {
    const crushLike = collection({ facts: ["Χειροποίητες ακμές", "Δάπεδα"], applications: ["floor"] });
    expect(headStatements(crushLike, appLabel).notes).toEqual(["Χειροποίητες ακμές"]);
    expect(headStatements(KITCHEN, appLabel).notes).toEqual([]);
    expect(headStatements(KITCHEN, appLabel).facts.map((fact) => fact.label)).toEqual(["Σχεδιασμός", "Συνθέσεις"]);
  });

  it("states nothing for a record that states nothing", () => {
    expect(headStatements(MINIMAL, appLabel)).toEqual({ facts: [], notes: [] });
  });
});

describe("thicknessValue", () => {
  it("writes the unit once when the values share it, and each with its own otherwise", () => {
    expect(thicknessValue([`6${NB}mm`, `9${NB}mm`, `20${NB}mm`])).toBe(`6 / 9 / 20${NB}mm`);
    expect(thicknessValue([`6${NB}mm`, `2,2${NB}cm`])).toBe(`6${NB}mm / 2,2${NB}cm`);
  });
});

describe("primaryRequest", () => {
  it("asks for samples wherever the record offers them, else the family's preference, else information", () => {
    expect(primaryRequest(["info", "samples"], familyOf("taps"))).toBe("samples");
    expect(primaryRequest(["info", "showroom"], familyOf("kitchens"))).toBe("showroom");
    expect(primaryRequest(["info", "showroom"], familyOf("taps"))).toBe("info");
    expect(primaryRequest(["project"], familyOf(null))).toBe("project");
    expect(primaryRequest([], familyOf(null))).toBe("info");
  });
});

describe("stageImages and missingNote", () => {
  it("shows the hero, the portraits, the wide photograph and the card, each file once, and none that is missing", () => {
    const view = collection({ media: { card: photo("hero"), hero: photo("hero"), portraits: [photo("p1"), null], wide: photo("w") } });
    expect(stageImages(view).map((image) => image.src)).toEqual(["/media/test/hero.webp", "/media/test/p1.webp", "/media/test/w.webp"]);
    expect(stageImages(collection({ media: { card: null, hero: null } }))).toEqual([]);
  });

  it("says what the source does not give only when the record has no sizes, technical data, files or products", () => {
    expect(missingNote(MINIMAL)).toMatch(/δεν δίνονται στην πηγή/);
    expect(missingNote(TILE)).toBeUndefined();
    expect(missingNote(FITTINGS)).toBeUndefined();
  });
});
