// The one per-collection code of the collection pages (round 13, task B): what a collection's page receives besides its
// record. Today one slot exists, the configurator, and one collection fills it: Itaca's washbasin configurator, whose
// data is the import's (prototype-data/itaca.json). The template only provides its section; a collection with no entry
// here gets the template alone, so a new record needs no code.
import type { ConfiguratorSlot } from "@/components/floor-bath/collection";
import { itacaData } from "./configurator/itaca-data";
import { ItacaConfigurator } from "./configurator/ItacaConfigurator";

export interface CollectionSlots {
  readonly configurator?: ConfiguratorSlot;
}

const SLOTS: Readonly<Record<string, () => CollectionSlots>> = {
  "ceramica-cielo-itaca": () => ({
    configurator: { title: "Επιλέξτε νιπτήρα, χρώμα και φινίρισμα", content: <ItacaConfigurator data={itacaData()} enquiryHref="#enquiry" /> },
  }),
};

/** The slots of a collection's page, by its slug; none for every collection the registry does not name. */
export function collectionSlots(slug: string): CollectionSlots {
  return SLOTS[slug]?.() ?? {};
}
