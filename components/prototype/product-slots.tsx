// The one per-product code of the product pages (round 14, task E): what a product's page receives besides its view, as
// collection-slots.tsx gives the collection pages theirs. One slot exists, the configurator. Octo X's filled it until round
// 17 (D-09): its configurator now stands on the Octo X collection page, as Itaca's does, and its product address leads
// there. The sheet only provides its section; a product with no entry here gets the sheet alone, so a new record needs no
// code.
import type { ConfiguratorSlot } from "@/components/floor-bath/collection";
import type { Locale } from "@/lib/content/constants";

export interface ProductSlots {
  readonly configurator?: ConfiguratorSlot;
}

const SLOTS: Readonly<Record<string, (locale: Locale) => ProductSlots>> = {};

/** The slots of a product's page, by its slug; none for every product the registry does not name. */
export function productSlots(slug: string, locale: Locale): ProductSlots {
  return Object.hasOwn(SLOTS, slug) ? (SLOTS[slug]?.(locale) ?? {}) : {};
}
