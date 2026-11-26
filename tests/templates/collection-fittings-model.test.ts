// components/templates/collection/fittings/model.ts, the fittings layout's rules, pure: which use a product's type line
// names and so which group it joins, the groups in their fixed order, which photograph goes where (each file once), the
// designer the head states under the name and the facts it leaves for the list, the catalogue the head offers, the
// finishes a cell shows, and the page index. Every value is a test value, not a fact of any product.
import { describe, expect, it } from "vitest";
import {
  catalogueOf,
  CELL_SIZES,
  designerOf,
  editorialShowsPhoto,
  FINISH_DOTS,
  finishDots,
  fittingsPhotos,
  fittingsSections,
  fittingsStatements,
  groupAnchor,
  hasSizeRows,
  HEAD_PHOTO_SIZES,
  HEAD_PHOTO_SIZES_EARLY,
  headCatalogue,
  headFrame,
  heroKeepsShape,
  holdsThreeDElement,
  productGroups,
  useGroupOf,
} from "@/components/templates/collection/fittings/model";
import { siteTranslator } from "@/components/pages/messages";
import type { Application, CardFinishView, CollectionView, DownloadView, EditorialView, ImageView } from "@/lib/content";
import { card, collection, FITTINGS, MINIMAL, photo } from "./collection-fixtures";

const t = siteTranslator("el", "site.collection");
const common = siteTranslator("el", "site.common");

const NB = " ";
const appLabel = (application: Application): string => application;
const srcs = (images: readonly ImageView[]): string[] => images.map((image) => image.src.replace("/media/test/", "").replace(".webp", ""));
const download = (label: string, extra: Partial<DownloadView> = {}): DownloadView => ({ label, type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "", ...extra });
const finish = (id: string): CardFinishView => ({ name: `Finish ${id}`, swatch: `/media/test/${id}.webp` });
/** A hero the window-wide frame does not suit: taller than wide. */
const portrait = (name: string): ImageView => photo(name, { width: 1123, height: 1600 });

/** A length of a `sizes` value at a window this wide, in px: «366px», «24vw» or «calc(50vw - 19px)». */
function lengthAt(value: string, windowWidth: number): number {
  const calc = /^calc\((\S+) - (\S+)\)$/u.exec(value);
  if (calc !== null) return lengthAt(calc[1] ?? "", windowWidth) - lengthAt(calc[2] ?? "", windowWidth);
  if (value.endsWith("vw")) return (Number.parseFloat(value) * windowWidth) / 100;
  if (value.endsWith("px")) return Number.parseFloat(value);
  throw new Error(`no length in «${value}»`);
}

