// The Scavolini Poetica import: the mapping of the collected kitchen records (scraping/SCAVOLINI/POETICA/records, tracked in
// git) onto the site's records. The real records are read, so a new composition or a new printed string that the Greek
// wording lacks fails here as it stops the import.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BrandSchema, CollectionSchema, ProductSchema } from "../../lib/content/schemas/records.ts";
import { colourName, shownColours } from "../../scripts/lib/scraped/colours.ts";
import { mapBrand, mapCollection, mapProduct } from "../../scripts/lib/scraped/map-record.ts";
import { planMedia } from "../../scripts/lib/scraped/media-plan.ts";
import { SCAVOLINI_POETICA } from "../../scripts/lib/scraped/scavolini-poetica.ts";
import type { MapContext, ScrapedBrand, ScrapedCollection, ScrapedFinish, ScrapedProduct } from "../../scripts/lib/scraped/types.ts";

const FOLDER = join(import.meta.dirname, "..", "..", "scraping", "SCAVOLINI", "POETICA");
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

const brand = readJson<ScrapedBrand>(join(FOLDER, "records", "brand", "scavolini.json"));
const collection = readJson<ScrapedCollection>(join(FOLDER, "records", "collection", "scavolini-poetica.json"));
const products = readdirSync(join(FOLDER, "records", "product"))
  .filter((name) => name.endsWith(".json"))
  .sort()
  .map((name) => readJson<ScrapedProduct>(join(FOLDER, "records", "product", name)));

const categories = readJson<{ id: string; specs: { key: string; el: string; en: string }[] }[]>(join(FOLDER, "..", "..", "schemas", "categories.json"));
const specLabels = Object.fromEntries((categories.find((entry) => entry.id === "kitchens")?.specs ?? []).map((spec) => [spec.key, { el: spec.el, en: spec.en }]));

const swatchByCode = new Map(
  shownColours(collection.colours, SCAVOLINI_POETICA)
    .filter((finish) => finish.swatchFile !== null && finish.optionCode !== null)
    .map((finish) => [finish.optionCode ?? "", `/media/scavolini/finishes/${finish.id}.webp`]),
);
const context: MapContext = { copy: SCAVOLINI_POETICA, folder: "scraping/SCAVOLINI/POETICA", brandLegal: brand.legal, specLabels, swatchByCode };

const finish = (over: Partial<ScrapedFinish>): ScrapedFinish => ({
  id: "x",
  name: "X",
  code: null,
  optionCode: null,
  baseMaterial: null,
  swatchFile: null,
  imageFile: null,
  status: "documented",
  appliesTo: "ANTA LACCATO SP.2,2 CM",
  note: null,
  ...over,
});

const onlyProduct = (): ScrapedProduct => {
  const [source] = products;
  if (source === undefined) throw new Error("the Poetica records hold no product");
  return source;
};

