// The placeholder seed's shape, which lets it exercise every state of the templates: the files FILES lists; six
// collections, each in its own state of the collection template; three products per collection, one of each profile
// (Complete, Partial, Bare); Home's tiles at the five sections and its feature at brand-a-collection-1; four stories
// whose «Στη φωτογραφία» lists name seed records. Through the data layer the whole seed resolves into a view of every
// page and record in both languages: 37 routes.
import { beforeAll, describe, expect, it } from "vitest";
import { createContentApi } from "@/lib/content/api";
import { LOCALES, PAGE_KEYS, PLACEHOLDER, ROUTED_TYPES } from "@/lib/content/constants";
import type { Locale, RoutedType } from "@/lib/content/constants";
import { isLocalized, walk } from "@/lib/content/integrity/walk";
import { formatPath } from "@/lib/content/problems";
import type { Collection, HomePage, Product } from "@/lib/content/schemas";
import { createMemorySource } from "@/lib/content/sources/memory";
import { readSeed } from "./seed-files";
import type { Seed } from "./seed-files";

/** The seed's eight page records: every page key but privacy, which has no record until the owner's notice exists. */
const SEED_PAGE_KEYS = PAGE_KEYS.filter((key) => key !== "privacy");

/** Where the demo dataset's six Pierre Vive decor pages lead: retired, because the collection is its maker's record. */
const PIERRE_VIVE_DECOR_REDIRECTS = [
  ...[
    ["vestige", "kronos-pierre-vive-vestige"],
    ["collage", "kronos-pierre-vive-collage-a-b"],
    ["trace-mix", "kronos-pierre-vive-trace-mix"],
    ["papillon", "kronos-pierre-vive-papillon"],
    ["mosaico-35x15", "kronos-pierre-vive-mosaico-3-5x15"],
  ].flatMap(([old, record]) => [
    { from: `/products/pierre-vive-${old}`, to: `/products/${record}` },
    { from: `/en/products/pierre-vive-${old}`, to: `/en/products/${record}` },
  ]),
  { from: "/products/pierre-vive-mosaico-3x3", to: "/collections/kronos-pierre-vive" },
  { from: "/en/products/pierre-vive-mosaico-3x3", to: "/en/collections/kronos-pierre-vive" },
];

/** The demo collections' and the retired kitchen's former addresses: the list holds every redirect, in one place. */
const RETIRED_DEMO_REDIRECTS = [
  ...[
    ["kore", "kronos-kore"],
    ["giant", "kronos-giant"],
    ["crush", "kronos-crush"],
    ["pierre-vive", "kronos-pierre-vive"],
    ["sensiterre", "florim-sensiterre"],
  ].flatMap(([old, record]) => [
    { from: `/collections/${old}`, to: `/collections/${record}` },
    { from: `/en/collections/${old}`, to: `/en/collections/${record}` },
  ]),
  { from: "/kitchens/kover-kitchen-outdoor", to: "/categories/kitchens" },
  { from: "/en/kitchens/kover-kitchen-outdoor", to: "/en/categories/kitchens" },
];

const BRANDS = ["brand-a", "brand-b", "brand-c"] as const;

/** The seed's files: the site's own, then the placeholder records in their counts, then the showrooms and stories. */
const FILES = [
  "site/settings.json",
  "site/navigation.json",
  "site/redirects.json",
  "site/synonyms.json",
  "taxonomy/categories.json",
  ...SEED_PAGE_KEYS.map((key) => `pages/${key}.json`),
  ...BRANDS.map((brand) => `brands/${brand}.json`),
  ...BRANDS.flatMap((brand) => [1, 2].map((n) => `collections/${brand}-collection-${n}.json`)),
  ...BRANDS.flatMap((brand) => [1, 2, 3, 4, 5, 6].map((n) => `products/${brand}-product-${n}.json`)),
  "showrooms/peristeri.json",
  "showrooms/kolonaki.json",
  ...[1, 2, 3, 4].map((n) => `moodboard/story-${n}.json`),
];

