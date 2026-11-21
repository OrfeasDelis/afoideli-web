// The demo dataset's products that have a page of their own (Dave Cabinet Highline and Backwall, Flow, the six Pierre Vive
// decors) as the content layer's ProductView, so that they stand on the one product sheet (round 14, task E), as
// demo-collection-view.ts brings the demo collections onto the one collection template. The dataset's entries have their
// own shape (the design system's Model; a decor is a Model of its collection): this adapter reads each field the entry
// states, validated at this boundary, and carries it into the view's field for it, and nothing else. It is the one
// transitional exception to "content through @/lib/content only", as the demo pages have been; it goes when these
// products become content records. What the view has no field for (the entry's `unknown` list, its sources, why a flagged
// decor shows no thickness) is left out.
//
// The facts are the entry's key facts, then its one size, thickness and codes as printed, then its programme. A finish is
// tied to the first photograph whose «Στη φωτογραφία» rows name it as the entry names it, so the sheet's status line says
// the truth about it. A thin model's line on where its finish is shown is its photograph's caption. Related products are
// the ones the dataset puts beside it: the models of the same programme, and the other decors of the same collection.
// Round 17: in the page's language, read from the entry's own English where it has it, else from its Greek.
import * as z from "zod";
import { demoFile, demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize } from "@/components/ds-preview/demo/data";
import { ShownRows } from "@/components/ds-preview/demo/props/shown";
import { Localized } from "@/components/ds-preview/demo/schemas";
import { DOWNLOAD_STATUSES, DOWNLOAD_TYPES, IMAGE_MODES, OPTION_STATUSES, type Locale } from "@/lib/content/constants";
import type { ImageView, OptionView, ProductCard, ProductView, RefView, ShownView, SpecRowView } from "@/lib/content";
import { alternatesFor, ENQUIRY_ANCHOR, pathFor } from "@/lib/content/routes";
import { formatMeasure, withUnit } from "@/lib/format";
import { demoCollectionPage } from "./demo-collection-view";
import { siteTranslator } from "./messages";
import { brandHref, collectionHref, DECOR_PAGES, modelHref } from "./demo-addresses";
import { categoryHref, categoryLabel } from "./nav";
import { withPageLinks } from "./shown-links";

const DemoPhoto = z.object({ src: z.string(), alt: Localized, shown: ShownRows.nullable().optional() });

const DemoOption = z.object({
  id: z.string(),
  name: Localized,
  swatch: z.string().nullable(),
  status: z.enum(OPTION_STATUSES),
  note: Localized.optional(),
});

const DemoDownload = z.object({
  label: Localized,
  type: z.enum(DOWNLOAD_TYPES),
  size: z.string(),
  lang: z.string(),
  source: z.string(),
  status: z.enum(DOWNLOAD_STATUSES),
  url: z.string(),
});

/** The fields of the system's Model (components/index.d.ts) that a product page shows, as the demo dataset holds a model or a decor. */
const DemoModel = z.object({
  id: z.string(),
  name: z.string(),
  brand: z.string(),
  programme: z.string().nullable().optional(),
  category: z.string().optional(),
  type: Localized,
  summary: Localized.optional(),
  features: z.array(Localized).optional(),
  keyFacts: z.array(z.object({ label: Localized, value: Localized })).optional(),
  finishes: z.array(DemoOption).optional(),
  /** Where the model's finish is shown, in a line of its own: its photograph's caption. */
  finishNote: Localized.optional(),
  gallery: z.array(DemoPhoto).optional(),
  /** The one photograph of a model without a gallery, and its alt text. */
  image: z.string().optional(),
  alt: Localized.optional(),
  media: z.enum(IMAGE_MODES).optional(),
  /** One size as the supplier prints it (cm), its thickness (mm) and its codes, as one printed line. */
  format: z.string().optional(),
  thickness: z.number().optional(),
  codes: z.string().optional(),
  /** The source prints the decor's thickness two ways (its collection's flags say how): the thickness is left out. */
  flag: z.boolean().optional(),
  scope: z.object({ included: z.array(Localized), separate: z.array(Localized), shown: z.array(Localized) }).optional(),
  downloads: z.array(DemoDownload).optional(),
});
type DemoModel = z.infer<typeof DemoModel>;

/** The fields of a demo collection that a decor's page reads: its address, its name and its category. */
const DecorCollection = z.object({ id: z.string(), name: z.string(), category: z.string() });

/** Where a demo product stands: its address, the page its trail leads back through, its collection, and its neighbours. */
export interface DemoPlace {
  /** The address's last segment: /products/<slug>. */
  readonly slug: string;
  /** The category page of the product's family, which the trail leads back through. */
  readonly back: { readonly href: string; readonly label: string };
  readonly collection: RefView | null;
  /** The products the page names beside it. */
  readonly related: readonly ProductCard[];
}

