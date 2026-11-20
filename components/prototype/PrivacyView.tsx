// The Privacy page (round 17, R-35): the owner's privacy notice from its content record (pages/privacy.json), each section
// a heading and its paragraphs, in the page's language. The page exists only once the record holds a section: until the
// owner supplies the notice its route answers Not found and nothing links to it (app/[locale]/(site)/privacy/page.tsx).
// Running text in the system's classes, within the measure.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { useSiteLocale } from "@/components/site/i18n";
import type { PrivacyPageView } from "@/lib/content";
import { homeTrail } from "./trails";
import "@/styles/floor-bath/enquiry.css";

export function PrivacyView({ page }: { readonly page: PrivacyPageView }): ReactElement {
  const common = useTranslations("site.common");
  const locale = useSiteLocale();
  return (
    <SiteMain>
      <PageHero variant="stack" trail={homeTrail(locale, common)} title={page.title} {...(page.intro === undefined ? {} : { deck: page.intro })} />
      <div className="ad-wrap site-privacy">
        {page.sections.map((section, index) => (
          <section key={index} aria-labelledby={`privacy-${index}`}>
            <h2 className="ad-h3" id={`privacy-${index}`}>
              {section.title}
            </h2>
            {section.paragraphs.map((paragraph, line) => (
              <p key={line} className="ad-body ad-measure">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>
    </SiteMain>
  );
}
