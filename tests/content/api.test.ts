// lib/content/api.ts: the content layer's async, language-first API, through which every page reads its records. Views
// carry the components' prop names, with every Localized already a string, numbers formatted for the language and
// references resolved one level deep to cards and final hrefs; page views add alternates and seo. A record that does
// not exist (or is hidden by the stage) comes back as null. In the review stage a null inside a declared row reads
// [PLACEHOLDER], so that the reviewer sees the gap; a published record holds none.
import { describe, expect, it, vi } from "vitest";
import { createContentApi } from "@/lib/content/api";
import { ProductSchema } from "@/lib/content/schemas/records";
import type { Locale } from "@/lib/content/constants";
import type { ContentSource } from "@/lib/content/source";
import { createMemorySource } from "@/lib/content/sources/memory";
import { contentFiles, memoryPublicFiles, removeIn, setIn } from "./fixtures";
import type { Files } from "./fixtures";

const P = "[PLACEHOLDER]";
const NB = " ";

function review(files: Files = contentFiles()) {
  return createContentApi(createMemorySource(files), { stage: "review" });
}

/** The published set with brand B, its collection and product, and story 2 kept in review: hidden in production. */
function productionFiles(): Files {
  let files = contentFiles("production");
  for (const file of ["brands/brand-b.json", "collections/brand-b-collection-1.json", "products/brand-b-product-1.json", "moodboard/story-2.json"]) {
    files = setIn(files, file, ["status"], "review");
  }
  return setIn(files, "pages/home.json", ["collections", "items"], ["brand-a-collection-1"]);
}

function production(files: Files = productionFiles()) {
  return createContentApi(createMemorySource(files, { stage: "production" }), { stage: "production" });
}

describe("getSite", () => {
  it("resolves the company, navigation targets, footer, assist block and default metadata", async () => {
    const site = await review().getSite("el");
    expect(site.company).toEqual({ name: "Εταιρεία Δοκιμής", since: null, email: "info@example.test", web: "www.example.test", vat: null, gemi: null });
    expect(site.navigation.header.map((item) => [item.label, item.href])).toEqual([
      ["Brands", "/brands"],
      ["Συλλογές", "/collections"],
      ["Προϊόντα", "/products"],
      ["Επικοινωνία", "/contact"],
      ["Moodboard", "/moodboard"],
      ["Showrooms", "/showrooms"],
    ]);
    expect(site.navigation.footer[0]).toEqual({
      title: "Προϊόντα",
      items: [
        { id: "footer-brands", label: "Brands", href: "/brands", external: false },
        { id: "footer-brand-a", label: "Brand A", href: "/brands/brand-a", external: false },
      ],
    });
    expect(site.footer).toEqual({ line: `${P} Footer line`, social: [] });
    expect(site.assist).toEqual({ title: `${P} Assist title`, body: `${P} Assist text` });
    expect(site.seo).toEqual({ titleTemplate: "%s · Δοκιμή", description: `${P} Site description`, image: null });
  });

  it("speaks the page's language and prefixes English addresses", async () => {
    const site = await review().getSite("en");
    expect(site.navigation.header[1]).toEqual({ id: "collections", label: "Collections", href: "/en/collections", external: false });
    expect(site.navigation.footer[0]?.items[1]?.href).toBe("/en/brands/brand-a");
    expect(site.seo.titleTemplate).toBe("%s · Test");
  });

  it("resolves an external link as external", async () => {
    const files = setIn(contentFiles(), "site/navigation.json", ["footer", 1, "items", 0, "target"], { external: "https://maps.example.test/" });
    expect((await review(files).getSite("el")).navigation.footer[1]?.items[0]).toMatchObject({ href: "https://maps.example.test/", external: true });
  });
});

