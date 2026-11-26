// components/templates/collection/tile/model.ts, the tile layout's rules, pure: which photograph goes to which part of
// the page, what the about split says, which tabs the range band has and what its slabs show, the page index, the
// similar collections chosen and the facts their cards count. Every value is a test value, not a fact of any product.
import { describe, expect, it } from "vitest";
import { familyOf, headStatements } from "@/components/templates/collection/model";
import { OPENER_MIN_RATIO, OPENER_MIN_WIDTH, openerShape, rowEdges, similarCollections } from "@/components/templates/collection/shared/model";
import {
  aboutText,
  BAND_MIN_RATIO,
  rangeHeading,
  rangeTabs,
  showsAbout,
  slabOptions,
  suitsBand,
  tabKeyTarget,
  tilePhotos,
  tileSections,
} from "@/components/templates/collection/tile/model";
import { siteTranslator } from "@/components/pages/messages";
import { countedFacts } from "@/components/pages/record-collection-card";
import type { Application, CollectionView, ImageView } from "@/lib/content";
import { collection, FITTINGS, MINIMAL, photo, TILE } from "./collection-fixtures";

const collectionWords = siteTranslator("el", "site.collection");
const words = { t: collectionWords, common: siteTranslator("el", "site.common") };
const cardWords = { collection: collectionWords, units: siteTranslator("el", "site.units") };

const NB = " ";
const tall = (name: string, extra: Partial<ImageView> = {}): ImageView => photo(name, { width: 800, height: 1000, ...extra });
const landscape = (name: string, extra: Partial<ImageView> = {}): ImageView => photo(name, { width: 2100, height: 900, ...extra });
const srcs = (images: readonly ImageView[]): string[] => images.map((image) => image.src.replace("/media/test/", "").replace(".webp", ""));
const TILES = familyOf("tiles");
const appLabel = (application: Application): string => application;

describe("suitsBand", () => {
  it("takes a photograph for the wide band only when a 21:9 crop keeps at least three quarters of its height", () => {
    expect(BAND_MIN_RATIO / (21 / 9)).toBeGreaterThanOrEqual(0.75);
    expect(suitsBand(landscape("w"))).toBe(true);
    expect(suitsBand(photo("p", { width: 1750, height: 1000 }))).toBe(true);
    expect(suitsBand(photo("p", { width: 1700, height: 1000 }))).toBe(false);
    expect(suitsBand(photo("p", { width: 1300, height: 1000 }))).toBe(false);
    expect(suitsBand(tall("t"))).toBe(false);
  });
});

describe("openerShape", () => {
  it("opens a hero at least 4:3 wide across the window, and a portrait or square one as a split", () => {
    expect(OPENER_MIN_RATIO).toBeCloseTo(4 / 3);
    expect(openerShape(photo("h", { width: 1600, height: 1140 }))).toBe("wide");
    expect(openerShape(photo("h", { width: 1200, height: 900 }))).toBe("wide");
    expect(openerShape(photo("h", { width: 1199, height: 900 }))).toBe("split");
    expect(openerShape(photo("h", { width: 1000, height: 1000 }))).toBe("split");
    expect(openerShape(photo("h", { width: 658, height: 980 }))).toBe("split");
  });

  it("opens a landscape hero narrower than the least width as a split, so that a small file is never stretched across the window", () => {
    expect(OPENER_MIN_WIDTH).toBe(1200);
    expect(openerShape(photo("h", { width: 1200, height: 600 }))).toBe("wide");
    expect(openerShape(photo("h", { width: 1600, height: 1140 }))).toBe("wide");
    expect(openerShape(photo("h", { width: 1199, height: 600 }))).toBe("split");
    expect(openerShape(photo("h", { width: 900, height: 450 }))).toBe("split");
  });
});

