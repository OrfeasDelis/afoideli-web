// What the preview route shows: one page per component of the original design package (design-system/vendor),
// reproducing its own preview (design-system/vendor/components/<Name>/preview.html) with the site's components, and the
// overlays fixture (OverlaysPreview.tsx). Each entry carries the group and the subtitle that the package's preview card
// gives it (its @dsCard comment), for the page's heading and the index. Cover and the five proof layouts are reference
// material and have no page. The preview route is not a site page: listRoutes, the sitemap and the content routes never
// include it, so its addresses are built here rather than by lib/content/routes.ts.
import { routing, type Locale } from "@/i18n/routing";

/** The groups of the package's preview cards, in the order the index lists them, then the route's own fixture. */
export const PREVIEW_GROUPS = ["Brand", "Layout", "Navigation", "Catalogue", "Product detail", "Editorial", "Actions", "Fixtures"] as const;
export type PreviewGroup = (typeof PREVIEW_GROUPS)[number];

export interface PreviewInfo {
  /** The address segment, /ds-preview/<name>: the component's name in lowercase words joined by hyphens. */
  readonly name: string;
  /** The component's name, which titles its page. */
  readonly title: string;
  readonly group: PreviewGroup;
  /** What the preview shows, in the package's words (its card's subtitle). */
  readonly subtitle: string;
}

/** The 24 components of the design package, as its preview cards present them, then the overlays fixture. */
export const PREVIEW_CATALOGUE = [
  { name: "logo", title: "Logo", group: "Brand", subtitle: "Greek and Latin lockups, clear space, minimum size, backgrounds" },
  { name: "footer", title: "Footer", group: "Layout", subtitle: "Ink footer: paper logo, products, company, both showrooms, the letterhead's short rule above the URL" },
  { name: "category-tabs", title: "CategoryTabs", group: "Navigation", subtitle: "Sub-category links in the live catalogue order, Greek labels, scrollable on phones" },
  { name: "mobile-nav", title: "MobileNav", group: "Navigation", subtitle: "390px: bar, drawer with categories, showroom phones, language" },
  { name: "search", title: "Search", group: "Navigation", subtitle: "Accent-insensitive suggestions grouped by type; empty, loading and no-result states" },
  { name: "site-header", title: "SiteHeader", group: "Navigation", subtitle: "Desktop header, products menu, English, tablet bar" },
  { name: "collection-card", title: "CollectionCard", group: "Catalogue", subtitle: "4:5 image, brand, name, one line, two or three facts, colour strip, save toggle" },
  { name: "filter-bar", title: "FilterBar", group: "Catalogue", subtitle: "Facet popovers, active chips, live result count, reset, empty result, phone sheet, listing footer" },
  { name: "model-card", title: "ModelCard", group: "Catalogue", subtitle: "1:1 frame, brand · programme, model name, function line, distinguishing facts" },
  { name: "swatch", title: "Swatch", group: "Catalogue", subtitle: "Material swatches with readable names; selected, unavailable and unknown are told apart without colour" },
  { name: "composition-module", title: "CompositionModule", group: "Product detail", subtitle: "Kitchens and other programmes: a composition, its units and dimensions, materials shown, project enquiry" },
  { name: "downloads", title: "Downloads", group: "Product detail", subtitle: "Typed list: format, size, languages, source; download or request" },
  { name: "format-matrix", title: "FormatMatrix", group: "Product detail", subtitle: "Which sizes exist in which surface and thickness — one table instead of a card per format" },
  { name: "gallery", title: "Gallery", group: "Product detail", subtitle: "Large 4:5 stage, thumbnails, counter, captions that name what is shown" },
  { name: "info-panel", title: "InfoPanel", group: "Product detail", subtitle: "Model identity, one-line summary, documented options, contextual enquiry, honest availability" },
  { name: "range-explorer", title: "RangeExplorer", group: "Product detail", subtitle: "Tile range: colour × surface → material image, sizes, thickness, codes; save the exact selection" },
  { name: "set-scope", title: "SetScope", group: "Product detail", subtitle: "What a presented model or set includes, what must be bought separately, and what is only in the photograph" },
  { name: "spec-table", title: "SpecTable", group: "Product detail", subtitle: "Key facts as a definition list; dense performance data as a scrollable table with norms" },
  { name: "editorial-split", title: "EditorialSplit", group: "Editorial", subtitle: "Image and short text that explain material or application, ending in the products shown" },
  { name: "button", title: "Button", group: "Actions", subtitle: "Primary (one per view), secondary, ghost, links, icon buttons; every state" },
  { name: "enquiry-form", title: "EnquiryForm", group: "Actions", subtitle: "Contextual enquiry: request type, products attached, showroom, validation with an error summary, honest demo feedback" },
  { name: "feedback", title: "Feedback", group: "Actions", subtitle: "Notices: error summary, confirmation, demo status, unknown availability, empty result" },
  { name: "shortlist", title: "Shortlist", group: "Actions", subtitle: "Enhancement: save collections, exact selections and models, then send them in one enquiry. Not a cart." },
  { name: "showroom-card", title: "ShowroomCard", group: "Actions", subtitle: "Address, hours, phones, directions and a booking route for each showroom" },
  { name: "overlays", title: "Overlays", group: "Fixtures", subtitle: "The ported drawers and toast on a page that scrolls, opened from their own buttons (step 1.9)" },
] as const satisfies readonly PreviewInfo[];

export type PreviewName = (typeof PREVIEW_CATALOGUE)[number]["name"];

/** The entry of that name; throws when the catalogue has none, so that a page never titles itself wrongly. */
export function previewInfo(name: PreviewName): PreviewInfo {
  const info = PREVIEW_CATALOGUE.find((entry) => entry.name === name);
  if (info === undefined) throw new Error(`The preview catalogue has no entry "${name}"`);
  return info;
}

/** The segment every preview address starts with. */
const PREVIEW_ROOT = "/ds-preview";

/** The preview route's address in a language: its index, or one preview; Greek unprefixed, English under /en. */
export function previewHref(locale: Locale, name?: PreviewName): string {
  const path = name === undefined ? PREVIEW_ROOT : `${PREVIEW_ROOT}/${name}`;
  return locale === routing.defaultLocale ? path : `/${locale}${path}`;
}
