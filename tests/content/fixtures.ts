// Content fixtures for the data-layer tests. contentFiles("review") is shaped like the placeholder seed
// (tests/fixtures/seed): records with status placeholder, [PLACEHOLDER] copy, null in every measured field and in every
// image, the site and the showrooms in review with a named source. contentFiles("production") is the same set
// published: plain test copy, measured values and a source on every record, so the publish gates pass. A test copies a
// set and changes one field with setIn or removeIn, so it names exactly what it breaks. Nothing here is real copy or a
// real fact.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { PublicFiles } from "@/lib/content/integrity/files";
import { imageSize } from "@/lib/content/sources/image-size";
import { formatMediaManifest, type ManifestEntry, type ManifestRights } from "@/lib/content/sources/media-manifest";

export type Files = Readonly<Record<string, unknown>>;
export type Mode = "review" | "production";
type Segment = string | number;

const P = "[PLACEHOLDER]";

export const SOURCE = {
  label: "Test source document",
  file: null,
  url: "https://www.example.test/catalogue",
  retrieved: "2026-10-03",
} as const;

/** The eight page keys the fixtures hold a page record for: lib/content/constants.ts's, in its order, but privacy. */
export const PAGE_KEYS = ["home", "brands", "collections", "products", "moodboard", "showrooms", "about", "contact"] as const;

