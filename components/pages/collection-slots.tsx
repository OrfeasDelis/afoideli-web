// The one per-collection code of the collection pages (round 13, task B): what a collection's page receives besides its
// record. One slot exists, the configurator, and two collections fill it, each from its own data in configurator-data/,
// kept by hand since round 17, wave 8 (RD-04): Itaca's washbasin configurator, and Octo X's, which moved here from its
// product page (D-09, the owner's choice: inside the collection page, as Itaca's is), its choice kept in the collection
// page's address. The template only provides the section; a collection with no entry here gets the template alone, so
// a new record needs no code. Round 17: in the page's language; wave 8 (CN-11): each configurator's collection is the one
// its data names.
import type { ConfiguratorSlot } from "@/components/templates/collection";
import type { Locale } from "@/lib/content/constants";
import { ITACA_COLLECTION, itacaData } from "./configurator/itaca-data";
import { ItacaConfigurator } from "./configurator/ItacaConfigurator";
import { OCTO_X_COLLECTION, octoXData } from "./configurator/octo-x-data";
import { OctoXConfigurator } from "./configurator/OctoXConfigurator";
import { siteTranslator } from "./messages";
import { collectionPageHref } from "./nav";

export interface CollectionSlots {
  readonly configurator?: ConfiguratorSlot;
}

const SLOTS: Readonly<Record<string, (locale: Locale) => CollectionSlots>> = {
  [ITACA_COLLECTION]: (locale) => ({
    configurator: {
      title: siteTranslator(locale, "site.configurator")("itacaTitle"),
      content: <ItacaConfigurator data={itacaData(locale)} path={collectionPageHref(ITACA_COLLECTION, locale)} enquiryHref="#enquiry" />,
    },
  }),
  [OCTO_X_COLLECTION]: (locale) => ({
    configurator: {
      title: siteTranslator(locale, "site.configurator")("octoTitle"),
      content: <OctoXConfigurator data={octoXData(locale)} path={collectionPageHref(OCTO_X_COLLECTION, locale)} enquiryHref="#enquiry" />,
    },
  }),
};

/** The slots of a collection's page, by its slug; none for every collection the registry does not name. */
export function collectionSlots(slug: string, locale: Locale): CollectionSlots {
  return Object.hasOwn(SLOTS, slug) ? (SLOTS[slug]?.(locale) ?? {}) : {};
}
