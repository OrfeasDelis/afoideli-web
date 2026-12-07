// The one per-collection code of the collection pages: what a collection's page receives besides its record. One slot
// exists, the configurator, and two collections fill it, each from its own data in configurator-data/, kept by hand by
// the owner's decision: Itaca's washbasin configurator, and Octo X's, which stands inside its collection page as
// Itaca's does, by the owner's choice; each keeps its selection in the collection page's address. The template only
// provides the section; a collection with no entry here gets the template alone, so a new record needs no code. Each
// configurator is in the page's language, and its collection is the one its data names, so no slug is written here.
import type { ConfiguratorSlot } from "@/components/templates/collection";
import { pictureAddresses } from "@/lib/content";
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
      content: <ItacaConfigurator data={itacaData(locale, pictureAddresses())} path={collectionPageHref(ITACA_COLLECTION, locale)} enquiryHref="#enquiry" />,
    },
  }),
  [OCTO_X_COLLECTION]: (locale) => ({
    configurator: {
      title: siteTranslator(locale, "site.configurator")("octoTitle"),
      content: <OctoXConfigurator data={octoXData(locale, pictureAddresses())} path={collectionPageHref(OCTO_X_COLLECTION, locale)} enquiryHref="#enquiry" />,
    },
  }),
};

/** The slots of a collection's page, by its slug; none for every collection the registry does not name. */
export function collectionSlots(slug: string, locale: Locale): CollectionSlots {
  return Object.hasOwn(SLOTS, slug) ? (SLOTS[slug]?.(locale) ?? {}) : {};
}
