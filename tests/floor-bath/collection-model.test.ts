// The collection template's rules (round 13, task B), pure: a family by the record's category, which sections a record
// has data for, what the head states, the one action's request and the photographs of the stage.
import { describe, expect, it } from "vitest";
import {
  collectionSections,
  familyOf,
  headStatements,
  missingNote,
  optionsWord,
  primaryRequest,
  rangeTitle,
  showsSizes,
  stageImages,
  thicknessValue,
} from "@/components/floor-bath/collection/model";
import { siteTranslator } from "@/components/prototype/messages";
import type { Application } from "@/lib/content";
import { collection, FITTINGS, KITCHEN, MINIMAL, photo, TILE } from "./collection-fixtures";

const t = siteTranslator("el", "site.collection");
const common = siteTranslator("el", "site.common");

const APPS: Readonly<Record<Application, string>> = { floor: "Δάπεδα", wall: "Τοίχοι", outdoor: "Εξωτερικοί χώροι", pool: "Πισίνες", worktop: "Πάγκοι και έπιπλα" };
const appLabel = (application: Application): string => APPS[application];
const NB = " ";

describe("familyOf", () => {
  it("reads the family from the record's category, the default for any other or none", () => {
    expect(familyOf("tiles")).toMatchObject({ options: "colours", products: "cards", prefers: "samples" });
    expect(familyOf("kitchens")).toMatchObject({ options: "door-types", products: "compositions", prefers: "showroom", sentences: false });
    // Round 15: taps keep the default's words and take the fittings layout; round 17, wave 3: a product without a photograph
    // is a line of its name under its group's cells.
    expect(familyOf("taps")).toEqual({ ...familyOf(null), layout: "fittings", pictureless: "lines" });
    expect(familyOf("radiators")).toMatchObject({ options: "finishes", products: "cards", prefers: "info", sentences: true });
  });
});

