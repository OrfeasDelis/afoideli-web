// The product sheet's model (round 13, task C; the product page since round 14, task E): one template for every product,
// so these pure rules decide what it shows. A block or section appears only when the record declares data for it, or the
// page gives it a slot, in one fixed order; the facts state
// only what the record states, each once; finishes are grouped by the part they finish when the record says so; the
// stage shows the photographs that have a file, each with its caption.
import { describe, expect, it } from "vitest";
import {
  finishGroups,
  GROUP_SHOWN,
  groupDisplay,
  PANEL_ORDER,
  relatedTitle,
  SHEET_SECTION_ORDER,
  sheetFacts,
  sheetPlan,
  sheetRequest,
  sizeLegend,
  sizeRows,
  stagePictures,
} from "@/components/floor-bath/product/model";
import { sheetBack } from "@/components/floor-bath/product/sheet-back";
import { siteTranslator } from "@/components/prototype/messages";
import { GROUPED, MINIMAL, NB, option, product, RICH, SINGLE } from "./product-fixtures";

const t = siteTranslator("el", "site.product");

describe("which blocks and sections a product's sheet shows", () => {
  it.each([
    ["a product rich in options and files", RICH, { stage: "gallery", panel: ["facts", "options", "action"], sections: ["documents", "related"] }],
    ["a product with grouped finishes", GROUPED, { stage: "gallery", panel: ["facts", "options", "action"], sections: ["documents", "related"] }],
    ["a product with a single photograph and few facts", SINGLE, { stage: "single", panel: ["facts", "options", "action"], sections: ["documents", "related"] }],
    ["a minimal record", MINIMAL, { stage: "pending", panel: ["facts", "action"], sections: [] }],
  ] as const)("plans %s from its record alone, in the one order", (_, view, expected) => {
    const plan = sheetPlan(view, t);

    expect(plan).toEqual(expected);
    expect(plan.panel).toEqual(PANEL_ORDER.filter((block) => plan.panel.includes(block)));
    expect(plan.sections).toEqual(SHEET_SECTION_ORDER.filter((section) => plan.sections.includes(section)));
  });

  it("keeps the facts block off a record whose summary already names its type and that states nothing else", () => {
    expect(sheetPlan(product({ type: "Νιπτήρας", summary: "Νιπτήρας της σειράς δοκιμής.", gallery: [] }), t).panel).toEqual(["action"]);
  });

  it("shows the technical data and the files as one section, either alone", () => {
    expect(sheetPlan(product({ technical: RICH.technical }), t).sections).toEqual(["documents"]);
    expect(sheetPlan(product({ downloads: SINGLE.downloads }), t).sections).toEqual(["documents"]);
  });

  it("shows sizes as options even when the record lists no finish", () => {
    expect(sheetPlan(product({ formats: RICH.formats }), t).panel).toContain("options");
  });

  it("places a configurator the page gives first among the sections, and none when it gives none", () => {
    expect(sheetPlan(RICH, t, { configurator: true }).sections).toEqual(["configurator", "documents", "related"]);
    expect(sheetPlan(MINIMAL, t, { configurator: true }).sections).toEqual(["configurator"]);
    expect(sheetPlan(RICH, t, { configurator: false }).sections).toEqual(sheetPlan(RICH, t).sections);
    expect(SHEET_SECTION_ORDER).toEqual(["configurator", "documents", "related"]);
  });
});

