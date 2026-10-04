// The preview route's pages (SITE_PLAN.md 4.2; steps 1.9 and 1.10): /ds-preview/<name> renders the entry of that name,
// and generateStaticParams lists every entry while previews are on. To add a page: write its component in this folder
// (a function of PreviewPageProps that returns the page's <main id="main">, with the header before it and the drawers
// after it where the page shows them, as the overlays page does), then add one entry here.
import { OverlaysPreview } from "./OverlaysPreview";
import type { PreviewEntry } from "./types";

export const PREVIEWS: readonly PreviewEntry[] = Object.freeze([
  { name: "overlays", title: "Overlays", Page: OverlaysPreview },
]);

/** The preview page of that name, or undefined when the route has none. */
export function findPreview(name: string): PreviewEntry | undefined {
  return PREVIEWS.find((preview) => preview.name === name);
}