describe("getPage", () => {
  it("resolves Home: statement, actions with the contact query, five tiles, collection cards and the feature's subject", async () => {
    const home = await review().getPage("el", "home");
    expect(home).toMatchObject({
      key: "home",
      title: `${P} home page title`,
      href: "/",
      alternates: { el: "/", en: "/en", "x-default": "/" },
      seo: { title: `${P} home page metadata title`, description: `${P} home page metadata description` },
      opener: { image: null, caption: `${P} Home opener caption` },
      lead: `${P} Home lead`,
      actions: {
        primary: { label: `${P} Home primary action`, href: "/contact?type=showroom&showroom=peristeri#enquiry", external: false },
        secondary: { href: "/products", external: false },
      },
      tiles: { title: `${P} Home tiles title`, link: { href: "/brands" } },
      showrooms: { title: `${P} Home showrooms title` },
    });
    expect(home?.tiles.items.map((tile) => tile.href)).toEqual(["/brands", "/collections", "/products", "/moodboard", "/showrooms"]);
    expect(home?.tiles.items[0]).toEqual({ label: `${P} brands tile`, caption: `${P} brands tile caption`, image: null, href: "/brands" });
    expect(home?.collections.items.map((card) => card.id)).toEqual(["brand-a-collection-1", "brand-b-collection-1"]);
    expect(home?.collections.total).toBe(2);
    expect(home?.feature).toEqual({
      title: `${P} Home feature title`,
      image: null,
      caption: `${P} Home feature caption`,
      subject: {
        name: `${P} Collection A1`,
        href: "/collections/brand-a-collection-1",
        lead: `${P} Collection introduction, two sentences at most`,
        facts: [{ label: `${P} Key fact`, value: P }],
      },
    });
  });

  it("reads a product as the feature's subject, and English addresses in English", async () => {
    const files = setIn(contentFiles(), "pages/home.json", ["feature", "subject"], { type: "product", id: "brand-a-product-1" });
    const home = await review(files).getPage("en", "home");
    expect(home?.href).toBe("/en");
    expect(home?.actions.primary.href).toBe("/en/contact?type=showroom&showroom=peristeri#enquiry");
    expect(home?.feature.subject).toEqual({
      name: `${P} Product A1`,
      href: "/en/products/brand-a-product-1",
      lead: `${P} Product summary, one sentence`,
      facts: [{ label: `${P} Key fact`, value: P }],
    });
  });

  it("resolves About, Contact and the index pages", async () => {
    const api = review();
    const about = await api.getPage("el", "about");
    expect(about?.opener).toBeNull();
    expect(about?.blocks.map((block) => block.link?.href ?? null)).toEqual([null, "/showrooms"]);
    expect(about?.blocks[0]).toMatchObject({ eyebrow: `${P} About block 1 eyebrow`, title: `${P} About block 1 title`, image: null });
    expect(about?.facts).toEqual([{ label: `${P} About fact`, value: P }]);
    expect((await api.getPage("en", "contact"))?.enquiry).toEqual({ defaultType: "info" });
    expect(await api.getPage("en", "brands")).toEqual({
      key: "brands",
      title: `${P} brands page title`,
      intro: `${P} Brands page introduction`,
      href: "/en/brands",
      alternates: { el: "/brands", en: "/en/brands", "x-default": "/brands" },
      seo: { title: `${P} brands page metadata title`, description: `${P} brands page metadata description` },
    });
  });
});

describe("brands", () => {
  it("lists brand cards in recommended order: listing order first, then name", async () => {
    const list = await review().listBrands("el");
    expect(list.total).toBe(2);
    expect(list.items[0]).toEqual({ id: "brand-a", slug: "brand-a", name: `${P} Brand A`, summary: `${P} Brand summary`, href: "/brands/brand-a", image: null });
    expect(list.items.map((card) => card.id)).toEqual(["brand-a", "brand-b"]);
  });

  it("resolves a brand page with its collections and products as cards", async () => {
    const brand = await review().getBrand("el", "brand-a");
    expect(brand).toMatchObject({
      id: "brand-a",
      name: `${P} Brand A`,
      legal: `${P} Brand A legal name`,
      website: "https://brand-a.example.test/",
      body: [`${P} Brand introduction`],
      media: { card: null, hero: null },
      back: { label: "Brands", href: "/brands", external: false },
      enquiry: { types: ["info"], href: "#enquiry" },
      href: "/brands/brand-a",
      alternates: { el: "/brands/brand-a", en: "/en/brands/brand-a", "x-default": "/brands/brand-a" },
      seo: { title: `${P} Brand A`, description: `${P} Brand summary` },
    });
    expect(brand?.editorial).toMatchObject({ title: `${P} Brand A editorial title`, image: null });
    expect(brand?.collections).toEqual({ items: [expect.objectContaining({ id: "brand-a-collection-1" })], total: 1 });
    expect(brand?.products.items.map((card) => card.id)).toEqual(["brand-a-product-1", "brand-a-product-2"]);
    expect((await review().getBrand("en", "brand-b"))?.body).toEqual([]);
  });

  it("returns null for a slug that names no brand", async () => {
    expect(await review().getBrand("el", "brand-z")).toBeNull();
    expect(await review().getBrand("en", "../brand-a")).toBeNull();
  });
});

