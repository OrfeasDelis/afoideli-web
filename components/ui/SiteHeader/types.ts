// SiteHeader's view types: the sections of the main navigation as Site.navigation.header gives them, every label in
// the page's language and every href final, and the original's products panel. The site's menu builds its category
// columns in the same shape (ProductsPanelGroup, in components/pages/nav.ts).
import type { ImageView, LinkView } from "@/components/ui/types";

/** A section of the main navigation that links to its page. */
export interface HeaderLink {
  /** The section's key, which SiteHeader's `current` names (Site.navigation.header[].id). */
  readonly id: string;
  readonly label: string;
  readonly href: string;
}

/** A sub-category link; it may name the preview that shows while it is hovered or focused. */
export interface ProductsPanelLink extends LinkView {
  readonly previewId?: string;
}

/** A category of the products panel: its title, which links to its page, and its sub-categories. */
export interface ProductsPanelGroup {
  /** The preview this category shows while it is hovered or focused (ProductsPanelPreview, an addition). */
  readonly id?: string;
  readonly title: LinkView;
  readonly links: readonly ProductsPanelLink[];
}

/**
 * What the panel shows beside its columns while a category is hovered or focused: a photograph, the brands the business
 * carries there, and a link to the category. The original panel has no images.
 */
export interface ProductsPanelPreview {
  readonly id: string;
  readonly label: string;
  /** The brands, or "" when none is named. */
  readonly line: string;
  readonly href: string;
  readonly image: ImageView;
}

/** The products panel (tpl.megaMenu): columns of category groups, then the arrow links under them. */
export interface ProductsPanelView {
  readonly columns: readonly (readonly ProductsPanelGroup[])[];
  /** «Όλα τα προϊόντα» and «Όλα τα brands» in the original. */
  readonly links: readonly LinkView[];
  /** The previews beside the columns; without them the panel is the original's, with no image. */
  readonly previews?: readonly ProductsPanelPreview[];
  /** A labelled group of links in the foot after the arrow links (an addition: the spaces, «Χώροι:»). */
  readonly group?: { readonly label: string; readonly links: readonly LinkView[] };
}

/** The original's «Προϊόντα»: a section that opens the products panel instead of linking. */
export interface HeaderPanelSection {
  /** The section's key, which `current` names; also the panel's key in its popover group: letters, digits and hyphens. */
  readonly id: string;
  readonly label: string;
  readonly panel: ProductsPanelView;
}

export type HeaderSection = HeaderLink | HeaderPanelSection;

export function isPanelSection(section: HeaderSection): section is HeaderPanelSection {
  return "panel" in section;
}