export function contentFiles(mode: Mode = "review"): Files {
  const live = mode === "production";
  const copy = (slot: string) => (live ? { el: `Κείμενο: ${slot}`, en: `Text: ${slot}` } : { el: `${P} ${slot}`, en: `${P} ${slot}` });
  const label = (slot: string): string => (live ? slot : `${P} ${slot}`);
  const value = <T>(measured: T): T | null => (live ? measured : null);
  const status = live ? "published" : "placeholder";
  const reviewed = live ? "published" : "review";
  const sources = live ? [SOURCE] : [];
  const meta = (id: string) => ({ id, slug: id, status, sources });
  const image = (slot: string) => ({ src: null, width: null, height: null, alt: copy(`${slot} alt text`), rights: "none" });
  const captioned = (slot: string) => ({ ...image(slot), caption: copy(`${slot} caption`) });
  const editorial = (slot: string) => ({
    eyebrow: copy(`${slot} eyebrow`),
    title: copy(`${slot} title`),
    body: copy(`${slot} body`),
    image: captioned(slot),
  });
  const technical = () => ({
    columns: [label("Column 1"), label("Column 2")],
    source: copy("Technical source line"),
    rows: [
      { label: copy("Property"), norm: value("EN 14411"), values: [value("0,08 %"), value("0,08 %")], span: true },
      { label: copy("Slip resistance"), norm: value("DIN 51130"), values: [value("R10"), value("R11")] },
    ],
  });
  const download = (slot: string) => ({
    label: label(slot),
    type: "PDF",
    sizeBytes: null,
    languages: [],
    source: label("Manufacturer"),
    status: "request",
    file: null,
  });
  const option = (id: string) => ({ id, name: label(`Option ${id}`), swatch: null, status: "unknown" });
  const page = (key: string, extra: object = {}) => ({
    key,
    status,
    sources,
    title: copy(`${key} page title`),
    seo: { title: copy(`${key} page metadata title`), description: copy(`${key} page metadata description`) },
    ...extra,
  });
  const navItem = (id: string, el: string, en: string, target: object) => ({ id, label: { el, en }, target });
  const tile = (key: string) => ({ label: copy(`${key} tile`), caption: copy(`${key} tile caption`), image: image(`${key} tile`), target: { page: key } });
  const showroom = (id: string, el: string, en: string) => ({
    id,
    slug: id,
    status: reviewed,
    sources: [SOURCE],
    name: { el, en },
    address: { el: [`Οδός ${el} 1`, "100 00 Αθήνα"], en: [`1 ${en} Street`, "Athens 100 00"] },
    phones: ["210 0000000"],
    email: "info@example.test",
    hours: [
      {
        days: { el: "Δευτέρα – Παρασκευή", en: "Monday – Friday" },
        daysShort: { el: "Δευ–Παρ", en: "Mon–Fri" },
        time: { el: "09:00 – 18:00", en: "09:00 – 18:00" },
      },
    ],
    maps: `https://maps.example.test/?q=${id}`,
    geo: value({ lat: 37.9, lng: 23.7 }),
    intro: copy(`${en} showroom introduction`),
    description: [copy(`${en} showroom description`)],
    media: { card: image(`${en} showroom card`) },
  });

  const collectionA1 = {
    ...meta("brand-a-collection-1"),
    name: label("Collection A1"),
    brand: "brand-a",
    category: "tiles",
    sub: "stone",
    summary: copy("Collection card line"),
    intro: copy("Collection introduction, two sentences at most"),
    facts: [copy("Collection fact 1"), copy("Collection fact 2")],
    keyFacts: [{ label: copy("Key fact"), value: value("Porcelain stoneware") }],
    colours: [option("colour-1"), option("colour-2")],
    surfaces: [
      { id: "surface-1", name: label("Surface 1"), desc: copy("Surface 1 description"), thickness: live ? [6, 9] : [] },
      { id: "surface-2", name: label("Surface 2"), thickness: live ? [9] : [] },
    ],
    formats: {
      "surface-1": [
        { format: label("120×280"), thickness: value(6), codes: { "colour-1": value("A1-001"), "colour-2": value("A1-002") } },
        { format: label("60×120"), thickness: value(9), codes: { "colour-1": value("A1-011") }, label: label("Badge 1"), grip: true },
      ],
      "surface-2": [{ format: label("60×60"), thickness: value(9), codes: { "colour-2": value("A1-021") }, note: copy("Row note") }],
    },
    formatLegend: [{ badge: label("Badge 1"), meaning: copy("What badge 1 means") }],
    material: {
      "colour-1": { "surface-1": { src: null, swatch: null }, "surface-2": { src: null, swatch: null } },
      "colour-2": { "surface-1": { src: null, swatch: null }, "surface-2": { src: null, swatch: null } },
    },
    applications: ["floor", "wall"],
    thickness: live ? [6, 9] : [],
    formatGroups: ["slab"],
    media: {
      card: image("Collection A1 card"),
      hero: captioned("Collection A1 hero"),
      portraits: [captioned("Collection A1 portrait 1"), captioned("Collection A1 portrait 2")],
      wide: captioned("Collection A1 wide"),
    },
    editorial: editorial("Collection A1 editorial"),
    technical: technical(),
    downloads: [download("Collection A1 catalogue"), download("Collection A1 technical sheet")],
    enquiry: { types: ["samples", "info"] },
  };

  const collectionB1 = {
    ...meta("brand-b-collection-1"),
    name: label("Collection B1"),
    brand: "brand-b",
    summary: copy("Collection card line"),
    intro: copy("Collection introduction, two sentences at most"),
    facts: [],
    keyFacts: [],
    colours: [option("colour-1")],
    surfaces: [],
    formats: { _: [{ format: label("30×60"), thickness: value(8.5), codes: { "colour-1": value("B1-001") } }] },
    formatLegend: [],
    material: { "colour-1": { _: { src: null, swatch: null } } },
    applications: [],
    thickness: [],
    formatGroups: [],
    media: { card: image("Collection B1 card"), hero: captioned("Collection B1 hero") },
    downloads: [],
    enquiry: { types: ["samples"] },
  };

  const productA1 = {
    ...meta("brand-a-product-1"),
    name: label("Product A1"),
    brand: "brand-a",
    collection: "brand-a-collection-1",
    category: "tiles",
    type: copy("Product function line"),
    summary: copy("Product summary, one sentence"),
    features: [copy("Product feature")],
    formats: [{ format: label("60×120"), thickness: value(9), codes: { "finish-1": value("P-001") }, label: label("Badge 1") }],
    formatLegend: [{ badge: label("Badge 1"), meaning: copy("What badge 1 means") }],
    finishes: [option("finish-1"), option("finish-2")],
    keyFacts: [{ label: copy("Key fact"), value: value("Ceramic") }],
    technical: technical(),
    scope: { included: [copy("Included part")], separate: [copy("Separate part")], shown: [] },
    downloads: [download("Product A1 sheet")],
    enquiry: { types: ["samples", "showroom"] },
    gallery: [captioned("Product A1 gallery 1"), captioned("Product A1 gallery 2")],
    media: {
      card: image("Product A1 card"),
      pair: [captioned("Product A1 pair 1"), captioned("Product A1 pair 2")],
      wide: captioned("Product A1 wide"),
    },
    detail: { statement: copy("Detail statement"), body: copy("Detail text"), image: captioned("Product A1 detail") },
    statement: copy("Product statement"),
    imageMode: "context",
    related: [{ type: "product", id: "brand-a-product-2" }],
  };

  const productA2 = {
    ...meta("brand-a-product-2"),
    name: label("Product A2"),
    brand: "brand-a",
    collection: null,
    type: copy("Product function line"),
    summary: copy("Product summary, one sentence"),
    formats: [],
    formatLegend: [],
    finishes: [],
    keyFacts: [],
    downloads: [],
    enquiry: { types: ["info"] },
    gallery: [],
    media: { card: image("Product A2 card") },
    imageMode: "isolated",
  };

  const productB1 = {
    ...meta("brand-b-product-1"),
    name: label("Product B1"),
    brand: "brand-b",
    collection: "brand-b-collection-1",
    type: copy("Product function line"),
    summary: copy("Product summary, one sentence"),
    formats: [],
    formatLegend: [],
    finishes: [{ ...option("finish-1"), name: copy("Finish name") }],
    keyFacts: [{ label: copy("Key fact"), value: value("Steel") }],
    downloads: [download("Product B1 sheet")],
    enquiry: { types: ["samples", "showroom"] },
    gallery: [captioned("Product B1 gallery 1")],
    media: { card: image("Product B1 card"), pair: [captioned("Product B1 pair 1"), captioned("Product B1 pair 2")] },
    imageMode: "context",
  };

  return {
    "site/settings.json": {
      status: reviewed,
      sources: [SOURCE],
      company: {
        name: { el: "Εταιρεία Δοκιμής", en: "Test Company" },
        since: value(1990),
        email: "info@example.test",
        web: "www.example.test",
        vat: null,
        gemi: null,
      },
      footer: { line: copy("Footer line"), social: [] },
      assist: { title: copy("Assist title"), body: copy("Assist text") },
      // The enquiry forms' consent sentence: {privacy} marks where the Privacy page's link goes.
      enquiry: { consent: { el: `${copy("Consent").el} ({privacy})`, en: `${copy("Consent").en} ({privacy})` } },
      seo: { titleTemplate: { el: "%s · Δοκιμή", en: "%s · Test" }, description: copy("Site description"), image: null },
    },
    "site/navigation.json": {
      header: [
        navItem("brands", "Brands", "Brands", { page: "brands" }),
        navItem("collections", "Συλλογές", "Collections", { page: "collections" }),
        navItem("products", "Προϊόντα", "Products", { page: "products" }),
        navItem("contact", "Επικοινωνία", "Contact", { page: "contact" }),
        navItem("moodboard", "Moodboard", "Moodboard", { page: "moodboard" }),
        navItem("showrooms", "Showrooms", "Showrooms", { page: "showrooms" }),
      ],
      footer: [
        {
          title: { el: "Προϊόντα", en: "Products" },
          items: [navItem("footer-brands", "Brands", "Brands", { page: "brands" }), navItem("footer-brand-a", "Brand A", "Brand A", { type: "brand", id: "brand-a" })],
        },
        { title: { el: "Εταιρεία", en: "Company" }, items: [navItem("about", "Εταιρεία", "Company", { page: "about" })] },
      ],
    },
    "site/redirects.json": [],
    "taxonomy/categories.json": [
      {
        id: "tiles",
        label: { el: "Πλακάκια", en: "Tiles" },
        subs: [{ id: "stone", label: { el: "Όψη πέτρας", en: "Stone look" }, proposed: true }],
      },
    ],
    "pages/home.json": page("home", {
      opener: { image: image("Home opener"), caption: copy("Home opener caption") },
      lead: copy("Home lead"),
      actions: {
        primary: { label: copy("Home primary action"), target: { page: "contact" }, enquiry: "showroom", showroom: "peristeri" },
        secondary: { label: copy("Home secondary action"), target: { page: "products" } },
      },
      tiles: { title: copy("Home tiles title"), link: { label: copy("Home tiles link"), target: { page: "brands" } }, items: PAGE_KEYS.slice(1, 6).map(tile) },
      collections: { title: copy("Home collections title"), items: ["brand-a-collection-1", "brand-b-collection-1"] },
      feature: {
        title: copy("Home feature title"),
        subject: { type: "collection", id: "brand-a-collection-1" },
        image: image("Home feature"),
        caption: copy("Home feature caption"),
      },
      showrooms: { title: copy("Home showrooms title") },
    }),
    "pages/brands.json": page("brands", { intro: copy("Brands page introduction") }),
    "pages/collections.json": page("collections"),
    "pages/products.json": page("products"),
    "pages/moodboard.json": page("moodboard"),
    "pages/showrooms.json": page("showrooms"),
    "pages/about.json": page("about", {
      opener: captioned("About opener"),
      blocks: [editorial("About block 1"), { ...editorial("About block 2"), link: { label: copy("About link"), target: { page: "showrooms" } } }],
      facts: [{ label: copy("About fact"), value: value("1990") }],
    }),
    "pages/contact.json": page("contact", { enquiry: { defaultType: "info" } }),
    "brands/brand-a.json": {
      ...meta("brand-a"),
      name: label("Brand A"),
      legal: label("Brand A legal name"),
      website: "https://brand-a.example.test/",
      summary: copy("Brand summary"),
      body: [copy("Brand introduction")],
      editorial: editorial("Brand A editorial"),
      media: { card: image("Brand A card"), hero: captioned("Brand A hero") },
      order: 1,
    },
    "brands/brand-b.json": { ...meta("brand-b"), name: label("Brand B"), summary: copy("Brand summary") },
    "collections/brand-a-collection-1.json": collectionA1,
    "collections/brand-b-collection-1.json": collectionB1,
    "products/brand-a-product-1.json": productA1,
    "products/brand-a-product-2.json": productA2,
    "products/brand-b-product-1.json": productB1,
    "showrooms/peristeri.json": { ...showroom("peristeri", "Περιστέρι", "Peristeri"), order: 1 },
    "showrooms/kolonaki.json": { ...showroom("kolonaki", "Κολωνάκι", "Kolonaki"), order: 2 },
    "moodboard/story-1.json": {
      ...meta("story-1"),
      eyebrow: copy("Story eyebrow"),
      title: copy("Story title"),
      body: copy("Story text"),
      image: {
        ...captioned("Story 1"),
        shown: [{ role: "floor", product: label("Product A1"), size: label("60×120"), ref: { type: "product", id: "brand-a-product-1" } }],
      },
      wide: captioned("Story 1 wide"),
      related: [{ type: "collection", id: "brand-a-collection-1" }],
      credits: [{ role: copy("Photograph"), name: label("Photographer") }],
    },
    "moodboard/story-2.json": {
      ...meta("story-2"),
      title: copy("Story title"),
      body: copy("Story text"),
      image: image("Story 2"),
      related: [{ type: "brand", id: "brand-b" }, { type: "showroom", id: "kolonaki" }, { type: "story", id: "story-1" }],
    },
  };
}

