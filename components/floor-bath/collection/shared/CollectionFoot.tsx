// A collection page's foot (round 15), after the tile reference's three columns and its «Similar collections», shared by
// the tile and fittings layouts (its styles are collection-tile.css's .fb-tile-help and .fb-tile-similar). The files: the
// record's downloads with its technical data in the one closed disclosure beside them, on the page's light ground (the
// client's decision of 2026-10-03), when the record has either. The showrooms: the Home visit band's own words and a link
// to the showrooms' index, promising nothing (no response time, no stock, no price). The reference's third column, the
// enquiry, is the form that closes the page (EnquirySection), which the opener's action leads to: the page states the
// enquiry once. Then up to four similar collections, each the collection card with what its own record counts.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ArrowLink } from "@/components/ds/Button";
import { Downloads } from "@/components/ds/Downloads";
import { pageHref } from "@/components/prototype/nav";
import { countedCollectionCard } from "@/components/prototype/record-collection-card";
import { useSiteLocale } from "@/components/site/i18n";
import type { CollectionView } from "@/lib/content";
import { CollectionSection } from "../CollectionSection";
import { documentsTitle } from "../model";
import { TechDisclosure } from "../TechDisclosure";
import { SIMILAR_FEW_SIZES, SIMILAR_SIZES, wideTechnical } from "./model";

/** Whether the record has files or technical data for the files column. */
const hasFiles = (view: CollectionView): boolean => view.downloads.length > 0 || view.technical !== undefined;

function Files({ view }: { readonly view: CollectionView }): ReactElement {
  const t = useTranslations("site.collection");
  const technical = view.technical;
  return (
    <section id="documents" className="fb-tile-help__col fb-tile-help__col--files" aria-labelledby="documents-title">
      <p className="kicker">{technical === undefined ? t("files") : t("technical")}</p>
      <h2 id="documents-title">{documentsTitle(view, t)}</h2>
      {view.downloads.length > 0 ? <Downloads items={view.downloads} enquiryHref={view.enquiry.href} /> : null}
      {technical === undefined ? null : <TechDisclosure title={t("technicalSpecifications")} table={technical} />}
    </section>
  );
}

/** The showrooms in Home's own words (messages, site.showrooms), with the link to their index. */
function Showrooms(): ReactElement {
  const t = useTranslations("site.showrooms");
  const common = useTranslations("site.common");
  return (
    <section id="showrooms" className="fb-tile-help__col fb-tile-help__col--showrooms" aria-labelledby="showrooms-title">
      <p className="kicker">{t("destinations")}</p>
      <h2 id="showrooms-title">{common("showrooms")}</h2>
      <ArrowLink href={pageHref("showrooms", useSiteLocale())}>{t("planVisit")}</ArrowLink>
    </section>
  );
}

/**
 * The files (when the record has them) beside the showrooms. Round 17, wave 5: beside a technical table of many columns
 * (wideTechnical, a value per colour), the files take the page's width and the showrooms follow under them, so that the
 * table's columns show at once.
 */
export function FilesAndShowrooms({ view }: { readonly view: CollectionView }): ReactElement {
  const files = hasFiles(view);
  const wide = files && wideTechnical(view);
  return (
    <div className={files ? (wide ? "fb-tile-help fb-tile-help--files fb-tile-help--wide" : "fb-tile-help fb-tile-help--files") : "fb-tile-help"}>
      <div className="shell fb-tile-help__grid">
        {files ? <Files view={view} /> : null}
        <Showrooms />
      </div>
    </div>
  );
}

/** One or two similar collections stand as horizontal cards from 761px, two across (A-21), not alone in a row of four. */
const FEW = 2;

/**
 * Up to four other collections of the record's category (the route chooses them): two across on a phone (round 17, wave
 * 6), two from 761px, four from 1051px, and one or two as A-21's horizontal cards from 761px (collection-tile.css).
 */
export function SimilarSection({ collections }: { readonly collections: readonly CollectionView[] }): ReactElement {
  const t = useTranslations("site.collection");
  const common = useTranslations("site.common");
  const words = { collection: t, units: useTranslations("site.units") };
  const locale = useSiteLocale();
  return (
    <CollectionSection id="similar" kicker={common("seeAlso")} title={t("similar")} className="fb-tile-similar">
      <div className={collections.length <= FEW ? "fb-tile-similar__grid fb-tile-similar__grid--few" : "fb-tile-similar__grid"}>
        {collections.map((record) => countedCollectionCard(record, locale, words, false, collections.length <= FEW ? SIMILAR_FEW_SIZES : SIMILAR_SIZES))}
      </div>
    </CollectionSection>
  );
}
