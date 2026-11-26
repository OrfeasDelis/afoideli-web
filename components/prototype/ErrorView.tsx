"use client";
// The error page (SITE_PLAN.md 3.6 item 7; round 17, R-22): the Not found page's intro and button row with its own words,
// without the assist block, in the page's language. The primary button tries the page again (Next.js's retry), the
// secondary one leads to Home. No detail of the error is shown: in production Next.js gives the browser none.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/Button";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { useSiteLocale } from "@/components/site/i18n";
import { pagePath } from "@/lib/content/routes";

export function ErrorView({ retry }: { readonly retry: () => void }): ReactElement {
  const t = useTranslations("site.error");
  const common = useTranslations("site.common");
  const locale = useSiteLocale();
  return (
    <SiteMain>
      <PageHero title={t("title")} deck={t("deck")} />
      <div className="ad-wrap">
        <div className="ad-btnrow">
          <Button variant="primary" behaviour={{ onClick: () => retry() }}>
            {t("retry")}
          </Button>
          <Button href={pagePath("home", locale)} variant="secondary">
            {common("home")}
          </Button>
        </div>
      </div>
    </SiteMain>
  );
}