describe("collections", () => {
  it("lists collection cards with brand, facts, swatches and applications, filtered by brand or category", async () => {
    const api = review();
    const list = await api.listCollections("el");
    expect(list.items[0]).toEqual({
      id: "brand-a-collection-1",
      slug: "brand-a-collection-1",
      name: `${P} Collection A1`,
      brand: { slug: "brand-a", name: `${P} Brand A`, href: "/brands/brand-a" },
      summary: `${P} Collection card line`,
      facts: [`${P} Collection fact 1`, `${P} Collection fact 2`],
      colours: [
        { id: "colour-1", name: `${P} Option colour-1`, swatch: null, status: "unknown" },
        { id: "colour-2", name: `${P} Option colour-2`, swatch: null, status: "unknown" },
      ],
      applications: ["floor", "wall"],
      image: null,
      href: "/collections/brand-a-collection-1",
    });
    expect((await api.listCollections("el", { brand: "brand-b" })).items.map((card) => card.id)).toEqual(["brand-b-collection-1"]);
    expect((await api.listCollections("el", { category: "tiles" })).total).toBe(1);
  });

  it("shows a null inside a declared row as [PLACEHOLDER] in the review stage", async () => {
    const collection = await review().getCollection("el", "brand-a-collection-1");
    expect(collection?.formats["surface-1"]?.[0]).toEqual({ format: `${P} 120×280`, thickness: P, codes: { "colour-1": P, "colour-2": P } });
    expect(collection?.keyFacts).toEqual([{ label: `${P} Key fact`, value: P }]);
    // A technical row's null norm is a norm no one has read, as a null value is; a norm the source does not print is
    // stored "" and shows none (tests/content/technical-norms.test.ts).
    expect(collection?.technical?.rows[0]).toEqual({ label: `${P} Property`, norm: P, values: [P, P], span: true });
    expect(collection?.downloads[0]).toEqual({
      label: `${P} Collection A1 catalogue`,
      type: "PDF",
      size: "—",
      lang: "—",
      source: `${P} Manufacturer`,
      status: "request",
      url: "",
    });
    expect(collection).toMatchObject({
      brand: { slug: "brand-a", href: "/brands/brand-a" },
      back: { label: `${P} Brand A`, href: "/brands/brand-a", external: false },
      media: { card: null, hero: null, portraits: [null, null], wide: null },
      material: { "colour-1": { "surface-1": { src: null, swatch: null } } },
      enquiry: { types: ["samples", "info"], href: "#enquiry" },
      thickness: [],
      formatGroups: ["slab"],
    });
    expect(collection?.products.items.map((card) => card.id)).toEqual(["brand-a-product-1"]);
  });

  it("formats measured values for the language, as printed and never rounded", async () => {
    const greek = await production().getCollection("el", "brand-a-collection-1");
    expect(greek?.formats["surface-1"]).toEqual([
      { format: "120×280", thickness: `6${NB}mm`, codes: { "colour-1": "A1-001", "colour-2": "A1-002" } },
      { format: "60×120", thickness: `9${NB}mm`, codes: { "colour-1": "A1-011" }, label: "Badge 1", grip: true },
    ]);
    expect(greek?.formats["surface-2"]?.[0]?.note).toBe("Κείμενο: Row note");
    expect(greek?.surfaces[0]).toEqual({ id: "surface-1", name: "Surface 1", desc: "Κείμενο: Surface 1 description", thickness: [`6${NB}mm`, `9${NB}mm`] });
    expect(greek?.thickness).toEqual([`6${NB}mm`, `9${NB}mm`]);
    // Drawn with the figure joined to its unit by a non-breaking space, as every value of a record is.
    expect(greek?.technical?.rows[0]?.values).toEqual([`0,08${NB}%`, `0,08${NB}%`]);
    expect(greek?.formatLegend).toEqual([{ badge: "Badge 1", meaning: "Κείμενο: What badge 1 means" }]);
    const files = setIn(contentFiles("production"), "collections/brand-b-collection-1.json", ["status"], "published");
    expect((await production(files).getCollection("en", "brand-b-collection-1"))?.formats._?.[0]?.thickness).toBe(`8.5${NB}mm`);
    expect((await production(files).getCollection("el", "brand-b-collection-1"))?.formats._?.[0]?.thickness).toBe(`8,5${NB}mm`);
  });

  // A thickness the maker prints in another unit or order is stored as the printed text and shown unchanged in both
  // languages, since the content rules show a maker's figures exactly as printed: no unit is added, no comma turned
  // into a point. Only the space between a figure and the unit printed after it is drawn non-breaking, as in every
  // value of a record.
  it("shows a thickness stored as printed text unchanged in both languages, in the row, the surface and the collection", async () => {
    const stored = "mm. 15 (nobile 4 mm.)*";
    const printed = `mm. 15 (nobile 4${NB}mm.)*`;
    let files = setIn(contentFiles("production"), "collections/brand-b-collection-1.json", ["status"], "published");
    files = setIn(files, "collections/brand-b-collection-1.json", ["formats", "_", 0, "thickness"], stored);
    files = setIn(files, "collections/brand-b-collection-1.json", ["thickness"], [stored, "10 cm"]);
    for (const locale of ["el", "en"] as const) {
      const collection = await production(files).getCollection(locale, "brand-b-collection-1");
      expect(collection?.formats._?.[0]?.thickness).toBe(printed);
      expect(collection?.thickness).toEqual([printed, `10${NB}cm`]);
    }
  });

  // A configuration table and a code list, as a maker's sheet prints them, reach the page in its language: cells as
  // printed, a photograph not on file left out of the code's pictures and counted as pending.
  it("gives the page a configuration table and a code list in its language", async () => {
    const copy = (text: string) => ({ el: `Κείμενο: ${text}`, en: text });
    let files = setIn(contentFiles("production"), "collections/brand-b-collection-1.json", ["status"], "published");
    files = setIn(files, "collections/brand-b-collection-1.json", ["configurations"], {
      source: copy("Sheet"),
      complete: false,
      note: copy("Pages 41 to 46 unread"),
      columns: [{ key: "article", label: copy("Articles") }, { key: "overflowEn", label: copy("Overflow") }],
      rows: [{ cells: { article: "RIVA240 prof. 40", overflowEn: null } }],
    });
    files = setIn(files, "collections/brand-b-collection-1.json", ["codes"], {
      source: copy("Captions"),
      codes: [{ code: "riva225", photos: [{ src: null, width: null, height: null, alt: copy("riva225"), caption: copy("riva225 + riva227"), rights: "review" }] }],
      builds: [{ name: copy("3 layers"), facts: [copy("Frame 5.4 cm")] }],
    });
    const greek = await production(files).getCollection("el", "brand-b-collection-1");
    expect(greek?.configurations).toEqual({
      source: "Κείμενο: Sheet",
      complete: false,
      note: "Κείμενο: Pages 41 to 46 unread",
      columns: [{ key: "article", label: "Κείμενο: Articles" }, { key: "overflowEn", label: "Κείμενο: Overflow" }],
      rows: [{ cells: { article: "RIVA240 prof. 40", overflowEn: null } }],
    });
    expect(greek?.codes).toEqual({
      source: "Κείμενο: Captions",
      note: null,
      codes: [{ code: "riva225", images: [], pending: 1, captions: ["Κείμενο: riva225 + riva227"] }],
      builds: [{ name: "Κείμενο: 3 layers", facts: [`Κείμενο: Frame 5.4${NB}cm`] }],
    });
  });

  // A cell may be written in both languages, where the Greek page gives the printed words in Greek through the site's
  // word list (a sheet's «prof.» reads «βάθος» there); each page reads its own, the English page the printed text.
  it("gives each page a configuration cell written in both languages in its own language", async () => {
    let files = setIn(contentFiles("production"), "collections/brand-b-collection-1.json", ["status"], "published");
    files = setIn(files, "collections/brand-b-collection-1.json", ["configurations"], {
      source: { el: "Φύλλο", en: "Sheet" },
      complete: true,
      columns: [{ key: "article", label: { el: "Κωδικοί", en: "Articles" } }, { key: "overflowEn", label: { el: "Υπερχείλιση", en: "Overflow" } }],
      rows: [{ cells: { article: { el: "RIVA240 βάθος 40", en: "RIVA240 prof. 40" }, overflowEn: "NO" } }, { cells: { article: "RIVA140", overflowEn: null } }],
    });
    for (const [locale, article] of [["el", "RIVA240 βάθος 40"], ["en", "RIVA240 prof. 40"]] as const) {
      const collection = await production(files).getCollection(locale, "brand-b-collection-1");
      expect(collection?.configurations?.rows).toEqual([{ cells: { article, overflowEn: "NO" } }, { cells: { article: "RIVA140", overflowEn: null } }]);
    }
  });

  it("returns null for a slug that names no collection", async () => {
    expect(await review().getCollection("el", "brand-a")).toBeNull();
  });

  it("gives the cards on a collection's page the finishes their sources document, with the material images, and no other card", async () => {
    const swatch = "/media/products/brand-a-product-1/finish-1.webp";
    const files = setIn(contentFiles(), "products/brand-a-product-1.json", ["finishes"], [
      { id: "finish-1", name: "Finish one", swatch, status: "documented" },
      { id: "finish-2", name: { el: "Φινίρισμα δύο", en: "Finish two" }, swatch: null, status: "documented" },
      { id: "finish-3", name: "Finish three", swatch: null, status: "unknown" },
    ]);
    const api = createContentApi(createMemorySource(files, { publicFiles: memoryPublicFiles({ [swatch]: { size: 1 } }) }), { stage: "review" });

    expect((await api.getCollection("el", "brand-a-collection-1"))?.products.items[0]?.finishes).toEqual([
      { name: "Finish one", swatch },
      { name: "Φινίρισμα δύο", swatch: null },
    ]);
    expect((await api.getCollection("en", "brand-a-collection-1"))?.products.items[0]?.finishes?.[1]).toEqual({ name: "Finish two", swatch: null });
    expect((await api.listProducts("el", { collection: "brand-a-collection-1" })).items[0]).not.toHaveProperty("finishes");
    expect((await api.getBrand("el", "brand-a"))?.products.items[0]).not.toHaveProperty("finishes");
  });

  it("leaves the finishes out of a collection's card whose source documents none", async () => {
    expect((await review().getCollection("el", "brand-a-collection-1"))?.products.items[0]).not.toHaveProperty("finishes");
  });
});