describe("the facts", () => {
  it("states the type, then the short key facts, then the long ones on rows of their own", () => {
    expect(sheetFacts(RICH, t).facts).toEqual([
      { label: "Τύπος", value: "Μπαταρία δοκιμής", wide: false },
      { label: "Τοποθέτηση", value: "Επιτραπέζια", wide: false },
      { label: "Ύψος", value: `28${NB}cm`, wide: false },
      { label: "Σχεδιαστής", value: "Designer Test & Second Designer Test", wide: true },
    ]);
  });

  it("leaves out the type when the summary already says it", () => {
    expect(sheetFacts(GROUPED, t).facts.map((fact) => fact.label)).toEqual(["Διαστάσεις επίπλου"]);
  });

  it("lists the features as notes, without one that repeats a fact or the summary", () => {
    expect(sheetFacts(RICH, t).notes).toEqual(["Ενσωματωμένο αερατέρ δοκιμής"]);
    expect(sheetFacts(product({ summary: "Με πλάκα.", features: ["με πλάκα.", "Αερατέρ"] }), t).notes).toEqual(["Αερατέρ"]);
  });

  it("keeps a set's scope, and drops an empty one", () => {
    expect(sheetFacts(RICH, t).scope?.included).toEqual(["Εξωτερικό τμήμα: R-100"]);
    expect(sheetFacts(product({ scope: { included: [], separate: [], shown: [] } }), t).scope).toBeUndefined();
  });
});