/** The sections of the collection template a record declares, and so renders: a non-empty list or a present object. */
function collectionSections(collection: Collection): string[] {
  const declared: Readonly<Record<string, boolean>> = {
    facts: collection.facts.length > 0,
    keyFacts: collection.keyFacts.length > 0,
    colours: collection.colours.length > 0,
    surfaces: collection.surfaces.length > 0,
    formats: Object.keys(collection.formats).length > 0,
    formatLegend: collection.formatLegend.length > 0,
    material: Object.keys(collection.material).length > 0,
    portraits: collection.media.portraits !== undefined,
    wide: collection.media.wide !== undefined,
    editorial: collection.editorial !== undefined,
    technical: collection.technical !== undefined,
    downloads: collection.downloads.length > 0,
  };
  return Object.keys(declared).filter((name) => declared[name]);
}

/** The sections of the product template a record declares. */
function productSections(product: Product): string[] {
  const declared: Readonly<Record<string, boolean>> = {
    features: (product.features?.length ?? 0) > 0,
    formats: product.formats.length > 0,
    formatLegend: product.formatLegend.length > 0,
    finishes: product.finishes.length > 0,
    keyFacts: product.keyFacts.length > 0,
    technical: product.technical !== undefined,
    scope: product.scope !== undefined,
    downloads: product.downloads.length > 0,
    gallery: product.gallery.length > 0,
    pair: product.media.pair !== undefined,
    wide: product.media.wide !== undefined,
    detail: product.detail !== undefined,
    statement: product.statement !== undefined,
    related: (product.related?.length ?? 0) > 0,
  };
  return Object.keys(declared).filter((name) => declared[name]);
}

const EVERY_COLLECTION_SECTION = [
  "facts", "keyFacts", "colours", "surfaces", "formats", "formatLegend", "material", "portraits", "wide", "editorial", "technical", "downloads",
];

/** The state each seed collection exercises: a-1 every section; a-2 required fields only; b-1 colours without
 *  surfaces; b-2 technical table and downloads only; c-1 nine colours with long names; c-2 photographs and an editorial
 *  block only. */
const COLLECTION_STATES: Readonly<Record<string, readonly string[]>> = {
  "brand-a-collection-1": EVERY_COLLECTION_SECTION,
  "brand-a-collection-2": [],
  "brand-b-collection-1": ["facts", "colours", "formats", "material"],
  "brand-b-collection-2": ["technical", "downloads"],
  "brand-c-collection-1": ["facts", "colours", "material"],
  "brand-c-collection-2": ["portraits", "wide", "editorial"],
};

/** The seed's three product profiles: Complete has every section, Partial a few, Bare the required fields only. */
const PROFILES = {
  complete: [
    "features", "formats", "formatLegend", "finishes", "keyFacts", "technical", "scope", "downloads", "gallery", "pair", "wide", "detail", "statement",
    "related",
  ],
  partial: ["finishes", "keyFacts", "downloads", "gallery", "pair"],
  bare: [],
} as const;

/** Product n of a brand: 1 to 3 in its first collection and 4 to 6 in its second, each run Complete, Partial, Bare. */
function expectedProduct(n: number): { collection: number; profile: keyof typeof PROFILES } {
  return { collection: n <= 3 ? 1 : 2, profile: (["complete", "partial", "bare"] as const)[(n - 1) % 3] ?? "bare" };
}

let seed: Seed;
beforeAll(async () => {
  seed = await readSeed();
});

function collections(): Collection[] {
  return seed.content.entities.collection.map(({ data }) => data);
}

function products(): Product[] {
  return seed.content.entities.product.map(({ data }) => data);
}

function home(): HomePage {
  const found = seed.content.pages.find(({ data }) => data.key === "home")?.data;
  if (found?.key !== "home") throw new Error("the seed has no home page record");
  return found;
}

