// The pages of the preview route, /ds-preview/<name> (SITE_PLAN.md 4.2; steps 1.9 and 1.10). Each is a component the
// route renders in the page's language, inside the layout's .ad-page (fonts, stylesheets, next-intl and the page's one
// toast come from there).
import type { ComponentType } from "react";
import type { Locale } from "@/i18n/routing";

/** What the route gives a preview page: the page's language, to read the demo data's Localized values in. */
export interface PreviewPageProps {
  readonly locale: Locale;
}

export interface PreviewEntry {
  /** The address segment, /ds-preview/<name>: lowercase words joined by hyphens. */
  readonly name: string;
  /** The page's title, which names it in the browser and in the hand-over. */
  readonly title: string;
  readonly Page: ComponentType<PreviewPageProps>;
}
