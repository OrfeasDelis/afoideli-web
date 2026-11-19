// The fittings layout's rules (round 15), pure: which use a product's type line names and so which group it joins, the
// groups in their fixed order, which photograph goes where (each file once), the designer the head states under the
// name and the facts it leaves for the list, the catalogue the head offers, the finishes a cell shows, and the page
// index. Every value is a test value, not a fact of any product.
import { describe, expect, it } from "vitest";
import {
  catalogueOf,
  designerOf,
  FINISH_DOTS,
  finishDots,
  fittingsPhotos,
  fittingsSections,
  fittingsStatements,
  groupAnchor,
  hasSizeRows,
  headCatalogue,
  heroKeepsShape,
  productGroups,
  useGroupOf,
} from "@/components/floor-bath/collection/fittings/model";
import type { Application, CardFinishView, CollectionView, DownloadView, ImageView } from "@/lib/content";
import { card, collection, FITTINGS, MINIMAL, photo } from "./collection-fixtures";

const NB = " ";
const appLabel = (application: Application): string => application;
const srcs = (images: readonly ImageView[]): string[] => images.map((image) => image.src.replace("/media/test/", "").replace(".webp", ""));
const download = (label: string, extra: Partial<DownloadView> = {}): DownloadView => ({ label, type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "", ...extra });
const finish = (id: string): CardFinishView => ({ name: `Finish ${id}`, swatch: `/media/test/${id}.webp` });

describe("useGroupOf", () => {
  it.each([
    ["Μπαταρία νιπτήρα μίας οπής", "basin"],
    ["Στόμιο νιπτήρα οροφής", "basin"],
    ["Ηλεκτρονικό επίτοιχο στόμιο νιπτήρα", "basin"],
    ["Μπαταρία μπιντέ με μία λαβή", "bidet"],
    ["Χωνευτή μπαταρία μπιντέ με στόμιο στο πλάι του πάγκου", "bidet"],
    ["Εντοιχιζόμενη μπαταρία ντους", "shower"],
    ["Χωνευτή μπαταρία μπάνιου-ντους με μία λαβή", "shower"],
    ["Χωνευτή θερμοστατική μπαταρία ντους με διακόπτη εκτροπής 2/3 οδών", "shower"],
    ["Επίτοιχη βάση ντουζιού", "shower"],
    ["Μπαταρία μπανιέρας πέντε οπών", "bath"],
    ["Μπαταρία κουζίνας με ψηλό στόμιο", "kitchen"],
  ] as const)("files «%s» under the use it names, %s", (type, group) => {
    expect(useGroupOf(type)).toBe(group);
  });

  it("files a type that names two uses under the first of the fixed order: a WC and bidet spray is a bidet product", () => {
    expect(useGroupOf("Ντουζ υγιεινής WC/μπιντέ (hydrobrush) με χωνευτή μπαταρία")).toBe("bidet");
    expect(useGroupOf("Μπαταρία νιπτήρα και μπιντέ")).toBe("basin");
  });

  it("reads the words without their accents and in any case, and never takes «μπάνιου» for a bath-tub", () => {
    expect(useGroupOf("ΜΠΑΤΑΡΙΑ ΝΙΠΤΗΡΑ")).toBe("basin");
    expect(useGroupOf("ΜΠΑΤΑΡΙΑ ΝΤΟΥΣ")).toBe("shower");
    expect(useGroupOf("Αξεσουάρ μπάνιου")).toBe("other");
  });

  it.each(["Επιτραπέζια μπαταρία", "Διακόπτης εκτροπής 2 / 3 οδών", "Βαλβίδα τοίχου", ""])("files «%s», which names no use, with the rest", (type) => {
    expect(useGroupOf(type)).toBe("other");
  });
});

describe("productGroups", () => {
  const items = [
    card("a", { type: "Επιτραπέζια μπαταρία" }),
    card("b", { type: "Εντοιχιζόμενη μπαταρία ντους" }),
    card("c", { type: "Μπαταρία νιπτήρα μίας οπής" }),
    card("d", { type: "Μπαταρία μπανιέρας πέντε οπών" }),
    card("e", { type: "Στόμιο νιπτήρα" }),
  ];

  it("groups the products by use in the fixed order, the rest last, each keeping the record's order", () => {
    const groups = productGroups(items);

    expect(groups.map((group) => [group.id, group.title, group.items.map((item) => item.id)])).toEqual([
      ["basin", "Νιπτήρας", ["c", "e"]],
      ["shower", "Ντους", ["b"]],
      ["bath", "Μπανιέρα", ["d"]],
      ["other", "Άλλα είδη", ["a"]],
    ]);
  });

  it("leaves out a use no product names, and gives no group for no products", () => {
    expect(productGroups([card("x", { type: "Μπαταρία μπιντέ" })]).map((group) => group.id)).toEqual(["bidet"]);
    expect(productGroups([])).toEqual([]);
  });

  it("anchors each group under the products section", () => {
    expect(groupAnchor("basin")).toBe("products-basin");
  });
});