describe("tilePhotos", () => {
  it("opens with the hero, bands the wide photograph, gives the first portrait to the about split and the rest to the row", () => {
    const view = collection({ media: { hero: tall("hero"), card: tall("card"), portraits: [tall("p1"), tall("p2")], wide: landscape("w") } });
    const photos = tilePhotos(view);

    expect(photos.opener?.src).toBe("/media/test/hero.webp");
    expect(photos.band?.src).toBe("/media/test/w.webp");
    expect(srcs(photos.about)).toEqual(["p1"]);
    expect(srcs(photos.gallery)).toEqual(["p2", "card"]);
  });

  it("keeps a wide photograph that is portrait-shaped out of the band: it joins the row", () => {
    const view = collection({ media: { hero: tall("hero"), card: tall("hero"), portraits: [tall("p1"), tall("p2")], wide: tall("w") } });
    const photos = tilePhotos(view);

    expect(photos.band).toBeNull();
    expect(srcs(photos.about)).toEqual(["p1"]);
    expect(srcs(photos.gallery)).toEqual(["p2", "w"]);
  });

  it("bands a landscape photograph that is not declared wide when the record has no wide one", () => {
    const view = collection({ media: { hero: tall("hero"), card: tall("card"), portraits: [landscape("p1"), tall("p2")] } });
    const photos = tilePhotos(view);

    expect(photos.band?.src).toBe("/media/test/p1.webp");
    expect(srcs(photos.about)).toEqual(["p2", "card"]);
    expect(photos.gallery).toEqual([]);
  });

  it("gives the about split the editorial's own photograph when the record has an editorial", () => {
    const view = collection({
      media: { hero: tall("hero"), card: tall("hero"), portraits: [tall("p1"), tall("p2")], wide: tall("p3") },
      editorial: { title: "Τίτλος δοκιμής", body: "Κείμενο δοκιμής.", image: tall("ed") },
    });
    const photos = tilePhotos(view);

    expect(srcs(photos.about)).toEqual(["ed"]);
    expect(srcs(photos.gallery)).toEqual(["p1", "p2", "p3"]);
  });

  it("keeps the editorial's own caption and rows when its file also fills another slot", () => {
    const own = tall("ed", { caption: "Λεζάντα του κειμένου", shown: [{ role: "floor", product: "Πλακάκι δοκιμής c1", size: null, href: "#range" }] });
    const view = collection({
      media: { hero: tall("hero"), card: tall("hero"), portraits: [tall("ed"), tall("p2")] },
      editorial: { title: "Τίτλος δοκιμής", body: "Κείμενο δοκιμής.", image: own },
    });
    const photos = tilePhotos(view);

    expect(photos.about[0]).toEqual(own);
    expect(srcs(photos.about)).toEqual(["ed", "p2"]);
  });

  it("pairs the last two photographs in the about split rather than leave one alone in a row", () => {
    const view = collection({ media: { hero: tall("hero"), card: tall("hero"), portraits: [tall("p1"), tall("p2")] } });
    const photos = tilePhotos(view);

    expect(srcs(photos.about)).toEqual(["p1", "p2"]);
    expect(photos.gallery).toEqual([]);
  });

  it("shows each file once and leaves out what is missing", () => {
    const view = collection({ media: { hero: tall("hero"), card: tall("hero"), portraits: [null, tall("hero")], wide: null } });
    expect(tilePhotos(view)).toEqual({ opener: tall("hero"), about: [], band: null, gallery: [] });
  });

  it("opens without a photograph when the record has no hero, and keeps its other photographs for the page", () => {
    const view = collection({ media: { hero: null, card: tall("card"), portraits: [tall("p1"), tall("p2")] } });
    const photos = tilePhotos(view);

    expect(photos.opener).toBeNull();
    expect(srcs(photos.about)).toEqual(["p1"]);
    expect(srcs(photos.gallery)).toEqual(["p2", "card"]);
  });

  it("gives a record with one photograph its opener only", () => {
    expect(tilePhotos(MINIMAL)).toEqual({ opener: MINIMAL.media.hero, about: [], band: null, gallery: [] });
  });
});

