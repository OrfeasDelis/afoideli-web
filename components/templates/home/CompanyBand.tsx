// Home's dark company band (section.company-band of the design's Home page): the company paragraph with its button, three counts
// the site's own data gives (showrooms, categories, brands), and the line of every brand sliding slowly across the band
// (BrandLine), where the design has a static grid of logos. The copy is the design's, in the page's language (messages,
// site.home): a draft for the client.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { BrandLine, type LineBrand } from "./BrandLine";

export type BandBrand = LineBrand;

export interface CompanyBandProps {
  readonly showroomCount: number;
  readonly categoryCount: number;
  readonly brandCount: number;
  readonly brands: readonly BandBrand[];
  readonly partnersHref: string;
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

export function CompanyBand({ showroomCount, categoryCount, brandCount, brands, partnersHref }: CompanyBandProps): ReactElement {
  const t = useTranslations("site.home");
  const counts = [
    { value: showroomCount, label: t("countShowrooms") },
    { value: categoryCount, label: t("countCategories") },
    { value: brandCount, label: t("countBrands") },
  ];
  return (
    <section className="company-band fb-home-band" aria-labelledby="home-company-title">
      <div className="shell company-band-grid">
        <p className="kicker">{t("companyKicker")}</p>
        <div>
          <h2 id="home-company-title">{t("companyTitle")}</h2>
          <p>{t("companyText")}</p>
          <Link className="button button-light" href={partnersHref}>
            {t("partners")}
          </Link>
        </div>
        <dl>
          {counts.map((count) => (
            <div key={count.label}>
              <dt>{pad2(count.value)}</dt>
              <dd>{count.label}</dd>
            </div>
          ))}
        </dl>
      </div>
      <BrandLine brands={brands} />
    </section>
  );
}
