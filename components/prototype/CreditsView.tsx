// The photograph credits page (/credits, round 11 task 4, round 12 task 3): the sources of the seven category photographs from
// the manufacturers' sites (public/categories/credits.json: brand, collection, source page), and one sentence on the supplier
// photographs, which are review material until their publication rights are confirmed (CLAUDE.md 3); that sentence now covers
// these seven too. Every value is a field of credits.json. Only the system's classes and layout: the three-across collection grid.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Media, SIZES_CARD_THREE } from "@/components/ds/Media";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain, SiteSectionHead } from "@/components/site/Rhythm";
import { unitOf, useSiteLocale } from "@/components/site/i18n";
import { countLabel, homeTrail } from "./trails";
import { photoSources, type PhotoSource } from "./categories";
import type { SubShown } from "./nav";

/** An external link, opened as the category pages' own credit link opens. */
function External({ href, children }: { readonly href: string; readonly children: string }): ReactElement {
  return (
    <a href={href} target="_blank" rel="noopener">
      {children}
    </a>
  );
}

function CreditEntry({ source, eager }: { readonly source: PhotoSource; readonly eager: boolean }): ReactElement {
  const t = useTranslations("site.common");
  return (
    <figure id={source.id}>
      <Media image={source.image} ratio="3x2" sizes={SIZES_CARD_THREE} eager={eager} />
      <figcaption className="ad-figcaption">
        <p className="ad-caption">
          <a href={source.href}>{source.label}</a>
        </p>
        <p className="ad-caption">{`${source.brand} · ${source.collection}`}</p>
        <p className="ad-caption">
          <External href={source.sourceUrl}>{t("source")}</External>
        </p>
      </figcaption>
    </figure>
  );
}

/** shown: which sub-categories hold something (catalogue-records.ts, subShown); an empty Terrazzo links to its enquiry (D-07). */
export function CreditsView({ shown }: { readonly shown?: SubShown } = {}): ReactElement {
  const t = useTranslations("site.creditsPage");
  const common = useTranslations("site.common");
  const nav = useTranslations("site.nav");
  const units = useTranslations("site.units");
  const locale = useSiteLocale();
  const sources = photoSources(locale, shown);
  return (
    <SiteMain>
      <PageHero trail={homeTrail(locale, common)} kicker={countLabel(sources.length, unitOf(units, "photos"))} title={nav("credits")} deck={t("intro")} />
      <div className="ad-wrap">
        <div className="ad-grid ad-grid--collections">
          {sources.map((source, index) => (
            <CreditEntry key={source.id} source={source} eager={index < 3} />
          ))}
        </div>
      </div>
      <section className="ad-wrap" aria-labelledby="credits-suppliers">
        <SiteSectionHead eyebrow={t("rights")} title={t("supplierTitle")} titleId="credits-suppliers">
          <p className="ad-body ad-muted ad-measure">{t("supplierSentence")}</p>
        </SiteSectionHead>
      </section>
    </SiteMain>
  );
}