/** The slot a `sizes` value gives at a window this wide, in px: its first entry whose min-width the window meets. */
function slotAt(sizes: string, windowWidth: number): number {
  for (const entry of sizes.split(", ")) {
    const condition = /^\(min-width: (\d+)px\) (.+)$/u.exec(entry);
    if (condition === null) return lengthAt(entry, windowWidth);
    if (windowWidth >= Number(condition[1])) return lengthAt(condition[2] ?? "", windowWidth);
  }
  throw new Error(`«${sizes}» gives no slot at ${windowWidth}px`);
}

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
    const groups = productGroups(items, t);

    expect(groups.map((group) => [group.id, group.title, group.items.map((item) => item.id)])).toEqual([
      ["basin", "Νιπτήρας", ["c", "e"]],
      ["shower", "Ντους", ["b"]],
      ["bath", "Μπανιέρα", ["d"]],
      ["other", "Άλλα είδη", ["a"]],
    ]);
  });

  it("leaves out a use no product names, and gives no group for no products", () => {
    expect(productGroups([card("x", { type: "Μπαταρία μπιντέ" })], t).map((group) => group.id)).toEqual(["bidet"]);
    expect(productGroups([], t)).toEqual([]);
  });

  it("puts a product whose record lists its uses in each of them, and reads the type line only when it lists none (S-04)", () => {
    const listed = [
      card("p", { type: "Νιπτήρας, μπανιέρα", uses: ["basin", "bath"] }),
      card("q", { type: "Χωνευτή μπαταρία μπάνιου-ντους", uses: ["bath", "shower"] }),
      card("r", { type: "Μπαταρία νιπτήρα" }),
    ];

    expect(productGroups(listed, t).map((group) => [group.id, group.items.map((item) => item.id)])).toEqual([
      ["basin", ["p", "r"]],
      ["shower", ["q"]],
      ["bath", ["p", "q"]],
    ]);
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

  it("opens with a 2:1 hero of 1200 pixels across the window, as before", () => {
    const hero = photo("hero", { width: 1200, height: 600 });
    expect(fittingsPhotos(collection({ media: { hero, card: photo("card") } }))).toEqual({ opener: hero, head: photo("card"), row: [] });
  });

  it("opens with no photograph for a hero the window-wide frame does not suit, which stands alone in the head", () => {
    const hero = portrait("hero");
    expect(fittingsPhotos(collection({ media: { hero, card: hero } }))).toEqual({ opener: null, head: hero, row: [] });
  });

  it("leads the row with such a hero when the record has other photographs, so that none stands alone and each shows once", () => {
    const photos = fittingsPhotos(collection({ media: { hero: portrait("hero"), card: photo("card") } }));

    expect(photos.opener).toBeNull();
    expect(photos.head).toBeNull();
    expect(srcs(photos.row)).toEqual(["hero", "card"]);
  });

  it("keeps a landscape hero too small for the window out of the opener", () => {
    const hero = photo("hero", { width: 900, height: 450 });
    expect(fittingsPhotos(collection({ media: { hero, card: hero } }))).toEqual({ opener: null, head: hero, row: [] });
  });

  it("leaves such a hero to the editorial's section when it is the editorial's own photograph", () => {
    const hero = portrait("ed");
    const view = collection({ media: { hero, card: photo("card") }, editorial: { title: "Τ", body: "Κ", image: hero } });
    expect(fittingsPhotos(view)).toEqual({ opener: null, head: photo("card"), row: [] });
  });
});

describe("headFrame", () => {
  it("frames a landscape photograph in the head's 3:2 and a square or portrait one in the system's 4:5", () => {
    expect(headFrame(photo("p", { width: 1200, height: 1000 }))).toBe("3x2");
    expect(headFrame(photo("p", { width: 1000, height: 1000 }))).toBe("4x5");
    expect(headFrame(portrait("p"))).toBe("4x5");
  });
});

describe("editorialShowsPhoto", () => {
  const editorial = (image: ImageView | null): EditorialView => ({ title: "Τ", body: "Κ", image });

  it("leaves the editorial's photograph out when the opener shows the same file, so that the page shows it once", () => {
    const hero = photo("hero", { width: 1200, height: 600 });
    const view = collection({ media: { hero, card: photo("card") }, editorial: editorial(hero) });

    expect(editorialShowsPhoto(editorial(hero), fittingsPhotos(view))).toBe(false);
  });

  it("shows it anywhere else, and keeps the frame's placeholder for an editorial without one, as before", () => {
    const wide = { opener: photo("hero", { width: 1200, height: 600 }) };

    expect(editorialShowsPhoto(editorial(photo("card")), wide)).toBe(true);
    expect(editorialShowsPhoto(editorial(null), wide)).toBe(true);
    expect(editorialShowsPhoto(editorial(portrait("hero")), { opener: null })).toBe(true);
  });
});

