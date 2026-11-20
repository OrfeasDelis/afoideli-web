// Home's «Τι κάνουμε» (section.home-services of the design's Home page): four numbered items. The copy is the design's, in the
// page's language (messages, site.home.services): a draft for the client. Nothing here is a fact about the business beyond what
// the client's brief states of its role.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";

const SERVICES = ["selection", "samples", "specification", "coordination"] as const;

export function ServicesSection(): ReactElement {
  const t = useTranslations("site.home");
  return (
    <section className="home-services rule fb-home-services" aria-labelledby="home-services-title">
      <div className="shell fb-home-services__grid">
        <div>
          <p className="kicker">{t("servicesKicker")}</p>
          <h2 id="home-services-title">{t("servicesTitle")}</h2>
        </div>
        <div className="fb-home-services__items">
          {SERVICES.map((service, index) => (
            <article key={service}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{t(`services.${service}.title`)}</h3>
                <p>{t(`services.${service}.line`)}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
