// The Zucchetti and Cielo products as the prototype lists them, read from prototype-data/catalogue.json, which
// scripts/import-configurators.ts writes from the supplier data. Functions and installations are the supplier's own
// words (the import takes nothing else); a card shows only what the data holds.
import catalogueJson from "@/prototype-data/catalogue.json";
import type { FilterFacet, FilterItem } from "@/components/ds/FilterBar";
import type { ImageView } from "@/components/ds/types";

export interface L {
  readonly el: string;
  readonly en: string;
}
interface Named {
  readonly id: string;
  readonly label: L;
}
export interface CatalogueImage {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly alt: L;
}
export interface CatalogueItem {
  readonly id: string;
  readonly slug: string;
  readonly brand: "zucchetti" | "ceramica-cielo";
  /** The supplier's code (a Zucchetti item) or the name the supplier prints (a Cielo item). */
  readonly code: string;
  readonly series?: string;
  readonly sub?: "washbasins" | "wc";
  readonly type: L;
  readonly function: Named;
  readonly installations: readonly Named[];
  readonly finishes?: readonly { readonly id: string; readonly name: L }[];
  readonly image: CatalogueImage | null;
  readonly sourceUrl: string;
  readonly flagged: boolean;
}

const catalogue = catalogueJson as unknown as { readonly zucchetti: readonly CatalogueItem[]; readonly cielo: readonly CatalogueItem[] };

export const ZUCCHETTI_ITEMS: readonly CatalogueItem[] = catalogue.zucchetti;
export const CIELO_ITEMS: readonly CatalogueItem[] = catalogue.cielo;

export const BRAND_NAMES: Readonly<Record<CatalogueItem["brand"], string>> = { zucchetti: "Zucchetti", "ceramica-cielo": "Ceramica Cielo" };

/** The address of a product's page: the record page of the main site, which every imported product has. */
export function productHref(item: CatalogueItem): string {
  return `/products/${item.slug}`;
}

export function imageView(image: CatalogueImage | null): ImageView {
  return image === null ? null : { src: image.src, width: image.width, height: image.height, alt: image.alt.el };
}

/** One facet from the items' values: its options in the order they first appear, none when fewer than two exist. */
function facet(id: string, label: string, values: readonly (readonly Named[])[]): FilterFacet {
  const options = new Map<string, string>();
  for (const list of values) for (const value of list) if (!options.has(value.id)) options.set(value.id, value.label.el);
  return { id, label, options: [...options].map(([optionId, optionLabel]) => ({ id: optionId, label: optionLabel })) };
}

/** The listing's facets, only for fields the items hold: brand, function, installation and, for faucets, finish. */
export function facetsFor(items: readonly CatalogueItem[], withFinish: boolean): readonly FilterFacet[] {
  const brands = items.map((item) => [{ id: item.brand, label: { el: BRAND_NAMES[item.brand], en: BRAND_NAMES[item.brand] } }]);
  const facets = [
    facet("brand", "Brand", brands),
    facet("function", "Λειτουργία", items.map((item) => [item.function])),
    facet("installation", "Τοποθέτηση", items.map((item) => item.installations)),
    ...(withFinish ? [facet("finish", "Φινίρισμα", items.map((item) => (item.finishes ?? []).map((f) => ({ id: f.id, label: f.name }))))] : []),
  ];
  return facets.filter((entry) => entry.options.length >= 2);
}

export function valuesOf(item: CatalogueItem): NonNullable<FilterItem["values"]> {
  return {
    brand: [item.brand],
    function: [item.function.id],
    installation: item.installations.map((installation) => installation.id),
    finish: (item.finishes ?? []).map((finish) => finish.id),
  };
}
