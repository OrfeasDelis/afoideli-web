// Zucchetti Octo X's page on the one product sheet (round 14, task E), as the content layer's ProductView: the name the
// configurator's data gives (prototype-data/octo-x.json), the brand, summary, opening photograph and request types of the
// collection record (content/collections/zucchetti-octo-x.json, whose own page is /collections/zucchetti-octo-x again since
// the round 15 review; this page is the configurator's and stays as it was), and, as its facts, how many
// models and finishes the configurator holds. The choice of function, model and finish is the configurator's, in the
// sheet's slot (product-slots.tsx), so the sheet lists no finish of its own: two selectors would not agree. The opening
// photograph names the exact products it shows (ZOX5515 in PVD Brushed British Gold, ZOX5516 in PVD Brushed Gold, as the
// record's caption says), each leading to the configurator with that model and finish chosen; the rows say what the
// caption would, so the caption is not said twice. Pure: the route reads the record and the data, in the page's language.
import type { CollectionView, ImageView, ProductView, RefView, ShownView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { alternatesFor, ENQUIRY_ANCHOR, localizeHref, pathFor } from "@/lib/content/routes";
import { octoHref, resolveOcto, type OctoData } from "./configurator/octo-x";
import { OCTO_PATH, OCTO_X_COLLECTION } from "./configurator/octo-x-data";
import { siteTranslator } from "./messages";
import { pageHref } from "./nav";
import { recordBack } from "./record-back";

/** Octo X's address segment: its collection record's slug, as the configurator's data names it (wave 8, CN-11). */
export const OCTO_X_SLUG = OCTO_X_COLLECTION;

/** The brand every Octo X product is (the configurator's summary names it too). */
const brandOf = (locale: Locale): RefView => ({ slug: "zucchetti", name: "Zucchetti", href: pathFor("brand", "zucchetti", locale) });

/** The products the opening photograph shows, as its record names them: each row leads to the configurator set to it. */
const HERO_PRODUCTS = [
  { model: "ZOX5515", finish: "xp31" },
  { model: "ZOX5516", finish: "xp41" },
] as const;

function heroShown(data: OctoData, locale: Locale): readonly ShownView[] {
  return HERO_PRODUCTS.map(({ model, finish }) => {
    const group = data.groups.find((entry) => entry.models.some((candidate) => candidate.code === model));
    if (group === undefined) throw new Error(`The hero photograph names ${model}, which the Octo X data lacks`);
    const resolved = resolveOcto(data, { fn: group.fn, g: group.id, m: model, f: finish });
    return { role: group.label, product: `${model} · ${resolved.finish.name}`, size: null, href: `${octoHref(resolved, localizeHref(OCTO_PATH, locale))}#configurator` };
  });
}

/** The record's opening photograph without its caption, with the rows that name its products. */
function opener(record: CollectionView | null, data: OctoData, locale: Locale): ImageView | null {
  const hero = record?.media.hero ?? null;
  if (hero === null) return null;
  const { src, width, height, alt, position } = hero;
  return { src, width, height, alt, ...(position === undefined ? {} : { position }), shown: heroShown(data, locale) };
}

/** The configurator's product page in a language: the record and the data are that language's. */
export function octoXProductView(record: CollectionView | null, data: OctoData, locale: Locale): ProductView {
  const t = siteTranslator(locale, "site.product");
  const brand = record?.brand ?? brandOf(locale);
  const summary = record?.summary ?? "";
  const image = opener(record, data, locale);
  const models = data.groups.reduce((count, group) => count + group.models.length, 0);
  return {
    href: localizeHref(OCTO_PATH, locale),
    alternates: alternatesFor(OCTO_PATH),
    seo: { title: data.name, description: summary },
    id: OCTO_X_SLUG,
    slug: OCTO_X_SLUG,
    name: data.name,
    brand,
    // Octo X is the collection: its page names no collection above it.
    collection: null,
    back: { ...(recordBack(record?.category, locale) ?? { href: pageHref("soon", locale), label: siteTranslator(locale, "site.common")("products") }), external: false },
    category: record?.category ?? null,
    // The data names no one type for the whole range; each model's is the configurator's.
    type: "",
    summary,
    features: [],
    formats: [],
    formatLegend: [],
    finishes: [],
    keyFacts: [
      { label: t("models"), value: String(models) },
      { label: t("finishes"), value: String(data.finishes.length) },
    ],
    // Each model's files are the configurator's, beside the model chosen.
    downloads: [],
    enquiry: { types: record?.enquiry.types ?? ["info"], href: ENQUIRY_ANCHOR },
    gallery: [image],
    media: { card: image },
    imageMode: "context",
    related: [],
  };
}
