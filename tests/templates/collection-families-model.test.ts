// Five families (sanitary ware, accessories, radiators, wellness, kitchens) as the collection page's rules see them
// (components/templates/collection: model.ts, fittings/model.ts, kitchen/model.ts): the registry gives each its layout
// and its grouping by the record's category alone; a sanitary or radiator product joins the group of the piece it is,
// read from its record's uses, else its name, else its type line, in Greek and in English alike; the head leaves out
// what it already states (the designer's own credit line, a count of the finishes the list names). Every value is a
// test value, not a fact of any product.
import { describe, expect, it } from "vitest";
import { fewAcross, fittingsPhotos, fittingsStatements, pieceOf, productGroups, sharedNote } from "@/components/templates/collection/fittings/model";
import { kitchenSections } from "@/components/templates/collection/kitchen/model";
import { familyOf } from "@/components/templates/collection/model";
import { siteTranslator } from "@/components/pages/messages";
import type { Application, ImageView, OptionView } from "@/lib/content";
import { card, collection, photo } from "./collection-fixtures";

const t = siteTranslator("el", "site.collection");
const en = siteTranslator("en", "site.collection");
const appLabel = (application: Application): string => application;
const finish = (id: string): OptionView => ({ id, name: `Finish ${id}`, swatch: `/media/test/${id}.webp`, status: "documented" });

describe("the registry, by the record's category", () => {
  it("gives sanitary ware the fittings layout with its products grouped by piece, and leaves taps grouped by use", () => {
    expect(familyOf("sanitary")).toMatchObject({ layout: "fittings", groups: "pieces", options: "finishes" });
    expect(familyOf("taps")).toMatchObject({ layout: "fittings", groups: "uses" });
  });

  it("gives accessories the fittings layout in one grid, opening on no photograph across the window", () => {
    expect(familyOf("accessories")).toMatchObject({ layout: "fittings", groups: "none", opens: false });
    expect(familyOf("taps").opens).toBe(true);
  });

  it("gives radiators the tile layout with their products grouped by piece, and lists a group without photographs by name", () => {
    expect(familyOf("radiators")).toMatchObject({ layout: "tile", groups: "pieces", pictureless: "lines" });
    expect(familyOf("taps").pictureless).toBe("lines");
    // Every family's card grids list a product without a picture by name, never as an empty frame; a kitchen's
    // compositions keep the dot-grid image placeholder in their editorial sequence.
    expect(familyOf("tiles").pictureless).toBe("lines");
    expect(familyOf(null).pictureless).toBe("lines");
    expect(familyOf("kitchens").pictureless).toBe("cells");
  });

  it("gives wellness the tile layout, its models as cards", () => {
    expect(familyOf("wellness")).toMatchObject({ layout: "tile", products: "cards", groups: "uses" });
  });

  it("gives tiles the tile layout, a record with no category the standard one, and kitchens a layout of their own", () => {
    expect(familyOf("tiles").layout).toBe("tile");
    expect(familyOf("kitchens")).toMatchObject({ layout: "kitchen", products: "compositions", options: "door-types", prefers: "showroom" });
    expect(familyOf(null).layout).toBe("standard");
    // Parquet takes the tile layout (family-parquet.test.tsx); a category with no family, as enclosures, the standard.
    expect(familyOf("enclosures").layout).toBe("standard");
  });
});

describe("pieceOf", () => {
  it("reads the product's name first, so a bidet filed under «WC and bidets» is a bidet", () => {
    expect(pieceOf(card("a", { name: "Back to wall one hole bidet", type: "Λεκάνες και μπιντέ δαπέδου" }))).toBe("bidet");
    expect(pieceOf(card("b", { name: "Wall-hung toilet - RIMLESS", type: "Κρεμαστές λεκάνες και μπιντέ" }))).toBe("wc");
    expect(pieceOf(card("c", { name: "APP goclean KIT monoblock wc goclean", type: "Κιτ λεκάνης μονομπλόκ" }))).toBe("wc");
  });

  it("reads the type line when the name names no piece, in Greek and in English", () => {
    expect(pieceOf(card("d", { name: "Teseo 75", type: "Κρεμαστός νιπτήρας" }))).toBe("basin");
    expect(pieceOf(card("e", { name: "Teseo 75", type: "Wall-hung washbasin" }))).toBe("basin");
    expect(pieceOf(card("f", { name: "Model 9", type: "ΚΡΕΜΑΣΤΗ ΛΕΚΑΝΗ" }))).toBe("wc");
    expect(pieceOf(card("g", { name: "TERRE Electric h.140", type: "Ηλεκτρικό θερμαντικό σώμα" }))).toBe("radiator");
    expect(pieceOf(card("h", { name: "TERRE Electric h.140", type: "Electric DESIGN radiator" }))).toBe("radiator");
  });

  it("does not read a bathroom as a bath, and leaves a piece that names none to the other items", () => {
    expect(pieceOf(card("i", { name: "TERRE Bathroom Electric", type: "Θερμοστάτης" }))).toBe("other");
    expect(pieceOf(card("j", { name: "Soft-close cover for urinal", type: "Κάλυμμα ουρητηρίου" }))).toBe("other");
  });
});

