// The demo dataset's collections that still have a demo page (Pierre Vive, SensiTerre; Kore, Giant and Crush are content
// records since round 13, task D, made by the digest step from the Kronos journal) as the content layer's CollectionView, so
// that they go through the one collection template (round 13, task B). The dataset's entries have their own shape (the
// design system's Collection), not the content records': this adapter reads each field the entry states, validated at
// this boundary, and carries it into the view's field for it, and nothing else. It is the one transitional exception to
// "content through @/lib/content only", as the prototype's demo pages have been; it goes when these collections become
// content records. What it cannot carry, it leaves out (DECISIONS.md round 13, task B).
//
// The photograph slots are assigned by the entry's order: the hero (else the card), the card (else the hero), the next
// two photographs as the portraits and a third as the wide one (one alone is the wide one), the editorial photograph in
// the editorial block. Sizes, thicknesses and codes are the entry's, the thickness formatted as the site formats it.
// Round 17: in the page's language, read from the entry's own English where it has it; a value the entry gives in Greek
// alone (Pierre Vive's technical values, its source line and its open issues) is shown as the entry gives it.
import * as z from "zod";
import { demoFile, demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, demo, localize } from "@/components/ds-preview/demo/data";
import { PIERRE_VIVE_LEGEND } from "@/components/ds-preview/demo/props/format-matrix";
import { APPLICATIONS, DOWNLOAD_TYPES, FORMAT_GROUPS, type Locale } from "@/lib/content/constants";
import type { CollectionView, FormatLegendView, ImageView, ProductCard, RefView, ShownView } from "@/lib/content";
import { alternatesFor } from "@/lib/content/routes";
import { formatMeasure, withUnit } from "@/lib/format";
import { siteTranslator } from "./messages";
import { brandHref, collectionHref, COLLECTION_IDS, DECOR_PAGES, modelHref } from "./demo-addresses";
import { withPageLinks } from "./shown-links";

const Localized = z.union([z.string(), z.object({ el: z.string().optional(), en: z.string().optional() })]);
type Localized = z.infer<typeof Localized>;

const DemoPhoto = z.object({
  src: z.string(),
  alt: Localized,
  shown: z.array(z.tuple([z.string(), z.string(), z.string()])).optional(),
});
type DemoPhoto = z.infer<typeof DemoPhoto>;

const SizeRow = z.object({
  format: z.string(),
  thickness: z.number(),
  codes: z.record(z.string(), z.string()),
  grip: z.boolean().optional(),
  label: z.string().optional(),
});

/** The fields of the system's Collection that the collection page shows, as the demo dataset holds them. */
const DemoCollection = z.object({
  id: z.string(),
  name: z.string(),
  brand: z.string(),
  category: z.string().nullable(),
  sub: z.string().nullable(),
  summary: Localized,
  intro: Localized.optional(),
  facts: z.object({ el: z.array(z.string()), en: z.array(z.string()).optional() }),
  colours: z.array(z.object({ id: z.string(), name: z.string(), swatch: z.string() })).optional(),
  surfaces: z.array(z.object({ id: z.string(), name: z.string(), desc: Localized.optional(), thickness: z.array(z.number()).optional(), image: z.string().optional() })).optional(),
  material: z.record(z.string(), z.record(z.string(), z.object({ src: z.string(), swatch: z.string() }))).optional(),
  formats: z.record(z.string(), z.array(SizeRow)).optional(),
  formatsText: z.string().optional(),
  codes: z.string().optional(),
  decoratives: z.string().optional(),
  applications: z.array(z.enum(APPLICATIONS)).optional(),
  thickness: z.array(z.number()).optional(),
  formatGroups: z.array(z.enum(FORMAT_GROUPS)).optional(),
  decors: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        type: Localized,
        format: z.string(),
        thickness: z.number(),
        image: z.string(),
        media: z.enum(["context", "isolated"]),
        flag: z.boolean().optional(),
      }),
    )
    .optional(),
  technical: z
    .object({
      columns: z.array(z.string()),
      rows: z.array(z.object({ label: Localized, norm: z.string(), values: z.array(z.string()), span: z.boolean().optional() })),
      source: z.string(),
    })
    .optional(),
  media: z.record(z.string(), DemoPhoto),
  editorial: z.object({ eyebrow: Localized.optional(), title: Localized, body: Localized }).optional(),
  downloads: z
    .array(
      z.object({
        label: Localized,
        type: z.enum(DOWNLOAD_TYPES),
        size: z.string(),
        lang: z.string(),
        source: z.string(),
        status: z.enum(["available", "request"]),
        url: z.string(),
      }),
    )
    .optional(),
  flags: z.array(z.string()).optional(),
});
type DemoCollection = z.infer<typeof DemoCollection>;