describe("the images' slots", () => {
  // The widths Chromium draws, floored to a tenth of a pixel, by window width, with no scrollbar (a phone's, or an
  // overlay one; a classic scrollbar makes each a little narrower): a product cell is a half, a third or a quarter of the
  // page's column less the grid's hairlines; the head's photograph is the column to 1050px, five twelfths of it beside
  // the words from 1051px.
  const CELLS = [[390, 175.5], [760, 355.7], [761, 237.1], [800, 249.3], [1050, 327.6], [1051, 245.7], [1440, 337.1], [1560, 365.3], [1920, 363.7]] as const;
  const HEADS = [[390, 354], [600, 564], [1030, 968.2], [1050, 987], [1051, 398.5], [1440, 546], [1560, 591.5], [1920, 587.5]] as const;
  // A head that stands in two columns from 761px (one that opens the page, or sanitary ware's and accessories'),
  // measured on Flaminia App's head.
  const EARLY_HEADS = [[390, 354], [600, 564], [760, 714.4], [761, 288.5], [800, 303.3], [1030, 390.5], [1050, 398.1], [1051, 398.5], [1440, 546], [1560, 591.5], [1920, 587.5]] as const;

  it.each(CELLS)("declares a product cell's image at a %ipx window at least as wide as it is drawn, %fpx, and not much wider", (windowWidth, drawn) => {
    const slot = slotAt(CELL_SIZES, windowWidth);

    expect(slot).toBeGreaterThanOrEqual(drawn);
    expect(slot).toBeLessThan(drawn * 1.05);
  });

  it.each(HEADS)("declares the head's photograph at a %ipx window at least as wide as it is drawn, %fpx, and not much wider", (windowWidth, drawn) => {
    const slot = slotAt(HEAD_PHOTO_SIZES, windowWidth);

    expect(slot).toBeGreaterThanOrEqual(drawn);
    expect(slot).toBeLessThan(drawn * 1.05);
  });

  it.each(EARLY_HEADS)("declares an early-splitting head's photograph at a %ipx window at least as wide as it is drawn, %fpx, and not much wider", (windowWidth, drawn) => {
    const slot = slotAt(HEAD_PHOTO_SIZES_EARLY, windowWidth);

    expect(slot).toBeGreaterThanOrEqual(drawn);
    expect(slot).toBeLessThan(drawn * 1.05);
  });
});

