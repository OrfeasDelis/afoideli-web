// The Itaca data as the configurator takes it: prototype-data/itaca.json, which scripts/import-configurators.ts writes from
// the supplier data, reduced to Greek and to the products the configurator offers (the washbasins and the fitting for the
// oval one). A finish is held once, by id, and each product lists the ids it offers: the source lists a colour per
// product, and a colour a product does not list is one the configurator shows as unavailable. Nothing is added here.
import itacaJson from "@/prototype-data/itaca.json";
import type { DownloadType, DownloadView } from "@/components/ds/Downloads";
import type { ItacaData, ItacaFinish, ItacaImage, ItacaProduct, ItacaSwatch } from "./itaca";

interface L {
  readonly el: string;
  readonly en: string;
}
interface RawImage extends ItacaSwatch {
  readonly alt: L;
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
interface RawFinish {
  readonly id: string;
  readonly code: string;
  readonly name: L;
  readonly swatch: ItacaSwatch | null;
  readonly image?: RawImage | null;
}
interface RawProduct {
  readonly id: string;
  readonly name: L;
  readonly type: L;
  readonly dimensions: string;
  readonly articleCodes: readonly string[];
  readonly sourceUrl: string;
  readonly image: RawImage | null;
  readonly finishGroups: readonly { readonly id: string; readonly label: L; readonly finishes: readonly RawFinish[] }[];
  readonly downloads: readonly RawDownload[];
}
interface RawData {
  readonly collection: { readonly name: string; readonly designer: string; readonly sourceUrl: string };
  readonly products: Readonly<Record<string, RawProduct>>;
  readonly variants: { readonly "343": { readonly overflow: { readonly without: readonly string[]; readonly with: readonly string[] } } };
  readonly symmetricalCodes: readonly string[];
}

/** The products the configurator offers: the washbasins, and the fitting for the oval one. The floor module is a model card. */
const OFFERED: readonly string[] = ["343", "344", "345", "350", "351", "352", "353", "354", "355", "382"];
const NOT_STATED = "—";
const BYTES_PER_MB = 1024 * 1024;
const DOWNLOAD_TYPES: readonly string[] = ["PDF", "DWG", "DXF", "3DS", "ZIP"];

function downloadView(raw: RawDownload): DownloadView {
  if (!DOWNLOAD_TYPES.includes(raw.type)) throw new Error(`Itaca download of an unlisted type ${raw.type}`);
  return {
    label: raw.label.el,
    type: raw.type as DownloadType,
    size: raw.sizeBytes === null ? NOT_STATED : `${(raw.sizeBytes / BYTES_PER_MB).toFixed(1).replace(".", ",")} MB`,
    lang: raw.languages.length === 0 ? NOT_STATED : raw.languages.join(" · "),
    source: raw.source,
    status: raw.status,
    url: raw.file ?? "",
  };
}

const imageOf = (raw: RawImage | null | undefined): ItacaImage | null => (raw ? { ...raw, alt: raw.alt.el } : null);

function first<T>(items: readonly T[], what: string): T {
  const [head] = items;
  if (head === undefined) throw new Error(`Itaca data has no ${what}`);
  return head;
}

/** The configurator's data, in the data's order. */
export function itacaData(): ItacaData {
  const raw = itacaJson as unknown as RawData;
  const finishes: Record<string, ItacaFinish> = {};
  const groupLabels: Record<string, string> = {};
  const products: Record<string, ItacaProduct> = {};
  for (const id of OFFERED) {
    const product = raw.products[id];
    if (product === undefined) throw new Error(`Itaca data has no product ${id}`);
    for (const group of product.finishGroups) {
      groupLabels[group.id] = group.label.el;
      for (const finish of group.finishes) {
        finishes[finish.id] ??= { id: finish.id, code: finish.code, name: finish.name.el, group: group.id, swatch: finish.swatch };
      }
    }
    products[id] = {
      id,
      name: product.name.el,
      type: product.type.el,
      dimensions: product.dimensions,
      articleCodes: product.articleCodes,
      sourceUrl: product.sourceUrl,
      image: imageOf(product.image),
      finishes: product.finishGroups.flatMap((group) => group.finishes.map((finish) => ({ id: finish.id, image: imageOf(finish.image) }))),
      downloads: product.downloads.map(downloadView),
    };
  }
  const overflow = raw.variants["343"].overflow;
  return {
    name: raw.collection.name,
    designer: raw.collection.designer,
    sourceUrl: raw.collection.sourceUrl,
    finishes,
    groupLabels,
    products,
    overflowCodes: { without: first(overflow.without, "code without overflow"), with: first(overflow.with, "code with overflow") },
    symmetricalCodes: raw.symmetricalCodes,
  };
}