describe("fittingsPhotos", () => {
  it("opens with the hero and gives a single photograph left over to the head", () => {
    const photos = fittingsPhotos(collection({ media: { hero: photo("hero"), card: photo("card") } }));

    expect(photos.opener?.src).toBe("/media/test/hero.webp");
    expect(photos.head?.src).toBe("/media/test/card.webp");
    expect(photos.row).toEqual([]);
  });

  it("puts two and more photographs left over in the row, each once, and none in the head", () => {
    const view = collection({ media: { hero: photo("hero"), card: photo("p1"), portraits: [photo("p1"), photo("p2")], wide: photo("w") } });
    const photos = fittingsPhotos(view);

    expect(photos.head).toBeNull();
    expect(srcs(photos.row)).toEqual(["p1", "p2", "w"]);
  });

  it("leaves the editorial's photograph to the editorial, and a card that repeats the hero out", () => {
    const view = collection({ media: { hero: photo("hero"), card: photo("hero"), portraits: [photo("ed"), null] }, editorial: { title: "Τ", body: "Κ", image: photo("ed") } });
    expect(fittingsPhotos(view)).toEqual({ opener: photo("hero"), head: null, row: [] });
  });

  it("opens without a photograph when the record has no hero, and keeps its other photographs for the page", () => {
    const photos = fittingsPhotos(collection({ media: { hero: null, card: photo("card") } }));

    expect(photos.opener).toBeNull();
    expect(photos.head?.src).toBe("/media/test/card.webp");
  });
});

describe("the head's statements", () => {
  it("takes the designer from the key facts, to state once under the name, and leaves the rest for the list", () => {
    const statements = fittingsStatements(FITTINGS, appLabel);

    expect(statements.designer).toEqual({ label: "Σχεδιαστής", value: "Designer Test" });
    expect(statements.facts.map((fact) => [fact.label, fact.value])).toEqual([["Προϊόντα", "2"]]);
    expect(statements.notes).toEqual(["Όλα τα είδη της σειράς δοκιμής έχουν περιοριστή παροχής"]);
  });

  it("knows the designer by the record's label, in any case and in the plural", () => {
    expect(designerOf(collection({ keyFacts: [{ label: "ΣΧΕΔΙΑΣΤΕΣ", value: "Two Designers" }] }))?.value).toBe("Two Designers");
    expect(designerOf(collection({ keyFacts: [{ label: "Σχεδιασμός", value: "Studio Test" }] }))?.value).toBe("Studio Test");
    expect(designerOf(collection({ keyFacts: [{ label: "Υλικό", value: "Ορείχαλκος" }] }))).toBeUndefined();
  });

  it("states every fact in the list when the record names no designer", () => {
    const view = collection({ keyFacts: [{ label: "Υλικό", value: "Ορείχαλκος" }], thickness: [`6${NB}mm`] });
    const statements = fittingsStatements(view, appLabel);

    expect(statements.designer).toBeUndefined();
    expect(statements.facts.map((fact) => fact.label)).toEqual(["Υλικό", "Πάχος"]);
  });

  it("leaves the finishes' count to the finish list that shows them under it, and keeps it when there is no list", () => {
    const counted = { ...FITTINGS, keyFacts: [...FITTINGS.keyFacts, { label: "Φινιρίσματα", value: "3" }] };

    expect(fittingsStatements(counted, appLabel).facts.map((fact) => fact.label)).toEqual(["Προϊόντα"]);
    expect(fittingsStatements({ ...counted, colours: [] }, appLabel).facts.map((fact) => fact.label)).toEqual(["Φινιρίσματα", "Προϊόντα"]);
  });
});