describe("productGroups by piece", () => {
  const items = [
    card("w1", { name: "Wall-hung toilet", type: "Κρεμαστές λεκάνες και μπιντέ" }),
    card("b1", { name: "Wall-hung one hole bidet", type: "Κρεμαστές λεκάνες και μπιντέ" }),
    card("n1", { name: "Undercounter oval washbasin", type: "Νιπτήρες κάτω πάγκου" }),
    card("o1", { name: "Cover", type: "Κάλυμμα" }),
    card("n2", { name: "Countertop basin 62", type: "Επικαθήμενος νιπτήρας" }),
  ];

  it("orders the groups washbasin, WC, bidet, then the rest, each keeping the record's order, with the messages' titles", () => {
    expect(productGroups(items, t, "pieces").map((group) => [group.id, group.title, group.items.map((item) => item.id)])).toEqual([
      ["basin", "Νιπτήρας", ["n1", "n2"]],
      ["wc", "Λεκάνη", ["w1"]],
      ["bidet", "Μπιντέ", ["b1"]],
      ["other", "Άλλα είδη", ["o1"]],
    ]);
    expect(productGroups(items, en, "pieces").map((group) => group.title)).toEqual(["Washbasin", "WC", "Bidet", "Other items"]);
  });

  it("puts a product in each use its record lists, before its name and type are read", () => {
    const listed = [card("l1", { name: "Wall-hung toilet", type: "Λεκάνη", uses: ["basin", "bidet"] })];
    expect(productGroups(listed, t, "pieces").map((group) => group.id)).toEqual(["basin", "bidet"]);
  });

  it("groups radiators apart from their accessories", () => {
    const terre = [
      card("s", { name: "SHELF - COLOURED finish", type: "Ράφι" }),
      card("r", { name: "TERRE Electric h.140 Colored", type: "Ηλεκτρικό θερμαντικό σώμα design" }),
      card("th", { name: "WI-FI Thermostat Matt BLACK", type: "Θερμοστάτης" }),
    ];
    expect(productGroups(terre, t, "pieces").map((group) => [group.id, group.items.map((item) => item.id)])).toEqual([
      ["radiator", ["r"]],
      ["other", ["s", "th"]],
    ]);
  });

  it("keeps the taps' rule by use unless a family asks for another", () => {
    const taps = [card("t1", { name: "Z94125", type: "Μπαταρία νιπτήρα" })];
    expect(productGroups(taps, t).map((group) => group.id)).toEqual(["basin"]);
    expect(productGroups([card("t2", { name: "Back to wall wc", type: "Επιτραπέζια μπαταρία" })], t).map((group) => group.id)).toEqual(["other"]);
  });
});

describe("productGroups in one grid", () => {
  it("puts every product, in the record's order, in one group with no use of its own", () => {
    const items = [card("a", { type: "Κάδος" }), card("b", { type: "Μπαταρία νιπτήρα" })];
    expect(productGroups(items, t, "none").map((group) => [group.id, group.items.map((item) => item.id)])).toEqual([["all", ["a", "b"]]]);
    expect(productGroups([], t, "none")).toEqual([]);
  });
});

describe("what the fittings head leaves out", () => {
  it("leaves out a fact sentence that only credits the designer it states under the name", () => {
    const view = collection({ category: "sanitary", facts: ["Σχέδιο Karim Rashid", "Η σειρά έχει νιπτήρες κάτω πάγκου"], keyFacts: [{ label: "Σχεδιαστής", value: "Karim Rashid" }] });
    expect(fittingsStatements(view, appLabel, t).notes).toEqual(["Η σειρά έχει νιπτήρες κάτω πάγκου"]);
    const english = collection({ category: "sanitary", facts: ["Design Karim Rashid"], keyFacts: [{ label: "Designer", value: "Karim Rashid" }] });
    expect(fittingsStatements(english, appLabel, en).notes).toEqual([]);
  });

  it("keeps a sentence that says more of the designer than the credit", () => {
    const view = collection({ facts: ["Σχεδιασμένο από τον Karim Rashid για νεανικούς χώρους"], keyFacts: [{ label: "Σχεδιαστής", value: "Karim Rashid" }] });
    expect(fittingsStatements(view, appLabel, t).notes).toEqual(["Σχεδιασμένο από τον Karim Rashid για νεανικούς χώρους"]);
  });

  it("leaves a count of the finishes, under a longer label, to the finish list when the two agree", () => {
    const colours = ["a", "b", "c"].map(finish);
    const view = collection({ category: "sanitary", colours, keyFacts: [{ label: "Κεραμικά φινιρίσματα", value: "3" }] });
    expect(fittingsStatements(view, appLabel, t).facts.map((fact) => fact.label)).toEqual([]);
    const differs = collection({ category: "sanitary", colours, keyFacts: [{ label: "Κεραμικά φινιρίσματα", value: "27" }] });
    expect(fittingsStatements(differs, appLabel, t).facts.map((fact) => [fact.label, fact.value])).toEqual([["Κεραμικά φινιρίσματα", "27"]]);
  });
});

