// The one page every link the prototype does not build leads to, composed like the plan's Not found page: a page intro
// and a button row with a primary button to Home and a secondary one to the products (the categories on Home), as the Not found page does.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { useSiteLocale } from "@/components/site/i18n";
import { pageHref } from "./nav";
import { homeTrail } from "./trails";

export function NotYetView(): ReactElement {
  const t = useTranslations("site.notYet");
  const common = useTranslations("site.common");
  const locale = useSiteLocale();
  return (
    <SiteMain>
      <PageHero trail={homeTrail(locale, common)} kicker={t("kicker")} title={t("title")} deck={t("deck")} />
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
    </SiteMain>
  );
}
