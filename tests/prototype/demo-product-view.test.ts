// The demo dataset's products as the content layer's ProductView, so that they stand on the one product sheet: the adapter
// carries each field an entry states into the view's field for it, formatted as the site formats it, and invents nothing.
// One fixture per demo kind (a furniture model with sizes, a thin model, a decor, and a decor whose thickness the source
// prints two ways), then the dataset's own nine products. The fixtures' values are test values; their photographs are the
// dataset's files, since a demo address names a vendored file.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { byId, demo } from "@/components/ds-preview/demo/data";
import { DEMO_PRODUCT_SLUGS, demoProductPage, demoProductView, type DemoPlace } from "@/components/prototype/demo-product-view";
import { DECOR_PAGES, modelHref } from "@/components/prototype/demo-addresses";
import type { ProductView } from "@/lib/content";

/** The non-breaking space between a value and its unit, as the views write it. */
const NB = " ";
const highline = byId(demo.models, "highline", "model");
const [PHOTO_A, PHOTO_B] = (highline.gallery ?? []).map((image) => image.src);
const SWATCH = highline.finishes?.[0]?.swatch ?? "";
const THIN_PHOTO = byId(demo.models, "flow", "model").image ?? "";

const BACK = { href: "/categories/furniture", label: "Έπιπλα μπάνιου" };
const PIERRE_VIVE = { slug: "pierre-vive", name: "Pierre Vive", href: "/collections/pierre-vive" };
const place = (slug: string, extra: Partial<DemoPlace> = {}): DemoPlace => ({ slug, back: BACK, collection: null, related: [], ...extra });

/** A furniture model rich in what it states, with one size, its thickness and its codes. */
const FURNITURE = {
  id: "test-cabinet",
  kind: "model",
  name: "Test Cabinet",
  programme: "Πρόγραμμα δοκιμής",
  brand: "kronos",
  category: "furniture",
  type: { el: "Έπιπλο δοκιμής σε ενιαίο όγκο", en: "Test unit" },
  summary: { el: "Περίληψη δοκιμής.", en: "Test summary." },
  features: [{ el: "Χαρακτηριστικό δοκιμής", en: "Test feature" }],
  keyFacts: [{ label: { el: "Επένδυση", en: "Cladding" }, value: { el: "Υλικό δοκιμής", en: "Test material" } }],
  finishes: [
    { id: "f1", name: "Φινίρισμα δοκιμής", swatch: SWATCH, status: "documented", note: { el: "Όπως στη φωτογραφία", en: "As photographed" } },
    { id: "f2", name: { el: "Άλλο φινίρισμα", en: "Another finish" }, swatch: null, status: "unknown", note: { el: "Κατόπιν ερωτήματος", en: "On request" } },
  ],
  gallery: [
    { src: PHOTO_A, alt: { el: "Φωτογραφία δοκιμής Α", en: "Test photograph A" }, shown: [["washbasin", "Φινίρισμα δοκιμής", ""], ["wall", "Pierre Vive Morvan Noble", "120×280"]] },
    { src: PHOTO_B, alt: { el: "Φωτογραφία δοκιμής Β", en: "Test photograph B" } },
  ],
  format: "90×50",
  thickness: 12,
  codes: "TC-001–TC-004",
  scope: { included: [{ el: "Μέρος Α", en: "Part A" }], separate: [{ el: "Μέρος Β", en: "Part B" }], shown: [] },
  downloads: [
    { label: { el: "Φύλλο δοκιμής", en: "Test sheet" }, type: "PDF", size: "—", lang: "—", source: "Kronos", status: "request", url: "" },
  ],
  unknown: ["Χρόνος δοκιμής"],
  sources: [{ label: "Πηγή δοκιμής", file: "test.pdf" }],
};

/** A thin model: a name, a type, one summary, one photograph and the line on where its finish is shown. */
const THIN = {
  id: "test-basin",
  kind: "model",
  name: "Test Basin",
  programme: null,
  brand: "kronos",
  category: "sanitary",
  type: { el: "Νιπτήρας δοκιμής", en: "Test basin" },
  summary: { el: "Καμπύλος όγκος δοκιμής.", en: "A curved test volume." },
  finishNote: { el: "Στη φωτογραφία: χρώμα δοκιμής", en: "Shown in a test colour" },
  image: THIN_PHOTO,
  media: "context",
  alt: { el: "Νιπτήρας δοκιμής σε χώρο", en: "Test basin in a room" },
};