describe("the options", () => {
  it("lists ungrouped finishes as one group, each with its code under its name and its state", () => {
    const groups = finishGroups(RICH.finishes, t);

    expect(groups.map((group) => group.legend)).toEqual(["Φινίρισμα"]);
    expect(groups[0]?.options.map((entry) => [entry.value, entry.note, entry.status])).toEqual([
      ["chrome", "R 02 100", "documented"],
      ["black", "R 13 100", "documented"],
      ["gold", "R 41 100", "unknown"],
      ["copper", undefined, "unavailable"],
    ]);
  });

  it("groups finishes whose shared note names the part they finish, and says that name once, as the group's legend", () => {
    const groups = finishGroups(GROUPED.finishes, t);

    expect(groups.map((group) => [group.legend, group.options.map((entry) => entry.value)])).toEqual([
      ["Φινιρίσματα κεραμικού", ["c1", "c2"]],
      ["Φινιρίσματα ξύλου", ["w1", "w2"]],
    ]);
    expect(groups.flatMap((group) => group.options.map((entry) => entry.note))).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("never makes a code a group's name, even when two finishes share it", () => {
    const groups = finishGroups([option("a", { note: "R 02 100" }), option("b", { note: "R 02 100" })], t);

    expect(groups.map((group) => [group.legend, group.options.map((entry) => entry.note)])).toEqual([["Φινίρισμα", ["R 02 100", "R 02 100"]]]);
  });

  it("groups by the record's own group field first", () => {
    const groups = finishGroups([option("a", { group: "Πόρτα" }), option("b", { group: "Σκελετός" }), option("c", { group: "Πόρτα", note: "Κ-3" })], t);

    expect(groups.map((group) => [group.legend, group.options.map((entry) => [entry.value, entry.note])])).toEqual([
      ["Πόρτα", [["a", undefined], ["c", "Κ-3"]]],
      ["Σκελετός", [["b", undefined]]],
    ]);
  });

  it("gives no group for a record with no finishes", () => {
    expect(finishGroups([], t)).toEqual([]);
  });

  it("keeps one group as the system draws it, and shows several on the small chip, four each, so the action stays on the first screen", () => {
    expect(groupDisplay(1, 27)).toEqual({});
    expect(groupDisplay(3, 27)).toEqual({ size: "sm", max: GROUP_SHOWN });
    // A group of one more than four shows all of them rather than hide one behind a button.
    expect(groupDisplay(3, GROUP_SHOWN + 1)).toEqual({ size: "sm" });
  });

  it("reads each size row as the supplier prints it, with its variant and the codes by finish", () => {
    expect(sizeRows(RICH)).toEqual([
      { size: "60×120", variant: `6${NB}mm (2.0)`, codes: ["Φινίρισμα chrome: S-001", "Φινίρισμα black: S-002"] },
      { size: "60×60", variant: `9${NB}mm Grip`, codes: ["Φινίρισμα chrome: S-003"] },
    ]);
    // Two finishes of one name in different groups: each code line says which.
    const twins = product({
      finishes: [option("c1", { name: "Bianco", note: "Κεραμικό" }), option("c2", { name: "Bianco", note: "Κεραμικό" }), option("w1", { name: "Bianco", note: "Ξύλο" }), option("w2", { note: "Ξύλο" })],
      formats: [{ format: "90", thickness: `2${NB}cm`, codes: { c1: "B-1", w1: "B-2", w2: "B-3" } }],
    });
    expect(sizeRows(twins)[0]?.codes).toEqual(["Bianco (Κεραμικό): B-1", "Bianco (Ξύλο): B-2", "Φινίρισμα w2: B-3"]);
    // A product with one finish: each code is that finish's, so it is not named again.
    expect(sizeRows(product({ finishes: [option("x")], formats: [{ format: "30×60", thickness: `8${NB}mm`, codes: { x: "Q-1" } }] })).map((row) => row.codes)).toEqual([["Q-1"]]);
    expect(sizeLegend(RICH)).toBe("Grip: αντιολισθηρή εκδοχή");
    expect(sizeLegend(SINGLE)).toBeUndefined();
  });
});

describe("the stage", () => {
  it("shows the photographs that have a file, each with the caption the record gives it", () => {
    const pictures = stagePictures(GROUPED);

    expect(pictures.images.map((picture) => [picture.image.src, picture.caption])).toEqual([
      ["/media/test/g1.webp", "Νιπτήρας με έπιπλο 90"],
      ["/media/test/g2.webp", undefined],
    ]);
  });

  it("links each finish to its photograph's place on the stage", () => {
    expect(stagePictures(RICH).finishes.map((finish) => [finish.id, finish.image])).toEqual([
      ["chrome", 0],
      ["black", 1],
      ["gold", undefined],
      ["copper", undefined],
    ]);
  });
});

describe("the request, the way back and the related products", () => {
  it("asks for samples where the record offers them, else for information", () => {
    expect(sheetRequest(RICH)).toBe("info");
    expect(sheetRequest(product({ enquiry: { types: ["samples", "showroom"], href: "#enquiry" } }))).toBe("samples");
    expect(sheetRequest(product({ enquiry: { types: ["showroom"], href: "#enquiry" } }))).toBe("showroom");
  });

  it("leads back to the brand's category page, or to the record's own way back when the prototype has none", () => {
    expect(sheetBack(product({ brand: { slug: "fantini", name: "Fantini", href: "/brands/fantini" } }), "el")).toEqual({ href: "/categories/taps", label: "Μπαταρίες" });
    expect(sheetBack(RICH, "el")).toEqual({ href: "/collections/series-test", label: "Σειρά δοκιμής" });
  });

  it("names the related products as the collection's when they all share it", () => {
    expect(relatedTitle(RICH, t)).toBe("Από τη συλλογή Σειρά δοκιμής");
    expect(relatedTitle(GROUPED, t)).toBe("Σχετικά προϊόντα");
    expect(relatedTitle(SINGLE, t)).toBe("Σχετικά προϊόντα");
  });
});

describe("in English (round 17)", () => {
  const en = siteTranslator("en", "site.product");

  it("labels the facts and the finishes' group in English and plans the same blocks", () => {
    expect(sheetFacts(RICH, en).facts[0]).toEqual({ label: "Type", value: "Μπαταρία δοκιμής", wide: false });
    expect(finishGroups(RICH.finishes, en).map((group) => group.legend)).toEqual(["Finish"]);
    expect(sheetPlan(RICH, en)).toEqual(sheetPlan(RICH, t));
  });

  it("leads back to the English category page and names the related products in English", () => {
    expect(sheetBack(product({ brand: { slug: "fantini", name: "Fantini", href: "/en/brands/fantini" } }), "en")).toEqual({ href: "/en/categories/taps", label: "Taps" });
    expect(relatedTitle(RICH, en)).toBe("From the Σειρά δοκιμής collection");
    expect(relatedTitle(GROUPED, en)).toBe("Related products");
  });
});