describe("products", () => {
  it("lists product cards, filtered by brand, collection or category, sorted as asked", async () => {
    const api = review();
    const all = await api.listProducts("en");
    expect(all.items[0]).toEqual({
      id: "brand-a-product-1",
      slug: "brand-a-product-1",
      name: `${P} Product A1`,
      brand: { slug: "brand-a", name: `${P} Brand A`, href: "/en/brands/brand-a" },
      collection: { slug: "brand-a-collection-1", name: `${P} Collection A1`, href: "/en/collections/brand-a-collection-1" },
      type: `${P} Product function line`,
      summary: `${P} Product summary, one sentence`,
      image: null,
      imageMode: "context",
      href: "/en/products/brand-a-product-1",
    });
    expect((await api.listProducts("el", { brand: "brand-a" })).items.map((card) => card.id)).toEqual(["brand-a-product-1", "brand-a-product-2"]);
    expect((await api.listProducts("el", { collection: "brand-b-collection-1" })).items.map((card) => card.id)).toEqual(["brand-b-product-1"]);
    expect((await api.listProducts("el", { category: "tiles" })).total).toBe(1);
    const files = setIn(contentFiles(), "products/brand-b-product-1.json", ["order"], 1);
    expect((await review(files).listProducts("el")).items[0]?.id).toBe("brand-b-product-1");
    expect((await review(files).listProducts("el", { sort: "az" })).items[0]?.id).toBe("brand-a-product-1");
  });

  it("resolves a product page: back link to its collection, or to its brand without one, and related cards", async () => {
    const api = review();
    const product = await api.getProduct("el", "brand-a-product-1");
    expect(product).toMatchObject({
      back: { label: `${P} Collection A1`, href: "/collections/brand-a-collection-1" },
      type: `${P} Product function line`,
      summary: `${P} Product summary, one sentence`,
      features: [`${P} Product feature`],
      formats: [{ format: `${P} 60×120`, thickness: P, codes: { "finish-1": P }, label: `${P} Badge 1` }],
      finishes: [{ id: "finish-1" }, { id: "finish-2" }],
      scope: { included: [`${P} Included part`], separate: [`${P} Separate part`], shown: [] },
      enquiry: { types: ["samples", "showroom"], href: "#enquiry" },
      gallery: [null, null],
      media: { card: null, pair: [null, null], wide: null },
      detail: { statement: `${P} Detail statement`, body: `${P} Detail text`, image: null },
      statement: `${P} Product statement`,
      imageMode: "context",
    });
    expect(product?.related.map((card) => card.id)).toEqual(["brand-a-product-2"]);
    const bare = await api.getProduct("en", "brand-a-product-2");
    expect(bare).toMatchObject({ collection: null, back: { label: `${P} Brand A`, href: "/en/brands/brand-a" }, related: [], features: [] });
    expect(await api.getProduct("el", "brand-a-product-9")).toBeNull();
  });

  it("gives a product whose maker prints no description an empty summary, and its type as the page's description (S-03)", async () => {
    const files = setIn(contentFiles(), "products/brand-a-product-1.json", ["summary"], null);
    const api = createContentApi(createMemorySource(files), { stage: "review" });
    const product = await api.getProduct("en", "brand-a-product-1");
    expect(product?.summary).toBe("");
    expect(product?.seo.description).toBe(`${P} Product function line`);
    const cards = await api.listProducts("en", { collection: "brand-a-collection-1" });
    expect(cards.items.find((card) => card.id === "brand-a-product-1")?.summary).toBe("");
  });

  it("carries a product's uses into its cards, in its order, and leaves a card without them when the record lists none (S-04)", async () => {
    const files = setIn(contentFiles(), "products/brand-a-product-1.json", ["use"], ["basin", "bath"]);
    const cards = await review(files).listProducts("en", { collection: "brand-a-collection-1" });
    expect(cards.items.find((card) => card.id === "brand-a-product-1")?.uses).toEqual(["basin", "bath"]);
    const collection = await review(files).getCollection("el", "brand-a-collection-1");
    expect(collection?.products.items.find((card) => card.id === "brand-a-product-1")?.uses).toEqual(["basin", "bath"]);
    const others = (await review(files).listProducts("en")).items.filter((card) => card.id !== "brand-a-product-1");
    expect(others.length).toBeGreaterThan(0);
    for (const card of others) expect(card).not.toHaveProperty("uses");
  });

  it("refuses a use outside the fixed list, and a use listed twice (S-04)", async () => {
    const record = contentFiles()["products/brand-a-product-1.json"] as Record<string, unknown>;
    expect(ProductSchema.safeParse({ ...record, use: ["basin", "bath"] }).success).toBe(true);
    for (const use of [["sauna"], ["basin", "basin"], []]) {
      const parsed = ProductSchema.safeParse({ ...record, use });
      expect(parsed.error?.issues.map((issue) => issue.path.join("."))).toEqual(["use" + (use[0] === "sauna" ? ".0" : "")]);
    }
  });

  it("names the parts of a combined finish in the page's language, and none when the record names none (q-axis-names)", async () => {
    const files = setIn(contentFiles(), "products/brand-a-product-1.json", ["finishParts"], [{ el: "Γυαλί", en: "Glass" }, { el: "Λαβή", en: "Handle" }]);
    expect((await review(files).getProduct("en", "brand-a-product-1"))?.finishParts).toEqual(["Glass", "Handle"]);
    expect((await review(files).getProduct("el", "brand-a-product-1"))?.finishParts).toEqual(["Γυαλί", "Λαβή"]);
    expect(await review().getProduct("el", "brand-a-product-1")).not.toHaveProperty("finishParts");
  });

  it("carries a finish's image position into the product page, and leaves a finish without one bare", async () => {
    const files = setIn(contentFiles(), "products/brand-a-product-1.json", ["finishes", 1, "image"], 1);
    const product = await review(files).getProduct("el", "brand-a-product-1");
    expect(product?.finishes[1]).toMatchObject({ id: "finish-2", image: 1 });
    expect(product?.finishes[0]).not.toHaveProperty("image");
  });

  it("restores the system's download shape: size and languages written out, the file as its address", async () => {
    const sheet = "/downloads/brand-a/sheet.pdf";
    let files = setIn(contentFiles(), "products/brand-a-product-1.json", ["status"], "review");
    files = setIn(files, "products/brand-a-product-1.json", ["downloads", 0], {
      label: { el: `${P} Φύλλο`, en: `${P} Sheet` },
      type: "PDF",
      sizeBytes: 9_400_000,
      languages: ["IT", "EN"],
      source: "Manufacturer",
      status: "available",
      file: sheet,
    });
    const source = createMemorySource(files, { publicFiles: memoryPublicFiles({ [sheet]: { size: 9_400_000 } }) });
    const api = createContentApi(source, { stage: "review" });
    expect((await api.getProduct("el", "brand-a-product-1"))?.downloads[0]).toEqual({
      label: `${P} Φύλλο`,
      type: "PDF",
      size: `9,4${NB}MB`,
      lang: "IT · EN",
      source: "Manufacturer",
      status: "available",
      url: sheet,
    });
    expect((await api.getProduct("en", "brand-a-product-1"))?.downloads[0]?.size).toBe(`9.4${NB}MB`);
  });
});

