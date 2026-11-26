// The kitchen layout's page index, pure and tested (tests/templates/collection-families-model.test.ts): the
// compositions, a sheet's configurations and codes, the door types, the collection's own words, its other photographs,
// the files, similar kitchens; each only when the record and the page have it, in that one order. Nothing branches on a
// slug or a brand.
import type { Translate } from "@/components/site/i18n";
import type { CollectionView } from "@/lib/content";
import { documentsLabel, familyOf, optionsWord, showsRange } from "../model";

export type KitchenSectionId = "products" | "configurations" | "codes" | "range" | "about" | "photos" | "documents" | "similar";

/** The kitchen page's sections, in its one order, after the opener and before the enquiry band. */
export const KITCHEN_SECTION_ORDER: readonly KitchenSectionId[] = ["products", "configurations", "codes", "range", "about", "photos", "documents", "similar"];

export interface KitchenSectionEntry {
  readonly id: KitchenSectionId;
  readonly label: string;
}

/** What the page shows that the record alone does not decide: the about split, the row of photographs, similar kitchens. */
export interface KitchenPresence {
  readonly about: boolean;
  readonly photos: boolean;
  readonly similar: boolean;
}

export function kitchenSections(view: CollectionView, presence: KitchenPresence, t: Translate, common: Translate): readonly KitchenSectionEntry[] {
  const family = familyOf(view.category);
  const labels: Readonly<Record<KitchenSectionId, string | null>> = {
    products: view.products.items.length > 0 ? t("compositions") : null,
    configurations: view.configurations === undefined ? null : t("configurations"),
    codes: view.codes === undefined ? null : t("codes"),
    range: showsRange(view, family) ? optionsWord(view, family, t) : null,
    about: presence.about ? common("theCollection") : null,
    photos: presence.photos ? common("photos") : null,
    documents: view.downloads.length > 0 || view.technical !== undefined ? documentsLabel(view, t) : null,
    similar: presence.similar ? t("similar") : null,
  };
  return KITCHEN_SECTION_ORDER.flatMap((id) => {
    const label = labels[id];
    return label === null ? [] : [{ id, label }];
  });
}
