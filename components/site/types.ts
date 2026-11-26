// The view data the shell's components (components/shell) take. Every string is already in the page's language and
// every href final: the components never see a stored record or build an address. The menu's products, library and
// showrooms are the site's own (components/pages/PageFrame.tsx builds them through components/pages/shell-data.ts),
// never the original layouts' demo data.

/** A link as the shell lists it. `meta` is a small line under the label (the footer's showroom address). */
export interface NavLink {
  readonly href: string;
  readonly label: string;
  readonly meta?: string;
  /** Opens off the site: a new tab, with rel="noopener". */
  readonly external?: boolean;
}

/** One category of the menu: its title link, and the links under it. */
export interface MenuGroup {
  readonly id: string;
  readonly title: NavLink;
  readonly links: readonly NavLink[];
}

/** What the menu panel lists: the product columns, then the library column with the showrooms and the enquiry link. */
export interface MenuData {
  readonly allProducts: NavLink;
  /** The product columns left to right; each column stacks its groups. */
  readonly columns: readonly (readonly MenuGroup[])[];
  readonly library: { readonly title: string; readonly links: readonly NavLink[] };
  /** The spaces the catalogue can also be browsed by; left out of the panel when it has no links. */
  readonly spaces: { readonly title: string; readonly links: readonly NavLink[] };
  readonly showrooms: { readonly title: string; readonly links: readonly NavLink[] };
  readonly enquiry: NavLink;
}

/** One column of the footer's sitemap. */
export interface FooterColumn {
  readonly title: string;
  readonly links: readonly NavLink[];
}
