// The photograph credits page (/credits, round 11 task 4, round 12 task 3): the sources of the category photographs from the
// manufacturers' sites (category-credits.json: brand, collection, source page; six since Terrazzo's left with its
// entry, round 17, wave 6), and one sentence on the makers' photographs, which the site shows with their permission: the
// records' on the owner's statement of 2026-11-20 (D-02, I-01), these six on his statement of 2026-11-23 (round 17, wave
// 9); that sentence covers these too. Every value is a field of credits.json. Only the system's classes and layout: the
// three-across collection grid.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Media, SIZES_CARD_THREE } from "@/components/ui/Media";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain, SiteSectionHead } from "@/components/site/Rhythm";
import { unitOf, useSiteLocale } from "@/components/site/i18n";
import { countLabel, homeTrail } from "./trails";
import { photoSources, type PhotoSource } from "./categories";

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

export function CreditsView(): ReactElement {
  const t = useTranslations("site.creditsPage");
  const common = useTranslations("site.common");
  const nav = useTranslations("site.nav");
  const units = useTranslations("site.units");
  const locale = useSiteLocale();
  const sources = photoSources(locale);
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