describe("the about split", () => {
  it("is titled by the editorial when the record has one, else «Η συλλογή»", () => {
    const editorial = { eyebrow: "Στο σπίτι", title: "Τίτλος δοκιμής", body: "Κείμενο δοκιμής.", image: null, link: { label: "Σύνδεσμος", href: "/x", external: false } };
    expect(aboutText(collection({ editorial }), words)).toEqual({ kicker: "Στο σπίτι", title: "Τίτλος δοκιμής", body: "Κείμενο δοκιμής.", link: editorial.link });
    expect(aboutText(TILE, words)).toEqual({ title: "Η συλλογή" });
  });

  it("shows when the record has a photograph, a text, a fact or a line on what is missing for it, and not otherwise", () => {
    const none = { opener: null, about: [], band: null, gallery: [] };
    const bare = collection({ summary: "Μόνο περίληψη." });
    const statements = headStatements(bare, appLabel, collectionWords);

    expect(showsAbout(bare, none, statements, undefined)).toBe(false);
    expect(showsAbout(bare, { ...none, about: [tall("p1")] }, statements, undefined)).toBe(true);
    expect(showsAbout(bare, none, statements, "Λείπουν στοιχεία.")).toBe(true);
    expect(showsAbout(TILE, none, headStatements(TILE, appLabel, collectionWords), undefined)).toBe(true);
    expect(showsAbout(collection({ editorial: { title: "Τ", body: "Κ", image: null } }), none, statements, undefined)).toBe(true);
  });
});

describe("the range band", () => {
  it("chooses colours with the explorer's detail, then sizes, for colours on surfaces with material images", () => {
    expect(rangeTabs(TILE, TILES, words)).toEqual([
      { id: "colours", label: "Χρώματα" },
      { id: "sizes", label: "Μεγέθη και πάχη" },
    ]);
    expect(rangeHeading(TILE, TILES, words)).toBe("Χρώματα και επιφάνειες");
  });

  it("lists the surfaces in a tab of their own when no material image ties them to the colours", () => {
    const view = { ...TILE, material: {}, formats: {} };
    expect(rangeTabs(view, TILES, words).map((tab) => tab.id)).toEqual(["colours", "surfaces"]);
  });

  it("names the options in the source's own word, and shows the sizes of a record without surfaces", () => {
    const textures = collection({
      category: "tiles",
      colours: [
        { id: "t1", name: "TEXTURE ONE", swatch: "/media/test/t1.webp", status: "documented", group: "Υφές" },
        { id: "t2", name: "TEXTURE TWO", swatch: "/media/test/t2.webp", status: "documented", group: "Υφές" },
      ],
      formats: { _: [{ format: "160x320 cm", thickness: `12${NB}mm`, codes: {} }] },
    });
    expect(rangeTabs(textures, TILES, words)).toEqual([
      { id: "colours", label: "Υφές" },
      { id: "sizes", label: "Μεγέθη και πάχη" },
    ]);
    expect(rangeHeading(textures, TILES, words)).toBe("Υφές");
  });

  it("has a heading for surfaces alone or sizes alone, and no tab for a record without range data", () => {
    const surfaces = collection({ category: "tiles", surfaces: [{ id: "s1", name: "Surface One", thickness: [] }] });
    const sizes = collection({ category: "tiles", formats: { _: [{ format: "30×60", thickness: `8${NB}mm`, codes: {} }] } });

    expect(rangeTabs(surfaces, TILES, words)).toEqual([{ id: "surfaces", label: "Επιφάνειες" }]);
    expect(rangeHeading(surfaces, TILES, words)).toBe("Επιφάνειες");
    expect(rangeTabs(sizes, TILES, words)).toEqual([{ id: "sizes", label: "Μεγέθη και πάχη" }]);
    expect(rangeHeading(sizes, TILES, words)).toBe("Μεγέθη και πάχη");
    expect(rangeTabs(MINIMAL, TILES, words)).toEqual([]);
  });
});