/** A value of the entry in the page's language: its own text there, else its Greek. */
const textIn =
  (locale: Locale) =>
  (value: z.infer<typeof Localized> | undefined): string =>
    localize(value ?? "", locale);

const brandRef = (id: string, locale: Locale): RefView => ({ slug: id, name: brandName(id), href: brandHref(id, locale) });

/** A photograph's «Στη φωτογραφία» rows, each linked to its collection's page where the prototype has one, else plain text. */
function shownRows(rows: z.infer<typeof ShownRows>, locale: Locale): readonly ShownView[] {
  return withPageLinks(
    rows.map(([role, product, size]) => ({ role, product, size })),
    locale,
  ).map((row) => ({
    role: row.role,
    product: row.product,
    size: row.size || null,
    ...(row.href === undefined ? {} : { href: row.href }),
  }));
}

/** A decor names no alt text: its name, its type and its collection say what the photograph shows. */
function decorAlt(entry: DemoModel, collection: RefView | null, locale: Locale): string {
  return `${entry.name}, ${textIn(locale)(entry.type)}${collection === null ? "" : ` (${collection.name})`}`;
}

/** The gallery, in the entry's order; a model without one shows its one photograph, captioned by its finish line. */
function photos(entry: DemoModel, collection: RefView | null, locale: Locale): readonly (ImageView | null)[] {
  const text = textIn(locale);
  if (entry.gallery !== undefined) {
    return entry.gallery.map((photo) => {
      const image = demoImage(photo.src, text(photo.alt));
      if (image === null) return null;
      const shown = shownRows(photo.shown ?? [], locale);
      return shown.length === 0 ? image : { ...image, shown };
    });
  }
  if (entry.image === undefined) return [];
  const image = demoImage(entry.image, entry.alt === undefined ? decorAlt(entry, collection, locale) : text(entry.alt));
  if (image === null) return [null];
  return [entry.finishNote === undefined ? image : { ...image, caption: text(entry.finishNote) }];
}

/** The position of the first photograph whose rows name the finish, as the entry names it; none when no row does. */
function photographOf(entry: DemoModel, name: string): number | undefined {
  const position = (entry.gallery ?? []).findIndex((photo) => (photo.shown ?? []).some(([, product]) => product === name));
  return position === -1 ? undefined : position;
}

function finishes(entry: DemoModel, locale: Locale): readonly OptionView[] {
  const text = textIn(locale);
  return (entry.finishes ?? []).map((option) => {
    const name = text(option.name);
    const image = photographOf(entry, name);
    return {
      id: option.id,
      name,
      swatch: option.swatch === null ? null : (demoImage(option.swatch, "")?.src ?? null),
      status: option.status,
      ...(option.note === undefined ? {} : { note: text(option.note) }),
      ...(image === undefined ? {} : { image }),
    };
  });
}

/** The entry's key facts, then its size, thickness and codes as printed, then its programme unless a key fact states it (site.demo labels). */
function keyFacts(entry: DemoModel, locale: Locale): readonly SpecRowView[] {
  const text = textIn(locale);
  const t = siteTranslator(locale, "site.demo");
  const programmeLabel = t("programme");
  const stated = (entry.keyFacts ?? []).map((fact) => ({ label: text(fact.label), value: text(fact.value) }));
  const measures = [
    ...(entry.format === undefined ? [] : [{ label: t("size"), value: withUnit(entry.format, "cm") }]),
    ...(entry.thickness === undefined || entry.flag === true ? [] : [{ label: t("thickness"), value: formatMeasure(entry.thickness, "mm", locale) }]),
    ...(entry.codes === undefined ? [] : [{ label: t("codes"), value: entry.codes }]),
  ];
  const { programme } = entry;
  const programmeFact =
    programme === null || programme === undefined || programme === "" || stated.some((fact) => fact.label === programmeLabel) ? [] : [{ label: programmeLabel, value: programme }];
  return [...stated, ...measures, ...programmeFact];
}

