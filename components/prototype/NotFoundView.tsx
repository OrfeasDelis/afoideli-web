// The Not found page, composed as SITE_PLAN.md 3.3 says: a page intro, a button row with a primary button to Home and a
// secondary one to the products, then the assist block the listing pages end with. It renders inside the site's frame
// (app/[locale]/(site)/not-found.tsx gives it the assist copy of the site record), in the language of the address asked for.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Assist } from "@/components/ds/Assist";
import { Button } from "@/components/ds/Button";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { useSiteLocale } from "@/components/site/i18n";
import { pageHref } from "./nav";

export function NotFoundView({ assist }: { readonly assist: { readonly title: string; readonly body: string } }): ReactElement {
  const t = useTranslations("site.notFound");
  const common = useTranslations("site.common");
  const locale = useSiteLocale();
  return (
    <SiteMain>
      <PageHero kicker="404" title={t("title")} deck={t("deck")} />
      <div className="ad-wrap">
        <div className="ad-btnrow">
          <Button href={pageHref("home", locale)} variant="primary">
            {common("home")}
          </Button>
          <Button href={pageHref("categories", locale)} variant="secondary">
            {common("products")}
          </Button>
        </div>
      </div>
      <div className="ad-wrap">
        <Assist title={assist.title} body={assist.body} visitHref={pageHref("contact", locale)} />
      </div>
    </SiteMain>
  );
}