describe("headCatalogue", () => {
  it("offers the head a catalogue only as a file to open: one sent on request is the files list's to ask for", () => {
    const hosted = download("Κατάλογος", { status: "available", url: "/downloads/test/catalogue.pdf" });

    expect(headCatalogue([download("Τεχνικό εγχειρίδιο"), hosted])).toEqual(hosted);
    expect(headCatalogue([download("Κατάλογος")])).toBeUndefined();
    expect(headCatalogue([download("Κατάλογος", { status: "available", url: "" })])).toBeUndefined();
    expect(headCatalogue([download("Τεχνικό εγχειρίδιο", { status: "available", url: "/downloads/test/manual.pdf" })])).toBeUndefined();
  });
});

describe("heroKeepsShape", () => {
  it("keeps a hero wider than the system's 3:2 in its own shape, so nothing at its sides is cut", () => {
    expect(heroKeepsShape(photo("h", { width: 1200, height: 600 }))).toBe(true);
    expect(heroKeepsShape(photo("h", { width: 1200, height: 800 }))).toBe(false);
    expect(heroKeepsShape(photo("h", { width: 800, height: 1000 }))).toBe(false);
  });
});

describe("catalogueOf", () => {
  it("finds the first document the record names a catalogue, in Greek or as the source writes it", () => {
    expect(catalogueOf([download("Τεχνικό εγχειρίδιο"), download("Κατάλογος"), download("Κατάλογος 2025")])?.label).toBe("Κατάλογος");
    expect(catalogueOf([download("Κατάλογος News 2024")])?.label).toBe("Κατάλογος News 2024");
    expect(catalogueOf([download("Λήψη του καταλόγου")])?.label).toBe("Λήψη του καταλόγου");
    expect(catalogueOf([download("Catalogue Octo X")])?.label).toBe("Catalogue Octo X");
  });

  it("finds none among documents that are not a catalogue", () => {
    expect(catalogueOf([download("Τεχνικό εγχειρίδιο"), download("Φύλλο δεδομένων")])).toBeUndefined();
    expect(catalogueOf([])).toBeUndefined();
  });
});

describe("finishDots", () => {
  const eleven = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k"].map(finish);

  it("shows four finishes, then counts the rest", () => {
    expect(FINISH_DOTS).toBe(4);
    const dots = finishDots(eleven);

    expect(dots.shown.map((dot) => dot.name)).toEqual(["Finish a", "Finish b", "Finish c", "Finish d"]);
    expect(dots.rest).toBe(7);
  });

  it("shows every finish when there are no more than the limit, and nothing for none", () => {
    expect(finishDots(eleven.slice(0, 4))).toEqual({ shown: eleven.slice(0, 4), rest: 0 });
    expect(finishDots([])).toEqual({ shown: [], rest: 0 });
    expect(finishDots(eleven, 2).rest).toBe(9);
  });

  it("takes only a positive whole number of finishes to show", () => {
    expect(() => finishDots(eleven, 0)).toThrow(RangeError);
    expect(() => finishDots(eleven, 1.5)).toThrow(RangeError);
  });
});

describe("hasSizeRows", () => {
  it("says whether the record states a size row, on a surface or without one", () => {
    expect(hasSizeRows(FITTINGS)).toBe(false);
    expect(hasSizeRows(collection({ formats: { _: [{ format: "30×60", thickness: `8${NB}mm`, codes: {} }] } }))).toBe(true);
    expect(hasSizeRows(collection({ formats: { s1: [] } }))).toBe(false);
  });
});

describe("fittingsSections", () => {
  const all = { photos: true, configurator: true, similar: true };

  it("lists the sections the page shows, in the layout's order, with the page index's labels", () => {
    const view: CollectionView = {
      ...FITTINGS,
      formats: { _: [{ format: "30×60", thickness: `8${NB}mm`, codes: {} }] },
      editorial: { title: "Η σειρά δοκιμής", body: "Κείμενο δοκιμής.", image: null },
      downloads: [download("Κατάλογος")],
    };

    expect(fittingsSections(view, all)).toEqual([
      { id: "photos", label: "Φωτογραφίες" },
      { id: "products", label: "Προϊόντα" },
      { id: "sizes", label: "Μεγέθη" },
      { id: "configurator", label: "Διαμόρφωση" },
      { id: "editorial", label: "Η συλλογή" },
      { id: "documents", label: "Αρχεία" },
      { id: "similar", label: "Παρόμοιες συλλογές" },
    ]);
  });

  it("lists only what the record and the page have", () => {
    expect(fittingsSections(FITTINGS, { photos: false, configurator: false, similar: false })).toEqual([{ id: "products", label: "Προϊόντα" }]);
    expect(fittingsSections(MINIMAL, { photos: false, configurator: false, similar: false })).toEqual([]);
  });
});
