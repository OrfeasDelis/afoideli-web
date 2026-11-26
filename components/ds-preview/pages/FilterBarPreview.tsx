// The FilterBar preview (design-system/vendor/components/FilterBar/preview.html): the demo's five collections filtered
// four ways, each a listing of its own: live; with Kronos and outdoor use applied and the «Χρήση» popover opened, as the
// preview's script opens it; with an empty result; and on a 390px phone with the sheet open. The preview's selections
// are FilterBar's preview-only defaultSelection; each listing keeps the system grid's own columns, where the preview
// widens it to five, three or one to fit its frame. Between the last two, the listing footer for long lists is the
// preview's own markup (a static count, a progress bar and «Εμφάνιση 24 ακόμη»), since pagination is deferred
// (SITE_PLAN.md 6) and no port draws it; its button loads nothing, so the caption says so. The phone shows its sheet
// open, so its «Φίλτρα» has nothing to open until the sheet is closed; a caption under the phone says so.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/Button";
import { FilterBar, type FilterSelection } from "@/components/ui/FilterBar";
import type { Lang } from "../demo/data";
import { demoFacets, filterBarProps } from "../demo/props/filter-bar";
import { Column, DemoTitle, Frame, gap, PreviewMain } from "../parts";
import { PreviewClick } from "../PreviewScripts";
import type { PreviewPageProps } from "../types";

/** The «Χρήση» facet's button: the third facet of the demo listing (brand, look, use, format, thickness). */
const USE_FACET_BUTTON = ".ad-filterbar__facets > .ad-filter:nth-child(3) > .ad-filterbtn";

interface ListingProps {
  readonly lang: Lang;
  readonly selection?: FilterSelection;
  readonly sheet?: boolean;
}

/** A listing of the demo's collections, filtered from the selection given, with the phone sheet open inline or not. */
function Listing({ lang, selection, sheet = false }: ListingProps): ReactElement {
  const props = filterBarProps([{ lang, facets: demoFacets(lang), inlineSheet: sheet || undefined, sheetOpen: sheet || undefined }]);
  return <FilterBar {...props} defaultSelection={selection} />;
}

/**
 * The preview's listing footer for long lists, as it draws it: how many collections show of how many, a bar drawn at
 * that share (24 of 116, 21%) and the button that would show more. Its caption follows, then what the button does here.
 */
function ListingFooter(): ReactElement {
  return (
    <>
      <div className="ad-listfoot" style={{ paddingTop: 0 }}>
        <p className="ad-resultcount">
          Εμφανίζονται <strong>24</strong> από <strong>116</strong> συλλογές
        </p>
        <div className="ad-progress" aria-hidden="true">
          <span style={{ width: "21%" }} />
        </div>
        <Button variant="secondary">Εμφάνιση 24 ακόμη</Button>
      </div>
      <p className="ad-caption" style={{ marginTop: gap(16), textAlign: "center" }}>
        116 = live count of «Όψη πέτρας» on afoideli.gr, shown today on one page. «Εμφάνιση 24 ακόμη» is the system&apos;s
        load-more button: this page has no more collections to load, so here it does nothing.
      </p>
    </>
  );
}

/** What the phone's «Φίλτρα» does while its sheet is shown open, by the label the listing gives it. */
function SheetNote(): ReactElement {
  const ds = useTranslations("ds");
  const filters = ds("filters");
  return (
    <p className="ad-caption" style={{ marginTop: gap(16) }}>
      While the sheet is open, «{filters}» has nothing to open, so here it does nothing. Close the sheet, and «{filters}»
      opens it again.
    </p>
  );
}

export function FilterBarPreview({ locale: lang }: PreviewPageProps): ReactElement {
  return (
    <PreviewMain name="filter-bar" locale={lang}>
      <DemoTitle>Live: open a facet, tick options; counts per option update, zero-count options disable, chips remove one filter each</DemoTitle>
      <Listing lang={lang} />
      <DemoTitle above={64}>Applied: Kronos + Εξωτερικοί χώροι, popover open on «Χρήση»</DemoTitle>
      <PreviewClick target={USE_FACET_BUTTON}>
        <Listing lang={lang} selection={{ brand: ["kronos"], app: ["outdoor"] }} />
      </PreviewClick>
      <div className="ad-cols" style={{ marginTop: gap(64) }}>
        <Column span={7}>
          <DemoTitle>Empty result: say why, offer reset and a human route</DemoTitle>
          <Listing lang={lang} selection={{ brand: ["florim"], thk: ["12"] }} />
        </Column>
        <Column span={5}>
          <DemoTitle>Listing footer for long lists: count stays visible (no infinite scroll)</DemoTitle>
          <ListingFooter />
          <DemoTitle above={40}>Phone: one «Φίλτρα» button opens a bottom sheet</DemoTitle>
          <Frame width={390} height={720} label="390px, sheet open" padded>
            <Listing lang={lang} selection={{ app: ["floor"] }} sheet />
          </Frame>
          <SheetNote />
        </Column>
      </div>
    </PreviewMain>
  );
}