describe("slabOptions", () => {
  // The slab's own frame (13.5rem at 4:5), the largest it is drawn: the record gives no pixel size for a material image.
  const slab = (src: string) => ({ src, width: 216, height: 270, alt: "" });

  const notIn = (surface: string) => `Όχι σε ${surface}`;

  it("shows each colour's material image on the chosen surface", () => {
    expect(slabOptions(TILE, "s1", notIn)).toEqual([
      { value: "c1", name: "Option c1", swatch: slab("/media/test/m-c1-s1.webp"), status: "documented" },
      { value: "c2", name: "Option c2", swatch: slab("/media/test/m-c2-s1.webp"), status: "unknown" },
    ]);
  });

  it("shows a colour's own picture where the pair has none, and a colour the surface's codes leave out as not offered on it (round 17, wave 3)", () => {
    // c2 has no code on s2: SensiTerre's Grana colours under Matte - R10 + PTV.
    expect(slabOptions(TILE, "s2", notIn)).toEqual([
      { value: "c1", name: "Option c1", swatch: slab("/media/test/m-c1-s2.webp"), status: "documented" },
      { value: "c2", name: "Option c2", swatch: slab("/media/test/c2.webp"), status: "unavailable", note: "Όχι σε Surface Two" },
    ]);
  });

  it("judges no colour by a surface whose sizes carry no codes, and keeps a colour the record already marks unavailable as it is", () => {
    const uncoded = { ...TILE, formats: { s1: [{ format: "60×120", thickness: "6 mm", codes: {} }], s2: [] } };
    expect(slabOptions(uncoded, "s2", notIn).map((option) => option.status)).toEqual(["documented", "unknown"]);
    const marked = { ...TILE, colours: [TILE.colours[0], { ...TILE.colours[1], status: "unavailable" as const, note: "Εκτός παραγωγής" }] };
    expect(slabOptions(marked, "s2", notIn)[1]).toMatchObject({ status: "unavailable", note: "Εκτός παραγωγής" });
  });

  it("shows each colour's own swatch when the slabs choose nothing, with the record's note", () => {
    const view = collection({ colours: [{ id: "a", name: "A", swatch: "/media/test/a.webp", status: "unavailable", note: "Όχι σε 60×60" }, { id: "b", name: "B", swatch: null, status: "documented" }] });
    expect(slabOptions(view, null)).toEqual([
      { value: "a", name: "A", swatch: slab("/media/test/a.webp"), status: "unavailable", note: "Όχι σε 60×60" },
      { value: "b", name: "B", swatch: null, status: "documented" },
    ]);
  });
});

describe("tabKeyTarget", () => {
  it("moves to the next and the previous tab with the arrow keys, wrapping, and to the ends with Home and End", () => {
    expect(tabKeyTarget("ArrowRight", 0, 3)).toBe(1);
    expect(tabKeyTarget("ArrowRight", 2, 3)).toBe(0);
    expect(tabKeyTarget("ArrowLeft", 0, 3)).toBe(2);
    expect(tabKeyTarget("Home", 2, 3)).toBe(0);
    expect(tabKeyTarget("End", 0, 3)).toBe(2);
    expect(tabKeyTarget("ArrowDown", 0, 3)).toBeNull();
    expect(tabKeyTarget("Enter", 1, 3)).toBeNull();
  });
});

describe("rowEdges", () => {
  it("says whether the row overflows and whether it stands at either end, allowing the browser's rounding", () => {
    expect(rowEdges({ scrollLeft: 0, clientWidth: 1000, scrollWidth: 1000 })).toEqual({ overflows: false, atStart: true, atEnd: true });
    expect(rowEdges({ scrollLeft: 0, clientWidth: 1000, scrollWidth: 1800 })).toEqual({ overflows: true, atStart: true, atEnd: false });
    expect(rowEdges({ scrollLeft: 400, clientWidth: 1000, scrollWidth: 1800 })).toEqual({ overflows: true, atStart: false, atEnd: false });
    expect(rowEdges({ scrollLeft: 799.5, clientWidth: 1000, scrollWidth: 1800 })).toEqual({ overflows: true, atStart: false, atEnd: true });
  });
});

describe("tileSections", () => {
  it("lists the sections the page shows, in the layout's order, with the page index's labels", () => {
    const all = { about: true, photos: true, configurator: true, similar: true };
    expect(tileSections(TILE, all, words)).toEqual([
      { id: "about", label: "Η συλλογή" },
      { id: "photos", label: "Φωτογραφίες" },
      { id: "range", label: "Χρώματα" },
      { id: "configurator", label: "Διαμόρφωση" },
      { id: "documents", label: "Τεχνικά και αρχεία" },
      { id: "similar", label: "Παρόμοιες συλλογές" },
    ]);
    expect(tileSections({ ...FITTINGS, category: "tiles" }, { ...all, photos: false, configurator: false }, words).map((entry) => entry.id)).toEqual(["about", "range", "products", "similar"]);
    expect(tileSections(MINIMAL, { about: false, photos: false, configurator: false, similar: false }, words)).toEqual([]);
  });
});

