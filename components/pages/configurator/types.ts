// What a configurator hands its two shared pieces, the steps and the summary: view data only, in the page's language,
// built by each configurator's own logic (octo-x.ts, itaca.ts) from the supplier data, so that nothing shown here is
// made up in the component.
import type { SavedItem } from "@/components/ui/behaviour";
import type { DownloadView } from "@/components/ui/Downloads";
import type { EnquiryContextItem } from "@/components/ui/EnquiryForm";
import type { SwatchOption } from "@/components/ui/Swatch";
import type { ImageView } from "@/components/ui/types";
import type { Translate } from "@/components/site/i18n";

/**
 * A configurator's words in the page's language: the site.configurator messages, and the component library's word for
 * what the source does not state («Κατόπιν ερωτήματος», ds.onRequest). The component reads them and hands them to the
 * logic.
 */
export interface ConfiguratorText {
  readonly t: Translate;
  readonly onRequest: string;
}

/** The summary's id: the selection bar on a phone leads back to it. */
export const SUMMARY_ID = "site-config-summary";
export const CONFIG_ID = "site-config";

/** One question of a configurator: its options, in the data's order, and the one chosen. */
export interface StepView {
  readonly id: string;
  /** The question, as the group's legend. */
  readonly legend: string;
  /**
   * The options. One the choices so far rule out stays in the list as unavailable, with its reason as its note
   * («Δεν διατίθεται με …»); one the data does not document is unknown («Κατόπιν ερωτήματος»).
   */
  readonly options: readonly SwatchOption[];
  /** The chosen option's value, or null when none is. */
  readonly value: string | null;
  readonly size?: "sm" | "lg";
  /** list: hairline-ruled rows, for long names (OptionList); left out, the swatch group (swatches, or the segmented control for names). */
  readonly display?: "list";
}

/** A list in the summary: what is included, what is sold separately, what to combine it with. */
export interface SummaryList {
  readonly id: string;
  readonly title: string;
  readonly items: readonly string[];
}

/** The summary of the configuration as chosen so far. */
export interface SummaryView {
  /** The brand and the collection: «Zucchetti · Octo X». */
  readonly brand: string;
  /** The model's name. */
  readonly title: string;
  /** What kind of product it is, in the data's words, under the name. */
  readonly kind: string;
  /** The supplier's printed code with its finish code, or null while the choices do not make one. */
  readonly code: string | null;
  readonly image: ImageView;
  /** isolated: a product on its own, contained on stone and never cropped; context: a scene, covering its frame. */
  readonly imageMode: "isolated" | "context";
  readonly caption: string;
  /** The choices, one row each: «Λειτουργία · Νιπτήρας». */
  readonly rows: readonly { readonly label: string; readonly value: string }[];
  readonly lists: readonly SummaryList[];
  /** What the source does not state, said once (never a guess). */
  readonly notes: readonly string[];
  readonly downloads: readonly DownloadView[];
  /** The line the saved list and the announcement carry: every choice, as the summary writes it. */
  readonly selection: string;
  readonly save: SavedItem;
  readonly enquiry: EnquiryContextItem;
  readonly sourceUrl: string;
}
