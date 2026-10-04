// The preview route's pages (SITE_PLAN.md 4.2; steps 1.9 and 1.10): /ds-preview/<name> renders the entry of that name,
// and generateStaticParams lists every entry while previews are on. Each entry of the catalogue (catalogue.ts) has its
// page here; a name without a page fails to compile. To add a page: add its entry to the catalogue, write its component
// (a function of PreviewPageProps that returns the page's <main id="main">, through PreviewMain in parts.tsx, with the
// header before it and the drawers after it where the page shows them, as the overlays page does), then map it here.
import type { ComponentType } from "react";
import { PREVIEW_CATALOGUE, type PreviewName } from "./catalogue";
import { OverlaysPreview } from "./OverlaysPreview";
import { ButtonPreview } from "./pages/ButtonPreview";
import { CategoryTabsPreview } from "./pages/CategoryTabsPreview";
import { CollectionCardPreview } from "./pages/CollectionCardPreview";
import { CompositionModulePreview } from "./pages/CompositionModulePreview";
import { DownloadsPreview } from "./pages/DownloadsPreview";
import { EditorialSplitPreview } from "./pages/EditorialSplitPreview";
import { EnquiryFormPreview } from "./pages/EnquiryFormPreview";
import { FeedbackPreview } from "./pages/FeedbackPreview";
import { FilterBarPreview } from "./pages/FilterBarPreview";
import { FooterPreview } from "./pages/FooterPreview";
import { FormatMatrixPreview } from "./pages/FormatMatrixPreview";
import { GalleryPreview } from "./pages/GalleryPreview";
import { InfoPanelPreview } from "./pages/InfoPanelPreview";
import { LogoPreview } from "./pages/LogoPreview";
import { MobileNavPreview } from "./pages/MobileNavPreview";
import { ModelCardPreview } from "./pages/ModelCardPreview";
import { RangeExplorerPreview } from "./pages/RangeExplorerPreview";
import { SearchPreview } from "./pages/SearchPreview";
import { SetScopePreview } from "./pages/SetScopePreview";
import { ShortlistPreview } from "./pages/ShortlistPreview";
import { ShowroomCardPreview } from "./pages/ShowroomCardPreview";
import { SiteHeaderPreview } from "./pages/SiteHeaderPreview";
import { SpecTablePreview } from "./pages/SpecTablePreview";
import { SwatchPreview } from "./pages/SwatchPreview";
import type { PreviewEntry, PreviewPageProps } from "./types";

const PAGES: Readonly<Record<PreviewName, ComponentType<PreviewPageProps>>> = {
  logo: LogoPreview,
  footer: FooterPreview,
  "category-tabs": CategoryTabsPreview,
  "mobile-nav": MobileNavPreview,
  search: SearchPreview,
  "site-header": SiteHeaderPreview,
  "collection-card": CollectionCardPreview,
  "filter-bar": FilterBarPreview,
  "model-card": ModelCardPreview,
  swatch: SwatchPreview,
  "composition-module": CompositionModulePreview,
  downloads: DownloadsPreview,
  "format-matrix": FormatMatrixPreview,
  gallery: GalleryPreview,
  "info-panel": InfoPanelPreview,
  "range-explorer": RangeExplorerPreview,
  "set-scope": SetScopePreview,
  "spec-table": SpecTablePreview,
  "editorial-split": EditorialSplitPreview,
  button: ButtonPreview,
  "enquiry-form": EnquiryFormPreview,
  feedback: FeedbackPreview,
  shortlist: ShortlistPreview,
  "showroom-card": ShowroomCardPreview,
  overlays: OverlaysPreview,
};

export const PREVIEWS: readonly PreviewEntry[] = Object.freeze(PREVIEW_CATALOGUE.map((info) => ({ ...info, Page: PAGES[info.name] })));

/** The preview page of that name, or undefined when the route has none. */
export function findPreview(name: string): PreviewEntry | undefined {
  return PREVIEWS.find((preview) => preview.name === name);
}
