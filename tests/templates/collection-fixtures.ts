// Synthetic collection views for the collection template's tests (round 13, task B): a tile-like record (colours,
// surfaces, sizes, material, technical data, files), a product family's (products, finishes as colours, key facts and
// fact sentences), a kitchen's (compositions, door types), and a minimal one (a name, a summary, one photograph). Every
// value is a test value, not a fact of any product.
import type { CollectionView, ImageView, OptionView, ProductCard } from "@/lib/content";

const NB = " ";

export function photo(name: string, extra: Partial<ImageView> = {}): ImageView {
  return { src: `/media/test/${name}.webp`, width: 1200, height: 800, alt: `Φωτογραφία δοκιμής ${name}`, ...extra };
}

const BRAND = { slug: "brand-test", name: "Brand Test", href: "/brands/brand-test" };

export function collection(overrides: Partial<CollectionView>): CollectionView {
  return {
    href: "/collections/test",
    alternates: { el: "/collections/test", en: "/en/collections/test", "x-default": "/collections/test" },
    seo: { title: "Δοκιμή", description: "" },
    id: "test",
    slug: "test",
    name: "Δοκιμή",
    brand: BRAND,
    back: { label: BRAND.name, href: BRAND.href, external: false },
    category: null,
    sub: null,
    summary: "Μία πρόταση δοκιμής.",
    intro: "",
    facts: [],
    keyFacts: [],
    colours: [],
    surfaces: [],
    formats: {},
    formatLegend: [],
    material: {},
    applications: [],
    thickness: [],
    formatGroups: [],
    media: { card: photo("card"), hero: photo("hero") },
    downloads: [],
    enquiry: { types: ["info"], href: "#enquiry" },
    products: { items: [], total: 0 },
    ...overrides,
  };
}

const option = (id: string, extra: Partial<OptionView> = {}): OptionView => ({ id, name: `Option ${id}`, swatch: `/media/test/${id}.webp`, status: "documented", ...extra });

export function card(id: string, extra: Partial<ProductCard> = {}): ProductCard {
  return {
    id,
    slug: id,
    name: `Product ${id}`,
    brand: BRAND,
    collection: { slug: "test", name: "Δοκιμή", href: "/collections/test" },
    type: "Είδος δοκιμής",
    summary: "Είδος δοκιμής, περίληψη.",
    image: photo(id),
    imageMode: "context",
    href: `/products/${id}`,
    ...extra,
  };
}

/** A tile-like record: colours with material images on two surfaces, sizes on both, technical data and one file. */
export const TILE = collection({
  name: "Πλακάκι δοκιμής",
  category: "tiles",
  sub: "stone",
  intro: "Εισαγωγή δοκιμής σε δύο προτάσεις. Δεύτερη πρόταση.",
  facts: ["2 χρώματα", `6 / 9${NB}mm`],
  colours: [option("c1"), option("c2", { status: "unknown" })],
  surfaces: [
    { id: "s1", name: "Surface One", thickness: [`6${NB}mm`] },
    { id: "s2", name: "Surface Two", desc: "Ανάγλυφη επιφάνεια", thickness: [`9${NB}mm`] },
  ],
  formats: {
    s1: [{ format: "60×120", thickness: `6${NB}mm`, codes: { c1: "T-001", c2: "T-002" } }],
    s2: [{ format: "60×60", thickness: `9${NB}mm`, codes: { c1: "T-003" }, grip: true }],
  },
  formatLegend: [{ badge: "Grip", meaning: "αντιολισθηρή εκδοχή" }],
  material: {
    c1: { s1: { src: "/media/test/m-c1-s1.webp", swatch: "/media/test/c1.webp" }, s2: { src: "/media/test/m-c1-s2.webp", swatch: "/media/test/c1.webp" } },
    c2: { s1: { src: "/media/test/m-c2-s1.webp", swatch: "/media/test/c2.webp" }, s2: { src: null, swatch: null } },
  },
  applications: ["floor"],
  thickness: [`6${NB}mm`, `9${NB}mm`],
  media: { card: photo("card"), hero: photo("hero"), portraits: [photo("p1", { caption: "Λεζάντα δοκιμής" }), photo("p2")] },
  technical: {
    columns: [`6${NB}mm`, `9${NB}mm`],
    rows: [{ label: "Απορρόφηση νερού", norm: "ISO 10545-3", values: ["0,1 %", "0,1 %"], span: true }],
    source: "Κατάλογος δοκιμής",
  },
  downloads: [{ label: "Κατάλογος δοκιμής", type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "" }],
  enquiry: { types: ["samples", "info"], href: "#enquiry" },
});

/**
 * TILE's data filed under no category: the standard template's range explorer, sizes, gallery and documents, which every
 * family without a layout of its own still takes (tiles take the tile layout since round 15).
 */
export const RANGED: CollectionView = { ...TILE, name: "Γκάμα δοκιμής", category: null, sub: null };

/** A product family's record: finishes as colours, products, key facts and a fact sentence. */
export const FITTINGS = collection({
  name: "Σειρά δοκιμής",
  category: "taps",
  intro: "Εισαγωγή της σειράς δοκιμής.",
  facts: ["Όλα τα είδη της σειράς δοκιμής έχουν περιοριστή παροχής"],
  keyFacts: [{ label: "Σχεδιαστής", value: "Designer Test" }],
  colours: [option("f1"), option("f2", { status: "unavailable" }), option("f3", { status: "unknown" })],
  products: { items: [card("p1"), card("p2")], total: 2 },
  enquiry: { types: ["info", "showroom"], href: "#enquiry" },
});

/**
 * FITTINGS' data filed under shower enclosures: a product family that still takes the standard template (taps take the
 * fittings layout since round 15, sanitary ware since round 17, bathroom furniture since round 17, wave 5; enclosures wait
 * for their first collection). The name is the one it had while bathroom furniture waited too.
 */
export const FURNITURE: CollectionView = { ...FITTINGS, category: "enclosures" };

/** A kitchen's record: door types as finish groups, compositions as products. */
export const KITCHEN = collection({
  name: "Κουζίνα δοκιμής",
  category: "kitchens",
  facts: ["Μακριά περιγραφή πόρτας δοκιμής που δεν εμφανίζεται"],
  keyFacts: [{ label: "Σχεδιασμός", value: "Design Test" }],
  colours: [
    option("d1", { group: "Πόρτα με ξύλινο πλαίσιο, πάχος 2,3 cm" }),
    option("d2", { group: "Σκελετός κουζίνας" }),
    option("d3", { group: "Λακαρισμένη πόρτα, πάχος 2,2 cm" }),
  ],
  products: {
    items: [card("comp-1", { name: "Κουζίνα 1", type: "Σύνθεση με νησίδα", summary: "Σύνθεση με νησίδα, πόρτες δοκιμής Ash" }), card("comp-2", { name: "Κουζίνα 2", type: "Γωνιακή σύνθεση", summary: "Γωνιακή σύνθεση" })],
    total: 2,
  },
  downloads: [{ label: "Κατάλογος", type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "" }],
  enquiry: { types: ["info", "showroom"], href: "#enquiry" },
});

/** The least a record needs for a page: a name, a summary and one photograph. */
export const MINIMAL = collection({ name: "Ελάχιστη συλλογή", media: { card: photo("only"), hero: photo("only") } });