describe("images", () => {
  it("resolve to src, pixel size, alt, caption, position and the shown rows with their links", async () => {
    const src = "/media/moodboard/story-1/image.webp";
    let files = setIn(contentFiles(), "moodboard/story-1.json", ["image", "src"], src);
    files = setIn(setIn(files, "moodboard/story-1.json", ["image", "width"], 1200), "moodboard/story-1.json", ["image", "height"], 800);
    files = setIn(files, "moodboard/story-1.json", ["image", "position"], "50% 40%");
    const source = createMemorySource(files, { publicFiles: memoryPublicFiles({ [src]: { size: 10, width: 1200, height: 800 } }) });
    const stories = await createContentApi(source, { stage: "review" }).listStories("en");
    expect(stories.items[0]?.image).toEqual({
      src,
      width: 1200,
      height: 800,
      alt: `${P} Story 1 alt text`,
      caption: `${P} Story 1 caption`,
      position: "50% 40%",
      shown: [{ role: "floor", product: `${P} Product A1`, size: `${P} 60×120`, href: "/en/products/brand-a-product-1" }],
    });
  });
});

describe("showrooms and stories", () => {
  it("list showrooms in their listing order with their page, booking link and back link", async () => {
    const api = review();
    const list = await api.listShowrooms("el");
    expect(list.items.map((room) => room.id)).toEqual(["peristeri", "kolonaki"]);
    expect(list.items[0]).toMatchObject({
      name: "Περιστέρι",
      address: ["Οδός Περιστέρι 1", "100 00 Αθήνα"],
      phones: ["210 0000000"],
      email: "info@example.test",
      hours: [{ days: "Δευτέρα – Παρασκευή", daysShort: "Δευ–Παρ", time: "09:00 – 18:00" }],
      maps: "https://maps.example.test/?q=peristeri",
      intro: `${P} Peristeri showroom introduction`,
      description: [`${P} Peristeri showroom description`],
      media: { card: null },
      href: "/showrooms/peristeri",
      back: { label: "Showrooms", href: "/showrooms" },
      enquiry: { types: ["showroom"], href: "#enquiry" },
      bookHref: "/contact?type=showroom&showroom=peristeri#enquiry",
      seo: { title: "Περιστέρι", description: `${P} Peristeri showroom introduction` },
    });
    const kolonaki = await api.getShowroom("en", "kolonaki");
    expect(kolonaki).toMatchObject({ name: "Kolonaki", address: ["1 Kolonaki Street", "Athens 100 00"], bookHref: "/en/contact?type=showroom&showroom=kolonaki#enquiry" });
    expect(await api.getShowroom("el", "glyfada")).toBeNull();
  });

  it("list stories with their «Στη φωτογραφία» links, a story's link being its place on the Moodboard page", async () => {
    const stories = await review().listStories("el");
    expect(stories.items.map((story) => story.anchor)).toEqual(["story-1", "story-2"]);
    expect(stories.items[0]).toMatchObject({
      id: "story-1",
      eyebrow: `${P} Story eyebrow`,
      image: null,
      wide: null,
      related: [{ slug: "brand-a-collection-1", name: `${P} Collection A1`, href: "/collections/brand-a-collection-1" }],
      credits: [{ role: `${P} Photograph`, name: `${P} Photographer` }],
    });
    expect(stories.items[1]?.related).toEqual([
      { slug: "brand-b", name: `${P} Brand B`, href: "/brands/brand-b" },
      { slug: "kolonaki", name: "Κολωνάκι", href: "/showrooms/kolonaki" },
      { slug: "story-1", name: `${P} Story title`, href: "/moodboard#story-1" },
    ]);
    expect(stories.items[1]?.credits).toEqual([]);
  });
});

