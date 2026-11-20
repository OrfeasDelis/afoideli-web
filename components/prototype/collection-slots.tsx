// The one per-collection code of the collection pages (round 13, task B): what a collection's page receives besides its
// record. Today one slot exists, the configurator, and one collection fills it: Itaca's washbasin configurator, whose
// data is the import's (prototype-data/itaca.json). The template only provides its section; a collection with no entry
// here gets the template alone, so a new record needs no code. Round 17: in the page's language; and Octo X's configurator
// moved here from its product page (D-09, the owner's choice: inside the collection page, as Itaca's is), its choice kept
// in the collection page's address.
import type { ConfiguratorSlot } from "@/components/floor-bath/collection";
import type { Locale } from "@/lib/content/constants";
import { itacaData } from "./configurator/itaca-data";
import { ItacaConfigurator } from "./configurator/ItacaConfigurator";
import { octoXData } from "./configurator/octo-x-data";
import { OctoXConfigurator } from "./configurator/OctoXConfigurator";
import { siteTranslator } from "./messages";
import { collectionPageHref, pageHref } from "./nav";
import { OCTO_X_SLUG } from "./octo-x-view";

export interface CollectionSlots {
  readonly configurator?: ConfiguratorSlot;
}

const SLOTS: Readonly<Record<string, (locale: Locale) => CollectionSlots>> = {
  "ceramica-cielo-itaca": (locale) => ({
    configurator: {
      title: siteTranslator(locale, "site.configurator")("itacaTitle"),
      content: <ItacaConfigurator data={itacaData(locale)} path={pageHref("itaca", locale)} enquiryHref="#enquiry" />,
    },
  }),
  [OCTO_X_SLUG]: (locale) => ({
    configurator: {
      title: siteTranslator(locale, "site.configurator")("octoTitle"),
      content: <OctoXConfigurator data={octoXData(locale)} path={collectionPageHref(OCTO_X_SLUG, locale)} enquiryHref="#enquiry" />,
    },
  }),
};

/** The slots of a collection's page, by its slug; none for every collection the registry does not name. */
export function collectionSlots(slug: string, locale: Locale): CollectionSlots {
  return Object.hasOwn(SLOTS, slug) ? (SLOTS[slug]?.(locale) ?? {}) : {};
}
