// The one per-product code of the product pages (round 14, task E): what a product's page receives besides its view, as
// collection-slots.tsx gives the collection pages theirs. Today one slot exists, the configurator, and one product fills it:
// Octo X, whose function, model and finish are chosen in its configurator (prototype-data/octo-x.json), which keeps the
// choice in the address. The sheet only provides its section; a product with no entry here gets the sheet alone, so a new
// record needs no code. Round 17: in the page's language.
import type { ConfiguratorSlot } from "@/components/floor-bath/collection";
import type { Locale } from "@/lib/content/constants";
import { octoXData } from "./configurator/octo-x-data";
import { OctoXConfigurator } from "./configurator/OctoXConfigurator";
import { siteTranslator } from "./messages";
import { pageHref } from "./nav";
import { OCTO_X_SLUG } from "./octo-x-view";

export interface ProductSlots {
  readonly configurator?: ConfiguratorSlot;
}

const SLOTS: Readonly<Record<string, (locale: Locale) => ProductSlots>> = {
  [OCTO_X_SLUG]: (locale) => ({
    configurator: {
      title: siteTranslator(locale, "site.configurator")("octoTitle"),
      content: <OctoXConfigurator data={octoXData(locale)} path={pageHref("octoX", locale)} enquiryHref="#enquiry" />,
    },
  }),
};

/** The slots of a product's page, by its slug; none for every product the registry does not name. */
export function productSlots(slug: string, locale: Locale): ProductSlots {
  return Object.hasOwn(SLOTS, slug) ? (SLOTS[slug]?.(locale) ?? {}) : {};
}