describe("the seed's files", () => {
  it("are the site's own files, the placeholder records in their counts, the showrooms and the stories, with the site's redirects", () => {
    expect(Object.keys(seed.files).sort()).toEqual([...FILES].sort());
    expect(seed.files["site/redirects.json"]).toEqual([
      { from: "/collections/decor-walther-accessories", to: "/categories/accessories" },
      { from: "/en/collections/decor-walther-accessories", to: "/en/categories/accessories" },
      ...PIERRE_VIVE_DECOR_REDIRECTS,
      ...RETIRED_DEMO_REDIRECTS,
    ]);
  });

  it("write each placeholder of a record in Greek and in English, so a page in the wrong language shows", () => {
    const alike = Object.entries(seed.files)
      .filter(([file]) => /^(?:brands|collections|products|moodboard|pages)\//.test(file))
      .flatMap(([file, data]) => [...walk(data)].filter(({ value }) => isLocalized(value) && value.el === value.en).map(({ path }) => `${file}: ${formatPath(path)}`));
    expect(alike).toEqual([]);
  });
});

describe("the collections", () => {
  it("each exercise their own state of the collection template", () => {
    expect(Object.fromEntries(collections().map((item) => [item.id, collectionSections(item)]))).toEqual(COLLECTION_STATES);
  });

  it("give brand-a-collection-1 size rows for two surfaces, so the format matrix renders, each badge in its legend", () => {
    const a1 = collections().find((item) => item.id === "brand-a-collection-1");
    const surfaces = a1?.surfaces.map((surface) => surface.id) ?? [];
    expect(surfaces.length).toBeGreaterThanOrEqual(2);
    expect(Object.keys(a1?.formats ?? {}).sort()).toEqual([...surfaces].sort());
    for (const id of surfaces) expect(a1?.formats[id]?.length, id).toBeGreaterThan(0);
    const badges = a1?.formatLegend.map((entry) => entry.badge) ?? [];
    const labels = Object.values(a1?.formats ?? {}).flatMap((rows) => rows.flatMap((row) => (row.label === undefined ? [] : [row.label])));
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) expect(badges).toContain(label);
    expect(a1?.downloads).toHaveLength(2);
  });

  it("give brand-c-collection-1 nine colours with long names: more than the eight a swatch group shows at once", () => {
    const names = collections().find((item) => item.id === "brand-c-collection-1")?.colours.map((colour) => colour.name) ?? [];
    expect(names).toHaveLength(9);
    for (const name of names) expect(typeof name === "string" ? name.length : 0, String(name)).toBeGreaterThanOrEqual(60);
  });

  it("claim no application, thickness, format group or category: each would need a source", () => {
    for (const item of collections()) {
      expect([item.applications, item.thickness, item.formatGroups], item.id).toEqual([[], [], []]);
      expect(item.category ?? null, item.id).toBeNull();
    }
  });
});

describe("the products", () => {
  it("are three per collection, a brand's first three in its first collection, one of each profile in turn", () => {
    for (const product of products()) {
      const n = Number(/-product-(\d)$/.exec(product.id)?.[1]);
      const { collection, profile } = expectedProduct(n);
      expect(product.collection, product.id).toBe(`${product.brand}-collection-${collection}`);
      expect(productSections(product), product.id).toEqual(PROFILES[profile]);
    }
  });

  it("give the Partial ones finishes as names only, a few key facts, one download and one gallery slot", () => {
    for (const product of products().filter((item) => expectedProduct(Number(item.id.slice(-1))).profile === "partial")) {
      expect(product.finishes.every((finish) => finish.swatch === null && finish.note === undefined), product.id).toBe(true);
      expect(product.keyFacts.length, product.id).toBeLessThanOrEqual(3);
      expect([product.downloads.length, product.gallery.length], product.id).toEqual([1, 1]);
    }
  });

  it("relate the Complete ones to other products of the seed", () => {
    const ids = new Set(products().map((product) => product.id));
    for (const product of products().filter((item) => item.related !== undefined)) {
      for (const ref of product.related ?? []) {
        expect(ids.has(ref.id) && ref.id !== product.id, `${product.id} -> ${ref.id}`).toBe(true);
      }
    }
  });

  it("offer samples and a showroom visit; a Bare product asks for information in place of samples", () => {
    for (const product of products()) {
      const bare = expectedProduct(Number(product.id.slice(-1))).profile === "bare";
      expect(product.enquiry.types, product.id).toEqual(bare ? ["info", "showroom"] : ["samples", "showroom"]);
    }
  });
});