function viewOf(entry: DemoModel, place: DemoPlace, locale: Locale): ProductView {
  const text = textIn(locale);
  const href = pathFor("product", place.slug, locale);
  const summary = text(entry.summary);
  const gallery = photos(entry, place.collection, locale);
  const { scope } = entry;
  return {
    href,
    alternates: alternatesFor(pathFor("product", place.slug, "el")),
    seo: { title: entry.name, description: summary },
    id: entry.id,
    slug: place.slug,
    name: entry.name,
    brand: brandRef(entry.brand, locale),
    collection: place.collection,
    back: { label: place.back.label, href: place.back.href, external: false },
    type: text(entry.type),
    summary,
    features: (entry.features ?? []).map(text),
    formats: [],
    formatLegend: [],
    finishes: finishes(entry, locale),
    keyFacts: keyFacts(entry, locale),
    ...(scope === undefined ? {} : { scope: { included: scope.included.map(text), separate: scope.separate.map(text), shown: scope.shown.map(text) } }),
    downloads: (entry.downloads ?? []).map((download) => ({ ...download, label: text(download.label), url: demoFile(download.url) })),
    // The demo's product pages asked for information (their one action read «Ζητήστε πληροφορίες»); the entry states no request type.
    enquiry: { types: ["info"], href: ENQUIRY_ANCHOR },
    gallery,
    media: { card: gallery.find((image) => image !== null) ?? null },
    imageMode: entry.media ?? "context",
    related: place.related,
  };
}

/** A demo model or decor as the content layer's ProductView in a language; throws, naming the field, on an entry of another shape. */
export function demoProductView(entry: unknown, place: DemoPlace, locale: Locale): ProductView {
  return viewOf(DemoModel.parse(entry), place, locale);
}

// ---------------------------------------------------------------- the dataset's products with a page

/** The demo models with a page of their own, by their id in the dataset; nav.ts holds their addresses. */
const MODEL_IDS = ["highline", "backwall", "flow"] as const;

/** A product address's last segment. */
const slugOf = (href: string): string => href.slice(href.lastIndexOf("/") + 1);

/** The category page a product's trail leads back through; throws, naming the product, when its entry names none. */
function categoryBack(category: string | undefined, id: string, locale: Locale): DemoPlace["back"] {
  if (category === undefined) throw new Error(`The demo product ${id} names no category`);
  return { href: categoryHref(category, locale), label: categoryLabel(category, locale) };
}

function modelCard(entry: DemoModel, slug: string, locale: Locale): ProductCard {
  const text = textIn(locale);
  const [image = null] = photos(entry, null, locale);
  return {
    id: entry.id,
    slug,
    name: entry.name,
    brand: brandRef(entry.brand, locale),
    collection: null,
    type: text(entry.type),
    summary: text(entry.summary),
    image: image === null ? null : { src: image.src, width: image.width, height: image.height, alt: image.alt },
    imageMode: entry.media ?? "context",
    href: pathFor("product", slug, locale),
  };
}

interface DemoPage {
  readonly slug: string;
  readonly view: (locale: Locale) => ProductView;
}

function modelPages(): readonly DemoPage[] {
  const models = MODEL_IDS.map((id) => ({ slug: slugOf(modelHref(id, "el")), entry: DemoModel.parse(byId(demo.models, id, "model")) }));
  return models.map(({ slug, entry }) => {
    const programme = entry.programme ?? null;
    const neighbours = models.filter((other) => other.slug !== slug && programme !== null && other.entry.programme === programme);
    return {
      slug,
      view: (locale) =>
        viewOf(entry, { slug, back: categoryBack(entry.category, entry.id, locale), collection: null, related: neighbours.map((other) => modelCard(other.entry, other.slug, locale)) }, locale),
    };
  });
}

function decorPages(): readonly DemoPage[] {
  return DECOR_PAGES.map((page) => {
    const found = demo.collections.find((collection) => (collection.decors ?? []).some((decor) => decor.id === page.id));
    const decor = found?.decors?.find((candidate) => candidate.id === page.id);
    if (found === undefined || decor === undefined) throw new Error(`The demo dataset has no decor ${page.id}`);
    const collection = DecorCollection.parse(found);
    return {
      slug: page.slug,
      view: (locale) => {
        const ref: RefView = { slug: collection.id, name: collection.name, href: collectionHref(collection.id, locale) };
        const related = (demoCollectionPage(collection.id, locale)?.view.products.items ?? []).filter((card) => card.id !== page.id);
        return demoProductView(decor, { slug: page.slug, back: categoryBack(collection.category, page.id, locale), collection: ref, related }, locale);
      },
    };
  });
}

const PAGES: readonly DemoPage[] = [...modelPages(), ...decorPages()];

/** The demo products with a page, by their address's last segment: the three models, then the decors. */
export const DEMO_PRODUCT_SLUGS: readonly string[] = PAGES.map((page) => page.slug);

/** A demo product's view by its slug, in a language, or null when no demo product has a page at that address. */
export function demoProductPage(slug: string, locale: Locale): ProductView | null {
  return PAGES.find((page) => page.slug === slug)?.view(locale) ?? null;
}