/** The collections of the demo dataset that have a page (the address is /collections/<id>). */
export const DEMO_COLLECTION_IDS: readonly string[] = COLLECTION_IDS;

/** A demo collection's page: its view, and the conflicts its source records, shown open on the page. */
export interface DemoCollectionPage {
  readonly view: CollectionView;
  readonly openIssues: readonly string[];
}

/** Pierre Vive's legend, as its record would hold it (DECISIONS.md 1.6), in each language; the other entries have no size rows. */
const LEGENDS: Readonly<Record<string, typeof PIERRE_VIVE_LEGEND>> = { "pierre-vive": PIERRE_VIVE_LEGEND };

/** Where a photograph is held in its frame, as Pierre Vive's page held it. */
const POSITIONS: Readonly<Record<string, Readonly<Record<string, string>>>> = { "pierre-vive": { hero: "50% 62%", editorial: "50% 55%" } };

/** The media keys that are not application photographs. */
const RESERVED_MEDIA: ReadonlySet<string> = new Set(["hero", "card", "editorial"]);

/** A value of the entry in the page's language: its own text there, else its Greek. */
const textIn =
  (locale: Locale) =>
  (value: Localized | undefined): string =>
    localize(value ?? "", locale);

const millimetres = (value: number, locale: Locale): string => formatMeasure(value, "mm", locale);

function photo(entry: DemoCollection, key: string, locale: Locale): ImageView | null | undefined {
  const source = entry.media[key];
  if (source === undefined) return undefined;
  const base = demoImage(source.src, textIn(locale)(source.alt), POSITIONS[entry.id]?.[key]);
  if (base === null) return null;
  const own = { href: collectionHref(entry.id, locale), anchor: "#range" };
  const rows = withPageLinks((source.shown ?? []).map(([role, product, size]) => ({ role, product, size })), locale, own);
  const shown: readonly ShownView[] = rows.map((row) => ({ role: row.role, product: row.product, size: row.size || null, ...(row.href === undefined ? {} : { href: row.href }) }));
  return shown.length === 0 ? base : { ...base, shown };
}

function media(entry: DemoCollection, locale: Locale): CollectionView["media"] {
  const hero = photo(entry, "hero", locale) ?? photo(entry, "card", locale) ?? null;
  const card = photo(entry, "card", locale) ?? hero;
  const rest = Object.keys(entry.media)
    .filter((key: string) => !RESERVED_MEDIA.has(key))
    .map((key) => photo(entry, key, locale) ?? null);
  const [first, second, third] = rest;
  if (first !== undefined && second !== undefined) {
    return { card, hero, portraits: [first, second], ...(third === undefined ? {} : { wide: third }) };
  }
  return { card, hero, ...(first === undefined ? {} : { wide: first }) };
}

/** What the entry states in a line of its own besides its facts: the sizes, the codes, the decoratives (site.demo labels). */
function keyFacts(entry: DemoCollection, locale: Locale): CollectionView["keyFacts"] {
  const t = siteTranslator(locale, "site.demo");
  return [
    ...(entry.formatsText === undefined ? [] : [{ label: t("sizes"), value: entry.formatsText }]),
    ...(entry.codes === undefined ? [] : [{ label: t("codes"), value: entry.codes }]),
    ...(entry.decoratives === undefined ? [] : [{ label: t("decoratives"), value: entry.decoratives }]),
  ];
}

function material(entry: DemoCollection): CollectionView["material"] {
  const surfaces = entry.surfaces ?? [];
  return Object.fromEntries(
    (entry.colours ?? []).flatMap((colour) => {
      const bySurface = surfaces.flatMap((surface) => {
        const pair = entry.material?.[colour.id]?.[surface.image ?? surface.id];
        return pair === undefined ? [] : [[surface.id, { src: demoImage(pair.src, "")?.src ?? null, swatch: demoImage(pair.swatch, "")?.src ?? null }] as const];
      });
      return bySurface.length === 0 ? [] : [[colour.id, Object.fromEntries(bySurface)] as const];
    }),
  );
}

