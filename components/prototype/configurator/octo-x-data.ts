// The Octo X data as the configurator takes it: prototype-data/octo-x.json, which scripts/import-configurators.ts writes
// from the supplier data, reduced to Greek, so that the page sends the client component only what it shows. Nothing is
// added here: a size or a language the source does not state stays «—», as the system's downloads write it.
import octoJson from "@/prototype-data/octo-x.json";
import type { DownloadType, DownloadView } from "@/components/ds/Downloads";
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

function downloadView(raw: RawDownload): DownloadView {
  return {
    label: raw.label.el,
    type: downloadType(raw.type),
    size: raw.sizeBytes === null ? NOT_STATED : `${(raw.sizeBytes / BYTES_PER_MB).toFixed(1).replace(".", ",")} MB`,
    lang: raw.languages.length === 0 ? NOT_STATED : raw.languages.join(" · "),
    source: raw.source,
    status: raw.status,
    url: raw.file ?? "",
  };
}

function variantOf(raw: RawVariant): OctoVariant {
  const image: OctoImage | null = raw.image === null ? null : { ...raw.image, alt: raw.image.alt.el };
  return { finish: raw.finish, sku: raw.sku, image };
}

function modelOf(raw: RawModel): OctoModel {
  return {
    code: raw.code,
    sourceUrl: raw.sourceUrl,
    summary: raw.summary.el,
    included: raw.scope.included.map((entry) => entry.el),
    separate: raw.scope.separate.map((entry) => entry.el),
    combine: raw.scope.combine.map((entry) => entry.el),
    downloads: raw.downloads.map(downloadView),
    variants: raw.variants.map(variantOf),
  };
}

function groupOf(raw: RawGroup): OctoGroup {
  return {
    id: raw.id,
    fn: raw.function.id,
    label: raw.label.el,
    installations: raw.installations.map((entry) => ({ id: entry.id, label: entry.label.el })),
    models: raw.models.map(modelOf),
  };
}

/** The configurator's data, in the data's order. */
export function octoXData(): OctoData {
  const raw = octoJson as unknown as RawData;
  const functions = new Map<string, string>();
  for (const group of raw.groups) if (!functions.has(group.function.id)) functions.set(group.function.id, group.function.label.el);
  const finishes: readonly OctoFinish[] = raw.finishes.map((finish) => ({ ...finish, name: finish.name.el }));
  return {
    name: raw.collection.name,
    sourceUrl: raw.collection.sourceUrl,
    functions: [...functions].map(([id, label]) => ({ id, label })),
    groups: raw.groups.map(groupOf),
    finishes,
  };
}