describe("similarCollections", () => {
  const tile = (slug: string, sub: string | null): CollectionView => collection({ id: slug, slug, name: slug, category: "tiles", sub });
  const candidates = [tile("a", "stone"), tile("b", null), tile("self", "stone"), tile("c", "wood"), tile("d", "stone"), collection({ id: "t", slug: "t", category: "taps" }), tile("e", null), tile("f", "wood")];

  it("offers up to four other collections of the same category, those of the same sub-category first, in the given order", () => {
    expect(similarCollections(tile("self", "stone"), candidates).map((view) => view.slug)).toEqual(["a", "d", "b", "c"]);
    expect(similarCollections(tile("self", null), candidates).map((view) => view.slug)).toEqual(["a", "b", "c", "d"]);
    expect(similarCollections(tile("self", "stone"), candidates, 2).map((view) => view.slug)).toEqual(["a", "d"]);
  });

  it("offers nothing to a record without a category", () => {
    expect(similarCollections(collection({ category: null }), [collection({ id: "x", slug: "x", category: null })])).toEqual([]);
  });
});

describe("countedFacts", () => {
  it("counts the record's colours, sizes, surfaces and thicknesses, leaving out what it has none of", () => {
    expect(countedFacts(TILE, cardWords)).toEqual(["2 χρώματα", "2 μεγέθη", "2 επιφάνειες", "2 πάχη"]);
    const one = collection({
      category: "tiles",
      colours: [{ id: "c", name: "C", swatch: null, status: "documented" }],
      formats: { _: [{ format: "30×60", thickness: `8${NB}mm`, codes: {} }, { format: "30×60", thickness: `8${NB}mm`, codes: {}, grip: true }] },
      thickness: [`8${NB}mm`],
    });
    expect(countedFacts(one, cardWords)).toEqual(["1 χρώμα", "1 μέγεθος", "1 πάχος"]);
    expect(countedFacts(MINIMAL, cardWords)).toEqual([]);
  });

  it("counts the options in the source's own word", () => {
    const texture = (id: string) => ({ id, name: id, swatch: null, status: "documented" as const, group: "Υφές" });
    const textures = collection({ category: "tiles", colours: [texture("t1"), texture("t2")] });
    expect(countedFacts(textures, cardWords)).toEqual(["2 υφές"]);
  });
});

describe("in English (round 17)", () => {
  const en = { t: siteTranslator("en", "site.collection"), common: siteTranslator("en", "site.common") };
  const enCards = { collection: en.t, units: siteTranslator("en", "site.units") };

  it("titles the about split, the range band and the page index in English", () => {
    expect(aboutText(TILE, en)).toEqual({ title: "The collection" });
    expect(rangeTabs(TILE, TILES, en)).toEqual([
      { id: "colours", label: "Colours" },
      { id: "sizes", label: "Sizes and thicknesses" },
    ]);
    expect(rangeHeading(TILE, TILES, en)).toBe("Colours and surfaces");
    expect(tileSections(TILE, { about: true, photos: true, configurator: true, similar: true }, en).map((entry) => entry.label)).toEqual([
      "The collection",
      "Photographs",
      "Colours",
      "Configuration",
      "Technical and files",
      "Similar collections",
    ]);
  });

  it("counts a card's facts with the English units, one and many", () => {
    expect(countedFacts(TILE, enCards)).toEqual(["2 colours", "2 sizes", "2 surfaces", "2 thicknesses"]);
    const one = collection({ category: "tiles", colours: [{ id: "c", name: "C", swatch: null, status: "documented" }], thickness: [`8${NB}mm`] });
    expect(countedFacts(one, enCards)).toEqual(["1 colour", "1 thickness"]);
  });
});