function formats(entry: DemoCollection, locale: Locale): CollectionView["formats"] {
  return Object.fromEntries(
    Object.entries(entry.formats ?? {}).map(([surface, rows]) => [
      surface,
      rows.map((row) => ({
        format: row.format,
        thickness: millimetres(row.thickness, locale),
        codes: row.codes,
        ...(row.grip === true ? { grip: true } : {}),
        ...(row.label === undefined ? {} : { label: row.label }),
      })),
    ]),
  );
}

function legend(entry: DemoCollection, locale: Locale): readonly FormatLegendView[] {
  return (LEGENDS[entry.id]?.[locale] ?? []).map((item) => ({ badge: item.badge ?? "", meaning: item.meaning }));
}

/** The decors as the collection's products: each has its own page; a decor whose thickness the source prints two ways shows its size only. */
function products(entry: DemoCollection, brand: RefView, self: RefView, locale: Locale): readonly ProductCard[] {
  return (entry.decors ?? []).map((decor) => ({
    id: decor.id,
    slug: DECOR_PAGES.find((page) => page.id === decor.id)?.slug ?? decor.id,
    name: decor.name,
    brand,
    collection: self,
    type: textIn(locale)(decor.type),
    summary: "",
    facts: decor.flag === true ? [withUnit(decor.format, "cm")] : [withUnit(decor.format, "cm"), millimetres(decor.thickness, locale)],
    image: demoImage(decor.image, ""),
    imageMode: decor.media,
    href: modelHref(decor.id, locale),
  }));
}

function view(entry: DemoCollection, locale: Locale): CollectionView {
  const text = textIn(locale);
  const href = collectionHref(entry.id, locale);
  const brand: RefView = { slug: entry.brand, name: brandName(entry.brand), href: brandHref(entry.brand, locale) };
  const self: RefView = { slug: entry.id, name: entry.name, href };
  const summary = text(entry.summary);
  const items = products(entry, brand, self, locale);
  const editorialPhoto = photo(entry, "editorial", locale);
  return {
    href,
    alternates: alternatesFor(collectionHref(entry.id, "el")),
    seo: { title: entry.name, description: summary },
    id: entry.id,
    slug: entry.id,
    name: entry.name,
    brand,
    back: { label: brand.name, href: brand.href, external: false },
    category: entry.category,
    sub: entry.sub,
    summary,
    intro: text(entry.intro),
    facts: entry.facts[locale] ?? entry.facts.el,
    keyFacts: keyFacts(entry, locale),
    colours: (entry.colours ?? []).map((colour) => ({ id: colour.id, name: colour.name, swatch: demoImage(colour.swatch, "")?.src ?? null, status: "documented" as const })),
    surfaces: (entry.surfaces ?? []).map((surface) => ({
      id: surface.id,
      name: surface.name,
      ...(surface.desc === undefined ? {} : { desc: text(surface.desc) }),
      thickness: (surface.thickness ?? []).map((value) => millimetres(value, locale)),
    })),
    formats: formats(entry, locale),
    formatLegend: legend(entry, locale),
    material: material(entry),
    applications: entry.applications ?? [],
    thickness: (entry.thickness ?? []).map((value) => millimetres(value, locale)),
    formatGroups: entry.formatGroups ?? [],
    media: media(entry, locale),
    ...(entry.editorial === undefined
      ? {}
      : { editorial: { eyebrow: text(entry.editorial.eyebrow), title: text(entry.editorial.title), body: text(entry.editorial.body), image: editorialPhoto ?? null } }),
    ...(entry.technical === undefined
      ? {}
      : {
          technical: {
            columns: entry.technical.columns,
            rows: entry.technical.rows.map((row) => ({ label: text(row.label), norm: row.norm, values: row.values, ...(row.span === undefined ? {} : { span: row.span }) })),
            source: entry.technical.source,
          },
        }),
    downloads: (entry.downloads ?? []).map((download) => ({ ...download, label: text(download.label), url: demoFile(download.url) })),
    // The demo's tile pages offered samples (SITE_PLAN.md 3.3, Collection: «Ζητήστε δείγματα»); the entry states no request type.
    enquiry: { types: ["samples"], href: "#enquiry" },
    products: { items, total: items.length },
  };
}

/** The page of a demo collection by its id, in a language, or null when the dataset has no collection with a page by that id. */
export function demoCollectionPage(id: string, locale: Locale): DemoCollectionPage | null {
  if (!DEMO_COLLECTION_IDS.includes(id)) return null;
  const found = demo.collections.find((entry) => entry.id === id);
  if (found === undefined) return null;
  const entry = DemoCollection.parse(found);
  return { view: view(entry, locale), openIssues: entry.flags ?? [] };
}
