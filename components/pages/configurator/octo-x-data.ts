// The Octo X data as the configurator takes it: configurator-data/octo-x.json, made from the supplier's data and kept
// by hand, by the owner's decision, until the collection is collected again (its collection record says so). It is
// reduced to the page's language (the data holds Greek and English), so that the page sends the client component only
// what it shows. Nothing is added here: a size or a language the source does not state stays «—», as the Downloads
// component (components/ui/Downloads) writes it.
import octoJson from "@/configurator-data/octo-x.json";
import type { DownloadType, DownloadView } from "@/components/ui/Downloads";
import type { Locale } from "@/lib/content/constants";
import { formatFixed, withUnit } from "@/lib/format";
import type { OctoData, OctoFinish, OctoGroup, OctoImage, OctoModel, OctoSwatch, OctoVariant } from "./octo-x";

interface L {
  readonly el: string;
  readonly en: string;
}
interface RawDownload {
  readonly label: L;
  readonly type: string;
  readonly sizeBytes: number | null;
  readonly languages: readonly string[];
  readonly source: string;
  readonly status: "request" | "available";
  readonly file: string | null;
}
interface RawVariant {
  readonly finish: string;
  readonly sku: string;
  readonly image: (OctoSwatch & { readonly alt: L }) | null;
}
interface RawModel {
  readonly code: string;
  readonly sourceUrl: string;
  readonly summary: L;
  readonly scope: { readonly included: readonly L[]; readonly separate: readonly L[]; readonly combine: readonly L[] };
  readonly downloads: readonly RawDownload[];
  readonly variants: readonly RawVariant[];
}
interface RawGroup {
  readonly id: string;
  readonly function: { readonly id: string; readonly label: L };
  readonly label: L;
  readonly installations: readonly { readonly id: string; readonly label: L }[];
  readonly models: readonly RawModel[];
}
interface RawData {
  readonly collection: { readonly name: string; readonly sourceUrl: string };
  readonly finishes: readonly { readonly id: string; readonly code: string; readonly name: L; readonly swatch: OctoSwatch | null }[];
  readonly groups: readonly RawGroup[];
}

const NOT_STATED = "—";
const BYTES_PER_MB = 1024 * 1024;
const DOWNLOAD_TYPES: readonly string[] = ["PDF", "DWG", "DXF", "3DS", "ZIP"];

function downloadType(type: string): DownloadType {
  if (!DOWNLOAD_TYPES.includes(type)) throw new Error(`Octo X download of an unlisted type ${type}`);
  return type as DownloadType;
}

function downloadView(raw: RawDownload, locale: Locale): DownloadView {
  return {
    label: raw.label[locale],
    type: downloadType(raw.type),
    size: raw.sizeBytes === null ? NOT_STATED : withUnit(formatFixed(raw.sizeBytes / BYTES_PER_MB, 1, locale), "MB"),
    lang: raw.languages.length === 0 ? NOT_STATED : raw.languages.join(" · "),
    source: raw.source,
    status: raw.status,
    url: raw.file ?? "",
  };
}

function variantOf(raw: RawVariant, locale: Locale): OctoVariant {
  const image: OctoImage | null = raw.image === null ? null : { ...raw.image, alt: raw.image.alt[locale] };
  return { finish: raw.finish, sku: raw.sku, image };
}

function modelOf(raw: RawModel, locale: Locale): OctoModel {
  return {
    code: raw.code,
    sourceUrl: raw.sourceUrl,
    summary: raw.summary[locale],
    included: raw.scope.included.map((entry) => entry[locale]),
    separate: raw.scope.separate.map((entry) => entry[locale]),
    combine: raw.scope.combine.map((entry) => entry[locale]),
    downloads: raw.downloads.map((download) => downloadView(download, locale)),
    variants: raw.variants.map((variant) => variantOf(variant, locale)),
  };
}

function groupOf(raw: RawGroup, locale: Locale): OctoGroup {
  return {
    id: raw.id,
    fn: raw.function.id,
    label: raw.label[locale],
    installations: raw.installations.map((entry) => ({ id: entry.id, label: entry.label[locale] })),
    models: raw.models.map((model) => modelOf(model, locale)),
  };
}

/** The configurator's data in a language, in the data's order. */
export function octoXData(locale: Locale): OctoData {
  const raw = octoJson as unknown as RawData;
  const functions = new Map<string, string>();
  for (const group of raw.groups) if (!functions.has(group.function.id)) functions.set(group.function.id, group.function.label[locale]);
  const finishes: readonly OctoFinish[] = raw.finishes.map((finish) => ({ ...finish, name: finish.name[locale] }));
  return {
    name: raw.collection.name,
    sourceUrl: raw.collection.sourceUrl,
    functions: [...functions].map(([id, label]) => ({ id, label })),
    groups: raw.groups.map((group) => groupOf(group, locale)),
    finishes,
  };
}

/** The collection record the configurator stands on, as its data names it, so that no slug is written in code. */
export const OCTO_X_COLLECTION: string = (octoJson as unknown as { readonly collection: { readonly id: string } }).collection.id;

/**
 * Octo X's address as a product, in Greek: the collection's slug under /products/. The product route leads it to the
 * configurator, which stands on the collection page.
 */
export const OCTO_PATH = `/products/${OCTO_X_COLLECTION}`;