describe("the head's statements", () => {
  it("takes the designer from the key facts, to state once under the name, and leaves the rest for the list", () => {
    const statements = fittingsStatements(FITTINGS, appLabel, t);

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
    const statements = fittingsStatements(view, appLabel, t);

    expect(statements.designer).toBeUndefined();
    expect(statements.facts.map((fact) => fact.label)).toEqual(["Υλικό", "Πάχος"]);
  });

  it("leaves the finishes' count to the finish list that shows them under it, and keeps it when there is no list", () => {
    const counted = { ...FITTINGS, keyFacts: [...FITTINGS.keyFacts, { label: "Φινιρίσματα", value: "3" }] };

    expect(fittingsStatements(counted, appLabel, t).facts.map((fact) => fact.label)).toEqual(["Προϊόντα"]);
    expect(fittingsStatements({ ...counted, colours: [] }, appLabel, t).facts.map((fact) => fact.label)).toEqual(["Φινιρίσματα", "Προϊόντα"]);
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

  it("never offers a hosted price list or list of spare parts as the catalogue", () => {
    expect(headCatalogue([download("Τιμοκατάλογος 2025", { status: "available", url: "/downloads/test/prices.pdf" })])).toBeUndefined();
    expect(headCatalogue([download("Κατάλογος ανταλλακτικών", { status: "available", url: "/downloads/test/parts.pdf" })])).toBeUndefined();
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

  it("takes neither a price list nor a list of spare parts for the catalogue, though their names hold the word", () => {
    expect(catalogueOf([download("Τιμοκατάλογος 2025")])).toBeUndefined();
    expect(catalogueOf([download("Κατάλογος ανταλλακτικών")])).toBeUndefined();
    expect(catalogueOf([download("Κατάλογος τιμών")])).toBeUndefined();
    expect(catalogueOf([download("Spare parts catalogue")])).toBeUndefined();
    expect(catalogueOf([download("Τιμοκατάλογος 2025"), download("Κατάλογος ανταλλακτικών"), download("Κατάλογος 2025")])?.label).toBe("Κατάλογος 2025");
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

    expect(fittingsSections(view, all, t, common)).toEqual([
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
    expect(fittingsSections(FITTINGS, { photos: false, configurator: false, similar: false }, t, common)).toEqual([{ id: "products", label: "Προϊόντα" }]);
    expect(fittingsSections(MINIMAL, { photos: false, configurator: false, similar: false }, t, common)).toEqual([]);
  });
});

describe("in English (round 17)", () => {
  const en = siteTranslator("en", "site.collection");
  const enCommon = siteTranslator("en", "site.common");

  it("groups English type lines by the same uses, titled in English", () => {
    const items = [
      card("a", { type: "Deck-mounted mixer" }),
      card("b", { type: "Built-in shower mixer" }),
      card("c", { type: "Single-hole basin mixer" }),
      card("d", { type: "Five-hole bath mixer" }),
      card("e", { type: "Basin spout" }),
      card("f", { type: "Bidet mixer" }),
      card("g", { type: "Sink mixer" }),
      card("h", { type: "Bathroom accessory" }),
    ];
    expect(productGroups(items, en).map((group) => [group.id, group.title, group.items.map((item) => item.id)])).toEqual([
      ["basin", "Washbasin", ["c", "e"]],
      ["bidet", "Bidet", ["f"]],
      ["shower", "Shower", ["b"]],
      ["bath", "Bath", ["d"]],
      ["kitchen", "Kitchen", ["g"]],
      ["other", "Other items", ["a", "h"]],
    ]);
  });

  it("knows the designer by an English label too, and labels the page index in English", () => {
    expect(designerOf(collection({ keyFacts: [{ label: "Designers", value: "Two Designers" }] }))?.value).toBe("Two Designers");
    expect(designerOf(collection({ keyFacts: [{ label: "Design", value: "Studio Test" }] }))?.value).toBe("Studio Test");
    expect(fittingsStatements(FITTINGS, appLabel, en).facts.map((fact) => fact.label)).toEqual(["Products"]);
    expect(fittingsSections(FITTINGS, { photos: true, configurator: true, similar: true }, en, enCommon).map((entry) => entry.label)).toEqual([
      "Photographs",
      "Products",
      "Configuration",
      "Similar collections",
    ]);
  });
});

// A tile collection that also sells a 3D element (a brick, as Faces & Figures does) is a set of different pieces, so
// its products stand in the kinds its maker names on each type line, in the order their first piece comes in the
// record, the 3D element last; each group's title is its type line as the record writes it.
describe("productGroups by type line", () => {
  const set = [
    card("body", { name: "Body", type: "Χειροποίητο τρισδιάστατο στοιχείο της Δοκιμής" }),
    card("ears", { name: "Ears", type: "Διακοσμητικά στοιχεία" }),
    card("eyes", { name: "Eyes", type: "Διακοσμητικά στοιχεία" }),
    card("face", { name: "Face", type: "Face" }),
    card("figure", { name: "Figure", type: "Figure" }),
    card("mouths", { name: "Mouths", type: "ΔΙΑΚΟΣΜΗΤΙΚΑ ΣΤΟΙΧΕΙΑ" }),
  ];

  it("groups the products by their type line, in the order of first appearance, the 3D elements last in a kind of their own", () => {
    expect(productGroups(set, t, "types").map((group) => [group.id, group.title, group.items.map((item) => item.id)])).toEqual([
      ["type-1", "Διακοσμητικά στοιχεία", ["ears", "eyes", "mouths"]],
      ["type-2", "Face", ["face"]],
      ["type-3", "Figure", ["figure"]],
      ["type-4", "Τρισδιάστατα στοιχεία", ["body"]],
    ]);
  });

  it("reads a 3D element in English as in Greek, and puts every 3D element in the one kind", () => {
    const english = [card("b", { type: "Handcrafted 3D element by Test" }), card("a", { type: "Decorative Elements" }), card("c", { type: "Τρισδιάστατο στοιχείο" })];
    const enWords = siteTranslator("en", "site.collection");
    expect(productGroups(english, enWords, "types").map((group) => [group.title, group.items.map((item) => item.id)])).toEqual([
      ["Decorative Elements", ["a"]],
      ["3D elements", ["b", "c"]],
    ]);
    expect(holdsThreeDElement(english)).toBe(true);
    expect(holdsThreeDElement([card("x", { type: "Διακοσμητικό" }), card("y", { type: "Σοβατεπί" })])).toBe(false);
  });

  it("anchors each kind under the products section", () => {
    expect(groupAnchor("type-2")).toBe("products-type-2");
  });
});