describe("record views", () => {
  it("carry no sources: the stage gate reads them, a template never sees a source document's file", async () => {
    let files = productionFiles();
    const sourced = ["brands/brand-a.json", "collections/brand-a-collection-1.json", "products/brand-a-product-1.json", "showrooms/peristeri.json"];
    for (const file of sourced) files = setIn(files, file, ["sources", 0, "file"], "Supplier catalogue.pdf");
    const api = production(files);
    const views = await Promise.all([
      api.getBrand("el", "brand-a"),
      api.getCollection("el", "brand-a-collection-1"),
      api.getProduct("el", "brand-a-product-1"),
      api.getShowroom("el", "peristeri"),
    ]);
    for (const view of views) {
      expect(view).not.toBeNull();
      expect(view).not.toHaveProperty("sources");
      expect(JSON.stringify(view)).not.toMatch(/Supplier catalogue\.pdf|Test source document/);
    }
  });
});

describe("search, slugs and routes", () => {
  it("index brands, collections and products with a meta line, address and thumbnail", async () => {
    const entries = await review().getSearchIndex("el");
    expect(entries.map((entry) => entry.kind)).toEqual(["brand", "brand", "collection", "collection", "product", "product", "product"]);
    expect(entries[0]).toEqual({ kind: "brand", name: `${P} Brand A`, meta: `${P} Brand summary`, href: "/brands/brand-a", image: null, extra: "" });
    expect(entries[2]).toEqual({
      kind: "collection",
      name: `${P} Collection A1`,
      meta: `${P} Brand A`,
      href: "/collections/brand-a-collection-1",
      image: null,
      extra: `${P} Collection card line`,
    });
    expect(entries[4]).toMatchObject({ kind: "product", meta: `${P} Brand A · ${P} Product function line`, href: "/products/brand-a-product-1" });
  });

  it("list slugs for static params, and every route once with its alternates, the preview route never", async () => {
    const api = review();
    expect(await api.listSlugs("product")).toEqual(["brand-a-product-1", "brand-a-product-2", "brand-b-product-1"]);
    expect(await api.listSlugs("showroom")).toEqual(["kolonaki", "peristeri"]);
    const routes = await api.listRoutes();
    expect(routes).toHaveLength(8 + 2 + 2 + 3 + 2);
    expect(routes[0]).toEqual({ type: "page", key: "home", alternates: { el: "/", en: "/en", "x-default": "/" } });
    expect(routes.find((route) => route.key === "brand-a-product-1")).toEqual({
      type: "product",
      key: "brand-a-product-1",
      alternates: { el: "/products/brand-a-product-1", en: "/en/products/brand-a-product-1", "x-default": "/products/brand-a-product-1" },
    });
    expect(routes.some((route) => Object.values(route.alternates).some((path) => path.includes("ds-preview")))).toBe(false);
  });
});