describe("every option and download of the seed", () => {
  it("has status unknown, and every download is request-only without a file, a size or a language", () => {
    const records = [...collections(), ...products()];
    const options = records.flatMap((record) => ("colours" in record ? record.colours : record.finishes));
    expect(options.length).toBeGreaterThan(0);
    for (const option of options) expect(option.status, option.id).toBe("unknown");
    for (const download of records.flatMap((record) => record.downloads)) {
      expect(download).toMatchObject({ status: "request", file: null, sizeBytes: null, languages: [] });
    }
  });
});

describe("the pages and stories", () => {
  it("point Home's tiles at the five sections, its feature at brand-a-collection-1, its first action at a showroom visit and its second at Products", () => {
    const page = home();
    expect(page.tiles.items.map((tile) => tile.target)).toEqual(["brands", "collections", "products", "moodboard", "showrooms"].map((key) => ({ page: key })));
    expect(page.feature.subject).toEqual({ type: "collection", id: "brand-a-collection-1" });
    expect(page.actions.primary).toMatchObject({ target: { page: "contact" }, enquiry: "showroom" });
    expect(page.actions.secondary).toEqual({ label: page.actions.secondary.label, target: { page: "products" } });
    const ids = new Set(collections().map((item) => item.id));
    expect(page.collections.items.length).toBeGreaterThan(0);
    for (const id of page.collections.items) expect(ids.has(id), id).toBe(true);
  });

  it("hold four stories whose «Στη φωτογραφία» lists name collections and products of the seed, with no invented credit", () => {
    const stories = seed.content.entities.story.map(({ data }) => data);
    const ids = new Set([...collections(), ...products()].map((record) => record.id));
    expect(stories).toHaveLength(4);
    for (const story of stories) {
      expect(story.related.length, story.id).toBeGreaterThan(0);
      for (const ref of story.related) expect(["collection", "product"].includes(ref.type) && ids.has(ref.id), `${story.id} -> ${ref.id}`).toBe(true);
      expect(story.credits, story.id).toBeUndefined();
    }
  });
});

describe("through the data layer", () => {
  it("resolves into a view of every page and record in both languages: 37 routes", async () => {
    const api = createContentApi(createMemorySource(seed.files), { stage: "review" });
    const getters: Readonly<Record<RoutedType, (locale: Locale, slug: string) => Promise<unknown>>> = {
      brand: api.getBrand,
      collection: api.getCollection,
      product: api.getProduct,
      showroom: api.getShowroom,
    };
    for (const locale of LOCALES) {
      // Four header items: Moodboard and the Products index are not built, so the header leaves them out.
      expect((await api.getSite(locale)).navigation.header).toHaveLength(4);
      for (const key of SEED_PAGE_KEYS) expect(await api.getPage(locale, key), `${locale} ${key}`).not.toBeNull();
      for (const type of ROUTED_TYPES) {
        for (const slug of await api.listSlugs(type)) expect(await getters[type](locale, slug), `${locale} ${type} ${slug}`).not.toBeNull();
      }
      expect((await api.listStories(locale)).total).toBe(4);
      expect(await api.getSearchIndex(locale)).toHaveLength(3 + 6 + 18);
      // The feature's facts are brand-a-collection-1's key facts, each unknown value read as [PLACEHOLDER].
      const facts = (await api.getPage(locale, "home"))?.feature.subject.facts ?? [];
      expect(facts.length).toBeGreaterThan(0);
      for (const fact of facts) expect(fact.value).toBe(PLACEHOLDER);
    }
    expect(await api.listRoutes()).toHaveLength(37);
  });
});