describe("collectionSections", () => {
  it("lists only what the record has data for, in the one order, with the section nav's labels", () => {
    expect(collectionSections(TILE, { configurator: false }, t, common)).toEqual([
      { id: "range", label: "Χρώματα" },
      { id: "sizes", label: "Μεγέθη" },
      { id: "documents", label: "Τεχνικά και αρχεία" },
    ]);
    expect(collectionSections(FITTINGS, { configurator: true }, t, common).map((entry) => entry.label)).toEqual(["Φινιρίσματα", "Προϊόντα", "Διαμόρφωση"]);
    expect(collectionSections(KITCHEN, { configurator: false }, t, common).map((entry) => entry.label)).toEqual(["Πόρτες και υλικά", "Συνθέσεις", "Αρχεία"]);
    expect(collectionSections(MINIMAL, { configurator: false }, t, common)).toEqual([]);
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
    expect(collectionSections(view, { configurator: false }, t, common).map((entry) => entry.id)).not.toContain("range");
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
    const { facts, notes } = headStatements(view, appLabel, t);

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
    expect(headStatements(view, appLabel, t).facts.map((fact) => [fact.label, fact.value])).toEqual([
      ["Πάχος", `20${NB}mm`],
      ["Μέγεθος", "120 cm"],
      ["Υφές", "8"],
    ]);
  });

  it("drops a sentence that only repeats a stated use, and keeps a kitchen's sentences off the page", () => {
    const crushLike = collection({ facts: ["Χειροποίητες ακμές", "Δάπεδα"], applications: ["floor"] });
    expect(headStatements(crushLike, appLabel, t).notes).toEqual(["Χειροποίητες ακμές"]);
    expect(headStatements(KITCHEN, appLabel, t).notes).toEqual([]);
    expect(headStatements(KITCHEN, appLabel, t).facts.map((fact) => fact.label)).toEqual(["Σχεδιασμός", "Συνθέσεις"]);
  });

  it("states nothing for a record that states nothing", () => {
    expect(headStatements(MINIMAL, appLabel, t)).toEqual({ facts: [], notes: [] });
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

  it("says nothing when the page shows every kind, or when the record's products carry their own details", () => {
    expect(missingNote(TILE, t, common)).toBeUndefined();
    expect(missingNote(FITTINGS, t, common)).toBeUndefined();
  });

  it("names everything a record without data lacks, the options in its family's word", () => {
    expect(missingNote(MINIMAL, t, common)).toBe("Φινιρίσματα, μεγέθη, κωδικοί, τεχνικά στοιχεία και αρχεία δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
    expect(missingNote({ ...MINIMAL, category: "tiles" }, t, common)).toMatch(/^Χρώματα, μεγέθη, κωδικοί/);
  });

  it("leaves out sizes and codes when the range shows them, naming only technical data and files", () => {
    const view = { ...TILE, technical: undefined, downloads: [] };
    expect(missingNote(view, t, common)).toBe("Τεχνικά στοιχεία και αρχεία δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
  });

  it("counts sizes a key fact states as shown, and size rows without codes as sizes without codes", () => {
    const stated = collection({ category: "tiles", colours: TILE.colours, keyFacts: [{ label: "Μεγέθη", value: "60×120 cm" }] });
    const rowsWithoutCodes = collection({ category: "tiles", colours: TILE.colours, formats: { _: [{ format: "160x320 cm", thickness: `12${NB}mm`, codes: {} }] } });

    expect(missingNote(stated, t, common)).toBe("Κωδικοί, τεχνικά στοιχεία και αρχεία δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
    expect(missingNote(rowsWithoutCodes, t, common)).toBe(missingNote(stated, t, common));
    expect(missingNote({ ...TILE, technical: undefined }, t, common)).toBe("Τεχνικά στοιχεία δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
  });
});

describe("the options' own word", () => {
  const textures = collection({
    category: "tiles",
    colours: [
      { id: "t1", name: "TEXTURE ONE", swatch: null, status: "documented", group: "Υφές" },
      { id: "t2", name: "TEXTURE TWO", swatch: null, status: "documented", group: "Υφές" },
    ],
  });

  it("titles the range by the word every option's group shares, the source's term, else by the family's word", () => {
    expect(rangeTitle(textures, familyOf("tiles"), t)).toBe("Υφές");
    expect(collectionSections(textures, { configurator: false }, t, common).map((section) => section.label)).toEqual(["Υφές"]);
    expect(optionsWord(textures, familyOf("tiles"), t)).toBe("Υφές");
    expect(rangeTitle(TILE, familyOf("tiles"), t)).toBe("Χρώματα και επιφάνειες");
    expect(optionsWord(TILE, familyOf("tiles"), t)).toBe("Χρώματα");
  });

  it("keeps a kitchen's door types, whose groups name several kinds", () => {
    expect(optionsWord(KITCHEN, familyOf("kitchens"), t)).toBe("Πόρτες και υλικά");
  });
});

describe("in English (round 17)", () => {
  const en = siteTranslator("en", "site.collection");
  const enCommon = siteTranslator("en", "site.common");
  const enApps = (application: Application): string => ({ floor: "Floors", wall: "Walls", outdoor: "Outdoors", pool: "Pools", worktop: "Worktops and furniture" })[application];

  it("labels the sections and titles the range with the English messages, in the same order", () => {
    expect(collectionSections(TILE, { configurator: false }, en, enCommon)).toEqual([
      { id: "range", label: "Colours" },
      { id: "sizes", label: "Sizes" },
      { id: "documents", label: "Technical and files" },
    ]);
    expect(collectionSections(FITTINGS, { configurator: true }, en, enCommon).map((entry) => entry.label)).toEqual(["Finishes", "Products", "Configuration"]);
    expect(collectionSections(KITCHEN, { configurator: false }, en, enCommon).map((entry) => entry.label)).toEqual(["Doors and materials", "Compositions", "Files"]);
    expect(rangeTitle(TILE, familyOf("tiles"), en)).toBe("Colours and surfaces");
  });

  it("reads an English record's measures and counts as it reads a Greek record's", () => {
    const view = collection({ facts: ["4 colours", "160×320 cm", `20${NB}mm`, "Hand-finished edges"], applications: ["floor"] });
    const { facts, notes } = headStatements(view, enApps, en);
    expect(facts.map((fact) => [fact.label, fact.value])).toEqual([
      ["Colours", "4"],
      ["Size", "160×320 cm"],
      ["Thickness", `20${NB}mm`],
      ["Use", "Floors"],
    ]);
    expect(notes).toEqual(["Hand-finished edges"]);
  });

  it("reads a count whose noun is two words, as Kore's English line writes its surfaces, and leaves a longer line a sentence", () => {
    const view = collection({ facts: ["2 surface finishes", "3 big bold words"] });
    const { facts, notes } = headStatements(view, enApps, en);
    expect(facts.map((fact) => [fact.label, fact.value])).toEqual([["Surface finishes", "2"]]);
    expect(notes).toEqual(["3 big bold words"]);
  });

  it("names what the source lacks in English, and counts an English size label as sizes shown", () => {
    expect(missingNote(MINIMAL, en, enCommon)).toBe("Finishes, sizes, codes, technical data and files are not given in the source for this collection and are not shown.");
    const stated = collection({ category: "tiles", colours: TILE.colours, keyFacts: [{ label: "Sizes", value: "60×120 cm" }] });
    expect(missingNote(stated, en, enCommon)).toBe("Codes, technical data and files are not given in the source for this collection and are not shown.");
  });
});