describe("the production stage", () => {
  it("serves only published records, everywhere", async () => {
    const api = production();
    expect((await api.listBrands("el")).items.map((card) => card.id)).toEqual(["brand-a"]);
    expect(await api.getBrand("el", "brand-b")).toBeNull();
    expect((await api.listCollections("el")).items.map((card) => card.id)).toEqual(["brand-a-collection-1"]);
    expect(await api.getCollection("el", "brand-b-collection-1")).toBeNull();
    expect((await api.listProducts("el")).total).toBe(2);
    expect(await api.getProduct("el", "brand-b-product-1")).toBeNull();
    expect((await api.listStories("el")).items.map((story) => story.id)).toEqual(["story-1"]);
    expect(await api.listSlugs("brand")).toEqual(["brand-a"]);
    expect((await api.getSearchIndex("en")).some((entry) => entry.href.includes("brand-b"))).toBe(false);
    expect((await api.listRoutes()).some((route) => route.key.startsWith("brand-b"))).toBe(false);
    expect((await api.getPage("el", "home"))?.collections.total).toBe(1);
  });

  it("hides a page record that is not published", async () => {
    const inner = createMemorySource(productionFiles(), { stage: "production" });
    const source: ContentSource = {
      ...inner,
      page: async (key) => {
        const page = await inner.page(key);
        return key === "about" && page ? { ...page, status: "review" } : page;
      },
    };
    const api = createContentApi(source, { stage: "production" });
    expect(await api.getPage("el", "about")).toBeNull();
    expect((await api.listRoutes()).some((route) => route.key === "about")).toBe(false);
    expect(await api.getPage("el", "contact")).not.toBeNull();
  });
});