/** A decor of a collection: name, type, size, thickness, codes and one photograph. */
const DECOR = {
  id: "tv-decor",
  kind: "model",
  name: "Test Decor",
  collection: "pierre-vive",
  brand: "kronos",
  type: { el: "Διακοσμητικό δοκιμής", en: "Test decor" },
  format: "60×120",
  thickness: 9,
  codes: "TV001–TV004",
  image: PHOTO_B,
  media: "context",
};

/** A decor whose thickness the source prints two ways. */
const FLAGGED = { ...DECOR, id: "tv-mosaic", name: "Test Mosaic", flag: true };

const facts = (view: ProductView): string[][] => view.keyFacts.map((fact) => [fact.label, fact.value]);

describe("demoProductView, a furniture model with sizes", () => {
  const view = demoProductView(FURNITURE, place("test-cabinet"), "el");

  it("names the model, its brand and its way back, at its own address", () => {
    expect(view.id).toBe("test-cabinet");
    expect(view.slug).toBe("test-cabinet");
    expect(view.href).toBe("/products/test-cabinet");
    expect(view.alternates.el).toBe("/products/test-cabinet");
    expect(view.name).toBe("Test Cabinet");
    expect(view.brand).toEqual({ slug: "kronos", name: "Kronos", href: "/brands/kronos" });
    expect(view.collection).toBeNull();
    expect(view.back).toEqual({ ...BACK, external: false });
    expect(view.seo).toEqual({ title: "Test Cabinet", description: "Περίληψη δοκιμής." });
  });

  it("carries the type, the summary and the features in Greek", () => {
    expect(view.type).toBe("Έπιπλο δοκιμής σε ενιαίο όγκο");
    expect(view.summary).toBe("Περίληψη δοκιμής.");
    expect(view.features).toEqual(["Χαρακτηριστικό δοκιμής"]);
  });

  it("states the key facts, then the size, thickness and codes as printed, then the programme", () => {
    expect(facts(view)).toEqual([
      ["Επένδυση", "Υλικό δοκιμής"],
      ["Μέγεθος", `90×50${NB}cm`],
      ["Πάχος", `12${NB}mm`],
      ["Κωδικοί", "TC-001–TC-004"],
      ["Πρόγραμμα", "Πρόγραμμα δοκιμής"],
    ]);
  });

  it("keeps the finishes' three states and notes, and ties a finish to the photograph whose rows name it", () => {
    expect(view.finishes).toEqual([
      { id: "f1", name: "Φινίρισμα δοκιμής", swatch: expect.stringMatching(/^\/_next\/static\/media\//), status: "documented", note: "Όπως στη φωτογραφία", image: 0 },
      { id: "f2", name: "Άλλο φινίρισμα", swatch: null, status: "unknown", note: "Κατόπιν ερωτήματος" },
    ]);
  });

  it("gives the photographs their alt text and «Στη φωτογραφία» rows, a row linked only to a collection with a page", () => {
    expect(view.gallery.map((image) => image?.alt)).toEqual(["Φωτογραφία δοκιμής Α", "Φωτογραφία δοκιμής Β"]);
    expect(view.gallery[0]?.shown).toEqual([
      { role: "washbasin", product: "Φινίρισμα δοκιμής", size: null },
      { role: "wall", product: "Pierre Vive Morvan Noble", size: "120×280", href: "/collections/pierre-vive" },
    ]);
    expect(view.gallery[1]?.shown).toBeUndefined();
    expect(view.media.card).toEqual(view.gallery[0]);
    expect(view.imageMode).toBe("context");
  });

  it("carries the set's scope and the files, a file on request with no address", () => {
    expect(view.scope).toEqual({ included: ["Μέρος Α"], separate: ["Μέρος Β"], shown: [] });
    expect(view.downloads).toEqual([{ label: "Φύλλο δοκιμής", type: "PDF", size: "—", lang: "—", source: "Kronos", status: "request", url: "" }]);
    expect(view.enquiry).toEqual({ types: ["info"], href: "#enquiry" });
  });

  it("leaves out what the entry does not state, and what no view shows: its unknown list and its sources", () => {
    expect(view.formats).toEqual([]);
    expect(view.formatLegend).toEqual([]);
    expect(view.technical).toBeUndefined();
    expect(view.related).toEqual([]);
    expect(JSON.stringify(view)).not.toContain("Χρόνος δοκιμής");
    expect(JSON.stringify(view)).not.toContain("test.pdf");
  });
});

describe("demoProductView, a thin model", () => {
  const view = demoProductView(THIN, place("test-basin", { back: { href: "/categories/sanitary", label: "Είδη υγιεινής" } }), "el");

  it("shows its one photograph with the line on its finish as the caption", () => {
    expect(view.gallery).toEqual([{ src: expect.stringMatching(/^\/_next\/static\/media\//), width: expect.any(Number), height: expect.any(Number), alt: "Νιπτήρας δοκιμής σε χώρο", caption: "Στη φωτογραφία: χρώμα δοκιμής" }]);
    expect(view.media.card).toEqual(view.gallery[0]);
  });

  it("states its type and summary and nothing more: no programme, finishes, sizes, codes, files or features", () => {
    expect(view.type).toBe("Νιπτήρας δοκιμής");
    expect(view.summary).toBe("Καμπύλος όγκος δοκιμής.");
    expect(view.keyFacts).toEqual([]);
    expect(view.finishes).toEqual([]);
    expect(view.features).toEqual([]);
    expect(view.downloads).toEqual([]);
    expect(view.scope).toBeUndefined();
    expect(view.back).toEqual({ href: "/categories/sanitary", label: "Είδη υγιεινής", external: false });
  });
});

describe("demoProductView, a decor", () => {
  const view = demoProductView(DECOR, place("pierre-vive-decor", { back: { href: "/categories/tiles", label: "Πλακάκια" }, collection: PIERRE_VIVE }), "el");

  it("belongs to its collection and states its size, thickness and codes as printed", () => {
    expect(view.collection).toEqual(PIERRE_VIVE);
    expect(view.type).toBe("Διακοσμητικό δοκιμής");
    expect(facts(view)).toEqual([
      ["Μέγεθος", `60×120${NB}cm`],
      ["Πάχος", `9${NB}mm`],
      ["Κωδικοί", "TV001–TV004"],
    ]);
  });

  it("has no summary of its own, and names itself, its type and its collection in the photograph's alt text", () => {
    expect(view.summary).toBe("");
    expect(view.gallery.map((image) => [image?.alt, image?.caption])).toEqual([["Test Decor, Διακοσμητικό δοκιμής (Pierre Vive)", undefined]]);
  });

  it("shows no thickness for a decor whose thickness the source prints two ways", () => {
    const flagged = demoProductView(FLAGGED, place("pierre-vive-mosaic", { collection: PIERRE_VIVE }), "el");
    expect(facts(flagged)).toEqual([
      ["Μέγεθος", `60×120${NB}cm`],
      ["Κωδικοί", "TV001–TV004"],
    ]);
  });
});

describe("demoProductView, at its boundary", () => {
  it("refuses an entry of another shape, naming the field", () => {
    expect(() => demoProductView({ id: "x", brand: "kronos", type: "Τύπος" }, place("x"), "el")).toThrow(/name/);
    expect(() => demoProductView({ ...THIN, finishes: [{ id: "a", name: "A", swatch: null, status: "maybe" }] }, place("x"), "el")).toThrow(/status/);
  });
});

describe("the dataset's products", () => {
  const page = (slug: string): ProductView => {
    const view = demoProductPage(slug, "el");
    if (view === null) throw new Error(`no demo product ${slug}`);
    return view;
  };

  it("are the three models with a page and the six Pierre Vive decors, each at the address the listings link to", () => {
    expect(DEMO_PRODUCT_SLUGS).toEqual(["dave-cabinet-highline", "dave-cabinet-backwall", "flow", ...DECOR_PAGES.map((decor) => decor.slug)]);
    expect(DEMO_PRODUCT_SLUGS).toHaveLength(9);
    for (const id of ["highline", "backwall", "flow"]) expect(DEMO_PRODUCT_SLUGS.map((slug) => page(slug).href)).toContain(modelHref(id, "el"));
    for (const decor of DECOR_PAGES) expect(page(decor.slug).href).toBe(modelHref(decor.id, "el"));
  });

  it("answer nothing for a slug no demo product has", () => {
    expect(demoProductPage("no-such", "el")).toBeNull();
    expect(demoProductPage("zucchetti-zox564", "el")).toBeNull();
  });

  it("give Highline its five photographs, its finish tied to the photograph that names it, its facts, scope and files", () => {
    const view = page("dave-cabinet-highline");
    expect(view.id).toBe("highline");
    expect(view.gallery).toHaveLength(5);
    expect(view.finishes.map((finish) => [finish.id, finish.status, finish.image])).toEqual([
      ["morvan-noble", "documented", 0],
      ["other", "unknown", undefined],
    ]);
    expect(view.keyFacts.map((fact) => fact.label)).toEqual(["Τύπος", "Επένδυση", "Άνοιγμα", "Πρόγραμμα"]);
    expect(view.scope?.included).toHaveLength(3);
    expect(view.downloads.map((download) => [download.status, download.url === ""])).toEqual([
      ["available", false],
      ["request", true],
    ]);
    expect(view.back).toEqual({ href: "/categories/furniture", label: "Έπιπλα μπάνιου", external: false });
  });

  it("relate the two models of one programme to each other, and Flow, of none, to nothing", () => {
    expect(page("dave-cabinet-highline").related.map((card) => card.href)).toEqual(["/products/dave-cabinet-backwall"]);
    expect(page("dave-cabinet-backwall").related.map((card) => card.href)).toEqual(["/products/dave-cabinet-highline"]);
    expect(page("flow").related).toEqual([]);
  });

  it("give Backwall its programme as a fact and its finish line as the caption", () => {
    const view = page("dave-cabinet-backwall");
    expect(facts(view)).toEqual([["Πρόγραμμα", "Kover Bathroom"]]);
    expect(view.gallery[0]?.caption).toBe("Στη φωτογραφία: Pierre Vive Brionne Noble");
    expect(page("flow").back).toEqual({ href: "/categories/sanitary", label: "Είδη υγιεινής", external: false });
  });

  it("put each decor under Pierre Vive and Πλακάκια, with the collection's other decors beside it", () => {
    const view = page("pierre-vive-vestige");
    expect(view.collection).toEqual(PIERRE_VIVE);
    expect(view.back).toEqual({ href: "/categories/tiles", label: "Πλακάκια", external: false });
    expect(facts(view)).toEqual([
      ["Μέγεθος", `60×120${NB}cm`],
      ["Πάχος", `9${NB}mm`],
      ["Κωδικοί", "PV136–PV139"],
    ]);
    expect(view.related.map((card) => card.href)).toEqual(DECOR_PAGES.filter((decor) => decor.id !== "pv-vestige").map((decor) => modelHref(decor.id, "el")));
    expect(facts(page("pierre-vive-mosaico-3x3")).map(([label]) => label)).toEqual(["Μέγεθος", "Κωδικοί"]);
  });
});

describe("the demo products in English (round 17)", () => {
  it("give the same product at its English address, with the English text the entry holds and the English labels", () => {
    const view = demoProductView(DECOR, place("pierre-vive-decor", { collection: PIERRE_VIVE }), "en");
    expect(view.type).toBe("Test decor");
    expect(facts(view)).toEqual([
      ["Size", `60×120${NB}cm`],
      ["Thickness", `9${NB}mm`],
      ["Codes", "TV001–TV004"],
    ]);
    expect(view.gallery.map((image) => image?.alt)).toEqual(["Test Decor, Test decor (Pierre Vive)"]);
  });

  it("link the dataset's products in English: the way back, the collection and the related products", () => {
    const view = demoProductPage("pierre-vive-vestige", "en");
    expect(view?.href).toBe("/en/products/pierre-vive-vestige");
    expect(view?.back).toEqual({ href: "/en/categories/tiles", label: "Tiles", external: false });
    expect(view?.collection?.href).toBe("/en/collections/pierre-vive");
    expect(view?.related.every((card) => card.href.startsWith("/en/products/"))).toBe(true);
    expect(view?.keyFacts.map((fact) => fact.label)).toEqual(["Size", "Thickness", "Codes"]);
    expect(demoProductPage("no-such", "en")).toBeNull();
  });
});
