// What the prototype's menu panel and footer list, arranged from the site's own lists (round 13, task 1): the product columns of
// the old header's Products panel (nav.ts productsPanelColumns), the library items the old header carried, the two showrooms
// from the content records, the spaces and the category list. Pure: Shell resolves the words and passes them in, so the
// arrangement is tested without a page. Nothing here is the design system's demo data, and no count is shown, because the
// site holds no real number for a category's rows. Every address is in the page's language (round 17).
import type { ProductsPanelGroup } from "@/components/ds/SiteHeader";
import type { FooterColumn, MenuData, NavLink } from "@/components/floor-bath/types";
import type { Locale } from "@/lib/content/constants";
import { pageHref, showroomHref } from "./nav";

/** The words the menu and footer list, in the page's language. */
export interface ShellLabels {
  readonly allProducts: string;
  readonly allCollections: string;
  readonly collections: string;
  readonly brands: string;
  readonly moodboard: string;
  readonly showrooms: string;
  readonly contact: string;
  readonly library: string;
  readonly spaces: string;
  readonly startEnquiry: string;
  readonly products: string;
  readonly visit: string;
  readonly planVisit: string;
  readonly contactLink: string;
  readonly credits: string;
}

/** A showroom as the menu and footer need it: its page's id, name and address lines, from the content record. */
export interface ShellShowroom {
  readonly id: string;
  readonly name: string;
  readonly address: readonly string[];
}

const link = (href: string, label: string): NavLink => ({ href, label });

/** The library: the collections, the brands, the moodboard, the showrooms' index and the contact page, as the old header listed them. */
function libraryLinks(labels: ShellLabels, locale: Locale): readonly NavLink[] {
  return [
    link(pageHref("collections", locale), labels.collections),
    link(pageHref("brands", locale), labels.brands),
    link(pageHref("soon", locale), labels.moodboard),
    link(pageHref("showrooms", locale), labels.showrooms),
    link(pageHref("contact", locale), labels.contact),
  ];
}

export function menuData(
  labels: ShellLabels,
  columns: readonly (readonly ProductsPanelGroup[])[],
  spaces: readonly NavLink[],
  showrooms: readonly ShellShowroom[],
  locale: Locale,
): MenuData {
  return {
    allProducts: link(pageHref("categories", locale), labels.allProducts),
    columns: columns.map((column) =>
      column.map((group) => ({
        id: group.id ?? group.title.href,
        title: link(group.title.href, group.title.label),
        links: group.links.map((entry) => link(entry.href, entry.label)),
      })),
    ),
    library: { title: labels.library, links: libraryLinks(labels, locale) },
    spaces: { title: labels.spaces, links: spaces },
    showrooms: { title: labels.showrooms, links: showrooms.map((room) => link(showroomHref(room.id, locale), `${room.name} ↗`)) },
    enquiry: link(pageHref("enquiry", locale), labels.startEnquiry),
  };
}

/**
 * The footer's four columns: the categories, the library, the visit (the showrooms with their addresses) and the contact,
 * which ends with the Privacy page once that page exists (round 17, R-35).
 */
export function footerColumns(
  labels: ShellLabels,
  categories: readonly NavLink[],
  showrooms: readonly ShellShowroom[],
  web: string,
  locale: Locale,
  privacy: NavLink | null = null,
): readonly FooterColumn[] {
  return [
    { title: labels.products, links: [...categories, link(pageHref("categories", locale), labels.allProducts)] },
    {
      title: labels.library,
      links: [link(pageHref("collections", locale), labels.allCollections), link(pageHref("brands", locale), labels.brands), link(pageHref("soon", locale), labels.moodboard)],
    },
    {
      title: labels.visit,
      links: [
        ...showrooms.map((room) => ({ href: showroomHref(room.id, locale), label: room.name, meta: room.address.join(", ") })),
        link(pageHref("contact", locale), labels.planVisit),
      ],
    },
    {
      title: labels.contact,
      links: [
        link(pageHref("contact", locale), labels.contactLink),
        { href: `https://${web}`, label: web, external: true },
        link(pageHref("credits", locale), labels.credits),
        ...(privacy === null ? [] : [privacy]),
      ],
    },
  ];
}
