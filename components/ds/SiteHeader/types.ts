// The header's view types (SITE_PLAN.md 1.2 and 2.11): the sections of the main navigation as Site.navigation.header
// gives them, every label in the page's language and every href final, and the system's products panel, which the site
// does not render but the port keeps (SiteHeader README, Anatomy 4).
import type { ImageView, LinkView } from "@/components/ds/types";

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
  /** The preview this category shows while it is hovered or focused (a prototype extension: ProductsPanelPreview). */
  readonly id?: string;
  readonly title: LinkView;
  readonly links: readonly ProductsPanelLink[];
}

/**
 * What the panel shows beside its columns while a category is hovered or focused: a photograph, the brands the business
 * carries there, and a link to the category (DECISIONS.md, round 7). The system's panel has no images.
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
  /** «Όλα τα προϊόντα» and «Όλα τα brands» in the system. */
  readonly links: readonly LinkView[];
  /** The previews beside the columns; without them the panel is the system's, with no image. */
  readonly previews?: readonly ProductsPanelPreview[];
  /** A labelled group of links in the foot after the arrow links (a prototype extension, round 9: the spaces, «Χώροι:»). */
  readonly group?: { readonly label: string; readonly links: readonly LinkView[] };
}

/** The system's «Προϊόντα»: a section that opens the products panel instead of linking. The site has none (1.2). */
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