// ---------------------------------------------------------------- copy-on-write edits

function updateIn(value: unknown, path: readonly Segment[], update: (current: unknown) => unknown): unknown {
  if (path.length === 0) return update(value);
  const [head, ...rest] = path as [Segment, ...Segment[]];
  if (Array.isArray(value) && typeof head === "number") {
    return value.map((item, i) => (i === head ? updateIn(item, rest, update) : item));
  }
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const record = value as Readonly<Record<string, unknown>>;
    return { ...record, [head]: updateIn(record[String(head)], rest, update) };
  }
  throw new Error(`fixtures: cannot follow ${String(head)} into ${JSON.stringify(value)}`);
}

function fileOf(files: Files, file: string): unknown {
  if (!(file in files)) throw new Error(`fixtures: no file ${file}`);
  return files[file];
}

/** A copy of `files` with the value at `path` inside `file` replaced. */
export function setIn(files: Files, file: string, path: readonly Segment[], value: unknown): Files {
  return { ...files, [file]: updateIn(fileOf(files, file), path, () => value) };
}

/** A copy of `files` without the key or list item at `path` inside `file`. */
export function removeIn(files: Files, file: string, path: readonly Segment[]): Files {
  const parent = path.slice(0, -1);
  const last = path[path.length - 1];
  return {
    ...files,
    [file]: updateIn(fileOf(files, file), parent, (current) => {
      if (Array.isArray(current)) return current.filter((_, i) => i !== last);
      return Object.fromEntries(Object.entries(current as Record<string, unknown>).filter(([key]) => key !== String(last)));
    }),
  };
}