describe("colours", () => {
  it("shows the colours under a door type the wording knows, and leaves out the colour chart's extra names", () => {
    const shown = shownColours(collection.colours, SCAVOLINI_POETICA);
    expect(shown).toHaveLength(155);
    expect(collection.colours).toHaveLength(186);
    expect(shown.every((colour) => colour.note?.startsWith("Catalogue page"))).toBe(true);
    expect(collection.colours.filter((colour) => !shown.includes(colour)).every((colour) => colour.note?.startsWith("Colour chart page"))).toBe(true);
  });

  it("shows every colour of a supplier with no door types", () => {
    const all = [finish({ id: "a" }), finish({ id: "b", appliesTo: null })];
    expect(shownColours(all, { ...SCAVOLINI_POETICA, composition: undefined })).toEqual(all);
  });

  it("names a colour as the supplier writes it, and takes the Italian name where the English column holds Chinese", () => {
    expect(colourName(finish({ name: "Pecan Ash" }))).toBe("Pecan Ash");
    expect(colourName(finish({ name: "墨黑色", note: "Catalogue page 58; Italian name INK BLACK; the group is read from the page layout" }))).toBe("INK BLACK");
    expect(colourName(finish({ name: "Soft米色", note: "Catalogue page 58; Italian name SOFT BEIGE; the group is read" }))).toBe("SOFT BEIGE");
    expect(() => colourName(finish({ name: "混凝土", note: null }))).toThrow(/Latin letters/);
  });

  it("leaves no shown name written in anything but Latin letters", () => {
    for (const colour of shownColours(collection.colours, SCAVOLINI_POETICA)) expect(colourName(colour)).toMatch(/^[\p{Script=Latin}\d .'’_*-]+$/u);
  });
});

describe("mapBrand and mapCollection", () => {
  const record = mapCollection(collection, context);

  it("writes review records that validate against the site schemas", () => {
    expect(BrandSchema.parse(mapBrand(brand, context)).name).toBe("Scavolini");
    expect(CollectionSchema.parse(record).status).toBe("review");
    expect(record.flags).toBeUndefined();
  });

  it("lists the colours by door type, each with its SCAV code as the note, and a swatch only where the supplier gave one", () => {
    expect(record.colours).toHaveLength(155);
    const pecanAsh = record.colours.find((colour) => colour.id === "pecan-ash-scav-1029-anta-telaio-legno-sp-2-3-cm");
    expect(pecanAsh).toMatchObject({ name: "Pecan Ash", note: { el: "SCAV 1029", en: "SCAV 1029" }, swatch: null });
    expect(pecanAsh?.group?.en).toBe("Wooden frame door, 2.3 cm thick");
    expect(record.colours.filter((colour) => colour.swatch !== null).map((colour) => colour.note?.en)).toEqual(expect.arrayContaining(["SCAV 996", "SCAV 1030", "SCAV 1031"]));
    expect(new Set(record.colours.map((colour) => colour.group?.en)).size).toBe(16);
  });

  it("follows the catalogue for the Pecan swatch: the picture belongs to SCAV 996, and Pecan Ash has none", () => {
    expect(record.colours.find((colour) => colour.note?.en === "SCAV 996")?.swatch).toMatch(/\.webp$/);
    expect(record.colours.filter((colour) => colour.name === "Pecan Ash").every((colour) => colour.swatch === null)).toBe(true);
    expect(record.unknown?.some((sentence) => sentence.startsWith("Resolved 2026-10-08"))).toBe(true);
  });

  it("states the sentence about the chart's colours as the site treats them, and no longer the record's", () => {
    const sentences = record.unknown ?? [];
    expect(sentences.some((sentence) => sentence.startsWith("The colour chart has "))).toBe(false);
    expect(sentences.some((sentence) => sentence.includes("31 colours that no catalogue swatch has"))).toBe(true);
  });

  it("uses the Greek the supplier prints for the introduction, two sentences, and its English counterpart", () => {
    expect(record.intro.el).toBe(
      "Είναι η ένωση σχεδιασμού, λειτουργικότητας και ευεξίας. Το αποτέλεσμα μιας αισθητικής αναζήτησης που μας οδήγησε στην ουσία των σχημάτων και στην κομψή ισορροπία μεταξύ χρωματικών αντιθέσεων εμπνευσμένων από τον κόσμο της φύσης.",
    );
    expect(record.intro.en.startsWith("Poetica embraces a harmonious blend")).toBe(true);
    expect(record.summary).toEqual({ el: "Ζεστασιά και παράδοση.", en: "Tradition and warmth." });
  });

  it("holds the must-haves with the fourth translated, and the four door descriptions in Greek and English", () => {
    expect(record.facts).toHaveLength(5);
    expect(record.facts[0]?.el).toBe(
      "Τα κύρια σημεία του Poetica: 1. Πόρτα με πλαίσιο - Ξύλο φράξου σε απόχρωση Pecan; 2. Πόρτα με πλαίσιο - Ριγέ σατινέ γυαλί; 3. Πόρτα με πλαίσιο - ξύλο φράξου σε λευκή απόχρωση Riso; 4. Πόρτα με πλαίσιο - Iron Grey Ash",
    );
    expect(record.facts[1]?.en.startsWith("Frame door - Pecan Ash. Natural Aesthetics.")).toBe(true);
    expect(record.facts[1]?.en).not.toMatch(/catalogue page/);
    expect(record.facts[1]?.el).toMatch(/^Πόρτα με πλαίσιο - Pecan Ash\./);
  });

  it("publishes no warranty, price or delivery claim", () => {
    const text = JSON.stringify({ ...record, sources: [] });
    expect(text).not.toMatch(/No Problem|warranty|εγγύηση|60 months|60 μήνες/i);
    expect(text).not.toMatch(/€|price|τιμή|delivery|χρόνο[ςι] παράδοσης|lead time/i);
  });

  it("gives the designer as printed, the card, the hero and the editorial photograph, and the catalogue as a request", () => {
    expect(record.keyFacts[0]).toEqual({ label: { el: "Σχεδιασμός", en: "Design" }, value: "Design Vuesse" });
    expect(record.media.card).toMatchObject({ src: "/media/scavolini/poetica/card.webp", rights: "review" });
    expect(record.editorial?.image).toMatchObject({ src: "/media/scavolini/poetica/editorial.webp", rights: "review" });
    expect(record.downloads.every((download) => download.status === "request" && download.file === null)).toBe(true);
    expect(record.downloads[0]?.label).toEqual({ el: "Λήψη του καταλόγου", en: "Download the catalogue" });
  });
});

describe("mapProduct", () => {
  const records = products.map((product) => mapProduct(product, context));
  const named = (name: string) => records.find((record) => record.name === name);

  it("maps all nine compositions to records that validate", () => {
    expect(records.map((record) => record.name).sort()).toEqual(["Poetica 1", "Poetica 2", "Poetica 3", "Poetica 3.1", "Poetica 4", "Poetica 4.1", "Poetica 5", "Poetica 6", "Poetica 7"]);
    for (const record of records) expect(ProductSchema.parse(record).status).toBe("review");
  });

  it("shows each composition as a scene photograph in context mode, captioned with what it shows, and names the composition in the alt text", () => {
    for (const record of records) {
      expect(record.imageMode).toBe("context");
      const [image] = record.gallery;
      expect(image?.rights).toBe("review");
      expect(image?.alt.el.startsWith(`${record.name}: `)).toBe(true);
      expect(image?.caption).toEqual(record.summary);
    }
  });

  it("translates every caption the page prints in English, and keeps names and codes as printed", () => {
    expect(named("Poetica 1")?.summary?.el).toBe("Σύνθεση με νησίδα, ξύλινες πόρτες με πλαίσιο Pecan Ash και πόρτες PET microdecor Space Black");
    expect(named("Poetica 1")?.type).toEqual({ el: "Σύνθεση με νησίδα", en: "Composition with island" });
    expect(named("Poetica 7")?.type.el).toBe("Σύνθεση σχήματος Π");
  });

  it("lists in «Στη φωτογραφία» the parts of the composition by finish, only those the legend prints", () => {
    expect(named("Poetica 1")?.gallery[0]?.shown).toEqual([
      { role: "Ξύλινη πόρτα με πλαίσιο", product: "Pecan Ash SCAV 1029", size: null },
      { role: "Πόρτα", product: "Space Black SCAV 1031", size: null },
      { role: "Σκελετός", product: "Seagull Grey SCAV 380", size: null },
      { role: "Συρτάρια και καλάθια", product: "Delhi SCAV 930", size: null },
    ]);
    expect(named("Poetica 4")?.finishes.map((option) => option.name)).toEqual(["Iron Grey Ash"]);
  });

  it("groups a composition's finishes by the part they are for, and shares the collection's swatch for the same code", () => {
    const first = named("Poetica 1");
    expect(first?.finishes.map((option) => [option.group?.en, option.note?.en])).toEqual([
      ["Wooden frame door", "SCAV 1029"],
      ["Door", "SCAV 1031"],
      ["Structure", "SCAV 380"],
      ["Drawers and baskets", "SCAV 930"],
    ]);
    expect(first?.finishes[1]?.swatch).toMatch(/^\/media\/scavolini\/finishes\/.+\.webp$/);
    expect(first?.finishes[0]?.swatch).toBeNull();
  });

  it("writes the legend as key facts with Greek labels, leaves out every null spec and a spec that repeats the type", () => {
    const first = named("Poetica 1");
    expect(first?.keyFacts.map((row) => row.label.el)).toEqual(["Υλικό πορτών", "Σκελετός", "Πάγκος εργασίας", "Συρτάρια και καλάθια", "Σύστημα χειρολαβών"]);
    expect(first?.keyFacts.find((row) => row.label.en === "Worktop")?.value).toEqual({
      el: "Πάχος 2 cm, Cosmolite Star Green, προφίλ 3D59",
      en: "2 cm thick Cosmolite Star Green, profile 3D59",
    });
    expect(named("Poetica 3.1")?.keyFacts.find((row) => row.label.en === "Worktop")?.value).toMatchObject({ el: "Πάχος 1,2 cm, Pietra Avorio Abitum, προφίλ 3M59 D.63,8 cm" });
  });

  it("gives no scope and no dimensions, holds the catalogue as a request and the supplier's gaps in unknown", () => {
    for (const record of records) {
      expect(record.scope).toBeUndefined();
      expect(record.downloads.every((download) => download.status === "request" && download.file === null)).toBe(true);
      expect(JSON.stringify({ ...record, sources: [] })).not.toMatch(/No Problem|warranty|εγγύηση/i);
      expect(record.keyFacts.some((row) => row.label.en === "Dimensions")).toBe(false);
      expect(record.unknown?.some((sentence) => /dimensions/i.test(sentence))).toBe(true);
    }
  });

  it("uses the Greek the supplier prints for a caption when it differs from the English, and translates when it repeats it", () => {
    const source = onlyProduct();
    expect(mapProduct({ ...source, printedDescriptionEl: "Σύνθεση με νησίδα της Scavolini" }, context).summary?.el).toBe("Σύνθεση με νησίδα της Scavolini");
    expect(mapProduct({ ...source, printedDescriptionEl: source.printedDescription }, context).summary?.el).toMatch(/^Σύνθεση με νησίδα/);
  });

  it("stops on a caption, a legend value or a part the wording lacks", () => {
    const source = onlyProduct();
    expect(() => mapProduct({ ...source, printedDescription: "Linear composition, a new door", printedDescriptionEl: null }, context)).toThrow(/no Greek for description/);
    expect(() => mapProduct({ ...source, specs: { ...source.specs, worktop: "a worktop nobody wrote" } }, context)).toThrow(/no Greek for worktop/);
    expect(() => mapProduct({ ...source, finishes: source.finishes.map((entry) => ({ ...entry, appliesTo: "NEW PART" })) }, context)).toThrow(/no wording for the part/);
  });
});

describe("planMedia", () => {
  const jobs = planMedia(collection, products, SCAVOLINI_POETICA);

  it("converts the card, the hero, the editorial photograph, the swatches the colours show and one scene photograph per composition", () => {
    const targets = jobs.map((job) => job.to);
    expect(targets).toEqual(expect.arrayContaining(["/media/scavolini/poetica/card.webp", "/media/scavolini/poetica/hero.webp", "/media/scavolini/poetica/editorial.webp"]));
    expect(targets.filter((target) => target.startsWith("/media/scavolini/scavolini-poetica-"))).toHaveLength(9);
    expect(targets.filter((target) => target.startsWith("/media/scavolini/finishes/")).length).toBeGreaterThanOrEqual(3);
  });

  it("names no file that two sources would write", () => {
    expect(new Set(jobs.map((job) => job.to)).size).toBe(jobs.length);
  });
});