describe("the head's finishes and photograph, for a family's records", () => {
  it("takes a note every finish shares as the list's title, never a code or a note some finish lacks", () => {
    const named = (note?: string): OptionView => ({ ...finish("a"), ...(note === undefined ? {} : { note }) });
    expect(sharedNote([named("Φινιρίσματα κεραμικού νιπτήρα"), named("Φινιρίσματα κεραμικού νιπτήρα")])).toBe("Φινιρίσματα κεραμικού νιπτήρα");
    expect(sharedNote([named("Βασικά χρώματα"), named("Le Terre di Cielo")])).toBeUndefined();
    expect(sharedNote([named("S157"), named("S157")])).toBeUndefined();
    expect(sharedNote([named("Βασικά χρώματα"), named()])).toBeUndefined();
    expect(sharedNote([])).toBeUndefined();
  });

  it("gives the head the first of three or more photographs when nothing opens the page, the rest to the row", () => {
    const square: ImageView = photo("hero", { width: 1200, height: 1162 });
    const view = collection({ media: { hero: square, card: photo("card", { width: 1200, height: 1586 }), portraits: [photo("p1"), photo("p2")] } });
    const photos = fittingsPhotos(view);
    expect(photos.opener).toBeNull();
    expect(photos.head?.src).toBe(square.src);
    expect(photos.row.map((image) => image.src)).toEqual(["/media/test/p1.webp", "/media/test/p2.webp", "/media/test/card.webp"]);
  });

  it("leaves the head without a photograph on a page that opens on its hero: its photographs left over all in the row", () => {
    const view = collection({ media: { hero: photo("hero", { width: 1600, height: 800 }), card: photo("card"), portraits: [photo("p1"), photo("p2")] } });
    const photos = fittingsPhotos(view);
    expect(photos.head).toBeNull();
    expect(photos.row).toHaveLength(3);
  });
});

describe("a series of few pieces", () => {
  it("stands as many across as it has pieces, two or three, and in the grid's own columns from four", () => {
    expect([1, 2, 3, 4, 9].map(fewAcross)).toEqual([null, 2, 3, null, null]);
  });

  it("gives its hero to the head when the family opens on no photograph across the window", () => {
    const wide = photo("still", { width: 1600, height: 1200 });
    const view = collection({ media: { hero: wide, card: wide } });
    expect(fittingsPhotos(view, false)).toEqual({ opener: null, head: wide, row: [] });
    expect(fittingsPhotos(view).opener).toEqual(wide);
  });
});

describe("the kitchen page's index", () => {
  const common = siteTranslator("el", "site.common");
  const kitchen = collection({
    category: "kitchens",
    colours: [{ id: "d1", name: "Ash", swatch: null, status: "documented", group: "Πόρτα με ξύλινο πλαίσιο, πάχος 2,3 cm" }],
    products: { items: [card("comp-1", { type: "Σύνθεση με νησίδα" })], total: 1 },
    downloads: [{ label: "Κατάλογος", type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "" }],
  });

  it("names the compositions first, then the door types, the collection's words, the files and similar kitchens", () => {
    expect(kitchenSections(kitchen, { about: true, photos: false, similar: true }, t, common).map((entry) => [entry.id, entry.label])).toEqual([
      ["products", "Συνθέσεις"],
      ["range", "Πόρτες και υλικά"],
      ["about", "Η συλλογή"],
      ["documents", "Αρχεία"],
      ["similar", "Παρόμοιες συλλογές"],
    ]);
  });

  it("leaves out what the record and the page do not have", () => {
    expect(kitchenSections(collection({ category: "kitchens" }), { about: false, photos: false, similar: false }, t, common)).toEqual([]);
  });
});