export function withFile(files: Files, file: string, value: unknown): Files {
  return { ...files, [file]: value };
}

export function withoutFile(files: Files, file: string): Files {
  return Object.fromEntries(Object.entries(files).filter(([name]) => name !== file));
}

// ---------------------------------------------------------------- public/ and disk

export interface FakeFile {
  readonly size: number;
  readonly width?: number;
  readonly height?: number;
}

/** A public/ folder in memory: each entry is a file; width and height make it a readable image. */
export function memoryPublicFiles(entries: Readonly<Record<string, FakeFile>>): PublicFiles {
  return {
    size: (path) => entries[path]?.size ?? null,
    dimensions: (path) => {
      const entry = entries[path];
      return entry?.width !== undefined && entry.height !== undefined ? { width: entry.width, height: entry.height } : null;
    },
  };
}

/** A picture list's entry for a file of these bytes at `path`: its size, the pixel size its header gives, its SHA-256. */
export function manifestEntry(path: string, bytes: Uint8Array, rights: readonly ManifestRights[] = []): ManifestEntry {
  const pixels = imageSize(bytes);
  return { path, bytes: bytes.length, width: pixels?.width ?? null, height: pixels?.height ?? null, sha256: createHash("sha256").update(bytes).digest("hex"), rights };
}

/**
 * Writes the picture list at `<root>/generated/media-manifest.json`, as npm run media:manifest writes it, holding
 * `entries` (none by default: the fixtures' records name no picture), and returns its path.
 */
export function writeMediaManifest(root: string, entries: readonly ManifestEntry[] = []): string {
  const file = join(root, "generated", "media-manifest.json");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, formatMediaManifest({ files: entries }));
  return file;
}

/** Writes `files` as JSON under `<root>/content` and returns that folder. */
export function writeContent(root: string, files: Files): string {
  const contentDir = join(root, "content");
  for (const [file, value] of Object.entries(files)) {
    const target = join(contentDir, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, `${JSON.stringify(value, null, 2)}\n`);
  }
  return contentDir;
}
