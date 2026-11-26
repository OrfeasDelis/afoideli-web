// Synthetic product views for the product sheet's tests (components/templates/product): a product rich in options and
// files (finishes with their codes and photographs, sizes with codes, key facts, features, a set's scope, technical
// data, files, products of its collection), one whose finishes are grouped by the part they finish, one with a single
// photograph and few facts, and a minimal one (a name and a summary). Every value is a test value, not a fact of any
// product.
import type { ImageView, OptionView, ProductCard, ProductView } from "@/lib/content";

/** The non-breaking space between a value and its unit, as the views write it. */
export const NB = " ";

export function photo(name: string, extra: Partial<ImageView> = {}): ImageView {
  return { src: `/media/test/${name}.webp`, width: 1200, height: 800, alt: `Φωτογραφία δοκιμής ${name}`, ...extra };
}

const BRAND = { slug: "brand-test", name: "Brand Test", href: "/brands/brand-test" };
const COLLECTION = { slug: "series-test", name: "Σειρά δοκιμής", href: "/collections/series-test" };

export function product(overrides: Partial<ProductView>): ProductView {
  const slug = overrides.slug ?? "product-test";
  return {
    href: `/products/${slug}`,
    alternates: { el: `/products/${slug}`, en: `/en/products/${slug}`, "x-default": `/products/${slug}` },
    seo: { title: "Δοκιμή", description: "" },
    id: slug,
    slug,
    name: "Προϊόν δοκιμής",
    brand: BRAND,
    collection: COLLECTION,
    back: { label: COLLECTION.name, href: COLLECTION.href, external: false },
    type: "Είδος δοκιμής",
    summary: "Μία πρόταση δοκιμής.",
    features: [],
    formats: [],
    formatLegend: [],
    finishes: [],
    keyFacts: [],
    downloads: [],
    enquiry: { types: ["info", "showroom"], href: "#enquiry" },
    gallery: [],
    media: { card: null },
    imageMode: "context",
    related: [],
    ...overrides,
  };
}

export const option = (id: string, extra: Partial<OptionView> = {}): OptionView => ({
  id,
  name: `Φινίρισμα ${id}`,
  swatch: `/media/test/${id}.webp`,
  status: "documented",
  ...extra,
});

export function card(id: string, extra: Partial<ProductCard> = {}): ProductCard {
  return {
    id,
    slug: id,
    name: `Προϊόν ${id}`,
    brand: BRAND,
    collection: COLLECTION,
    type: "Είδος δοκιμής",
    summary: "Είδος δοκιμής, περίληψη.",
    image: photo(id),
    imageMode: "isolated",
    href: `/products/${id}`,
    ...extra,
  };
}

/** Rich in options and files: three photographs with captions, finishes with codes in the three states, sizes with codes. */
export const RICH = product({
  slug: "rich-test",
  name: "R-100",
  type: "Μπαταρία δοκιμής",
  summary: "Μίκτης δοκιμής με μία λαβή.",
  features: ["Ενσωματωμένο αερατέρ δοκιμής", "Ύψος 28 cm"],
  keyFacts: [
    { label: "Σχεδιαστής", value: "Designer Test & Second Designer Test" },
    { label: "Τοποθέτηση", value: "Επιτραπέζια" },
    { label: "Ύψος", value: `28${NB}cm` },
  ],
  finishes: [
    option("chrome", { note: "R 02 100", image: 0 }),
    option("black", { note: "R 13 100", image: 1 }),
    option("gold", { note: "R 41 100", status: "unknown" }),
    option("copper", { status: "unavailable" }),
  ],
  formats: [
    { format: "60×120", thickness: `6${NB}mm`, codes: { chrome: "S-001", black: "S-002" }, label: "2.0" },
    { format: "60×60", thickness: `9${NB}mm`, codes: { chrome: "S-003" }, grip: true },
  ],
  formatLegend: [{ badge: "Grip", meaning: "αντιολισθηρή εκδοχή" }],
  scope: { included: ["Εξωτερικό τμήμα: R-100"], separate: ["Εντοιχιζόμενο τμήμα"], shown: [] },
  technical: {
    columns: ["1", "3"],
    rows: [{ label: "Παροχή (l/min) ανά πίεση (bar)", norm: "EN 817", values: ["3,8", "5,1"] }],
    source: "Φύλλο δοκιμής",
  },
  downloads: [
    { label: "Τεχνικό σχέδιο", type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "" },
    { label: "Οδηγίες", type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "" },
  ],
  gallery: [photo("r1", { caption: "R 02 100: Φινίρισμα chrome" }), photo("r2", { caption: "R 13 100: Φινίρισμα black" }), photo("r3")],
  media: { card: photo("r1") },
  imageMode: "isolated",
  related: [card("rel-1"), card("rel-2")],
});

/** Finishes grouped by the part they finish: each group's name is the note its options share. */
export const GROUPED = product({
  slug: "grouped-test",
  name: "Νιπτήρας δοκιμής 90",
  type: "Νιπτήρας με έπιπλο 90",
  summary: "Νιπτήρας με έπιπλο 90 της σειράς δοκιμής.",
  keyFacts: [{ label: "Διαστάσεις επίπλου", value: "cm 90 x 33,5 x 85 h" }],
  finishes: [
    option("c1", { note: "Φινιρίσματα κεραμικού" }),
    option("c2", { note: "Φινιρίσματα κεραμικού", status: "unknown" }),
    option("w1", { note: "Φινιρίσματα ξύλου" }),
    option("w2", { note: "Φινιρίσματα ξύλου", status: "unavailable" }),
  ],
  downloads: [{ label: "Τεχνικό φύλλο", type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "" }],
  gallery: [photo("g1", { caption: "Νιπτήρας με έπιπλο 90" }), null, photo("g2")],
  media: { card: photo("g1") },
  related: [card("rel-3", { collection: null })],
});

/** A single photograph and few facts: one finish with its code, files, one related product of no collection. */
export const SINGLE = product({
  slug: "single-test",
  name: "S-200",
  collection: null,
  back: { label: BRAND.name, href: BRAND.href, external: false },
  type: "Σωλήνας δοκιμής",
  summary: "Εύκαμπτος σωλήνας δοκιμής.",
  keyFacts: [{ label: "Μήκος", value: `1500${NB}mm` }],
  finishes: [option("x", { note: "S-200.X", image: 0 })],
  downloads: [{ label: "Τεχνικό φύλλο", type: "PDF", size: "—", lang: "—", source: "Brand Test", status: "request", url: "" }],
  gallery: [photo("s1", { caption: "S-200.X: Φινίρισμα x" })],
  media: { card: photo("s1") },
  imageMode: "isolated",
  related: [card("rel-4", { collection: null })],
});

/** The least a record gives: a name, a type and a summary; no photograph with a file. */
export const MINIMAL = product({ slug: "minimal-test", name: "Ελάχιστο προϊόν", gallery: [null] });