describe("fallbacks", () => {
  it("let a record's own metadata win, and give a showroom without an introduction the site's description", async () => {
    let files = setIn(contentFiles(), "brands/brand-b.json", ["seo"], {
      title: { el: `${P} Τίτλος σελίδας`, en: `${P} Page title` },
      description: { el: `${P} Περιγραφή σελίδας`, en: `${P} Page description` },
    });
    files = removeIn(files, "showrooms/kolonaki.json", ["intro"]);
    const api = review(files);
    expect((await api.getBrand("en", "brand-b"))?.seo).toEqual({ title: `${P} Page title`, description: `${P} Page description` });
    expect(await api.getShowroom("el", "kolonaki")).toMatchObject({ intro: undefined, seo: { title: "Κολωνάκι", description: `${P} Site description` } });
  });

  it("name a back link by the page's title when no navigation item names the page", async () => {
    let files = setIn(contentFiles(), "site/navigation.json", ["header"], []);
    files = setIn(files, "site/navigation.json", ["footer", 0, "items"], []);
    expect((await review(files).getBrand("el", "brand-a"))?.back).toEqual({ label: `${P} brands page title`, href: "/brands", external: false });
  });

  it("resolve the site's default image for social previews", async () => {
    const src = "/media/site/share.webp";
    const files = setIn(contentFiles(), "site/settings.json", ["seo", "image"], {
      src,
      width: 1200,
      height: 630,
      alt: { el: `${P} Εικόνα κοινοποίησης`, en: `${P} Share image` },
      rights: "review",
    });
    const source = createMemorySource(files, { publicFiles: memoryPublicFiles({ [src]: { size: 1, width: 1200, height: 630 } }) });
    expect((await createContentApi(source, { stage: "review" }).getSite("en")).seo.image).toEqual({
      src,
      width: 1200,
      height: 630,
      alt: `${P} Share image`,
    });
  });
});

describe("the layer", () => {
  it("reads the source once and answers every language from it", async () => {
    const inner = createMemorySource(contentFiles());
    const all = vi.fn(inner.all);
    const site = vi.fn(inner.site);
    // vi.fn keeps the call count but not the generic signature of `all`.
    const api = createContentApi({ ...inner, all: all as ContentSource["all"], site }, { stage: "review" });
    await Promise.all([api.listBrands("el"), api.listBrands("en"), api.getPage("el", "home"), api.listRoutes(), api.getSearchIndex("en")]);
    expect(site).toHaveBeenCalledTimes(1);
    expect(all).toHaveBeenCalledTimes(5);
  });

  it("refuses a language or a page key it does not serve", async () => {
    const api = review();
    await expect(api.getSite("fr" as Locale)).rejects.toThrow(RangeError);
    await expect(api.getPage("el", "faq" as "home")).rejects.toThrow(/not a page key/);
    await expect(api.listSlugs("story" as "brand")).rejects.toThrow(RangeError);
  });

  it("passes a broken source's error to every caller", async () => {
    const failure = new Error("content check failed");
    const source: ContentSource = {
      site: () => Promise.reject(failure),
      page: () => Promise.reject(failure),
      all: () => Promise.reject(failure),
      bySlug: () => Promise.reject(failure),
    };
    const api = createContentApi(source, { stage: "review" });
    await expect(api.listBrands("el")).rejects.toBe(failure);
    await expect(api.getBrand("el", "brand-a")).rejects.toBe(failure);
  });
});
